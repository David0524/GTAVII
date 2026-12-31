"""What is sold and eaten on the street: a big salted pretzel, a knish, a buttered roll in wax paper, a slice on a paper plate, coffee in a paper cup, an ice pop. All our own.
On the frank's picture sheet, so a dressed cart is one draw. street.py - out"""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from foodlib import *
from shapes import *
from scipy.interpolate import splprep, splev
out = sys.argv[2]; reset(); rng = np.random.default_rng(700)
# ---- a: pretzel | knish / slice | roll
pz = L(flat_(148, 78, 32), C(94, 42, 16), smooth(.3, .75, ns(6, 1))); pz = L(pz, C(196, 124, 58), smooth(.70, .88, ns(9, 2)) * .5); bel = smooth(.10, .02, abs(V_ - .25)) * smooth(.46, .53, U) * smooth(.63, .56, U); pz = L(pz, C(228, 188, 128), np.clip(bel, 0, 1) * (.7 + .3 * ns(30, 3))); pz = L(pz, C(206, 160, 104), smooth(.16, .05, abs(V_ - .75)) * .7); pz *= (.95 + .10 * ns(80, 4, 2))[..., None]
# the knish's split: a ragged mouth across the top, mashed potato pushed up through it. u, v in -1..1 over the top
def mouth(u, v): u, v = np.asarray(u, float), np.asarray(v, float); c = .10 * np.sin(u * 3.1 + .6) + .05 * np.sin(u * 8.3) + .035 * np.sin(u * 17 + 1); w = .255 * np.sqrt(np.clip(1 - (abs(u - .03) / .80) ** 2.4, 0, 1)) * (1 + .16 * np.sin(u * 11 + 2) + .10 * np.sin(u * 23)); return (w - abs(v - c)) / .25          # above 0: inside the mouth
mo = mouth(X, -Y); kn = L(flat_(206, 146, 70), C(166, 100, 38), smooth(.3, .7, ns(6, 5))); kn = dots(kn, 160, C(232, 184, 112), 2, 8, 6, a=.5); kn = dots(kn, 120, C(122, 64, 24), 1.5, 5, 7, a=.6); kn = L(kn, C(132, 76, 30), smooth(.80, .98, np.maximum(abs(X), abs(Y))) * .5); kn = L(kn, C(118, 62, 24), np.exp(-((mo + .10 + .12 * (ns(24, 51) - .5)) / .13) ** 2) * .75)
po = L(flat_(240, 224, 176), C(214, 186, 120), smooth(.4, .75, ns(16, 52))); po = L(po, C(250, 242, 214), smooth(.55, .8, ns(34, 53)) * .8); po = dots(po, 260, C(84, 66, 44), .7, 1.7, 54, a=.8); po = dots(po, 60, C(178, 120, 58), 2, 6, 55, a=.55); po *= (1 - .32 * smooth(.45, .0, mo))[..., None]; kn = L(kn, po, smooth(-.03, .05, mo + .10 * (ns(40, 56) - .5)))
# the slice, in meters: x from the tip (0) to the crust's end (LEN_), y across. One skin of cheese; what is painted brown is also raised, what is painted oil is also glossy
LEN_, HALF = .215, .0905; soft_ = [ns(c, 60 + c, 3) for c in (5, 9, 17, 34)]; at_ = lambda k, x, y: soft_[k][np.clip(((np.asarray(y) / .24 + .5) * N).astype(int), 0, N - 1), np.clip((np.asarray(x) / .24 * N).astype(int), 0, N - 1)]; qb = np.random.default_rng(761); BL = []
while len(BL) < 34:
    x, r = qb.uniform(.022, .192), qb.choice([.0028, .0042, .0062, .0085], p=[.38, .32, .2, .1]) * qb.uniform(.85, 1.2); y = qb.uniform(-1, 1) * HALF * (x / LEN_) * .84
    if all(math.hypot(x - a, y - b) > (r + c) * 1.12 for a, b, c, _ in BL): BL.append((x, y, r, qb.uniform(0, 6.28)))
def blister(x, y):
    """0 flat, 1 the top of a bubble"""
    h = 0
    for a, b, r, f in BL: an = np.arctan2(y - b, x - a); q = np.hypot(x - a, y - b) / (r * (1 + .13 * np.sin(an * 2 + f) + .09 * np.sin(an * 3 + 2 * f))); h = np.maximum(h, np.sqrt(np.clip(1 - q ** 2, 0, 1)) * min(1, r / .0062) ** .5)
    return h
def pool(x, y): return smooth(.555, .60, at_(1, x, y) + .10 * (at_(3, x, y) - .5) - .22 * blister(x, y)) * smooth(.008, .030, HALF * np.asarray(x) / LEN_ - abs(y) + .012) * smooth(.012, .04, x)
mx, my = np.clip((V_ - .15) / .64, 0, 1) * .92 * LEN_, (U - .5) * 2 * HALF; rim_ = HALF * np.maximum(mx, .004) / LEN_ - abs(my); bl, oi = blister(mx, my), pool(mx, my)
sl = L(flat_(244, 206, 126), C(226, 164, 76), smooth(.35, .7, at_(0, mx, my))); sl = L(sl, C(250, 228, 172), smooth(.55, .75, at_(2, mx, my)) * .55); thinp = smooth(.60, .72, at_(1, mx, my) * .55 + at_(2, mx, my) * .45 + .16 * smooth(.012, .0, rim_) + .20 * smooth(.186, .197, mx)); sl = L(sl, C(178, 62, 22), thinp * .85)
sl = L(sl, sl * C(232, 142, 52), oi * .85); sl = L(sl, C(150, 74, 22), oi * smooth(.55, .1, oi) * .4); sl = L(sl, C(212, 142, 66), smooth(.02, .35, bl) * .85); sl = L(sl, C(140, 76, 30), smooth(.50, .92, bl + .35 * (at_(3, mx, my) - .5)) * .88); sl = L(sl, C(74, 38, 18), smooth(.86, 1.02, bl + .35 * (at_(2, mx, my) - .5)) * .75); sl = dots(sl, 50, C(88, 92, 40), 1, 2.4, 13, a=.7)
sl = np.where((V_ > .80)[..., None], L(L(flat_(222, 166, 94), C(158, 92, 38), smooth(.4, .8, ns(9, 15))), C(74, 40, 20), smooth(.66, .8, ns(13, 57)) * .7), sl); sl = np.where((V_ < .08)[..., None], flat_(232, 206, 158) * (.9 + .15 * ns(40, 16))[..., None], sl); sl = np.where(((V_ >= .08) & (V_ < .13))[..., None], C(172, 52, 24), sl)
an_, r_ = np.arctan2(Y, X), RR; spir = np.exp(-((((an_ / 6.2832 * 5 + r_ * 1.15) % 1) - .5) / .055) ** 2) * smooth(.10, .2, r_) * smooth(1., .8, r_); ro = L(flat_(222, 162, 88), C(182, 112, 48), smooth(.3, .75, ns(5, 17)) * smooth(1., .4, r_)); ro = L(ro, C(244, 214, 160), np.clip(spir, 0, 1) * .75); ro = dots(ro, 420, C(42, 38, 44), 1.4, 2.6, 18, where=smooth(.9, .5, r_), a=.9); ro = L(ro, C(240, 214, 164), smooth(.86, .99, r_) * .7)
A = np.zeros((1024, 1024, 3)); A[:512, :512] = pz; A[:512, 512:] = kn; A[512:, :512] = sl; A[512:, 512:] = ro; save_png(f'{out}/street_a.png', A)
# ---- b: cup | wax paper / paper plate | ice pop, crumb, butter, salt
u2, v2 = U, V_; cup = flat_(240, 238, 230); zig = (abs(((U * 14) % 1) - .5) * 2); edge = lambda a, b: smooth(a - .004, a + .004, V_) * (1 - smooth(b - .004, b + .004, V_)); blue = C(32, 74, 138); cup = L(cup, blue, edge(.86, .885) + edge(.12, .145)); cup = L(cup, blue, ((V_ > .74 + .06 * zig) & (V_ < .79 + .06 * zig)) * 1.); cup = L(cup, blue, ((V_ > .17 + .06 * zig) & (V_ < .22 + .06 * zig)) * 1.)
im = Image.new('L', (N, N)); d = ImageDraw.Draw(im); import glob; from PIL import ImageFont; fp = [f for f in glob.glob('/usr/share/fonts/**/*.ttf', recursive=True) if 'Serif-Bold.' in f] or [f for f in glob.glob('/usr/share/fonts/**/*.ttf', recursive=True) if 'Bold' in f]; ft = ImageFont.truetype(fp[0], 40) if fp else ImageFont.load_default(58)
for cx in (N * .25, N * .75): d.text((cx, N * .47), 'HOT\nCOFFEE', font=ft, fill=255, anchor='mm', align='center', spacing=2)
cup = L(cup, C(150, 40, 30), np.asarray(im, float)[::-1] / 255.); cup = np.where((V_ > .955)[..., None], flat_(236, 232, 222), cup); drip = np.exp(-((U - .37) / .006) ** 2) * smooth(.62, .9, V_); cup = L(cup, C(150, 104, 62), drip * .7)
wx = flat_(236, 238, 232) * (.95 + .08 * ns(8, 20))[..., None]; wx = lines(wx, 90, C(206, 210, 204), 60, 240, 2, 21, a=.7); wx = lines(wx, 60, C(250, 251, 248), 60, 200, 2, 22, a=.8); wx = L(wx, C(222, 214, 178), smooth(.62, .8, ns(9, 23)) * .6)
pp = flat_(238, 236, 228); fl = np.sin(np.arctan2(Y, X) * 48) * smooth(.62, .70, RR) * smooth(1., .97, RR); pp *= (1 - .07 * np.clip(fl, 0, 1) + .03 * np.clip(-fl, 0, 1))[..., None]; pp = L(pp, C(232, 176, 104), smooth(.52, .70, ns(8, 24) + .25 * (1 - RR * 1.5)) * smooth(.66, .5, RR) * .55)
q4 = np.zeros((N, N, 3)); ice = L(flat_(206, 34, 48), C(222, 58, 68), smooth(.35, .75, ns(6, 25))); ice = L(ice, C(170, 18, 34), smooth(.45, .75, ns(5, 27)) * .55); ice = L(ice, C(246, 190, 194), smooth(.55, .95, ns(70, 26, 2)) * smooth(.35, .75, ns(4, 33)) * .45); q4[:] = ice; q4 = np.where(((U > .5) & (V_ < .5))[..., None], L(flat_(226, 190, 138), C(196, 152, 98), smooth(.4, .8, np.sin(V_ * 140 + 3 * ns(6, 28)) * .5 + .5)), q4); q4 = np.where(((U < .5) & (V_ > .5))[..., None], L(flat_(248, 236, 206), C(230, 208, 164), smooth(.5, .8, ns(44, 29))), q4); q4 = np.where(((U > .5) & (V_ > .5) & (U < .75))[..., None], L(flat_(250, 226, 138), C(242, 208, 108), ns(8, 30)), q4); q4 = np.where(((U >= .75) & (V_ > .5))[..., None], C(250, 249, 246), q4)
cr_ = np.hypot((U - .875) / .125, (V_ - .25) / .25); cf = L(flat_(40, 20, 10), C(150, 104, 64), smooth(.84, .92, cr_ + .05 * (ns(26, 31) - .5)) * .85); q4 = np.where(((U > .75) & (V_ < .5))[..., None], cf, q4); B = np.zeros((1024, 1024, 3)); B[:512, :512] = cup; B[:512, 512:] = wx; B[512:, :512] = pp; B[512:, 512:] = q4; save_png(f'{out}/street_b.png', B)
TA, TB, TC = (.5, .5, .5), (.75, .25, .25), (.75, 0, .25); PZ, KN, SL, RO = box(0, 0, .5, .5), box(.5, 0, .5, .5), box(0, .5, .5, .5), box(.5, .5, .5, .5); CUP, WAX, PPL, ICE = box(0, 0, .5, .5), box(.5, 0, .5, .5), box(0, .5, .5, .5), box(.5, .5, .25, .25); COF = box(.875, .5, .125, .25); WOOD, CRUMB, BUTTER, SALT = box(.75, .5, .125, .25), box(.5, .75, .25, .25), box(.75, .75, .125, .25), box(.875, .75, .125, .25)
def bits(pts, r0, r1, uv, seed, name='salt'):
    """grains standing on something: pts (x, y, z) or with an outward direction"""
    q = np.random.default_rng(seed); V, F, T = [], [], []
    for p in pts: s = q.uniform(r0, r1); a = q.uniform(0, 1.6); b = len(V); V += [(p[0] + s * math.cos(a + k * 1.5708), p[1] + s * math.sin(a + k * 1.5708), p[2] - s * .2) for k in range(4)] + [(p[0], p[1], p[2] + s * q.uniform(.7, 1.2))]; T += [uv(q.uniform(.1, .9), q.uniform(.1, .9))] * 5; F += [(b, b + 1, b + 4), (b + 1, b + 2, b + 4), (b + 2, b + 3, b + 4), (b + 3, b, b + 4)]
    return upward(new_mesh(name, V, F, T))
def pretzel(k):
    K = np.array([(-34, -50, 13), (-17, -22, 9), (4, 3, 2), (28, 33, 0), (54, 37, 0), (71, 10, 0), (62, -28, 0), (33, -56, 0), (0, -63, 0), (-33, -56, 0), (-62, -28, 0), (-71, 10, 0), (-54, 37, 0), (-28, 33, 0), (-4, 3, 14), (17, -22, 14), (34, -50, 13)], float) / 1000.; tck, _ = splprep(K.T, s=2e-6, k=3); a, b = pk(k, 84, 30, 16), pk(k, 16, 8, 4); t = np.linspace(0, 1, a + 1); c = np.array(splev(t, tck)).T; d = np.gradient(c, axis=0); d /= np.linalg.norm(d, axis=1)[:, None]; P, T = [], []; an = np.linspace(0, 2 * math.pi, b + 1); top = []
    for i, q in enumerate(t):
        r = (.0072 + .0062 * math.exp(-((q - .5) / .20) ** 2)) * (1 + .03 * math.sin(q * 60)) * (.55 if i in (0, a) else 1); sd = np.cross([0, 0, 1], d[i]); sd /= np.linalg.norm(sd); z0 = c[i][2] + r * .82; P.append(np.stack([c[i][0] + sd[0] * r * np.cos(an), c[i][1] + sd[1] * r * np.cos(an), z0 + r * .86 * np.sin(an) * np.where(np.sin(an) < 0, .92, 1)], -1)); T.append(PZ(np.full(b + 1, q), np.linspace(0, 1, b + 1))); top.append((c[i], sd, r, z0))
    o = grid(P, T, 'pretzel'); weld(o, 1e-5); outward_tube(o, P); r_ = [(o, TA, .62, .08)]
    if k < 2: q = np.random.default_rng(710); n = pk(k, 120, 26); pts = [(lambda e, a_: (e[0][0] + e[1][0] * e[2] * math.cos(a_), e[0][1] + e[1][1] * e[2] * math.cos(a_), e[3] + e[2] * .86 * math.sin(a_)))(top[int(q.integers(2, a - 1))], q.uniform(.45, 2.7)) for _ in range(n)]; r_.append((bits(pts, .0011, .0020 if k == 0 else .0028, SALT, 711), TB, .35, .6))
    return r_
def outward_tube(o, P):
    c = np.array([np.asarray(p)[:-1].mean(0) for p in P]); from_ = np.array([q.center[:] for q in o.data.polygons]); n = np.array([q.normal[:] for q in o.data.polygons]); j = ((from_[:, None, :] - c[None]) ** 2).sum(2).argmin(1); [o.data.flip_normals() if (n * (from_ - c[j])).sum() < 0 else 0]
def knish(k):
    """a square potato knish, baked brown, its top split open and the potato pushed up through the split"""
    a, b = pk(k, 44, 14, 3), pk(k, 44, 14, 3); u = np.sin(np.linspace(-1, 1, a + 1) * math.pi / 2); P, T, W = [], [], []
    for x in u:
        y = u; m = mouth(x, y); in_ = smooth(-.02, .12, m); lip = np.exp(-((m + .10) / .16) ** 2); top = .0022 + .0270 * ((1 - abs(x) ** 5) * (1 - abs(y) ** 5)) ** .42 + .0013 * np.sin(x * 5 + 1) * np.sin(y * 4 + 2)
        ma = np.sin(x * 19 + 1.3 * np.sin(y * 13)) * np.sin(y * 23 + x * 6) + .6 * np.sin(x * 41 + y * 9 + 2) * np.sin(y * 37 - x * 7); z = top + (1 - in_) * lip * .0030 * smooth(.95, .7, abs(x)) + in_ * (-.0022 + .0046 * np.clip(m, 0, 1) ** .7 + .0009 * ma)
        P.append(np.stack([x * .042 * (1 - .05 * y * y), y * .042 * (1 - .05 * x * x), z], -1)); T.append(KN(x * .5 + .5, y * .5 + .5)); W.append(.52 - .28 * in_)
    return [(paper(.150, .150, k, 720, WAX, .003), TB, .55, .4), (spun(upward(grid(P, T, 'knish')), (0, 0, .002), .22), TA, np.concatenate(W), .12)]
def slice_(k):
    """a wide thin slice on a fluted paper plate, its tip over the rim"""
    sg = pk(k, 72, 24, 10); an = np.linspace(0, 2 * math.pi, sg + 1); pr = [(0, .0015), (.076, .0015), (.084, .0045), (.114, .0135), (.1155, .0132)]; pr = pr if k < 2 else [pr[0], pr[1], pr[3]]; P = [np.stack([(r + (.0008 * np.cos(an * 36) if .08 < r < .115 and k == 0 else 0)) * np.cos(an), r * np.sin(an), np.full(sg + 1, z) + (.0010 * np.cos(an * 36) if .08 < r and k == 0 else 0)], -1) for r, z in pr]; pl = grid(P, [PPL(.5 + .5 * p[:, 0] / .1155, .5 + .5 * p[:, 1] / .1155) for p in P], 'plate'); weld(pl, 1e-5); r = [(upward(pl), TB, .18, .30)]
    a, b = pk(k, 62, 18, 5), pk(k, 42, 11, 3); P, T, W, S = [], [], [], []; half = HALF
    for t in np.linspace(0, 1, a + 1):
        x = -.148 + t * LEN_; w = max(.0015, half * t ** .96); cr = smooth(.90, .945, t); s = np.linspace(-1, 1, b + 1); m = np.full(b + 1, t * LEN_); y = s * w; bl_ = blister(m, y) * (1 - cr); oi_ = pool(m, y) * (1 - cr)
        lie = .0050 + .0118 * math.exp(-((x + .104) / .026) ** 2) - .0040 * smooth(-.122, -.148, x)          # flat on the plate, up over its rim, and down: the tip hangs
        z = lie + .0030 * s * s * smooth(.1, .8, t) - .0045 * s * s * smooth(-.085, -.115, x) + cr * .0135 * (1 - smooth(.985, 1., t) * .75) * (1 + .10 * np.sin(s * 6 + 1) + .06 * np.sin(s * 15)) + (1 - cr) * (.0011 * (at_(1, m, y) - .5) * 2 + .0026 * bl_ - .0006 * oi_)
        P.append(np.stack([x - .010 * s * s * t, y, np.maximum(z, .0030)], -1)); T.append(SL(.5 + .5 * s * t ** .96, .15 + .64 * t / .92) if t < .92 else SL(.5 + .5 * s, .82 + (t - .92) * 2)); W.append(np.where(cr > .5, .12, .56 + .38 * oi_ - .22 * np.clip(bl_ * 1.4, 0, 1))); S.append(np.where(cr > .5, .12, .30 - .15 * bl_))
    r.append((upward(grid(P, T, 'cheese')), TA, np.concatenate(W), np.concatenate(S))); rim = [p[0] for p in P] + list(P[-1][1:-1]) + [p[-1] for p in P[::-1]]; lo = [(x, y, max(.0008, z - .0056 - (.012 if x > .052 else 0))) for x, y, z in rim]; n = len(rim); mid = [(x, y, z * .72 + zl * .28) for (x, y, z), (_, _, zl) in zip(rim, lo)]; r.append((outward(grid([rim, mid, lo], [[SL(j / n, v) for j in range(n)] for v in (.108, .108, .03)], 'edge'), (0, 0, .004)), TA, .20, .15)); [spun(o, (0, 0, .0004), .35) for o, *_ in r[1:]]; return r
def cup_(k):
    sg = pk(k, 44, 16, 8); an = np.linspace(0, 2 * math.pi, sg + 1); O = [(.0255, 0), (.0262, .001), (.0375, .0890), (.0386, .0898), (.0386, .0912), (.0372, .0918)]; I = [(.0372, .0918), (.0350, .0760)]; O = O if k < 2 else [O[1], O[3]]; f = lambda pr, v: grid([np.stack([r * np.cos(an), r * np.sin(an), np.full(sg + 1, z)], -1) for r, z in pr], [CUP(np.linspace(0, 1, sg + 1), np.full(sg + 1, v(z))) for r, z in pr], 'cup'); o = f(O, lambda z: z / .0918 * .97); weld(o, 1e-5); r = [(outward(o), TB, .40, .15)]
    if k < 2: i = f(I, lambda z: .98); weld(i, 1e-5); outward(i); i.data.flip_normals(); r.append((i, TB, .35, .15))
    R_ = .0351; rg = pk(k, 3, 1, 1)
    V = [(0, 0, .0762)] + [(R_ * i / rg * math.cos(a), R_ * i / rg * math.sin(a), .0762) for i in range(1, rg + 1) for a in an[:-1]]; F = [(0, 1 + j, 1 + (j + 1) % sg) for j in range(sg)] + [(1 + (i - 1) * sg + j, 1 + i * sg + j, 1 + i * sg + (j + 1) % sg, 1 + (i - 1) * sg + (j + 1) % sg) for i in range(1, rg) for j in range(sg)]; r.append((upward(new_mesh('coffee', V, F, [COF(.5 + .5 * x / R_, .5 + .5 * y / R_) for x, y, _ in V])), TB, .97, .03)); return r
def roll(k):
    """a poppy-seed roll cut through, butter showing at the cut, on the wax paper it was wrapped in"""
    a, b = pk(k, 12, 5, 3), pk(k, 40, 16, 8); r = [(paper(.215, .200, k, 730, WAX, .010), TB, .60, .4)]; swirl = lambda q, an: .0085 + .0345 * np.clip(1 - q ** 2.6, 0, 1) ** .62 + .0016 * np.cos(an * 5 + q * 7.2) * q * (1 - q) * 4
    top = dome(.054, .052, a, b, lambda q, an: swirl(q, an) + .0075, RO, wob=.012, seed=731); lo = dome(.053, .051, pk(k, 4, 2, 1), b, lambda q, an: .0155 * np.clip(1.0 - .15 * q ** 6, 0, 1) + 0 * an, CRUMB, wob=.012, seed=731); v = co(top); v[:, 2] = np.maximum(v[:, 2], .0168); set_co(top, v); bt = dome(.0515, .0495, pk(k, 3, 2, 1), b, lambda q, an: .0172 + .0008 * np.sin(an * 7) * q, BUTTER, wob=.03, seed=733); v = co(bt); v[:, 2] = np.maximum(v[:, 2], .0135); set_co(bt, v); return r + [(spun(lo, (0, 0, .004)), TB, .12, .25), (spun(bt, (0, 0, .004)), TB, .85, .6), (spun(top, (.0015, -.001, .0042), .4, .05), TA, .30, .12)]
def pop(k):
    """a cherry ice on a stick, frosted, starting to drip, on its torn wrapper"""
    a, b = pk(k, 16, 7, 3), pk(k, 18, 8, 6); P, T = [], []; an = np.linspace(0, 2 * math.pi, b + 1)
    for t in np.sin(np.linspace(-1, 1, a + 1) * math.pi / 2): x = t * .046; e = max(.05, 1 - max(0, t) ** 5 * 1 - max(0, -t) ** 9) ** .5; P.append(np.stack([np.full(b + 1, x), .0245 * e * np.sign(np.cos(an)) * abs(np.cos(an)) ** .7, .0125 + .0105 * e * np.sign(np.sin(an)) * abs(np.sin(an)) ** .75 * (1 - .16 * (abs(abs(np.cos(an)) - .45) < .18) * (abs(t) < .85))], -1)); T.append(ICE(np.full(b + 1, t * .5 + .5), abs(an / math.pi - 1)))
    o = grid(P, T, 'ice'); weld(o, 1e-5); outward(o); st = grid([[(x, y, z) for y, z in ((-.0045, .0110), (-.0045, .0134), (.0045, .0134), (.0045, .0110), (-.0045, .0110))] for x in (-.040, -.094, -.0965)], [[WOOD((x + .1) / .06, v) for v in (0, .3, .6, .8, 1)] for x in (-.040, -.094, -.0965)], 'stick'); outward(st, (-.068, 0, .0122)); r = [(paper(.170, .105, k, 740, WAX, .006), TB, .55, .4), (spun(o, (.012, 0, .0010), .18), TB, .93, .75), (spun(st, (.012, 0, .0010), .18), TB, .12, .1)]; return r
# ---- the hot dog cart's steam table: two pans set in the top. Long side in y (from the customer to the vendor), the rim just proud of the steel
FRK, ONI, KRT = (.5, 0, .25), (.5, .25, .25), (.75, 0, .25); PX, PY, DEEP = .143, .262, .016
def pan(k, x0, x1, y0, y1):
    """a rolled steel rim and its inner walls"""
    e = .008; q = lambda o, z: [(x0 - o, y0 - o, z), (x1 + o, y0 - o, z), (x1 + o, y1 + o, z), (x0 - o, y1 + o, z), (x0 - o, y0 - o, z)]; pr = [(e, .0004), (e, DEEP), (e * .55, DEEP + .0022), (0, DEEP), (0, .002)] if k < 2 else [(e, .0004), (e, DEEP), (0, DEEP), (0, .002)]
    P = [q(o, z) for o, z in pr]; o = grid(P, [[WAX(.3 + .05 * j, .4 + .04 * i) for j in range(5)] for i in range(len(P))], 'pan'); n = np.array([p.normal[:] for p in o.data.polygons]); m = np.array([p.center[:] for p in o.data.polygons]); o.data.flip_normals() if (n[:4] * (m[:4] - [(x0 + x1) / 2, (y0 + y1) / 2, 0])).sum() < 0 else 0; return (o, TB, 1, 0)
def well_franks(k):
    """franks lying in their hot water, only their backs out of it"""
    a, b = pk(k, 20, 7, 2), pk(k, 9, 4, 2); q = np.random.default_rng(780); r = [pan(k, -PX, PX, -PY, PY)]; lvl = .0085
    w = grid([[(x, y, lvl) for x in (-PX, 0, PX)] for y in (-PY, 0, PY)], [[WOOD(.45 + .02 * i, .45 + .02 * j) for i in range(3)] for j in range(3)], 'water'); r.append((upward(w), TB, .97, .05)); V, F, T = [], [], []
    for row in range(3):
        for c in range(11):
            if (row, c) in ((0, 9), (0, 10), (1, 10)): continue          # already sold
            cx, cy, yaw, dz, u0 = -PX + .0135 + c * .0245 + q.normal(0, .0010), -PY + .089 + row * .1735 + q.normal(0, .0015), q.normal(0, .035), q.uniform(-.0016, .0016), q.uniform(0, .5); n0 = len(V); bow = q.uniform(-.004, .004)
            for i, s in enumerate(np.sin(np.linspace(-1, 1, a + 1) * math.pi / 2)):
                e = max(0., (abs(s) - .87) / .13); rr = .0112 * max(.05, math.sqrt(max(0, 1 - e ** 2.2)))
                for j in range(b + 1): th = math.pi * j / b; x, y = math.cos(th) * rr + bow * s * s, s * .083; V.append((cx + x * math.cos(yaw) - y * math.sin(yaw), cy + x * math.sin(yaw) + y * math.cos(yaw), max(.0045, .0068 + dz + math.sin(th) * rr))); T.append(((s * .5 + .5), .04 + (u0 + .45 * j / b) % .92))
            F += [(n0 + i * (b + 1) + j, n0 + i * (b + 1) + j + 1, n0 + (i + 1) * (b + 1) + j + 1, n0 + (i + 1) * (b + 1) + j) for i in range(a) for j in range(b)]
    r.append((upward(new_mesh('franks', V, F, T)), FRK, .90, .32)); return r
def well_toppings(k):
    """onions stewed in red sauce, and kraut, each in its half pan"""
    r = []
    for m, (y0, y1, tile, sd) in enumerate(((-PY, -.006, ONI, 790), (.006, PY, KRT, 791))):
        r.append(pan(k, -PX, PX, y0 + (.008 if m else 0), y1 - (0 if m else .008))); a, b = pk(k, 30, 9, 3), pk(k, 34, 10, 3); q = np.random.default_rng(sd); f = q.uniform(0, 6.28, 6); xs, ys = np.linspace(-PX, PX, b + 1), np.linspace(y0 + (.008 if m else 0), y1 - (0 if m else .008), a + 1)
        hz = lambda x, y: .0125 + .0085 * np.sin(np.clip((x + PX) / (2 * PX), 0, 1) * math.pi) ** .6 * np.sin(np.clip((y - y0) / (y1 - y0), 0, 1) * math.pi) ** .6 * (1 - .55 * np.exp(-((x - .05) ** 2 + (y - y0 - .10) ** 2) / .0016)) + .0014 * np.sin(x * 90 + f[0]) * np.sin(y * 80 + f[1]) + .0010 * np.sin(x * 210 + f[2] + y * 60) * np.sin(y * 190 + f[3])
        fold = lambda q: abs((q + 1) % 2 - 1); rows, cols = pk(k, 16, 8, 2), pk(k, 8, 4, 2); xs, ys = np.linspace(-PX, PX, cols + 1), np.linspace(ys[0], ys[-1], rows + 1); lay = lambda x, y: (.04 + .92 * fold((x + PX) / PX), .28 + .19 * fold((y - ys[0]) / (ys[-1] - ys[0]) * pk(k, 8, 8, 2)))
        bed_ = grid([[(x, y, hz(x, y) - (.0012 if k == 0 else 0)) for x in xs] for y in ys], [[lay(x, y) for x in xs] for y in ys], 'bed'); r.append((upward(bed_), tile, .86 if m == 0 else .80, .4)); V, F, T = [], [], []
        pi, pj = pk(k, 5, 2, 1), pk(k, 4, 2, 1)
        for _ in range(pk(k, 74, 56, 0)):          # forkfuls lying over each other every way: the picture at its true size
            cx, cy, t_ = q.uniform(-PX + .024, PX - .024), q.uniform(ys[0] + .024, ys[-1] - .024), q.uniform(0, 6.28); u0, n0, hu = q.uniform(.02, .5), len(V), q.uniform(.0012, .0040); c_, s_ = math.cos(t_), math.sin(t_)
            for i in range(pi + 1):
                for j in range(pj + 1): e, g_ = 2 * i / pi - 1, 2 * j / pj - 1; ex, ey = e * .030 * (1 - .22 * g_ * g_), g_ * .0165 * (1 - .30 * e * e); x, y = np.clip(cx + ex * c_ - ey * s_, -PX + .002, PX - .002), np.clip(cy + ex * s_ + ey * c_, ys[0] + .002, ys[-1] - .002); V.append((x, y, float(hz(x, y)) + hu * (1 - max(abs(e), abs(g_)) ** 2) - .0018 * max(abs(e), abs(g_)) ** 4)); T.append((u0 + .46 * i / pi, .28 + .19 * j / pj))
            F += [(n0 + i * (pj + 1) + j, n0 + (i + 1) * (pj + 1) + j, n0 + (i + 1) * (pj + 1) + j + 1, n0 + i * (pj + 1) + j + 1) for i in range(pi) for j in range(pj)]
        if V: r.append((upward(new_mesh('salt_bed', V, F, T)), tile, .88 if m == 0 else .82, .4))
        ns_, sg, fat = pk(k, (170, 4, 1.), (22, 2, 1.8), (0, 1, 1)); fat *= 1.7 if m == 0 else 1.; V, F, T = [], [], []
        for _ in range(ns_):
            x, y, an_, ln, wd = q.uniform(-PX + .02, PX - .02), q.uniform(y0 + .03, y1 - .03), q.uniform(0, 6.28), q.uniform(.018, .042), q.uniform(.0010, .0019) * fat; bn, hi, ph, u0, v0 = q.normal(0, .5), q.uniform(.0003, .0026), q.uniform(0, 6), q.uniform(0, .85), q.uniform(.02, .19); n0 = len(V)
            for i in range(sg + 1):
                sx, sy = -math.sin(an_), math.cos(an_); xx, yy = np.clip(x, -PX + .008, PX - .008), np.clip(y, y0 + .014, y1 - .014); z = float(hz(xx, yy)) + hi + .0008 * math.sin(i * 1.9 + ph); e = .45 if i in (0, sg) else 1.; V += [(xx - sx * wd * e, yy - sy * wd * e, z), (xx, yy, z + wd * .8 * e), (xx + sx * wd * e, yy + sy * wd * e, z)]; T += [(u0 + .12 * i / sg, v0 + .012 * c) for c in range(3)]; x += math.cos(an_) * ln / sg; y += math.sin(an_) * ln / sg; an_ += bn
            F += [(n0 + i * 3 + c, n0 + i * 3 + c + 3, n0 + i * 3 + c + 4, n0 + i * 3 + c + 1) for i in range(sg) for c in range(2)]
        if ns_: r.append((upward(new_mesh('salt_shreds', V, F, T)), tile, .88 if m == 0 else .82, .5))
    return r
for name, fn, lies in (('well_franks', well_franks, 0), ('well_toppings', well_toppings, 0), ('pretzel', pretzel, 0), ('knish', knish, 1), ('pizza_slice', slice_, 0), ('coffee_paper', cup_, 0), ('buttered_roll', roll, 1), ('ice_pop', pop, 1)):
    res = []
    for k in range(3): it = fn(k); t = bvh([q[0] for q in it if not q[0].name.startswith('salt')]); res.append(join([arrays(o, tl, t, w, s, (lambda q: lambda P, N: np.maximum(openness(t, P, N), q))(dict(water=.40, bed=.42).get(o.name.split('.')[0], 0))) for o, tl, w, s in it]))
    ft = None
    if lies: pv = co(fn(2)[0][0]); hx, hz = abs(pv[:, 0]).max(), abs(pv[:, 1]).max(); e_ = .27 * (min(hx, hz) + .003) / 1.27; ft = [[0, 0, hx + .003 - e_, hz + .003 - e_]]
    write_dish(f'{out}/{name}.bin', name, res, 'cart', dict(feet=ft) if ft else {})
# ---- in a hand on the street (frame: origin in the fist, x across it with the thumb at -x, +y out of the palm, +z along the fingers): the pretzel flat, bitten at +z; the cup along x, its rim at -x
full = pk; pk = lambda k, *v: v[min(k, len(v) - 1)] if k else round((v[0] + 2 * v[1]) / 3) if len(v) > 1 else v[0]
def by_hand(name, make, turn):
    res = []
    for k in range(3):
        it = make(k); [set_co(q[0], turn(co(q[0]))) for q in it]; t = bvh([q[0] for q in it if not q[0].name.startswith('salt')]); res.append(join([arrays(o, tl, t, w, s, in_air(t)) for o, tl, w, s in it]))
    write_dish(f'{out}/{name}.bin', name, res, 'cart', dict(feet=[]))
lean = pk; pk = full; by_hand('pretzel_held', pretzel, lambda v: v + [0, -.015, .007])
# ---- the same pretzel torn in three (for the film on the prow): each piece is a stretch of the same strand, so the crust runs on across every tear. All in full detail
PZ_K = np.array([(-34, -50, 13), (-17, -22, 9), (4, 3, 2), (28, 33, 0), (54, 37, 0), (71, 10, 0), (62, -28, 0), (33, -56, 0), (0, -63, 0), (-33, -56, 0), (-62, -28, 0), (-71, 10, 0), (-54, 37, 0), (-28, 33, 0), (-4, 3, 14), (17, -22, 14), (34, -50, 13)], float) / 1000.; PZ_S = splprep(PZ_K.T, s=2e-6, k=3)[0]
def strand(t, an, f=1.):
    """the pretzel's skin at t along the strand and an round it; f < 1 inside it. Also the strand's direction"""
    t = np.asarray(t, float); q = np.clip(t, 0, 1); c = np.stack(splev(q, PZ_S), -1); d = np.stack(splev(q, PZ_S, der=1), -1); d /= np.linalg.norm(d, axis=-1)[..., None]; r = (.0072 + .0062 * np.exp(-((q - .5) / .20) ** 2)) * (1 + .03 * np.sin(q * 60)) * np.where((q < .004) | (q > .996), .55, 1); sd = np.cross([0, 0, 1.], d); sd /= np.linalg.norm(sd, axis=-1)[..., None]
    return c + (sd * (r * f * np.cos(an))[..., None]) + np.stack([0 * r, 0 * r, r * .82 + f * r * .86 * np.sin(an) * np.where(np.sin(an) < 0, .92, 1)], -1), d
def ragged(cut):          # how far each side of the tear lies off its middle, along the strand: both pieces read the same line
    q = np.random.default_rng(int(cut * 1e4)); ph = q.uniform(0, 6.28, 4); return lambda an: (.0125 + .009 * math.exp(-((cut - .5) / .15) ** 2)) * (.55 * np.sin(an + ph[0]) + .32 * np.sin(2 * an + ph[1]) + .20 * np.sin(5 * an + ph[2]) + .12 * np.sin(9 * an + ph[3]))
def stretch(k, t0, t1, e0, e1):
    """a stretch of strand. e: None the pretzel's own end, 'torn', or 'bite'"""
    b = pk(k, 20, 9, 5); n = max(2, round((t1 - t0) * pk(k, 100, 34, 14))); an = np.linspace(0, 2 * math.pi, b + 1); an[-1] = 0; s_ = np.linspace(0, 1, n + 1)[:, None]; edge = lambda t, e: 0 * an if e is None else ragged(t)(an) if e == 'torn' else .010 * abs(np.sin(an * 1.0 + 1)) - .004; j0, j1 = edge(t0, e0), edge(t1, e1) * (1 if e1 != 'bite' else -1); L_ = (t1 - t0) * n; fade = lambda x: np.clip(1 - x * (t1 - t0) / .05, 0, 1)
    t = t0 + (t1 - t0) * s_ + j0 * fade(s_) + j1 * fade(1 - s_); P, _ = strand(t, np.broadcast_to(an, t.shape)); uv = PZ(t, np.broadcast_to(np.linspace(0, 1, b + 1), t.shape)); o = grid(P, uv, 'pretzel'); weld(o, 1e-5); outward_tube(o, P); r = [(o, TA, .62, .08)]
    for t_, j, e, sgn in ((t0, j0, e0, -1), (t1, j1, e1, 1)):          # the crumb: pulled out in tufts where it tore, pressed smooth and hollow where it was bitten
        if e is None: continue
        m = pk(k, 7, 3, 1); q = np.random.default_rng(int(t_ * 1e4) + (sgn > 0)); ph = q.uniform(0, 6.28, 6); G, T = [], []
        for f in np.linspace(1, 0, m + 1):
            x, y = f * np.cos(an), f * np.sin(an); lump = .5 * np.sin(x * 5 + ph[0]) * np.sin(y * 6 + ph[1]) + .4 * np.sin(x * 11 + ph[2] + y * 4) * np.sin(y * 12 + ph[3]) + .3 * np.sin(x * 19 + ph[4]) * np.sin(y * 17 + ph[5]); g = (1 - f ** 2) ** .5; p_, d_ = strand(t_ + j * f, an, f * .985); h = (.0030 + .0034 * lump) * g * (1 + .9 * math.exp(-((t_ - .5) / .2) ** 2)) if e == 'torn' else (-.0042 + .0007 * lump) * g; G.append(p_ + d_ * (sgn * h)[:, None] if np.ndim(h) else p_ + d_ * sgn * h); T.append(CRUMB(.5 + .42 * x, .5 + .42 * y))
        c = grid(G, T, 'crumb'); weld(c, 1e-5); mid = strand(np.array([t_ - sgn * .06]), np.array([0.]), 0.)[0][0]; outward(c, mid); r.append((c, TB, .16, .45))
    if k < 2:          # the whole one's own grains, those that lie on this stretch
        q = np.random.default_rng(710); a = pk(k, 84, 30, 16); pts = []
        for _ in range(pk(k, 120, 26)):
            t_, a_ = int(q.integers(2, a - 1)) / a, q.uniform(.45, 2.7)
            if t0 + .02 < t_ < t1 - .02: pts.append(strand(np.array([t_]), np.array([a_]))[0][0])
        if pts: r.append((bits(pts, .0011, .0020 if k == 0 else .0028, SALT, 711), TB, .35, .6))
    return r
CUTS = .215, .478, .80
PIECE = {'a': ([(CUTS[0], CUTS[1], 'torn', 'torn')], .335, (0, CUTS[1] - .085)), 'b': ([(CUTS[1], CUTS[2], 'torn', 'torn')], .655, (0, CUTS[2] - .075)), 'c': ([(0, CUTS[0], None, 'torn'), (CUTS[2], 1, 'torn', None)], .055, (0, CUTS[0] - .055))}
for q_, (runs, grip, (at_i, bite)) in PIECE.items():
    hold = strand(np.array([grip]), np.array([0.]), 0.)[0][0]; mid = np.mean([strand(np.linspace(a, b, 40), np.zeros(40), 0.)[0].mean(0) for a, b, *_ in runs], axis=0); w = mid - hold; turn_ = -math.pi / 2 - math.atan2(w[1], w[0]); R_ = np.array([[math.cos(turn_), -math.sin(turn_), 0], [math.sin(turn_), math.cos(turn_), 0], [0, 0, 1]]); lay_ = lambda v, hold=hold, R_=R_: (v - [hold[0], hold[1], 0]) @ R_.T + [0, 0, .007]
    for tail, cutb in (('', 0), ('_end', 1)):
        rr = [(a, (bite if cutb and i == at_i else b), e, ('bite' if cutb and i == at_i else f)) for i, (a, b, e, f) in enumerate(runs)]; by_hand(f'pretzel_torn_{q_}{tail}', lambda k, rr=rr: [z for r in rr for z in stretch(k, *r)], lay_)
    # where the piece lies in the whole one's frame (pretzel_held): move, then turn about y
    print('place', q_, 'x %.4f z %.4f yaw %.4f' % (hold[0], -(hold[1] - .015), -turn_))
pk = lean
def cup_shut(k):          # on a table nobody sees that it has no bottom
    n = pk(k, 24, 12, 6); a = np.linspace(0, 2 * math.pi, n, endpoint=False); o = new_mesh('base', [(0, 0, .004)] + [(.0258 * math.cos(t), .0258 * math.sin(t), .004) for t in a], [(0, 1 + (j + 1) % n, 1 + j) for j in range(n)], [WAX(.5 + .4 * math.cos(t), .5 + .4 * math.sin(t)) for t in [0, *a]]); return cup_(k) + [(o, TB, .3, .15)]
by_hand('coffee_paper_held', cup_shut, lambda v: np.c_[.046 - v[:, 2], v[:, 1] * .933, .030 + v[:, 0] * .933])
