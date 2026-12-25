"""Zelnick's counter: a whole pastrami on its board, cut face showing, slices falling from it, the long knife; and a stoneware bowl of half-sour pickles. All our own.
deli.py - out   (after pastrami.py: the bark is that picture's)"""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from foodlib import *
out = sys.argv[2]; reset(); C = lambda *c: np.array(c) / 255.; L = lambda a, b, t: a + (b - a) * np.asarray(t)[..., None]; N = 1024; g = (np.arange(N) + .5) / N; U, V_ = np.meshgrid(g, g); n1, n2, n3 = noise(N, 6, 401), noise(N, 28, 402), noise(N, 120, 403, 2)
T_BARK, T_BRD, T_X = (0, .5, .5), (.5, .75, .25), (.75, .75, .25)          # sheet: pastrami_meat | the board | four quarters: cut face, pickle / knife and crock, brine
# ---- the board's picture: end-worn maple, knife marks, fat and pepper where the meat lies
W_, D_, H_ = .46, .29, .034; X, Y = (U - .5) * W_, (V_ - .5) * D_; rng = np.random.default_rng(40)
stave = np.floor(V_ * 7 + .001); tone = np.random.default_rng(41).uniform(-1, 1, 8)[stave.astype(int)]; gr = ndimage.zoom(noise(256, 64, 404, 3)[:, :16], (4, 64), order=1)[:N, :N]
brd = L(np.ones((N, N, 3)) * C(186, 142, 92), C(150, 104, 60), smooth(-.8, .9, tone)); brd = L(brd, C(124, 82, 46), smooth(.55, .85, gr) * .5); worn = np.exp(-((X / .13) ** 2 + ((Y + .01) / .08) ** 2)); brd = L(brd, C(206, 172, 128), worn * .55 * (.6 + .4 * n2)); brd *= (1 - .35 * (abs((V_ * 7) % 1 - .5) > .488))[..., None]
from PIL import Image, ImageDraw
k = Image.new('L', (N, N)); d = ImageDraw.Draw(k)
for _ in range(330): x, y = rng.normal(560, 170), rng.normal(480, 170); a = rng.normal(1.45, .22); l = rng.uniform(40, 260); d.line([(x, y), (x + l * math.cos(a), y + l * math.sin(a))], fill=int(rng.uniform(60, 200)), width=1)
brd = L(brd, C(96, 62, 34), ndimage.gaussian_filter(np.array(k) / 255., .7) * .75); grease = smooth(.50, .66, n1 * .55 + .45 * np.exp(-(((X - .03) / .12) ** 2 + ((Y + .01) / .09) ** 2)) + .1 * (n2 - .5)); brd = L(brd, brd * C(214, 150, 112), grease * .8)
# ---- quarters
Q = N // 2; u, v = U[:Q, :Q] * 2, V_[:Q, :Q] * 2; m1, m2, m3 = noise(Q, 5, 405), noise(Q, 22, 406), noise(Q, 90, 407, 2)
ex, ey = (u - .5) * 2, (v - .5) * 2; rr = (abs(ex) ** 2.6 + abs(ey) ** 2.6) ** (1 / 2.6); fibre = noise(Q, 64, 408, 2)
cutp = L(np.ones((Q, Q, 3)) * C(172, 98, 84), C(134, 68, 58), smooth(.35, .7, m1)); cutp = L(cutp, C(200, 134, 114), smooth(.5, .8, fibre) * .5); cap_ = ey + .16 * np.sin(ex * 2.2 + 1) + .30 * (m1 - .5); fatb = np.maximum(smooth(.46, .56, cap_ + .06 * (m2 - .5)) * smooth(.98, .86, cap_), smooth(.80, .92, 1 - abs(cap_ + .22) * 9) * smooth(.45, .75, m2) * .8); cutp = L(cutp, C(238, 210, 184), fatb * .92); cutp = L(cutp, C(232, 196, 172), smooth(.72, .86, m2) * .35); ring_ = smooth(.80, .93, rr); cutp = L(cutp, C(184, 84, 78), smooth(.62, .80, rr) * .4); cutp = L(cutp, C(112, 62, 46), smooth(.74, .86, rr + .06 * (m2 - .5)) * .7); cutp = L(cutp, C(38, 24, 19), smooth(.85, .91, rr + .05 * (m2 - .5))); cutp *= (.93 + .14 * m3)[..., None]
pk = L(np.ones((Q, Q, 3)) * C(104, 112, 44), C(72, 84, 32), smooth(.3, .7, m1)); pk = L(pk, C(150, 156, 78), smooth(.55, .95, abs(np.sin(u * math.pi * 9 + 1.5 * m1))) * .30); wart = noise(Q, 86, 409, 1); pk = L(pk, C(140, 146, 78), smooth(.78, .90, wart) * .45); pk = L(pk, C(176, 170, 110), smooth(.10, .0, v) * .6 + smooth(.90, 1., v) * .5)
misc = np.ones((Q, Q, 3)) * [.80, .80, .79]; scr = ndimage.zoom(noise(128, 64, 410, 1)[:, :8], (4, 64), order=1)[:Q, :Q]; misc *= (.97 - .10 * smooth(.75, .92, scr))[..., None]; wd = L(np.ones((Q, Q, 3)) * C(74, 42, 26), C(44, 24, 16), smooth(.4, .7, ndimage.zoom(noise(128, 40, 411, 3)[:, :16], (4, 32), order=1)[:Q, :Q])); misc = np.where((v > .30)[..., None], wd, misc)
crk = L(np.ones((Q, Q, 3)) * C(206, 194, 168), C(188, 172, 142), m1) * (1 - .10 * smooth(.66, .8, m3))[..., None]; crk = np.where((v > .88)[..., None], C(112, 66, 38) * (.9 + .2 * m2)[..., None], crk); misc = np.where((v > .55)[..., None], crk, misc)
br_ = L(np.ones((Q, Q, 3)) * C(150, 146, 78), C(118, 118, 56), m1); k = Image.new('L', (Q, Q)); d = ImageDraw.Draw(k)
for _ in range(150): x, y = rng.uniform(0, Q, 2); a = rng.uniform(0, 6.28); l = rng.uniform(6, 22); d.line([(x, y), (x + l * math.cos(a), y + l * math.sin(a))], fill=255, width=2)
br_ = L(br_, C(52, 74, 26), np.array(k) / 255. * .9); 
for _ in range(26): x, y, r_ = *rng.uniform(.04, .96, 2), rng.uniform(.006, .014); br_ = L(br_, C(206, 186, 118) if _ % 2 else C(46, 34, 24), smooth(r_, r_ * .7, np.hypot(u - x, v - y)))
four = np.zeros((N, N, 3)); four[:Q, :Q] = cutp; four[:Q, Q:] = pk; four[Q:, :Q] = misc; four[Q:, Q:] = br_; save_png(f'{out}/deli_board.png', brd); save_png(f'{out}/deli_more.png', four)
sub = lambda i, j: (lambda a, b: np.c_[(i + .02 + .96 * np.clip(a, 0, 1)) / 2, (j + .02 + .96 * np.clip(b, 0, 1)) / 2]); FACE, PICK, MISC, BRINE = sub(0, 0), sub(1, 0), sub(0, 1), sub(1, 1)
def grid(P, uv, name, wrap=False):
    a, b = P.shape[:2]; F = [(i * b + j, (i + 1) * b + j, (i + 1) * b + (j + 1), i * b + (j + 1)) for i in range(a - 1) for j in range(b - 1)]; o = new_mesh(name, P.reshape(-1, 3), F, uv.reshape(-1, 2)); return o
def outward(o, c=None):
    V = co(o); c = V.mean(0) if c is None else np.array(c); n = np.array([p.normal[:] for p in o.data.polygons]); m = np.array([p.center[:] for p in o.data.polygons]); [o.data.flip_normals() if (n * (m - c)).sum() < 0 else 0]; return o
def board(k):
    b = .006
    hw, hd = W_ / 2, D_ / 2; rows = [(0, 0), (0, H_ - b), (b * .3, H_ - b * .3), (b, H_)] if k < 2 else [(0, 0), (0, H_)]; cor = [6, 3, 1][k]; rc = .022; O = []
    for sx, sy, a0 in ((1, 1, 0), (-1, 1, math.pi / 2), (-1, -1, math.pi), (1, -1, 1.5 * math.pi)): O += [((hw - rc) * sx + rc * math.cos(a0 + t), (hd - rc) * sy + rc * math.sin(a0 + t)) for t in (np.linspace(0, math.pi / 2, cor + 1) if k < 2 else [math.pi / 4])]
    O = np.array(O); m = len(O); V, F, UV = [], [], []
    for ins, z in rows: q = O * [(hw - ins) / hw, (hd - ins) / hd]; V += np.c_[q, np.full(m, z)].tolist(); UV += np.c_[np.clip(q[:, 0] / W_ + .5, .01, .99), np.clip(q[:, 1] / D_ + .5 - (H_ - z) * .0, .01, .99)].tolist()
    F = [(i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j) for i in range(len(rows) - 1) for j in range(m)] + [tuple((len(rows) - 1) * m + j for j in range(m))]; return outward(new_mesh('board', V, F, UV))
lumpA = noise(256, 5, 412, 3); lumpB = noise(256, 16, 413, 3)
CUT = .030          # where the knife stands; the meat runs away from it to -x
def radius(x, a):
    """the piece's outline: a flat thick slab, thinner and rounder at its far end"""
    t = np.clip((CUT - x) / .215, 0, 1); hw = .074 * (1 - .16 * t) * np.sqrt(np.clip(1 - np.clip((t - .72) / .28, 0, 1) ** 2.4, 0, 1)); hh = .0370 * (1 - .22 * t) * np.sqrt(np.clip(1 - np.clip((t - .72) / .28, 0, 1) ** 2.2, 0, 1)); c, s = np.cos(a), np.sin(a); p = 2 / 2.7; i, j = (a / 6.2832 % 1 * 255), (x * 4 % 1 * 255); w = 1 + .26 * (ndimage.map_coordinates(lumpA, [np.atleast_1d(i), np.atleast_1d(j)], order=1, mode='wrap') - .5) + .15 * (ndimage.map_coordinates(lumpB, [np.atleast_1d(i), np.atleast_1d(j)], order=1, mode='wrap') - .5)
    return hw * np.sign(c) * abs(c) ** p * w, hh * np.sign(s) * abs(s) ** p * w
def meat(m, n):
    xs = CUT - .215 * np.r_[np.linspace(0, .5, max(2, m // 2 + 1)), np.linspace(.5, .7, max(2, m // 3 + 1))[1:], 1 - .3 * (1 - np.sin(np.linspace(0, math.pi / 2, max(3, m // 2) + 1)[1:]))]; P, UV = [], []
    for i, x in enumerate(xs):
        a = np.linspace(0, 2 * math.pi, n + 1) - math.pi / 2; y, z = radius(np.full(n + 1, x), a); z = np.maximum(z, -.0335); P.append(np.c_[np.full(n + 1, x) + .004 * np.sin(a * 2 + 1) * (i == 0) * 0, y, z + .0335 + H_]); UV.append(np.c_[.05 + .88 * np.linspace(0, 1, n + 1), np.full(n + 1, .762 + .228 * abs(1 - abs(1 - 2 * (CUT - x) / .215)))])          # true to size; the seam lies underneath
    o = outward(grid(np.array(P), np.array(UV), 'bark')); r = P[0][:-1]; V, U_, F = [r.mean(0).tolist()], [(.5, .5)], []; rings = [.45, .8, 1.] if n > 16 else [1.]
    for q in rings: s = r.mean(0) + (r - r.mean(0)) * q; V += s.tolist(); U_ += np.c_[.5 + s[:, 1] / .150, .5 + (s[:, 2] - H_ - .0335) / .076].tolist()
    F = [(0, 1 + j, 1 + (j + 1) % n) for j in range(n)] + [(1 + (i - 1) * n + j, 1 + i * n + j, 1 + i * n + (j + 1) % n, 1 + (i - 1) * n + (j + 1) % n) for i in range(1, len(rings)) for j in range(n)]; U_ = np.array(U_); f = outward(new_mesh('face', V, F, FACE(U_[:, 0], U_[:, 1])), (-1, 0, .07)); weld(o, 1e-5); r2 = np.random.default_rng(48); V, UV, F = [], [], []; cnt = [420, 70, 0][min(2, 0 if n > 30 else 1 if n > 12 else 2)]
    for _ in range(cnt):          # cracked pepper and coriander stand on it
        x = CUT - .215 * r2.random() ** .9; a = r2.uniform(-.35, math.pi + .35); y, z = (float(q[0]) for q in radius(np.array([x]), np.array([a]))); y2, z2 = (float(q[0]) for q in radius(np.array([x]), np.array([a + .05]))); tn = np.array([0, y2 - y, z2 - z]); tn /= np.linalg.norm(tn) + 1e-9; nn = np.array([0, tn[2], -tn[1]]); nn *= 1 if nn[1] * y + nn[2] * z > 0 else -1; s = r2.uniform(.0009, .0021); th = r2.uniform(0, 6.28); e1, e2 = np.array([1, 0, 0]) * math.cos(th) + tn * math.sin(th), -np.array([1, 0, 0]) * math.sin(th) + tn * math.cos(th); c = np.array([x, y, z + .0335 + H_]) - nn * .0004; b = len(V); V += [(c + e1 * s * r2.uniform(.7, 1.2)).tolist(), (c + e2 * s * r2.uniform(.7, 1.2)).tolist(), (c - e1 * s * r2.uniform(.7, 1.2)).tolist(), (c - e2 * s * r2.uniform(.7, 1.2)).tolist(), (c + nn * s * r2.uniform(.6, 1.1)).tolist()]; UV += [(r2.uniform(.04, .96), r2.uniform(.77, .985))] * 5; F += [(b, b + 1, b + 4), (b + 1, b + 2, b + 4), (b + 2, b + 3, b + 4), (b + 3, b, b + 4)]
    pep = [(outward(new_mesh('pepper', V, F, UV), (CUT - .1, 0, H_ + .03)), T_BARK, .10, .05)] if cnt else []; return [(o, T_BARK, .16, .06), (f, T_X, .86, .45)] + pep
def slices(cnt, a, b):
    """each leans on the one before; the last lie flat, curling"""
    r = np.random.default_rng(44); o = []
    for q in range(cnt):
        lean = [.20, .42, .72, 1.18, 1.46, 1.52, 1.5][q]; sc = r.uniform(.86, 1.06); fl = 1 if r.random() < .5 else -1; x0 = CUT + .010 + .0125 * q + (.012 * (q - 2) if q > 2 else 0); dy = r.normal(0, .005) + (0 if q < 4 else (.018 if q % 2 else -.022)); tw = r.normal(0, .06) * (1 + (q > 3) * 3); c0, s0 = math.cos(lean), math.sin(lean); P, UV = [], []; ph = r.uniform(0, 6.28, 3); base = H_ + .0006 + max(0, q - 3) * .0034
        for i in range(a + 1):
            t = i / a; row, ur = [], []
            for j in range(b + 1):
                e = j / b * 2 - 1; hw = .070 * math.sqrt(max(0, 1 - abs(2 * t - 1) ** 3.2)) * .97 * sc + .003; y = e * hw; h = t * .069 * (1.5 - sc * .5 if sc > 1 else sc); bend = .010 * math.sin(math.pi * t) * (1 if q < 3 else .35) + .0030 * math.sin(e * 4 + ph[0] + t * 3) + (.004 * e * e * math.sin(ph[1]) if q > 2 else 0); xx = x0 + h * s0 + bend * c0; z = base + h * c0 + (.0016 + .0016 * math.sin(e * 5 + ph[2]) * t if lean > 1 else 0) + max(0, bend * s0 * .8); row.append((xx + y * math.sin(tw), dy + y * math.cos(tw), z)); ur.append((.5 + fl * e * hw / sc / .150, .04 + .92 * t))
            P.append(row); UV.append(FACE(*np.array(ur).T))
        s = grid(np.array(P), np.array(UV), 'slice'); up = np.array([p.normal[:] for p in s.data.polygons]).sum(0); [s.data.flip_normals() if up[0] * c0 + up[2] * s0 < 0 else 0]; md = s.modifiers.new('s', 'SOLIDIFY'); md.thickness = .0030; md.offset = -1; me = bpy.data.meshes.new_from_object(s.evaluated_get(bpy.context.evaluated_depsgraph_get())); s.modifiers.clear(); s.data = me; me.shade_smooth(); o.append((s, T_X, .84, .45))
    return o
def knife(k):
    n = [10, 5, 2][k]; P, UV = [], []
    for q in np.linspace(0, 1, n + 1): h = .034 * (1 - max(0, (q - .82) / .18) ** 2 * .75); P.append([(.300 * q, y, z) for y, z in ((0, .0011), (h * .5, .0014), (h, .0004), (h, -.0002), (0, -.0011), (0, .0011))]); UV.append(MISC(np.full(6, q), np.array([.02, .12, .24, .25, .27, .28])))
    bl = outward(grid(np.array(P), np.array(UV), 'blade')); P, UV = [], []; m = [10, 6, 4][k]
    for q in ([0, .012, .05, .18, .5, .85, .97, 1.] if k == 0 else [0, .04, .5, 1.] if k == 1 else [0, .1, 1.]): w = (.0125 + .0025 * math.sin(q * 5)) * (.04 if q == 0 else .72 if q < .03 else 1); a = np.linspace(0, 2 * math.pi, m + 1); P.append(np.c_[np.full(m + 1, -.128 * (1 - q)), .013 + w * np.cos(a), .0075 * np.sin(a) * (.05 if q == 0 else .72 if q < .03 else 1)]); UV.append(MISC(np.full(m + 1, q), .33 + .2 * a / 6.2832))
    hd = outward(grid(np.array(P), np.array(UV), 'grip')); r = [(bl, T_X, 1., 0), (hd, T_X, .5, .02)]; t = 1.0; c, s = math.cos(t), math.sin(t)
    for o, *_ in r: set_co(o, co(o) @ np.array([[c, s, 0], [-s, c, 0], [0, 0, 1]]) + [.085, -.165, 0]); v = co(o); v[:, 2] += H_ + .0078; set_co(o, v)
    return r
def bits(n):
    r = np.random.default_rng(46); V, F, UV = [], [], []
    for _ in range(n): x, y, s, b = r.normal(.05, .05), r.normal(0, .055), r.uniform(.0008, .0030), len(V); V += [(x + s * a * r.uniform(.6, 1.4), y + s * c * r.uniform(.6, 1.4), H_ + z * s * .7) for a, c, z in ((1, 0, .2), (0, 1, .2), (-1, 0, .2), (0, -1, .2), (0, 0, 1))]; UV += [(r.uniform(.1, .9), r.uniform(.80, .95))] * 5; F += [(b, b + 1, b + 4), (b + 1, b + 2, b + 4), (b + 2, b + 3, b + 4), (b + 3, b, b + 4)]
    return [(new_mesh('bits', V, F, UV), T_BARK, .5, .1)]
# ---- the pickle bowl: brown-lipped stoneware, brine, half-sours lying in it
BO = [(.118, .092), (.121, .088), (.117, .070), (.104, .034), (.084, .008), (.070, 0), (0, .001)]; BI = [(0, .012), (.070, .013), (.096, .036), (.108, .070), (.112, .088), (.118, .092)]
def lathe(p, seg, v0, v1, inside):
    V, UV = [], []
    for i, (r, z) in enumerate(p): a = np.linspace(0, 2 * math.pi, seg + 1); V.append(np.c_[r * np.cos(a), r * np.sin(a), np.full(seg + 1, z)]); UV.append(MISC(np.linspace(0, 1, seg + 1), np.full(seg + 1, v0 + (v1 - v0) * i / (len(p) - 1))))
    o = grid(np.array(V), np.array(UV), 'crock'); weld(o, 1e-5); outward(o, (0, 0, .06)); [o.data.flip_normals() if inside else 0]; return o
def pickle(L_, r, bend, a, b, seed):
    q = np.random.default_rng(seed); P, UV = [], []; ph = q.uniform(0, 6.28, 2)
    for t in (np.linspace(0, 1, a + 1) if a < 6 else (1 - np.cos(np.linspace(0, math.pi, a + 1))) / 2):
        rad = r * max(.02, (1 - abs(2 * t - 1) ** 3.4)) ** .55; an = np.linspace(0, 2 * math.pi, b + 1); w = rad * (1 + .05 * np.sin(an * 3 + ph[0] + t * 2) + (.05 * np.sin(an * 7 + t * 31 + ph[1]) if a > 8 else 0)); P.append(np.c_[np.full(b + 1, (t - .5) * L_), bend * (1 - (2 * t - 1) ** 2) + w * np.cos(an), w * np.sin(an)]); UV.append(PICK(an / 6.2832, np.full(b + 1, .03 + .94 * t)))
    o = grid(np.array(P), np.array(UV), 'pickle'); weld(o, 1e-5); return outward(o)
LIE = [(-.030, -.040, .068, .3, .05, .118, .0185), (.028, .030, .070, 2.7, -.04, .112, .0190), (-.036, .036, .069, 1.2, .03, .104, .0175), (.048, -.026, .070, 1.0, .08, .100, .0180), (.004, -.004, .092, .75, .10, .122, .0195), (-.012, .008, .060, 2.0, .0, .11, .0175)]
def bowl(k):
    sg = [40, 18, 9][k]; O = BO if k < 2 else [BO[i] for i in (0, 3, 5)]; I = BI if k < 2 else [BI[i] for i in (2, 5)]; r = [(lathe(O, sg, .97, .57, False), T_X, .90, .02), (lathe(I, sg, .57, .97, True), T_X, .90, .02)]; ps = LIE if k < 2 else LIE[:5]
    for i, (x, y, z, rot, tilt, ln, rd) in enumerate(ps): p = pickle(ln, rd, .006 * (-1) ** i, [16, 6, 3][k], [14, 7, 4][k], 60 + i); c, s = math.cos(rot), math.sin(rot); v = co(p); v[:, 2] += v[:, 0] * tilt; set_co(p, v @ np.array([[c, s, 0], [-s, c, 0], [0, 0, 1]]) + [x, y, z]); r.append((p, T_X, .95, .35))
    a = np.linspace(0, 2 * math.pi, sg + 1)[:-1]; R_ = .1075; V = [(0, 0, .069)] + [(R_ * math.cos(t), R_ * math.sin(t), .069) for t in a]; w = np.array(V); r.append((outward(new_mesh('brine', V, [(0, 1 + j, 1 + (j + 1) % sg) for j in range(sg)], BRINE(.5 + w[:, 0] / .23, .5 + w[:, 1] / .23)), (0, 0, -1)), T_X, .97, .25)); return r
def whole(k): return [(board(k), T_BRD, .45, .05)] + meat([12, 6, 3][k], [40, 18, 8][k]) + slices([6, 4, 2][k], [8, 4, 2][k], [10, 4, 2][k]) + knife(k) + (bits(46) if k == 0 else [])
for name, fn, feet in (('pastrami_board', whole, [[0, 0, W_ / 2, D_ / 2]]), ('pickle_bowl', bowl, None)):
    out3 = []
    for k in range(3): it = fn(k); t = bvh([q[0] for q in it]); out3.append(join([arrays(o, tl, t, w, s) for o, tl, w, s in it]))
    write_dish(f'{out}/{name}.bin', name, out3, 'case', dict(feet=feet) if feet else {})
