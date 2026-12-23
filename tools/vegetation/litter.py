"""
Litter atlas v2 (vegetation stream): leaf drifts and 1974 street litter for the fence and kerb drift.
  python3 -I tools/vegetation/litter.py <ambientcg_src_dir> <out_masters_dir> [--size 2048]
Writes, 4x4 cells, each cell = 0.5 m of ground seen from above (2048: ~1 px per mm):
  litter_albedo.png  RGBA, sRGB colour; alpha = the piece, plus a soft contact-shadow ring (dark, low alpha) so pieces
                     sit in the dirt. The runtime blends (no alpha test), so edges stay sharp and the ring shows.
  litter_nr.png      RGBA linear: RG = tangent-space normal xy (OpenGL, +Y up the image), B = roughness, A = 255
Cells (runtime Litter.ts must agree):
  0-7   leaf drifts: dried leaves photo-scanned (ambientCG LeafSet030, CC0) plus our species' leaves (LeafSet002/010/
        014/016 cut from the leaf masters), browned and dusty, overlapping into drifts with their own normal maps (curl)
  8-10  torn cardboard and paper pieces (ambientCG CardboardSet001, CC0), greyed
  11-12 crumpled newspaper: creased paper scan (ambientCG Paper003, CC0), greyed and yellowed, faint columns of type
  13    specks at true scale: cigarette butts (~3 cm), crown caps (~2.6 cm), ring pull tabs; muted, grimy
  14    paper scraps (ambientCG Paper001/002/005, CC0), torn small
  15    debris: leaf fragments and twig bits (from the leaf cuts)
"""
import os, sys, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

args = sys.argv[1:]
SIZE = int(args[args.index('--size') + 1]) if '--size' in args else 2048
SRC, OUT = args[0], args[1]
HERE = os.path.dirname(os.path.abspath(__file__))
C = SIZE // 4
PX_M = C / 0.5  # pixels per metre
rng = random.Random(1974)
np.random.seed(1974)


def load(path, mode='RGB'):
    return np.asarray(Image.open(path).convert(mode)).astype(np.float32) / 255


def amb(asset, kind):
    return os.path.join(SRC, asset, f'{asset}_2K-JPG_{kind}.jpg')


class Piece:
    """colour (h,w,3) + alpha (h,w) + normal xyz in [-1,1] (h,w,3) + roughness (h,w)"""
    def __init__(self, rgb, a, n, r):
        self.rgb, self.a, self.n, self.r = rgb, a, n, r

    def transformed(self, scale, angle_deg):
        h, w = self.a.shape
        nw, nh = max(2, int(w * scale)), max(2, int(h * scale))
        def rs(x):
            return np.asarray(Image.fromarray(x.astype(np.float32), 'F').resize((nw, nh), Image.BILINEAR).rotate(angle_deg, expand=True, resample=Image.BILINEAR))
        rgb = np.stack([rs(self.rgb[..., i]) for i in range(3)], -1)
        a = rs(self.a); r = rs(self.r)
        nx, ny, nz = (rs(self.n[..., i]) for i in range(3))
        # rotate the normal's xy with the image (counter-clockwise on screen; normal +Y is up the image)
        t = math.radians(angle_deg); c, s = math.cos(t), math.sin(t)
        return Piece(rgb, a, np.stack([nx * c - ny * s, nx * s + ny * c, nz], -1), r)


def cut_components(col, opa, nrm, rough=None, min_px=40, erode=0):
    a = opa > 0.5
    work = ndimage.binary_erosion(a, iterations=erode) if erode else a
    lab, _ = ndimage.label(work)
    out = []
    for k, sl in enumerate(ndimage.find_objects(lab)):
        if sl is None: continue
        if sl[0].stop - sl[0].start < min_px or sl[1].stop - sl[1].start < min_px: continue
        m = lab[sl] == k + 1
        if erode: m = ndimage.binary_dilation(m, iterations=erode) & a[sl]
        pad = 8
        def p(x, v=0.0): return np.pad(x, ((pad, pad), (pad, pad)) + ((0, 0),) * (x.ndim - 2), constant_values=v)
        alpha = p(np.where(m, opa[sl], 0))
        nn = p(nrm[sl] * 2 - 1); nn[alpha == 0] = [0, 0, 1]
        rr = p(rough[sl] if rough is not None else np.full(m.shape, 0.8, np.float32), 0.8)
        out.append(Piece(p(col[sl]), alpha, nn, rr))
    return out


# ---------------------------------------------------------------- sources
leaves = []
if os.path.isdir(os.path.join(SRC, 'LeafSet030')):
    leaves += [('oak', pc) for pc in cut_components(load(amb('LeafSet030', 'Color')), load(amb('LeafSet030', 'Opacity'), 'L'), load(amb('LeafSet030', 'NormalGL')), load(amb('LeafSet030', 'Roughness'), 'L'), min_px=60)]
for sp in ['plane', 'elm', 'pinoak', 'locust']:
    p = os.path.join(HERE, 'masters', f'leaf_{sp}_albedo.png')
    if not os.path.exists(p): continue
    rgba = load(p, 'RGBA'); nrm = load(os.path.join(HERE, 'masters', f'leaf_{sp}_normal.png'))
    # the species masters are twigs with leaves: erode the twigs away, keep single leaves
    leaves += [(sp, pc) for pc in cut_components(rgba[..., :3], rgba[..., 3], nrm, None, min_px=60, erode=7)]
print('leaves:', len(leaves), {k: sum(1 for s, _ in leaves if s == k) for k in set(s for s, _ in leaves)})

card = cut_components(load(amb('CardboardSet001', 'Color')), load(amb('CardboardSet001', 'Opacity'), 'L'), load(amb('CardboardSet001', 'NormalGL')), load(amb('CardboardSet001', 'Roughness'), 'L'), min_px=80)
print('cardboard pieces:', len(card))

LEAF_M = {'oak': 0.11, 'plane': 0.17, 'elm': 0.10, 'pinoak': 0.12, 'locust': 0.035}  # longest side on the ground (m)
LUM = np.array([0.3, 0.59, 0.11], np.float32)


def grade_leaf(pc, t):
    """dried leaf: grey-brown, dusty, low saturation (June: last autumn's leaves and early drop, not autumn colour)"""
    rgb = pc.rgb.copy()
    lum = rgb @ LUM
    tan = np.stack([lum * 1.05 + 0.04, lum * 0.9 + 0.03, lum * 0.62], -1)
    rgb = rgb * (1 - t) + tan * t
    l2 = (rgb @ LUM)[..., None]
    rgb = (l2 + (rgb - l2) * 0.62) * (0.6 + 0.45 * rng.random())
    # silhouette: a dark, curled-up rim inside each leaf's own edge, and darker veins/stem where the scan is darkest
    m = pc.a > 0.5
    rim = m & ~ndimage.binary_erosion(m, iterations=max(2, int(min(pc.a.shape) * 0.035)))
    rim = ndimage.gaussian_filter(rim.astype(np.float32), 1.2)
    rgb = rgb * (1 - 0.42 * rim[..., None])
    vein = np.clip((0.35 - lum) * 3, 0, 1)
    rgb = rgb * (1 - 0.35 * vein[..., None])
    return Piece(np.clip(rgb, 0, 1), pc.a, pc.n, np.full(pc.a.shape, 0.8, np.float32))


def grade_grey(pc, sat=0.25, val=0.8, warm=(1.0, 0.97, 0.9)):
    l = (pc.rgb @ LUM)[..., None]
    rgb = (l + (pc.rgb - l) * sat) * val * np.array(warm, np.float32)
    return Piece(np.clip(rgb, 0, 1), pc.a, pc.n, pc.r)


class Cell:
    def __init__(self):
        self.rgb = np.zeros((C, C, 3), np.float32); self.obj = np.zeros((C, C), np.float32)
        self.n = np.zeros((C, C, 3), np.float32); self.n[..., 2] = 1; self.r = np.full((C, C), 0.9, np.float32)

    def place(self, pc, cx, cy):
        h, w = pc.a.shape
        x0, y0 = int(cx - w / 2), int(cy - h / 2)
        xs, ys = max(0, x0), max(0, y0); xe, ye = min(C, x0 + w), min(C, y0 + h)
        if xe <= xs or ye <= ys: return
        sl = (slice(ys, ye), slice(xs, xe)); psl = (slice(ys - y0, ye - y0), slice(xs - x0, xe - x0))
        a = np.clip(pc.a[psl], 0, 1)[..., None]
        # a piece on top of another: darken the one underneath along its edge (overlap shadow)
        under = ndimage.gaussian_filter(a[..., 0], 3) * (1 - a[..., 0]) * self.obj[sl]
        self.rgb[sl] *= (1 - 0.55 * under)[..., None]
        self.rgb[sl] = self.rgb[sl] * (1 - a) + pc.rgb[psl] * a
        self.n[sl] = self.n[sl] * (1 - a) + pc.n[psl] * a
        self.r[sl] = self.r[sl] * (1 - a[..., 0]) + pc.r[psl] * a[..., 0]
        self.obj[sl] = np.maximum(self.obj[sl], a[..., 0])

    def finish(self, ring_px):
        o = self.obj
        ring = np.clip(ndimage.gaussian_filter(o, ring_px) * 1.6, 0, 1) * (1 - o)
        alpha = np.maximum(o, ring * 0.42)  # contact shadow: soft, dark, low alpha around each piece
        rgb = np.where(o[..., None] > 0, self.rgb, 0.035)
        rim = np.clip(1 - ndimage.gaussian_filter(o, ring_px * 0.5) * 1.15, 0, 1) * o
        rgb = rgb * (1 - 0.35 * rim[..., None])  # and darker where the piece meets the ground
        n = self.n / np.maximum(np.linalg.norm(self.n, axis=-1, keepdims=True), 1e-4)
        n = np.where(o[..., None] > 0, n, np.array([0, 0, 1], np.float32))
        r = np.where(o > 0, self.r, 1.0)
        return rgb, alpha, n, r


def scale_for(pc, metres):
    return metres * PX_M / max(pc.a.shape)


def leaf_drift(i):
    """an elongated drift (long axis along x = along the fence), piled toward the middle"""
    cell = Cell()
    n = rng.randint(18, 30) if i < 6 else rng.randint(8, 14)
    for _ in range(n):
        sp, pc = rng.choice(leaves)
        g = grade_leaf(pc, 0.8 + 0.2 * rng.random())
        t = g.transformed(scale_for(pc, LEAF_M[sp] * rng.uniform(0.75, 1.2)), rng.uniform(0, 360))
        x = C / 2 + rng.gauss(0, C * 0.24); y = C / 2 + rng.gauss(0, C * 0.16)
        cell.place(t, min(max(x, 90), C - 90), min(max(y, 90), C - 90))
    return cell


def cardboard(i):
    cell = Cell()
    for _ in range(rng.randint(1, 2)):
        pc = rng.choice(card)
        g = grade_grey(pc, sat=0.35, val=0.72, warm=(1.0, 0.95, 0.85))
        cell.place(g.transformed(scale_for(pc, rng.uniform(0.12, 0.22)), rng.uniform(0, 360)), C / 2 + rng.uniform(-C * 0.12, C * 0.12), C / 2 + rng.uniform(-C * 0.12, C * 0.12))
    return cell


paper3 = (load(amb('Paper003', 'Color')), load(amb('Paper003', 'NormalGL')))


def fit(x, w, h):
    return np.asarray(Image.fromarray((np.clip(x, 0, 1) * 255).astype(np.uint8)).resize((w, h), Image.LANCZOS)).astype(np.float32) / 255


def newspaper(i):
    """a crumpled sheet ~0.3 x 0.38 m: the creased paper scan (its shading and normals), greyed newsprint, faint type"""
    col, nrm = paper3
    H, W = col.shape[:2]
    w, h = int(0.3 * PX_M), int(0.38 * PX_M)
    sw, sh = int(W * 0.45), int(H * 0.57)
    sx, sy = rng.randint(0, W - sw), rng.randint(0, H - sh)
    c = fit(col[sy:sy + sh, sx:sx + sw], w, h); nn = fit(nrm[sy:sy + sh, sx:sx + sw], w, h) * 2 - 1
    im = Image.new('L', (w, h), 0); d = ImageDraw.Draw(im)
    for colx in range(4):
        x0 = int(w * (0.07 + colx * 0.23))
        y0 = int(h * 0.12)
        while y0 < h * 0.94:
            if rng.random() < 0.88: d.line([(x0, y0), (x0 + int(w * 0.2 * rng.uniform(0.6, 1)), y0)], fill=255, width=2)
            y0 += 8
    d.rectangle([int(w * 0.07), int(h * 0.04), int(w * 0.9), int(h * 0.09)], fill=200)
    type_ = np.asarray(im.filter(ImageFilter.GaussianBlur(0.8))).astype(np.float32) / 255
    lum = c @ LUM
    # the scan is white paper, so its crease shading is faint: stretch it (crumpled sheets read by their facets)
    shade = np.clip(1 + (lum / max(float(lum.mean()), 1e-3) - 1) * 9, 0.35, 1.3)[..., None]
    rgb = np.array([0.6, 0.58, 0.51], np.float32) * shade * (1 - 0.28 * type_[..., None])
    nn[..., :2] *= 3.2  # and the creases' normals
    m = Image.new('L', (w, h), 0); md = ImageDraw.Draw(m)
    # crumpled outline: a squashed, folded polygon with deep notches (not an oval)
    md.polygon([(w / 2 + math.cos(k / 22 * 2 * math.pi) * w * 0.5 * (0.55 + 0.45 * rng.random() ** 0.5), h / 2 + math.sin(k / 22 * 2 * math.pi) * h * 0.5 * (0.55 + 0.45 * rng.random() ** 0.5)) for k in range(22)], fill=255)
    a = np.asarray(m).astype(np.float32) / 255
    pad = 12
    P = Piece(np.pad(rgb, ((pad, pad), (pad, pad), (0, 0))), np.pad(a, pad), np.pad(nn, ((pad, pad), (pad, pad), (0, 0))), np.full((h + 2 * pad, w + 2 * pad), 0.92, np.float32))
    P.n[P.a == 0] = [0, 0, 1]
    cell = Cell(); cell.place(P.transformed(1.0, rng.uniform(-25, 25)), C / 2, C / 2)
    return cell


def flatn(shape):
    n = np.zeros(shape + (3,), np.float32); n[..., 2] = 1; return n


def specks(i):
    """true scale: butts ~3 x 0.8 cm, crown caps ~2.6 cm, ring pull tabs ~2.5 cm; grimy and muted"""
    cell = Cell()
    for _ in range(rng.randint(4, 7)):  # butts: a small cylinder lying down
        L, Wd = int(0.03 * PX_M * rng.uniform(0.7, 1.1)), max(3, int(0.008 * PX_M))
        rgb = np.zeros((Wd + 4, L + 4, 3), np.float32); a = np.zeros((Wd + 4, L + 4), np.float32); n = flatn(a.shape)
        for y in range(Wd + 4):
            v = (y - (Wd + 4) / 2 + 0.5) / (Wd / 2)
            if abs(v) > 1: continue
            for x in range(2, L + 2):
                c = (0.5, 0.4, 0.28) if x < 2 + L * 0.38 else (0.6, 0.58, 0.54)
                if x > L: c = (0.18, 0.16, 0.15)
                rgb[y, x] = np.array(c) * (0.7 + 0.3 * math.sqrt(1 - v * v)); a[y, x] = 1; n[y, x] = [0, -v, math.sqrt(max(0, 1 - v * v))]
        cell.place(Piece(rgb, a, n, np.full(a.shape, 0.85, np.float32)).transformed(1.0, rng.uniform(0, 360)), rng.uniform(50, C - 50), rng.uniform(50, C - 50))
    for _ in range(rng.randint(1, 3)):  # crown caps with a crimped rim
        R = int(0.013 * PX_M); S = 2 * R + 6
        rgb = np.zeros((S, S, 3), np.float32); a = np.zeros((S, S), np.float32); n = flatn(a.shape)
        base = np.array(rng.choice([(0.36, 0.2, 0.17), (0.42, 0.4, 0.3), (0.4, 0.4, 0.41), (0.22, 0.26, 0.32)]))
        for y in range(S):
            for x in range(S):
                dx, dy = x - S / 2 + 0.5, y - S / 2 + 0.5; rr = math.hypot(dx, dy) / R
                if rr > 1 + 0.06 * math.cos(math.atan2(dy, dx) * 21): continue
                rgb[y, x] = base * (0.7 if rr > 0.8 else 1.0) * (0.85 + 0.15 * rng.random()); a[y, x] = 1
                if rr > 0.8: n[y, x] = [dx / (R * 1.6), -dy / (R * 1.6), 0.6]
        cell.place(Piece(rgb, a, n, np.full(a.shape, 0.45, np.float32)), rng.uniform(50, C - 50), rng.uniform(50, C - 50))
    for _ in range(rng.randint(1, 3)):  # ring pull tabs (1974: the detachable kind)
        S = int(0.026 * PX_M); im = Image.new('L', (S, S), 0); d = ImageDraw.Draw(im)
        r = S * 0.22; d.ellipse([S * 0.1, S * 0.3, S * 0.1 + 2 * r, S * 0.3 + 2 * r], outline=255, width=max(2, int(S * 0.08)))
        d.polygon([(S * 0.1 + 2 * r, S * 0.42), (S * 0.95, S * 0.45), (S * 0.95, S * 0.58), (S * 0.1 + 2 * r, S * 0.62)], fill=255)
        a = np.asarray(im).astype(np.float32) / 255
        cell.place(Piece(np.full((S, S, 3), 0.45, np.float32), a, flatn(a.shape), np.full(a.shape, 0.4, np.float32)).transformed(1.0, rng.uniform(0, 360)), rng.uniform(50, C - 50), rng.uniform(50, C - 50))
    return cell


scraps_src = [(load(amb(a, 'Color')), load(amb(a, 'NormalGL'))) for a in ['Paper001', 'Paper002', 'Paper005']]


def scraps(i):
    cell = Cell()
    for _ in range(rng.randint(4, 7)):
        col, nrm = rng.choice(scraps_src)
        w, h = int(rng.uniform(0.03, 0.08) * PX_M), int(rng.uniform(0.02, 0.06) * PX_M)
        sx, sy = rng.randint(0, col.shape[1] - w), rng.randint(0, col.shape[0] - h)
        m = Image.new('L', (w, h), 0); d = ImageDraw.Draw(m)
        d.polygon([(rng.uniform(0, w * 0.2), rng.uniform(0, h * 0.3)), (rng.uniform(w * 0.8, w), rng.uniform(0, h * 0.2)), (rng.uniform(w * 0.75, w), rng.uniform(h * 0.7, h)), (rng.uniform(0, w * 0.25), rng.uniform(h * 0.8, h))], fill=255)
        a = np.asarray(m).astype(np.float32) / 255
        P = grade_grey(Piece(col[sy:sy + h, sx:sx + w], a, nrm[sy:sy + h, sx:sx + w] * 2 - 1, np.full(a.shape, 0.9, np.float32)), sat=0.4, val=0.7)
        cell.place(P.transformed(1.0, rng.uniform(0, 360)), rng.uniform(60, C - 60), rng.uniform(60, C - 60))
    return cell


def debris(i):
    cell = Cell()
    for _ in range(rng.randint(14, 22)):  # leaf fragments
        sp, pc = rng.choice(leaves)
        g = grade_leaf(pc, 0.9)
        h, w = g.a.shape; y0, x0 = rng.randint(0, h // 2), rng.randint(0, w // 2)
        sl = (slice(y0, y0 + h // 2), slice(x0, x0 + w // 2))
        frag = Piece(g.rgb[sl], g.a[sl], g.n[sl], g.r[sl])
        if frag.a.sum() < 50: continue
        cell.place(frag.transformed(scale_for(pc, LEAF_M[sp]) * rng.uniform(0.8, 1.1), rng.uniform(0, 360)), rng.uniform(50, C - 50), rng.uniform(50, C - 50))
    for _ in range(rng.randint(2, 4)):  # twig bits
        L = int(rng.uniform(0.04, 0.1) * PX_M); Wd = max(3, int(0.005 * PX_M))
        a = np.zeros((Wd + 2, L), np.float32); a[1:-1] = 1
        rgb = np.zeros(a.shape + (3,), np.float32); rgb[:] = np.array([0.24, 0.2, 0.16]) * rng.uniform(0.8, 1.1)
        cell.place(Piece(rgb, a, flatn(a.shape), np.full(a.shape, 0.85, np.float32)).transformed(1.0, rng.uniform(0, 360)), rng.uniform(70, C - 70), rng.uniform(70, C - 70))
    return cell


makers = [leaf_drift] * 8 + [cardboard] * 3 + [newspaper] * 2 + [specks, scraps, debris]
alb = np.zeros((SIZE, SIZE, 4), np.float32); nr = np.zeros((SIZE, SIZE, 4), np.float32); nr[..., 3] = 1
for i, mk in enumerate(makers):
    rgb, a, n, r = mk(i).finish(ring_px=(0.004 if i == 13 else 0.012) * PX_M)
    y, x = (i // 4) * C, (i % 4) * C
    alb[y:y + C, x:x + C, :3] = rgb; alb[y:y + C, x:x + C, 3] = a
    nr[y:y + C, x:x + C, 0] = n[..., 0] * 0.5 + 0.5; nr[y:y + C, x:x + C, 1] = n[..., 1] * 0.5 + 0.5; nr[y:y + C, x:x + C, 2] = r
    print('cell', i, mk.__name__, f'{(a > 0.5).mean() * 100:.0f}% covered')

os.makedirs(OUT, exist_ok=True)
Image.fromarray((np.clip(alb, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGBA').save(os.path.join(OUT, 'litter_albedo.png'))
Image.fromarray((np.clip(nr, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGBA').save(os.path.join(OUT, 'litter_nr.png'))
print('litter ->', OUT)
