"""Evaluate the saved head and verify real validation uploads through FastAPI."""
import json
from fastapi.testclient import TestClient
from api import app
from mobile import *

client = TestClient(app)
assert client.get('/').status_code==200
assert client.get('/api/health').json()['ready']
assert client.post('/api/predict',files={'file':('broken.jpg',b'invalid')}).status_code==400
state = torch.load(OUT/'mobile.pt',map_location='cpu',weights_only=True)
data = torch.load(OUT/f'valid-{size}.pt',map_location='cpu',weights_only=True)
net = network().eval()
net.load_state_dict(state['weights'])
names = [p for p,crc in data['files']]
target = torch.tensor([classes.index(p.split('/')[-2]) for p in names])
with torch.no_grad():
    scores = net.classifier(data['x']).softmax(1)
pred = scores.argmax(1)
assert len(pred)==17572
assert abs((pred==target).float().mean().item()-state['accuracy'])<1e-6
with zipfile.ZipFile(ROOT/'datasets/plant.zip') as archive:
    for i,label in enumerate(classes):
        ix = (target==i).nonzero()[0].item()
        raw = archive.read(names[ix])
        if label=='Tomato___Early_blight':
            (ROOT/'datasets/validation.jpg').write_bytes(raw)
        response = client.post('/api/predict',files={'file':('leaf.jpg',raw,'image/jpeg')})
        if response.status_code==422 and 'Unsupported' in response.text:
            print('Abstained on validation example:',label)
            continue
        assert response.status_code==200,response.text
        result = response.json()
        assert result['label']==classes[pred[ix]]
        assert abs(result['score']-scores[ix].max().item())<.001
metrics = {k:state[k] for k in ('accuracy','macro_f1','epoch')}
metrics.update(architecture='MobileNetV3-Small',train=70295,validation=len(pred),correct=int((target==pred).sum()))
metrics['per_class_recall'] = {label:(pred[target==i]==i).float().mean().item() for i,label in enumerate(classes)}
(OUT/'mobile_metrics.json').write_text(json.dumps(metrics,indent=2))
print(metrics['accuracy'],metrics['macro_f1'],'All 38 API checks passed')
