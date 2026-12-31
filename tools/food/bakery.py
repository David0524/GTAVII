"""Doughnut, bagel, and what stands on top of Zelnick's glass case: bagels, seeded rolls, rye loaves, sausages on a rail.
The baked things and the sausages are NVIDIA's SimReady assets (CC-BY 4.0, each package's license read; credits in docs/CREDITS.md); trays, stand, rail and the arranging are ours.
bakery.py packages_dir out      The originals stay out of the repository."""
import sys, os, glob; sys.path.insert(0, os.path.dirname(__file__))
from simready import *
src, out = sys.argv[1:3]; want = sys.argv[3:]; reset(); sheet = np.ones((2048, 2048, 3)) * .5
PLs = [(r * .0790 / .1232, z * .72) for r, z in RESTAURANT]; PF = float(plate_z(.02, PLs)) - .0006
# model: package, its square in the sheet, scale, how much light comes through, turn, triangles of one piece at the three steps when it stands alone
M_ = {'donut': ('food_prepared_donut_p01', (0, 0, 512), 1., .30), 'bagel_b': ('food_prepared_bagel_b01', (512, 0, 512), 1.12, .22), 'bagel_h': ('food_prepared_bagel_h01', (1024, 0, 512), 1.08, .22), 'roll': ('food_packaged_bread_danish_c01', (1536, 0, 512), 1.12, .22),
      'rye': ('grocery_bakery_bread_a01', (0, 512, 512), 1.28, .10), 'pump': ('grocery_bakery_bread_cutted_b01', (512, 512, 512), 1.10, .10), 'sausage': ('food_sausage_cured_a01', (1024, 512, 512), 1.12, .18), 'round': ('food_prepared_bread_panDiCasa_a01', (1024, 1024, 512), 1., .12)}
PLATE, PLAIN = (0, 1024, 512), (512, 1024, 512); U4 = lambda i, j: box(i / 2, j / 2, .5, .5); STEEL, WHITE, PAPER, GREASE = U4(0, 0), U4(1, 0), U4(0, 1), U4(1, 1)
setup(src, sheet, M_); TOPS.update(bagel_h=(1536, 512, 256), bagel_b=(1792, 512, 256), roll=(1536, 768, 256), round=(1536, 1024, 512))
own = lambda o, wet, sss=0: (o, T_(*PLAIN), wet, sss, None)
def pan(w, d, k, h=.020):
    """an aluminum sheet pan with a sheet of white paper in it"""
    c, s = pk(k, 5, 3, 1), .022; an = np.concatenate([np.linspace(q * math.pi / 2, (q + 1) * math.pi / 2, c + 1) for q in range(4)]); cx = np.repeat([1, -1, -1, 1], c + 1); cy = np.repeat([1, 1, -1, -1], c + 1); ring = lambda e, z: np.stack([cx * (w / 2 - s) + (s + e) * np.cos(an), cy * (d / 2 - s) + (s + e) * np.sin(an), np.full(len(an), z)], -1)
    close = lambda p: np.r_[p, p[:1]]; ln = np.linspace(0, 1, len(an) + 1); wall = lambda pr, n: grid([close(ring(e, z)) for e, z in pr], [STEEL(ln, np.full(len(ln), i / len(pr))) for i in range(len(pr))], n); a = wall([(-.010, 0), (-.002, h), (.002, h + .001)], 'pan'); outward(a, (0, 0, h / 2)); b = wall([(.002, h + .001), (-.003, h - .001), (-.011, .002)], 'pan'); outward(b, (0, 0, h / 2)); b.data.flip_normals()
    p = paper(w - .040, d - .040, k, int(w * 1e3), PAPER, .006); set_co(p, co(p) + [0, 0, .0030]); return [own(a, 1.), own(b, 1.), own(p, .35, .95)]
def small_plate(k): p = plate([PLs, [PLs[i] for i in (0, 3, 5, 7, 9, 12, 15)], [PLs[i] for i in (0, 3, 8, 14)]][k], (44, 18, 10)[k], .0790); return (p, T_(*PLATE), .95, 0, None)
# ---- dishes
doughnut = lambda k: [small_plate(k), piece(G_('donut'), (2600, 640, 150)[k], (0, 0, PF), .4)]
bagel = lambda k: [small_plate(k), piece(G_('bagel_h'), (3000, 700, 160)[k], (0, 0, PF), .5)]
def deli_bagels(k):
    heap.flat = 12; g = [(x, y) for y in (-.100, .008, .116) for x in (-.170, -.057, .057, .170)]; q = np.random.default_rng(5); g += [(x + q.normal(0, .010), y + q.normal(0, .010)) for y in (-.045, .062) for x in (-.112, .002, .114)]; return pan(.48, .36, k) + heap([G_('bagel_b'), G_('bagel_h'), G_('bagel_h')], g, 11, (236, 74, 11), k)
def deli_rolls(k):
    heap.flat = 9; g = [(x, y) for y in (-.104, .004, .112) for x in (-.108, 0, .108)] + [(-.052, -.050), (.058, -.046), (-.056, .060), (.050, .064), (.002, .008)]; return pan(.35, .36, k) + heap([G_('roll')], g, 23, (306, 100, 16), k)
def deli_loaves(k):
    """five ryes side by side on paper, one across them; half a pumpernickel, its cut side to the customer"""
    q = np.random.default_rng(31); p = paper(.86, .38, k, 861, GREASE, .004); r = [own(p, .30, .95)]; m = G_('rye'); T = (720, 160, 34)[k]
    for i in range(5): r.append(piece(m, T, (-.355 + i * .130, .010 + q.normal(0, .008), .002), math.pi / 2 + q.normal(0, .06) + (math.pi if i % 2 else 0), 0, 0))
    r.append(piece(m, T, (-.165, .015, .0785), .30, .02, .05)); r.append(piece(G_('pump'), (1100, 380, 70)[k], (.330, .000, .002), -math.pi / 2 + .18)); return r
def deli_sausages(k):
    """pairs of dried sausage over a steel rail on two feet"""
    r = []; sg = pk(k, 12, 7, 4)
    for s in (-1, 1): r += [own(lathe([(.046, 0), (.045, .004), (.030, .0075), (.0055, .009), (.0055, .324), (.0085, .327), (.0085, .334), (.0004, .337)][::pk(k, 1, 1, 1)], pk(k, 16, 9, 4), STEEL, 'post'), 1.)]; set_co(r[-1][0], co(r[-1][0]) + [s * .205, 0, 0])
    r.append(own(tube([(x, 0, .325) for x in (-.218, -.10, .10, .218)], .0055, sg, STEEL, 'rail'), 1.)); q = np.random.default_rng(41)
    for i in range(8):
        if i != 5: r.append(piece(G_('sausage'), (700, 160, 26)[k], (-.172 + i * .049 + q.normal(0, .005), 0, .3245), math.pi / 2 * (1 if i % 2 else -1) + q.normal(0, .16), 0, 0, (1., .82, 1.10, .93, 1.04, 1, .74, 1.)[i]))          # one pair is sold, no two hang alike
    return r
# ---- a buttered hard roll for the hand, its back half still in the wax paper: flat on the palm, bitten at -y (+z in the game). Skin and shape are the floured loaf's scan at the size of a roll
CRUMB, WAX = (1024, 1536, 512), (1536, 1536, 512)
def roll_hand(bitten):
    def make(k):
        m = G_('round'); P0 = co(m.o); lo_, hi_ = P0.min(0), P0.max(0); islands(m)
        if not hasattr(m, 'rad'):          # its outline and its height from above, read off the scan
            A = np.linspace(0, 2 * math.pi, 97)[:-1]; mid = (lo_ + hi_) / 2; ray = lambda x, y, up: m.tree.ray_cast(Vector((x, y, -.1 if up else hi_[2] + .1)), Vector((0, 0, 1 if up else -1)), 1.)[0]; L_ = float((hi_ - lo_)[:2].max()); m.rad = np.array([max([r for r in np.linspace(.2, .75, 90) * L_ if ray(mid[0] + r * math.cos(a), mid[1] + r * math.sin(a), 0) is not None] or [.2 * L_]) for a in A]); m.rad = ndimage.gaussian_filter1d(m.rad, 1.2, mode='wrap') * .985
            Q = np.linspace(0, 1, 41); m.hz = np.zeros((41, 96))
            for i, q in enumerate(Q):
                for j, a in enumerate(A): h = ray(mid[0] + q * m.rad[j] * math.cos(a), mid[1] + q * m.rad[j] * math.sin(a), 0); m.hz[i, j] = h[2] if h is not None else m.hz[i - 1, j]
            m.fit = .0530 / m.rad.mean(); m.mid = mid
            from_above(m, m.o.copy() if False else (lambda d: (setattr(d, 'data', d.data.copy()), d)[1])(m.o.copy()))
            x_, y_, n__ = TOPS['round']; pic = sheet[y_:y_ + n__, x_:x_ + n__]; lu = pic.mean(-1, keepdims=True); warm = lu ** .62 * np.array([1.12, .84, .50]); flour = smooth(.05, .12, pic[..., 2] - pic[..., 0] * .72) * smooth(.35, .55, lu[..., 0]); pic = L(pic ** .72 * .45 + warm * .55, C(236, 214, 172), flour * .8); sheet[y_:y_ + n__, x_:x_ + n__] = np.clip(pic, 0, .96)          # a roll is out of the oven long before a loaf: gold, not brown
        F = m.fit; per = lambda t, an, q=None: ndimage.map_coordinates(t, [np.broadcast_to(np.asarray(q) * 40, an.shape), (an % (2 * math.pi)) / (2 * math.pi) * 96] if q is not None else [(an % (2 * math.pi)) / (2 * math.pi) * 96], order=1, mode='grid-wrap' if q is None else 'nearest'); rad = lambda an: per(m.rad, an) * F; top = lambda q, an: per(np.c_[m.hz, m.hz[:, :1]], an, q) * F * 1.12; high = float(m.hz.max()) * F * 1.12; cut = high * .46
        def gone(an): d = (an + math.pi / 2 + math.pi) % (2 * math.pi) - math.pi; return 1 - (np.clip(1 - (d / 1.02) ** 2, 0, 1) ** .5 * .50 - .045 * abs(np.sin(d * 3.1 + .4)) * (abs(d) < .98) if bitten else 0 * d)
        a, b = pk(k, 20, 8, 2), pk(k, 84, 32, 11); an = np.linspace(0, 2 * math.pi, b + 1); an[-1] = 0; f, R_ = gone(an), rad(an); at = lambda q, z: np.stack([q * R_ * np.cos(an), q * R_ * np.sin(an), np.broadcast_to(z, an.shape)], -1); sz = (hi_ - lo_)[:2] * F; ab = lambda q: np.stack([.5 + q * R_ * np.cos(an) / sz[0] * .985, .5 + q * R_ * np.sin(an) / sz[1] * .985], -1); SKIN = m.above; g, C_ = np.linspace(0, 1, a + 1) ** .8, box(0, 0, 1, 1); r = []
        def add(P, T, tile, name, wet, sss, eye, flip=False): o = grid(P, T, name); weld(o, 1e-6); outward(o, eye); (o.data.flip_normals() if flip else 0); r.append((o, tile, wet, sss, None))
        add([at(q * f, np.maximum(top(q * f, an), cut + .0014)) for q in g], [ab(q * f) for q in g], SKIN, 'crust', .16, .10, (0, .012, cut))
        eaten = np.clip((.985 - f) / .05, 0, 1); add([at(q * f, z * (1 - eaten) + .0010 * eaten) for q, z in ((.985, cut - .0010), (1., cut * .72), (.965, cut * .30), (.86, .0012), (.45, .0004), (0, .0004))], [ab(u * f) for u in (.90, .74, .56, .46, .3, 0)], SKIN, 'low', .12, .08, (0, .012, cut * .6))
        wob = .0009 * np.sin(an * 11 + 1) + .0007 * np.sin(an * 23); add([at(f * (q + 0 * an) + wob * 6, z) for q, z in ((.96, cut - .0022), (.992, cut - .0010), (.992, cut + .0012), (.96, cut + .0024))], [np.stack([an / 6.2832, np.full(b + 1, .02 + .02 * i)], -1) for i in range(4)], T_(*CRUMB), 'butter', .82, .6, (0, .012, cut))
        if bitten:          # the crumb where teeth went through: torn, hollow; the butter pressed out between the halves
            n_, rows = pk(k, 48, 18, 5), pk(k, 12, 5, 1); w = np.linspace(-1.02, 1.02, n_) - math.pi / 2; gw, Rw = gone(w), rad(w); zt = np.maximum(top(gw, w), cut + .0014); q = np.random.default_rng(760); u_ = (w + math.pi / 2 + 1.02) / 2.04
            for z0, z1, v0, v1 in ((lambda v: cut + .0010 + (zt - cut - .0010) * v, None, .50, .98), (lambda v: np.full(n_, .0008 + (cut - .0018) * v), None, .10, .46)):
                P, T = [], []
                for v in np.linspace(0, 1, rows + 1): dent = (.0034 * math.sin(math.pi * v) + ndimage.gaussian_filter1d(q.normal(0, .0016, n_), .8)) * np.sin(math.pi * np.clip(u_, .02, .98)) ** .3 * (0 < v < 1); rr = np.minimum(gw, 1) * Rw * (1 if v0 > .3 else float(np.interp(v, [0, .06, .35, 1], [.80, .87, .97, 1]))) - dent; P.append(np.stack([rr * np.cos(w), rr * np.sin(w), z0(v)], -1)); T.append(np.stack([.03 + .94 * u_, np.full(n_, v0 + (v1 - v0) * v)], -1))
                add(P, T, T_(*CRUMB), 'crumb', .12, .45, (0, .030, float(z0(.5).mean() if np.ndim(z0(.5)) else z0(.5))))
        # the wax paper: a pocket round the back half, creased by the hand that folded it
        rows, cols = pk(k, 26, 9, 4), pk(k, 60, 22, 10); tri = lambda t: abs(t % 2 - 1) * 2 - 1; hq = (m.hz.max(1) * F * 1.12); RP_ = float(rad(np.linspace(0, math.pi, 40)).max()) * 1.03; q = np.random.default_rng(765); ph = q.uniform(0, 6, 9); P, T = [], []
        for v in np.linspace(0, 1, rows + 1) ** .9:
            y0 = -.003 + v * (RP_ + .0030); w = math.sqrt(max(0, 1 - (max(0, y0) / (RP_ + .0032)) ** 2)) * RP_ + .0014; row, uv = [], []; lip = max(0, 1 - v * 4)
            for j in range(cols + 1):
                s_ = j / cols; c1 = math.cos(2 * math.pi * s_); up = s_ <= .5; x = w * c1; rho = min(1., math.hypot(x, max(y0, 0)) / RP_); side = (1 - abs(c1) ** 7); hz = float(np.interp(rho, np.linspace(0, 1, 41), hq)) + .0030; z = cut + (hz - cut) * side if up else cut - (cut + .0010) * side
                wr = .0013 * tri(y0 * 95 + ph[0] + s_ * 9) + .0011 * tri(s_ * 23 + ph[1] - y0 * 60) + .0007 * tri(s_ * 41 + ph[2] + y0 * 140); wr = wr * (.55 if up else .35) * (1 if v < 1 else 0) * min(1, 4 * min(s_, 1 - s_, abs(s_ - .5) + .1)); jag = (.0045 * tri(s_ * 6 + ph[3]) + .0025 * tri(s_ * 17 + ph[4])) * lip; row.append((x + (c1 * .0022 * lip * lip), y0 - jag, z + wr + (.0026 * lip * lip if up else 0))); uv.append((.04 + .92 * s_, .04 + .92 * v))
            row[-1], uv[-1] = row[0], (.96, uv[-1][1]); P.append(row); T.append(uv)
        ey = (0, .022, cut); add(P, T, T_(*WAX), 'wax', .60, .55, ey); n_ = pk(k, 7, 3, 2); add([[(x * .985, y, z - .0005 * (1 if z > cut else -1)) for x, y, z in row] for row in P[:n_]], T[:n_], T_(*WAX), 'wax_in', .5, .55, ey, True)
        for o, *_ in r: set_co(o, co(o) + [0, -.017, .006])
        return r
    return make
D_ = dict(roll_held=roll_hand(False), roll_held_half=roll_hand(True), doughnut=doughnut, bagel=bagel, deli_bagels=deli_bagels, deli_rolls=deli_rolls, deli_loaves=deli_loaves, deli_sausages=deli_sausages)
gz_ = L(flat_(248, 247, 240), C(224, 208, 170), smooth(.56, .70, ns(7, 958)) * smooth(1.0, .5, abs(Y)) * .75); gz_ = L(gz_, C(226, 222, 210), smooth(.6, .8, ns(14, 959)) * .5); f4 = lambda a, b, c, d: np.vstack([np.hstack([a[:256, :256], b[:256, :256]]), np.hstack([c[:256, :256], d[:256, :256]])]); put(*PLAIN, f4(flat_(206, 206, 204) * (.95 + .08 * ns(40, 956))[..., None], flat_(238, 235, 226) * (.98 + .04 * ns(6, 955))[..., None], L(flat_(248, 247, 240), C(238, 235, 222), smooth(.5, .8, ns(6, 957)) * .6), gz_)[::-1])
put(*PLATE, plate_picture(512, None, [(.0690, .0708, (.10, .27, .19))], 970, None, R=.0790, prof=PLs)[::-1])
[G_(k) for k in M_]
cr = L(flat_(250, 238, 206), C(238, 218, 172), smooth(.35, .7, ns(9, 961))); por = smooth(.60, .74, ns(34, 962)) * .75 + smooth(.62, .76, ns(70, 963)) * .5; cr = L(cr, C(196, 168, 118), np.clip(por, 0, 1)); cr = L(cr, C(250, 242, 220), smooth(.62, .8, np.roll(ns(34, 962), 5, 0)) * .5); cr *= (.95 + .08 * ns(120, 964))[..., None]; cr[-52:] = C(246, 214, 118); put(*CRUMB, cr)
wx = L(flat_(240, 239, 230), C(220, 219, 208), smooth(.45, .7, ns(6, 965)) * .7); wx = L(wx, C(214, 205, 170), smooth(.62, .8, ns(5, 966)) * .5); put(*WAX, wx)
for name in want or D_:
    res = []
    for k in range(3): it = D_[name](k); t = bvh([q[0] for q in it if not q[0].name.startswith('plate')]); res.append(join([arrays(o, tl, t, w, s, (lambda P, N_: np.maximum(openness(t, P, N_), .05)), fn) for o, tl, w, s, fn in it]))
    write_dish(f'{out}/{name}.bin', name, res, 'bakery', dict(feet=[[-.205, 0, .046, .046, .012], [.205, 0, .046, .046, .012]]) if name == 'deli_sausages' else dict(feet=[[-.355 + i * .130, 0, .060, .150, .075] for i in range(5)] + [[.330, 0, .090, .075, .080]]) if name == 'deli_loaves' else dict(feet=[]) if name.startswith('roll_held') else None)
save_png(f'{out}/bakery.png', sheet[::-1])          # last: the pictures from above are made on the way
