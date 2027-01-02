"""Serve the trained MobileNetV3-Small model with a bounded CPU footprint."""
import io
import base64
import hashlib
from pydantic import BaseModel
import json
from pathlib import Path
from threading import Lock

from focus import focus_points
from segmentation import leaf_mask, composite
import numpy as np
import onnxruntime as ort
from fastapi import FastAPI, Form, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent
PUBLIC = ROOT / "frontend/public"
meta = json.loads((PUBLIC / "model.json").read_text())
care = json.loads((ROOT/'frontend/src/data/care.json').read_text(encoding='utf8'))
classes, size = meta["classes"], meta["size"]
crops = json.loads((ROOT/'frontend/src/data/crops.json').read_text(encoding='utf8'))
ranges = {en:range(start, end+1) for _,en,_,start,end in crops}
assert sorted(i for ids in ranges.values() for i in ids) == list(range(len(classes)))
assert meta['integrity'] == 'sha256-'+base64.b64encode(hashlib.sha256((PUBLIC/'leaf.onnx').read_bytes()).digest()).decode()
options = ort.SessionOptions()
options.intra_op_num_threads = 1
options.inter_op_num_threads = 1
session = ort.InferenceSession(str(PUBLIC / "leaf.onnx"), options,
                               providers=["CPUExecutionProvider"])
assert session.get_outputs()[0].shape[-1] == len(classes) == 38
lock = Lock()
app = FastAPI(title="AgriDetect AI", version="4.0")
MB = 1024 * 1024


@app.middleware("http")
async def limit_upload(request: Request, call_next):
    if request.method == "POST":
        length = request.headers.get("content-length", "")
        if not length.isdecimal():
            return JSONResponse({"detail": "Content length required"}, status_code=411)
        if len(length)>9 or int(length)>6*MB:
            return JSONResponse({"detail": "Request too large"}, status_code=413)
    return await call_next(request)


app.add_middleware(CORSMiddleware,
    allow_origins=["https://agridetect35.onrender.com",
                   "https://agridetect35.vercel.app",
                   "http://localhost:8052",
                   "http://localhost:3000", "http://127.0.0.1:3000"],
    allow_methods=["GET","POST"], allow_headers=["Content-Type"])


@app.get("/api/health")
def health():
    return {"crops": list(ranges), "ready": True, "model": "MobileNetV3-Small", "classes": classes, "size":size, "integrity":meta["integrity"], "explanation":"Grad-CAM"}


@app.get("/api/model")
def browser_model():
    return FileResponse(PUBLIC / "leaf.onnx",media_type="application/octet-stream",
                        headers={"Cache-Control":"public, max-age=86400"})


class Guidance(BaseModel):
    practice: list[str]
    chemical: list[str]
    prevention: list[str]
    source: str
    controlSource: str | None = None


class FocusPoint(BaseModel):
    x: float
    y: float
    drop: float
    strength: float


class Prediction(BaseModel):
    focusPoints: list[FocusPoint]
    label: str
    score: float
    uncertain: bool
    cropMismatch: bool
    gradcam: list[list[float]]
    edgeChanged: bool
    lightChanged: bool
    backgroundChanged: bool | None
    careAgrees: bool
    managementFamily: str
    recommendation: Guidance | None
    guidanceLanguages: list[str]
    precaution: list[str]
    modelIntegrity: str


@app.post("/api/predict", response_model=Prediction, response_model_exclude_unset=True)
def predict(file: UploadFile, expected: str | None = Form(None, description="Optional English crop name from /api/health")):
    """Return a class score, Grad-CAM grid, sensitivity checks and eligible care guidance."""
    if expected and expected not in ranges:
        raise HTTPException(422, "Unsupported crop. See /api/health for accepted names.")
    if not lock.acquire(timeout=8):
        raise HTTPException(503, "Busy, please retry")
    try:
        raw = file.file.read(5*MB+1)
        if len(raw)>5*MB:
            raise HTTPException(413,"Image exceeds 5 MB")
        try:
            with Image.open(io.BytesIO(raw), formats=("JPEG","PNG","WEBP")) as im:
                if im.width * im.height > 25000000:
                    raise HTTPException(413,"Image exceeds 25 megapixels")
                rgb = ImageOps.exif_transpose(im).convert("RGB")
                x = np.asarray(rgb.resize((size,size),Image.Resampling.BILINEAR),dtype=np.float32)/255
        except (OSError, Image.DecompressionBombError, ValueError, SyntaxError):
            raise HTTPException(400,"Invalid image")
        if x.std(axis=(0,1)).max() < 0.025:
            raise HTTPException(422,"Low contrast. Retake a clear leaf photo.")
        pixels = np.rint(x*255).astype(np.uint8)
        x -= np.array([.485,.456,.406],dtype=np.float32)
        x /= np.array([.229,.224,.225],dtype=np.float32)
        tensor = x.transpose(2,0,1)[None]
        scores, cam, similarity, management = session.run(None, {"leaf": tensor})
        if not np.isfinite(similarity[0]) or similarity[0] < meta["minimumSimilarity"]:
            raise HTTPException(422, "Unsupported image. Try a clear photo of one supported leaf.")
        scores = scores[0]
        probs = np.exp(scores - scores.max())
        edge = size // 10
        masked = np.zeros_like(tensor)
        masked[:,:,edge:-edge,edge:-edge] = tensor[:,:,edge:-edge,edge:-edge]
        other = session.run(["scores"], {"leaf": masked})[0][0]
        score = float(probs.max()/probs.sum())
        winner = int(scores.argmax())
        def changed(image):
            normalized = (image.astype(np.float32)/255 - np.array([.485,.456,.406],np.float32))/np.array([.229,.224,.225],np.float32)
            logits = session.run(["scores"], {"leaf": normalized.transpose(2,0,1)[None]})[0][0]
            return bool(logits.argmax() != winner)

        mask = leaf_mask(pixels)
        background = None
        if .09 < mask.mean() < .94:
            background = changed(composite(pixels,mask,[124,116,104]))
        lighting = any(changed(np.minimum(pixels*factor,255).astype(np.uint8)) for factor in (.7,1.3))
        family = int(management[0].argmax())
        agrees = family == meta['careRoute'][winner] and management[0,family] >= .75
        edge = bool(other.argmax() != winner)
        mismatch = bool(expected and winner not in ranges[expected])
        uncertain = mismatch or score < .75 or edge or cam.max() <= 0 or lighting or background is not False or not agrees
        points = focus_points(tensor, cam[0], mask, pixels, winner, scores, session)
        return {"focusPoints":points, "modelIntegrity":meta["integrity"],"cropMismatch":mismatch,"label": classes[winner], "score": score, "uncertain": bool(uncertain),
                "gradcam": cam[0].tolist(), "edgeChanged": edge,
                "lightChanged":lighting, "backgroundChanged":background, "careAgrees":bool(agrees),
                "managementFamily":meta['families'][family],
                "recommendation": None if uncertain else care.get(str(winner)),
                "guidanceLanguages": ["en", "hi"],
                "precaution": ["Confirm locally before treatment. Follow the registered crop label.",
                               "उपचार से पहले स्थानीय पुष्टि कराएँ। फसल के पंजीकृत लेबल का पालन करें।"]}
    finally:
        lock.release()


if (ROOT/"frontend/out").exists():
    app.mount("/",StaticFiles(directory=ROOT/"frontend/out",html=True),name="site")
else:
    @app.get("/")
    def index():
        return {"service":"AgriDetect AI","docs":"/docs","health":"/api/health"}
