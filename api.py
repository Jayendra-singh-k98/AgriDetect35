"""Serve the trained MobileNetV3-Small model with a bounded CPU footprint."""
import io
import json
from pathlib import Path
from threading import Lock

import numpy as np
import onnxruntime as ort
from fastapi import FastAPI, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent
PUBLIC = ROOT / "frontend/public"
meta = json.loads((PUBLIC / "model.json").read_text())
classes, size = meta["classes"], meta["size"]
options = ort.SessionOptions()
options.intra_op_num_threads = 1
options.inter_op_num_threads = 1
session = ort.InferenceSession(str(PUBLIC / "leaf.onnx"), options,
                               providers=["CPUExecutionProvider"])
assert session.get_outputs()[0].shape[-1] == len(classes) == 38
lock = Lock()
app = FastAPI(title="AgriDetect AI", version="2.0")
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
    return {"ready": True, "model": "MobileNetV3-Small", "classes": classes, "size":size, "integrity":meta["integrity"], "explanation":"Grad-CAM"}


@app.get("/api/model")
def browser_model():
    return FileResponse(PUBLIC / "leaf.onnx",media_type="application/octet-stream",
                        headers={"Cache-Control":"public, max-age=86400"})


@app.post("/api/predict")
def predict(file: UploadFile):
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
        x -= np.array([.485,.456,.406],dtype=np.float32)
        x /= np.array([.229,.224,.225],dtype=np.float32)
        tensor = x.transpose(2,0,1)[None]
        scores, cam, similarity = session.run(None, {"leaf": tensor})
        if not np.isfinite(similarity[0]) or similarity[0] < meta["minimumSimilarity"]:
            raise HTTPException(422, "Unsupported image. Try a clear photo of one supported leaf.")
        scores = scores[0]
        probs = np.exp(scores - scores.max())
        edge = size // 10
        masked = np.zeros_like(tensor)
        masked[:,:,edge:-edge,edge:-edge] = tensor[:,:,edge:-edge,edge:-edge]
        other = session.run(["scores"], {"leaf": masked})[0][0]
        score = float(probs.max()/probs.sum())
        uncertain = score < .75 or other.argmax() != scores.argmax() or cam.max() <= 0
        return {"label": classes[int(scores.argmax())], "score": score, "uncertain": bool(uncertain),
                "gradcam": cam[0].tolist(), "edgeChanged": bool(other.argmax() != scores.argmax())}
    finally:
        lock.release()


if (ROOT/"frontend/out").exists():
    app.mount("/",StaticFiles(directory=ROOT/"frontend/out",html=True),name="site")
else:
    @app.get("/")
    def index():
        return {"service":"AgriDetect AI","docs":"/docs","health":"/api/health"}
