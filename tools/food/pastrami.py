"""
Hand-cut pastrami on seeded rye, piled high, a pickle beside it: served, one half with a bite out of it, crusts and scraps. The meat is our own; bread and
pickle as in sandwich.py.
"""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
import sandwich as S
from sandwich import *
# ---- the meat's picture: top half = a slice's face, then the long side of slices (fibers, fat seams), then the peppered bark
r = np.random.default_rng(38); a1, a2, a3 = noise(N, 5, 90), noise(N, 20, 91), noise(N, 80, 92); fib = noise(N, 64, 93, 2); fibv = ndimage.zoom(noise(128, 32, 94, 2), (N // 128, N // 128), order=1); st = lambda f, sd: ndimage.zoom(noise(256, 64, sd, 2)[:, :256 // f], (N // 256, N // 256 * f), order=1)[:N, :N]
meat = L(np.ones((N, N, 3)) * C(186, 104, 88), C(142, 68, 56), smooth(.30, .72, a1)); meat = L(meat, C(214, 142, 120), smooth(.52, .82, st(4, 95)) * .55); meat = L(meat, C(116, 62, 46), smooth(.55, .82, st(8, 96)) * .55); warp = a2 * 2.2 + a1 * 3; seam = np.exp(-((np.sin(V_ * 34 + warp * 3 + U * 5) - .94) / .10) ** 2) * smooth(.35, .6, a1); meat = L(meat, C(232, 196, 166), np.clip(seam * .85, 0, 1)); meat = L(meat, C(224, 178, 150), smooth(.74, .84, a2) * .5); meat *= (.93 + .14 * a3)[..., None]
ring_ = np.zeros((N, N)); v_ = (V_ - .5) / .25; edge_dark = smooth(.12, .0, v_) + smooth(.88, 1.0, v_); side = L(meat, meat * .66, np.clip(edge_dark, 0, 1) * .5); fat_ = smooth(.60, .72, noise(N, 12, 97, 4)) * smooth(.75, .45, abs(v_ - .5) * 2 + .3 * a2); side = L(side, C(238, 208, 178), fat_ * .85); side = L(side, C(128, 84, 62), smooth(.55, .75, noise(N, 8, 98)) * .5)
bk = L(np.ones((N, N, 3)) * C(46, 28, 22), C(84, 48, 32), smooth(.4, .75, a2)); im = Image.new('RGB', (N, N)); d = ImageDraw.Draw(im); mk = Image.new('L', (N, N)); dm = ImageDraw.Draw(mk)
for t in range(5200):
    x, y = r.uniform(0, N, 2); s_ = r.uniform(2.5, 7.5); n_ = 6; pts = [(x + s_ * r.uniform(.6, 1.1) * math.cos(6.28 * k / n_), y + s_ * r.uniform(.6, 1.1) * math.sin(6.28 * k / n_)) for k in range(n_)]; q_ = r.random(); c = (20, 16, 15) if q_ < .42 else (52, 34, 26) if q_ < .74 else (122, 92, 60) if q_ < .88 else (86, 38, 24); d.polygon(pts, fill=c); dm.polygon(pts, fill=int(r.uniform(150, 255)))
bark = L(bk, np.asarray(im, float) / 255., np.asarray(mk, float) / 255. * .9); pic_ = np.where((V_ < .5)[..., None], meat, np.where((V_ < .75)[..., None], side, bark)); must = L(np.ones((N, N, 3)) * C(204, 148, 36), C(168, 108, 22), smooth(.4, .8, a2)); must = L(must, C(74, 44, 20), smooth(.80, .88, a3) * .8); pic_ = np.where((V_ < .05)[..., None], must, pic_)          # a strip of brown mustard with its seeds, where no slice looks
save_png(f'{out}/pastrami_meat.png', pic_)
T_M = (0, .5, .5); LAY = 13; DZ = .0042; TOPB = BT + LAY * DZ - .0004
def folds(r, u, n, w0, w1):
    """n humps and hollows of random place, width and height round the outline: no beat to it, as sines have"""
    c, w, h = r.uniform(0, 6.28, n), r.uniform(w0, w1, n), r.normal(0, 1, n); d_ = np.abs((u[:, None] - c + math.pi) % (2 * math.pi) - math.pi); return (h * np.exp(-(d_ / w) ** 2)).sum(1)
def pile(k, seed):
    """slices one on another: each has its own outline, sags at its edge and hangs out where no knife went"""
    n, rows, layers = [(58, 2, 9), (15, 1, 4), (8, 1, 1)][k]; P, O, ln = S.ring(n); tdv = map_coordinates(td, [(P[:, 1] / TW + .5) * TN - .5, (P[:, 0] / TW + .5) * TN - .5], order=1); cutf = smooth(.0025, .0060, tdv); r = np.random.default_rng(seed); V, F, UV = [], [], []; u = np.arange(n) / n * 6.2832; H = LAY * DZ
    # every slice swells and pinches along its edge; together they always fill the sandwich, so they nest like folded meat
    hs = np.array([np.exp(r.normal(0, .30) + .50 * folds(r, u, 5, .35, 1.1) + .42 * folds(r, u, 9, .10, .30)) for _ in range(layers)]); hs = hs / hs.sum(0) * H; tops = BT + np.cumsum(hs, 0); bots = tops - hs
    for j in range(layers):
        ph = r.uniform(0, 6.28, 6); hang = .0035 + .0065 * r.random(); lo = np.sin(u * 2 + ph[0]) * .5 + np.sin(u * 5 + ph[1]) * .35 + np.sin(u * 9 + ph[2]) * .25; off = (1 - cutf) * (hang * (.25 + .75 * lo) + .0010) + cutf * (.0007 * folds(r, u, 14, .06, .16) + .0024 * (r.random() - .6) + .0011 * folds(r, u, 5, .3, .8)); mid = (tops[j] + bots[j]) / 2; th_ = hs[j] * .97; sag = -(1 - cutf) * np.clip(off, 0, 1) * .55; bark_ = (1 - cutf) * smooth(-.35, .15, np.sin(u + seed) + .4 * np.sin(u * 3 + ph[1])); row = r.uniform(0, 1); b0_ = len(V)
        prof = [(-.0120, .5)] + [(None, v) for v in np.linspace(1, 0, rows + 1)] + [(-.0120, .5)]          # in from the top, down the round edge, back in below
        for q_, (ins_, v) in enumerate(prof):
            for i in range(n + 1):
                k_ = i % n
                if ins_ is not None: p = P[k_] + O[k_] * (off[k_] + ins_); z = mid[k_] + th_[k_] * (.46 if q_ == 0 else -.46)
                else: round_ = math.sqrt(max(0, 1 - (2 * v - 1) ** 2)); p = P[k_] + O[k_] * (off[k_] - min(.0018, th_[k_] * .45) * (1 - round_)); z = mid[k_] + sag[k_] + th_[k_] * (v - .5)
                V.append((p[0], p[1], z)); uu = min(.98, i / n * ln / .16 * .62 + row * .3)
                if ins_ is not None: UV.append((uu, .06 + .30 * row))
                else: UV.append((uu, .76 + .22 * (.15 + .6 * v) + .02 * row if bark_[k_] > .5 else .512 + .226 * v))
        w = n + 1; F += [(b0_ + a * w + i, b0_ + a * w + i + 1, b0_ + (a + 1) * w + i + 1, b0_ + (a + 1) * w + i) for a in range(len(prof) - 1) for i in range(n)]
    o = new_mesh('meat', V, F, UV); W = co(o); vn = np.array([v.normal[:2] for v in o.data.vertices]); c = P.mean(0)
    if (vn * (W[:, :2] - c)).sum() < 0: o.data.flip_normals()
    return o
def mustard(k, seed):
    """what the top slice squeezed out along the cut: a bead that swells, runs down a little here and there, and stops"""
    n = [92, 26][k]; P, O, ln = S.ring(n); tdv = map_coordinates(td, [(P[:, 1] / TW + .5) * TN - .5, (P[:, 0] / TW + .5) * TN - .5], order=1); r = np.random.default_rng(seed + 50); u = np.arange(n) / n * 6.2832; m = smooth(-.25, .55, folds(r, u, 12, .10, .30)) * smooth(.004, .010, tdv); run = np.clip(folds(r, u, 16, .03, .07), 0, 1.6) * m; V, UV, F = [], [], []
    for i in range(n):
        for q_, (o_, z) in enumerate(((-.0030, .0004), (.0006 + .0034 * m[i], -.0014 - .0034 * run[i]), (.0002 + .0022 * min(run[i], 1), -.0034 * m[i] - .0078 * run[i] - .0006))): p = P[i] + O[i] * o_; V.append((p[0], p[1], TOPB + z)); UV.append((i / n * .9, .010 + .015 * q_))
    F = [(i * 3 + a, (i + 1) * 3 + a, (i + 1) * 3 + a + 1, i * 3 + a + 1) for i in range(n - 1) if max(m[i], m[i + 1]) > .12 for a in (0, 1)]
    o = new_mesh('mustard', V, F, UV); vn = np.array([q.normal for q in o.data.polygons]); c = np.array([O[p.vertices[0] // 3] for p in o.data.polygons])
    if (vn[:, :2] * c).sum() < 0: o.data.flip_normals()
    return o
def scraps(n, seed):
    """what fell out: short torn strips"""
    r = np.random.default_rng(seed); o = []
    for m in range(n):
        ln, wd = r.uniform(.012, .026), r.uniform(.006, .011); a = r.uniform(0, 6.28); q_ = r.uniform(.02, .06); cx, cy = q_ * math.cos(a), q_ * math.sin(a) - .012; rot = r.uniform(0, 6.28); V, UV = [], []; u0, v0 = r.uniform(.05, .7), r.uniform(.10, .35); p1 = r.uniform(0, 6)
        for i in range(8):
            for j in range(4): s_, t = i / 7 * 2 - 1, j / 3 * 2 - 1; x, y = s_ * ln / 2, t * wd / 2 * (1 - .35 * abs(s_) ** 3 + .15 * math.sin(s_ * 5 + p1)); X, Y = cx + x * math.cos(rot) - y * math.sin(rot), cy + x * math.sin(rot) + y * math.cos(rot); V.append((X, Y, float(plate_z(math.hypot(X, Y))) + .0030 + .0014 * math.sin(s_ * 4 + p1) * (1 + t * .3))); UV.append((u0 + x * 6, v0 + y * 6))
        ob = new_mesh('scrap', V, [(i * 4 + j, (i + 1) * 4 + j, (i + 1) * 4 + j + 1, i * 4 + j + 1) for i in range(7) for j in range(3)], UV); [ob.data.flip_normals() if sum(p.normal.z for p in ob.data.polygons) < 0 else 0]; md = ob.modifiers.new('s', 'SOLIDIFY'); md.thickness = .0030; md.offset = -1; me_ = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get())); ob.modifiers.clear(); ob.data = me_; me_.shade_smooth(); o.append(ob)
    return o
def half_p(k, bites, pose, seed):
    S.BITES = bites; S.one_piece(); m = [18, 6, 3][k]; ctr = S.ring(40)[0].mean(0) if not bites else np.array([.020, .022]); it = [(slab(m, BT, False), T_B, .10, .22), (pile(k, seed), T_M, .76, .42)]; tp = slab(m, BT, True); set_co(tp, co(tp) + [0, 0, TOPB]); it.append((tp, T_B, .10, .22)); it += [(mustard(k, seed), T_M, .93, .35)] if k < 2 else []; loc, rot = pose
    for o, *_ in it: set_co(o, co(o) - [*ctr, 0]); o.data.transform(Matrix.Translation(loc) @ Euler(rot).to_matrix().to_4x4()); o.data.update()
    return it
ZP = .0046; A_ = ((-.034, .004, ZP), (0, 0, -.18)); B_ = ((.036, .024, ZP + .001), (0, 0, 1.02)); R = RESTAURANT; rim = [(.1085, .1125, (.13, .16, .34)), (.1145, .1155, (.13, .16, .34))]
STAGE = dict(pastrami=dict(halves=[([], A_, 1), ([], B_, 4)], pickle=True, scraps=3, crumbs=16, tile=(.5, 0, .25)), pastrami_half=dict(halves=[([(.020, -.020, .0165), (.036, -.026, .0150), (.004, -.012, .0140)], ((.022, .020, ZP), (0, 0, .42)), 4)], pickle=True, scraps=6, crumbs=46, tile=(.5, .25, .25)), pastrami_end=dict(crusts=[(['crust', -.030, .046, .0105], ((.020, .020, ZP), (0, 0, .5))), (['crust', -.052, -.012, .0090], ((-.036, -.012, ZP), (0, 0, 2.2)))], pickle=False, scraps=5, crumbs=70, tile=(.75, .5, .25)))
for name, st in STAGE.items():
    def scene(k): it = [p for b_, pose, sd in st.get('halves', []) for p in half_p(k, b_, pose, sd)] + [p for b_, pose in st.get('crusts', []) for p in S.crust_(k, b_, pose)]; return it + ([pickle([1040, 90, 20][k])] if st['pickle'] else []) + ([(q, T_M, .7, .4) for q in scraps(st['scraps'], 5)] if k == 0 else [])
    S0 = scene(0); tree = bvh([o[0] for o in S0]); pl = plate_picture(512, tree, rim, 22, [((.62, .42, .24), st['crumbs'], .0007, .0, .0, .045), ((.10, .07, .05), st['crumbs'], .0006, .01, .0, .05)]); y, x = np.mgrid[0:512, 0:512] / 512 - .5; m_ = smooth(.56, .70, noise(512, 7, 82) + .2 * (1 - np.hypot(x, y) * 4)) * smooth(.36, .28, np.hypot(x, y)); pl = L(pl, pl * np.array([.90, .66, .46]), m_ * .55)          # juice and fat
    if name != 'pastrami': y2 = smooth(.62, .74, noise(512, 11, 83)) * smooth(.30, .18, np.hypot(x + .05, y + .08)); pl = L(pl, C(190, 140, 40), y2 * .8)          # mustard
    save_png(f'{out}/plate_{name}.png', pl)
    def out_(k): seg, prof = [(56, R), (20, [R[0], R[3], R[5], R[7], R[9], R[12], R[15]]), (10, [R[0], R[3], R[8], R[14]])][k]; it = S0 if k == 0 else scene(k); own = tree if k == 0 else bvh([o[0] for o in it]); return join([arrays(o, t, own, w, s) for o, t, w, s in it] + [arrays(plate(prof, seg, .1232), st['tile'], tree, .95, 0)])          # a simpler step sits partly inside the full one: shaded by that it would go black
    write_dish(f'{out}/{name}.bin', name, [out_(k) for k in range(3)], 'deli', {})
