"""Run with a local PlantVillage zip path and the original mobile.pt checkpoint."""
import io
import sys
import zipfile
import numpy as np
import torch
from PIL import Image
from fastapi.testclient import TestClient
from api import app, session, meta
from mobile import OUT, network, classes, transform
from export_web import reference

net = network().eval()
net.load_state_dict(torch.load(OUT/'mobile.pt', weights_only=True, map_location='cpu')['weights'])
client = TestClient(app)
changed = correct = masked_correct = nonempty = dim_changed = 0
uncertain = error = rejected = 0
with zipfile.ZipFile(sys.argv[1]) as archive:
    prefix = next(n.rsplit('train/',1)[0] for n in archive.namelist()
                  if 'train/Apple___Apple_scab/' in n)
    names = sorted(n for n in archive.namelist() if n.startswith(prefix+'valid/') and n.lower().endswith(('.jpg','.png','.jpeg')))
    assert len(names) == 17572
    for i,label in enumerate(classes):
        samples = [n for n in names if n.split('/')[-2] == label][:5]
        assert len(samples) == 5
        for name in samples:
            raw = archive.read(name)
            x = transform(Image.open(io.BytesIO(raw)).convert('RGB'))[None]
            scores, cam = reference(net, x)
            response = client.post('/api/predict', files={'file': ('leaf.jpg', raw)})
            exported, grid, support, management = session.run(None, {'leaf': x.numpy()})
            np.testing.assert_allclose(exported,scores,atol=.001)
            error = max(error,float(np.max(np.abs(cam-grid))))
            assert error < .001
            if support[0] < meta['minimumSimilarity']:
                assert response.status_code==422 and 'Unsupported' in response.text
                rejected += 1
                continue
            assert response.status_code==200,response.text
            result = response.json()
            assert result['uncertain']==(result['edgeChanged'] or result['score']<.75 or grid.max()<=0
                                         or result['lightChanged'] or result['backgroundChanged'] is not False
                                         or not result['careAgrees'])
            assert result['managementFamily']==meta['families'][management.argmax()]
            assert bool(result['recommendation'])==(not result['uncertain'] and result['managementFamily']!='monitor')
            if result['uncertain']: uncertain += 1
            assert result['label'] == classes[scores.argmax()], result
            np.testing.assert_allclose(result['score'], torch.tensor(scores).softmax(1).max().item(), atol=.0001)
            error = max(error, np.max(np.abs(cam[0] - result['gradcam'])))
            assert error < .001, error
            nonempty += int(cam.max()>0)
            correct += int(scores.argmax()==i)
            changed += result['edgeChanged']
            masked = torch.zeros_like(x)
            masked[:,:,16:-16,16:-16] = x[:,:,16:-16,16:-16]
            def top(t):
                return session.run(['scores'], {'leaf':t.numpy()})[0].argmax()
            mp = top(masked)
            assert result['edgeChanged'] == (mp != scores.argmax())
            masked_correct += int(mp == i)
            dim = x*.7 - .3*torch.tensor([.485/.229,.456/.224,.406/.225])[None,:,None,None]
            dim_changed += int(top(dim) != scores.argmax())
print('190 checks', dict(uncertain=uncertain,rejected=rejected,max_error=float(error), nonempty=nonempty, correct=correct,
                         edge_changes=changed, masked_correct=masked_correct, dim_changes=dim_changed))
