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
Copy-Item ml/outputs/mobile.pt ml/outputs/baseline.pt
.venv/Scripts/python fit_support.py ml/outputs
.venv/Scripts/python train_background.py datasets/plant.zip ml/outputs
.venv/Scripts/python refine_mobile.py ml/outputs
.venv/Scripts/python evaluate_conditions.py datasets/plant.zip --candidate --refined
# After comparing the validation metrics and robustness results
Copy-Item ml/outputs/refined.pt ml/outputs/mobile.pt
.venv/Scripts/python train_care.py ml/outputs
.venv/Scripts/python export_web.py
.venv/Scripts/python verify_inputs.py
.venv/Scripts/python verify_xai.py datasets/plant.zip
npm.cmd --prefix frontend run build
.venv/Scripts/python verify_mobile.py
```

The scripts select one copy of the original train and valid directories, check all class counts against the project CSV, resize RGB images to 160 × 160, and use ImageNet normalization. The ImageNet MobileNetV3-Small backbone stays frozen. Cached 576-dimensional features allow 20 epochs of classifier training on CPU. The checkpoint with the highest validation accuracy is saved at ml/outputs/mobile.pt. Validation metrics use the same split used for selection. There is no independent field test. Regenerate the feature caches if changing preprocessing or backbone weights. Keep the label ordering consistent with frontend/src/data/guide.js when changing the dataset.

## Interpretation

Scores are uncalibrated. The 75% warning threshold is a UI heuristic. Only the listed classes are represented. Blueberry, raspberry and soybean have only healthy examples. Orange and squash have no healthy examples. Non-leaf photos and unsupported conditions can produce confident wrong results. Signs and care notes are label-based guidance, not observations extracted from the image. Seek local agronomic review before recommending treatment.

Reference reading includes [UMN Extension on early blight](https://extension.umn.edu/agriculture/specialty-crops/vegetable-farming/disease-management/early-blight-in-tomato-and-potato), [UC IPM on bacterial spot](https://ipm.ucanr.edu/agriculture/tomato/bacterial-spot/) and [USDA APHIS on citrus greening](https://www.aphis.usda.gov/plant-pests-diseases/citrus-diseases/citrus-greening-and-asian-citrus-psyllid).

## Grad-CAM and sensitivity checks

Run `python export_web.py` with ml/outputs/mobile.pt, then `python verify_xai.py datasets/plant.zip`. The exporter differentiates the winning pre-softmax score through the classifier in evaluation mode. Global average pooling makes the channel gradients spatially constant. The graph weights the final 576 feature maps by those gradients, sums them, applies ReLU and divides by the peak. The API returns the 5 × 5 grid as gradcam alongside label, score and edgeChanged. The browser runs the same ONNX graph locally. Historical scans without a grid need a new scan.

For the original baseline, on the first five validation filenames per class in sorted order, all 190 maps were nonempty. Maximum absolute difference from independent PyTorch autograd was 0.000036 or less. Original predictions were correct on 189 of 190. Covering the outer 10% on each side with the normalization mean changed 21 predictions and reduced correct classifications to 168. Reducing brightness by 30% changed two predictions. These checks measure sensitivity on a small validation subset. The border may include the leaf. No lesion masks or independent field data were used. Do not infer localization accuracy from gradient agreement.

Reports with low scores, changed labels, mismatched crops or missing maps withhold care suggestions. The guidance module uses fixed rules keyed to predictions. All 26 disease and pest labels have bilingual source-linked management guidance. The 12 healthy labels get monitoring advice. These references do not establish local pesticide registrations.


## Background and lighting evaluation

The frozen MobileNetV3-Small backbone provides 576 features per photo. Fine-tuning used all 70,295 original training feature vectors plus 3,389 background replacements. A color rule on 4 × 4 pixel tiles followed by dilation and erosion estimates the leaf. Masks covering 9% or less or 94% or more were excluded from augmentation. A randomized color and block texture replaces the remaining background. This is training augmentation only. At prediction time the full image is preserved for explanation.

The classifier was optimized for six epochs with clean and augmented cross-entropy and a penalty for changing the original clean predictions. Epoch four had the most correct striped composites among candidates with fewer label changes and at most 35 fewer correct original images than baseline. The mask can include soil, exclude damaged tissue or miss a leaf. No pixel-level ground truth was available.

| Input | Baseline correct | Updated correct | Baseline changes | Updated changes |
|---|---:|---:|---:|---:|
| Original validation | 17357/17572 | 17333/17572 | — | — |
| Striped background | 463/836 | 523/836 | 377 | 316 |
| Neutral background | 273/335 | 290/335 | 62 | 43 |
| Brown background | 246/335 | 288/335 | 89 | 46 |
| Light blue background | 247/335 | 307/335 | 90 | 31 |
| Brightness × 0.7 | 369/380 | 371/380 | 8 | 5 |
| Brightness × 1.3 | 374/380 | 374/380 | 6 | 8 |

Changes count predictions that differ from the same photo before perturbation. The striped set used 836 eligible masks from 950 sampled validation images. The other tests used the last ten sorted validation filenames per class and 335 eligible masks for background changes. Subsets can overlap. All counts measure classifier outputs before the rejection check. See ml/outputs/background_metrics.json, conditions.json and support_metrics.json. Regenerate conditions.pt and composites-*.pt after changing masks, input data or the backbone.

The support check compares normalized pooled features to 38 training class centers using maximum cosine similarity. The cutoff is the 0.5th percentile on the training set. It rejected 91 of 17,572 supported validation examples. This check may reject real leaves or accept unrelated objects. It is independent of the class score and edge check.

On the first background-augmented model the exported Grad-CAM grid agreed with autograd within 0.000028 across the 190-image check. The API declined three images. All 187 remaining maps were nonempty, with 185 correct predictions. The synthetic blank, checkerboard, gradient, noise and striped inputs were all rejected. On the separate solid-color probe, the screen rejected 18 neutral, 8 brown and 12 light blue composites.

## Scan checks and bilingual care

For every new scan, the browser or FastAPI reruns the same model with the outer edges covered, the estimated background replaced with neutral grey, and brightness adjusted by ±30%. An area outside the accepted mask range leaves the background check unresolved. A changed prediction, unresolved check, missing heatmap, low score or crop mismatch withholds the care plan. The browser also withholds advice for older scans lacking these checks. The original photo stays on the device on public sites.

A second classifier consumes the same 576 MobileNetV3 features. It learns 11 management families from a mapping of the training labels in train_care.py. Ten epochs used 70,295 training examples. On 17,572 validation examples, 17,322 matched their assigned management family. This measures family recognition only. Neither field efficacy nor treatment outcomes were training targets. The two classifiers share features and can make correlated errors.

The selected family must match the predicted disease and each classifier must score at least 0.75. For passing scans, frontend/src/data/care.json supplies the linked English and Hindi practice and chemical guidance for 26 affected classes in model label order. The other 12 classes use monitoring advice. FastAPI returns practice and chemical arrays in English then Hindi for eligible affected scans. No dosage, local registration or cure is inferred. References are educational and local review is necessary.

Run `node frontend/verify-care.cjs` after installing frontend dependencies. On the first background-augmented model’s 190-image API probe, 3 images were rejected and 60 of the remaining 187 were flagged as inconclusive. The 127 remaining predictions passed the checks before any user crop selection.

## Deployment and integration

FastAPI 4.0 exposes the accepted English crop names through GET /api/health. For POST /api/predict, send multipart file and optionally expected, for example Tomato. The response schema documents modelIntegrity, cropMismatch, score, gradcam, edgeChanged, backgroundChanged, lightChanged, managementFamily, careAgrees, uncertain and recommendation. Unknown crop names return 422. A mismatch sets uncertain and suppresses guidance. The public frontend runs prediction on device. It checks the integrity of the remote and bundled model against the same export manifest. Only localhost submits a photo to a matching local API.

To reproduce the integration check, run `python verify_integration.py datasets/plant.zip` and `node frontend/verify-care.cjs` from the repository root after installing Python and frontend dependencies. The first test compares one image per class at equal input resolution to control for browser and Pillow resizing differences. It runs the real browser inference module through WebAssembly and FastAPI through TestClient. It also tests incorrect crop selections. The second test renders reports, checks both languages and exercises uncertainty handling. Neither requires transmitting images over the network.

Scans are stored in the browser under the site origin. Reopen a report in History and select Print / Save PDF to keep a copy in the selected language. Report links depend on the same browser profile and site.

## Example report

The public route /results/report/?id=example renders a stored FastAPI result for a PlantVillage validation photograph (Tomato___Early_blight, 0012b9d2-2130-4a06-a834-b1f3af34f57e___RS_Erly.B 8389.JPG) from the [training archive](https://www.kaggle.com/datasets/vipoooool/new-plant-diseases-dataset). This example has a fixed score and Grad-CAM grid, is labelled separately and is never written to device history. The real scan route resolves its own ID from the same browser. Recreate the example with the new export if changing models.

## Refined classifier and focus dots

The new head starts from candidate.pt and reuses the frozen MobileNetV3-Small features. It adds random fractions of training background feature changes to clean features, weights the three potato classes by 1.65 and penalizes disagreement between clean and replaced versions. Epoch 5 of 12 was selected using the same validation split. See ml/outputs/refinement.json and ml/outputs/conditions.json.

| Check | Previous | Refined |
|---|---:|---:|
| Original correct | 17333/17572 | 17340/17572 |
| Potato correct | 1418/1426 | 1418/1426 |
| Striped background correct | 523/836 | 542/836 |
| Label changes over three solid backgrounds | 120/1005 | 99/1005 |
| Dimmed correct | 371/380 | 370/380 |
| Brightened correct | 374/380 | 373/380 |

In the 190-image check, 3 were rejected, 55 were uncertain and 185 of the 187 accepted top labels matched. Maximum absolute difference between exported Grad-CAM and autograd was below 0.000029. These validation measurements are for model selection. Field performance and spot localization require separate labelled data.

The middle image uses the true 5 × 5 last-layer Grad-CAM. The third uses the unshaded photo with up to 15 point markers, limited to five per cell. In the four strongest cells above the activation cutoff, test nine overlapping 12 × 12 subpatches per cell at 160 × 160 input resolution. Skip centres outside the estimated leaf and near-neutral background pixels. Replace each tested patch with the training normalization mean. Keep winning logit drops above 0.05 and greater than the mean drop over all classes, ranked by drop times Grad-CAM activation. Suppress nearby points and strengths below a quarter of the maximum. Coordinates in focusPoints are fractions from the left and top. These are approximate centres of supportive patches and can include healthy tissue. No manual lesion boundaries were available. Old scans need rescanning for these checks.


## Focus dot checks and treatment reference

The paired API and browser checks produced 401 dots on 38 validation images. All 38 had multiple dots in at least one cell. Run `python verify_focus.py datasets/plant.zip` to compare 10 × 10 occlusions at marked centres with an equal number of randomly chosen leaf-mask points per image. On the eleventh sorted validation image per class, the average winning-logit drop was 1.129 for marked points versus 0.173 for random points. Marked points had greater mean impact in 37 of 38 cases. This checks consistency under a related perturbation, not overlap with actual lesions. The classifier and its original Grad-CAM grid are unchanged.

The reference guide at /explainability/#treatments lets the user choose a known condition independently of any predicted label. Advice in scan reports still requires all checks to pass. Tomato and potato blight entries include crop-specific UC IPM references. These US sources do not establish local pesticide registration.
