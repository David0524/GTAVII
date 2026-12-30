"""The rest of what the counters sell: grilled cheese, ham on rye, ham on a roll, cruller, doughnut, potato salad, pickled eggs, Hanyang's cold noodles, beef soup
with rice, mung bean pancake and barley tea; and two bar glasses left standing, a highball and a short beer. One picture sheet. All our own.   more.py - out"""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from foodlib import *
from shapes import *
out = sys.argv[2]; reset()
# ---- the sheet: 4 x 4 cells of 512
cell = {}; pics = {}
def put(name, i, j, pic): pics[(i, j)] = pic; cell[name] = box(i / 4, j / 4, .25, .25)
def quarter(name, a, b): f = cell[name]; return lambda u, v: f((a + np.clip(u, 0, 1) * .94 + .03) / 2, (b + np.clip(v, 0, 1) * .94 + .03) / 2)
four = lambda a, b, c, d: np.vstack([np.hstack([a[:256, :256], b[:256, :256]]), np.hstack([c[:256, :256], d[:256, :256]])])
t = L(flat_(226, 166, 84), C(166, 92, 34), smooth(.35, .68, ns(6, 900) * .7 + .3 * ns(20, 901))); t = L(t, C(98, 50, 20), smooth(.70, .86, ns(9, 902)) * .7); t = L(t, C(240, 206, 140), smooth(.72, .84, ns(24, 903)) * .5); put('toast', 0, 0, t)
r = L(flat_(206, 176, 128), C(178, 142, 94), smooth(.3, .7, ns(12, 905))); r = dots(r, 260, C(150, 114, 70), 1.5, 6, 906, a=.6); r = dots(r, 60, C(74, 50, 30), 2, 4, 907, a=.8); put('rye', 1, 0, r)
h = L(flat_(222, 142, 134), C(200, 112, 108), smooth(.3, .7, ns(6, 910))); h = lines(h, 120, C(236, 176, 166), 30, 140, 3, 911, a=.5); h = L(h, C(244, 220, 204), smooth(.70, .76, abs(ns(4, 912) - .5) * 2 + .12 * ns(20, 913)) * .8); put('ham', 2, 0, h)
an_, r_ = np.arctan2(Y, X), RR; sp = np.exp(-((((an_ / 6.2832 * 5 + r_ * 1.15) % 1) - .5) / .06) ** 2) * smooth(.08, .2, r_); k_ = L(flat_(220, 154, 78), C(176, 104, 42), smooth(.3, .75, ns(5, 915)) * smooth(1., .4, r_)); k_ = L(k_, C(242, 208, 150), np.clip(sp, 0, 1) * .7); put('roll', 3, 0, k_)
d_ = L(flat_(204, 132, 62), C(158, 88, 34), smooth(.3, .72, ns(7, 920))); d_ = L(d_, C(238, 206, 156), smooth(.58, .8, ns(12, 921)) * .55); d_ = dots(d_, 120, C(128, 68, 26), 1.5, 4, 922, a=.5); put('dough', 0, 1, d_)
po_ = L(flat_(238, 222, 170), C(214, 190, 124), smooth(.35, .7, ns(9, 855))); po_ = dots(po_, 34, C(248, 236, 196), 22, 48, 856, a=.85); po_ = dots(po_, 90, C(92, 122, 52), 2, 5, 857); po_ = dots(po_, 46, C(172, 62, 40), 3, 6, 858, a=.8); po_ = dots(po_, 120, C(60, 48, 36), .8, 1.6, 859); put('potato', 1, 1, po_)
eg = L(flat_(240, 226, 204), C(226, 200, 170), smooth(.4, .7, ns(5, 925))); yo = L(flat_(236, 176, 62), C(214, 146, 44), smooth(.3, .7, ns(14, 926))); gr = L(flat_(92, 122, 52), C(62, 92, 36), smooth(.3, .7, ns(9, 927))); gr = lines(gr, 60, C(150, 170, 90), 20, 60, 2, 928); pe = L(flat_(244, 240, 218), C(226, 218, 184), smooth(.3, .8, ns(6, 929))); put('egg', 2, 1, four(eg, yo, gr, pe))
no = lines(flat_(122, 100, 78), 300, C(168, 144, 116), 200, 500, 5, 930, ang=(-.12, .12)); no = lines(no, 160, C(88, 70, 54), 200, 500, 3, 931, ang=(-.12, .12)); put('noodle', 3, 1, no)
br = L(flat_(238, 232, 214), C(226, 216, 190), smooth(.35, .75, ns(5, 935))); br = L(br, C(246, 242, 230), smooth(.55, .8, ns(13, 936)) * .6)          # ox bones boiled a day: white, not clear
bk = L(flat_(148, 128, 108), C(112, 94, 78), smooth(.3, .7, ns(6, 937))); bk = lines(bk, 260, C(174, 154, 132), 60, 200, 2, 938, ang=(-.10, .10), a=.7); bk = lines(bk, 160, C(98, 74, 62), 50, 170, 2, 939, ang=(-.10, .10), a=.65); bk = L(bk, C(232, 220, 196), smooth(.56, .66, -Y + .10 * np.sin(X * 4 + 1) + .14 * (ns(8, 931) - .5))); bk = L(bk, C(206, 186, 160), smooth(.72, .78, abs(ns(3, 932) - .5) * 2) * .6)
sm = lines(flat_(240, 234, 216), 140, C(250, 246, 234), 200, 500, 5, 933, ang=(-.12, .12)); put('broth', 0, 2, four(br, bk, sm, L(flat_(226, 196, 122), C(240, 220, 160), smooth(0, .9, RR))))
ri = dots(flat_(214, 210, 196), 2600, C(248, 246, 238), 4, 7, 940, a=.9); ri = dots(ri, 700, C(255, 254, 250), 3, 5, 941); put('rice', 1, 2, ri)
pa = L(flat_(214, 158, 66), C(160, 92, 30), smooth(.36, .7, ns(9, 945) * .7 + .3 * ns(28, 946))); pa = L(pa, C(84, 44, 18), smooth(.68, .84, ns(13, 947)) * .7); pa = dots(pa, 40, C(178, 56, 30), 5, 13, 948, a=.7); pa = lines(pa, 34, C(94, 126, 48), 30, 80, 8, 949, a=.85); pa = L(pa, C(112, 60, 22), smooth(.86, .98, RR) * .6); put('pancake', 2, 2, pa)
be = L(flat_(158, 116, 94), C(124, 84, 66), smooth(.3, .7, ns(9, 951))); be = lines(be, 60, C(176, 134, 110), 30, 90, 2, 952, ang=(-.2, .2)); put('sauces', 3, 2, four(flat_(142, 88, 34), flat_(226, 160, 52), be, flat_(196, 142, 74)))
wh = flat_(238, 235, 226) * (.98 + .04 * ns(6, 955))[..., None]; st = flat_(206, 206, 204) * (.95 + .08 * ns(40, 956))[..., None]; wx = L(flat_(238, 236, 228), C(226, 222, 206), smooth(.5, .8, ns(6, 957)) * .6); cr = L(flat_(150, 92, 48), C(108, 62, 30), smooth(.3, .7, ns(9, 958))); put('ware', 0, 3, four(wh, st, wx, cr))
ch = L(flat_(240, 162, 44), C(226, 138, 30), smooth(.3, .7, ns(4, 960))); le = L(flat_(120, 164, 66), C(78, 126, 40), smooth(.3, .7, ns(6, 961))); mu = flat_(206, 156, 34); fo = L(flat_(250, 244, 228), C(232, 218, 184), smooth(.4, .7, ns(16, 962))); put('bits', 1, 3, four(ch, le, mu, fo))
dk = L(flat_(66, 50, 40), C(42, 32, 26), smooth(.3, .7, ns(8, 965))); wo = L(flat_(244, 236, 214), C(228, 212, 178), smooth(.3, .7, ns(14, 966))); wo = dots(wo, 120, C(206, 184, 144), 1, 4, 967, a=.6); put('ware2', 2, 3, four(dk, wo, flat_(222, 230, 232), L(flat_(196, 178, 138), C(178, 156, 112), smooth(.3, .7, ns(5, 969)))))
put('plate', 3, 3, plate_picture(512, None, [(.0690, .0708, (.10, .27, .19))], 970, [((.45, .27, .15), 18, .0008, 0, 0, .05)], R=.0790, prof=[(r * .0790 / .1232, z * .72) for r, z in RESTAURANT])[::-1])
sheet = np.zeros((2048, 2048, 3)); 
for (i, j), p in pics.items(): sheet[j * 512:j * 512 + 512, i * 512:i * 512 + 512] = p
save_png(f'{out}/more.png', sheet); ALL = (0, 0, 1)
EGG, YOLK, PICK, PEAR = (quarter('egg', *q) for q in ((0, 0), (1, 0), (0, 1), (1, 1))); TEA, BEER, BEEF, RYEW = (quarter('sauces', *q) for q in ((0, 0), (1, 0), (0, 1), (1, 1))); WHITE, STEEL, WAX, CRST = (quarter('ware', *q) for q in ((0, 0), (1, 0), (0, 1), (1, 1))); CHEESE, LEAF, MUST, FOAM = (quarter('bits', *q) for q in ((0, 0), (1, 0), (0, 1), (1, 1))); DARK, CRUMB, ICE, RED = (quarter('ware2', *q) for q in ((0, 0), (1, 0), (0, 1), (1, 1))); MILK, BRISKET, SOMYEON, FAT = (quarter('broth', *q) for q in ((0, 0), (1, 0), (0, 1), (1, 1)))
c = cell
# ---- pieces
def slab(poly, z0, z1, k, top, side, puff=0., seed=0, cut=None, rim=None, name='slab'):
    """a flat piece over any outline: (n, 2) round its middle. side(u, v, cut?) paints its edge; the top may dome a little"""
    P = np.asarray(poly, float); n = len(P); ctr = P.mean(0); q = np.random.default_rng(seed); ph = q.uniform(0, 6.28, 4); ext = abs(P - ctr).max(); rings = pk(k, 6, 3, 1); V, F, T = [], [], []; bump = lambda p: .0009 * np.sin(p[:, 0] * 150 + ph[0]) * np.sin(p[:, 1] * 130 + ph[1]) if k < 2 else 0 * p[:, 0]
    V.append((*ctr, z1 + puff)); T.append(top(.5, .5)); fr = [i / rings for i in range(1, rings + 1)]
    for f in fr:
        p = ctr + (P - ctr) * (f if f < 1 else .985); V += np.c_[p, z1 + puff * (1 - f ** 3) + bump(p) * (f < 1) - .0010 * (f == 1)].tolist(); T += top(.5 + .5 * (p[:, 0] - ctr[0]) / ext, .5 + .5 * (p[:, 1] - ctr[1]) / ext).tolist()
    F += [(0, 1 + j, 1 + (j + 1) % n) for j in range(n)] + [(1 + (i - 1) * n + j, 1 + i * n + j, 1 + i * n + (j + 1) % n, 1 + (i - 1) * n + (j + 1) % n) for i in range(1, rings) for j in range(n)]
    o = upward(new_mesh(name, V, F, T)); arc = np.r_[0, np.cumsum(np.hypot(*np.diff(np.r_[P, P[:1]], axis=0).T))]; cu = np.zeros(n + 1, bool) if cut is None else np.r_[cut, cut[0]]; rows, tr = [], []; PP = np.r_[P, P[:1]]
    for z, ins in ((z1 - .0010, .985), ((z0 + z1) / 2, 1.), (z0, .985)): rows.append(np.c_[ctr + (PP - ctr) * ins, np.full(n + 1, z)]); v = (z - z0) / (z1 - z0); tr.append(np.where(cu[:, None], side(arc / .12 % 1, .1 + .8 * v, True), side(arc / .12 % 1, .1 + .8 * v, False)))
    e = outward(grid(rows, tr, name), (*ctr, (z0 + z1) / 2)); return [o, e]
def tri(s, k, rc=.008):
    """half a square slice cut corner to corner; the cut side runs along x, the corner points to +y"""
    m = pk(k, 22, 9, 2); a, b, d = np.array([-s, 0]), np.array([s, 0]), np.array([0, s]); e1 = a + (b - a) * np.linspace(0, 1, m, endpoint=False)[:, None]; e2 = b + (d - b) * np.linspace(0, 1, m, endpoint=False)[:, None]; e3 = d + (a - d) * np.linspace(0, 1, m, endpoint=False)[:, None]; P = np.r_[e1, e2, e3]; cut = np.r_[np.ones(m, bool), np.zeros(2 * m, bool)]
    if k < 2: P[m:, 1] -= .0040 * np.exp(-(np.hypot(P[m:, 0], P[m:, 1] - s) / rc) ** 2); P[:, 0] *= 1 - .03 * np.exp(-(P[:, 1] / rc) ** 2); P[m:] *= (1 + .012 * np.sin(np.linspace(0, 19, 2 * m)))[:, None]
    return P, cut
def halfoval(rx, ry, k):
    m = pk(k, 24, 9, 4); a = np.linspace(0, math.pi, m, endpoint=False); arc = np.c_[rx * np.sign(np.cos(a)) * abs(np.cos(a)) ** .85, ry * np.sin(a) ** .9]; st = np.c_[np.linspace(-rx, rx, m, endpoint=False), np.zeros(m)]; return np.r_[st, arc], np.r_[np.ones(m, bool), np.zeros(m, bool)]
bread = lambda crumb, crust: (lambda u, v, cut: crumb(u, v) if cut else crust(u, v))
def leafy(P, z, k, uv, seed, over=.004, wave=.0022, th=.0016, wet=.6, sss=.4):
    """thin slices lying in a sandwich: their edges wave and hang out a little"""
    q = np.random.default_rng(seed); ph = q.uniform(0, 6.28, 3); n = len(P); ctr = P.mean(0); d = P - ctr; ln = np.hypot(*d.T)[:, None]; a = np.linspace(0, 2 * math.pi, n, endpoint=False); o = over * (.6 + .7 * np.sin(a * 3 + ph[0]) + .5 * np.sin(a * 7 + ph[1])); O = P + d / ln * o[:, None]; w = wave * (np.sin(a * 9 + ph[2]) + .5 * np.sin(a * 17 + ph[1])) * (k < 2); arc = np.linspace(0, 1, n + 1) * 2.6 % 1
    rows = [np.c_[P * .80 + ctr * .20, np.full(n, z + th * .5)], np.c_[O, z + th * .5 + w], np.c_[O, z - th * .5 + w - .0006], np.c_[P * .80 + ctr * .20, np.full(n, z - th * .5)]]; rows = [np.r_[x, x[:1]] for x in rows]
    return (outward(grid(rows, [uv(arc, np.full(n + 1, v)) for v in (.1, .45, .6, .95)], 'leaf'), (*ctr, z)), ALL, wet, sss)
PLs = [(r * .0790 / .1232, z * .72) for r, z in RESTAURANT]; PF = float(plate_z(.02, PLs)) - .0004
def small_plate(k, sc=1.): o = plate([PLs, [PLs[i] for i in (0, 3, 5, 7, 9, 12, 15)], [PLs[i] for i in (0, 3, 8, 14)]][k], pk(k, 44, 18, 10), .0790); set_co(o, co(o) * [sc, sc, 1]); l = uvs(o); o.data.uv_layers[0].data.foreach_set('uv', c['plate'](l[:, 0], l[:, 1]).ravel()); return (o, ALL, .95, 0)
move = lambda parts, at, rot=0, tilt=0: [(spun(o, at, rot, tilt), *x) for o, *x in parts]
def ringy(R, rad, k, uv, a, b, flat=1., name='ring'):
    """a ring whose thickness rad(way round, way about) may change; uv over the top"""
    t = np.linspace(0, 2 * math.pi, a + 1); s = np.linspace(0, 2 * math.pi, b + 1); P, T = [], []
    for q in t: r_ = rad(q, s); P.append(np.stack([(R + r_ * np.cos(s)) * math.cos(q), (R + r_ * np.cos(s)) * math.sin(q), r_ * np.sin(s) * flat], -1)); T.append(uv(.5 + .5 * P[-1][:, 0] / (R + .018), .5 + .5 * P[-1][:, 1] / (R + .018)))
    P = np.array(P); P[:, :, 2] -= P[:, :, 2].min(); o = grid(P, T, name); n = np.array([p.normal[2] for p in o.data.polygons]); z = np.array([p.center[2] for p in o.data.polygons]); o.data.flip_normals() if (n * (z - z.mean())).sum() < 0 else 0; weld(o, 1e-5); return o
def vessel(O, I, sg, uvo, uvi, wet, wi=None):
    an = np.linspace(0, 2 * math.pi, sg + 1); f = lambda pr, uv: grid([np.stack([r * np.cos(an), r * np.sin(an), np.full(sg + 1, z)], -1) for r, z in pr], [uv(np.linspace(0, 1, sg + 1), np.full(sg + 1, (i + .5) / len(pr))) for i in range(len(pr))], 'ware'); o = f(O, uvo); weld(o, 1e-5); outward(o, (0, 0, O[0][1] * .5 + O[-1][1] * .5)); i = f(I, uvi); weld(i, 1e-5); m = np.array([(p.center[0], p.center[1]) for p in i.data.polygons]); n = np.array([p.normal[:2] for p in i.data.polygons]); i.data.flip_normals() if (m * n).sum() > 0 else 0; return [(o, ALL, wet, 0), (i, ALL, wi if wi is not None else wet, 0)]
def pond(R, z, sg, uv, wet, sss=.1, name='water'):
    an = np.linspace(0, 2 * math.pi, sg + 1)[:-1]; V = [(0, 0, z)] + [(R * q * math.cos(a), R * q * math.sin(a), z) for q in (.55, 1.) for a in an]; F = [(0, 1 + j, 1 + (j + 1) % sg) for j in range(sg)] + [(1 + j, 1 + sg + j, 1 + sg + (j + 1) % sg, 1 + (j + 1) % sg) for j in range(sg)]; w = np.array(V); return (upward(new_mesh(name, V, F, uv(.5 + .5 * w[:, 0] / R, .5 + .5 * w[:, 1] / R))), ALL, wet, sss)
def tube(P, r, b, uv, name='tube'):
    P = np.asarray(P, float); d = np.gradient(P, axis=0); d /= np.linalg.norm(d, axis=1)[:, None] + 1e-9; R, T = [], []; s = np.linspace(0, 2 * math.pi, b + 1)
    for i, p in enumerate(P): sd = np.cross([0, 0, 1], d[i]); sd /= np.linalg.norm(sd) + 1e-9; up = np.cross(d[i], sd); rr = r * (.3 if i in (0, len(P) - 1) else 1); R.append(p + rr * (np.cos(s)[:, None] * sd + np.sin(s)[:, None] * up)); T.append(uv(np.full(b + 1, i / (len(P) - 1)), s / 6.2832))
    o = grid(R, T, name); f = np.array([q.center[:] for q in o.data.polygons]); n = np.array([q.normal[:] for q in o.data.polygons]); j = ((f[:, None] - P[None]) ** 2).sum(2).argmin(1); o.data.flip_normals() if (n * (f - P[j])).sum() < 0 else 0; return o
def egg_half(k):
    """half an egg, cut side up: white, and the yolk a little proud of it"""
    a, b = pk(k, 8, 4, 2), pk(k, 22, 10, 6); an = np.linspace(0, 2 * math.pi, b + 1); ry = lambda t: 1 + .10 * np.cos(an); P = [np.stack([.027 * math.sin(t) * np.cos(an) * ry(0), .0205 * math.sin(t) * np.sin(an), np.full(b + 1, .0190 - .0190 * math.cos(t))], -1) for t in np.linspace(math.pi / 2, .15, a + 1)]; o = outward(grid(P, [EGG(an / 6.2832, np.full(b + 1, i / a)) for i in range(a + 1)], 'egg'), (0, 0, .0185)); r = [(o, ALL, .72, .5)]
    face = [np.stack([.027 * f * np.cos(an) * ry(0), .0205 * f * np.sin(an), np.full(b + 1, .0190 + .0004 * (f < 1))], -1) for f in (1., .60, .20)]; r.append((upward(grid(face, [EGG(.5 + .4 * np.cos(an) * f, .5 + .4 * np.sin(an) * f) for f in (1., .6, .2)], 'white')), ALL, .72, .5)); y = pond(.0122, .0201, b, YOLK, .35, .3, 'yolk'); return r + move([y], (.0012, 0, 0))
# ---- dishes
def grilled_cheese(k):
    r = [small_plate(k)]; s = .066
    for m, (at, rot) in enumerate((((-.004, -.030, PF), .10), ((.006, .010, PF + .0005), .32))):
        P, cut = tri(s, k); h = []; bs = bread(CRUMB, c['toast']); h += [(o, ALL, .30, .15) for o in slab(P, 0, .0105, k, c['toast'], bs, 0, 40 + m, cut)]; h.append(leafy(P, .0130, k, CHEESE, 50 + m, .0035, .0010, .0042, .80, .5)); h += [(o, ALL, .32, .15) for o in slab(P * [1, .99], .0150, .0262, k, c['toast'], bs, .0012, 44 + m, cut)]
        if k < 2:          # it ran out at the cut, and stopped
            for x, l in ((-.030, .010), (-.004, .0125), (.021, .008)): h.append((tube([(x, -.0008, .0140), (x + .001, -.0036, .0118), (x + .0012, -.0040, .0118 - l * .45), (x + .001, -.0034, .0118 - l * .8)], .0030, pk(k, 8, 5), CHEESE, 'drip'), ALL, .82, .5))
        r += move(h, at, rot)
    for x, y in ((.050, -.022), (.057, -.002)): r.append((spun(outward(dome(.0125, .0120, pk(k, 4, 2, 1), pk(k, 20, 10, 6), lambda q, a: .0032 - .0006 * q ** 6 + 0 * a, PICK, 'chip', .03, int(x * 1e4))), (x, y, PF + .0004), x * 30, .10), ALL, .88, .5))
    return r, None
def ham_rye(k):
    r = [small_plate(k)]
    for m, (at, rot) in enumerate((((-.002, .004, PF), .10), ((.002, -.006, PF), math.pi + .16))):
        P, cut = halfoval(.056, .046, k); h = []; bs = bread(c['rye'], CRST); h += [(o, ALL, .10, .2) for o in slab(P, 0, .0110, k, c['rye'], bs, 0, 60 + m, cut)]; z = .0122
        for j in range(pk(k, 6, 3, 1)): st = pk(k, .0026, .0052, .0140); h.append(leafy(P, z + st * .5, k, c['ham'], 62 + 9 * m + j, .0034, .0011, st * .9, .70, .45)); z += st
        h.append(leafy(P * .97, z + .0004, k, MUST, 90 + m, .0012, .0006, .0014, .80, .3)) if k < 2 else 0; h += [(o, ALL, .10, .2) for o in slab(P * [1, .99], z + .0010, z + .0122, k, c['rye'], bs, .0018, 66 + m, cut)]; r += move(h, at, rot)
    return r, None
def ham_roll(k):
    r = [(paper(.215, .200, k, 733, WAX, .010), ALL, .60, .4)]; b = pk(k, 44, 18, 8); a = np.linspace(0, 2 * math.pi, b, endpoint=False); P = np.c_[.053 * np.cos(a), .051 * np.sin(a)]; lo = dome(.053, .051, pk(k, 4, 2, 1), b, lambda q, an: .0160 * np.clip(1 - .12 * q ** 6, 0, 1) + 0 * an, CRUMB, 'low', .012, 731); r.append((spun(lo, (0, 0, .0030)), ALL, .10, .2)); z = .0190
    for j in range(pk(k, 6, 3, 1)): st = pk(k, .0024, .0048, .0140); r.append(leafy(P * (1 + .02 * (j % 2)), z + st * .5, k, c['ham'], 71 + j, .0070, .0018, st * .9, .70, .45)); z += st
    r.append(leafy(P, z + .0006, k, LEAF, 79, .0080, .0030, .0010, .45, .6)) if k < 2 else 0; swirl = lambda q, an: .0060 + .0330 * np.clip(1 - q ** 2.6, 0, 1) ** .62 + .0016 * np.cos(an * 5 + q * 7.2) * q * (1 - q) * 4; r.append((spun(dome(.055, .053, pk(k, 12, 5, 3), b, swirl, c['roll'], 'top', .012, 732), (0, 0, z + .0006)), ALL, .42, .15)); return r, 'paper'
def cruller(k):
    a, b = pk(k, 150, 44, 16), pk(k, 26, 10, 5); f = lambda q, s: .0165 * (1 + (.17 * np.sign(np.cos(6 * s + 9 * q)) * abs(np.cos(6 * s + 9 * q)) ** .7 if k < 2 else 0) + .03 * math.sin(q * 3 + 1)); return [(paper(.150, .145, k, 741, WAX, .006), ALL, .60, .4), (spun(ringy(.0300, f, k, c['dough'], a, b, .86), (.002, 0, .0030), .3), ALL, .78, .25)], 'paper'
def doughnut(k):
    a, b = pk(k, 64, 24, 10), pk(k, 24, 10, 5); f = lambda q, s: .0178 * (1 + .025 * np.sin(q * 5 + 1) + .02 * np.sin(q * 11) + .05 * np.sin(s) ** 2); r = [(paper(.150, .145, k, 742, WAX, .006), ALL, .60, .4), (spun(ringy(.0265, f, k, c['dough'], a, b, .80), (0, 0, .0030), .9), ALL, .30, .2)]
    if k < 2:
        q = np.random.default_rng(745); V, F, T = [], [], []
        for _ in range(pk(k, 420, 60)): t, s = q.uniform(0, 6.283), q.uniform(.25, 2.9); d = .0178 * 1.03; x, y, z = (.0265 + d * math.cos(s)) * math.cos(t), (.0265 + d * math.cos(s)) * math.sin(t), .0030 + (.0178 * .80 * 1.03) + d * math.sin(s) * .80; e = q.uniform(.0005, .0009) * (1 if k == 0 else 1.8); n0 = len(V); V += [(x + e * math.cos(w), y + e * math.sin(w), z - e * .3) for w in (0, 2.1, 4.2)] + [(x, y, z + e * .8)]; T += np.tile(WHITE(.5, .5), (4, 1)).tolist(); F += [(n0, n0 + 1, n0 + 3), (n0 + 1, n0 + 2, n0 + 3), (n0 + 2, n0, n0 + 3)]
        r.append((upward(new_mesh('salt', V, F, T)), ALL, .5, .4))
    return r, 'paper'
def potato_salad(k):
    a = np.linspace(0, 2 * math.pi, pk(k, 40, 16, 8), endpoint=False); P = np.c_[.050 * np.cos(a), .047 * np.sin(a)]; hz = lambda q, an: .003 + .033 * np.clip(1 - q ** 2.4, 0, 1) ** .7 + (.0042 * np.sin(q * np.cos(an) * 13 + 1) * np.sin(q * np.sin(an) * 12 + 2) + .0020 * np.sin(q * np.cos(an) * 29 + 3) * np.sin(q * np.sin(an) * 27)) * (1 - q ** 4) * (k < 2)
    return [small_plate(k), leafy(P, PF + .0050, k, LEAF, 95, .012, .0050, .0010, .45, .6), (spun(dome(.043, .040, pk(k, 26, 9, 3), pk(k, 52, 20, 8), hz, c['potato'], 'heap', .05, 96), (0, 0, PF + .0020)), ALL, .72, .45)], None
def pickled_egg(k):
    e = ball(.0215, pk(k, 16, 7, 4), pk(k, 26, 12, 7), EGG, 97, (1.28, 1, .98), .004, 'whole'); r = [small_plate(k), (spun(e, (-.026, .014, PF + .0205), .5), ALL, .84, .55)]; r += move(egg_half(k), (.022, .012, PF), .4) + move(egg_half(k), (.004, -.030, PF), -.5); return r, None
def noodles(k):
    """cold buckwheat noodles in a steel bowl, thin icy broth, cucumber, pear, a slice of beef and half an egg on top"""
    sg = pk(k, 56, 24, 12); O = [(.0480, .0), (.0500, .002), (.0740, .020), (.0900, .046), (.0960, .072), (.0985, .0735)]; I = [(.0985, .0735), (.0945, .071), (.0880, .046), (.0700, .022)]; r = vessel(O if k < 2 else [O[i] for i in (0, 3, 5)], I if k < 2 else [I[0], I[3]], sg, STEEL, STEEL, 1.); r.append(pond(.0905, .0540, pk(k, 40, 20, 10), RED, .965)); q = np.random.default_rng(980)
    r.append((spun(dome(.066, .063, pk(k, 14, 6, 2), pk(k, 40, 18, 8), lambda s, an: .004 + .030 * np.clip(1 - s ** 2.2, 0, 1) ** .75, c['noodle'], 'nest', .03, 981), (0, 0, .0480)), ALL, .82, .35)); hz = lambda x, y: .052 + .030 * max(0, 1 - (math.hypot(x, y) / .0645) ** 2.2) ** .75
    if k < 2:
        for m in range(pk(k, 74, 10)):
            R, ph, ln, ec = q.uniform(.008, .060), q.uniform(0, 6.28), q.uniform(1.2, 3.6), q.uniform(.75, 1.); pts = []
            for t in np.linspace(0, 1, pk(k, 13, 7)): an = ph + ln * t; rr = R + .004 * math.sin(t * 5 + ph); x, y = rr * math.cos(an), rr * ec * math.sin(an); pts.append((x, y, hz(x, y) + .0010 + .0010 * math.sin(t * 9 + ph)))
            r.append((tube(pts, .00125 * pk(k, 1, 1.7), pk(k, 5, 4), c['noodle'], 'noodle'), ALL, .86, .4))
        for m in range(pk(k, 9, 5)): t = -.9 + m * .13; x0, y0 = -.030 + .003 * m, -.012 + .0042 * m; pts = [(x0 + .036 * (u - .5) * math.cos(t), y0 + .036 * (u - .5) * math.sin(t), .0835 + .0006 * m - .010 * (2 * u - 1) ** 2) for u in np.linspace(0, 1, 5)]; r.append((tube(pts, .0019, pk(k, 6, 4), PICK, 'cucumber'), ALL, .80, .6))
        for m in range(3): r.append((spun(dome(.017, .010, pk(k, 3, 1), pk(k, 16, 8), lambda s, an: .0022 + 0 * an, PEAR, 'pear', .02, 985 + m), (.034 - m * .006, -.022 + m * .008, .0720 + .003 * m), .6, .35), ALL, .80, .7))
        for m in range(5): a = q.uniform(0, 6.28); r.append((spun(outward(ball(.0085, 3, 6, ICE, 990 + m, (1.1, .9, .7), .10, 'ice')), (.078 * math.cos(a), .078 * math.sin(a), .0545), a), ALL, .95, .8))
    r.append((spun(dome(.026, .016, pk(k, 4, 2, 1), pk(k, 22, 10, 6), lambda s, an: .0034 + .001 * np.sin(an * 3) * s, BEEF, 'beef', .05, 995), (.014, .024, .0750), -.3, .12), ALL, .60, .3)); return r + move(egg_half(k), (.002, -.004, .0790), .8, .10), None
def boiled(k, rx, ry, seed, sink):
    """a thin slice of boiled brisket, wavy from the pot, one end under the broth"""
    a, b = pk(k, 6, 2, 1), pk(k, 26, 12, 8); q = np.random.default_rng(seed); ph = q.uniform(0, 6.28, 3); an = np.linspace(0, 2 * math.pi, b + 1); P, T = [], []
    for f in np.linspace(0, 1, a + 1):
        ex, ey = np.sign(np.cos(an)) * abs(np.cos(an)) ** .72 * f, np.sign(np.sin(an)) * abs(np.sin(an)) ** .72 * f; e = 1 + .05 * np.sin(an * 3 + ph[0]) + .03 * np.sin(an * 7 + ph[1]); x, y = rx * ex * e, ry * ey * e
        P.append(np.stack([x, y, .0016 * np.sin(x * 130 + ph[2]) + .0011 * np.sin(y * 210 + x * 60 + ph[0]) - sink * np.clip(ex + .25, 0, 2) ** 1.4], -1)); T.append(BRISKET(.5 + .5 * ex, .5 + .5 * ey))
    o = grid(P, T, 'beef'); weld(o, 1e-5); upward(o); return thick(o, .0017) if k == 0 else o
def beef_soup(k):
    """seolleongtang: ox-bone broth boiled white, thin slices of brisket half under it, thin wheat noodles, scallion in a loose heap; rice in a steel bowl, its lid beside it"""
    sg = pk(k, 52, 22, 10); O = [(.0420, 0), (.0440, .003), (.0660, .022), (.0740, .048), (.0760, .066), (.0750, .0700), (.0715, .0705)]; I = [(.0715, .0705), (.0690, .066), (.0670, .046)]; r = vessel(O if k < 2 else [O[i] for i in (0, 3, 5)], I if k < 2 else [I[0], I[2]], sg, DARK, DARK, .56); Z = .0590; r.append(pond(.0690, Z, pk(k, 40, 20, 10), MILK, .955, .5)); q = np.random.default_rng(1000)
    for m, (x, y, t) in enumerate(((-.030, .016, 2.9), (-.018, .026, 2.45), (-.004, .031, 2.0), (.012, .029, 1.55), (.027, .020, 1.1))[:pk(k, 5, 5, 3)]): r.append((spun(boiled(k, .0255, .0150, 1001 + m, .0030), (x, y, Z + .0028 + .0009 * m), t + math.pi, .02, q.uniform(-.10, .10)), ALL, .58, .3))
    if k < 2:
        for m in range(pk(k, 30, 6)):          # the noodles: a tangle to one side, most of it under
            cx, cy, R, ph, ln = .010 + q.normal(0, .007), -.030 + q.normal(0, .005), q.uniform(.008, .024), q.uniform(0, 6.28), q.uniform(1.4, 3.4); pts = []
            for t in np.linspace(0, 1, pk(k, 11, 7)): an = ph + ln * t; pts.append((cx + R * 1.25 * math.cos(an), cy + R * .62 * math.sin(an), Z - .0011 + .0032 * math.sin(math.pi * t) * (.4 + .6 * math.sin(m * 1.7) ** 2)))
            pts = [(x, y, z) for x, y, z in pts if math.hypot(x, y) < .0665]
            if len(pts) > 3: r.append((tube(pts, .00085 * pk(k, 1, 1.9), pk(k, 4, 3), SOMYEON, 'noodle'), ALL, .86, .5))
        for m in range(pk(k, 58, 11)):          # scallion: dropped in one pinch, a few drifted off
            far = m % 6 == 0; a = q.uniform(0, 6.28); x, y = (.060 * math.sqrt(q.uniform(.1, 1)) * np.array([math.cos(a), math.sin(a)])) if far else q.normal(0, .0088, 2) + [-.012, -.010]; d = math.hypot(x + .012, y + .010); rr = q.uniform(.0017, .0032)
            o = ringy(rr, lambda t, s, rr=rr: np.full(len(s), rr * .32), k, PEAR if m % 5 in (1, 3) else LEAF, pk(k, 9, 5), pk(k, 4, 3), 1.5, 'scallion'); r.append((spun(o, (x, y, Z - .0005 + (0 if far else .0052 * max(0, 1 - d / .017) * q.uniform(.2, 1))), a, q.uniform(-.1, .1) if far else q.uniform(-.7, .7)), ALL, .70, .6))
        for m in range(pk(k, 46, 8)):          # eyes of fat
            a, d, e = q.uniform(0, 6.28), .066 * math.sqrt(q.uniform(.15, 1)), q.uniform(.0006, .0024); b = pk(k, 10, 6); an = np.linspace(0, 6.2832, b, endpoint=False); x, y = d * math.cos(a), d * math.sin(a); r.append((upward(new_mesh('shine', [(x, y, Z + .00045)] + [(x + e * math.cos(t), y + e * math.sin(t), Z + .00012) for t in an], [(0, 1 + j, 1 + (j + 1) % b) for j in range(b)], np.r_[FAT(.5, .5)[None], FAT(.5 + .45 * np.cos(an), .5 + .45 * np.sin(an))])), ALL, .97, .5))
    R2 = [(.0300, 0), (.0310, .002), (.0440, .014), (.0480, .036), (.0495, .0395)]; I2 = [(.0495, .0395), (.0465, .036), (.0440, .026)]; s2 = vessel(R2 if k < 2 else [R2[i] for i in (0, 2, 4)], I2 if k < 2 else [I2[0], I2[2]], pk(k, 40, 18, 9), STEEL, STEEL, 1.); s2.append((spun(dome(.0462, .0462, pk(k, 14, 5, 2), pk(k, 36, 16, 8), lambda s, an: .002 + .013 * np.clip(1 - s ** 3, 0, 1) + (.0009 * np.sin(s * 40 + an * 4) * np.sin(an * 17) if k == 0 else 0), c['rice'], 'rice', .01, 1020), (0, 0, .0325)), ALL, .50, .6))
    lp = [(.0508, 0), (.0512, .0050), (.0490, .0072), (.0330, .0100), (.0318, .0112), (.0004, .0122)]; lp = lp if k < 2 else [lp[i] for i in (0, 1, 5)]; sl = pk(k, 44, 20, 10); an = np.linspace(0, 2 * math.pi, sl + 1); o = grid([np.stack([rr * np.cos(an), rr * np.sin(an), np.full(sl + 1, z)], -1) for rr, z in lp], [STEEL(an / 6.2832, np.full(sl + 1, i / len(lp))) for i in range(len(lp))], 'lid'); weld(o, 1e-5); lid = [(upward(o), ALL, 1., 0)]
    off = lambda ps, x, y: [(spun(o, (x, y, 0)), *z) for o, *z in ps]; return off(r, .048, .006) + off(s2, -.080, -.004) + off(lid, -.072, .104), None
def mung_pancake(k):
    r = [small_plate(k, 1.28)]; b = pk(k, 26, 10, 4)
    for m in range(4):
        a = np.linspace(m * math.pi / 2 + .02, (m + 1) * math.pi / 2 - .02, b); R = .068 * (1 + .03 * np.sin(a * 7 + 1) + .02 * np.sin(a * 17)); arc = np.c_[R * np.cos(a), R * np.sin(a)]; s = np.linspace(0, 1, pk(k, 12, 5, 2), endpoint=False)[:, None]; P = np.r_[arc, arc[-1] * (1 - s), arc[0] * s]; cut = np.r_[np.zeros(b, bool), np.ones(2 * len(s), bool)]; d = np.array([math.cos(m * math.pi / 2 + .785), math.sin(m * math.pi / 2 + .785)]) * .0022
        whole = lambda u, v, P=P: 0; ct = P.mean(0); ex = abs(P - ct).max(); top = lambda u, v, ct=ct, ex=ex: c['pancake'](.5 + .5 * ((np.asarray(u) * 2 - 1) * ex + ct[0]) / .072, .5 + .5 * ((np.asarray(v) * 2 - 1) * ex + ct[1]) / .072); r += [(spun(o, (d[0], d[1], PF + .0008 * (m % 2)), 0), ALL, .62, .25) for o in slab(P, 0, .0125, k, top, lambda u, v, cut_: CRUMB(u, v) if cut_ else c['pancake'](u, .05 + .1 * v), 0, 1030 + m, cut)]
    O = [(.018, 0), (.026, .006), (.031, .016), (.0305, .0170)]; I = [(.0305, .0170), (.028, .0125)]; dip = vessel(O if k < 2 else [O[0], O[3]], I, pk(k, 28, 12, 7), WHITE, WHITE, .93) + [pond(.0285, .0130, pk(k, 24, 12, 7), DARK, .965)]; return [(spun(o, (-.020, .006, 0)), *z) for o, *z in r] + [(spun(o, (.108, -.030, 0)), *z) for o, *z in dip], None
def barley_tea(k):
    O = [(.0220, 0), (.0230, .003), (.0290, .020), (.0335, .048), (.0350, .064), (.0342, .0652)]; I = [(.0342, .0652), (.0330, .062), (.0318, .050)]; return vessel(O if k < 2 else [O[i] for i in (0, 3, 5)], I if k < 2 else [I[0], I[2]], pk(k, 44, 18, 9), WHITE, WHITE, .93) + [pond(.0326, .0545, pk(k, 36, 18, 9), TEA, .965, .3)], None
def glass(k, r0, r1, h, fill, drink, foam=0, ice=0):
    """a clear glass, without see-through: only what the eye catches of it. The drink, the thick foot, the rim, and a few upright lights on the wall above the drink"""
    sg = pk(k, 44, 18, 8); rr = lambda z: r0 + (r1 - r0) * z / h; an = np.linspace(0, 2 * math.pi, sg + 1); W = lambda zs, uv, n, m=.0012: outward(grid([np.stack([(rr(z) - m) * np.cos(an), (rr(z) - m) * np.sin(an), np.full(sg + 1, z)], -1) for z in zs], [uv(an / 6.2832, np.full(sg + 1, (z - zs[0]) / (zs[-1] - zs[0] + 1e-9))) for z in zs], n), (0, 0, (zs[0] + zs[-1]) / 2)); top = fill + foam
    r = [(W([0, .0015, .0100], ICE, 'foot', 0), ALL, .97, .5), (W([.0100, fill], drink, 'drink'), ALL, .96, .75)]; r += [(W([fill, top], FOAM, 'foam'), ALL, .45, .8)] if foam else []; r.append(pond(rr(top) - .0014, top, sg, FOAM if foam else drink, .45 if foam else .962, .8, 'water'))
    rim = lambda z, t: ringy(rr(z) - .0006, lambda q, s: np.full(len(s), t), k, ICE, sg, pk(k, 6, 4, 3), 1., 'rim'); o = rim(h, .0010); r.append((spun(o, (0, 0, h - .0010)), ALL, .97, .5))
    qn = np.random.default_rng(int(h * 1e4)); r += [(spun(outward(ball(.0125, pk(k, 4, 3, 2), pk(k, 8, 6, 4), ICE, 1100 + m, (1, .95, .85), .06, 'ice')), (.010 * math.cos(m * 2.2), .010 * math.sin(m * 2.2), top - .003 + .002 * m), m), ALL, .95, .8) for m in range(pk(k, ice, ice, 1 if ice else 0))]; return r
highball = lambda k: (glass(k, .0275, .0315, .138, .066, RYEW, 0, 3), None); beer_short = lambda k: (glass(k, .0265, .0335, .098, .046, BEER, .0060), None)
D_ = dict(grilled_cheese=grilled_cheese, ham_rye=ham_rye, ham_roll=ham_roll, cruller=cruller, doughnut=doughnut, potato_salad=potato_salad, pickled_egg=pickled_egg, cold_noodles=noodles, beef_soup=beef_soup, mung_pancake=mung_pancake, barley_tea=barley_tea, highball=highball, beer_short=beer_short)
for name in sys.argv[3:] or D_:
    res = []; skip = ('salt', 'scallion', 'noodle', 'shine', 'plate')
    for k in range(3): it, on = D_[name](k); own = [q[0] for q in it if not q[0].name.startswith(skip)]; t = bvh(own); res.append(join([arrays(o, tl, t, w, s, (lambda P, N_, q=o.name.split('.')[0]: np.maximum(openness(t, P, N_), .45 if q in ('water', 'yolk') else .06))) for o, tl, w, s in it]))
    ft = None
    if on == 'paper': pv = co(D_[name](2)[0][0][0]); hx, hz = abs(pv[:, 0]).max(), abs(pv[:, 1]).max(); e_ = .27 * (min(hx, hz) + .003) / 1.27; ft = [[0, 0, hx + .003 - e_, hz + .003 - e_]]
    if name == 'beef_soup': ft = [[.048, -.006, .0600, .0600], [-.080, .004, .0400, .0400, .045], [-.072, -.104, .0480, .0480, .012]]          # two bowls and a lid, a shade each, each as wide as it looks from a chair
    write_dish(f'{out}/{name}.bin', name, res, 'more', dict(feet=ft) if ft else {})
