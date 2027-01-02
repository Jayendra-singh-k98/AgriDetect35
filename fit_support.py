"""Fit a conservative feature-space rejection check using only training data."""
import sys
import json
from pathlib import Path
import torch
from torch.nn.functional import normalize
from mobile import OUT, classes

def load(split):
    cache = torch.load(Path(sys.argv[1])/f'{split}-160.pt',map_location='cpu',weights_only=True)
    y = torch.tensor([classes.index(n.split('/')[-2]) for n,_ in cache['files']])
    assert all('/'+split+'/' in n for n,_ in cache['files'])
    return normalize(cache['x']),y

x,y = load('train')
assert len(y)==70295
centers = normalize(torch.stack([x[y==i].mean(0) for i in range(len(classes))]))
def nearest(a):
    return (a @ centers.T).amax(1)

threshold = float(torch.quantile(nearest(x),.005))
v,t = load('valid')
assert len(t)==17572
reject = nearest(v)<threshold
metrics = dict(training_quantile=.005, threshold=threshold, validation=len(t),
               flagged=int(reject.sum()), flagged_by_class={c:int(reject[t==i].sum()) for i,c in enumerate(classes)})
print(metrics['threshold'],metrics['flagged'])
torch.save(dict(centers=centers,threshold=threshold),OUT/'support.pt')
(OUT/'support_metrics.json').write_text(json.dumps(metrics,indent=2))
