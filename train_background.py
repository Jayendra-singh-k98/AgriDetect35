"""Fine-tune MobileNetV3-Small with cached clean features and new composites."""
import io
import json
import random
import sys
import zipfile
import numpy as np
import torch
from PIL import Image
from mobile import OUT, classes, network, size, transform
from segmentation import leaf_mask, composite

torch.manual_seed(35)
rng = np.random.default_rng(35)

net = network().eval().to(memory_format=torch.channels_last)
state = torch.load(OUT/'baseline.pt', weights_only=True, map_location='cpu')
assert state['classes'] == classes and state['size'] == size
net.load_state_dict(state['weights'])
archive = zipfile.ZipFile(sys.argv[1])


def split(name, count):
    d = torch.load(sys.argv[2]+'/'+name+'-160.pt', weights_only=True, map_location='cpu')
    cache = OUT/f'composites-{name}.pt'
    if cache.exists():
        aug, ids, names = torch.load(cache,weights_only=True)
        assert names == d['files']
        return d['x'],torch.tensor([classes.index(n.split('/')[-2]) for n,_ in names]),aug,ids
    groups = [[] for _ in classes]
    labels = []
    for i, (path, crc) in enumerate(d['files']):
        assert '/'+name+'/' in path and archive.getinfo(path).CRC == crc
        label = classes.index(path.split('/')[-2])
        groups[label].append(i)
        labels.append(label)
    assert len(labels) == (70295 if name=='train' else 17572)
    random.seed(35)
    chosen = [i for group in groups for i in random.sample(group, count)]
    random.shuffle(chosen)
    # Read the archive in physical order for slower disks.
    chosen.sort(key=lambda i: archive.getinfo(d['files'][i][0]).header_offset)
    features, indices, batch = [], [], []
    for k, i in enumerate(chosen):
        with Image.open(io.BytesIO(archive.read(d['files'][i][0]))) as image:
            rgb = np.asarray(image.convert('RGB').resize((size,size), Image.Resampling.BILINEAR))
        mask = leaf_mask(rgb)
        if .09 < mask.mean() < .94:
            if name == 'train':
                color = rng.integers(35,221,size=(1,1,3))
                texture = rng.integers(-24,25,size=(10,10,1)).repeat(16,0).repeat(16,1)
                bg = np.clip(color + texture,0,255)
            else:
                # A fixed, unseen two-tone striped background for paired tests.
                bg = np.where((np.indices((160,160)).sum(0)[:,:,None]//13)%2,
                              [87,64,40], [170,152,117])
            batch.append(transform(Image.fromarray(composite(rgb, mask, bg))))
            indices.append(i)
        if len(batch) and (len(batch)==32 or k==len(chosen)-1):
            with torch.no_grad():
                f = net.features(torch.stack(batch).contiguous(memory_format=torch.channels_last))
                features.append(net.avgpool(f).flatten(1))
            batch.clear()
        if (k+1)%500==0:
            print(name,k+1,len(indices))
    print(name,'accepted',len(indices),'of',len(chosen))
    torch.save((torch.cat(features),torch.tensor(indices),d['files']),cache)
    return d['x'],torch.tensor(labels),torch.cat(features),torch.tensor(indices)


x, y, aug, ix = split('train', 100)
v, t, stress, j = split('valid', 25)
archive.close()
head = net.classifier
with torch.no_grad():
    teacher = head(x).softmax(1)


@torch.no_grad()
def measure():
    head.eval()
    p = head(v).argmax(1)
    q = head(stress).argmax(1)
    mat = torch.bincount(t*38+p,minlength=38**2).reshape(38,38)
    return dict(correct=int((p==t).sum()), accuracy=float((p==t).float().mean()),
                macro_f1=float((2*mat.diag()/(mat.sum(0)+mat.sum(1))).mean()),
                paired_clean=int((p[j]==t[j]).sum()), composite_correct=int((q==t[j]).sum()),
                flips=int((p[j]!=q).sum()), per_class_recall={c:float((p[t==i]==i).float().mean()) for i,c in enumerate(classes)})


baseline = measure()
assert abs(baseline['accuracy']-state['accuracy']) < 1e-6
print('baseline',list(baseline.values())[:6])
best = baseline
opt = torch.optim.AdamW(head.parameters(), lr=.00035)
F = torch.nn.functional
for epoch in range(1,7):
    head.train()
    head[0].eval()  # retain original BatchNorm statistics
    for ids in torch.randperm(len(x)).split(384):
        sel = torch.randint(len(ix),(64,))
        clean = head(x[ids])
        loss = F.cross_entropy(clean,y[ids]) + .5*F.kl_div(clean.log_softmax(1),teacher[ids],reduction='batchmean')
        loss += .22*F.cross_entropy(head(aug[sel]),y[ix[sel]])
        opt.zero_grad()
        loss.backward()
        opt.step()
    rec = measure()
    print(epoch,list(rec.values())[:6])
    if (rec['correct'] >= baseline['correct']-35 and rec['flips'] < baseline['flips']
            and rec['composite_correct'] > best['composite_correct']):
        best = rec
        torch.save(dict(weights=net.state_dict(), classes=classes, size=size,
                        accuracy=rec['accuracy'],macro_f1=rec['macro_f1'],epoch=epoch), OUT/'candidate.pt')
        report = dict(seed=35, train=70295, validation=17572, sampled_train=3800,
                      augmented=len(ix), sampled_validation=950, paired=len(j), epoch=epoch,
                      baseline=baseline, selected=rec)
        (OUT/'background_metrics.json').write_text(json.dumps(report, indent=2))
assert best is not baseline, 'No candidate passed the clean and background checks'
print('selected',list(best.values())[:6])
