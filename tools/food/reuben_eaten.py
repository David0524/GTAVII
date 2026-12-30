"""The Reuben as it is eaten: one half left with bites out of it, then a corner and scraps. The outside is the scan's (docs/food/SCANS.md); what a bite lays open is our own.
reuben_eaten.py bread.glb reuben.glb out"""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
import sandwich as S
from sandwich import *
src, _ = load_scan(reuben_scan); V = co(src)
exec(open(os.path.join(os.path.dirname(__file__), 'reuben.py')).read().split("scan, out =")[1].split("skirt(")[0].split("V = co(o)", 1)[1].lstrip("\n").replace("vert_color(o, px)", "vert_color(o, spx)").replace("keep_verts(o, keep); ", "keep_verts(o, keep); "), dict(globals(), o=src, spx=_, V=V))
FULL = src; ftree = bvh([FULL]); fulln = full_normals(FULL)
# ---- the inside: marbled rye toasted at its faces, corned beef in folds, kraut and melted Swiss under the top slice, dressing; below it beef and kraut for scraps
M = 1024; g = (np.arange(M) + .5) / M; U, W_ = np.meshgrid(g, g); a1, a2, a3 = noise(M, 7, 201), noise(M, 26, 202), noise(M, 90, 203)
rye_ = L(np.ones((M, M, 3)) * C(112, 66, 36), C(66, 36, 20), smooth(.4, .65, a1)); rye_ *= (1 - .45 * smooth(.66, .80, noise(M, 70, 204, 2)) - .12 * a3)[..., None]
w = W_ * 2; w0_ = w; w = w + (.20 * (noise(M, 4, 206, 3) - .5) + .07 * (a2 - .5)) * smooth(.2, .32, w) * smooth(.80, .68, w); fold = np.sin(w * 30 + 9 * a1 + 1.4 * a2 + 5 * noise(M, 3, 207, 2)); beef = L(np.ones((M, M, 3)) * C(196, 98, 104), C(150, 58, 66), smooth(.1, -.9, fold)); beef = L(beef, C(232, 164, 158), smooth(.55, .98, fold) * .8); beef = L(beef, C(240, 214, 196), smooth(.68, .80, a2) * .7); beef *= (.92 + .16 * a3)[..., None]
strand = smooth(.72, .96, abs(np.sin((w * 60 + 14 * a2 + 9 * a1 + U * 18)))); kraut = L(np.ones((M, M, 3)) * C(222, 204, 150), C(176, 150, 92), smooth(.35, .75, a2)); kraut = L(kraut, C(244, 234, 196), strand * .8)
fill = L(beef, kraut, np.clip(smooth(.58, .66, w + .16 * (a1 - .5) + .10 * (a2 - .5)), 0, 1)); drs = smooth(.62, .72, noise(M, 13, 205)) * smooth(.30, .55, w); fill = L(fill, C(226, 146, 104), drs * .8); swiss = smooth(.715, .735, w + .10 * (a2 - .5)); fill = L(fill, C(244, 224, 158), swiss * .95)
face = lambda lo, hi: np.maximum(smooth(lo + .035, lo, w), smooth(hi - .035, hi, w)); w = w0_; bread = L(rye_, C(44, 22, 12), np.clip(face(0, .2) * (w < .22) + face(.78, 1.) * (w > .76), 0, 1) * .75); wall_pic = np.where(((w < .2 + .02 * (a2 - .5)) | (w > .78 + .02 * (a2 - .5)))[..., None], bread, fill)
low = np.where((W_ < .75)[..., None], beef, kraut); save_png(f'{out}/reuben_cut.png', np.where((W_ < .5)[..., None], wall_pic, low))
T_S, T_C = (0, 0, .5), (.625, .125, .125)
def bitten(tris, keep, pts, rows, turn, to, seed):
    """what is left of the scan where keep(x, y) > 0, with a wall along pts (the bitten line, kept side on its right), turned and moved"""
    o = FULL.copy(); o.data = FULL.data.copy(); bpy.context.scene.collection.objects.link(o); V = co(o); f = keep(V[:, 0], V[:, 1]); keep_verts(o, f > 0); drop_islands(o, 400); V = co(o)
    from scipy.spatial import cKDTree
    body = pts[3:-3] if len(pts) > 20 else pts[1:-1]; dist, ix = cKDTree(body).query(V[:, :2]); e = {}
    for p in o.data.polygons:
        for k in p.edge_keys: e[k] = e.get(k, 0) + 1
    rim = np.zeros(len(V), bool); rim[np.unique([v for k, n in e.items() if n == 1 for v in k]).astype(int)] = True; m = rim & (dist < .0022); V[m, :2] = body[ix[m]]; set_co(o, V); skirt(o, reach=.012); d_ = decimated(o, tris)
    t = np.gradient(pts, axis=0); t /= np.linalg.norm(t, axis=1)[:, None] + 1e-9; out_n = np.c_[-t[:, 1], t[:, 0]]; r = np.random.default_rng(seed); top = []
    for p, n in zip(pts, out_n):
        z = [h[0].z for q in (.0008, .0025, .005) for h in [ftree.ray_cast(Vector((*(p - n * q), .2)), Vector((0, 0, -1)))] if h[0] is not None]; top.append(max(z) if z else 0.)
    top = ndimage.minimum_filter1d(ndimage.median_filter(np.array(top), 5), 3); zb = plate_z(np.hypot(pts[:, 0], pts[:, 1])); s = np.r_[0, np.cumsum(np.hypot(*np.diff(pts, axis=0).T))]; ok = top - zb > .012; VV, UU = [], []; l1, l2 = noise(256, 22, seed + 1, 3), noise(256, 60, seed + 2, 2)
    # heights: the slices keep their thickness, the filling takes up the rest
    for k in range(len(pts)):
        hh = max(top[k] - zb[k], .004); br = min(.0105, hh * .3); lev = [(0, -.0008)] + [(v, zb[k] + br * v / .2) for v in np.linspace(.1, .2, 2)] + [(v, zb[k] + br + (hh - 2 * br) * (v - .2) / .58) for v in np.linspace(.2, .78, rows)[1:]] + [(v, top[k] - br * (1 - v) / .22) for v in (.89, 1.)]
        for v, z in lev:
            z = zb[k] - .0008 if v == 0 else z; mid = smooth(.2, .26, v) * smooth(.80, .72, v); i, j = int(s[k] / .0006) % 256, int(v * 90) % 256; off = mid * (.0088 * (l1[j, i] - .42) + .0030 * (l2[j, i] - .5) + .0012) + (1 - mid) * .0008 * (l2[j, i] - .5); p = pts[k] + out_n[k] * off * smooth(0, .004, min(s[k], s[-1] - s[k])); VV.append((*p, z)); UU.append((min(.99, s[k] / .085), .5 * min(max(v, .004), .996)))
    c = rows + 4; F = [(k * c + a, (k + 1) * c + a, (k + 1) * c + a + 1, k * c + a + 1) for k in range(len(pts) - 1) if ok[k] and ok[k + 1] for a in range(c - 1)]; w_ = new_mesh('bite', VV, F, UU); nn = np.array([q.normal[:2] for q in w_.data.polygons]); on = np.array([out_n[q.vertices[0] // c] for q in w_.data.polygons])
    if (nn * on).sum() < 0: w_.data.flip_normals()
    cen = V[:, :2].mean(0); Mx = Matrix.Translation((*to, 0)) @ Matrix.Rotation(turn, 4, 'Z') @ Matrix.Translation((*-cen, 0))
    for q in (d_, w_): q.data.transform(Mx); q.data.update()
    bpy.data.objects.remove(o); return d_, w_
def arc_line(c, y0, y1, n, scal, depth, sd):
    """the bitten line x = c + scallops, walked from y1 down to y0 so that the kept side (greater x) is on its left"""
    y = np.linspace(y0, y1, n); r = np.random.default_rng(sd); u = (y - y0) / (y1 - y0) * scal; return np.c_[c + depth * np.sin(np.pi * (u % 1)) * (1 - .3 * r.random()) + .0009 * np.sin(y * 900) - .012 * ((y - y0) / (y1 - y0) - .5), y]
def strands(kind, n, seed, spread=.055):
    """beef torn into bits, or threads of kraut, lying on the plate"""
    r = np.random.default_rng(seed); o = []
    for m in range(n):
        a = r.uniform(0, 6.28); q_ = spread * math.sqrt(r.random()); cx, cy = q_ * math.cos(a), q_ * math.sin(a) - .010; rot = r.uniform(0, 6.28); ln, wd = (r.uniform(.013, .030), r.uniform(.006, .012)) if kind == 'beef' else (r.uniform(.014, .030), .0016); bend = r.uniform(-1, 1) * .006; ns, nt = (7, 3) if kind == 'beef' else (8, 2); u0, v0 = r.uniform(.05, .7), r.uniform(.53, .70) if kind == 'beef' else r.uniform(.78, .96); Vv, Uu = [], []
        for i in range(ns):
            for j in range(nt): s_ = i / (ns - 1) * 2 - 1; t = j / (nt - 1) * 2 - 1; x, y = s_ * ln / 2, t * wd / 2 * ((1 - .75 * abs(s_) ** 2.2) * (1 + .35 * math.sin(s_ * 5 + a + t)) if kind == 'beef' else 1) + bend * (s_ * s_ - .4); X, Y = cx + x * math.cos(rot) - y * math.sin(rot), cy + x * math.sin(rot) + y * math.cos(rot); Vv.append((X, Y, float(plate_z(math.hypot(X, Y))) + (.0028 + .0012 * math.sin(s_ * 4 + a) if kind == 'beef' else .0016 + .0008 * math.sin(s_ * 5 + a)))); Uu.append((u0 + x * 6, v0 + y * 4 * (kind == 'beef')))
        ob = new_mesh(kind, Vv, [(i * nt + j, (i + 1) * nt + j, (i + 1) * nt + j + 1, i * nt + j + 1) for i in range(ns - 1) for j in range(nt - 1)], Uu); [ob.data.flip_normals() if sum(p.normal.z for p in ob.data.polygons) < 0 else 0]; md = ob.modifiers.new('s', 'SOLIDIFY'); md.thickness = .0026 if kind == 'beef' else .0013; md.offset = -1; me_ = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get())); ob.modifiers.clear(); ob.data = me_; me_.shade_smooth(); o.append(ob)
    return o
def hooked(l):
    """both ends turn into the body, so the wall closes round the corner"""
    a = np.array([[.0025, .0020], [.0050, .0060]]); n = max(1, len(l) // 40); return np.r_[(l[0] + a)[::-1] if n > 1 else l[:1] + a[1:], l, l[-1] + a * [1, -1] if n > 1 else l[-1:] + a[1:] * [1, -1]]
def food(d): c = vert_color(d, _); br = smooth(.10, .28, c[:, 0] - c[:, 2]) * (1 - smooth(.42, .62, c[:, 0])) * (c[:, 0] > c[:, 1] * 1.18); return np.clip(.74 - .6 * br, .08, 1), np.clip(.25 - .1 * br, .05, 1)
CUTS = dict(reuben_half=dict(c=.004, y=(-.015, .088), scal=3, dep=.010, turn=.95, to=(-.012, .022), sd=6), reuben_end=dict(c=.052, y=(-.004, .088), scal=2, dep=.008, turn=1.5, to=(-.030, .030), sd=9)); R = RESTAURANT; rim_ = [(.1085, .1125, (.10, .27, .19)), (.1145, .1155, (.10, .27, .19))]
for name, q in CUTS.items():
    def scene(k):
        line = arc_line(q['c'], *q['y'], [90, 26, 9][k], q['scal'], q['dep'], q['sd']); kp = lambda x, y: np.where((y < q['y'][0]) | ((y < -.002) & (x > .034)), -1, x - np.interp(y, line[:, 1], line[:, 0])); d, wl = bitten([6400, 900, 120][k] if name == 'reuben_half' else [3000, 420, 70][k], kp, hooked(line), [9, 4, 2][k], q['turn'], q['to'], q['sd']); w0, s0 = food(d); r_ = [(d, T_S, w0, s0), (wl, T_C, .72, .40)]
        if name == 'reuben_half': r_.append(pickle([1250, 90, 20][k]))
        return r_ + ([(b_, T_C, .8, .4) for b_ in strands('beef', 4 if name == 'reuben_half' else 6, 11) + strands('kraut', 7 if name == 'reuben_half' else 12, 12)] if k == 0 else [])
    S0 = scene(0); tree = bvh([a[0] for a in S0]); pl = plate_picture(512, tree, rim_, 31, [((.30, .16, .09), 40 if name == 'reuben_half' else 80, .0007, .0, .0, .045), ((.45, .27, .15), 30, .0007, .01, -.02, .05)]); y, x = np.mgrid[0:512, 0:512] / 512 - .5; m_ = smooth(.60, .72, noise(512, 8, 84) + .2 * (1 - np.hypot(x, y) * 4)) * smooth(.36, .27, np.hypot(x, y)); pl = L(pl, C(224, 150, 112), m_ * (.55 if name == 'reuben_half' else .8)); save_png(f'{out}/plate_{name}.png', pl); tl = (.625, 0, .125) if name == 'reuben_half' else (.5, .125, .125)
    def out_(k): seg, prof = [(56, R), (20, [R[0], R[3], R[5], R[7], R[9], R[12], R[15]]), (10, [R[0], R[3], R[8], R[14]])][k]; it = S0 if k == 0 else scene(k); own = tree if k == 0 else bvh([a[0] for a in it]); return join([arrays(a, t, own, w0, s0) for a, t, w0, s0 in it] + [arrays(plate(prof, seg, .1232), tl, tree, .95, 0)])
    write_dish(f'{out}/{name}.bin', name, [out_(k) for k in range(3)], 'counter', {})
