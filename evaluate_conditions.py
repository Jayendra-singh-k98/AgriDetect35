"""Fixed balanced validation probe. Never use these images as training inputs."""
import io
import json
import sys
import zipfile
import numpy as np
from PIL import Image
import torch
from mobile import OUT, classes, network, transform
from segmentation import leaf_mask, composite

net = network().eval().to(memory_format=torch.channels_last)
variants = ['original','neutral','dark_soil','sky','dim','bright']
cache = OUT/'conditions.pt'


@torch.no_grad()
def extract():
    features, labels, accepted, coverage = [], [], [], []
    batch = []
    with zipfile.ZipFile(sys.argv[1]) as archive:
        prefix = next(n.rsplit('train/',1)[0] for n in archive.namelist()
                      if 'train/Apple___Apple_scab/' in n)
        names = sorted(n for n in archive.namelist() if n.startswith(prefix+'valid/') and n.lower().endswith(('.jpg','.png','.jpeg')))
        assert len(names)==17572
        for label, crop in enumerate(classes):
            for name in [n for n in names if n.split('/')[-2]==crop][-10:]:
                with Image.open(io.BytesIO(archive.read(name))) as im:
                    rgb = np.asarray(im.convert('RGB').resize((160,160),Image.Resampling.BILINEAR))
                mask = leaf_mask(rgb)
                labels.append(label)
                accepted.append(.09 < mask.mean() < .94)
                coverage.append(float(mask.mean()))
                images = [rgb] + [composite(rgb,mask,bg) for bg in
                                    ([124,116,104],[70,45,26],[161,205,246])]
                images += [np.clip(rgb*s,0,255).astype(np.uint8) for s in (.7,1.3)]
                batch.extend(transform(Image.fromarray(a)) for a in images)
                if len(batch)==30:
                    f = net.features(torch.stack(batch).contiguous(memory_format=torch.channels_last))
                    features.append(net.avgpool(f).flatten(1))
                    batch.clear()
            if label%10==0:
                print('probe', label, flush=True)
    assert len(labels)==380 and not batch
    torch.save((torch.cat(features).reshape(380,6,576),torch.tensor(labels),
                torch.tensor(accepted),torch.tensor(coverage)),cache)


def evaluate(path):
    net.load_state_dict(torch.load(OUT/path,map_location='cpu',weights_only=True)['weights'])
    if not cache.exists():
        extract()
    x,y,ok,coverage = torch.load(cache,weights_only=True)
    with torch.no_grad():
        pred = net.classifier(x.flatten(0,1)).argmax(1).reshape(380,6)
    results = {'usable_masks':int(ok.sum()), 'tested':380,
               'mask_area_median':float(coverage.median())}
    for i,key in enumerate(variants):
        keep = ok if 1<=i<=3 else torch.ones_like(ok)
        results[key] = dict(n=int(keep.sum()),original_correct=int((pred[keep,0]==y[keep]).sum()),
                            correct=int((pred[keep,i]==y[keep]).sum()),
                            changes=int((pred[keep,0]!=pred[keep,i]).sum()))
    return results


if __name__=='__main__':
    metrics = {'baseline':evaluate('baseline.pt')}
    if '--candidate' in sys.argv:
        metrics['candidate'] = evaluate('candidate.pt')
    if '--refined' in sys.argv:
        metrics['refined'] = evaluate('refined.pt')
    if (OUT/'support.pt').exists():
        x,_,ok,_ = torch.load(cache,weights_only=True)
        data = torch.load(OUT/'support.pt',weights_only=True)
        scores = (torch.nn.functional.normalize(x,dim=-1) @ data['centers'].T).amax(2)
        rejected = scores < data['threshold']
        metrics['rejected'] = {key:int(rejected[ok if i in (1,2,3) else slice(None),i].sum())
                               for i,key in enumerate(variants)}
    (OUT/'conditions.json').write_text(json.dumps(metrics,indent=2))
    print(metrics)
