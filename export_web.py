"""Export a fixed, single-image classifier with exact last-layer Grad-CAM."""
import base64
import hashlib
import json

import numpy as np
import onnxruntime as ort
import torch
from torch import nn
from mobile import network, OUT, ROOT, classes, size


class Explain(nn.Module):
    def __init__(self, net):
        super().__init__()
        self.net = net

    def forward(self, leaf):
        f = self.net.features(leaf)
        head = self.net.classifier
        z = head[:3](f.mean((2, 3)))
        scores = head[3:](z)
        # Differentiate the winning logit through Linear, HardSwish, Linear,
        # inference-mode BatchNorm and global average pooling. Dropout is off.
        w = torch.index_select(head[5].weight, 0, scores.argmax(1))
        slope = torch.where(z <= -3, 0., torch.where(z >= 3, 1., z / 3 + .5))
        bn = head[0]
        scale = bn.weight / torch.sqrt(bn.running_var + bn.eps)
        # Pooling gives the same derivative at every spatial position.
        alpha = ((w * slope) @ head[2].weight) * scale / (f.size(2)*f.size(3))
        cam = (f * alpha[:, :, None, None]).sum(1).relu()
        return scores, cam / cam.amax((1, 2), keepdim=True).clamp_min(1e-9)


def reference(net, image):
    features = net.features(image).detach().requires_grad_()
    scores = net.classifier(net.avgpool(features).flatten(1))
    grad, = torch.autograd.grad(scores.max(1).values.sum(), features)
    cam = (grad.mean((2, 3), keepdim=True) * features).sum(1).relu()
    return scores.detach().numpy(), (cam / cam.amax((1, 2), keepdim=True).clamp_min(1e-9)).detach().numpy()


if __name__ == '__main__':
    state = torch.load(OUT/'mobile.pt', map_location='cpu', weights_only=True)
    assert state['classes'] == classes and state['size'] == size
    model = network().eval()
    model.load_state_dict(state['weights'])
    torch.manual_seed(35)
    sample = torch.randn(1, 3, size, size)
    path = OUT/'leaf.onnx'
    torch.onnx.export(Explain(model).eval(), sample, str(path), input_names=['leaf'],
                      output_names=['scores', 'gradcam'], opset_version=17, dynamo=False)
    session = ort.InferenceSession(str(path), providers=['CPUExecutionProvider'])
    for x in (sample, torch.zeros_like(sample), torch.randn_like(sample)):
        for out, ref in zip(session.run(None, {'leaf': x.numpy()}), reference(model, x)):
            np.testing.assert_allclose(out, ref, rtol=1e-3, atol=1e-4)
    site = ROOT/'frontend/public'
    weights = path.read_bytes()
    (site/'leaf.onnx').write_bytes(weights)
    digest = base64.b64encode(hashlib.sha256(weights).digest()).decode()
    (site/'model.json').write_text(json.dumps(dict(classes=classes, size=size, integrity="sha256-"+digest)))
    print('ONNX logits and Grad-CAM verified', len(weights))
