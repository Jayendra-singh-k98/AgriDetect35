# AgriDetect35

English and Hindi crop health reports using MobileNetV3-Small, Next.js and FastAPI.

This standalone deployment repository retains the original college project commit history and author credits. The deployment branch is main. The original team repository is not a deployment source for this copy.

## Public access

[Open AgriDetect](https://agridetect35.vercel.app/) · [Render mirror](https://agridetect35.onrender.com/) · [FastAPI documentation](https://agridetect35-api.onrender.com/docs)

The public sites run predictions in the browser. FastAPI serves the model, with a bundled copy available if the service is asleep. Photos stay on the device. Scan history is specific to each browser and site.

## Run locally

Use Python 3.12 and Node.js 22. From the project root in PowerShell, run

```powershell
python -m venv .venv
.venv/Scripts/python -m pip install -r requirements-api.txt
npm.cmd ci --prefix frontend
npm.cmd run build --prefix frontend
.venv/Scripts/python -m uvicorn api:app --host 127.0.0.1 --port 8052
```

Open http://127.0.0.1:8052/. The ONNX model is included. No training data is needed to run the application.

## Validation and limitations

Before screening unusual inputs, the background-augmented model correctly classified 17,333 of 17,572 validation images. Field accuracy is unknown. Use one clear leaf from a supported crop. Other objects can receive misleading scores. Seek local expert confirmation before treatment.

See [training, deployment and route guide](docs/MobileNetV3.md) and [validation metrics](ml/outputs/mobile_metrics.json).
