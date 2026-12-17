"""
Litter atlas (vegetation stream): what drifts against park fences and kerbs in June 1974.
  python3 -I tools/vegetation/litter.py <out_masters_dir> [--size 1024]
Writes litter_albedo.png (RGBA, 4x4 cells, each cell 0.5 m of ground, seen from above):
  rows 0-1: dried leaf clumps, single leaves cut from our leaf masters (ambientCG LeafSet, CC0) by eroding away the
            twigs, then browned and dropped in overlapping drifts
  rows 2-3: street litter painted procedurally (no scans, no brands): newspaper, wrappers, cigarette butts, a paper
            cup, bottle caps and pull tabs, ticket stubs, a crushed can
Then tools/vegetation/textures.json encodes it.
"""
import os, sys, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

args = sys.argv[1:]
SIZE = int(args[args.index('--size') + 1]) if '--size' in args else 1024
OUT = args[0]
HERE = os.path.dirname(os.path.abspath(__file__))
C = SIZE // 4
rng = random.Random(1974)
atlas = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))


# ---------------------------------------------------------------- leaves
def cut_leaves(path):
    im = Image.open(path).convert('RGBA')
    a = np.asarray(im)[..., 3] > 128
    # erode the twigs and petioles away (they are a few px wide at 2K), label what is left, grow each leaf back
    from scipy import ndimage
    er = ndimage.binary_erosion(a, iterations=7)
    lab, n = ndimage.label(er)
    out = []
    for k, sl in enumerate(ndimage.find_objects(lab)):
        if sl is None: continue
        h, w = sl[0].stop - sl[0].start, sl[1].stop - sl[1].start
        if h < 60 or w < 60: continue
        m = ndimage.binary_dilation(lab[sl] == k + 1, iterations=7) & a[sl]
        rgba = np.asarray(im)[sl].copy(); rgba[..., 3] = np.where(m, rgba[..., 3], 0)
        out.append(Image.fromarray(rgba))
    return out


leaves = []
for sp in ['plane', 'elm', 'pinoak', 'locust']:
    p = os.path.join(HERE, 'masters', f'leaf_{sp}_albedo.png')
    if os.path.exists(p): leaves += [(sp, l) for l in cut_leaves(p)]
print('leaves cut:', len(leaves))


def dry(leaf, t):
    """brown a green leaf: t 0 = fresh fallen (olive), 1 = dry tan/brown"""
    a = np.asarray(leaf).astype(np.float32) / 255
    lum = a[..., :3] @ np.array([0.3, 0.59, 0.11])
    fresh = np.stack([lum * 0.85, lum * 0.95, lum * 0.45], -1)
    brown = np.stack([lum * 1.25 + 0.08, lum * 0.95 + 0.04, lum * 0.5], -1)
    rgb = fresh * (1 - t) + brown * t
    rgb *= (0.75 + 0.25 * rng.random()) * 1.05
    # June litter is last autumn's leaves and early drop: dull, dusty, low saturation (not autumn colour)
    l2 = rgb @ np.array([0.3, 0.59, 0.11]); rgb = l2[..., None] + (rgb - l2[..., None]) * 0.55
    out = np.concatenate([np.clip(rgb, 0, 1), a[..., 3:]], -1)
    return Image.fromarray((out * 255).astype(np.uint8))


def leaf_cell(ci):
    cell = Image.new('RGBA', (C, C), (0, 0, 0, 0))
    n = rng.randint(9, 15)
    for _ in range(n):
        sp, l = rng.choice(leaves)
        # leaf size on the ground: plane ~0.18 m, elm ~0.1 m, oak ~0.14 m, locust leaflets ~0.04 m (cell = 0.5 m)
        size = {'plane': 0.36, 'elm': 0.2, 'pinoak': 0.28, 'locust': 0.1}[sp] * C * (0.8 + 0.4 * rng.random())
        s = size / max(l.size)
        d = dry(l, rng.random() ** 0.6).resize((max(1, int(l.size[0] * s)), max(1, int(l.size[1] * s))), Image.LANCZOS)
        d = d.rotate(rng.uniform(0, 360), expand=True, resample=Image.BICUBIC)
        # curled leaves read darker at one side: a soft gradient
        x = int(rng.uniform(0.1, 0.9) * C - d.size[0] / 2); y = int(rng.uniform(0.1, 0.9) * C - d.size[1] / 2)
        cell.alpha_composite(d, (max(0, min(C - d.size[0], x)), max(0, min(C - d.size[1], y))))
    return cell


# ---------------------------------------------------------------- street litter (procedural)
def noise_img(w, h, scale, lo, hi):
    n = Image.effect_noise((max(1, w // scale), max(1, h // scale)), 64).resize((w, h), Image.BICUBIC)
    a = np.asarray(n).astype(np.float32) / 255
    return lo + (hi - lo) * a


def crumple(img, strength=0.25):
    """shade a flat sheet with creases: blurred noise as light and dark facets"""
    a = np.asarray(img).astype(np.float32) / 255
    w, h = img.size
    sh = noise_img(w, h, 6, 1 - strength, 1 + strength * 0.4)
    sh2 = noise_img(w, h, 2, 0.92, 1.04)
    a[..., :3] *= (sh * sh2)[..., None]
    return Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))


def poly(cx, cy, r, n, jit):
    return [(cx + math.cos(t) * r * (1 - jit * rng.random()), cy + math.sin(t) * r * (1 - jit * rng.random())) for t in [i * 2 * math.pi / n + rng.uniform(-0.2, 0.2) for i in range(n)]]


def newspaper():
    cell = Image.new('RGBA', (C, C), (0, 0, 0, 0)); d = ImageDraw.Draw(cell)
    paper = (198, 192, 176, 255)
    d.polygon(poly(C / 2, C / 2, C * 0.42, 9, 0.35), fill=paper)
    # columns of grey type, a darker headline block
    lines = Image.new('RGBA', (C, C), (0, 0, 0, 0)); ld = ImageDraw.Draw(lines)
    for col in range(4):
        x0 = C * 0.14 + col * C * 0.19
        for row in range(26):
            y0 = C * 0.12 + row * C * 0.03
            if rng.random() < 0.9: ld.line([(x0, y0), (x0 + C * 0.15 * rng.uniform(0.7, 1), y0)], fill=(70, 68, 64, 150), width=1)
    ld.rectangle([C * 0.14, C * 0.06, C * 0.8, C * 0.1], fill=(40, 40, 40, 200))
    lines = lines.rotate(rng.uniform(-30, 30), resample=Image.BICUBIC)
    m = cell.split()[3]
    cell.alpha_composite(Image.composite(lines, Image.new('RGBA', (C, C)), m))
    return crumple(cell, 0.35)


def wrapper(col):
    cell = Image.new('RGBA', (C, C), (0, 0, 0, 0)); d = ImageDraw.Draw(cell)
    cx, cy = C * rng.uniform(0.35, 0.65), C * rng.uniform(0.35, 0.65)
    d.polygon(poly(cx, cy, C * 0.11, 7, 0.4), fill=col)
    d.polygon(poly(cx + C * 0.02, cy, C * 0.05, 6, 0.3), fill=(215, 210, 200, 255))  # foil inside
    # a second scrap, torn
    d.polygon(poly(C * rng.uniform(0.2, 0.8), C * rng.uniform(0.2, 0.8), C * 0.05, 5, 0.5), fill=(185, 180, 165, 255))
    return crumple(cell, 0.4)


def butts():
    cell = Image.new('RGBA', (C, C), (0, 0, 0, 0)); d = ImageDraw.Draw(cell)
    for _ in range(rng.randint(5, 9)):
        x, y, t = C * rng.uniform(0.1, 0.9), C * rng.uniform(0.1, 0.9), rng.uniform(0, math.pi)
        L = C * rng.uniform(0.035, 0.06); W = max(2, C * 0.016)
        dx, dy = math.cos(t) * L, math.sin(t) * L
        d.line([(x, y), (x + dx, y + dy)], fill=(222, 218, 205, 255), width=int(W))
        d.line([(x, y), (x + dx * 0.4, y + dy * 0.4)], fill=(196, 140, 72, 255), width=int(W))  # cork filter
        d.ellipse([x + dx - W / 2, y + dy - W / 2, x + dx + W / 2, y + dy + W / 2], fill=(60, 55, 50, 255))  # burnt end
    # a spent match or two
    for _ in range(2):
        x, y, t = C * rng.uniform(0.1, 0.9), C * rng.uniform(0.1, 0.9), rng.uniform(0, math.pi)
        d.line([(x, y), (x + math.cos(t) * C * 0.04, y + math.sin(t) * C * 0.04)], fill=(170, 150, 110, 255), width=2)
    return cell


def cup():
    cell = Image.new('RGBA', (C, C), (0, 0, 0, 0)); d = ImageDraw.Draw(cell)
    # flattened paper coffee cup: a squashed trapezoid, white with a plain blue band (generic, no lettering)
    cx, cy, t = C / 2, C / 2, rng.uniform(0, 360)
    sheet = Image.new('RGBA', (C, C), (0, 0, 0, 0)); sd = ImageDraw.Draw(sheet)
    sd.polygon([(C * 0.32, C * 0.3), (C * 0.68, C * 0.3), (C * 0.62, C * 0.72), (C * 0.38, C * 0.72)], fill=(226, 224, 216, 255))
    sd.rectangle([C * 0.33, C * 0.36, C * 0.67, C * 0.42], fill=(48, 80, 150, 255))
    sd.rectangle([C * 0.35, C * 0.6, C * 0.65, C * 0.64], fill=(48, 80, 150, 255))
    cell = crumple(sheet.rotate(t, resample=Image.BICUBIC), 0.3)
    return cell


def caps():
    cell = Image.new('RGBA', (C, C), (0, 0, 0, 0)); d = ImageDraw.Draw(cell)
    for _ in range(rng.randint(3, 5)):  # crown caps
        x, y, r = C * rng.uniform(0.1, 0.9), C * rng.uniform(0.1, 0.9), C * 0.026
        col = rng.choice([(150, 40, 35), (180, 160, 60), (160, 160, 165), (40, 70, 120)])
        d.ellipse([x - r, y - r, x + r, y + r], fill=col + (255,))
        d.ellipse([x - r * 0.6, y - r * 0.6, x + r * 0.6, y + r * 0.6], fill=tuple(min(255, int(c * 1.25)) for c in col) + (255,))
    for _ in range(rng.randint(3, 6)):  # ring pull tabs (1974: the detachable kind)
        x, y, t = C * rng.uniform(0.1, 0.9), C * rng.uniform(0.1, 0.9), rng.uniform(0, math.pi)
        r = C * 0.018
        d.ellipse([x - r, y - r, x + r, y + r], outline=(175, 175, 180, 255), width=2)
        d.line([(x, y), (x + math.cos(t) * r * 2.4, y + math.sin(t) * r * 2.4)], fill=(175, 175, 180, 255), width=3)
    return cell


def stubs():
    cell = Image.new('RGBA', (C, C), (0, 0, 0, 0)); d = ImageDraw.Draw(cell)
    for _ in range(rng.randint(5, 9)):
        x, y = C * rng.uniform(0.1, 0.9), C * rng.uniform(0.1, 0.9)
        col = rng.choice([(205, 196, 170), (190, 170, 120), (175, 190, 185), (210, 205, 195)])
        s = Image.new('RGBA', (int(C * 0.09), int(C * 0.05)), col + (255,))
        s = s.rotate(rng.uniform(0, 180), expand=True, resample=Image.BICUBIC)
        cell.alpha_composite(s, (int(min(C - s.size[0], x)), int(min(C - s.size[1], y))))
    return crumple(cell, 0.2)


def can():
    cell = Image.new('RGBA', (C, C), (0, 0, 0, 0))
    s = Image.new('RGBA', (int(C * 0.24), int(C * 0.14)), (0, 0, 0, 0)); sd = ImageDraw.Draw(s)
    w, h = s.size
    sd.rectangle([0, 0, w, h], fill=(150, 30, 30, 255))
    sd.rectangle([w * 0.3, 0, w * 0.55, h], fill=(220, 215, 205, 255))  # plain white band
    sd.rectangle([0, 0, w * 0.06, h], fill=(170, 170, 175, 255)); sd.rectangle([w * 0.94, 0, w, h], fill=(170, 170, 175, 255))
    s = crumple(s, 0.45).rotate(rng.uniform(0, 180), expand=True, resample=Image.BICUBIC)
    cell.alpha_composite(s, ((C - s.size[0]) // 2, (C - s.size[1]) // 2))
    return cell


street = [newspaper, lambda: wrapper((170, 40, 40, 255)), butts, cup, caps, stubs, can, lambda: wrapper((200, 170, 50, 255))]
for i in range(16):
    cx, cy = (i % 4) * C, (i // 4) * C
    cell = leaf_cell(i) if i < 8 else street[i - 8]()
    # soften the cut edge a touch and let dust settle on everything (city grime): pull values down slightly
    a = np.asarray(cell).astype(np.float32); a[..., :3] *= 0.86
    atlas.alpha_composite(Image.fromarray(a.astype(np.uint8)), (cx, cy))

os.makedirs(OUT, exist_ok=True)
atlas.save(os.path.join(OUT, 'litter_albedo.png'))
print('litter ->', OUT)
