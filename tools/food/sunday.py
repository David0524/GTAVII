"""Dinner at Ma's (M7): the pernil she forgot in the oven, burnt black and carved all the same; a served plate with rice and pigeon peas and tostones, what is left of it, and a dish of tostones.
One picture sheet. All our own.   sunday.py - out"""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
_a = sys.argv; sys.argv = [_a[0], '-', _a[2], 'barley_tea']; import more as M; sys.argv = _a          # its tools; it bakes one cup on the way
from foodlib import *
from shapes import *
out = sys.argv[2]; reset(); cell, pics = {}, {}; ALL = (0, 0, 1)
def put(name, i, j, pic): pics[(i, j)] = pic; cell[name] = box(i / 4, j / 4, .25, .25)
# ---- pictures
n1, n2, n3 = ns(5, 1200), ns(17, 1201), ns(60, 1202, 2); sk = L(flat_(92, 40, 18), C(34, 18, 11), smooth(.30, .62, n1 * .65 + .35 * n2)); sk = L(sk, C(150, 76, 30), smooth(.66, .80, n2) * .65); sk = L(sk, C(13, 9, 8), smooth(.56, .74, n1) * .85); sk = dots(sk, 240, C(176, 104, 48), 1, 4, 1203, a=.55); sk = dots(sk, 260, C(10, 8, 7), 2, 7, 1204, a=.8)
def scored(u, v):
    """how far from the nearest knife cut: two sets of cuts by hand, no two gaps alike, two of them crooked"""
    u, v = np.asarray(u, float), np.asarray(v, float); d = 1.
    for sg, ph in ((1, .3), (-1, 1.9)): t = u * 6.4 + sg * v * 6.0 + .30 * np.sin(u * 5.1 + ph) + .22 * np.sin(v * 7.3 + ph * 2); t = t + .26 * np.sin(t * 2.4 + ph); k_ = np.floor(t); t = t + np.where(k_ % 5 == 2, .30 * np.sin(v * 5 + u * 3), 0); d = np.minimum(d, abs(t % 1 - .5))
    return d
cut_ = scored(U, V_); sk = L(sk, C(184, 122, 66), smooth(.055, .015, cut_ + .03 * (n2 - .5)) * smooth(.62, .35, n1) * .75); put('skin', 0, 0, sk * (.92 + .16 * n3)[..., None])
me_ = L(flat_(196, 148, 112), C(158, 106, 74), smooth(.3, .7, ns(6, 1210))); me_ = lines(me_, 420, C(222, 184, 150), 40, 160, 3, 1211, ang=(-.22, .22), a=.6); me_ = lines(me_, 240, C(120, 74, 48), 40, 150, 2, 1212, ang=(-.22, .22), a=.7); me_ = L(me_, C(236, 214, 188), smooth(.70, .80, ns(8, 1213)) * .7); me_ = L(me_, C(96, 48, 26), smooth(.80, .97, RR) * .8); put('meat', 1, 0, me_)
ar = dots(flat_(196, 132, 54), 2300, C(232, 176, 84), 4, 7, 1220, a=.9); ar = dots(ar, 700, C(244, 200, 116), 3, 5, 1221); ar = dots(ar, 40, C(126, 104, 62), 8, 11, 1222); ar = dots(ar, 34, C(178, 44, 28), 4, 9, 1223); ar = dots(ar, 46, C(74, 110, 44), 2, 5, 1224); put('rice', 2, 0, ar)
to = L(flat_(232, 176, 72), C(200, 128, 42), smooth(.32, .66, ns(8, 1230))); rg_ = np.sin((Y + .09 * np.sin(X * 3) + .05 * ns(5, 1234)) * 19) * smooth(.80, .55, RR) * smooth(.48, .62, ns(3, 1235)); to = L(to, C(142, 80, 28), smooth(.35, .95, rg_) * .32); to = L(to, C(248, 208, 120), smooth(.4, 1., -rg_) * .18)          # a fork pressed it flat between the two fryings
to = L(to, C(132, 70, 24), smooth(.58, .78, ns(14, 1231) * .55 + .45 * RR) * .8); to = L(to, C(84, 42, 16), smooth(.80, .95, RR + .10 * (ns(12, 1232) - .5)) * .9); st_ = np.exp(-(np.sin(np.arctan2(Y, X) * 3) / .30) ** 2) * smooth(.42, .10, RR); to = L(to, C(150, 98, 46), st_ * .55); put('tost', 3, 0, to)
bl_ = [(.0905, .0935, (.18, .30, .52)), (.1130, .1142, (.18, .30, .52))]; put('plate', 0, 1, plate_picture(512, None, bl_, 1240, None)[::-1]); dr = plate_picture(512, None, bl_, 1241, None)[::-1]; q_ = smooth(.50, .66, ns(6, 1242) + .22 * (1 - RR * 1.5)) * smooth(.74, .55, RR); dr = L(dr, C(112, 58, 24), q_ * .75); sh_ = smooth(1.35, .55, np.hypot((X + .15) / .52, (Y - .02) / .50)); put('drip', 1, 1, L(dr, C(58, 28, 14), sh_ * .80)); q_ = smooth(.62, .72, ns(9, 1243) + .10 * (1 - RR * 1.5)) * smooth(.72, .5, RR); put('smear', 2, 2, L(dr, C(128, 72, 32), q_ * .42))
bo = L(flat_(222, 206, 176), C(176, 144, 104), smooth(.3, .7, ns(9, 1250))); put('bone', 2, 1, bo); put('fat', 3, 1, L(flat_(238, 220, 190), C(206, 160, 110), smooth(.35, .7, ns(7, 1255))))
sheet = np.ones((2048, 2048, 3)) * [.45, .3, .2]
for (i, j), p in pics.items(): sheet[j * 512:j * 512 + 512, i * 512:i * 512 + 512] = p
cell['ware'], cell['foil'] = box(.75, .75, .125, .25), box(.875, .75, .125, .25); sheet[1536:2048, 1792:2048] = (flat_(206, 207, 210) * (.90 + .16 * ns(40, 1406))[..., None])[:, :256]
save_png(f'{out}/sunday.png', sheet); c = cell
# ---- the shoulder: long side in x, carved from its +x end; the shank bone sticks out at -x
f_ = np.random.default_rng(1260).uniform(0, 6.28, 9); CUT = .062
def lump(x, a, burnt=1.):
    """outline at x: half width, half height, with its own dents"""
    t = np.clip((x + .125) / .235, 0, 1); body = np.sin(np.clip(t * 1.02 + .02, 0, 1) * math.pi) ** .42 * (.62 + .46 * t); w = 1 + .07 * np.sin(a * 2 + f_[0] + x * 14) + .05 * np.sin(a * 3 + f_[1] - x * 25) + .03 * np.sin(a * 5 + f_[2] + x * 44); return .080 * body * w * np.cos(a), .064 * body * w * np.sin(a)
def shoulder(k):
    m, n = pk(k, 54, 16, 6), pk(k, 64, 22, 9); xs = -.125 + (CUT + .125) * np.sin(np.linspace(0, 1, m + 1) * math.pi / 2) ** 1.25; an = np.linspace(0, 2 * math.pi, n + 1) - math.pi / 2; P, T = [], []
    for x in xs:
        y, z = lump(np.full(n + 1, x), an); u, v = (x + .125) / .19, (an + math.pi / 2) / 6.2832; top_ = np.clip(np.sin(an) + .35, 0, 1)
        g_ = scored(np.full(n + 1, .04 + .92 * u), abs(v * 2 - 1)); sc = 1 + (.050 * smooth(.02, .16, g_) - .035 + .020 * np.sin(u * 60 + v * 40) * np.sin(v * 90 - u * 31)) * top_ * (k == 0); P.append(np.c_[np.full(n + 1, x), y * sc, np.maximum(z * sc + .058, .0008)]); T.append(c['skin'](np.full(n + 1, .04 + .92 * u), (v * 2) % 1.0 if False else abs(v * 2 - 1)))
    o = outward(grid(P, T, 'skin'), (-.02, 0, .055)); r = P[-1][:-1]; ctr = r.mean(0); V, F, U_ = [tuple(ctr + [.004, 0, 0])], [], [c['meat'](.5, .5)]; rg = pk(k, 7, 3, 1); q = np.random.default_rng(1262); ph = q.uniform(0, 6.28, 3)
    for i in range(1, rg + 1): f = i / rg; s = ctr + (r - ctr) * f; s[:, 0] += (1 - f ** 4) * (.0040 + .0030 * np.sin(s[:, 1] * 160 + ph[0]) * np.sin(s[:, 2] * 210 + ph[1])); V += s.tolist(); U_ += c['meat'](.5 + (s[:, 1] - ctr[1]) / .175, .5 + (s[:, 2] - ctr[2]) / .150).tolist()
    n_ = len(r); F = [(0, 1 + j, 1 + (j + 1) % n_) for j in range(n_)] + [(1 + (i - 1) * n_ + j, 1 + i * n_ + j, 1 + i * n_ + (j + 1) % n_, 1 + (i - 1) * n_ + (j + 1) % n_) for i in range(1, rg) for j in range(n_)]; face = outward(new_mesh('face', V, F, U_), (-.05, 0, .055))
    w = np.zeros(len(co(o))); vv = co(o); w[:] = .42 + .50 * smooth(.30, .7, np.sin(vv[:, 0] * 120 + 2 * np.sin(vv[:, 1] * 90)) * np.sin(vv[:, 1] * 130 + vv[:, 2] * 80)); b = pk(k, 14, 8, 5); a_ = np.linspace(0, 2 * math.pi, b + 1); bn = [(-.100, .0105), (-.140, .0100), (-.152, .0125), (-.160, .0135), (-.166, .0095), (-.167, .0010)]; bone = outward(grid([np.stack([np.full(b + 1, x), rr * np.cos(a_) * (1 + .10 * np.cos(2 * a_)), .050 + rr * np.sin(a_)], -1) for x, rr in bn], [c['bone'](a_ / 6.2832, np.full(b + 1, i / 5)) for i in range(6)], 'bone'), (-.13, 0, .050))
    return [(o, ALL, w, .06), (face, ALL, .62, .35), (bone, ALL, .35, .15)]
def slice_(k, rx, ry, seed, th=.0075):
    """one slice off it, a rim of black skin round part of its edge"""
    n = pk(k, 34, 14, 7); a = np.linspace(0, 2 * math.pi, n, endpoint=False); q = np.random.default_rng(seed); p = q.uniform(0, 6.28, 3); R = 1 + .08 * np.sin(a * 2 + p[0]) + .05 * np.sin(a * 5 + p[1]); P = np.c_[rx * R * np.cos(a), ry * R * np.sin(a)]; burnt = np.sin(a) > -.1
    return [(o, ALL, .58, .35) for o in M.slab(P, 0, th, k, c['meat'], lambda u, v, cut: c['skin'](u, v) if cut else c['meat'](u, .1 + .1 * v), .0006, seed, burnt, None, 'slice')]
def shard(k, seed, s=1.):
    """a piece of crackling, curled, as it broke off"""
    q = np.random.default_rng(seed); a, b = pk(k, 9, 4, 1), pk(k, 7, 3, 1); w, l, cu, p = q.uniform(.012, .018) * s, q.uniform(.020, .032) * s, q.uniform(.006, .012), q.uniform(0, 6.28); xs, ys = np.meshgrid(np.linspace(-1, 1, a + 1), np.linspace(-1, 1, b + 1), indexing='ij'); e = 1 - .22 * abs(ys) ** 3 + .12 * np.sin(ys * 5 + p); P = np.stack([xs * l * e, ys * w * (1 - .25 * abs(xs) ** 3 + .1 * np.sin(xs * 6 + p)), .002 + cu * xs ** 2 + .003 * ys ** 2 + .0012 * np.sin(xs * 9 + p) * np.sin(ys * 7)], -1); u0, v0 = q.uniform(0, .6, 2); o = upward(grid(P, c['skin'](u0 + .2 * (xs + 1), v0 + .15 * (ys + 1)), 'shard')); return (thick(o, .0022) if k < 2 else o, ALL, .60, .08)
def toston(k, seed, r=.0235):
    """a smashed plantain round: its rim split where it was pressed, coarse salt on it"""
    n = pk(k, 32, 12, 6); q = np.random.default_rng(seed); p = q.uniform(0, 6.28, 3); a = np.linspace(0, 2 * math.pi, n, endpoint=False); R = r * (1 + .07 * np.sin(a * 3 + p[0]) + .05 * np.sin(a * 7 + p[1]) + .03 * np.sin(a * 13 + p[2]))
    if k < 2: R = R * (1 - sum(q.uniform(.08, .20) * np.exp(-(((a - t + math.pi) % 6.2832 - math.pi) / .11) ** 2) for t in q.uniform(0, 6.28, 4)))
    m = pk(k, 6, 3, 1); an = np.r_[a, 6.2832]; RR_ = np.r_[R, R[:1]]; P, T = [], []          # its top: a rough rim, sunken where the press sat, the fruit's fibers standing up
    for f in np.linspace(.02, 1, m + 1): x, y = RR_ * f * np.cos(an), RR_ * f * np.sin(an) * .93; z = .0066 + .0016 * math.exp(-((f - .80) / .16) ** 2) - .0014 * (1 - f) - .0012 * f ** 8 + (k == 0) * (.0005 * np.sin(x * 900 + p[0] + 2 * np.sin(y * 300)) * np.sin(y * 420 + p[1]) + .0004 * np.sin(x * 1700 + y * 1100 + p[2])) * min(1, f * 2); P.append(np.stack([x, y, z + 0 * x], -1)); T.append(c['tost'](.5 + .47 * f * np.cos(an), .5 + .47 * f * np.sin(an)))
    P.append(P[-1] * [1.02, 1.02, .45]); T.append(c['tost'](.96, .5 + .3 * np.sin(an))); P.append(P[-1] * [.96, .96, 0] + [0, 0, .0002]); T.append(T[-1]); o = grid(P, T, 'toston'); weld(o, 1e-5); outward(o, (0, 0, .003)); o = [(o, ALL, .50, .22)]
    if k == 0:
        V, F, T = [], [], []
        for _ in range(11): f, t, e = math.sqrt(q.random()) * r * .8, q.uniform(0, 6.28), q.uniform(.0005, .0010); x, y, n0 = f * math.cos(t), f * math.sin(t), len(V); V += [(x + e * math.cos(w), y + e * math.sin(w), .0060) for w in (0, 2.1, 4.2)] + [(x, y, .0072 + e)]; T += [c['fat'](.1, .1)] * 4; F += [(n0, n0 + 1, n0 + 3), (n0 + 1, n0 + 2, n0 + 3), (n0 + 2, n0, n0 + 3)]
        o.append((upward(new_mesh('salt', V, F, T)), ALL, .4, .5))
    return o
def pulled(k, n, rx, ry, h, seed):
    """pork pulled apart with a fork: a loose mound, long fine fibers over and out of it, a few scraps of black skin"""
    q = np.random.default_rng(seed); f0 = q.uniform(0, 6.28, 3); md = lambda t, a: .0008 + h * np.clip(1 - t ** 1.7, 0, 1) * (1 + (.30 * np.sin(t * np.sin(a) * 26 + f0[0] + 2 * np.sin(t * np.cos(a) * 5)) + .22 * np.sin(t * np.cos(a) * 11 + t * np.sin(a) * 9 + f0[1])) * (k < 2)); r = [(dome(rx, ry, pk(k, 14, 5, 2), pk(k, 30, 12, 7), md, c['meat'], 'mound', .10, seed), ALL, .60, .30)]
    for m in range(pk(k, n, n // 7, 0)):
        a, f = q.uniform(0, 6.28), math.sqrt(q.random()) * 1.05; x, y = rx * f * math.cos(a), ry * f * math.sin(a); t = q.normal(.25, .42); ln, rad = q.uniform(.018, .046), q.uniform(.0006, .0015) * pk(k, 1, 2.); sn = pk(k, 6, 3); u_ = np.linspace(-.5, .5, sn + 1); bend, ph = q.normal(0, .007), q.uniform(0, 6)
        X_ = x + math.cos(t) * u_ * ln - math.sin(t) * bend * (1 - 4 * u_ ** 2); Y_ = y + math.sin(t) * u_ * ln + math.cos(t) * bend * (1 - 4 * u_ ** 2); d = np.hypot(X_ / rx, Y_ / ry); P = np.c_[X_, Y_, np.maximum(md(np.minimum(d, 1), np.arctan2(Y_ / ry, X_ / rx)), .0008) + rad * .5 + .0010 * np.sin(u_ * 8 + ph)]; v0 = q.uniform(.1, .7); uv = lambda s_, w_, v0=v0, sk=m % 11 == 3: (c['skin'] if sk else c['meat'])(.2 + .55 * np.asarray(s_), v0 + .10 * abs(np.asarray(w_) * 2 - 1)); o = tube(P, rad, pk(k, 4, 3), uv, 'pulled'); r.append((o, ALL, .62, .30))
    return r
mv = M.move
def heap(k, rx, ry, h, seed, spill=True):
    top = lambda f, a: .0015 + h * 1.06 * np.clip(1 - (np.hypot(f * np.cos(a) - .13, f * np.sin(a) - .10) / 1.16) ** 2.1, 0, 1) ** .85 * np.clip(1 - np.asarray(f) ** 3.2, 0, 1) * (1 + .10 * np.sin(f * 5 + a * 2 + seed) + .07 * np.sin(a * 5 + f * 9))          # as it fell off the spoon: it leans, one side runs out
    r = [(dome(rx, ry, pk(k, 16, 6, 2), pk(k, 40, 16, 8), lambda q, an: top(q, an) + (.0011 * np.sin(q * 46 + an * 5) * np.sin(an * 19 + q * 8) if k == 0 else 0), c['rice'], 'rice', .12, seed), ALL, .55, .45)]; q = np.random.default_rng(seed + 1); V, F, T = [], [], []
    for _ in range(pk(k, 530, 36, 0)): a, f = q.uniform(0, 6.28), math.sqrt(q.random()) * 1.06; a, f = (q.normal(2.7, .45), q.uniform(.95, 1.55)) if spill and _ % 9 == 0 else (a, f if spill else f * .92); x, y = rx * f * math.cos(a), ry * f * math.sin(a); z = (float(top(f, a)) if f < 1 else .0012) + q.uniform(0, .0010); t = q.uniform(0, 6.28); l, w = q.uniform(.0028, .0038) * pk(k, 1, 1.9), .0010 * pk(k, 1, 1.9); ct, st = math.cos(t), math.sin(t); n0 = len(V); V += [(x - ct * l, y - st * l, z), (x - st * w, y + ct * w, z), (x + ct * l, y + st * l, z), (x + st * w, y - ct * w, z), (x, y, z + .0016)]; g0 = GRAIN(q.random(), q.random()); T += [g0] * 5; F += [(n0 + i, n0 + (i + 1) % 4, n0 + 4) for i in range(4)]
    if V: r.append((upward(new_mesh('salt_grains', V, F, T)), ALL, .55, .45))
    for _ in range(pk(k, 22, 9, 0)): a, f = q.uniform(0, 6.28), math.sqrt(q.random()) * .9; r.append((spun(ball(.0034, pk(k, 5, 3), pk(k, 8, 5), PEA, int(q.integers(1e6)), (1.1, .95, .85), .03, 'pea'), (rx * f * math.cos(a), ry * f * math.sin(a), float(top(f, a)) - .0006), a), ALL, .45, .25))
    return r
pe = L(flat_(146, 122, 78), C(108, 88, 50), smooth(.3, .7, ns(9, 1270))); PEA = box(0, .5, .25, .25); sheet[1024:1536, 0:512] = pe; gr = L(flat_(236, 182, 92), C(214, 146, 58), V_); GRAIN = box(.25, .5, .25, .25); sheet[1024:1536, 512:1024] = gr; save_png(f'{out}/sunday.png', sheet)
Z = .0045 - .0004
def dish(k, name, sx=1., sy=1.): o = plate(RESTAURANT if k == 0 else [RESTAURANT[i] for i in ((0, 3, 5, 7, 9, 12, 15) if k == 1 else (0, 4, 8, 14))], pk(k, 56, 22, 10), .1232); set_co(o, co(o) * [sx, sy, 1]); l = uvs(o); o.data.uv_layers[0].data.foreach_set('uv', c[name](l[:, 0], l[:, 1]).ravel()); return (o, ALL, .95, 0)
def pernil(k):
    r = [dish(k, 'drip', 1.62, 1.08)] + mv(shoulder(k), (-.030, .006, Z - .0050), .10)
    for m, (x, y, z, rot, tl) in enumerate(((.052, .012, .004, 1.62, -1.02), (.078, .004, .0028, 1.50, -1.24), (.112, -.006, 0, 1.75, -1.48))[:pk(k, 3, 3, 1)]):
        for o, *z_ in slice_(k, .046, .040, 1280 + m): spun(o, (0, 0, 0), 0, 0, 0); v = co(o); th = math.pi / 2 + tl; set_co(o, np.c_[v[:, 0] * 0 + v[:, 2] * math.cos(-tl) * 0 + v[:, 1] * math.sin(-tl) + v[:, 2] * math.cos(-tl), v[:, 0], v[:, 1] * math.cos(-tl) - v[:, 2] * math.sin(-tl)]); v = co(o); v[:, 2] -= v[:, 2].min(); set_co(o, v); spun(o, (x, y, Z), rot - 1.6); r.append((o, *z_))
    for m, (x, y, a) in enumerate(((.012, -.088, .4), (.070, -.072, 1.9), (-.080, -.084, 2.7), (.120, .052, .9), (.048, .086, 2.2))[:pk(k, 5, 4, 0)]): o, *z_ = shard(k, 1290 + m); r.append((spun(o, (x, y, Z + .001), a), *z_))
    return r
be_ = L(flat_(128, 52, 30), C(96, 36, 22), smooth(.3, .7, ns(7, 1400))); be_ = dots(be_, 300, C(150, 74, 44), 9, 15, 1401, a=.8); be_ = dots(be_, 90, C(188, 116, 78), 3, 6, 1402, a=.6); av = L(flat_(206, 204, 112), C(228, 218, 150), smooth(.3, .7, ns(5, 1403))); av = L(av, C(122, 156, 60), smooth(.62, .86, abs(X))); av = L(av, C(48, 62, 30), smooth(.90, .97, abs(X)))
bt = np.where((V_ < .14)[..., None], flat_(196, 40, 28), flat_(166, 44, 20) * (.92 + .12 * ns(6, 1404))[..., None]); lb = (V_ > .24) & (V_ < .58); bt = np.where(lb[..., None], flat_(236, 222, 178), bt); bt = np.where((lb & (abs(V_ - .41) < .035) & (abs(((U * 2) % 1) - .5) < .33))[..., None], C(168, 34, 24), bt); bt = np.where((lb & ((abs(V_ - .275) < .012) | (abs(V_ - .545) < .012)))[..., None], C(44, 84, 44), bt)
for nm, i_, p_ in (('beans', 0, be_), ('avo', 1, av), ('bottle', 2, bt), ('ware', 3, flat_(236, 230, 214) * (.97 + .05 * ns(6, 1405))[..., None])): cell[nm] = box(i_ / 4, .75, .25, .25); sheet[1536:2048, i_ * 512:i_ * 512 + 512] = p_
save_png(f'{out}/sunday.png', sheet)
def avocado(k, n):
    """slices of ripe avocado, the skin's dark line at their edge"""
    r = []; a, b = pk(k, 9, 5, 2), pk(k, 5, 3, 1)
    for m in range(n): t, w = np.meshgrid(np.linspace(-1, 1, a + 1), np.linspace(-1, 1, b + 1), indexing='ij'); ha = .0085 * np.sqrt(np.clip(1.02 - t ** 2, 0, 1)); P = np.stack([t * .034, .010 * (1 - t ** 2) + w * ha + m * .013, .0010 + .0062 * (1 - w ** 2) * np.sqrt(np.clip(1.01 - t ** 2, 0, 1)) + .0022 * m], -1); r.append((upward(grid(P, c['avo'](.5 + .48 * w, .5 + .46 * t), 'avo')), ALL, .66, .45))
    return r
def crock(k, R, h, uv, inside):
    """a plain bowl: outside, lip and the part of the inside one sees"""
    sg = pk(k, 44, 20, 9); an = np.linspace(0, 2 * math.pi, sg + 1); f = lambda pr, u_: grid([np.stack([q * np.cos(an), q * np.sin(an), np.full(sg + 1, z)], -1) for q, z in pr], [u_(an / 6.2832, np.full(sg + 1, i / len(pr))) for i in range(len(pr))], 'bowl'); O = [(R * .52, 0), (R * .56, h * .06), (R * .86, h * .42), (R * .99, h * .90), (R, h), (R * .965, h * 1.005)]; I = [(R * .965, h * 1.005), (R * .94, h * .92), (R * .86, inside - .003)]
    o = f(O if k < 2 else [O[0], O[2], O[4]], uv); outward(o, (0, 0, h * .5)); i = f(I if k < 2 else [I[0], I[2]], uv); outward(i, (0, 0, h * .8)); i.data.flip_normals(); return [(o, ALL, .92, 0), (i, ALL, .92, 0)]
def sides(k):
    """what goes round the table: a bowl of rice and pigeon peas, red beans in their sauce, avocado, a bottle of hot sauce. One piece; its middle stands between the plates"""
    r = crock(k, .086, .060, c['ware'], .044) + mv(heap(k, .076, .076, .034, 1410, False), (0, 0, .040)); q = np.random.default_rng(1411); b = crock(k, .056, .044, c['ware'], .034); an = np.linspace(0, 2 * math.pi, pk(k, 36, 18, 8) + 1); b.append((upward(grid([np.stack([.050 * g_ * np.cos(an), .050 * g_ * np.sin(an), np.full(len(an), .0345 + .0010 * (g_ > .9))], -1) for g_ in (.02, .5, 1.)], [c['beans'](.5 + .46 * g_ * np.cos(an), .5 + .46 * g_ * np.sin(an)) for g_ in (.02, .5, 1.)], 'sauce')), ALL, .94, .3))
    for m in range(pk(k, 46, 10, 0)): a, f = q.uniform(0, 6.28), math.sqrt(q.random()) * .92; b.append((spun(ball(.0062, pk(k, 5, 3), pk(k, 8, 5), c['beans'], 1420 + m, (1.25, .8, .7), .03, 'bean'), (.050 * f * math.cos(a), .050 * f * math.sin(a), .0350 + q.uniform(0, .0022)), q.uniform(0, 6)), ALL, .90, .3))
    r += mv(b, (.170, .285, 0)); sg = pk(k, 22, 12, 6); an = np.linspace(0, 2 * math.pi, sg + 1); pr = [(.0190, 0, 1.), (.0208, .003, .98), (.0208, .078, .24), (.0165, .094, .18), (.0098, .106, .15), (.0098, .118, .145), (.0122, .1185, .13), (.0122, .138, .02), (.0004, .1395, .0)]; pr = pr if k < 2 else [pr[i] for i in (0, 2, 4, 7, 8)]; o = grid([np.stack([q_ * np.cos(an), q_ * np.sin(an), np.full(sg + 1, z)], -1) for q_, z, _ in pr], [c['bottle'](an / 6.2832, np.full(sg + 1, v)) for *_, v in pr], 'bottle'); outward(o, (0, 0, .06)); r.append((spun(o, (.190, -.275, 0), 1.2), ALL, .94, .1)); return r
def foil(k):
    """her leftover plate for the way home: foil pressed over the food, pleated round the rim and folded under. On a table or in two hands (the rim is 0.133 from the middle, 0.02 up)"""
    from scipy.spatial import Delaunay
    q = np.random.default_rng(1500); R = .131; n = pk(k, 96, 44, 18); pts, hs = [], []; ph = q.uniform(0, 6.28, 8)
    food = lambda x, y: .040 * np.exp(-((x + .036) ** 2 + (y - .030) ** 2) / .0017) + .034 * np.exp(-((x - .044) ** 2 + (y - .020) ** 2) / .0018) + .021 * np.exp(-((x + .004) ** 2 + (y + .050) ** 2) / .0026) + .009 * np.exp(-(x ** 2 + y ** 2) / .0060)
    m = pk(k, 1100, 210, 22)
    many = noise(64, 5, 1501, 2)
    while len(pts) < m:          # pressed on by hand: small flats at every tilt, close together in some places and wide in others
        r, a = math.sqrt(q.random()) * .84, q.uniform(0, 6.2832); u, v = r * math.cos(a), r * math.sin(a); w = float(many[int((u + 1) * 31), int((v + 1) * 31)])
        if q.random() < .10 + .90 * smooth(.42, .66, w): pts.append((u, v)); hs.append(q.normal(0, pk(k, .00075, .0011, .0018)) * (.35 + 1.3 * q.random() ** 2))
    pleat = np.sort((np.arange(n) + q.uniform(-.32, .32, n)) / n * 6.2832); deep = q.uniform(.35, 1.3, n) * np.where(np.arange(n) % 2, 1, -1)
    rings = pk(k, (.875, .93, .975, 1.02, 1.07, 1.12, 1.19, 1.27), (.90, .99, 1.07, 1.16, 1.27), (.94, 1.06, 1.27))
    for r in rings: pts += [(r * math.cos(a), r * math.sin(a)) for a in pleat + q.normal(0, .06 / n * 6, n)]; hs += list(deep * .0021 * np.clip((r - .80) / .2, 0, 1) + q.normal(0, .0004, n))
    P2, H = np.array(pts), np.array(hs)
    for _ in range(pk(k, 26, 12, 0)):          # long folds from the hand that smoothed it down: a sharp ridge or valley, fading at its ends
        a, d0, at, ln, w = q.uniform(0, 3.1416), q.uniform(-.75, .75), q.uniform(-.5, .5), q.uniform(.18, .5), q.uniform(.035, .10); u, v = P2[:, 0] * math.cos(a) + P2[:, 1] * math.sin(a), -P2[:, 0] * math.sin(a) + P2[:, 1] * math.cos(a); H = H + q.choice([-1, 1, 1]) * q.uniform(.0010, .0030) * np.clip(1 - abs(v - d0) / w, 0, 1) * np.clip(1 - ((u - at) / ln) ** 2, 0, 1) * (np.hypot(*P2.T) < .9)
    T = Delaunay(P2).simplices; r, a = np.hypot(*P2.T), np.arctan2(P2[:, 1], P2[:, 0])
    prof = np.array([(0, 0), (.62, .0085), (.90, .0175), (1.0, .0205), (1.045, .0185), (1.085, .0125), (1.27, .0050)]); rr = np.interp(r, [0, .62, .90, 1.0, 1.045, 1.085, 1.27], [0, .62 * R, .90 * R, R, R * 1.012, R * .985, R * .80]); z = np.interp(r, prof[:, 0], [.0085, .0125, .0175, .0205, .0180, .0125, .0050]); top = np.clip(1 - (r - .72) / .25, 0, 1); x, y = rr * np.cos(a), rr * np.sin(a)
    out_ = np.clip((r - .97) / .06, 0, 1); x, y, z = x + np.cos(a) * H * out_, y + np.sin(a) * H * out_, z + H * (1 - out_ * .6) + food(x, y) * top; z = np.maximum(z, .0034); V = np.stack([x, y, z], -1)
    F3 = V[T].reshape(-1, 3); UV = np.stack(c['foil'](.5 + .46 * P2[:, 0] / 1.27, .5 + .46 * P2[:, 1] / 1.27), -1) if isinstance(c['foil'](.5, .5), tuple) else np.array([c['foil'](.5 + .46 * u / 1.27, .5 + .46 * v / 1.27) for u, v in P2]); o = new_mesh('foil', [tuple(v) for v in F3], [(3 * i, 3 * i + 1, 3 * i + 2) for i in range(len(T))], [tuple(u) for u in UV[T].reshape(-1, 2)])
    me = o.data; f_ = [i for i, p in enumerate(me.polygons) if (p.normal.z if r[T[i]].mean() < 1.04 else -p.normal.z if r[T[i]].mean() > 1.085 else p.normal.x * p.center.x + p.normal.y * p.center.y) < 0]; [me.polygons[i].flip() for i in f_]; me.update()
    ix = np.array([[P_ - 3 * i for P_ in me.polygons[i].vertices] for i in range(len(T))]); fl = np.array([p.normal[:] for p in me.polygons]); ar = np.array([p.area for p in me.polygons]); sm = np.zeros((len(P2), 3)); [np.add.at(sm, T[:, j], fl * ar[:, None]) for j in range(3)]; sm /= np.linalg.norm(sm, axis=1)[:, None] + 1e-12
    cn = fl[:, None] * .42 + sm[T[np.arange(len(T))[:, None], ix]] * .58; cn /= np.linalg.norm(cn, axis=2)[:, :, None]; me.normals_split_custom_set(cn.reshape(-1, 3).tolist())          # thin foil bends into its creases
    sg = pk(k, 48, 20, 8); an = np.linspace(0, 2 * math.pi, sg + 1); b = grid([np.stack([q_ * np.cos(an), q_ * np.sin(an), np.full(sg + 1, z_)], -1) for q_, z_ in ((.114, .0075), (.076, .0030), (.074, .0002), (.070, .0002), (.068, .0030), (.0004, .0030))], [c['ware'](an / 6.2832, np.full(sg + 1, i / 5)) for i in range(6)], 'under'); [p.flip() for p in b.data.polygons if p.normal.z > 0]; b.data.update()
    return [(o, ALL, 1., 0), (b, ALL, .92, 0)]
def served(k):
    r = [dish(k, 'plate')] + mv(heap(k, .054, .046, .032, 1300), (-.036, .032, Z), .5)
    for m, (x, y, a, t) in enumerate(((.040, .030, .5, 0), (.050, .016, 1.1, .10))[:pk(k, 2, 1, 1)]): r += mv(slice_(k, .042, .031, 1310 + m), (x, y, Z + .006 * m), a, t)
    r += mv(avocado(k, 2), (.052, -.046, Z + .001), .9)
    r += mv(pulled(k, 54, .040, .029, .017, 1360), (.042, .020, Z + .0050), .5)
    for m, (x, y, a, t) in enumerate(((-.030, -.046, .2, 0), (.002, -.054, 1.2, .16), (.030, -.044, 2.0, .14))): r += mv(toston(k, 1320 + m, .0275), (x * 1.12 - .012, y * 1.10, Z + .001 + .0035 * (m > 0)), a, t)
    o, *z_ = shard(k, 1330, 1.05); r.append((spun(o, (.030, .040, Z + .024), 1.1, .15), *z_)); return r
def scraps(k):
    r = [dish(k, 'smear')] + mv(pulled(k, 9, .010, .006, .0015, 1361), (.034, .012, Z), .8) + mv(heap(k, .016, .012, .005, 1340), (-.040, .024, Z), .5) + mv(toston(k, 1341, .0150), (.030, -.040, Z), .4); o, *z_ = shard(k, 1342, .7); return r + [(spun(o, (.026, .030, Z), 2.0), *z_)]
def tostones(k):
    r = [dish(k, 'plate', .82, .82)]; q = np.random.default_rng(1350)
    for m, (x, y, l) in enumerate(((-.030, -.024, 0), (.018, -.034, 0), (.040, .006, 0), (.012, .036, 0), (-.034, .022, 0), (0, 0, 0), (-.012, -.018, 1), (.022, -.008, 1), (.006, .022, 1), (.002, .002, 2))[:pk(k, 10, 10, 6)]): r += mv(toston(k, 1351 + m), (x * .95, y * .95, Z + .001 + .0088 * l), q.uniform(0, 6), q.uniform(-.22, .22) if l else 0)
    return r
for name, fn in (('plate_foil', foil), ('ma_sides', sides), ('ma_plate', lambda k: [dish(k, 'plate')]), ('pernil', pernil), ('pernil_plate', served), ('pernil_plate_end', scraps), ('tostones', tostones)):
    res = []
    for k in range(3): it = fn(k); t = bvh([q[0] for q in it if not q[0].name.startswith(('salt', 'plate'))]); res.append(join([arrays(o, tl, t, w, s, (lambda P, N_: np.maximum(openness(t, P, N_), .08))) for o, tl, w, s in it]))
    write_dish(f'{out}/{name}.bin', name, res, 'sunday', dict(feet=[[0, 0, .058, .058, .060], [.170, -.285, .038, .038, .044], [.190, .275, .018, .018, .10]]) if name == 'ma_sides' else None)
