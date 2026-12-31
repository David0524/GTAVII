"""What the food shops of Ninth Avenue put out: fish on ice, a butcher's tray, sausages on a rail, a baker's board. The fish, steaks, loaves and dried sausages are NVIDIA's SimReady assets
(CC-BY 4.0, each package's license read; credits in docs/CREDITS.md); ice, trays, fresh sausage, parsley and the arranging are ours.   market.py packages_dir out"""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from simready import *
src, out = sys.argv[1:3]; want = sys.argv[3:]; reset(); sheet = np.ones((2048, 2048, 3)) * .5
M_ = {'bass': ('food_fish_stripedBass_a01', (0, 0, 512), .66, .12), 'sardine': ('food_fish_spottedSardine_a01', (512, 0, 512), .92, .12), 'trout': ('food_fish_rainbowTrout_a01', (1024, 0, 512), .84, .12), 'chop': ('food_prepared_steak_c01', (1536, 0, 512), 1.18, .30), 'steak': ('food_prepared_steak_h01', (0, 512, 512), .74, .30),
      'sausage': ('food_sausage_cured_a01', (512, 512, 512), 1.12, .18), 'long': ('food_prepared_baguette_d01', (1024, 512, 512), 1.38, .15), 'round': ('food_prepared_bread_panDiCasa_a01', (1536, 512, 512), 1., .12)}
setup(src, sheet, M_); TOPS['round'] = (1024, 1024, 256); OWN, OWN2 = (0, 1024, 512), (512, 1024, 512); Q = lambda i, j: box(i / 2, j / 2, .5, .5); ICE, ENAMEL, PAPER, WOOD = Q(0, 0), Q(1, 0), Q(0, 1), Q(1, 1); LINK, LEAF, STEEL, STRING = Q(0, 0), Q(1, 0), Q(0, 1), Q(1, 1)
f4 = lambda a, b, c, d: np.vstack([np.hstack([a[::2, ::2], b[::2, ::2]]), np.hstack([c[::2, ::2], d[::2, ::2]])])[::-1]
ic = L(flat_(224, 233, 237), C(248, 251, 252), smooth(.35, .7, ns(40, 1500))); ic = L(ic, C(178, 198, 210), smooth(.58, .75, ns(52, 1501)) * .75); wd = lines(L(flat_(176, 136, 90), C(146, 106, 66), smooth(.3, .7, ns(4, 1502))), 200, C(120, 84, 50), 200, 500, 2, 1503, ang=(-.05, .05), a=.5); wd = L(wd, C(236, 224, 200), smooth(.6, .8, ns(8, 1504)) * .5)
pa = L(flat_(246, 244, 236), C(196, 110, 104), smooth(.62, .74, ns(6, 1505)) * .45); put(*OWN, f4(ic, flat_(238, 236, 228) * (.97 + .05 * ns(6, 1506))[..., None], pa, wd))
lk = L(flat_(206, 132, 114), C(182, 98, 84), smooth(.3, .7, ns(9, 1507))); lk = dots(lk, 260, C(234, 196, 176), 3, 9, 1508, a=.75); lk = dots(lk, 90, C(110, 40, 34), 2, 5, 1509, a=.6); lk = dots(lk, 70, C(70, 84, 40), 1.5, 3.5, 1510, a=.8); lf = L(flat_(66, 116, 44), C(34, 78, 26), smooth(.3, .7, ns(16, 1511)))
put(*OWN2, f4(lk, lf, flat_(206, 206, 204) * (.95 + .08 * ns(40, 956))[..., None], flat_(214, 198, 160))); P1, P2 = T_(*OWN), T_(*OWN2)
def bed(w, d, k, seed, h=.045):
    """crushed ice, heaped a little in the middle, lumps standing out of it"""
    a, b = pk(k, 26, 9, 3), pk(k, 22, 8, 3); q = np.random.default_rng(seed); f = q.uniform(0, 6.28, 6); X_, Y_ = np.meshgrid(np.linspace(-w / 2, w / 2, a + 1), np.linspace(-d / 2, d / 2, b + 1), indexing='ij'); e = np.clip((1 - abs(X_ / w * 2) ** 6) * (1 - abs(Y_ / d * 2) ** 6), 0, 1); z = .004 * e ** .3 + (h + .010) * e ** .35 * (.75 + .1 * np.sin(X_ * 17 + f[0]) + .1 * np.sin(Y_ * 21 + f[1])) + (k < 2) * .0050 * np.sin(X_ * 190 + f[2] + 2 * np.sin(Y_ * 90)) * np.sin(Y_ * 170 + f[3]) + (k == 0) * q.uniform(-.0025, .0025, X_.shape)
    o = upward(grid(np.stack([X_, Y_, z], -1), ICE(X_ / w + .5, Y_ / d + .5), 'ice')); r = [(o, P1, .93, .85, None)]
    for m in range(pk(k, 190, 26, 0)): x, y = q.uniform(-w * .46, w * .46), q.uniform(-d * .46, d * .46); i, j = int((x / w + .5) * a), int((y / d + .5) * b); c = ball(q.uniform(.004, .0095) * pk(k, 1, 1.9), 2, 4, ICE, seed + m, (1.2, 1, .8), .25, 'ice'); c.data.shade_flat(); r.append((spun(c, (x, y, float(z[i, j]) + .001), q.uniform(0, 6), q.uniform(-.5, .5)), P1, .95, .9, None))
    return r, lambda x, y: float(z[int(np.clip((x / w + .5) * a, 0, a)), int(np.clip((y / d + .5) * b, 0, b))])
def crate_fish(which):
    def make(k):
        r, top = bed(.47, .39, k, 1520 + which); q = np.random.default_rng(1530 + which)
        if which == 0: L_ = [('bass', -.130 + i * .098, .010 + (i % 2) * .018, .14 + q.normal(0, .06), .012 * i) for i in range(4)]
        else: L_ = [('trout', -.165, .0, .10, 0), ('trout', -.090, .012, .20, .012)] + [('sardine', .020 + (i % 4) * .056, (-.075 if i < 4 else .085) + q.normal(0, .008), q.normal(.12, .10), .003 * (i % 4)) for i in range(8)]
        T = dict(bass=(1500, 240, 40), trout=(1500, 260, 44), sardine=(620, 90, 18))
        for key, x, y, a, up in L_: r.append(piece(G_(key), T[key][k], (x, y, top(x, y) - .010 + up + (.010 if key == 'sardine' else 0)), math.pi + a, (math.pi / 2 if key == 'sardine' else 0), 0))
        return [(o, tl, np.maximum(w, .80) if key_ else w, s, f) for (o, tl, w, s, f), key_ in zip(r, [o_[0].name.startswith(('bass', 'trout', 'sardine')) for o_ in r])]
    return make
def tray(w, d, k, uv=ENAMEL, h=.028):
    c = pk(k, 4, 2, 1); s = .02; an = np.concatenate([np.linspace(q * math.pi / 2, (q + 1) * math.pi / 2, c + 1) for q in range(4)]); cx, cy = np.repeat([1, -1, -1, 1], c + 1), np.repeat([1, 1, -1, -1], c + 1); ring = lambda e, z: (lambda p: np.r_[p, p[:1]])(np.stack([cx * (w / 2 - s) + (s + e) * np.cos(an), cy * (d / 2 - s) + (s + e) * np.sin(an), np.full(len(an), z)], -1)); t = np.linspace(0, 1, len(an) + 1)
    wall = lambda pr, inn: (lambda o: (outward(o, (0, 0, h / 2)), o.data.flip_normals() if inn else None)[0])(grid([ring(e, z) for e, z in pr], [uv(t, np.full(len(t), i / len(pr))) for i in range(len(pr))], 'tray')); p = paper(w - .045, d - .045, k, 1540, PAPER, .005); set_co(p, co(p) + [0, 0, .0030]); return [(wall([(-.008, 0), (0, h), (.004, h + .001)], False), P1, .90, .1, None), (wall([(.004, h + .001), (-.002, h - .001), (-.010, .002)], True), P1, .90, .1, None), (p, P1, .45, .95, None)]
def cuts(k):
    r = tray(.48, .40, k); q = np.random.default_rng(1550); T = dict(chop=(330, 76, 14), steak=(520, 120, 22))
    for i in range(6): r.append(piece(G_('chop'), T['chop'][k], (-.185 + i * .040, -.095 + q.normal(0, .005), .006 + .0050 * (i > 0)), q.normal(.10, .07), -.16 * (i > 0), 0))
    for i in range(3): r.append(piece(G_('steak'), T['steak'][k], (-.120 + i * .118, .090 + q.normal(0, .006), .006 + .0060 * (i > 0)), math.pi / 2 + q.normal(0, .15), 0, .09 * (i > 0)))
    for i in range(4): r.append(piece(G_('chop'), T['chop'][k], (.085 + i * .036, -.095 + q.normal(0, .005), .006 + .0050 * (i > 0)), q.normal(-.12, .07), -.16 * (i > 0), 0))
    if k < 2:
        for m in range(pk(k, 34, 14)): x = q.uniform(-.21, .21); o = ball(q.uniform(.006, .011) * pk(k, 1, 1.4), pk(k, 3, 2), pk(k, 6, 4), LEAF, 1560 + m, (1.3, 1, .7), .5, 'leaf'); r.append((spun(o, (x, .004 + q.normal(0, .006), .010 + q.uniform(0, .006)), q.uniform(0, 6)), P2, .35, .6, None))
    return r
def cuts_b(k):
    """the other tray: a coil of fresh sausage, two big steaks, a few chops, part of it sold"""
    r = tray(.48, .40, k); q = np.random.default_rng(1590); t = np.linspace(0, 1, pk(k, 150, 44, 16)); a = t * 6.2832 * 3.1; R_ = .022 + .062 * t; P = np.c_[-.125 + R_ * np.cos(a), .075 + R_ * np.sin(a) * .95, .0165 + .002 * np.sin(a * 3)]; b = pk(k, 9, 5, 3); d_ = np.gradient(P, axis=0); d_ /= np.linalg.norm(d_, axis=1)[:, None]; an = np.linspace(0, 2 * math.pi, b + 1); sd = np.cross([0, 0, 1.], d_); sd /= np.linalg.norm(sd, axis=1)[:, None]; rad = .0118 * np.minimum(1, np.minimum(t, 1 - t) * 40 + .3)
    o = grid([p + rr * (np.cos(an)[:, None] * s_ + np.sin(an)[:, None] * np.array([0, 0, 1.])) for p, rr, s_ in zip(P, rad, sd)], [LINK(np.full(b + 1, (v * 6) % 1), abs(an / math.pi - 1)) for v in t], 'coil'); f = np.array([p_.center[:] for p_ in o.data.polygons]); nn = np.array([p_.normal[:] for p_ in o.data.polygons]); near = P[((f[:, None] - P[None]) ** 2).sum(2).argmin(1)]; o.data.flip_normals() if (nn * (f - near)).sum() < 0 else 0; r.append((o, P2, .84, .35, None))
    for x, y, a_ in ((.065, .085, 1.35), (.150, .070, 1.75)): r.append(piece(G_('steak'), (700, 150, 24)[k], (x, y, .006 + .010 * (x > .1)), a_, 0, .06 * (x > .1)))
    for m in range(4): r.append(piece(G_('chop'), (330, 76, 14)[k], (-.180 + m * .044, -.105 + q.normal(0, .006), .006 + .0050 * (m > 0)), q.normal(-.2, .08), -.16 * (m > 0), 0))
    if k < 2:
        for m in range(pk(k, 26, 10)): x = q.uniform(-.21, .21); o = ball(q.uniform(.006, .011) * pk(k, 1, 1.4), pk(k, 3, 2), pk(k, 6, 4), LEAF, 1600 + m, (1.3, 1, .7), .5, 'leaf'); r.append((spun(o, (x, -.030 + q.normal(0, .007), .010 + q.uniform(0, .006)), q.uniform(0, 6)), P2, .35, .6, None))
    return r
def links(k):
    """a steel rail; ropes of fresh sausage looped over it, pairs of dried ones beside them. The rail is at height 0, all hangs below"""
    q = np.random.default_rng(1570); r = [(spun(lathe([(.0075, -.50), (.0075, .50)], pk(k, 9, 6, 4), STEEL, 'rail'), (0, 0, 0), 0, math.pi / 2), P2, 1., 0, None)]; b = pk(k, 8, 4, 3)
    for s in range(5):          # each rope: loops of links, pinched where they are tied
        x0 = -.42 + s * .110; dep = q.uniform(.36, .54); n = pk(k, 8, 8, 8); n = pk(k, 8, 8, 7); t = np.linspace(0, 1, n * pk(k, 6, 3, 1) + 1); u_ = np.linspace(0, 1, 400); D_e = np.c_[x0 + .026 * np.sin(u_ * math.pi) * q.choice([-1, 1]) + .034 * np.cos(u_ * math.pi), .014 * np.sin(u_ * 9 + s), .012 - dep * np.sin(u_ * math.pi) ** .55]; arc = np.r_[0, np.cumsum(np.linalg.norm(np.diff(D_e, axis=0), axis=1))]; P = np.stack([np.interp(t * arc[-1], arc, D_e[:, c_]) for c_ in range(3)], -1); w_ = abs(np.sin(t * n * math.pi)) ** .38; rad = .0175 * (.22 + .78 * w_) if k < 2 else np.full(len(t), .0135)
        d_ = np.gradient(P, axis=0); d_ /= np.linalg.norm(d_, axis=1)[:, None]; sd = np.cross([0, 1., 0], d_); sd /= np.linalg.norm(sd, axis=1)[:, None] + 1e-9; up = np.cross(d_, sd); an = np.linspace(0, 2 * math.pi, b + 1); G = [p + rr * (np.cos(an)[:, None] * a_ + np.sin(an)[:, None] * u_) for p, rr, a_, u_ in zip(P, rad, sd, up)]
        o = grid(G, [LINK((i / 7. + s * .3) % 1 if i % 7 else .0, abs(an / math.pi - 1)) for i in range(len(P))], 'link'); f = np.array([p_.center[:] for p_ in o.data.polygons]); nn = np.array([p_.normal[:] for p_ in o.data.polygons]); near = P[((f[:, None] - P[None]) ** 2).sum(2).argmin(1)]; o.data.flip_normals() if (nn * (f - near)).sum() < 0 else 0; r.append((o, P2, .82, .35, None))
    for i in range(6): r.append(piece(G_('sausage'), (640, 104, 14)[k], (.150 + i * .062 + q.normal(0, .005), 0, .008), math.pi / 2 * (1 if i % 2 else -1) + q.normal(0, .14), 0, 0, (1., .8, 1.1, .92, 1.05, .85)[i]))
    return r
def loaves(k):
    r = [(spun(grid(np.stack([*np.meshgrid(np.linspace(-.5, .5, 2), np.linspace(-.15, .15, 2), indexing='ij'), np.full((2, 2), .012)], -1), WOOD(*np.meshgrid([0, 1], [0, 1], indexing='ij')), 'board'), (0, 0, 0)), P1, .2, 0, None)]; upward(r[0][0]); e = [(-.5, -.15), (.5, -.15), (.5, .15), (-.5, .15), (-.5, -.15)]; r.append((outward(grid([[(x, y, z) for x, y in e] for z in (0, .012)], [WOOD(np.linspace(0, 1, 5), np.full(5, v)) for v in (.0, .06)], 'board'), (0, 0, .006)), P1, .2, 0, None)); q = np.random.default_rng(1580)
    # long ones along the board, three side by side and two on top; round ones beside them. Nothing reaches past the board's 0.30 m
    for i in range(3): r.append(piece(G_('long'), (720, 130, 22)[k], (-.262 + q.normal(0, .010), -.096 + i * .096, .012), math.pi / 2 + q.normal(0, .03), 0, 0))
    for i in range(2): r.append(piece(G_('long'), (720, 130, 22)[k], (-.262 + q.normal(0, .014), -.050 + i * .098, .072), math.pi / 2 + q.normal(0, .05), 0, 0))
    for x, z in ((.075, 0), (.245, 0), (.412, 0), (.160, .070), (.330, .068)): r.append(piece(G_('round'), (900, 170, 26)[k], (x, q.normal(0, .010), .012 + z), q.uniform(0, 6), q.normal(0, .06) * (z > 0), 0))
    return r
D_ = dict(market_fish=crate_fish(0), market_fish_b=crate_fish(1), market_cuts=cuts, market_cuts_b=cuts_b, market_links=links, market_loaves=loaves)
[G_(k) for k in M_]
for k in ('chop', 'steak'): x, y, n = M_[k][1]; a = sheet[y:y + n, x:x + n]; g_ = a.mean(2, keepdims=True); sheet[y:y + n, x:x + n] = np.clip((g_ + (a - g_) * .74) * [.88, .84, .84], 0, 1)          # the scans' red is a picture book's

for name in want or D_:
    res = []; air = name == 'market_links'
    for k in range(3): it = D_[name](k); t = bvh([q[0] for q in it if not q[0].name.startswith(('leaf',))]); f_ = in_air(t) if air else (lambda P, N_: np.maximum(openness(t, P, N_), .08)); res.append(join([arrays(o, tl, t, w, s, f_, fn) for o, tl, w, s, fn in it]))
    write_dish(f'{out}/{name}.bin', name, res, 'market', dict(feet=[]))
save_png(f'{out}/market.png', sheet[::-1])
