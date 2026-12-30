"""A frank with kraut and deli mustard on a soft roll, in its paper boat. All our own. x runs along the roll, the eater at -y."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from foodlib import *
out = sys.argv[2]; reset(); rng = np.random.default_rng(35); L = lambda a, b, t: a + (b - a) * np.asarray(t)[..., None]; C = lambda *c: np.array(c) / 255.
N = 1024; g = (np.arange(N) + .5) / N; U, Vv = np.meshgrid(g, g); LEN = .152
def grid(name, P, closed_v=False):
    """P[i, j, 3] over (length i, round j) with uv = (i, j)"""
    a, b = P.shape[:2]; F = []
    for i in range(a - 1):
        for j in range(b - 1): k = i * b + j; F.append((k, k + b, k + b + 1, k + 1))
    ui, vj = np.meshgrid(np.linspace(0, 1, a), np.linspace(0, 1, b), indexing='ij'); return new_mesh(name, P.reshape(-1, 3), F, np.c_[ui.ravel(), vj.ravel()])
# ---- the roll: one closed outline (outside round, over the lip, down into the cut and up the other side), swept along x
OUT = np.array([(.0125, .0405), (.0215, .0405), (.0275, .0330), (.0290, .0220), (.0255, .0105), (.0170, .0035), (0, .0018)]); INN = np.array([(0, .0135), (.0072, .0165), (.0112, .0235), (.0118, .0330), (.0125, .0405)])
half = OUT; ring = np.r_[half * [-1, 1], (half[:-1])[::-1], INN[::-1][1:], (INN[1:]) * [-1, 1]]            # left lip, under, right lip, into the cut, back to the left lip
from scipy.interpolate import splprep, splev
def outline(n): t = np.r_[0, np.cumsum(np.hypot(*np.diff(ring, axis=0).T))]; t /= t[-1]; s = np.linspace(0, 1, n); tck, _ = splprep(ring.T, u=t, s=2e-7, k=3); return np.array(splev(s, tck)).T
def roll(a, b):
    o = outline(b); s = np.linspace(-1, 1, a); P = np.zeros((a, b, 3)); wob = lambda q, k: .0007 * math.sin(q * 5.1 + k) + .0005 * math.sin(q * 11.3 + 2 * k)
    for i, q in enumerate(s):
        e = max(0., (abs(q) - .72) / .28); k = math.sqrt(max(0, 1 - e ** 2.6)); w, h = .22 + .78 * k, .30 + .70 * k; x = q * LEN / 2 * (1 - .012 * e)
        P[i, :, 0] = x + .002 * math.sin(q * 3); P[i, :, 1] = o[:, 0] * w * 1.0 + wob(q, 1) + .0022 * q * q; P[i, :, 2] = .0018 + (o[:, 1] - .0018) * h + wob(q, 4) * (o[:, 1] / .04)
    return P
o1 = outline(N); zc = o1[:, 1]; k_in = np.zeros(N); inside_from = int(np.argmin(abs(np.linspace(0, 1, N) - .635))); arc = np.r_[0, np.cumsum(np.hypot(*np.diff(o1, axis=0).T))]; arc /= arc[-1]
lip2 = arc[np.argmax((o1[:, 0] > .012) & (o1[:, 1] > .0398))]; cut = smooth(lip2 + .035, lip2 + .05, Vv + (noise(N, 30, 5, 3) - .5) * .02) * smooth(1.0, .985, Vv)
hz = np.interp(Vv, np.linspace(0, 1, N), zc); b1, b2, b3 = noise(N, 5, 6), noise(N, 30, 7), noise(N, 130, 8, 2)
crust = L(np.ones((N, N, 3)) * C(238, 206, 148), C(201, 132, 62), np.clip(smooth(.006, .034, hz) * (.75 + .5 * (b1 - .5)) + .25 * (b2 - .5), 0, 1)); crust = L(crust, C(168, 98, 42), smooth(.55, .8, b1) * smooth(.02, .036, hz) * .5); crust *= (1.03 - .05 * b3 - .06 * b2)[..., None]; wrk = smooth(.55, .9, np.sin(U * 330 + 14 * noise(N, 9, 60) + 3 * np.sin(Vv * 40)) * noise(N, 18, 61)) * smooth(.004, .02, hz); crust *= (1 - .09 * wrk)[..., None]; fl = smooth(.72, .86, noise(N, 120, 62, 2)) * smooth(.030, .010, hz); crust = L(crust, C(246, 232, 204), fl * .5)
ends = smooth(.10, .0, np.minimum(U, 1 - U)); crust = L(crust, C(190, 118, 52), ends * .5); crumb = np.ones((N, N, 3)) * C(248, 238, 214); pore = smooth(.62, .74, noise(N, 90, 9, 2)) * .45 + smooth(.6, .8, noise(N, 40, 10, 2)) * .25; crumb = L(crumb, C(214, 190, 146), pore); soak = smooth(.50, .72, noise(N, 9, 11, 3)) * smooth(lip2 + .07, .82, Vv); crumb = L(crumb, C(226, 196, 120), soak * .6); save_png(f'{out}/roll.png', L(crust, crumb, cut))
# ---- the frank: natural casing, tied ends, a slight bow
FL, FR = .168, .0112
def frank(a, b):
    s = np.linspace(-1, 1, a); s = np.sin(s * math.pi / 2); P = np.zeros((a, b, 3)); th = np.linspace(0, 2 * math.pi, b)
    for i, q in enumerate(s):
        e = max(0., (abs(q) - .87) / .13); r = FR * max(.02, math.sqrt(max(0, 1 - e ** 2.2))) * (1 + .018 * math.sin(q * 9)); w = 1 + .05 * e * np.sin(th * 7 + 1)
        P[i, :, 0] = q * FL / 2; P[i, :, 1] = -np.cos(th) * r * w + .0045 * q * q; P[i, :, 2] = .0295 + np.sin(th) * r * w + .0045 * q * q - .0010
    return P
c1, c2, c3 = noise(N, 6, 12), noise(N, 26, 13), noise(N, 150, 14, 2); fr = L(np.ones((N, N, 3)) * C(166, 66, 38), C(128, 42, 24), smooth(.35, .7, c1)); fr = L(fr, C(196, 98, 58), smooth(.62, .82, c2) * .5); fr *= (1.02 - .10 * c3)[..., None]; q = abs(U * 2 - 1); fr = L(fr, C(98, 34, 20), smooth(.90, .99, q) * .85); wr = (np.sin(Vv * 2 * math.pi * 9 + 6 * c1) * .5 + .5) * smooth(.84, .97, q); fr *= (1 - .35 * wr)[..., None]; save_png(f'{out}/frank.png', fr)
# ---- kraut: limp shreds, heaped and hanging over the lips; mustard: one squeezed bead
def bed_z(x, y): e = np.clip((.064 - abs(x)) / .012, 0, 1) ** .5; return .0412 + e * (.0060 * np.exp(-(y / .0125) ** 2) - .0010) + e * .0011 * np.sin(x * 410 + y * 300) * np.sin(y * 520 + x * 90) + e * .0012 * np.sin(x * 130 + 1)
def bed(a, b):
    """the heap itself; loose shreds lie on it"""
    sx = np.linspace(-1, 1, a); sy = np.linspace(-1, 1, b); P = np.zeros((a, b, 3))
    for i, u in enumerate(sx): x = u * .0635; w = .0165 * (1 - .75 * max(0, (abs(u) - .8) / .2) ** 2) * (1 + .16 * math.sin(u * 13) + .1 * math.sin(u * 31)); y = sy * w; P[i, :, 0] = x; P[i, :, 1] = y; P[i, :, 2] = bed_z(np.full(b, x), y) - .0062 * abs(sy) ** 4
    o = grid('bed', P); l = o.data.uv_layers[0]; u = uvs(o); l.data.foreach_set('uv', np.c_[u[:, 0], .27 + .21 * u[:, 1]].ravel()); return o
def strands(n, seg, seed=3, fat=1.):
    r = np.random.default_rng(seed); V, F, T = [], [], []; ang = np.arange(3) * 2.0944
    for m in range(n):
        over = r.random() < .12; x = r.uniform(-.055, .055); y = r.normal(0, .0062); a = r.normal(0, .75) + (math.pi if r.random() < .5 else 0); ln = r.uniform(.014, .034); w = r.uniform(.0008, .0016) * fat; th = w * r.uniform(.28, .45); bend = r.normal(0, 70); wav = r.uniform(.2, .7); ph = r.uniform(0, 6); st = ln / seg; pts = []; px, py, pa = x, y, a; hi = r.uniform(.0002, .0022)
        for i in range(seg + 1):
            lim = .0235 if over else .0145
            if abs(py) > lim: py = math.copysign(lim, py)
            px = min(.060, max(-.060, px)); edge = max(0., abs(py) - .0150); z = float(bed_z(np.array(px), np.array(min(abs(py), .0150)))) + hi + .0009 * math.sin(i * 1.7 + ph) - (edge * 1.0 + edge ** 2 * 60); pts.append((px, py, z)); pa += bend * st + wav * math.sin(i * 1.3 + ph) * .6; px += math.cos(pa) * st; py += math.sin(pa) * st * .75
        pts = np.array(pts); b = len(V); tw0, tw1 = r.uniform(-.7, .7, 2); u0 = r.uniform(0, .85); v0 = r.uniform(.01, .19)
        for i, p in enumerate(pts):
            d = pts[min(i + 1, seg)] - pts[max(i - 1, 0)]; d /= np.linalg.norm(d) + 1e-9; sd = np.cross([0, 0, 1], d); sd /= np.linalg.norm(sd) + 1e-9; up = np.cross(d, sd); tw = tw0 + (tw1 - tw0) * i / seg; s2 = sd * math.cos(tw) + up * math.sin(tw); u2 = up * math.cos(tw) - sd * math.sin(tw); k = 1 if 0 < i < seg else .45
            for c in range(3): V.append(p + s2 * math.cos(ang[c] + .52) * w * k + u2 * math.sin(ang[c] + .52) * th * k); T.append((u0 + .12 * i / seg, v0 + .015 * c))
        for i in range(seg):
            for c in range(3): k0, k1 = b + i * 3 + c, b + i * 3 + (c + 1) % 3; F.append((k0, k0 + 3, k1 + 3, k1))
    return new_mesh('kraut', V, F, T)
def mustard(a, b):
    s = np.linspace(0, 1, a); P = np.zeros((a, b, 3)); th = np.linspace(0, 2 * math.pi, b); x = -.056 + .112 * s + .0022 * np.sin(s * 2 * math.pi * 9 + 2); y = .0066 * np.sin(s * 2 * math.pi * 4.5 + .6) * (1 + .2 * np.sin(s * 9)); z = bed_z(x, y) + .0024 + .0004 * np.sin(s * 23)
    c = np.c_[x, y, z]; d = np.gradient(c, axis=0); d /= np.linalg.norm(d, axis=1)[:, None]
    for i in range(a):
        sd = np.cross([0, 0, 1], d[i]); sd /= np.linalg.norm(sd); up = np.cross(d[i], sd); r = .0027 * (1 + .20 * math.sin(s[i] * 41) + .14 * math.sin(s[i] * 67)) * math.sqrt(min(1, min(s[i], 1 - s[i]) * 26 + .02)); P[i] = c[i] + np.outer(-np.cos(th), sd) * r * 1.3 + np.outer(np.sin(th) * .72, up) * r
    o = grid('mustard', P); l = o.data.uv_layers[0]; u = uvs(o); l.data.foreach_set('uv', np.c_[u[:, 0], .54 + .42 * u[:, 1]].ravel()); return o
k1, k2, k3 = noise(N, 8, 20), noise(N, 40, 21), noise(N, 160, 22, 2); kr = L(np.ones((N, N, 3)) * C(243, 231, 184), C(224, 204, 134), k1); kr = L(kr, C(250, 246, 224), smooth(.55, .8, k2) * .7); kr *= (1 - .10 * abs(np.sin(U * 260 + k1 * 9)) * k2)[..., None]; mu = L(np.ones((N, N, 3)) * C(206, 146, 34), C(178, 112, 20), k1); mu = L(mu, C(110, 62, 18), smooth(.80, .86, k3) * .8); mu = L(mu, C(236, 200, 110), smooth(.88, .93, noise(N, 170, 23, 1)) * .6); ku = (np.arange(N) * 8) % N; mu = L(np.ones((N, N, 3)) * C(219, 166, 34), C(198, 136, 22), noise(N, 32, 20, 3)); sp = np.zeros((N, N))
for _ in range(900): a, b = rng.integers(0, N, 2); r_ = rng.uniform(1.2, 2.6); yy, xx = np.ogrid[-9:10, -5:6]; q_ = ((xx * 2.2) ** 2 + (yy / 2.) ** 2 < r_ * r_ * 4); ii, jj = np.nonzero(q_); sp[(b + ii - 9) % N, (a + jj - 5) % N] = rng.uniform(.4, 1)
mu = L(mu, C(104, 58, 18), sp * .75)
from PIL import Image, ImageDraw
im = Image.new('RGB', (N, N // 2), (168, 146, 84)); d = ImageDraw.Draw(im)
for t in range(2600):
    f = t / 2600; x, y = rng.uniform(0, N), rng.uniform(N * .25, N * .5); a = rng.normal(0, .55); ln = rng.uniform(70, 230); bn = rng.normal(0, .008); w = rng.uniform(5, 11); pts = [(x, y)]
    for _ in range(10): a += bn * ln / 10 + rng.normal(0, .08); x += math.cos(a) * ln / 10; y += math.sin(a) * ln / 10 * 2.0; pts.append((x, y))
    base = np.array([240, 226, 172]) * (.70 + .32 * f) + rng.normal(0, 8) + np.array([0, rng.normal(0, 2.5), rng.normal(0, 7)]); d.line([(p[0] + 1.5, p[1] + 3.5) for p in pts], fill=tuple(int(v) for v in np.clip(base * .66, 0, 255)), width=int(w + 2), joint='curve'); d.line(pts, fill=tuple(int(v) for v in np.clip(base, 0, 255)), width=int(w), joint='curve'); d.line([(p[0] - 1, p[1] - 1.5) for p in pts], fill=tuple(int(v) for v in np.clip(base * 1.13, 0, 255)), width=max(1, int(w * .35)), joint='curve')
bedp = np.asarray(im, float) / 255.; kr[N // 4:N // 2] = bedp[N // 4:N // 2]; save_png(f'{out}/kraut.png', np.where((Vv < .5)[..., None], kr, mu))
# ---- the boat: one sheet of white board folded up, corners pinched, a printed line, grease
def boat(m, n):
    """flat sheet s,t in -1..1; floor .150 x .058, walls 26 mm leaning out"""
    P = np.zeros((m + 1, n + 1, 3)); fx, fy, w = .076, .029, .027; tx, ty = fx / (fx + w), fy / (fy + w)
    ax = lambda k, t: np.unique(np.r_[np.linspace(-1, -t, max(2, k // 5) + 1), np.linspace(-t, t, k - 2 * max(2, k // 5) + 1), np.linspace(t, 1, max(2, k // 5) + 1)]); S_, T_ = ax(m, tx), ax(n, ty); P = np.zeros((len(S_), len(T_), 3))
    for i, s in enumerate(S_):
        for j, t in enumerate(T_):
            x, y = s * (fx + w), t * (fy + w); ox, oy = max(0, abs(x) - fx), max(0, abs(y) - fy); rise = max(ox, oy); lean = .42; X = min(abs(x), fx) + ox * lean * (1 if ox >= oy else ox / max(oy, 1e-9)); Y = min(abs(y), fy) + oy * lean * (1 if oy >= ox else oy / max(ox, 1e-9))
            if ox > 0 and oy > 0: k = min(ox, oy) / max(ox, oy); X -= .0035 * k * rise / w; Y += .002 * k * rise / w
            curl = .0012 * math.sin(s * 7 + 1) * rise / w + .001 * math.sin(t * 5 + s * 3) * rise / w; P[i, j] = (math.copysign(X, x) + curl * .5, math.copysign(Y, y) + curl, .0007 + rise * .90 + .0004 * math.sin(s * 9) * (1 - min(1, rise * 200)))
    a, b = P.shape[:2]; UVx, UVy = np.meshgrid((S_ + 1) / 2, (T_ + 1) / 4, indexing='ij'); uv = np.c_[UVx.ravel(), UVy.ravel()]; F = [(i * b + j, (i + 1) * b + j, (i + 1) * b + j + 1, i * b + j + 1) for i in range(a - 1) for j in range(b - 1)]; nrm = 7e-4; P2 = P.copy(); P2[..., 2] -= nrm * .8; P2[..., 0] += np.sign(P[..., 0]) * nrm * .5; P2[..., 1] += np.sign(P[..., 1]) * nrm * .5; n0 = a * b
    ed = [(i * b) for i in range(a)] + [(a - 1) * b + j for j in range(1, b)] + [i * b + b - 1 for i in range(a - 2, -1, -1)] + [j for j in range(b - 2, 0, -1)]; F2 = [tuple(k + n0 for k in f[::-1]) for f in F] + [(p, p + n0, q + n0, q) for p, q in zip(ed, ed[1:] + ed[:1])]; return new_mesh('boat', np.r_[P.reshape(-1, 3), P2.reshape(-1, 3)], F + F2, np.r_[uv, uv + [0, .5]])
pa = np.ones((N, N, 3)) * C(241, 238, 229); p1, p2 = noise(N, 60, 30, 4), noise(N, 7, 31); pa *= (1 - .035 * p1)[..., None]; v2 = (Vv % .5) * 2; gr = smooth(.60, .72, noise(N, 11, 32, 3) + .10 * (1 - abs(U - .5) * 3)) * (Vv < .5); pa = L(pa, C(214, 198, 160), gr * .75); fold = np.minimum(abs(abs(U * 2 - 1) - .738), abs(abs(v2 * 2 - 1) - .518)); pa *= (1 - .10 * np.exp(-(fold / .004) ** 2))[..., None]
band = (Vv >= .5) & (abs(abs(v2 * 2 - 1) - .80) < .035); red = np.sin(U * math.pi * 2 * 34) > -.1; pa = np.where((band & red)[..., None], pa * np.array([.86, .16, .14]), pa); save_png(f'{out}/boat.png', pa)
lift = lambda o, dz=.0006, dy=0: (set_co(o, co(o) + [0, dy, dz]), o)[1]
def scene(rl, fk, bd, n, sg, ft, mu_, bt): 
    r = [lift(grid('roll', roll(*rl)), .0008), lift(grid('frank', frank(*fk)), .0008), lift(bed(*bd), .0008), lift(strands(n, sg, fat=ft), .0008), lift(mustard(*mu_), .0008), boat(*bt)]
    for k, o in enumerate(r): face_out(o, k == 2)
    V = co(r[0]); vn = np.array([v.normal[:] for v in r[0].data.vertices]); out_ = (vn * [0, 1, 1] * (V - [0, 0, .02]))[V[:, 2] < .01].sum()          # the roll's skin is one open tube: its underside must look down
    if out_ < 0: r[0].data.flip_normals()
    return r
S0 = scene((56, 84), (44, 25), (60, 18), 210, 7, 1., (110, 11), (24, 18)); tree = bvh(S0); FULL = [full_normals(o, 1) for o in S0]
T = [(0, 0, .5), (.5, 0, .25), (.75, 0, .25), (.75, 0, .25), (.75, 0, .25), (0, .5, .5)]; cutv = lambda o: sample(cut[..., None], uvs(o))[:, 0]
def parts(o):
    r = []; own = bvh([q for i, q in enumerate(o) if i != 3])          # shaded by its own shape, loose shreds left out: a simpler step inside the full one goes black
    for k, (q, t) in enumerate(zip(o, T)):
        n = len(q.data.vertices); w, s = [(.16, .30), (.86, .30), (.80, .5), (.85, .75), (.80, .35), (.10, .45)][k]
        if k == 0: cv = np.zeros(n); cv[loops(q)] = cutv(q); w = .20 - .12 * cv; s = .22 + .3 * cv
        r.append(arrays(q, t, own, w, s))
    return join(r)
write_dish(f'{out}/frank.bin', 'frank', [parts(S0 if 0 else scene((34, 46), (28, 17), (40, 11), 170, 6, 1., (80, 8), (16, 12))), parts(scene((13, 20), (11, 9), (14, 5), 16, 3, 1.5, (30, 5), (6, 6))), parts(scene((6, 10), (4, 6), (5, 3), 1, 2, 1., (7, 3), (3, 3)))], 'cart', dict(plate=.085))
# ---- the pushcart's way: onions stewed soft in their red sauce instead of the kraut (the same heap, another picture)
n4, n5 = noise(N, 9, 70), noise(N, 34, 71); im = Image.new('RGB', (N, N // 2), (122, 44, 18)); d = ImageDraw.Draw(im); ro = np.random.default_rng(72)
for t in range(1500):
    f = t / 1500; x, y = ro.uniform(0, N), ro.uniform(N * .25, N * .5); a = ro.normal(0, .6); ln = ro.uniform(60, 170); w = ro.uniform(9, 19); bn = ro.normal(0, .012); pts = [(x, y)]
    for _ in range(9): a += bn * ln / 9; x += math.cos(a) * ln / 9; y += math.sin(a) * ln / 9 * 2.; pts.append((x, y))
    base = np.array([214, 140, 78]) * (.66 + .40 * f) + ro.normal(0, 9) + np.array([0, ro.normal(0, 10), 0]); d.line([(p[0] + 2, p[1] + 4) for p in pts], fill=tuple(int(v) for v in np.clip(base * .55, 0, 255)), width=int(w + 2), joint='curve'); d.line(pts, fill=tuple(int(v) for v in np.clip(base, 0, 255)), width=int(w), joint='curve'); d.line([(p[0] - 1, p[1] - 2) for p in pts], fill=tuple(int(v) for v in np.clip(base * 1.22 + 14, 0, 255)), width=max(1, int(w * .25)), joint='curve')
on = L(np.ones((N, N, 3)) * C(222, 154, 92), C(186, 92, 44), smooth(.3, .75, n4)); on = L(on, C(240, 196, 140), smooth(.6, .85, n5) * .5); ob = np.asarray(im, float) / 255.; on[N // 4:N // 2] = ob[N // 4:N // 2]; save_png(f'{out}/frank_onion.png', np.where((Vv < .5)[..., None], on, mu)); T[2:5] = [(.5, .25, .25)] * 3
write_dish(f'{out}/frank_onions.bin', 'frank_onions', [parts(scene((34, 46), (28, 17), (40, 11), 120, 6, 1.75, (80, 8), (16, 12))), parts(scene((13, 20), (11, 9), (14, 5), 14, 3, 2.2, (30, 5), (6, 6))), parts(scene((6, 10), (4, 6), (5, 3), 1, 2, 1.5, (7, 3), (3, 3)))], 'cart', dict(plate=.085))
# ---- for a hand on the street: no boat, light enough for several people. Game frame of the hand: origin in the fist, x across it (thumb and mouth at -x), +y out of the palm, middle at (0, .028, .020)
def held(o, bitten, tone):
    r = []; tile = [(0, 0, .5), (.5, 0, .25), tone, tone, tone]; seed = np.random.default_rng(90); own = None
    for q in o: 
        if bitten:          # what is past the bite is pushed back into its ragged face
            v = co(q); x0 = -.004 + .005 * np.sin(v[:, 1] * 260 + 1) + .004 * np.cos(v[:, 2] * 210); m = v[:, 0] < x0; v[m, 0] = x0[m]; set_co(q, v)
            if q is o[0]: l = uvs(q); c_ = m[loops(q)]; l[c_] = np.c_[l[c_, 0] * .3 + .35, np.clip(.90 + .06 * l[c_, 1], .90, .97)]; q.data.uv_layers[0].data.foreach_set('uv', l.ravel())
    own = bvh([q for i, q in enumerate(o) if i != 3])
    for k, (q, t) in enumerate(zip(o, tile)):
        w, s = [(.14, .3), (.86, .30), (.80, .5), (.85, .75), (.80, .35)][k]; d = arrays(q, t, own, w, s, in_air(own)); r.append(d)
    j = join(r); j['p'] = j['p'] + [0, .028 - .0245, .020]; return j
for nm, bit in (('frank_held', False), ('frank_held_half', True)):
    sc = [scene(*a)[:5] for a in (((16, 24), (13, 9), (12, 5), 24, 3, 1.9, (24, 5), (3, 3)), ((9, 13), (7, 6), (6, 3), 5, 2, 2.2, (10, 4), (3, 3)), ((6, 8), (4, 5), (4, 3), 1, 2, 2., (6, 3), (3, 3)))]
    write_dish(f'{out}/{nm}.bin', nm, [held(q, bit, (.5, .25, .25)) for q in sc], 'cart', dict(feet=[]))
