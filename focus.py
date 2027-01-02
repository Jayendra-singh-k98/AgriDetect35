"""Refine Grad-CAM peaks with up to 16 local occlusion probes."""
import numpy as np

def focus_points(tensor, grid, mask, pixels, winner, score, session):
    points = []
    for cell in np.argsort(-grid.ravel(), kind="stable")[:4]:
        row, col = divmod(int(cell), 5)
        activation = float(grid[row, col])
        if activation < .35:
            break
        for dy in (0, 16):
            for dx in (0, 16):
                x, y = col*32+dx, row*32+dy
                if not mask[y//4+2, x//4+2]:
                    continue
                # The dilated tile mask can extend onto a neutral backdrop.
                r, g, b = map(int, pixels[y+8, x+8])
                if max(r,g)-b < max(9,.15*max(r,g)):
                    continue
                hidden = tensor.copy()
                hidden[:, :, y:y+16, x:x+16] = 0
                after = session.run(["scores"], {"leaf":hidden})[0][0,winner]
                drop = float(score-after)
                if drop > .05:
                    points.append(dict(x=(x+8)/160, y=(y+8)/160, drop=drop,
                                       strength=activation*drop))
    kept = []
    cutoff = .25*max((p["strength"] for p in points),default=0)
    for p in sorted(points,key=lambda p:-p['strength']):
        if p['strength'] < cutoff:
            break
        if all((p['x']-q['x'])**2+(p['y']-q['y'])**2 >= .018 for q in kept):
            kept.append(p)
        if len(kept)==5:
            break
    return kept
