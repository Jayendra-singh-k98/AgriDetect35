"""Learn management categories from frozen leaf features and class-derived labels."""
import sys
import json
from pathlib import Path
import torch
from torch import nn
from mobile import classes, OUT

# These are management families, not measured treatment outcomes.
groups = {
    "monitor":[3,4,6,10,14,17,19,22,23,24,27,37],
    "orchard":[0,1,2,11,13],
    "mildew":[5,25],
    "maize":[7,8,9],
    "wood":[12],
    "vector":[15,35],
    "bacterial":[16,18,28],
    "leaf_spot":[20,26,29,31,32,34],
    "late_blight":[21,30],
    "mites":[33],
    "contact_virus":[36]
}
assert sorted(sum(groups.values(),[]))==list(range(38))
route = [next(j for j,ids in enumerate(groups.values()) if i in ids) for i in range(38)]

def split(name):
    d = torch.load(Path(sys.argv[1])/f'{name}-160.pt',weights_only=True,map_location='cpu')
    assert all('/'+name+'/' in n for n,_ in d['files'])
    return d['x'],torch.tensor([route[classes.index(n.split('/')[-2])] for n,_ in d['files']])

if __name__ == '__main__':
    torch.manual_seed(35)
    x,y = split('train')
    v,t = split('valid')
    assert len(x)==70295 and len(v)==17572
    model = nn.Sequential(nn.BatchNorm1d(576),nn.Linear(576,128),nn.ReLU(),nn.Dropout(.2),nn.Linear(128,len(groups)))
    opt = torch.optim.AdamW(model.parameters(),lr=.002)
    for epoch in range(10):
        for ids in torch.randperm(len(y)).split(512):
            opt.zero_grad()
            loss = nn.functional.cross_entropy(model(x[ids]),y[ids])
            loss.backward()
            opt.step()
    model.eval()
    with torch.no_grad():
        prob = model(v).softmax(1)
        correct = prob.argmax(1)==t
        metrics = dict(train=len(x), validation=len(v), correct=int(correct.sum()),
                       per_family={k:float(correct[t==j].float().mean()) for j,k in enumerate(groups)})
    torch.save(model.state_dict(),OUT/'care.pt')
    (OUT/'care_metrics.json').write_text(json.dumps(metrics,indent=2))
    print(metrics)
