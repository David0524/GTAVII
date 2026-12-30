"""
Ivy atlas (vegetation stream, eye-level pass): English ivy climbing the hoop fences and the park lamp bases.
  python3 -I tools/vegetation/ivy.py <ambientcg_src_dir> <out_masters_dir> [--size 1024]
Source: ambientCG LeafSet017 (CC0), six photographed ivy leaves with an opacity map. Writes ivy_albedo.png, RGBA,
2x2 tiles of 0.5 m:
  0, 1  climbing patches: trailing stems rising from the bottom edge (the ground) with leaves along them
  2, 3  ground patches: a spreading mat, densest in the middle (seen from the side it is a low skirt)
Leaves darkened and cooled toward shade-grown ivy (where it survives in the park: shaded, north-facing).
"""
import os, sys, math, random
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

args = sys.argv[1:]
SIZE = int(args[args.index('--size') + 1]) if '--size' in args else 1024
SRC, OUT = args[0], args[1]
T = SIZE // 2
PX_M = T / 0.5
rng = random.Random(1974)

col = np.asarray(Image.open(os.path.join(SRC, 'LeafSet017', 'LeafSet017_2K-JPG_Color.jpg')).convert('RGB')).astype(np.float32) / 255
opa = np.asarray(Image.open(os.path.join(SRC, 'LeafSet017', 'LeafSet017_2K-JPG_Opacity.jpg')).convert('L')).astype(np.float32) / 255
lab, _ = ndimage.label(opa > 0.5)
leaves = []
for k, sl in enumerate(ndimage.find_objects(lab)):
    if sl is None or (sl[0].stop - sl[0].start) < 80: continue
    m = lab[sl] == k + 1
    rgb = col[sl] * np.array([0.62, 0.78, 0.62], np.float32)  # shade-grown: darker, cooler
    leaves.append(np.dstack([rgb, np.where(m, opa[sl], 0)]))
print('ivy leaves', len(leaves))


def leaf_img(size_m, ang):
    p = rng.choice(leaves); s = size_m * PX_M / max(p.shape[:2])
    im = Image.fromarray((np.clip(p, 0, 1) * 255).astype(np.uint8), 'RGBA').resize((max(2, int(p.shape[1] * s)), max(2, int(p.shape[0] * s))), Image.LANCZOS)
    a = np.asarray(im).astype(np.float32); a[..., :3] *= 0.75 + 0.35 * rng.random(); im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA')
    return im.rotate(ang, expand=True, resample=Image.BICUBIC)


def climbing():
    t = Image.new('RGBA', (T, T), (0, 0, 0, 0)); d = ImageDraw.Draw(t)
    for _ in range(rng.randint(3, 5)):
        x, y = rng.uniform(0.2, 0.8) * T, T - 2; ang = -math.pi / 2 + rng.uniform(-0.6, 0.6)
        length = rng.uniform(0.5, 0.95) * T; steps = int(length / 10)
        for i in range(steps):
            nx, ny = x + math.cos(ang) * 10, y + math.sin(ang) * 10; ang += rng.uniform(-0.25, 0.25)
            d.line([(x, y), (nx, ny)], fill=(60, 52, 38, 255), width=3); x, y = nx, ny
            if i % 2 == 0:
                lf = leaf_img(rng.uniform(0.045, 0.075), rng.uniform(-60, 60) + (40 if i % 4 == 0 else -40))
                t.alpha_composite(lf, (int(x - lf.size[0] / 2 + rng.uniform(-6, 6)), int(y - lf.size[1] / 2)))
    return t


def mat():
    t = Image.new('RGBA', (T, T), (0, 0, 0, 0))
    for _ in range(rng.randint(60, 90)):
        x = rng.gauss(0.5, 0.2) * T; y = T - abs(rng.gauss(0, 0.16)) * T - 10
        lf = leaf_img(rng.uniform(0.045, 0.07), rng.uniform(0, 360))
        t.alpha_composite(lf, (int(x - lf.size[0] / 2), int(y - lf.size[1] / 2)))
    return t


atlas = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
for i, t in enumerate([climbing(), climbing(), mat(), mat()]): atlas.alpha_composite(t, ((i % 2) * T, (i // 2) * T))
os.makedirs(OUT, exist_ok=True); atlas.save(os.path.join(OUT, 'ivy_albedo.png')); print('ivy ->', OUT)
