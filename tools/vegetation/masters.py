"""
Vegetation texture masters (vegetation stream). Builds leaf-cluster atlases and bark maps from CC0 ambientCG scans;
tools/vegetation/textures.ts then encodes them to KTX2 tiers with the shared encoder (tools/textures/ktx2.ts).

  python3 -I tools/vegetation/masters.py <ambientcg_src_dir> <out_masters_dir> [--size 2048]

<src> holds the unzipped ambientCG 2K-JPG sets (folders named by asset id). Masters stay out of git.

Leaf atlas per species: a 2x2 grid of cluster cards. Each card is a twig with 7-14 leaves cut from the scan sheet,
rotated about their petioles and fanned along the twig (alternate or palmate per species). Leaves drawn first
are darkened (self-shadowing inside the cluster). Outputs:
  leaf_<key>_albedo.png  RGB albedo, A = coverage (alpha-tested at 0.5 in the shader); colour bled into the
                         transparent area so mips don't fringe dark
  leaf_<key>_normal.png  tangent-space normal (OpenGL +Y), rotated with each leaf; B = 1 outside the leaves
Bark per species: albedo (graded for the 1974 grade) and normal, resized to the master size.
"""
import math
import os
import random
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SRC, OUT = sys.argv[1], sys.argv[2]
SIZE = int(sys.argv[sys.argv.index('--size') + 1]) if '--size' in sys.argv else 2048
os.makedirs(OUT, exist_ok=True)

# species -> (leaf set, bark set, leaf arrangement, leaves per cluster, leaf scale in tile, colour grade (mul rgb), bark grade)
SPECIES = {
    # London plane: big palmate leaves, 12-18 cm on a 1.1 m card, alternate on stout twigs (they were 18-27 cm until 2026-12-31; LeafSet010 is maple-like: the
    # plane's leaf is the same palmate 3-5 lobed form)
    'plane': ('LeafSet010', 'Bark009', 'spray', (92, 100), 0.15, (0.62, 0.72, 0.5), (0.42, 0.42, 0.36)),  # Bark009 is a pale scan: NYC planes read grey-buff with cream patches
    # privet (the 1970s park hedge): 4-5 cm oval leaves packed on upright shoots, for 0.45 m hedge cards; no bark
    'privet': ('LeafSet014', None, 'spray', (150, 170), 0.115, (0.5, 0.62, 0.42), None),
    # American elm: doubly serrate oval leaves, 8-15 cm (NDSU, MN DNR), on a 1.25 m card (2026-12-24: they were 30 cm)
    'elm': ('LeafSet014', 'Bark001', 'spray', (112, 124), 0.115, (0.55, 0.66, 0.45), (0.9, 0.88, 0.85)),
    # honey locust: pinnately compound leaves (LeafSet002 sprigs read as the locust's leaflet rows)
    'locust': ('LeafSet002', 'Bark006', 'spray', (36, 44), 0.24, (0.78, 0.86, 0.6), (0.7, 0.68, 0.66)),
    # pin oak: lobed oak leaves, alternate, clustered at twig ends (LeafSet016 lobes are rounder than a pin oak's)
    'pinoak': ('LeafSet016', 'Bark004', 'spray', (54, 64), 0.15, (0.5, 0.62, 0.42), (0.6, 0.6, 0.6)),
}


def load(path, mode):
    return Image.open(path).convert(mode)


def find(dirpath, suffix):
    for f in os.listdir(dirpath):
        if f.endswith(suffix):
            return os.path.join(dirpath, f)
    raise FileNotFoundError(f'{dirpath}/*{suffix}')


def bands(profile, thresh, min_len):
    """Runs where profile > thresh, longer than min_len."""
    out, start = [], None
    for i, v in enumerate(list(profile) + [0]):
        if v > thresh and start is None:
            start = i
        elif v <= thresh and start is not None:
            if i - start >= min_len:
                out.append((start, i))
            start = None
    return out


def extract_leaves(setdir):
    """Cut individual leaves (colour, alpha, normal) out of a scan sheet laid out in rows/columns."""
    col = load(find(setdir, '_Color.jpg'), 'RGB')
    op = load(find(setdir, '_Opacity.jpg'), 'L')
    nm = load(find(setdir, '_NormalGL.jpg'), 'RGB')
    a = np.asarray(op).astype(np.float32) / 255
    W = a.shape[1]
    leaves = []
    for (x0, x1) in bands((a > 0.5).sum(axis=0), 2, W // 20):
        sub = a[:, x0:x1]
        for (y0, y1) in bands((sub > 0.5).sum(axis=1), 2, W // 20):
            box = (x0, y0, x1, y1)
            al = op.crop(box)
            # keep the largest blob only: clear stray specks in the box by thresholding the alpha
            arr = np.asarray(al).astype(np.float32) / 255
            if arr.mean() < 0.08:
                continue
            leaves.append((col.crop(box), al, nm.crop(box)))
    return leaves


def rotate_normal(nimg, angle_deg):
    """Rotate an OpenGL tangent-space normal map image by angle (counter-clockwise, as PIL rotates pixels)."""
    n = np.asarray(nimg).astype(np.float32) / 127.5 - 1
    t = math.radians(angle_deg)
    c, s = math.cos(t), math.sin(t)
    x, y = n[..., 0], n[..., 1]
    out = n.copy()
    out[..., 0] = c * x - s * y
    out[..., 1] = s * x + c * y
    return Image.fromarray(np.clip((out + 1) * 127.5, 0, 255).astype(np.uint8), 'RGB')


def pose(nimg, al, rnd):
    """Each leaf hangs at its own angle, folded along the midrib and curling at the edges (photographs, docs/refs/vegetation.md):
    that, not the veins, is what makes neighbours light and dark. Leaf frame: +y up the midrib."""
    n = np.asarray(nimg).astype(np.float32) / 127.5 - 1
    h, w = n.shape[:2]; a = np.asarray(al.resize((w, h))) > 128; xs = np.where(a.any(0))[0]
    x = (np.linspace(0, w - 1, w) - (xs.min() + xs.max()) / 2) / max(1, (xs.max() - xs.min()) / 2) if len(xs) else np.linspace(-1, 1, w)
    y = np.linspace(1, -1, h)[:, None]
    tx, ty, fold = rnd.gauss(0, 0.42), rnd.gauss(-0.12, 0.38), 0.18 + rnd.random() * 0.3
    n = n * 0.6; n[..., 0] += tx + np.tanh(x * 5)[None, :] * fold + x[None, :] * 0.15; n[..., 1] += ty + y * 0.25; n[..., 2] += 0.75
    n /= np.maximum(1e-3, np.linalg.norm(n, axis=2, keepdims=True))
    return Image.fromarray(np.clip((n + 1) * 127.5, 0, 255).astype(np.uint8), 'RGB')


def paste_leaf(canvas_rgb, canvas_a, canvas_n, leaf, at, angle, scale, shade, rnd):
    col, al, nm = leaf
    w, h = col.size
    k = scale / max(w, h)
    size = (max(4, int(w * k)), max(4, int(h * k)))
    col, al, nm = col.resize(size, Image.LANCZOS), al.resize(size, Image.LANCZOS), nm.resize(size, Image.LANCZOS)
    # hue / brightness variation per leaf
    arr = np.asarray(col).astype(np.float32)
    arr *= np.array([shade * (0.92 + rnd.random() * 0.16), shade * (0.95 + rnd.random() * 0.1), shade * (0.9 + rnd.random() * 0.2)])
    col = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), 'RGB')
    # rotate about the petiole (bottom centre of the leaf image) so it attaches at `at`
    col_r = col.rotate(angle, resample=Image.BICUBIC, expand=True)
    al_r = al.rotate(angle, resample=Image.BICUBIC, expand=True)
    nm_r = rotate_normal(nm, angle).rotate(angle, resample=Image.BICUBIC, expand=True, fillcolor=(128, 128, 255))
    # petiole offset after rotation
    t = math.radians(angle)
    px, py = 0, size[1] / 2  # petiole relative to centre (y down)
    rx, ry = px * math.cos(t) + py * math.sin(t), -px * math.sin(t) + py * math.cos(t)
    cx, cy = col_r.size[0] / 2 + rx, col_r.size[1] / 2 + ry
    pos = (int(at[0] - cx), int(at[1] - cy))
    canvas_rgb.paste(col_r, pos, al_r)
    canvas_n.paste(nm_r, pos, al_r)
    canvas_a.paste(al_r, pos, al_r)


def weather(col, al, rnd):
    """A June leaf in a city park is not a new one: no two the same green, one in twenty yellowing, some spotted or eaten, a film of dust."""
    c = np.asarray(col).astype(np.float32); a = np.asarray(al).astype(np.float32); h, w = a.shape; yy, xx = np.mgrid[0:h, 0:w]
    v = 1 + rnd.gauss(0, 0.13); c = c * np.array([v * (1 + rnd.gauss(0, 0.07)), v, v * (1 + rnd.gauss(0, 0.1))])
    u = rnd.random()
    if u < 0.05: c = c * np.array([1.62, 1.16, 0.7])  # yellowing
    elif u < 0.14:  # yellow from the edge inward
        r = np.clip((np.hypot((xx - w / 2) / (w / 2), (yy - h / 2) / (h / 2)) - 0.35) / 0.5, 0, 1)[..., None]; c = c * (1 - r) + c * np.array([1.5, 1.12, 0.7]) * r
    if rnd.random() < 0.2:
        for _ in range(rnd.randint(1, 5)):
            x, y, r = rnd.random() * w, rnd.random() * h, (0.03 + rnd.random() * 0.06) * w
            m = np.clip(1.4 - np.hypot(xx - x, yy - y) / r, 0, 1)[..., None]; c = c * (1 - m * 0.85) + np.array([92, 66, 36]) * m * 0.85
    if rnd.random() < 0.2:
        for _ in range(rnd.randint(1, 4)):
            x, y, r = rnd.random() * w, rnd.random() * h * 0.8, (0.035 + rnd.random() * 0.08) * w
            a = a * np.clip((np.hypot(xx - x, (yy - y) * (0.7 + rnd.random() * 0.6)) - r) / 2 + 0.5, 0, 1)
    d = rnd.random() * 0.14; g = c.mean(axis=2, keepdims=True); c = c * (1 - d) + (g * 0.75 + 30) * d
    return Image.fromarray(np.clip(c, 0, 255).astype(np.uint8), 'RGB'), Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'L')


def spray(leaves, count, scale_frac, tile, rnd):
    rnd2 = random.Random(count[0] * 31 + tile)  # its own stream: the layout stays as it was
    """A branching end spray (close-up pass 2026-12-23): a stem with side twigs carrying ~43 leaves of 15-24 cm on a 1.1 m
    card, some turned away from the card plane. The first plane atlas had 6-8 leaves per 1.4 m card: ~38 cm leaves."""
    rgb, alpha, nrm = Image.new('RGB', (tile, tile)), Image.new('L', (tile, tile), 0), Image.new('RGB', (tile, tile), (128, 128, 255))
    d, da = ImageDraw.Draw(rgb), ImageDraw.Draw(alpha)
    def twig(p0, ang, length, w):
        bend, pts = (rnd.random() - 0.5) * 0.7, []
        x, y, a = p0[0], p0[1], ang
        for _ in range(12):
            pts.append((x, y)); a += bend / 12; x += math.sin(a) * length / 11; y -= math.cos(a) * length / 11
        d.line(pts, fill=(74, 60, 42), width=w); da.line(pts, fill=255, width=w)
        return pts, a
    w = max(2, tile // 170)
    stem, _ = twig((tile * 0.5, tile * 0.985), (rnd.random() - 0.5) * 0.15, tile * 0.76, w + 2)
    twigs = [(stem, 0.35)]
    fine = scale_frac == 0.15  # the plane, 2026-12-31: more, shorter side twigs, and a third of the leaves nearly on edge
    for k, i in enumerate((1, 3, 4, 6, 7, 9) if fine else (2, 4, 6, 8)):
        side = (-1 if k % 2 else 1) * (1 if rnd.random() < 0.9 else -1)
        twigs.append((twig(stem[i], side * (0.75 + rnd.random() * 0.45), tile * (0.36 - 0.03 * k) * (0.85 + rnd.random() * 0.3), w)[0], 0.25))
    n, order = rnd.randint(*count), []
    for i in range(n):
        pts, t0 = twigs[i % len(twigs)]
        t = t0 + (1 - t0) * min(1, ((i // len(twigs)) + rnd.random() * 0.5) / max(1, n // len(twigs) - 1))
        j = min(10, int(t * 11)); dx, dy = pts[j + 1][0] - pts[j][0], pts[j][1] - pts[j + 1][1]
        along = -math.degrees(math.atan2(dx, dy))
        ang = along + (0 if t > 0.97 else (-1 if (i // len(twigs)) % 2 else 1) * (35 + rnd.random() * 45))
        order.append((rnd.random(), pts[j], ang, tile * scale_frac * (0.72 + 0.45 * rnd.random())))
    order.sort(key=lambda o: o[0])
    for k, (_, at, ang, s) in enumerate(order):
        col, al, nm = rnd.choice(leaves); f = (0.22 + 0.25 * rnd.random() if rnd.random() < 0.33 else 0.6 + 0.4 * rnd.random()) if fine else 1.0 if rnd.random() < 0.5 else 0.5 + 0.4 * rnd.random()  # foreshortened: turned off the plane
        sz = (max(4, int(col.size[0] * f)), col.size[1])
        # keep the leaf within the tile (paste clips silently at the edge: a straight cut)
        x, y = at; r = s * 0.98; t = math.radians(ang); ex, ey = x - math.sin(t) * r, y - math.cos(t) * r
        if not (s * 0.45 < ex < tile - s * 0.45 and s * 0.3 < ey < tile - s * 0.3): s *= 0.6
        cw, aw = weather(col.resize(sz), al.resize(sz), rnd2)
        paste_leaf(rgb, alpha, nrm, (cw, aw, pose(nm.resize(sz), al, rnd2)), at, ang, s, 0.55 + 0.45 * (k + 1) / len(order), rnd)
    return rgb, alpha, nrm


def cluster(leaves, arrangement, count, scale_frac, tile, rnd):
    if arrangement == 'spray': return spray(leaves, count, scale_frac, tile, rnd)
    rgb = Image.new('RGB', (tile, tile), (0, 0, 0))
    alpha = Image.new('L', (tile, tile), 0)
    nrm = Image.new('RGB', (tile, tile), (128, 128, 255))
    d = ImageDraw.Draw(rgb)
    da = ImageDraw.Draw(alpha)
    # twig: from bottom centre, gently curved, to near the top
    n = rnd.randint(*count)
    pts = []
    bend = (rnd.random() - 0.5) * 0.25
    for i in range(16):
        t = i / 15
        pts.append((tile * (0.5 + bend * math.sin(t * math.pi)), tile * (0.98 - 0.62 * t)))
    twig_w = max(2, tile // 140)
    bark = (58, 46, 34)
    d.line(pts, fill=bark, width=twig_w)
    da.line(pts, fill=255, width=twig_w)
    nrm_d = ImageDraw.Draw(nrm)
    nrm_d.line(pts, fill=(128, 128, 255), width=twig_w)
    L = tile * scale_frac
    order = []
    for i in range(n):
        t = 0.12 + 0.88 * (i / max(1, n - 1)) if arrangement != 'terminal' else 0.4 + 0.6 * (i / max(1, n - 1))
        idx = min(15, int(t * 15))
        at = pts[idx]
        side = -1 if i % 2 else 1
        if arrangement == 'distichous':
            ang = side * (50 + rnd.random() * 25)
        elif arrangement == 'pinnate':
            ang = side * (35 + rnd.random() * 40)
        elif arrangement == 'terminal':
            ang = (rnd.random() - 0.5) * 160
        else:
            ang = side * (30 + rnd.random() * 45)
        if i == n - 1:
            ang = (rnd.random() - 0.5) * 20  # terminal leaf points along the twig
        s = L * (0.75 + 0.35 * rnd.random()) * (0.8 + 0.2 * t)
        order.append((rnd.random(), at, ang, s))
    order.sort(key=lambda o: o[0])
    for k, (_, at, ang, s) in enumerate(order):
        shade = 0.62 + 0.38 * (k + 1) / len(order)  # back leaves darker: self-shadow inside the cluster
        paste_leaf(rgb, alpha, nrm, rnd.choice(leaves), at, ang, s, shade, rnd)
    return rgb, alpha, nrm


def bleed(rgb, alpha):
    """Fill transparent pixels with blurred leaf colour (no dark fringes when mips average across the edge)."""
    a = np.asarray(alpha).astype(np.float32)[..., None] / 255
    c = np.asarray(rgb).astype(np.float32)
    acc, w = c * a, a.copy()
    out = c.copy()
    for r in (4, 16, 48):
        num = np.asarray(Image.fromarray(np.clip(acc, 0, 255).astype(np.uint8)).filter(ImageFilter.BoxBlur(r))).astype(np.float32)
        den = np.asarray(Image.fromarray(np.clip(w[..., 0] * 255, 0, 255).astype(np.uint8)).filter(ImageFilter.BoxBlur(r))).astype(np.float32)[..., None] / 255
        fill = num / np.maximum(den, 1e-3)
        mask = (a < 0.5) & (den > 0.01)
        out = np.where(mask & (np.abs(out - c) < 1e-3) & (a < 0.5), fill, out)
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), 'RGB')


def grade(img, mul):
    arr = np.asarray(img).astype(np.float32) / 255
    lin = arr ** 2.2 * np.array(mul)
    return Image.fromarray(np.clip(lin ** (1 / 2.2) * 255, 0, 255).astype(np.uint8), 'RGB')


if '--single' in sys.argv:
    # one leaf to a tile, for the real leaves near the eye (NearLeaves.ts): four each of plane, elm, pin oak; stalk at the bottom middle
    T = SIZE // 4; A = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0)); rnd = random.Random(1231)
    for row, key in enumerate(('plane', 'elm', 'pinoak')):
        leaves = extract_leaves(os.path.join(SRC, SPECIES[key][0]))
        for k in range(4):
            col, al, _ = leaves[k % len(leaves)]; f = T * 0.94 / max(col.size); sz = (max(1, round(col.size[0] * f)), max(1, round(col.size[1] * f)))
            col, al = weather(col.resize(sz, Image.LANCZOS), al.resize(sz, Image.LANCZOS), rnd)
            c, a = Image.new('RGB', (T, T)), Image.new('L', (T, T), 0); at = ((T - sz[0]) // 2, T - sz[1] - round(T * 0.02)); c.paste(col, at); a.paste(al, at)
            A.paste(Image.merge('RGBA', (*bleed(grade(c, SPECIES[key][5]), a).split(), a)), (k * T, row * T))
    A.save(os.path.join(OUT, 'leaf_single_albedo.png')); print('leaf_single'); sys.exit()

for key, (leafset, barkset, arrangement, count, scale_frac, leaf_mul, bark_mul) in SPECIES.items():
    if '--only' in sys.argv and key not in sys.argv[sys.argv.index('--only') + 1].split(','): continue
    rnd = random.Random(sum(map(ord, key)) * 7919)
    leaves = extract_leaves(os.path.join(SRC, leafset))
    print(key, leafset, 'leaves cut:', len(leaves))
    tile = SIZE // 2
    A = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
    N = Image.new('RGB', (SIZE, SIZE), (128, 128, 255))
    for t in range(4):
        rgb, alpha, nrm = cluster(leaves, arrangement, count, scale_frac, tile, rnd)
        rgb = bleed(grade(rgb, leaf_mul), alpha)
        x, y = (t % 2) * tile, (t // 2) * tile
        A.paste(Image.merge('RGBA', (*rgb.split(), alpha)), (x, y))
        N.paste(nrm, (x, y))
    A.save(os.path.join(OUT, f'leaf_{key}_albedo.png'))
    N.save(os.path.join(OUT, f'leaf_{key}_normal.png'))
    if not barkset or '--leaves' in sys.argv: continue
    bdir = os.path.join(SRC, barkset)
    bsize = SIZE // 2
    grade(load(find(bdir, '_Color.jpg'), 'RGB').resize((bsize, bsize), Image.LANCZOS), bark_mul).save(os.path.join(OUT, f'bark_{key}_albedo.png'))
    load(find(bdir, '_NormalGL.jpg'), 'RGB').resize((bsize, bsize), Image.LANCZOS).save(os.path.join(OUT, f'bark_{key}_normal.png'))
print('masters ->', OUT)
