# AgriDetect AI

The active app uses MobileNetV3-Small and a 38-way classifier. The existing Next.js application in frontend contains the scanner, dashboard, history and bilingual reports. Run these commands in PowerShell from the project root.

## Open the local site

```powershell
.venv/Scripts/python -m uvicorn api:app --host 127.0.0.1 --port 8052
```

After editing the frontend, run `npm.cmd run build` in `frontend` before restarting FastAPI. For development `npm.cmd run dev` runs the browser model.

Visit http://127.0.0.1:8052/ and http://127.0.0.1:8052/docs. POST /api/predict accepts one multipart file named file, in JPEG, PNG or WebP format. It returns a label and a softmax score. The frontend translates that label and displays educational information. FastAPI does not keep a photo archive. The browser saves up to 50 reports and thumbnails locally. Clear them in History on a shared device.

## Production

The public [Next.js website](https://agridetect35.onrender.com) serves frontend/out. It includes MobileNetV3-Small and ONNX Runtime Web 1.22.0. [FastAPI on Render](https://agridetect35-api.onrender.com/docs) uses the same ONNX model. The public scanner fetches the weights from /api/model and validates them against the export checksum. It falls back to the bundled copy after eight seconds or a failed check. Only the localhost version posts images to its local API. The public scanner sends no photos to Render. Check its [health and label order](https://agridetect35-api.onrender.com/api/health). Use a supported leaf photo only. The low-contrast check catches flat images but does not reliably detect unrelated objects.

Render follows the main branch in AgriDetect35. Keep api.py, requirements-api.txt, frontend/public/leaf.onnx and frontend/public/model.json together on that branch. The build command is `pip install -r requirements-api.txt`. Start with `uvicorn api:app --host 0.0.0.0 --port $PORT --workers 1 --limit-concurrency 16`. Update the allowed origin when changing the website domain.

## Route audit

| Route | Purpose |
| --- | --- |
| / | Crop overview and scan entry |
| /features/ | Available farmer tools |
| /about/ | Project team, validation results and limitations |
| /detect/ | Leaf selection and camera |
| /results/report/?id=… | English and Hindi condition, cause, signs and care notes for a saved scan |
| /dashboard/ | Totals and recent scans on this device |
| /history/ | Search, filter and clear the latest 50 reports |
| /analytics/ | Crop breakdown, model scores and daily activity |
| /explainability/ | Supported conditions and interpretation guidance |
| /settings/ | Language and theme |
| /login/ and /signup/ | Compatibility routes showing the dashboard without accounts |
| Unknown route | Localized 404 and return link |

## Reproduce training

On a new machine, install Python 3.12, create a virtual environment, install requirements-mobile.txt and run `npm.cmd ci` in frontend, and put the original [Kaggle ZIP](https://www.kaggle.com/datasets/vipoooool/new-plant-diseases-dataset) in datasets/plant.zip. Keep the ZIP intact.

```powershell
.venv/Scripts/python mobile.py
.venv/Scripts/python export_web.py
npm.cmd --prefix frontend run build
.venv/Scripts/python verify_mobile.py
```

The scripts select one copy of the original train and valid directories, check all class counts against the project CSV, resize RGB images to 160 × 160, and use ImageNet normalization. The ImageNet MobileNetV3-Small backbone stays frozen. Cached 576-dimensional features allow 20 epochs of classifier training on CPU. The checkpoint with the highest validation accuracy is saved at ml/outputs/mobile.pt. Validation metrics use the same split used for selection. There is no independent field test. Regenerate the feature caches if changing preprocessing or backbone weights. Keep the label ordering consistent with frontend/src/data/guide.js when changing the dataset.

## Interpretation

Scores are uncalibrated. The 75% warning threshold is a UI heuristic. Only the listed classes are represented. Blueberry, raspberry and soybean have only healthy examples. Orange and squash have no healthy examples. Non-leaf photos and unsupported conditions can produce confident wrong results. Signs and care notes are label-based guidance, not observations extracted from the image. Seek local agronomic review before recommending treatment.

Reference reading includes [UMN Extension on early blight](https://extension.umn.edu/agriculture/specialty-crops/vegetable-farming/disease-management/early-blight-in-tomato-and-potato), [UC IPM on bacterial spot](https://ipm.ucanr.edu/agriculture/tomato/bacterial-spot/) and [USDA APHIS on citrus greening](https://www.aphis.usda.gov/plant-pests-diseases/citrus-diseases/citrus-greening-and-asian-citrus-psyllid).

## Grad-CAM and sensitivity checks

Run `python export_web.py` with ml/outputs/mobile.pt, then `python verify_xai.py datasets/plant.zip`. The exporter differentiates the winning pre-softmax score through the classifier in evaluation mode. Global average pooling makes the channel gradients spatially constant. The graph weights the final 576 feature maps by those gradients, sums them, applies ReLU and divides by the peak. The API returns the 5 × 5 grid as gradcam alongside label, score and edgeChanged. The browser runs the same ONNX graph locally. Historical scans without a grid need a new scan.

On the first five validation filenames per class in sorted order, all 190 maps were nonempty. Maximum absolute difference from independent PyTorch autograd was 0.000036 or less. Original predictions were correct on 189 of 190. Covering the outer 10% on each side with the normalization mean changed 21 predictions and reduced correct classifications to 168. Reducing brightness by 30% changed two predictions. These checks measure sensitivity on a small validation subset. The border may include the leaf. No lesion masks or independent field data were used. Do not infer localization accuracy from gradient agreement.

Reports with low scores, changed labels, mismatched crops or missing maps withhold care suggestions. The guidance module uses fixed rules keyed to predictions. Specific organic-compatible and chemical-control discussions currently cover apple scab, potato and tomato early blight, and squash powdery mildew. These references do not establish local pesticide registrations.
