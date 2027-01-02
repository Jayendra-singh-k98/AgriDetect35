"""Compare local FastAPI with production WebAssembly on identical RGB samples."""
import io
import json
import subprocess
import sys
import zipfile
from PIL import Image
from fastapi.testclient import TestClient
from api import ROOT, app, meta, classes, ranges

client = TestClient(app)
assert client.get('/api/health').json()['crops'] == list(ranges)
cases = []
with zipfile.ZipFile(sys.argv[1]) as archive:
    prefix = next(n.rsplit('train/',1)[0] for n in archive.namelist() if 'train/Apple___Apple_scab/' in n)
    names = sorted(n for n in archive.namelist() if n.startswith(prefix+'valid/') and n.lower().endswith(('.jpg','.png','.jpeg')))
    assert len(names) == 17572
    for index,label in enumerate(classes):
        path = next(n for n in names if n.split('/')[-2]==label)
        with Image.open(io.BytesIO(archive.read(path))) as im:
            image = im.convert('RGB').resize((160,160),Image.Resampling.BILINEAR)
        buf = io.BytesIO()
        image.save(buf,format='PNG')
        files = {'file':('leaf.png',buf.getvalue(),'image/png')}
        expected = next(crop for crop,ids in ranges.items() if index in ids)
        r = client.post('/api/predict',files=files,data={'expected':expected})
        assert r.status_code in (200,422),r.text
        result = r.json()
        if r.status_code == 200:
            assert result['modelIntegrity'] == meta['integrity']
            wrong = next(c for c,ids in ranges.items() if classes.index(result['label']) not in ids)
            mismatch = client.post('/api/predict',files=files,data={'expected':wrong}).json()
            assert mismatch['cropMismatch'] and mismatch['uncertain'] and mismatch['recommendation'] is None
        cases.append(dict(pixels=list(image.convert('RGBA').tobytes()),result=result,index=index))
assert client.post('/api/predict',files=files,data={'expected':'Other'}).status_code==422
subprocess.run(['node','frontend/verify-integration.mjs'],cwd=ROOT,input=json.dumps(cases).encode(),check=True)
