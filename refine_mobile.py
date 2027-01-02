"""Train on clean images, replacements and transferred background feature shifts."""
from pathlib import Path
import json
import sys
import torch
import torch.nn.functional as F
from mobile import classes, network, OUT, size

torch.manual_seed(355)
def split(name):
    d=torch.load(Path(sys.argv[1])/(name+'-160.pt'),weights_only=True,map_location='cpu')
    aug,idx,names=torch.load(OUT/('composites-'+name+'.pt'),weights_only=True,map_location='cpu')
    assert names==d['files'] and all('/'+name+'/' in n for n,_ in names)
    return d['x'],torch.tensor([classes.index(n.split('/')[-2]) for n,_ in names]),aug,idx

x,y,a,ix=split('train')
v,t,b,j=split('valid')
assert len(y)==70295 and len(t)==17572
net=network().eval()
state=torch.load(OUT/'candidate.pt',weights_only=True,map_location='cpu')
net.load_state_dict(state['weights'])
head=net.classifier
delta=a-x[ix]
potato=(t>=20)&(t<=22)

@torch.no_grad()
def evaluate():
    head.eval()
    p=head(v).argmax(1)
    q=head(b).argmax(1)
    mat=torch.bincount(t*38+p,minlength=38**2).reshape(38,38)
    return dict(correct=int((p==t).sum()),composite_correct=int((q==t[j]).sum()),
                flips=int((q!=p[j]).sum()),potato=int((p[potato]==t[potato]).sum()),
                potato_total=int(potato.sum()),macro_f1=float((2*mat.diag()/(mat.sum(0)+mat.sum(1))).mean()),
                recall={c:float((p[t==i]==i).float().mean()) for i,c in enumerate(classes)})

base=evaluate()
print('start',list(base.values())[:6])
best=base
opt=torch.optim.AdamW(head.parameters(),lr=.00045)
sched=torch.optim.lr_scheduler.CosineAnnealingLR(opt,12)
weights=torch.ones(len(classes))
weights[20:23]=1.65
for epoch in range(1,13):
    head.train()
    head[0].eval()
    for ids in torch.randperm(len(y)).split(512):
        sel=torch.randint(len(ix),(96,))
        shift=delta[torch.randint(len(ix),(len(ids),))]
        perturbed=x[ids]+torch.rand(len(ids),1)*.7*shift
        loss=F.cross_entropy(head(x[ids]),y[ids],weight=weights)+.2*F.cross_entropy(head(perturbed),y[ids])
        # Penalize disagreement with the clean feature logits on matched replacements.
        views=head(a[sel])
        loss+=.35*F.cross_entropy(views,y[ix[sel]],weight=weights)
        with torch.no_grad():
            target=(head(x[ix[sel]])/3).softmax(1)
        loss+=.15*F.kl_div((views/3).log_softmax(1),target,reduction='batchmean')
        opt.zero_grad()
        loss.backward()
        opt.step()
    sched.step()
    r=evaluate()
    print(epoch,list(r.values())[:6])
    if (r['correct']>=base['correct'] and r['macro_f1']>=base['macro_f1']
        and r['potato']>=base['potato'] and r['flips']<=base['flips']
        and r['composite_correct']>best['composite_correct']):
        best=r
        torch.save(dict(weights=net.state_dict(),classes=classes,size=size,accuracy=r['correct']/len(t),
                        macro_f1=r['macro_f1'],epoch=epoch),OUT/'refined.pt')
        (OUT/'refinement.json').write_text(json.dumps(dict(before=base,after=r,epoch=epoch),indent=2))
print('selected',list(best.values())[:6])
