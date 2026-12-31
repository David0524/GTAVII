"""What fills Zelnick's counter: trays of sliced meats, salads and knishes for the glass case, whole pieces, the steam box full. One picture sheet with the slicing board
and the pickle bowls (deli.py), so the whole counter is one draw. All our own.   case.py - out   (after pastrami.py and street.py: bark and knish are their pictures)"""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
import deli as DELI
from shapes import *
out = sys.argv[2]; N = 512
# ---- one slice each, seen whole: u, v over its outline
def slice_pic(lo, hi, edge, seed, rim=.06, grain=.5, deep=None):
    f = ndimage.zoom(noise(128, 40, seed + 9, 3)[:, :20], (4, 25.6), order=1)[:N, :N]; p = L(flat_(*hi), C(*lo), smooth(.32, .72, ns(5, seed))); p = L(p, p * 1.16, smooth(.5, .85, f) * grain); p = L(p, p * .82, smooth(.62, .9, ns(26, seed + 1)) * .5)
    if deep: p = L(p, C(*deep), smooth(.62, .95, RR + .10 * (ns(7, seed + 2) - .5)))
    return L(p, C(*edge), smooth(1 - rim * 1.5, 1 - rim * .5, RR + .035 * (ns(14, seed + 3) - .5)))
corned = slice_pic((158, 58, 62), (202, 98, 92), (150, 78, 66), 800, .05); fat = smooth(.70, .80, Y + .10 * np.sin(X * 3 + 1) + .10 * (ns(9, 805) - .5)) * smooth(1., .93, RR); corned = L(corned, C(226, 188, 164), fat * .85); corned = L(corned, C(228, 186, 166), smooth(.70, .78, ns(12, 806)) * .55)
beef = slice_pic((158, 52, 48), (190, 84, 72), (50, 30, 22), 810, .06, .6, (122, 82, 62)); beef = L(beef, C(224, 190, 160), smooth(.74, .80, ns(10, 816)) * .5)
turkey = slice_pic((222, 198, 164), (242, 226, 200), (176, 112, 56), 820, .045, .35); turkey = L(turkey, C(206, 172, 138), smooth(.70, .74, abs(ns(4, 826) - .5) * 2) * .3)
tongue = slice_pic((184, 116, 106), (212, 152, 140), (216, 184, 166), 830, .07, .25); tongue = L(tongue, C(232, 200, 184), smooth(.66, .76, ns(18, 836)) * .5)
salami = slice_pic((128, 34, 32), (160, 52, 44), (74, 30, 24), 840, .04, .3); salami = dots(salami, 300, C(238, 214, 198), 2, 8, 846, a=.9); salami = dots(salami, 90, C(28, 20, 18), 1.5, 3, 847, a=.8)
save_png(f'{out}/case_a.png', np.vstack([np.hstack([corned, beef]), np.hstack([turkey, tongue])])); save_png(f'{out}/case_salami.png', salami)
Image.open(f'{out}/street_a.png').crop((512, 512, 1024, 1024)).save(f'{out}/case_knish.png')
h = N // 2; sl_ = lines(flat_(222, 220, 178), 420, C(246, 244, 218), 40, 130, 7, 850); sl_ = lines(sl_, 180, C(176, 186, 120), 30, 100, 4, 851, a=.7); sl_ = lines(sl_, 60, C(214, 118, 48), 20, 60, 5, 852)
po_ = L(flat_(240, 222, 164), C(196, 164, 92), smooth(.35, .7, ns(9, 855))); po_ = dots(po_, 60, C(248, 238, 200), 20, 46, 856, a=.8); po_ = dots(po_, 90, C(92, 122, 52), 2, 5, 857); po_ = dots(po_, 46, C(172, 62, 40), 3, 6, 858, a=.8)
li_ = L(flat_(138, 98, 72), C(104, 70, 50), smooth(.3, .7, ns(12, 860))); li_ = dots(li_, 200, C(176, 136, 102), 2, 7, 861, a=.6); li_ = dots(li_, 60, C(238, 226, 170), 3, 8, 862, a=.7)
co_ = L(flat_(176, 84, 78), C(136, 56, 54), smooth(.3, .7, ns(6, 865))); co_ = L(co_, C(226, 190, 168), smooth(.56, .74, ns(5, 866)) * .7); co_ = lines(co_, 160, C(196, 112, 100), 60, 200, 2, 867, ang=(-.15, .15), a=.6)
save_png(f'{out}/case_b.png', np.vstack([np.hstack([sl_, po_]), np.hstack([li_, co_])]))
A, SAL, KNI, B = (0, 0, .5), (.5, 0, .25), (.75, 0, .25), (.5, .25, .25); q4 = lambda i, j: box(i / 2, j / 2, .5, .5); FULL = box(0, 0, 1, 1)
# kind: tile, its corner, half sizes of a slice, squareness, ruffle, columns, wet
KIND = {'corned': (A, q4(0, 0), .068, .047, 2.6, .0032, 2, .44), 'beef': (A, q4(1, 0), .070, .052, 2.3, .0050, 2, .46), 'turkey': (A, q4(0, 1), .072, .050, 2.3, .0026, 2, .34), 'tongue': (A, q4(1, 1), .046, .052, 2.2, .0016, 3, .42), 'salami': (SAL, FULL, .0455, .0455, 2.0, .0010, 3, .38)}
LEFT = {'tongue': (.62, .40, .52), 'corned': (1, .72, 1), 'salami': (1, 1, .70), 'beef': (.86, 1, 1), 'turkey': (1, .90, 1)}; LOOSE = {'tongue': .35, 'beef': .16, 'turkey': .10, 'corned': .12, 'salami': .08}          # what is left of each row; how many slices slid out of it
def sliced(kind, deep):
    """rows of slices, each lying on the one before it"""
    tile, uv, rx, ry, sq, ruf, cols, wet = KIND[kind]; seed = sum(map(ord, kind))
    def make(k):
        a, b = pk(k, 5, 2, 1), pk(k, 12, 10, 5); q = np.random.default_rng(seed); step = pk(k, .021, .042, .11); n = int((deep - 2 * ry + .02) / step) + 1; V, F, T = [], [], []
        for c in range(cols):
            x0 = (c - (cols - 1) / 2) * (.272 / cols)
            for m in range(n):
                if m > n * LEFT[kind][c]: continue          # some of it is sold
                cx, cy, tilt, sc, rot = x0 + q.normal(0, .003), deep / 2 - ry - m * step + q.normal(0, .002), .30 + q.normal(0, .05), q.uniform(.92, 1.05), q.normal(0, .10); ph = q.uniform(0, 6.28, 3); slid = q.random() < LOOSE[kind]; cx, rot, tilt = cx + slid * q.normal(0, .016), rot + slid * q.normal(0, .6), tilt * (1 - .35 * slid); an = np.linspace(0, 2 * math.pi, b, endpoint=False) + rot; b0 = len(V)
                for i in range(a + 1):
                    r_ = i / a; ex, ey = np.sign(np.cos(an)) * abs(np.cos(an)) ** (2 / sq) * r_, np.sign(np.sin(an)) * abs(np.sin(an)) ** (2 / sq) * r_
                    if i == 0: ex, ey, aa = ex[:1], ey[:1], an[:1]
                    else: aa = an
                    y = ey * ry * sc; z = .0040 + (y + ry) * math.sin(tilt) * .62 + ruf * r_ ** 2 * (np.sin(aa * 3 + ph[0]) + .6 * np.sin(aa * 5 + ph[1])) * (1 if k < 2 else 0) + .006 * r_ ** 2 * (ey > .3)
                    V += np.c_[cx + ex * rx * sc, cy + y, np.maximum(z, .0012)].tolist(); T += uv(.5 + .5 * ex, .5 + .5 * ey).tolist()
                F += [(b0, b0 + 1 + j, b0 + 1 + (j + 1) % b) for j in range(b)] + [(b0 + 1 + (i - 1) * b + j, b0 + 1 + i * b + j, b0 + 1 + i * b + (j + 1) % b, b0 + 1 + (i - 1) * b + (j + 1) % b) for i in range(1, a) for j in range(b)]
        return [(upward(new_mesh('slices', V, F, T)), tile, wet, .45)]
    return make
def salad(j, seed, lump, wet):
    """a heap in its tray, a hollow where the spoon was"""
    def make(k):
        a, b = pk(k, 34, 12, 4), pk(k, 24, 9, 3); q = np.random.default_rng(seed); f = q.uniform(0, 6.28, 6); xs, ys = np.linspace(-.136, .136, b + 1), np.linspace(-.20, .20, a + 1); X_, Y_ = np.meshgrid(xs, ys); e = np.clip((1 - abs(X_ / .136) ** 3.4) * (1 - abs(Y_ / .20) ** 4.5), 0, 1) ** .62
        z = .003 + e * (.052 + .016 * np.sin(X_ * 14 + f[0]) * np.sin(Y_ * 11 + f[1]) - .022 * np.exp(-((X_ - .04) ** 2 + (Y_ + .07) ** 2) / .0018) + lump * (np.sin(X_ * 150 + f[2] + 2 * np.sin(Y_ * 60)) * np.sin(Y_ * 130 + f[3]) + .6 * np.sin(X_ * 260 + Y_ * 90 + f[4]) * np.sin(Y_ * 240 + f[5])))
        fold = lambda t: abs((t + 1) % 2 - 1); u = q4(j % 2, j // 2)
        r = []; top = lambda x, y: float(z[int(round((y + .20) / .40 * a)), int(round((x + .136) / .272 * b))])
        for m in range(pk(k, *((74, 52, 0) if j == 1 else (240, 110, 0) if j == 0 else (0, 0, 0)))):
            x, y = q.uniform(-.118, .118), q.uniform(-.178, .178); h_ = top(x, y)
            if j == 1: c = ball(q.uniform(.0070, .0105) * pk(k, 1, 1.3), pk(k, 4, 2), pk(k, 7, 5), q4(1, 0), 890 + m, (q.uniform(.9, 1.35), 1, .62), .10, 'lump'); r.append((spun(c, (x, y, h_ + q.uniform(-.001, .0025)), q.uniform(0, 6), q.uniform(-.4, .4)), B, wet, .45))
            else:
                t, ln, wd, bn = q.uniform(0, 6.28), q.uniform(.016, .036), q.uniform(.0011, .0021) * pk(k, 1, 2.2), q.normal(0, .5); sg = pk(k, 4, 2); V, F, T = [], [], []; u0, v0 = q.uniform(0, .8), q.uniform(0, .9)
                for i in range(sg + 1): V += [(x - math.sin(t) * wd, y + math.cos(t) * wd, h_ + .0020 + .0016 * math.sin(i * 2 + m)), (x, y, h_ + .0032 + .0016 * math.sin(i * 2 + m)), (x + math.sin(t) * wd, y - math.cos(t) * wd, h_ + .0020 + .0016 * math.sin(i * 2 + m))]; T += [q4(0, 0)(u0 + .1 * i / sg, v0 + .03 * w_) for w_ in range(3)]; x = float(np.clip(x + math.cos(t) * ln / sg, -.124, .124)); y = float(np.clip(y + math.sin(t) * ln / sg, -.185, .185)); t += bn
                F = [(i * 3 + w_, i * 3 + w_ + 3, i * 3 + w_ + 4, i * 3 + w_ + 1) for i in range(sg) for w_ in range(2)]; r.append((upward(new_mesh('lump', V, F, T)), B, wet, .5))
        return r + [(upward(grid(np.stack([X_, Y_, z], -1), u(fold(X_ / .15 + .1), fold((Y_ + np.sign(Y_) * (.043 - z) * .9) / .15 + .2)), 'heap')), B, wet, .4)]
    return make
def knishes(k):
    a = pk(k, 12, 5, 2); q = np.random.default_rng(870); u = np.sin(np.linspace(-1, 1, a + 1) * math.pi / 2); X_, Y_ = np.meshgrid(u, u, indexing='ij'); r = []
    for i in range(3):
        for j in range(5):
            if (i, j) in ((2, 0), (1, 0)): continue
            z = .002 + .030 * ((1 - abs(X_) ** 5) * (1 - abs(Y_) ** 5)) ** .42; o = upward(grid(np.stack([X_ * .041 * (1 - .05 * Y_ ** 2), Y_ * .041 * (1 - .05 * X_ ** 2), z], -1), FULL(X_ * .5 + .5, Y_ * .5 + .5), 'knish')); r.append((spun(o, ((i - 1) * .090 + q.normal(0, .002), (j - 2) * .090 + q.normal(0, .002), .001), q.normal(0, .08) + (math.pi if q.random() < .5 else 0)), KNI, .42, .12))
    return r
def piece(k, corned_, fine):
    """a whole pastrami, or a corned beef cut from the same shape, its cut face to the front (-y)"""
    m, n = fine[min(k, 2)]; r = [(o, t, w, s) for o, t, w, s in DELI.meat(m, n)]; g_ = []
    for o, t, w, s in r:
        v = co(o); set_co(o, np.c_[v[:, 1], -(v[:, 0] + .078), v[:, 2] - DELI.H_])          # long side in y, the face toward the customer
        if corned_ and t is DELI.T_BARK:
            if o.name.startswith('pepper'): continue
            l = uvs(o); z = q4(1, 1)(l[:, 0], np.clip((l[:, 1] - .762) / .228, 0, 1)); o.data.uv_layers[0].data.foreach_set('uv', z.ravel()); t, w, s = B, .84, .35
        g_.append((o, t, w, s))
    return g_
def lay(k, places, fine):
    r = []
    for x, y, z, rot, sc, c, *tl in places:
        for o, t, w, s in piece(k, c, fine): set_co(o, co(o) * sc); spun(o, (x, y, z), rot, *(tl or [])); r.append((o, t, w, s))
    return r
WHOLE = [(-.070, -.115, 0, .04, .90, 0), (.070, -.112, 0, -.06, .92, 1), (-.068, .112, 0, .08, .92, 1), (.071, .115, 0, 3.1, .90, 0)]
STEAM = [(-.385, -.085, 0, .05, 1.0, 0), (-.225, -.088, 0, -.08, 1.02, 1), (-.070, -.080, 0, .04, .96, 0), (.085, -.088, 0, .10, 1.0, 0), (.245, -.084, 0, -.04, 1.0, 1), (.395, -.085, 0, .02, .92, 0), (-.30, .105, 0, 3.2, 1.0, 1), (-.13, .108, 0, 3.0, .98, 0), (.05, .105, 0, 3.2, 1.0, 1), (.22, .108, 0, 3.1, 1.0, 0), (-.15, .035, .062, .5, .95, 0, .05, .08), (.17, .030, .064, -.45, .95, 1, .04, -.06)]
whole = lambda k: lay(k, WHOLE if k < 2 else WHOLE, [(10, 32), (4, 12), (2, 6)]); steam = lambda k: lay(k, STEAM if k < 2 else STEAM[:6], [(8, 26), (3, 9), (2, 5)])
for name, fn in [(f'case_{q}', sliced(q, .43)) for q in KIND] + [('case_slaw', salad(0, 880, .0050, .80)), ('case_potato', salad(1, 881, .0070, .72)), ('case_liver', salad(2, 882, .0034, .50)), ('case_knish', knishes), ('case_whole', whole), ('steam_meats', steam)]:
    res = []
    for k in range(3): it = fn(k); t = bvh([q[0] for q in it if not q[0].name.startswith(('pepper', 'lump'))]); res.append(join([arrays(o, tl, t, w, s, (lambda P, N_: np.maximum(openness(t, P, N_), .10))) for o, tl, w, s in it]))
    write_dish(f'{out}/{name}.bin', name, res, 'case', dict(feet=[]))
