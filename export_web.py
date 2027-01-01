"""Check PyTorch / ONNX agreement before adding browser weights to the Site."""
from mobile import *
import numpy as np
import onnxruntime as ort
import json, hashlib, base64
state = torch.load(OUT/'mobile.pt',map_location='cpu',weights_only=True)
assert state['classes']==classes and state['size']==size
model = network().eval()
model.load_state_dict(state['weights'])
sample = torch.randn(1,3,size,size)
path = OUT/'leaf.onnx'
torch.onnx.export(model,sample,str(path),input_names=['leaf'],output_names=['scores'],
                  opset_version=17,dynamo=False)
session = ort.InferenceSession(str(path),providers=['CPUExecutionProvider'])
with torch.no_grad():
    for x in (sample,torch.zeros_like(sample),torch.randn_like(sample)):
        scores = session.run(None,{'leaf':x.numpy()})[0]
        np.testing.assert_allclose(scores,model(x).numpy(),rtol=1e-3,atol=1e-4)
site = ROOT/'frontend/public'
(site/'leaf.onnx').write_bytes(path.read_bytes())
(site/'model.json').write_text(json.dumps(dict(classes=classes,size=size, integrity="sha256-"+base64.b64encode(hashlib.sha256(path.read_bytes()).digest()).decode())))
print('ONNX verified',path.stat().st_size)
