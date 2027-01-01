"""Train a MobileNetV3-Small transfer classifier on the complete Kaggle split."""
import csv, io, os, zipfile
from pathlib import Path
from collections import Counter
import torch
from torch import nn
from torchvision import transforms, models
from PIL import Image

ROOT = Path(__file__).resolve().parent
OUT = ROOT / 'ml/outputs'
OUT.mkdir(exist_ok=True, parents=True)
with (ROOT/'ml/notebooks/dataset_exploration/class_distribution.csv').open(encoding='utf-8-sig') as f:
    rows = sorted(csv.DictReader(f), key=lambda row: row['Class'])
classes = [row['Class'] for row in rows]
size = 160
transform = transforms.Compose([transforms.Resize((size,size)), transforms.ToTensor(),
    transforms.Normalize([.485,.456,.406],[.229,.224,.225])])
torch.set_num_threads(2)


def network(pretrained=False):
    net = models.mobilenet_v3_small(weights='DEFAULT' if pretrained else None)
    net.classifier = nn.Sequential(nn.BatchNorm1d(576), nn.Dropout(.2), nn.Linear(576,256),
                                   nn.Hardswish(), nn.Dropout(.2), nn.Linear(256,len(classes)))
    return net


def extract(net, archive, prefix, split, device):
    files = [n for n in archive.namelist() if n.startswith(prefix+split+'/')
             and n.lower().endswith(('.jpg','.jpeg','.png'))]
    labels = [n.split('/')[-2] for n in files]
    key = 'Training Images' if split=='train' else 'Validation Images'
    if Counter(labels) != {r['Class']:int(r[key]) for r in rows}:
        raise ValueError(f'{split} counts differ from project CSV')
    print(split,len(files),'verified',flush=True)
    y = torch.tensor([classes.index(c) for c in labels])
    x = torch.empty(len(files),576)
    # Save progress so an interrupted CPU run can resume.
    cache = OUT/f'{split}-{size}.pt'
    start = 0
    signature = [(n,archive.getinfo(n).CRC) for n in files]
    if cache.exists():
        saved = torch.load(cache, map_location='cpu',weights_only=True)
        if saved['files']==signature:
            start = len(saved['x'])
            x[:start] = saved['x']
    with torch.no_grad():
        for i in range(start,len(files),32):
            batch = []
            for name in files[i:i+32]:
                with Image.open(io.BytesIO(archive.read(name))) as im:
                    batch.append(transform(im.convert('RGB')))
            features = net.features(torch.stack(batch).to(device).contiguous(memory_format=torch.channels_last))
            end = i+len(batch)
            x[i:end] = net.avgpool(features).flatten(1).cpu()
            if end%1024==0 or end==len(files):
                print(split,end,flush=True)
            if end%8192==0 or end==len(files):
                torch.save(dict(x=x[:end].clone(),files=signature),cache.with_suffix('.tmp'))
                os.replace(cache.with_suffix('.tmp'),cache)
    return x.to(device),y.to(device)


def train():
    torch.manual_seed(42)
    device = 'cuda' if torch.cuda.is_available() else 'cpu'
    net = network(True).eval().to(device,memory_format=torch.channels_last)
    with zipfile.ZipFile(ROOT/'datasets/plant.zip') as archive:
        prefix = next(n.rsplit('train/',1)[0] for n in archive.namelist()
                      if 'train/Apple___Apple_scab/' in n)
        x,y = extract(net,archive,prefix,'train',device)
        v,t = extract(net,archive,prefix,'valid',device)
    head = net.classifier
    opt = torch.optim.AdamW(head.parameters(),lr=.003)
    schedule = torch.optim.lr_scheduler.CosineAnnealingLR(opt,20)
    best = -1
    for epoch in range(20):
        head.train()
        for ids in torch.randperm(len(x),device=device).split(256):
            loss = nn.functional.cross_entropy(head(x[ids]),y[ids])
            opt.zero_grad()
            loss.backward()
            opt.step()
        schedule.step()
        head.eval()
        with torch.no_grad():
            pred = head(v).argmax(1)
            acc = (pred==t).float().mean().item()
            matrix = torch.bincount(t*38+pred,minlength=38**2).reshape(38,38)
            f1 = (2*matrix.diag()/(matrix.sum(0)+matrix.sum(1))).mean().item()
        print(epoch+1,'validation accuracy',acc,'macro F1',f1,flush=True)
        if acc>best:
            best = acc
            torch.save(dict(weights=net.state_dict(),classes=classes,size=size,accuracy=acc,
                            macro_f1=f1,epoch=epoch+1),OUT/'best.tmp')
            os.replace(OUT/'best.tmp',OUT/'mobile.pt')


if __name__=='__main__':
    train()
