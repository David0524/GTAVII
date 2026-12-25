"""What the ordinary counters sell by neighborhood (narrative's CITY_SHOPS): bialy with butter, egg cream, souvlaki, meatball hero, salami hero, pastelillos, cheesecake. All our own.
city.py - out"""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from foodlib import *
from PIL import Image, ImageDraw
out = sys.argv[2]; reset(); C = lambda *c: np.array(c) / 255.; L = lambda a, b, t: a + (b - a) * np.asarray(t)[..., None]; N = 512; g = (np.arange(N) + .5) / N; U, V_ = np.meshgrid(g, g); X, Y = U * 2 - 1, V_ * 2 - 1; RR = np.hypot(X, Y); ns = lambda c, s, o=4: noise(N, c, s, o); flat_ = lambda *c: np.ones((N, N, 3)) * C(*c); rng = np.random.default_rng(500)
def dots(pic, n, col, r0, r1, seed, where=None, a=.95):
    k = Image.new('L', (N, N)); d = ImageDraw.Draw(k); q = np.random.default_rng(seed)
    for _ in range(n):
        x, y = q.uniform(0, N, 2)
        if where is not None and q.random() > where[int(y), int(x)]: continue
        r = q.uniform(r0, r1); d.ellipse((x - r, y - r * q.uniform(.6, 1), x + r, y + r), fill=255)
    return L(pic, col, ndimage.gaussian_filter(np.array(k) / 255., .6) * a)
def lines(pic, n, col, l0, l1, w, seed, ang=(0, 6.28), where=None, a=.9):
    k = Image.new('L', (N, N)); d = ImageDraw.Draw(k); q = np.random.default_rng(seed)
    for _ in range(n):
        x, y = q.uniform(0, N, 2)
        if where is not None and q.random() > where[int(y), int(x)]: continue
        t = q.uniform(*ang); l = q.uniform(l0, l1); b = q.normal(0, .25); pts = [(x, y)]
        for _ in range(5): x += math.cos(t) * l / 5; y += math.sin(t) * l / 5; t += b; pts.append((x, y))
        d.line(pts, fill=255, width=w)
    return L(pic, col, ndimage.gaussian_filter(np.array(k) / 255., .6) * a)
# ---- eight skins of 512: a = bialy | crust / fried dough | cheesecake;  b = beef and sauce | salami and cheese / greens and vegetables | pork, pita, crumb, paper
well = smooth(.52, .34, RR + .10 * (ns(6, 1) - .5)); bi = L(flat_(214, 160, 92), C(168, 104, 48), smooth(.35, .75, ns(7, 2)) * .8); bi = L(bi, C(120, 66, 28), smooth(.62, .82, ns(9, 3) * .6 + .4 * smooth(.35, .8, RR)) * .5); bi = L(bi, C(240, 226, 200), smooth(.50, .74, ns(30, 4) * .5 + ns(6, 5) * .5) * .62 * smooth(.3, .55, RR)); bi = L(bi, C(196, 150, 92), well); bi = lines(bi, 420, C(176, 122, 62), 14, 30, 9, 6, where=well); bi = lines(bi, 240, C(120, 70, 32), 10, 24, 7, 7, where=well); bi = lines(bi, 200, C(222, 184, 120), 10, 22, 6, 46, where=well); bi = dots(bi, 260, C(34, 30, 34), 1.5, 2.6, 8, where=well)
cr = L(flat_(206, 142, 74), C(164, 94, 40), smooth(.35, .7, ns(6, 10))); cr = L(cr, C(232, 184, 118), smooth(.6, .85, ns(24, 11)) * .4); cr *= (1 - .10 * smooth(.7, .85, ns(90, 12, 2)))[..., None]; slash = np.exp(-((((U * 3 + V_ * 1.2) % 1) - .5) / .10) ** 2) * smooth(.15, .3, V_) * smooth(.85, .7, V_); cr = L(cr, C(236, 204, 148), slash * .75)
fr = L(flat_(222, 162, 78), C(180, 108, 40), smooth(.3, .7, ns(7, 13))); fr = L(fr, C(150, 84, 30), smooth(.55, .85, ns(5, 15)) * .55); fr = dots(fr, 130, C(238, 192, 116), 3, 9, 14, a=.55); fr = dots(fr, 90, C(144, 78, 28), 1.5, 4, 47, a=.6); fr *= (.94 + .12 * ns(70, 48, 2))[..., None]
ch = L(flat_(246, 230, 188), C(238, 214, 160), ns(5, 16)); topb = smooth(.66, .70, V_); ch = L(ch, L(flat_(206, 140, 66), C(150, 84, 32), smooth(.4, .8, ns(6, 17))), topb); ch = np.where((V_ < .13)[..., None], L(flat_(158, 104, 54), C(112, 68, 32), ns(60, 18, 2)), ch); ch *= (1 - .05 * smooth(.7, .8, ns(80, 19, 2)))[..., None]
be = L(flat_(132, 40, 18), C(166, 62, 26), smooth(.35, .7, ns(8, 20))); be = L(be, L(flat_(112, 70, 42), C(66, 38, 24), ns(44, 45)), smooth(.30, .44, ns(5, 21) * .65 + ns(40, 22) * .35)); be = L(be, C(214, 110, 50), smooth(.72, .84, ns(34, 23)) * .5); be = dots(be, 60, C(58, 84, 30), 1.5, 4, 24); mel = L(flat_(246, 226, 164), C(230, 182, 104), smooth(.45, .75, ns(14, 25))); mel = dots(mel, 220, C(164, 94, 38), 3, 9, 54, a=.75); mel = dots(mel, 90, C(112, 58, 24), 2, 5, 55, a=.7); mel = L(mel, C(204, 96, 48), smooth(.62, .76, ns(20, 56)) * .55); be = np.where((V_ > .80)[..., None], mel, be)
sal = L(flat_(164, 52, 48), C(126, 34, 34), ns(6, 26)); sal = dots(sal, 900, C(238, 212, 196), 2, 7, 27, a=.9); sal = dots(sal, 70, C(40, 26, 22), 2, 4, 28); sal = L(sal, C(92, 30, 30), smooth(.95, .99, np.maximum(abs(X), abs(Y)))); sal = np.where((V_ > .80)[..., None], L(flat_(244, 224, 168), C(234, 206, 140), ns(8, 29)), sal)
gr = L(flat_(150, 186, 84), C(86, 134, 48), smooth(.3, .8, ns(6, 30))); gr = lines(gr, 50, C(206, 220, 150), 40, 120, 3, 31, a=.6); gr = np.where((U > .5)[..., None], L(flat_(200, 52, 34), C(224, 92, 60), smooth(.5, .8, ns(18, 32))), gr); gr = np.where(((U > .5) & (V_ > .5))[..., None], L(flat_(242, 236, 236), C(176, 116, 156), np.clip(smooth(.545, .50, V_) + smooth(.955, 1., V_), 0, 1) * .8), gr); gr = np.where(((U < .5) & (V_ > .75))[..., None], L(flat_(246, 246, 238), C(214, 224, 190), smooth(.6, .8, ns(40, 33)) * .7), gr)
pp = L(flat_(150, 92, 54), C(96, 52, 28), smooth(.35, .7, ns(9, 34))); pp = L(pp, C(52, 28, 16), smooth(.66, .82, ns(12, 35)) * .8); pp = L(pp, C(204, 150, 104), smooth(.68, .85, ns(38, 36)) * .5); pi_ = L(flat_(236, 206, 156), C(214, 172, 110), smooth(.4, .8, ns(9, 37))); pi_ = L(pi_, C(150, 90, 44), smooth(.68, .80, ns(11, 38)) * .8); cb = L(flat_(246, 232, 200), C(224, 198, 150), smooth(.5, .8, ns(44, 39))); pa = flat_(238, 236, 226) * (.97 + .05 * ns(40, 40))[..., None]; X4, Y4 = (U * 2) % 1 - .5, (V_ * 2) % 1 - .5; gs = smooth(.50, .66, ns(14, 52) * .6 + .5 * np.exp(-((X4 / .30) ** 2 + (Y4 / .24) ** 2))); pa = L(pa, C(206, 192, 158), gs * .75); pa = dots(pa, 60, C(198, 180, 140), 2, 7, 53, a=.6)
pp = np.where((U > .5)[..., None], pi_, pp); pp = np.where(((U < .5) & (V_ > .5))[..., None], cb, pp); pp = np.where(((U > .5) & (V_ > .5))[..., None], pa, pp)
A = np.zeros((1024, 1024, 3)); A[:512, :512] = bi; A[:512, 512:] = cr; A[512:, :512] = fr; A[512:, 512:] = ch; save_png(f'{out}/city_a.png', A); B = np.zeros((1024, 1024, 3)); B[:512, :512] = be; B[:512, 512:] = sal; B[512:, :512] = gr; B[512:, 512:] = pp; save_png(f'{out}/city_b.png', B)
# egg cream: the drink seen through a fluted glass, thick clear foot, seltzer foam; the straw's stripe beside it
z = V_; eg = L(flat_(158, 108, 72), C(186, 138, 100), smooth(.15, .8, z)); eg = L(eg, C(224, 192, 158), smooth(.66, .74, z + .02 * (ns(20, 41) - .5))); eg = L(eg, C(250, 244, 232), smooth(.74, .79, z + .02 * (ns(20, 42) - .5))); eg = dots(eg, 500, C(226, 206, 180), 1, 3, 43, where=smooth(.45, .75, z) * .6); foot_ = L(L(flat_(204, 206, 200), C(168, 160, 148), smooth(.7, 1., abs(np.sin(U * math.pi * 12))) * .5), C(248, 250, 248), np.exp(-((z - .135) / .010) ** 2) * .8 + np.exp(-((z - .095) / .006) ** 2) * .5); foot_ = L(foot_, C(96, 70, 54), np.exp(-((z - .172) / .012) ** 2) * .75); eg = L(eg, foot_, smooth(.190, .176, z)); eg *= (1 - .16 * smooth(.6, 1, abs(np.sin(U * math.pi * 12))) * smooth(.17, .20, z) * smooth(.80, .77, z))[..., None]; eg = dots(eg, 700, C(236, 226, 208), 1, 4, 44, where=(z > .8) * 1.); stw = (V_ < .06); eg = np.where((stw & (U < .3))[..., None], np.where(((U * 40 + V_ * 60) % 1 < .4)[..., None], C(196, 40, 36), C(248, 246, 240)), eg); save_png(f'{out}/city_glass.png', eg)
# ---- shapes
def grid(P, uv, name):
    P = np.asarray(P, float); a, b = P.shape[:2]; F = [(i * b + j, (i + 1) * b + j, (i + 1) * b + j + 1, i * b + j + 1) for i in range(a - 1) for j in range(b - 1)]; return new_mesh(name, P.reshape(-1, 3), F, np.asarray(uv, float).reshape(-1, 2))
def outward(o, c=None):
    V = co(o); c = V.mean(0) if c is None else np.array(c); n = np.array([p.normal[:] for p in o.data.polygons]); m = np.array([p.center[:] for p in o.data.polygons]); [o.data.flip_normals() if (n * (m - c)).sum() < 0 else 0]; return o
def upward(o): [o.data.flip_normals() if sum(p.normal.z * p.area for p in o.data.polygons) < 0 else 0]; return o
def box(u0, v0, du, dv): return lambda a, b: np.stack(np.broadcast_arrays(u0 + du * (.03 + .94 * np.clip(a, 0, 1)), v0 + dv * (.03 + .94 * np.clip(b, 0, 1))), -1)
BIALY, CRUST, FRIED, CAKE = box(0, 0, .5, .5), box(.5, 0, .5, .5), box(0, .5, .5, .5), box(.5, .5, .5, .5); SAUCE, MELT, SALAMI, PROV = box(0, 0, .5, .39), box(0, .41, .5, .09), box(.5, 0, .5, .39), box(.5, .41, .5, .09); LEAF, CREAM, TOM, ONION = box(0, .5, .25, .36), box(0, .885, .25, .11), box(.25, .5, .25, .25), box(.25, .75, .25, .25); PORK, PITA, CRUMB, PAPER = box(.5, .5, .25, .25), box(.75, .5, .25, .25), box(.5, .75, .25, .25), box(.75, .75, .25, .25)
def spun(o, at=(0, 0, 0), rot=0, tilt=0, roll=0):
    from mathutils import Euler; m = np.array(Euler((roll, tilt, rot)).to_matrix()); set_co(o, co(o) @ m.T + np.array(at)); return o
def paper(sx, sy, k, seed, lift=.0022):
    n = [12, 5, 2][k]; r = np.random.default_rng(seed); ph = r.uniform(0, 6.28, 5); a, b = np.meshgrid(np.linspace(-1, 1, n + 1), np.linspace(-1, 1, n + 1), indexing='ij'); e = np.maximum(abs(a), abs(b)); z = .0014 + .45 * lift * (np.sin(a * 3 + ph[0] + b) * np.sin(b * 2.6 + ph[1]) * .5 + .5) * e ** 2 + .0025 * np.clip(e - .75, 0, 1) * (1 + np.sin(a * 4 + ph[2] + b * 3)); return upward(grid(np.stack([a * sx / 2 + .004 * np.sin(b * 2 + ph[3]), b * sy / 2 + .004 * np.sin(a * 2 + ph[4]), z], -1), PAPER((a + 1) / 2, (b + 1) / 2), 'paper'))
def dome(rx, ry, rings, seg, zf, uv, name='dome', wob=0, seed=1):
    """a closed low loaf: top zf(q, angle), flat below"""
    r = np.random.default_rng(seed); ph = r.uniform(0, 6.28, 4); P, T = [], []; an = np.linspace(0, 2 * math.pi, seg + 1)
    for q in np.linspace(0, 1, rings + 1): w = 1 + wob * (np.sin(an * 2 + ph[0]) + .6 * np.sin(an * 3 + ph[1]) + .4 * np.sin(an * 5 + ph[2])); x, y = rx * q * w * np.cos(an), ry * q * w * np.sin(an); P.append(np.stack([x, y, zf(q, an) + 0 * an], -1)); T.append(uv(.5 + .5 * q * np.cos(an), .5 + .5 * q * np.sin(an)))
    P.append(P[-1] * [.90, .90, 0]); T.append(T[-1]); o = grid(P, T, name); weld(o, 1e-5); return outward(o)
def ball(r, a, b, uv, seed, sq=(1, 1, 1), rough=.06, name='ball'):
    q = np.random.default_rng(seed); ph = q.uniform(0, 6.28, 6); u0, v0 = q.uniform(0, .4, 2); th, an = np.meshgrid(np.linspace(0, math.pi, a + 1), np.linspace(0, 2 * math.pi, b + 1), indexing='ij'); w = r * (1 + rough * (np.sin(an * 3 + ph[0]) * np.sin(th * 3 + ph[1]) + .6 * np.sin(an * 5 + ph[2] + th * 4) * np.sin(th) ** 2)); w[:, -1] = w[:, 0]; P = np.stack([w * np.sin(th) * np.cos(an) * sq[0], w * np.sin(th) * np.sin(an) * sq[1], w * np.cos(th) * sq[2]], -1); P = np.stack([P[..., 2] / sq[2] * sq[0], P[..., 1], P[..., 0] / sq[0] * sq[2]], -1); o = grid(P, uv(u0 + .55 * abs(an / math.pi - 1), v0 + .55 * th / math.pi), name); weld(o, 1e-5); return outward(o)
def trough(L_, r, t, m, n, open_, uvo, uvi, seed, taper=.35, flat=.75):
    """a roll or pita folded round its filling: open above by `open_` radians each side; outside, lip, inside"""
    q = np.random.default_rng(seed); ph = q.uniform(0, 6.28, 4); P, T = [], []; xs = np.linspace(-1, 1, m + 1) if m < 5 else np.sin(np.linspace(-math.pi / 2, math.pi / 2, m + 1))
    for x in xs:
        s = max(.10, (1 - abs(x) ** 5)) ** .5 * (1 - taper * .3 * abs(x)); ao = np.linspace(open_, 2 * math.pi - open_, n + 1); row, tr = [], []
        for rad, uvq, rev in ((r, uvo, 0), (r - t, uvi, 1)):
            a = ao[::-1] if rev else ao; k = rad * s * (1 + .035 * np.sin(a * 3 + ph[0] + x * 4) + .03 * math.sin(x * 7 + ph[1])); row.append(np.stack([np.full(n + 1, x * L_ / 2 * (1 - (.03 if rev else 0))), k * np.sin(a), k * np.cos(a) * flat], -1)); tr.append(uvq(np.full(n + 1, x * .5 + .5), (a - open_) / (2 * math.pi - 2 * open_)))
        P.append(np.concatenate(row)); T.append(np.concatenate(tr))
    o = grid(P, T, 'roll'); nz = np.array([p.normal[:] for p in o.data.polygons]); c = np.array([p.center[:] for p in o.data.polygons]); w = np.arange(len(c)) % (2 * n + 1) < n; [o.data.flip_normals() if (nz[w, 1:] * c[w, 1:]).sum() < 0 else 0]; return o
def on_floor(o, z=0): v = co(o); v[:, 2] += z - v[:, 2].min(); set_co(o, v); return o
def ribbon(l, w, n, uv, seed, amp=.003, curl=0., name='ribbon'):
    q = np.random.default_rng(seed); ph = q.uniform(0, 6.28, 3); a = np.linspace(-1, 1, n + 1); b = np.linspace(-1, 1, 3); A_, B_ = np.meshgrid(a, b, indexing='ij'); return grid(np.stack([A_ * l / 2, B_ * w / 2 * (1 - .3 * A_ ** 4) + curl * A_ ** 2, amp * np.sin(A_ * 6 + ph[0] + B_) + .0012 * np.sin(A_ * 11 + ph[1])], -1), uv(A_ * .5 + .5, B_ * .5 + .5), name)
def thick(o, t):
    md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = t; md.offset = 0; me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.clear(); o.data = me; me.shade_smooth(); return o
Rp = .0790; PL = [(r * Rp / .1232, z * .72) for r, z in RESTAURANT]; TA, TB, TG = (0, 0, .5), (0, .5, .5), (.5, .25, .25); BS = dict(bialy=(.5, 0, .125), cheesecake=(.625, 0, .125))
pk = lambda k, *v: v[min(k, len(v) - 1)]
def bialy(k):
    b = dome(.052, .050, pk(k, 14, 6, 3), pk(k, 40, 16, 8), lambda q, a: .0070 + .0165 * np.sqrt(np.clip(1 - ((q - .66) / .345) ** 2, 0, 1)) * smooth(.18, .58, q) + .0045 * (1 - smooth(0, .5, q)) + .0012 * np.sin(a * 3 + q * 9) * q, BIALY, wob=.018, seed=3); spun(b, (-.006, .004, float(plate_z(.02, PL)) - .001)); r = [(b, TA, .22, .12)]
    pat = dome(.0135, .0125, pk(k, 4, 2, 1), pk(k, 12, 8, 4), lambda q, a: .0055 * np.clip(1 - q ** 8, 0, 1) + .0008, PROV, wob=.02, seed=5); r.append((spun(pat, (.050, -.026, float(plate_z(.055, PL)) + .0004), .5), TB, .80, .6)); return r, 'plate'
def cheesecake(k):
    H, L_, half = .046, .098, .30; nx, ny, nz_ = pk(k, 12, 4, 2), pk(k, 10, 4, 2), pk(k, 6, 2, 1); wob = lambda x, y: .0010 * math.sin(x * 90) * math.sin(y * 120 + 1); r = []; tip = -L_ * .52; w = lambda t: math.tan(half) * (t * L_ + .002)
    Pt = [[(tip + t * L_ - (.0035 * (1 - abs(s))) * 0 + .006 * (1 - s * s) * (t > .99), s * w(t), H + wob(t * L_, s * w(t)) - .0025 * smooth(.12, 0, t) - .0012 * abs(s) ** 6) for s in np.linspace(-1, 1, ny + 1)] for t in np.linspace(0, 1, nx + 1)]; T = [[CAKE(t, .76 + .22 * (s * .5 + .5)) for s in np.linspace(-1, 1, ny + 1)] for t in np.linspace(0, 1, nx + 1)]; r.append(upward(grid(Pt, T, 'top')))
    edge = [(p[0][0], p[0][1]) for p in Pt] ; loop = [tuple(Pt[i][0]) for i in range(nx + 1)] + [tuple(Pt[nx][j]) for j in range(1, ny + 1)] + [tuple(Pt[i][ny]) for i in range(nx - 1, -1, -1)]; rows, tr = [], []
    for q in np.linspace(0, 1, nz_ + 1):
        rows.append([(x * (1 - 0) + 0, y * (1 + .02 * math.sin(math.pi * q)) + .0009 * math.sin(x * 160 + q * 8) * math.sin(math.pi * q), z * q) for x, y, z in loop]); tr.append([CAKE(((x - tip) / L_ if j <= nx or j >= nx + ny else .2 + .6 * (j - nx) / ny), (.66 * q) if not (nx < j < nx + ny) else (.09 if q < .55 else .09 + .55 * q)) for j, (x, y, z) in enumerate(loop)])
    r.append(outward(grid(rows, tr, 'side'), (0, 0, H / 2))); m = float(plate_z(.02, PL)) - .0006; return [(spun(o, (.008, .004, m), 2.2), TA, w_, .55) for o, w_ in zip(r, (.55, .42))], 'plate'
def egg_cream(k):
    sg = pk(k, 48, 18, 8); O = [(.0, .0), (.0295, .0), (.0305, .004), (.0270, .012), (.0262, .018), (.0300, .050), (.0350, .100), (.0385, .138), (.0392, .1445)]; O = O if k < 2 else [O[i] for i in (1, 4, 8)]; an = np.linspace(0, 2 * math.pi, sg + 1); P, T = [], []
    for rr, z in O: fl = 1 - .022 * (abs(np.sin(an * 6)) ** 1.5) * (.02 < z < .12); P.append(np.stack([rr * fl * np.cos(an), rr * fl * np.sin(an), np.full(sg + 1, z)], -1)); T.append(np.stack([.02 + .96 * np.linspace(0, 1, sg + 1), np.full(sg + 1, .075 + z / .1445 * .74)], -1))
    o = grid(P, T, 'glass'); weld(o, 1e-5); r = [(outward(o), TG, .97, .15)]; an = an[:-1]; R_ = .0385; rg = pk(k, 5, 2, 1); V, UU = [(0, 0, .1555)], [(.5, .91)]
    for i in range(1, rg + 1): q = i / rg; V += [(R_ * q * math.cos(a), R_ * q * math.sin(a), .1445 + .0110 * (1 - q ** 2.6) + .0012 * math.sin(a * 5 + q * 7) * (1 - q)) for a in an]; UU += [(.5 + .40 * q * math.cos(a), .91 + .07 * q * math.sin(a)) for a in an]
    F = [(0, 1 + j, 1 + (j + 1) % sg) for j in range(sg)] + [(1 + (i - 1) * sg + j, 1 + i * sg + j, 1 + i * sg + (j + 1) % sg, 1 + (i - 1) * sg + (j + 1) % sg) for i in range(1, rg) for j in range(sg)]; r.append((upward(new_mesh('foam', V, F, UU)), TG, .35, .8)); b = pk(k, 8, 5, 3); a_ = np.linspace(0, 2 * math.pi, b + 1); P = [np.stack([x + .0030 * np.cos(a_), .008 + .0030 * np.sin(a_), np.full(b + 1, z)], -1) for x, z in ((.012, .148), (.030, .205))]; r.append((outward(grid(P, [np.stack([np.linspace(.02, .28, b + 1), np.full(b + 1, v)], -1) for v in (.01, .05)], 'straw'), (.021, .008, .176)), TG, .4, .2)); return r, None
def wedge(l, r, k):
    n = pk(k, 8, 4, 3); an = np.linspace(-1.15, 1.15, pk(k, 6, 3, 2) + 1); P, T = [], []
    for t in np.linspace(-1, 1, n + 1): s = max(.05, 1 - t * t) ** .5; ring = [(t * l / 2, r * s * math.sin(a), r * s * math.cos(a) - r * .45 * (1 - s)) for a in an]; P.append([(t * l / 2, 0, -r * .35 * s)] + ring + [(t * l / 2, 0, -r * .35 * s)]); T.append([TOM(.5, .5)] + [TOM(.1 + .3 * (a + 1.2), .5 + .4 * t) for a in an] + [TOM(.5, .5)])
    return outward(grid(P, T, 'tomato'))
def chunks(n, uv, r0, r1, xs, zf, seed, k, w=.022, sq=(1.15, .85, .8)):
    q = np.random.default_rng(seed); o = []
    for i in range(n): x = -xs + 2 * xs * (i + .5) / n + q.normal(0, .003); y = q.uniform(-w, w); o.append(spun(ball(q.uniform(r0, r1), pk(k, 6, 3, 2), pk(k, 8, 5, 4), uv, seed + i, sq, .10), (x, y, zf(x, y) + q.uniform(-.002, .004)), q.uniform(0, 6), q.uniform(-.5, .5)))
    return o
def souvlaki(k):
    r = [(paper(.25, .19, k, 61), TB, .25, .3)]; t = trough(.175, .036, .0055, pk(k, 16, 6, 3), pk(k, 18, 8, 4), .95, PITA, PITA, 62, .2, .92); on_floor(t, .003); r.append((t, TB, .18, .25)); c = .036; bot = lambda x, y: .046 - .25 * abs(y)
    r += [(o, TB, .62, .12) for o in chunks(pk(k, 15, 8, 4), PORK, .0095, .0145, .074, bot, 63, k, .016)]; q = np.random.default_rng(64)
    r += [(spun(wedge(.026, .0095, k), (x, y, .056), q.uniform(-.6, .6), .3), TB, .92, .4) for i, (x, y) in enumerate(((-.055, .012), (-.012, -.014), (.030, .013), (.062, -.008))[:pk(k, 4, 2, 0)])]
    def sliver(x, y, rot, ln, seed):
        t = np.linspace(-1, 1, 9); w = .0017 * np.sqrt(np.clip(1.02 - t ** 2, 0, 1)); bow = ln * .16 * (1 - t ** 2); z = .0555 + .0035 * (1 - t ** 2) - .25 * abs(y + ln / 2 * t * math.sin(rot)) - .004 * t ** 4; o = grid([[(a * ln / 2, b + s_ * c, zz + (.0008 if s_ == 0 else 0)) for s_ in (-1, 0, 1)] for a, b, c, zz in zip(t, bow, w, z)], [[ONION(a * .5 + .5, .5 + .5 * s_) for s_ in (-1, 0, 1)] for a in t], 'onion'); return thick(upward(spun(o, (x, y, 0), rot)), .0009)
    r += [(sliver(-.066 + .0165 * i, q.uniform(-.010, .010), q.uniform(-.7, .7) + (math.pi if i % 2 else 0), q.uniform(.026, .040), i), TB, .85, .6) for i in range(pk(k, 9, 0))]
    r += [(dome(rx, ry, pk(k, 4, 2, 1), pk(k, 14, 8, 5), lambda s, a: .0045 * (1 - s ** 3) + .0004, CREAM, wob=.07, seed=90 + i), TB, .90, .6) for i, (rx, ry) in enumerate(((.022, .010), (.017, .009), (.014, .008))[:pk(k, 3, 2, 1)])]; [spun(o[0], (x, y, .0575), a) for o, (x, y, a) in zip(r[-pk(k, 3, 2, 1):], ((-.036, -.002, .4), (.012, .004, -.3), (.050, .002, .6)))]; return turned(r, .55), 'counter'
def turned(r, a): [spun(o[0], (0, 0, 0), a) for o in r[1:]]; return r          # the paper lies square, the food across it
def hero_meatball(k):
    r = [(paper(.31, .19, k, 101), TB, .25, .3)]; t = trough(.245, .044, .014, pk(k, 18, 7, 3), pk(k, 20, 9, 4), .92, CRUST, CRUMB, 102, .3, .80); on_floor(t, .003); r += split_roll(t); r += [(spun(ball(.0225, pk(k, 9, 5, 3), pk(k, 14, 7, 5), SAUCE, 110 + i, (1, 1, .92), .05), (x, .002 * (-1) ** i, .0455), i), TB, .88, .15) for i, x in enumerate((-.078, -.027, .025, .077))]
    sau = grid(*(lambda a, b: (np.stack([a * .108, b * .0335 * np.sqrt(np.clip(1.02 - a ** 6, .02, 1)), .0465 + .0025 * np.sin(a * 14 + b * 3) + .0055 * b * b], -1), SAUCE(a * .5 + .5, b * .5 + .5)))(*np.meshgrid(np.linspace(-1, 1, pk(k, 18, 8, 3)), np.linspace(-1, 1, pk(k, 8, 4, 2)), indexing='ij')), 'sauce'); r.append((upward(sau), TB, .93, .15))
    if k < 2: r += [(spun(run_(.056, k, 121), (-.003, 0, 0)), TB, .78, .5)]
    return turned(r, .35), 'counter'
def melt(rx, ry, k, seed):
    return upward(sheet(rx, ry, pk(k, 10, 5), pk(k, 24, 10), seed))
def run_(hl, k, seed):
    """melted cheese along the whole roll: over the meatballs, across the lip, in tongues down the crust"""
    q = np.random.default_rng(seed); ph = q.uniform(0, 6.28, 6); a, b = pk(k, 34, 14), pk(k, 18, 8); P, T = [], []
    for x in np.linspace(-1, 1, a + 1):
        e = np.clip(1 - abs(x) ** 3.2, 0, 1) ** .6; row, tr = [], []
        for s_ in np.linspace(-1, 1, b + 1):
            tong = .009 + .027 * sum(h_ * math.exp(-((x - c_) / w_) ** 2) for c_, w_, h_ in (((-.42, .17, 1.), (.30, .20, .75)) if s_ > 0 else ((-.55, .15, .55), (.02, .20, .95), (.58, .13, .6)))); d = abs(s_) * (.034 + tong * e) * (.12 + .88 * e); y = min(d, .036) + max(0, d - .036) * .16; over = max([.0455 + .92 * math.sqrt(max(0, .0232 ** 2 - (x * hl - .003 - c) ** 2 - (math.copysign(y, s_) - q_ * .002) ** 2)) if (x * hl - .003 - c) ** 2 + (math.copysign(y, s_) - q_ * .002) ** 2 < .0232 ** 2 else 0 for c, q_ in ((-.078, 1), (-.027, -1), (.025, 1), (.077, -1))]); z = max(over + .0009, .0530 + .0075 * smooth(.016, .034, d)) - max(0, d - .037) * .97; row.append((x * hl, math.copysign(y + (.0022 if d > .034 else 0), s_), z + .0008 * math.sin(x * 14 + s_ * 3))); tr.append(MELT(x * .5 + .5, s_ * .5 + .5))
        P.append(row); T.append(tr)
    return thick(upward(grid(P, T, 'cheese')), .0010) if k == 0 else upward(grid(P, T, 'cheese'))
def sheet(rx, ry, a, b, seed):
    q = np.random.default_rng(seed); ph = q.uniform(0, 6.28, 3); an = np.linspace(0, 2 * math.pi, b + 1); P, T = [], []
    for s in np.linspace(0, 1, a + 1): w = 1 + (.12 * np.sin(an * 3 + ph[0]) + .08 * np.sin(an * 5 + ph[1])) * s; P.append(np.stack([rx * s * w * np.cos(an), ry * s * w * np.sin(an), .0030 - .0200 * s ** 2.6 * (1 + .25 * np.sin(an * 4 + ph[2]))], -1)); T.append(MELT(.5 + .5 * s * np.cos(an), .5 + .5 * s * np.sin(an)))
    o = grid(P, T, 'cheese'); weld(o, 1e-5); return o
SOAK = L(flat_(238, 214, 170), C(196, 92, 44), smooth(.16, .34, np.minimum(V_, 1 - V_) + .16 * (ns(9, 49) - .5))); SOAK = L(SOAK, C(150, 44, 18), smooth(.30, .46, np.minimum(V_, 1 - V_) + .20 * (ns(12, 50) - .5)) * .85); save_png(f'{out}/city_soak.png', L(SOAK, C(224, 150, 90), smooth(.70, .85, ns(40, 51)) * .3))
def split_roll(o):
    """outside is crust (first picture), inside crumb (second): two pieces of one roll"""
    u = uvs(o); li = loops(o); me = o.data; b = len(co(o)); crumb = np.zeros(len(me.polygons), bool); crumb[:] = [u[list(p.loop_indices), 1].mean() > .70 and u[list(p.loop_indices), 0].mean() < .78 and u[list(p.loop_indices), 1].min() > .5 for p in me.polygons]; r = []
    for want, tile, w in ((False, TA, .18), (True, (.5, .5, .25), .45)):
        V = co(o); F, UV, P = [], [], []
        for p, c in zip(me.polygons, crumb):
            if c != want: continue
            q = list(p.vertices); base = len(P); P += V[q].tolist(); UV += u[list(p.loop_indices)].tolist(); F.append(tuple(range(base, base + len(q))))
        if want: UV = [((u_ - .5) * 4, (v_ - .75) * 4) for u_, v_ in UV]
        if F: n_ = new_mesh('roll', P, F, UV); weld(n_, 1e-6); r.append((n_, tile, w, .15))
    return r
def half_roll(L_, w, h, m, n, seed, top):
    """upper or lower half of a long roll: crust dome over a flat crumb face"""
    q = np.random.default_rng(seed); ph = q.uniform(0, 6.28, 3); P, T = [], []
    for x in (np.sin(np.linspace(-math.pi / 2, math.pi / 2, m + 1)) if m > 4 else np.linspace(-1, 1, m + 1)): s = max(.06, 1 - abs(x) ** 4.5) ** .5; a = np.linspace(0, math.pi, n + 1); P.append(np.stack([np.full(n + 1, x * L_ / 2), w / 2 * s * np.cos(a) * (1 + .02 * math.sin(x * 9 + ph[0])), h * s ** .8 * np.sin(a) ** .8 * (1 + .04 * np.sin(x * 6 + ph[1] + a)) * (1 if top else -1)], -1)); T.append(CRUST(np.full(n + 1, x * .5 + .5), a / math.pi))
    o = outward(grid(P, T, 'crust')); f = grid([[(p[0][0] * .995, p[0][1] * t, 0) for t in (1, 0, -1)] for p in P], [[CRUMB(p[0][0] / L_ + .5, .5 + .5 * t) for t in (1, 0, -1)] for p in P], 'crumb'); f = upward(f); [f.data.flip_normals() if top else 0]; return [(o, TA, .18, .12), (f, TB, .06, .2)]
def hero_salami(k):
    r = [(paper(.31, .19, k, 131), TB, .25, .3)]; q = np.random.default_rng(132); m, n = pk(k, 16, 6, 3), pk(k, 12, 6, 3); lo = half_roll(.235, .078, .024, m, n, 133, False); hi_ = half_roll(.235, .080, .030, m, n, 134, True); [spun(o[0], (0, 0, .0275)) for o in lo]; [spun(o[0], (0, -.002, .0505), 0, 0, .10) for o in hi_]; r += lo + hi_
    for lay, (cnt, uv, z, rad, tl, wt) in enumerate(((7, PROV, .0305, .036, TB, .55), (9, SALAMI, .0350, .036, TB, .72), (9, SALAMI, .0400, .037, TB, .72))[:pk(k, 3, 3, 2)]):
        cnt = pk(k, cnt, cnt // 2 + 1, 3)
        for i in range(cnt): x = -.092 + .184 * i / (cnt - 1); o = disc(rad * q.uniform(.95, 1.06), pk(k, 3, 2, 1), pk(k, 18, 9, 6), uv, 140 + lay * 20 + i, .0035); spun(o, (x, (-.013 if (i + lay) % 2 else .011), z + i * .0002), q.uniform(0, 6), q.normal(0, .05)); r.append((o, tl, wt, .3))
    for s_ in ((-1, 1) if k < 2 else ()): lf = ribbon(.215, .030, pk(k, 30, 10), LEAF, 190 + s_, .0032, 0); r.append((spun(upward(lf), (0, s_ * .033, .0445), 0 if s_ > 0 else math.pi, 0, -.15 * s_ * 0), TB, .80, .6))
    return turned(r, -.30), 'counter'
def disc(rad, a, b, uv, seed, amp):
    q = np.random.default_rng(seed); ph = q.uniform(0, 6.28, 2); an = np.linspace(0, 2 * math.pi, b + 1); P = [np.stack([rad * s * np.cos(an), rad * s * np.sin(an), amp * s ** 2 * np.sin(an * 3 + ph[0]) + .0015 * s * np.sin(an * 2 + ph[1])], -1) for s in np.linspace(0, 1, a + 1)]; o = grid(P, [uv(.5 + .5 * s * np.cos(an), .5 + .5 * s * np.sin(an)) for s in np.linspace(0, 1, a + 1)], 'slice'); weld(o, 1e-5); upward(o); return thick(o, .0014) if a > 2 else o
def pastelillo(k, seed):
    """a half moon, fat in the middle, its edge pressed with a fork"""
    m, n = pk(k, 14, 6, 3), pk(k, 44, 16, 8); q_ = np.random.default_rng(seed); ph = q_.uniform(0, 6.28, 4); P, T = [], []; Rr = .070
    for s in np.linspace(0, 1, m + 1):
        row, tr = [], []
        for a in np.linspace(0, math.pi, n + 1): rad = Rr * s; x, y = rad * math.cos(a), rad * math.sin(a) * .98 - .5 * Rr + .0; ed = min(1 - s, math.sin(a) * s * .9 + (1 - s) * 0 + .0) if s > 0 else 0; belly = smooth(.10, .55, ed) ; crimp = smooth(.17, .10, 1 - s) * smooth(.0, .06, math.sin(a)); z = .0040 + .0235 * belly ** .75 + .0012 * math.sin(a * 46) * crimp + (.0016 * math.sin(x * 190 + ph[0]) * math.sin(y * 170 + ph[1]) + .0010 * math.sin(x * 420 + ph[2])) * belly; row.append((x, y, z)); tr.append(FRIED(.5 + x / Rr * .48, .06 + s * math.sin(a) * .88))
        P.append(row); T.append(tr)
    o = upward(grid(P, T, 'pastel')); e = grid([P[-1], [(p[0], p[1], .0012) for p in P[-1]]], [T[-1], T[-1]], 'edge'); outward(e, (0, -.0, .004)); b = grid([[P[i][0] for i in range(m, -1, -1)] + [P[i][-1] for i in range(1, m + 1)], [(p[0], p[1], .0012) for p in [P[i][0] for i in range(m, -1, -1)] + [P[i][-1] for i in range(1, m + 1)]]], [[T[i][0] for i in range(m, -1, -1)] + [T[i][-1] for i in range(1, m + 1)]] * 2, 'fold'); outward(b, (0, 0.02, .004)); return [o, e, b]
def pastelillos(k):
    r = [(paper(.24, .20, k, 151), TB, .30, .3)]; a = pastelillo(k, 152); b = pastelillo(k, 153); r += [(spun(o, (-.014, -.022, .0014), .15), TA, .62, .12) for o in a]; r += [(spun(o, (.020, .036, .0100), .45, 0, -.24), TA, .62, .12) for o in b]; return r, 'counter'
def base_picture(name, tree, seed, grease):
    """a small plate or nothing: papers carry their stains in the vertex shade only"""
    pl = plate_picture(512, tree, [(.0690, .0708, (.10, .27, .19))], seed, [((.45, .27, .15), 30, .0009, -.01, -.02, .04)], R=Rp, prof=PL); save_png(f'{out}/plate_{name}.png', pl)
for name, fn in dict(bialy=bialy, cheesecake=cheesecake, egg_cream=egg_cream, souvlaki=souvlaki, hero_meatball=hero_meatball, hero_salami=hero_salami, pastelillos=pastelillos).items():
    res = []
    for k in range(3):
        it, on = fn(k); t = bvh([q[0] for q in it])
        if k == 0: tree0 = t; base_picture(name, t, 7, 0) if on == 'plate' else None
        parts = [arrays(o, tl, t, w, s) for o, tl, w, s in it]
        if on == 'plate': parts.append(arrays(plate([PL, [PL[i] for i in (0, 3, 5, 7, 9, 12, 15)], [PL[i] for i in (0, 3, 8, 14)]][k], pk(k, 44, 18, 10), Rp), BS[name], tree0, .95, 0))
        res.append(join(parts))
    ft = None
    if on == 'counter': pv = co(fn(2)[0][0][0]); hx, hz = abs(pv[:, 0]).max(), abs(pv[:, 1]).max(); e_ = .27 * (hz + .003) / 1.27; ft = [[0, 0, hx + .003 - e_, hz + .003 - e_]]          # a paper lies flat: its shade ends 3 mm past its edge
    write_dish(f'{out}/{name}.bin', name, res, 'city', dict(feet=ft) if ft else {})
