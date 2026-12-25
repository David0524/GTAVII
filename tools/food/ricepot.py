"""Carmen's caldero: round cast aluminum, two ears, black with years inside. Full, half scooped out, scraped down to the crust. All our own."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from foodlib import *
from PIL import Image, ImageDraw
out = sys.argv[2]; reset(); C = lambda *c: np.array(c) / 255.; L = lambda a, b, t: a + (b - a) * np.asarray(t)[..., None]; N = 1024; g = (np.arange(N) + .5) / N; U, V_ = np.meshgrid(g, g)
OUT = [(.1420, .1180), (.1455, .1172), (.1452, .1130), (.1405, .1110), (.1390, .0800), (.1330, .0420), (.1180, .0160), (.0980, .0040), (.0900, .0), (0, .0)]; INN = [(0, .0060), (.0880, .0065), (.1080, .0170), (.1240, .0440), (.1330, .0800), (.1365, .1130), (.1390, .1178), (.1420, .1180)]
inner_r = lambda z: np.interp(z, [p[1] for p in INN[1:]], [p[0] for p in INN[1:]])
def lathe(p, seg, v0, v1, inside):
    t = np.r_[0, np.cumsum(np.hypot(*np.diff(np.array(p), axis=0).T))]; t /= t[-1]; V, F, UV = [], [], []
    for (r, z), q in zip(p, t):
        for k in range(seg + 1): a = 2 * math.pi * k / seg; w = 1 + .004 * math.sin(3 * a + 1) * (z / .118); V.append((r * w * math.cos(a), r * w * math.sin(a), z)); UV.append((k / seg, v0 + (v1 - v0) * q))
    s = seg + 1; F = [(i * s + k, i * s + k + 1, (i + 1) * s + k + 1, (i + 1) * s + k) for i in range(len(p) - 1) for k in range(seg)]; o = new_mesh('pot', V, F, UV); weld(o, 1e-5); W = co(o); vn = np.array([v.normal[:] for v in o.data.vertices]); m = W[:, 2] > .04
    if ((vn[m, :2] * W[m, :2]).sum() > 0) == inside: o.data.flip_normals()
    return o
def ear(side, a, b):
    V, F, UV = [], [], []
    for i in range(a):
        t = i / (a - 1) * 2 - 1; y = .042 * t; x = .1290 + .040 * (1 - abs(t) ** 3.2); d = np.array([-.040 * 3.2 * abs(t) ** 2.2 * np.sign(t), .042]); d /= np.linalg.norm(d); n = np.array([d[1], -d[0]])
        for j in range(b): c = 2 * math.pi * j / b; V.append((side * (x + n[0] * math.cos(c) * .0062), side * (y + n[1] * math.cos(c) * .0062), .102 + math.sin(c) * .0052)); UV.append((.1 + .2 * i / a, .30 + .04 * j / b))
    return face_out(new_mesh('ear', V, [(i * b + j, i * b + (j + 1) % b, (i + 1) * b + (j + 1) % b, (i + 1) * b + j) for i in range(a - 1) for j in range(b)], UV))
n1, n2, n3 = noise(N, 6, 1), noise(N, 32, 2), noise(N, 150, 3, 2)
al = L(np.ones((N, N, 3)) * [.60, .60, .59], np.array([.44, .43, .41]), n1); al *= (1 - .10 * n3 - .10 * smooth(.55, .8, n2))[..., None]; al = L(al, C(92, 62, 40), smooth(.30, .47, V_) * smooth(.3, .7, n2 * .5 + n1 * .5) * .75); al = L(al, C(40, 28, 20), smooth(.38, .48, V_) * .7); drip = smooth(.62, .74, noise(N, 26, 5, 2)) * smooth(.30, .06, V_); al = L(al, C(110, 78, 50), drip * .45)
ins = L(np.ones((N, N, 3)) * C(46, 42, 39), C(84, 78, 72), smooth(.45, .8, n1) * .6 + smooth(.93, 1., V_) * .7); ins *= (.85 + .3 * n3)[..., None]; starch = smooth(.66, .78, noise(N, 40, 6, 3)) * smooth(.99, .75, V_); ins = L(ins, C(214, 200, 168), starch * .5); save_png(f'{out}/pot.png', np.where((V_ < .5)[..., None], al, ins))
def rice_picture(path, base, warm, n, toasted=None):
    im = Image.new('RGB', (N, N), tuple(int(v) for v in base * .84)); d = ImageDraw.Draw(im); r = np.random.default_rng(n)
    tm = None if toasted is None else toasted
    for t in range(n):
        x, y = r.uniform(-20, N + 20, 2); a = r.uniform(0, 3.14); f = t / n; c = base * (.88 + .12 * f) + r.normal(0, 3.5)
        if tm is not None: k = tm[int(np.clip(y, 0, N - 1)), int(np.clip(x, 0, N - 1))]; c = c * (1 - k) + warm * r.uniform(.72, 1.15) * k
        l = r.uniform(13, 19) * 1.0; w = int(r.uniform(9, 12)); dx, dy = l * math.cos(a), l * math.sin(a); P = lambda o, wd, col: ([d.line([(x - dx / 2 + o[0], y - dy / 2 + o[1]), (x + dx / 2 + o[0], y + dy / 2 + o[1])], fill=col, width=wd)] + [d.ellipse((x + s * dx / 2 + o[0] - wd / 2, y + s * dy / 2 + o[1] - wd / 2, x + s * dx / 2 + o[0] + wd / 2, y + s * dy / 2 + o[1] + wd / 2), fill=col) for s in (-1, 1)])
        q = lambda m, e=0: tuple(int(max(0, min(255, v * m + e))) for v in c); P((1.5, 2.5), w + 2, q(.80)); P((0, 0), w, q(1)); P((-1.5, -2), max(2, w // 3), q(1, 9))
    save_png(path, ndimage.gaussian_filter(np.asarray(im, float)[::-1] / 255., (.8, .8, 0)))
rice_picture(f'{out}/pot_rice.png', np.array([250., 243., 222.]), None, 9000); q = np.hypot(U - .5, V_ - .5) * 2; tst = np.clip(.62 + .5 * (noise(N, 9, 8) - .4) + .35 * smooth(.55, .95, q), 0, 1); rice_picture(f'{out}/pot_crust.png', np.array([246., 222., 160.]), np.array([176., 108., 42.]), 9000, tst[::-1])
rng = np.random.default_rng(7); bump = noise(256, 9, 20, 3); BH = lambda x, y: (ndimage.map_coordinates(bump, [np.atleast_1d((y / .3 + .5) * 255), np.atleast_1d((x / .3 + .5) * 255)], order=1) - .5)
def surface(kind, x, y):
    """the rice's top: rounded when full; a scooped hollow when half; a thin crust climbing the wall when scraped"""
    r = np.hypot(x, y); b = BH(x, y)
    if kind == 'full': return .1020 + .0150 * (1 - (r / .134) ** 2.4) + b * .010
    if kind == 'half': d = np.hypot((x - .030) / 1.05, (y + .030) / .9); return .0780 - .0500 * smooth(.095, .040, d + b * .035) + b * .012 + .006 * smooth(.09, .13, r)
    return .0078 + .0035 * (.5 + b) + .024 * smooth(.080, .118, r + b * .020)
def rice(kind, rings, seg, fuzz=0):
    zt = {'full': .1015, 'half': .080, 'crust': .036}[kind]; V, F, UV = [(0, 0, float(surface(kind, 0., 0.)[0]))], [], [(.5, .5)]
    for i in range(1, rings + 1):
        for k in range(seg):
            a = 2 * math.pi * k / seg; f = (i / rings); R_ = .134 if kind == 'full' else .1335 if kind == 'half' else .1195 * (1 + .045 * math.sin(a * 3 + 1) + .03 * math.sin(a * 7 + 2) + .015 * math.sin(a * 17)); r = R_ * f; x, y = r * math.cos(a), r * math.sin(a); z = float(surface(kind, x, y)[0]); lim = float(inner_r(max(z, .008))) - .0004; r2 = min(r, lim) if i < rings else lim; V.append((r2 * math.cos(a), r2 * math.sin(a), z)); UV.append((.5 + .49 * f * math.cos(a), .5 + .49 * f * math.sin(a)))
    F += [(0, 1 + k, 1 + (k + 1) % seg) for k in range(seg)] + [(1 + (i - 1) * seg + k, 1 + i * seg + k, 1 + i * seg + (k + 1) % seg, 1 + (i - 1) * seg + (k + 1) % seg) for i in range(1, rings) for k in range(seg)]; return new_mesh('rice', V, F, UV)
def grains(kind, n):
    V, F, UV = [], [], []; r = np.random.default_rng(9)
    for m in range(n):
        a, q_ = r.uniform(0, 6.28), math.sqrt(r.random()) * (.128 if kind != 'crust' else .108); x, y = q_ * math.cos(a), q_ * math.sin(a); z = float(surface(kind, x, y)[0]) + .0009; t = r.uniform(0, 6.28); e = 2e-3; gx = float(surface(kind, x + e, y)[0] - surface(kind, x - e, y)[0]) / (2 * e); gy = float(surface(kind, x, y + e)[0] - surface(kind, x, y - e)[0]) / (2 * e); d = np.array([math.cos(t), math.sin(t), gx * math.cos(t) + gy * math.sin(t) + r.normal(0, .25)]) * .0036; p = np.array([x, y, z]); b = len(V); sd = np.array([-math.sin(t), math.cos(t), 0]); up = np.array([0, 0, 1.])
        for s_, w in ((-1, .0005), (-.6, .0011), (.6, .0011), (1, .0005)):
            for c in range(3): an = 2.0944 * c + .5; V.append(p + d * s_ + sd * math.cos(an) * w + up * math.sin(an) * w); UV.append((.3 + .3 * r.random() * 0 + .1 * m / n + .01 * c, .4 + .01 * s_))
        F += [(b, b + 1, b + 2), (b + 11, b + 10, b + 9)] + [(b + i * 3 + c, b + i * 3 + (c + 1) % 3, b + (i + 1) * 3 + (c + 1) % 3, b + (i + 1) * 3 + c) for i in range(3) for c in range(3)]
    return face_out(new_mesh('grain', V, F, UV))
TP, TR, TC = (0, 0, .5), (.5, 0, .5), (0, .5, .5)
for name, kind in (('ricepot', 'full'), ('ricepot_half', 'half'), ('ricepot_end', 'crust')):
    def scene(k):
        sg = [56, 20, 10][k]; o, i_ = (OUT, INN) if k == 0 else (OUT[::2] + [OUT[-1]], [INN[j] for j in (0, 1, 3, 5, 7)]) if k == 1 else ([OUT[1], OUT[4], OUT[6], OUT[8]], [INN[1], INN[4], INN[7]]); T = TC if kind == 'crust' else TR; it = [(lathe(o, sg, .02, .48, False), TP, .58, 0), (lathe(i_, sg, .52, .98, True), TP, .5, 0), (rice(kind, [18, 6, 2][k], [56, 20, 10][k]), T, .55 if kind != 'crust' else .72, .6)] + [(ear(s_, [14, 7, 4][k], [8, 5, 3][k]), TP, .6, 0) for s_ in (-1, 1)]
        if k == 0: it.append((grains(kind, 190 if kind != 'crust' else 60), T, .6, .6))
        return it
    S0 = scene(0); tree = bvh([q[0] for q in S0]); pot = bvh([q[0] for q in S0 if q[0].name.startswith(('pot', 'ear'))]); write_dish(f'{out}/{name}.bin', name, [join([arrays(o, t, pot if o.name.startswith('rice') else tree, w, s) for o, t, w, s in (S0 if k == 0 else scene(k))]) for k in range(3)], 'home', dict(feet=[[0, 0, .118, .118]]))
