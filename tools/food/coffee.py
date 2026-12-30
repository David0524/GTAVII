"""Diner coffee: a thick cup and saucer with the house's green line, black coffee to a finger below the rim, a ring where it has been drunk from. All our own."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from foodlib import *
out = sys.argv[2]; reset(); C = lambda *c: np.array(c) / 255.; L = lambda a, b, t: a + (b - a) * np.asarray(t)[..., None]
def lathe(name, prof, seg, vr, ur=(0, 1)):
    """prof (r, z) from the top middle or inner side outward; uv: round = u, along = v range"""
    t = np.r_[0, np.cumsum(np.hypot(*np.diff(np.array(prof), axis=0).T))]; t /= t[-1]; V, F, UV = [], [], []
    for (r, z), q in zip(prof, t):
        for k in range(seg + 1): a = 2 * math.pi * k / seg; V.append((r * math.cos(a), r * math.sin(a), z)); UV.append((ur[0] + (ur[1] - ur[0]) * k / seg, vr[0] + (vr[1] - vr[0]) * q))
    s = seg + 1
    for i in range(len(prof) - 1):
        for k in range(seg): F.append((i * s + k, (i + 1) * s + k, (i + 1) * s + k + 1, i * s + k + 1))
    o = new_mesh(name, V, F, UV); weld(o, 1e-5); return o
SAU = [(0, .0050), (.026, .0050), (.0275, .0066), (.030, .0066), (.045, .0085), (.062, .0145), (.0735, .0195), (.0755, .0196), (.0762, .0182), (.060, .0098), (.043, .0042), (.040, 0), (.036, 0), (.034, .0026), (0, .0028)]
B = .0052; CUPO = [(.0385, .073), (.0402, .0738), (.0418, .0728), (.0415, .060), (.0400, .045), (.0372, .028), (.0325, .012), (.0278, .004), (.0262, 0), (.0235, 0), (.022, .002), (0, .002)]; CUPI = [(0, .0062), (.020, .0068), (.028, .013), (.0325, .028), (.0352, .045), (.0366, .060), (.0385, .073)]
def cup(seg, thin):
    o = CUPO if not thin else CUPO[::2] + [CUPO[-1]] if len(CUPO) % 2 == 0 else CUPO[::2]; i = CUPI if not thin else [CUPI[3], CUPI[5], CUPI[6]]
    return lathe('cupo', [(r, z + B) for r, z in o], seg, (.02, .30)), lathe('cupi', [(r, z + B) for r, z in i], seg, (.32, .48))
def handle(a, b):
    t = np.linspace(0, 1, a); P = np.array([[.0385 + .0265 * math.sin(math.pi * q) ** .8, .058 - .040 * q + .004 * math.sin(math.pi * q)] for q in t]); V, F, UV = [], [], []; d = np.gradient(P, axis=0); d /= np.linalg.norm(d, axis=1)[:, None]
    for i in range(a):
        w = .0062 - .0012 * math.sin(math.pi * t[i]); h = .0040
        for j in range(b): c = 2 * math.pi * j / b; n = np.array([d[i][1], -d[i][0]]); V.append((P[i][0] + n[0] * math.cos(c) * h, math.sin(c) * w, P[i][1] + n[1] * math.cos(c) * h + B)); UV.append((t[i] * .4, .03 + .02 * j / b))
    F = [(i * b + j, i * b + (j + 1) % b, (i + 1) * b + (j + 1) % b, (i + 1) * b + j) for i in range(a - 1) for j in range(b)]; o = face_out(new_mesh('handle', V, F, UV)); set_co(o, co(o) @ np.array([[.82, -.57, 0], [.57, .82, 0], [0, 0, 1]])); return o
LEVEL = .058 + B; RL = .0364
def coffee(rings, seg):
    V, F, UV = [(0, 0, LEVEL)], [], [(.25, .75)]
    for i in range(1, rings + 1):
        r = RL * (i / rings) ** .7
        for k in range(seg): a = 2 * math.pi * k / seg; V.append((r * math.cos(a), r * math.sin(a), LEVEL + .0008 * (i == rings))); UV.append((.25 + .24 * r / RL * math.cos(a), .75 + .24 * r / RL * math.sin(a)))
    F += [(0, 1 + k, 1 + (k + 1) % seg) for k in range(seg)]
    for i in range(1, rings):
        for k in range(seg): p, q = 1 + (i - 1) * seg, 1 + i * seg; F.append((p + k, q + k, q + (k + 1) % seg, p + (k + 1) % seg))
    return new_mesh('coffee', V, F, UV)
def spoon(m, n):
    """lies on the saucer behind the cup"""
    s = np.linspace(0, 1, m); P = []
    for q in s:
        if q < .36: w = .0135 * math.sqrt(max(.0, 1 - ((q - .17) / .19) ** 2)) + .0012; dep = .0040 * (w / .0135)
        else: w = .0030 + .0042 * smooth(.6, 1., q); dep = -.0006
        P.append([(-.066 + .138 * q, y * w, .0185 + .0065 * math.sin(q * math.pi) * .5 - dep * (1 - y * y) + .004 * smooth(.3, .5, q)) for y in np.linspace(-1, 1, n)])
    P = np.array(P); a, b = P.shape[:2]; F = [(i * b + j, i * b + j + 1, (i + 1) * b + j + 1, (i + 1) * b + j) for i in range(a - 1) for j in range(b - 1)]; n0 = a * b; V = np.r_[P.reshape(-1, 3), P.reshape(-1, 3) - [0, 0, .0009]]; F2 = [tuple(k + n0 for k in f[::-1]) for f in F]; ui, vj = np.meshgrid(np.linspace(.52, .72, a), np.linspace(.52, .56, b), indexing='ij'); uv = np.c_[ui.ravel(), vj.ravel()]
    o = face_out(new_mesh('spoon', V, F + F2, np.r_[uv, uv]), True); c, s_ = math.cos(2.5), math.sin(2.5); set_co(o, co(o) @ np.array([[c, s_, 0], [-s_, c, 0], [0, 0, 1]]) + [.012, .050, 0]); return o
N = 1024; g = (np.arange(N) + .5) / N; U, V_ = np.meshgrid(g, g); n1, n2, n3 = noise(N, 6, 1), noise(N, 40, 2), noise(N, 150, 3, 2); pic = np.ones((N, N, 3)) * [.87, .86, .825]; pic *= (.985 + .03 * n1)[..., None]
line = lambda a, b: smooth(a - .0012, a + .0012, V_) * (1 - smooth(b - .0012, b + .0012, V_)); m = np.maximum(line(.066, .082), line(.092, .0955)) * (V_ < .3) * (.9 + .1 * n2); pic = pic * (1 - m[..., None]) + C(38, 82, 58) * m[..., None]
drip = smooth(.40, .455, V_) * smooth(.475, .458, V_) * .30 * smooth(.35, .6, n1) + np.exp(-((V_ - .452) / .003) ** 2) * .35 * (n2 > .4); pic = L(pic, C(150, 104, 62), np.clip(drip, 0, .8))
q = np.hypot(U - .25, V_ - .75) / .24; cof = L(np.ones((N, N, 3)) * C(54, 25, 11), C(142, 66, 28), smooth(.84, 1.0, q)); film = smooth(.5, .75, noise(N, 22, 7)) * smooth(.2, .9, q) * .12; cof = L(cof, C(120, 84, 52), film); rng = np.random.default_rng(4)
fm = smooth(.885, .945, q + .03 * (noise(N, 26, 13) - .5)); cof = L(cof, C(150, 104, 64), fm * .85)          # a thin brown foam where it meets the cup
for _ in range(110):
    a = rng.normal(2.2, .5) if rng.random() < .7 else rng.uniform(0, 6.28); r = rng.uniform(.90, .975); s = rng.uniform(.0025, .0075); d = np.hypot(U - .25 - .24 * r * math.cos(a), V_ - .75 - .24 * r * math.sin(a)); cof = L(cof, C(158, 112, 70), np.exp(-((d - s) / .0011) ** 2) * .8)
pic = np.where(((U < .5) & (V_ > .5))[..., None], cof, pic); st = (U > .5) & (V_ > .5) & (V_ < .6); pic = np.where(st[..., None], np.ones(3) * .52 * (1 + .1 * n3)[..., None], pic)
sq = np.hypot(U - .75, V_ - .8) / .185; sp = np.ones((N, N, 3)) * [.87, .86, .825]; ln = (abs(sq - .90) < .022) | (abs(sq - .955) < .006); sp = np.where(ln[..., None], C(38, 82, 58), sp); slop = smooth(.60, .66, noise(N, 9, 12)) * smooth(.62, .50, sq); sp = L(sp, C(120, 72, 34), slop * .8); pic = np.where(((U > .5) & (V_ > .6))[..., None], sp, pic)
def saucer(seg, idx=None):
    P = SAU if idx is None else [SAU[k] for k in idx]; o = plate(P, seg, .0762); l = o.data.uv_layers[0]; u = uvs(o); l.data.foreach_set('uv', ((u - .5) * 2 * .185 + [.75, .8]).ravel()); return o
def scene(k): o_, i_ = cup([64, 28, 9][k], k > 1); return [o_, i_, handle([14, 7, 4][k], [9, 5, 3][k]), coffee([5, 1, 1][k], [64, 28, 9][k]), spoon([22, 9, 4][k], [5, 3, 2][k]), saucer([64, 20, 9][k], None if k == 0 else [0, 1, 4, 5, 6, 8, 11, 14] if k == 1 else [0, 4, 6, 11])]
def right(o, inside=False):
    V = co(o); vn = np.array([v.normal[:] for v in o.data.vertices]); d = (vn[:, :2] * V[:, :2]).sum()
    if (d < 0) != inside: o.data.flip_normals()
S0 = scene(0); [right(S0[0]), right(S0[1], True)]; tree = bvh(S0)
sh = openness(tree, np.array([[r * math.cos(a), r * math.sin(a), .0004 + float(np.interp(r, [p[0] for p in SAU[:8]], [p[1] for p in SAU[:8]]))] for r in np.linspace(0, .075, 24) for a in np.linspace(0, 6.2832, 48, False)]), np.tile([0., 0, 1], (24 * 48, 1)))[:, 1].reshape(24, 48); ang = (np.arctan2(V_ - .8, U - .75) / 6.2832 % 1) * 48; ao = ndimage.map_coordinates(np.c_[sh, sh[:, :1]], [np.clip(sq * .0762 / .075 * 23, 0, 23), ang], order=1); pic = np.where(((U > .5) & (V_ > .6))[..., None], pic * (.2 + .8 * ao)[..., None], pic); save_png(f'{out}/coffee.png', pic)
PR = [(.95, 0), (.95, 0), (.95, 0), (.97, .03), (.9, 0), (.95, 0)]
def parts(k):
    o = scene(k); right(o[0]); right(o[1], True); return join([arrays(q, (.75, .25, .25), tree, w, s) for q, (w, s) in zip(o, PR)])
write_dish(f'{out}/coffee.bin', 'coffee', [parts(0), parts(1), parts(2)], '*', {})
# ---- drunk down: the same cup, less in it
for name, z in (('coffee_half', .041), ('coffee_end', .0098)):
    LEVEL = z + B; RL = float(np.interp(z, [p[1] for p in CUPI], [p[0] for p in CUPI])) + .0002; S0 = scene(0); right(S0[0]); right(S0[1], True); tree = bvh(S0); write_dish(f'{out}/{name}.bin', name, [parts(0), parts(1), parts(2)], '*', {})
# ---- pieces for a hand: the cup alone, origin in the middle of its handle's opening, +y the handle's side here (so z runs from the handle to the cup); and the saucer it leaves
a_ = math.atan2(-.57, .82); turn = math.pi / 2 - a_; cc, ss = math.cos(turn), math.sin(turn); ORG = [0, .0502, .0380 + B]
for name, z in (('cup_held', .058), ('cup_held_half', .041), ('cup_held_end', .0098)):
    LEVEL = z + B; RL = .0364 if name == 'cup_held' else float(np.interp(z, [p[1] for p in CUPI], [p[0] for p in CUPI])) + .0002; res = []
    for k in range(3): o = scene(k)[:4]; right(o[0]); right(o[1], True); t = bvh(o); [set_co(q, co(q) @ np.array([[cc, ss, 0], [-ss, cc, 0], [0, 0, 1]]) - ORG) for q in o]; t = bvh(o); res.append(join([arrays(q, (.75, .25, .25), t, w, s, in_air(t)) for q, (w, s) in zip(o, PR)]))
    write_dish(f'{out}/{name}.bin', name, res, '*', dict(feet=[]))
res = []
for k in range(3):
    o = scene(k)[4:]; t = bvh(o); l = o[1].data.uv_layers[0]; q = (uvs(o[1]) - [.75, .8]) / .185; g_ = np.clip(np.hypot(q[:, 0], q[:, 1]), .76, 1); l.data.foreach_set('uv', np.c_[.75 - .185 * g_, np.full(len(g_), .8)].ravel())          # the picture has the standing cup's shadow in it: read only its clean left side, all the way round
    res.append(join([arrays(q, (.75, .25, .25), t, w, s) for q, (w, s) in zip(o, PR[4:])]))
write_dish(f'{out}/saucer.bin', 'saucer', res, '*', {})
