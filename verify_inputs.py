"""Exercise input quality and out-of-distribution checks without public uploads."""
import io
import numpy as np
from fastapi.testclient import TestClient
from PIL import Image
from api import app

client = TestClient(app)
rng = np.random.default_rng(35)
y,x = np.indices((160,160))
patterns = {
    'solid':np.full((160,160,3),130),
    'checker':np.repeat((((x//8+y//8)%2)*255)[:,:,None],3,2),
    'gradient':np.stack((x,y,x),2),
    'noise':rng.integers(0,256,(160,160,3)),
    'stripes':np.repeat(((x%2)*255)[:,:,None],3,2),
}
assert client.post('/api/predict',files={'file':('bad.png',b'broken')}).status_code==400
for name,pixels in patterns.items():
    b = io.BytesIO()
    Image.fromarray(pixels.astype('uint8')).save(b,format='PNG')
    r = client.post('/api/predict',files={'file':('test.png',b.getvalue())})
    print(name,r.status_code,r.json().get('detail',r.json().get('uncertain')))
    assert r.status_code==422 or (r.status_code==200 and r.json()['uncertain'])
