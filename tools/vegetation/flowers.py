"""
Flower-bed atlas (vegetation stream, eye-level pass): bedding plants for the Madison Square entrance beds, June 1974.
  python3 -I tools/vegetation/flowers.py <polyhaven_src_dir> <out_masters_dir> [--size 1024]
Source: Poly Haven CC0 plant scans (flower_gazania, periwinkle_plant: photographed cut-outs on black), keyed to
alpha. Writes flowers_albedo.png, RGBA, 2x2 tiles, each a side view of one bedding plant ~0.3 m wide x 0.28 m tall
(the bottom edge is the soil line):
  0  marigold-like: orange daisy heads (gazania) over leaves
  1  vinca: pink periwinkle flowers over glossy leaves
  2  geranium-like: the periwinkle flowers shifted to red, clustered higher
  3  mixed: leaves with a few orange and pink heads
"""
import os, sys, math, random
import numpy as np
from PIL import Image
from scipy import ndimage

args = sys.argv[1:]
SIZE = int(args[args.index('--size') + 1]) if '--size' in args else 1024
SRC, OUT = args[0], args[1]
T = SIZE // 2
rng = random.Random(1974)


def keyed(path):
    a = np.asarray(Image.open(path).convert('RGB')).astype(np.float32) / 255
    lum = a.max(-1)
    alpha = np.clip((lum - 0.04) / 0.06, 0, 1)
    return a, alpha


def pieces(path, min_px=24):
    rgb, al = keyed(path)
    lab, _ = ndimage.label(al > 0.5)
    out = []
    for k, sl in enumerate(ndimage.find_objects(lab)):
        if sl is None: continue
        h, w = sl[0].stop - sl[0].start, sl[1].stop - sl[1].start
        if h < min_px or w < min_px or h * w > rgb.shape[0] * rgb.shape[1] * 0.2: continue
        m = (lab[sl] == k + 1)
        a = np.where(m, al[sl], 0)
        # classify by colour: flower heads are saturated warm or pink, leaves green, stems long and thin
        px = rgb[sl][m]; mean = px.mean(0); sat = px.max(-1).mean() - px.min(-1).mean()
        aspect = max(h, w) / min(h, w)
        # whole flower heads only: round-ish, not tiny, clearly warm or pink (loose petals and yellowed leaves are out)
        if mean[0] > mean[1] * 1.3 and sat > 0.25 and aspect < 1.6 and min(h, w) > 60: kind = 'flower'
        elif mean[1] >= mean[0] * 0.95 and aspect >= 1.4 and mean[1] > mean[2] * 1.1: kind = 'leaf'  # elongated green leaves
        else: kind = 'other'
        if aspect > 6: kind = 'stem'
        out.append((kind, np.dstack([rgb[sl], a])))
    return out


gaz = pieces(os.path.join(SRC, 'flower_gazania_diff.jpg'))
per = pieces(os.path.join(SRC, 'periwinkle_plant_diff.jpg'))
pick = lambda src, kind: [p for k, p in src if k == kind]
gaz_f, gaz_l = pick(gaz, 'flower'), pick(gaz, 'leaf')
per_f, per_l = pick(per, 'flower'), pick(per, 'leaf')
print('gazania flowers', len(gaz_f), 'leaves', len(gaz_l), '| periwinkle flowers', len(per_f), 'leaves', len(per_l))


def to_img(p): return Image.fromarray((np.clip(p, 0, 1) * 255).astype(np.uint8), 'RGBA')


def hue_red(p):
    # pink periwinkle -> geranium scarlet: push red, pull blue
    q = p.copy(); r, g, b = q[..., 0], q[..., 1], q[..., 2]
    q[..., 0] = np.clip(r * 1.05 + 0.05, 0, 1); q[..., 1] = g * 0.35; q[..., 2] = b * 0.25
    return q


def tile(leaves, flowers, n_leaf, n_flower, flower_mod=None, flower_y=(0.15, 0.55), leaf_scale=(0.22, 0.34), fl_scale=(0.14, 0.22)):
    t = Image.new('RGBA', (T, T), (0, 0, 0, 0))
    # leaves: a mound, bigger and lower toward the base, darker inside (self-shadow)
    for i in range(n_leaf):
        p = rng.choice(leaves).copy(); s = rng.uniform(*leaf_scale) * T / max(p.shape[:2])
        im = to_img(p).resize((max(2, int(p.shape[1] * s)), max(2, int(p.shape[0] * s))), Image.LANCZOS).rotate(rng.uniform(-70, 70), expand=True, resample=Image.BICUBIC)
        u = rng.gauss(0.5, 0.17); v = 1 - abs(rng.gauss(0, 0.28))  # v down: 1 = soil line
        v = min(0.95, max(0.35, v))
        dark = 0.6 + 0.4 * (1 - v) * 1.4
        a = np.asarray(im).astype(np.float32); a[..., :3] *= min(1, dark); im = Image.fromarray(a.astype(np.uint8), 'RGBA')
        t.alpha_composite(im, (int(u * T - im.size[0] / 2), int(v * T - im.size[1] / 2)))
    for i in range(n_flower):
        p = rng.choice(flowers).copy()
        if flower_mod: p = flower_mod(p)
        s = rng.uniform(*fl_scale) * T / max(p.shape[:2])
        im = to_img(p).resize((max(2, int(p.shape[1] * s)), max(2, int(p.shape[0] * s))), Image.LANCZOS).rotate(rng.uniform(0, 360), resample=Image.BICUBIC)
        u = rng.gauss(0.5, 0.18); v = rng.uniform(*flower_y)
        t.alpha_composite(im, (int(u * T - im.size[0] / 2), int(v * T - im.size[1] / 2)))
    return t


atlas = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
tiles = [
    tile(gaz_l, gaz_f, 26, 9),
    tile(per_l, per_f, 30, 11),
    tile(per_l, per_f, 28, 10, flower_mod=hue_red, flower_y=(0.1, 0.45), fl_scale=(0.1, 0.16)),
    tile(per_l + gaz_l, gaz_f + per_f, 28, 8),
]
for i, t in enumerate(tiles): atlas.alpha_composite(t, ((i % 2) * T, (i // 2) * T))
# dust: muted a touch for a city bed in June (no showroom saturation)
a = np.asarray(atlas).astype(np.float32); l = (a[..., :3] @ np.array([0.3, 0.59, 0.11]))[..., None]
a[..., :3] = (l + (a[..., :3] - l) * 0.85) * 0.92
os.makedirs(OUT, exist_ok=True)
Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA').save(os.path.join(OUT, 'flowers_albedo.png'))
print('flowers ->', OUT)
