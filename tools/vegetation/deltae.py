"""
LOD tone check (vegetation stream): mean CIELAB colour of the crown in same-framing captures, and the delta-E (CIE76)
between them. Crown = pixels above the horizon that are not sky (saturation/hue test), above the trunk band.
  python3 -I tools/vegetation/deltae.py a.jpg b.jpg [c.jpg ...]   (prints each mean Lab and consecutive delta-E)
"""
import sys

import numpy as np
from PIL import Image


def lab(rgb):
    c = rgb / 255.0
    c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    M = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]])
    xyz = c @ M.T / np.array([0.95047, 1.0, 1.08883])
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)


def crown_mean(path):
    a = np.asarray(Image.open(path).convert('RGB')).astype(np.float64)
    h = a.shape[0]
    top = a[: int(h * 0.5)]  # crown sits above the horizon in the lab framing
    # colour-independent mask: anything that differs from the sky at the same row (sampled at the left edge, where the
    # lab framing has no tree). A colour test would select different pixels as the tone changes.
    sky = top[:, :8].mean(1, keepdims=True)
    foliage = np.abs(top - sky).sum(-1) > 40
    L = lab(top[foliage])
    return L.mean(0), foliage.sum()


means = []
for p in sys.argv[1:]:
    m, n = crown_mean(p)
    means.append(m)
    print(f'{p}: L* {m[0]:.1f} a* {m[1]:.1f} b* {m[2]:.1f}  ({n} px)')
for i in range(1, len(means)):
    print(f'dE {sys.argv[i]} -> {sys.argv[i + 1]}: {np.linalg.norm(means[i] - means[i - 1]):.2f}')
