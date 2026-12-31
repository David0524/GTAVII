"""What lies beside a plate: fork, knife and spoon on a folded paper napkin; and a glass ketchup bottle. All our own. Their picture has the same place on every sheet."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from foodlib import *
out = sys.argv[2]; reset(); C = lambda *c: np.array(c) / 255.; L = lambda a, b, t: a + (b - a) * np.asarray(t)[..., None]; TILE = (.75, 0, .25)
def loft(rows, name, uv):
    """rows of cross sections (each b points, closed round); uv = (u0, v0, du, dv)"""
    P = np.array(rows, float); a, b = P.shape[:2]; F = [(i * b + j, (i + 1) * b + j, (i + 1) * b + (j + 1) % b, i * b + (j + 1) % b) for i in range(a - 1) for j in range(b)] + [tuple(range(b)), tuple((a - 1) * b + j for j in range(b))[::-1]]
    ui, vj = np.meshgrid(np.linspace(0, 1, a), np.linspace(0, 1, b), indexing='ij'); return face_out(new_mesh(name, P.reshape(-1, 3), F, np.c_[uv[0] + uv[2] * ui.ravel(), uv[1] + uv[3] * vj.ravel()]))
STEEL = (.02, .02, .40, .16)
def flat(x, w, z, h, y=0, n=8):
    """a lens-shaped section across y"""
    t = np.linspace(0, 2 * math.pi, n, False); sq = lambda s: math.copysign(abs(s) ** .55, s); return [(x, y + w * math.cos(a), z + h * sq(math.sin(a))) for a in t]          # stamped sheet: flat with rolled edges, not a lens
prof = lambda q, pts: float(np.interp(q, *zip(*pts)))
END = .080
def along(m):
    if m < 4: return [0, END * .5, 1.]
    e = [0, .10, .30, .62, 1.] if m > 8 else [0, .35, 1.] if m > 4 else [0, 1.]; return [END * v for v in e] + list(np.linspace(END, 1, max(2, m - len(e) + 2))[1:])          # the round end gets its own steps
def handle(q): return prof(q, [(0, .0092), (.08, .0092), (.24, .0076), (.52, .0042), (.80, .0033), (1, .0040)]) * (math.sqrt(1 - (1 - min(1, q / END)) ** 2) * .97 + .03), .0026 + .0050 * math.sin(math.pi * min(1, q * 1.02)) , prof(q, [(0, .0007), (.5, .0010), (1, .0012)])
def fork(m, n):
    r = [flat(-.095 + .115 * q, *handle(q), n=n) for q in along(m)]
    for q in np.linspace(.1, 1, max(3, m // 3)): x = .020 + .030 * q; r.append(flat(x, prof(q, [(0, .0040), (.5, .0105), (1, .0125)]), .0026 + .0034 * q, .0012, n=n))
    o = [loft(r, 'fork', STEEL)]
    for k in range(4):
        y = (k - 1.5) * .0068; o.append(loft([flat(.049 + .044 * q, .0023 * (1 - .45 * q), .0060 + .0060 * math.sin(math.pi * q * .9) * .75 - .0030 * q, .0010 * (1 - .3 * q), y * (1 - .04 * q), n=max(4, n - 2)) for q in np.linspace(0, 1, max(3, m // 3))], 'fork', STEEL))
    return o
def knife(m, n):
    r = [flat(-.105 + .105 * q, handle(q)[0] * .92, .0034, min(.0022, .0010 + .02 * q), n=n) for q in along(m)]
    for q in list(np.linspace(.06, .84, max(2, m - 5))) + ([.90, .95, .98, 1.] if m > 8 else [.94, 1.] if m > 4 else [1.]): w = prof(q, [(0, .0050), (.12, .0088), (.75, .0100), (.86, .0092), (.94, .0066), (.98, .0036), (1, .0010)]); r.append(flat(.002 + .108 * q, w, .0032, .0011 * (1 - .4 * q), y=prof(q, [(0, 0), (.75, .0008), (1, .0060)]), n=n))
    return [loft(r, 'knife', STEEL)]
def spoon(m, n):
    r = [flat(-.095 + .117 * q, (lambda w, z, h: (w, z + .0040 * smooth(.62, 1., q), h))(*handle(q))[0], handle(q)[1] + .0040 * smooth(.62, 1., q), handle(q)[2], n=n) for q in along(m)]          # the neck climbs to the bowl's lip
    if m > 4: r.append(flat(.0275, .0030, .0040, .0008, n=n))
    o = [loft(r, 'spoon', STEEL)]; a, b = max(4, m // 2) * 2, max(4, n); P = []
    for i in range(a + 1):
        q = i / a; w = .0205 * math.sin(math.acos(max(-1, min(1, 1 - 2 * q)))) ** .9 * (1 - .12 * q) + .0002
        for j in range(b + 1): t = j / b * 2 - 1; P.append((.018 + .058 * q, w * t, .0082 - .0062 * (1 - t * t) * math.sin(math.pi * (.10 + .86 * q)) ** .8))
    F = [(i * (b + 1) + j, (i + 1) * (b + 1) + j, (i + 1) * (b + 1) + j + 1, i * (b + 1) + j + 1) for i in range(a) for j in range(b)]; k = len(P); P = np.array(P); F += [tuple(q + k for q in f[::-1]) for f in F]; uv = np.c_[STEEL[0] + .17 + (P[:, 0] - .018) / .058 * .21, STEEL[1] + .08 + P[:, 1] * 3]; bw = new_mesh('spoon', np.r_[P, P - [0, 0, .0011]], F, np.r_[uv, uv])
    if sum(p.normal.z for p in list(bw.data.polygons)[:a * b]) < 0: bw.data.flip_normals()
    return o + [bw]
def place(os_, x, y, rot, dz=0):
    c, s = math.cos(rot), math.sin(rot)
    for o in os_: set_co(o, co(o) @ np.array([[c, s, 0], [-s, c, 0], [0, 0, 1]]) + [x, y, dz])
    return os_
NW, NH = .085, .165
def napkin(m, n):
    """a square folded to a third: three soft layers whose edges don't quite meet"""
    o = []; r = np.random.default_rng(6)
    for k in range(3):
        a, b = (m, n) if k == 2 else (max(2, m // 2), max(2, n // 2)); P = []
        dx, dy, sk = r.normal(0, .0012), r.normal(0, .0014), r.normal(0, .010)
        for i in range(a + 1):
            for j in range(b + 1): u, v = i / a * 2 - 1, j / b * 2 - 1; e = max(abs(u), abs(v)); x, y = u * NW / 2 + dx + sk * v * .02, v * NH / 2 + dy + sk * u * .02; P.append((x, y, .0019 + k * .0007 + .0011 * smooth(.62, 1., e) * (.4 + .6 * math.sin(u * 3 + v * 2.2 + k)) * (k == 2) + .0005 * math.sin(u * 5 + k) * math.sin(v * 7 + 1)))
        P = np.array(P); F = [(i * (b + 1) + j, (i + 1) * (b + 1) + j, (i + 1) * (b + 1) + j + 1, i * (b + 1) + j + 1) for i in range(a) for j in range(b)]; uv = np.c_[.5 + .48 * (P[:, 0] / NW + .5), .02 + .46 * (P[:, 1] / NH + .5)]; ob = new_mesh('napkin', P, F, uv); [ob.data.flip_normals() if sum(p.normal.z for p in ob.data.polygons) < 0 else 0]; o.append(ob)
    return o
BOT = [(0, .0025), (.024, .0010), (.0275, 0), (.0300, .0030), (.0305, .010), (.0300, .020), (.0300, .072), (.0300, .080), (.0285, .092), (.0235, .108), (.0175, .124), (.0140, .140), (.0130, .150)]; CAP = [(.0130, .150), (.0168, .1505), (.0170, .153), (.0170, .166), (.0160, .1690), (.0, .1695)]
def bottle(seg, thin):
    def turn(p, name, v0, v1, facet):
        V, F, UV = [], [], []; t = np.r_[0, np.cumsum(np.hypot(*np.diff(np.array(p), axis=0).T))]; t /= t[-1]
        for (r, z), q in zip(p, t):
            for k in range(seg + 1): a = 2 * math.pi * k / seg; f = 1 - .050 * facet * (smooth(.012, .022, z) * smooth(.150, .115, z)) * (1 - abs(math.cos(a * 4))) ** 1.3; V.append((r * f * math.cos(a), r * f * math.sin(a), z)); UV.append((k / seg, v0 + (v1 - v0) * (z - p[0][1] if name == 'glass' else q) / (p[-1][1] - p[0][1] if name == 'glass' else 1)))
        s = seg + 1
        for i in range(len(p) - 1):
            for k in range(seg): F.append((i * s + k, i * s + k + 1, (i + 1) * s + k + 1, (i + 1) * s + k))
        o = new_mesh(name, V, F, UV); weld(o, 1e-5); W = co(o); vn = np.array([v.normal[:] for v in o.data.vertices]); [o.data.flip_normals() if (vn[:, :2] * W[:, :2]).sum() < 0 else 0]; return o
    b = BOT[2:] if not thin else [BOT[k] for k in ((2, 4, 6, 8, 10, 12) if thin == 1 else (2, 6, 9, 12))]; c = CAP if not thin else [CAP[k] for k in ((0, 2, 3, 5) if thin == 1 else (0, 3, 5))]; return [turn(b, 'glass', .52, .92, 1), turn(c, 'cap', .935, .99, 0)]
# ---- the one picture (512 px in a sheet): steel, paper, bottle
N = 1024; g = (np.arange(N) + .5) / N; U, V_ = np.meshgrid(g, g); n1, n2, n3 = noise(N, 6, 1), noise(N, 40, 2), noise(N, 200, 3, 2)
pic = np.ones((N, N, 3)) * [.86, .855, .84]; scr = ndimage.zoom(noise(256, 128, 4, 1)[:, :8], (4, 128), order=1)[:N, :N]; pic *= (.97 + .04 * n1 - .13 * smooth(.80, .92, scr) + .05 * smooth(.2, .08, scr))[..., None]          # years of washing: fine scratches along the metal
vs = (V_ - STEEL[1]) / STEEL[3]; us = (U - STEEL[0]) / STEEL[2]; line_ = (np.exp(-((vs - .10) / .012) ** 2) + np.exp(-((vs - .40) / .012) ** 2)) * smooth(.36, .28, us) * smooth(.02, .05, us) * (vs < .55); pic *= (1 - .45 * np.clip(line_, 0, 1))[..., None]          # the stamped line round the handle's end
pic = np.where(((U < .12) & (V_ > .38) & (V_ < .5))[..., None], L(np.ones((N, N, 3)) * C(186, 124, 66), C(110, 62, 28), n2), pic)          # toast crumbs
pa = np.ones((N, N, 3)) * [.90, .895, .875]; emb = (np.sin(U * 2 * math.pi * 95) * np.sin(V_ * 2 * math.pi * 95)) ; ed = np.minimum(np.minimum(U - .5, 1 - U), np.minimum(V_, .5 - V_)); pa *= (1 - .025 * n3 - .035 * smooth(.2, .9, emb) * smooth(.045, .035, ed))[..., None]
red = lambda z: smooth(.60, .64, z)
z = (V_ - .52) / .40; ket = L(np.ones((N, N, 3)) * C(150, 20, 12), C(112, 10, 8), n1); film = smooth(.66, .72, z + .10 * (noise(N, 7, 8) - .5) + .05 * (n2 - .5)); ket = L(ket, C(92, 40, 34), film * .62); ket = L(ket, C(186, 60, 44), smooth(.62, .8, n2) * film * .5); ket = np.where((z < .02)[..., None], ket * .6, ket)
from PIL import Image, ImageDraw, ImageFont
lab = Image.new('RGB', (N, 340), (238, 230, 208)); d = ImageDraw.Draw(lab)
import glob; fp = [f for f in glob.glob('/usr/share/fonts/**/*.ttf', recursive=True) if 'Serif-Bold.' in f or 'SerifBold' in f] or [f for f in glob.glob('/usr/share/fonts/**/*.ttf', recursive=True) if 'Bold' in f]; print('font', fp[:1]); ft = lambda s: ImageFont.truetype(fp[0], s) if fp else ImageFont.load_default(s)
for ox in (0, N // 2): w = N // 2; d.rectangle((ox + 14, 14, ox + w - 14, 326), outline=(150, 24, 18), width=7); d.text((ox + w / 2, 92), 'TOMATO', font=ft(66), fill=(150, 24, 18), anchor='mm'); d.text((ox + w / 2, 188), 'KETCHUP', font=ft(82), fill=(150, 24, 18), anchor='mm'); d.text((ox + w / 2, 276), 'NET WT. 14 OZ.', font=ft(34), fill=(60, 50, 40), anchor='mm')
lp = np.asarray(lab, float)[::-1] / 255.; zy = np.clip(((z - .15) / .33) * 339, 0, 339).astype(int); lbl = lp[zy, (U * N).astype(int)]; lbl = L(lbl, C(150, 100, 70), smooth(.62, .8, noise(N, 12, 9)) * .3); on = (z > .15) & (z < .48) & (abs((U * 2) % 1 - .5) < .43); ket = np.where(on[..., None], lbl, ket)
cap = np.ones((N, N, 3)) * [.88, .87, .84]; cap *= (1 - .10 * (np.sin(U * 2 * math.pi * 36) > .2))[..., None]; crust = smooth(.952, .936, V_ + .012 * (n2 - .5)); cap = L(cap, C(92, 14, 8), crust * .9)
pic = np.where(((U > .5) & (V_ < .5))[..., None], pa, pic); pic = np.where((V_ > .5)[..., None], np.where((V_ > .93)[..., None], cap, ket), pic); save_png(f'{out}/setting.png', pic)
label_w = lambda o: np.where((lambda u: (abs((u[:, 0] * 2) % 1 - .5) < .43) & (((u[:, 1] - .52) / .40) > .15) & (((u[:, 1] - .52) / .40) < .48))(np.array([uvs(o)[np.nonzero(loops(o) == k)[0][0]] for k in range(len(o.data.vertices))])), .35, .97)
def crumbs(n):
    r = np.random.default_rng(17); V, F, UV = [], [], []
    for m in range(n):
        x, y = (r.normal(-.02, .05), r.normal(-.150, .012)) if m < n * .7 else (r.normal(.135, .010), r.normal(.03, .05)); s = r.uniform(.0005, .0014); b = len(V); V += [(x + s * r.uniform(.6, 1.3) * a, y + s * r.uniform(.6, 1.3) * c, z * s * r.uniform(.6, 1.1)) for a, c, z in ((1, 0, .3), (0, 1, .3), (-1, 0, .3), (0, -1, .3), (0, 0, 1.))]; UV += [(r.uniform(.02, .10), r.uniform(.40, .48))] * 5; F += [(b, b + 1, b + 4), (b + 1, b + 2, b + 4), (b + 2, b + 3, b + 4), (b + 3, b, b + 4)]
    return new_mesh('crumbs', V, F, UV)
def pressed(l, z=0.):
    d = min(co(o)[:, 2].min() for o in l); [set_co(o, co(o) - [0, 0, d - z]) for o in l]; return l          # nothing hovers
def table(k, w=0.):
    s = [(14, 8), (6, 5), (3, 4)][k]; nx = -.0; it = [(q, .06, .35) for q in place(napkin([10, 4, 2][k], [16, 6, 2][k]), -.175 - w, 0, 0)]; it += [(q, 1., 0) for q in place(fork(*s), -.175 - w, -.002, math.pi / 2 + .03, .0036)]; it += [(q, 1., 0) for q in pressed(place(knife(*s), .150 + w, -.004, math.pi / 2 - .02), .0002)]; it += [(q, 1., 0) for q in pressed(place(spoon(*s), .182 + w, -.006, math.pi / 2 + .02), .0002)]; it += [(crumbs(26), .1, .2)] if k == 0 and not w else []; return it
for name, wide in (('setting', 0.), ('setting_wide', .040)):          # wide: round a platter
    S0 = table(0, wide); tr = bvh([q[0] for q in S0]); write_dish(f'{out}/{name}.bin', name, [join([arrays(q, TILE, tr, w, s) for q, w, s in table(k, wide)]) for k in range(3)], '*', dict(feet=[[-.175 - wide, 0, .043, .083], [.150 + wide, .056, .0085, .050], [.151 + wide, -.052, .0100, .056], [.182 + wide, .044, .0080, .050], [.183 + wide, -.042, .0195, .028]]))
def crumpled(m):
    """the napkin after the meal: pressed in a fist and let go"""
    f1, f2, f3 = noise(128, 4, 801, 2), noise(128, 7, 802, 2), noise(128, 13, 803, 2); at_ = lambda f, u, v: float(f[int((u * .5 + .5) * 127), int((v * .5 + .5) * 127)]); P, T = [], []
    for u in np.linspace(-1, 1, m + 1):
        for v in np.linspace(-1, 1, m + 1): r = math.hypot(u, v) / 1.4142; ridge = 1 - abs(2 * at_(f1, u, v) - 1) * 1.7; r2 = 1 - abs(2 * at_(f2, u, v) - 1) * 1.9; P.append((u * .052 * (1 - .25 * r * r) + .016 * (at_(f1, v, u) - .5), v * .043 * (1 - .25 * r * r) + .010 * (at_(f2, u, v) - .5), max(.0008, .004 + .027 * max(0, ridge) ** .7 * (1 - .60 * r) + .0065 * r2 * (1 - .4 * r) + .0016 * (at_(f3, v, u) - .5)))); T.append((.5 + .48 * (u * .5 + .5), .02 + .46 * (v * .5 + .5)))
    F = [(i * (m + 1) + j, (i + 1) * (m + 1) + j, (i + 1) * (m + 1) + j + 1, i * (m + 1) + j + 1) for i in range(m) for j in range(m)]; o = new_mesh('napkin', P, F, T); [o.data.flip_normals() if sum(p.normal.z * p.area for p in o.data.polygons) < 0 else 0]; return o
rs = []
for m in (26, 10, 5): q_ = crumpled(m); rs.append(join([arrays(q_, TILE, bvh([q_]), .04, .85)]))
write_dish(f'{out}/napkin_used.bin', 'napkin_used', rs, '*', {})
# ---- pieces for a hand (movement's frames; here z up and the tines toward -y): the fork's origin on its handle's axis, 80 mm from the end
def held_fork(k): s = [(14, 8), (6, 5), (3, 4)][k]; r = place(fork(*s), 0, 0, -math.pi / 2); [set_co(o, co(o) + [0, -.015, -handle(.080 / .115)[1]]) for o in r]; return r
write_dish(f'{out}/fork_held.bin', 'fork_held', [join([arrays(q, TILE, bvh(held_fork(k)), 1., 0) for q in held_fork(k)]) for k in range(3)], '*', dict(feet=[]))
S0 = [q for q in table(0) if not q[0].name.startswith('fork')]; tr = bvh([q[0] for q in S0]); write_dish(f'{out}/setting_nofork.bin', 'setting_nofork', [join([arrays(q, TILE, tr, w, s) for q, w, s in table(k) if not q.name.startswith('fork')]) for k in range(3)], '*', dict(feet=[[-.175, 0, .043, .083], [.150, .056, .0085, .050], [.151, -.052, .0100, .056], [.182, .044, .0080, .050], [.183, -.042, .0195, .028]]))
B0 = bottle(48, 0); tr2 = bvh(B0); write_dish(f'{out}/ketchup.bin', 'ketchup', [join([arrays(q, TILE, tr2, label_w(q) if q.name.startswith('glass') else .5, 0) for q in bottle([48, 16, 8][k], k)]) for k in range(3)], '*', {})
