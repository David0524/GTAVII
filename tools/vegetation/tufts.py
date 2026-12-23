"""
Grass tuft atlas (vegetation stream): tuft cards composed from ambientCG Foliage008 (CC0) blade scans.
  python3 -I tools/vegetation/tufts.py <ambientcg_src_dir> <out_masters_dir> [--size 1024]
Writes tuft_albedo.png (RGBA, 4 tufts side by side, blades upright, roots at the bottom edge) and copies the lawn
scans (Grass006 colour) as lawn_albedo.png. Then tools/vegetation/textures.json encodes them.
"""
import math
import os
import random
import sys

import numpy as np
from PIL import Image

SRC, OUT = sys.argv[1], sys.argv[2]
SIZE = int(sys.argv[sys.argv.index('--size') + 1]) if '--size' in sys.argv else 1024
os.makedirs(OUT, exist_ok=True)


def find(d, suffix):
    for f in os.listdir(d):
        if f.endswith(suffix):
            return os.path.join(d, f)
    raise FileNotFoundError(d + '/*' + suffix)


d = os.path.join(SRC, 'Foliage008')
col = Image.open(find(d, '_Color.jpg')).convert('RGB')
op = Image.open(find(d, '_Opacity.jpg')).convert('L')
a = np.asarray(op) > 128
# blades lie horizontally, one per row band: cut each band
rows = a.sum(axis=1)
bands, start = [], None
for i, v in enumerate(list(rows) + [0]):
    if v > 4 and start is None:
        start = i
    elif v <= 4 and start is not None:
        if i - start > 6:
            bands.append((start, i))
        start = None
blades = []
for (y0, y1) in bands:
    cols = np.nonzero(a[y0:y1].any(axis=0))[0]
    box = (int(cols.min()), y0, int(cols.max()) + 1, y1)
    # rotate upright: the scan's root is on the left (the pale end), the tip on the right
    blades.append((col.crop(box).rotate(90, expand=True), op.crop(box).rotate(90, expand=True)))
print('blades cut:', len(blades))

rnd = random.Random(1974)
T = 4
W, H = SIZE, SIZE // 4  # 4 tufts, each SIZE/4 wide and SIZE/4 tall
atlas = Image.new('RGBA', (W, H), (40, 60, 20, 0))
tw = W // T
for t in range(T):
    tile_rgb = Image.new('RGB', (tw, H), (52, 70, 28))
    tile_a = Image.new('L', (tw, H), 0)
    n = rnd.randint(22, 32)
    for k in range(n):
        c, o = rnd.choice(blades)
        h = int(H * (0.45 + rnd.random() * 0.55))
        w = max(3, int(c.width * h / c.height * (0.8 + rnd.random() * 0.6)))
        c2, o2 = c.resize((w, h), Image.LANCZOS), o.resize((w, h), Image.LANCZOS)
        ang = (rnd.random() - 0.5) * 40
        c2 = c2.rotate(ang, resample=Image.BICUBIC, expand=True)
        o2 = o2.rotate(ang, resample=Image.BICUBIC, expand=True)
        shade = 0.55 + 0.45 * (k / n) * (0.8 + rnd.random() * 0.4)  # back blades darker
        arr = np.asarray(c2).astype(np.float32) * np.array([shade * 0.85, shade * 0.95, shade * 0.7])
        c2 = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8))
        x = int(tw / 2 + (rnd.random() - 0.5) * tw * 0.7 - c2.width / 2)
        y = H - c2.height + int(rnd.random() * 4)
        tile_rgb.paste(c2, (x, y), o2)
        tile_a.paste(o2, (x, y), o2)
    atlas.paste(Image.merge('RGBA', (*tile_rgb.split(), tile_a)), (t * tw, 0))
atlas.save(os.path.join(OUT, 'tuft_albedo.png'))
Image.open(find(os.path.join(SRC, 'Grass006'), '_Color.jpg')).convert('RGB').save(os.path.join(OUT, 'lawn_albedo.png'))
print('tufts ->', OUT)
