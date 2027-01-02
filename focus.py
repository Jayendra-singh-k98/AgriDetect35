"""Refine Grad-CAM peaks with up to 36 local occlusion probes."""
import numpy as np

def focus_points(tensor, grid, mask, pixels, winner, original, session):
    score = original[winner]
    points = []
    for cell in np.argsort(-grid.ravel(), kind="stable")[:4]:
        row, col = divmod(int(cell), 5)
        activation = float(grid[row, col])
        if activation < .35:
            break
        for dy in (0, 10, 20):
            for dx in (0, 10, 20):
                x, y = col*32+dx, row*32+dy
                if not mask[(y+6)//4, (x+6)//4]:
                    continue
                # The dilated tile mask can extend onto a neutral backdrop.
                r, g, b = map(int, pixels[y+6, x+6])
                if max(r,g)-b < max(9,.15*max(r,g)):
                    continue
                hidden = tensor.copy()
                hidden[:, :, y:y+12, x:x+12] = 0
                after = session.run(["scores"], {"leaf":hidden})[0][0]
                drop = float(score-after[winner])
                # Reject generic suppression that also lowers competing classes.
                if drop > .05 and drop > float(np.mean(original-after)):
                    points.append(dict(x=(x+6)/160, y=(y+6)/160, drop=drop,
                                       strength=activation*drop))
    kept = []
    counts = {}
    cutoff = .25*max((p["strength"] for p in points),default=0)
    for p in sorted(points,key=lambda p:-p['strength']):
        if p['strength'] < cutoff:
            break
        region = (int(p['x']*5), int(p['y']*5))
        if counts.get(region,0)<5 and all((p['x']-q['x'])**2+(p['y']-q['y'])**2 >= .0036 for q in kept):
            counts[region] = counts.get(region,0)+1
            kept.append(p)
        if len(kept)==15:
            break
    return kept
