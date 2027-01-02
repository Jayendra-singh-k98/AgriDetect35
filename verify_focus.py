"""Check attribution fidelity with a different patch size from the ranking probe."""
import sys
import io
import zipfile
import numpy as np
from PIL import Image
from api import session, classes
from segmentation import leaf_mask
from focus import focus_points

rng=np.random.default_rng(35)
results=[]
with zipfile.ZipFile(sys.argv[1]) as archive:
    prefix=next(n.rsplit('train/',1)[0] for n in archive.namelist() if 'train/Apple___Apple_scab/' in n)
    files=sorted(n for n in archive.namelist() if n.startswith(prefix+'valid/') and n.lower().endswith(('.jpg','.png','.jpeg')))
    for label in classes:
        # Different samples from the first-per-class integration check.
        name=[n for n in files if n.split('/')[-2]==label][10]
        with Image.open(io.BytesIO(archive.read(name))) as im:
            rgb=np.asarray(im.convert('RGB').resize((160,160),Image.Resampling.BILINEAR))
        norm=(rgb/255.-[.485,.456,.406])/[.229,.224,.225]
        x=norm.transpose(2,0,1)[None].astype(np.float32)
        logits,cam=session.run(['scores','gradcam'],{'leaf':x})
        winner=int(logits.argmax())
        mask=leaf_mask(rgb)
        points=focus_points(x,cam[0],mask,rgb,winner,logits[0],session)
        if not points:
            continue
        def drop(px,py):
            altered=x.copy()
            altered[:,:,py-5:py+5,px-5:px+5]=0
            return float(logits[0,winner]-session.run(['scores'],{'leaf':altered})[0][0,winner])
        candidates=[(i,j) for j in range(6,155,4) for i in range(6,155,4) if mask[j//4,i//4]]
        actual=[drop(round(p['x']*160),round(p['y']*160)) for p in points]
        random=[drop(*candidates[i]) for i in rng.choice(len(candidates),size=len(points))]
        results.append([np.mean(actual),np.mean(random)])
a,b=np.array(results).T
print('Compared',len(a),'of 38, stronger than random',int((a>b).sum()),'mean logit drops',float(a.mean()),float(b.mean()))
