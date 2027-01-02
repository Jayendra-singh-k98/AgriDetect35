"""Conservative foreground estimate for single leaves on neutral backgrounds."""
import numpy as np
from PIL import Image, ImageFilter


def leaf_mask(rgb):
    # Classify 4x4 tiles. Keep yellow and brown tissue as well as green.
    a = rgb.astype(np.int32).reshape(40, 4, 40, 4, 3).sum((1, 3))
    r, g, b = a.transpose(2, 0, 1)
    seed = (np.maximum(r, g) - b > 16*14) & (g > 16*22) & (r < 2*g)
    mask = Image.fromarray(seed.astype(np.uint8)*255)
    mask = mask.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(3))
    return np.asarray(mask) > 0


def composite(rgb, mask, background):
    keep = mask.repeat(4, 0).repeat(4, 1)
    return np.where(keep[:, :, None], rgb, background).astype(np.uint8)
