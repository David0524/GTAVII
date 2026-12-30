"""
Tuna salad on rye with a pickle, in three stages: served, one half left with a bite out of it, a crust. The slice is the scan "Sliced Bread" by
SmallpolyArt (CC-BY 4.0) recolored to deli rye; the pickle comes from michaelkanyongolo's Reuben (CC-BY 4.0); filling, lettuce and plate are our own.
"""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from foodlib import *
from scipy.ndimage import map_coordinates
from mathutils import Matrix, Euler
from mathutils.geometry import barycentric_transform
from PIL import Image, ImageDraw
bread_scan, reuben_scan, out = sys.argv[1:4]; reset(); rng = np.random.default_rng(1974); C = lambda *c: np.array(c) / 255.; L = lambda a, b, t: a + (b - a) * np.asarray(t)[..., None]
# ---- the slice from above: picture, relief, distance to its edge
b0, px = load_scan(bread_scan); V = co(b0); V -= (V.min(0) + V.max(0)) / 2; V *= [.112 / .145, .112 / .145, .0125 / .022]; V[:, 2] -= V[:, 2].min(); set_co(b0, V)
lum = px.mean(2, keepdims=True); crust = smooth(.10, .26, px[..., 0] - px[..., 2]) * smooth(.80, .55, px.max(2)); rye = L(lum * np.array([1.08, .95, .74]) * .97, lum * np.array([1.2, .66, .36]) * .8, crust)
TW, TN = .118, 768; tb = bvh([b0]); q = (np.arange(TN) + .5) / TN * TW - TW / 2; me = b0.data; uvb = uvs(b0); polyuv = [[uvb[k] for k in p.loop_indices] for p in me.polygons]; polyv = [[me.vertices[k].co for k in p.vertices] for p in me.polygons]; top = np.zeros((TN, TN, 3)); th = np.full((TN, TN), -1.)
for a in range(0, TN, 2):
    for b in range(0, TN, 2):
        h = tb.ray_cast(Vector((q[b], q[a], .1)), Vector((0, 0, -1)))
        if h[0] is None: continue
        w = barycentric_transform(h[0], *polyv[h[2]][:3], *(Vector((*u, 0)) for u in polyuv[h[2]][:3])); top[a:a + 2, b:b + 2] = sample(rye, np.array([[w.x, w.y]]))[0]; th[a:a + 2, b:b + 2] = h[0].z
ins = ndimage.binary_fill_holes(ndimage.binary_opening(th > .003, iterations=4)); td = (ndimage.distance_transform_edt(ins) - ndimage.distance_transform_edt(~ins)) * TW / TN; td = ndimage.gaussian_filter(td, 5)
top = fill_gaps(top, ins & (th > .004)); k = Image.new('L', (TN, TN)); d = ImageDraw.Draw(k)
for _ in range(120): x, y = rng.uniform(0, TN, 2); a = rng.uniform(0, 3.2); r_ = rng.uniform(3.2, 5.4); d.line([(x, y), (x + r_ * 2.2 * math.cos(a), y + r_ * 2.2 * math.sin(a))], fill=int(rng.uniform(150, 235)), width=3)
top = L(top, C(72, 46, 28), ndimage.gaussian_filter(np.array(k) / 255., .7) * smooth(.004, .008, td))
strip = int(TN * .085); crs = L(np.ones((strip, TN, 3)) * C(150, 84, 38), C(88, 44, 18), noise(TN, 20, 50, 5)[:strip]) * (.9 + .25 * noise(TN, 90, 51, 2)[:strip, :, None]); cut = L(np.ones((strip, TN, 3)) * C(226, 200, 152), C(196, 160, 108), noise(TN, 30, 52, 3)[:strip]); cut *= (1 - 0.26 * smooth(.70, .84, noise(TN, 70, 53, 2)[:strip]) - .16 * smooth(.72, .8, noise(TN, 26, 54, 2)[:strip]))[..., None]
pic = np.zeros((TN, TN, 3)); m0 = int(TN * .19); pic[:] = C(200, 170, 120); pic[m0:] = ndimage.zoom(top, ((TN - m0) / TN, 1, 1), order=1); pic[:strip] = crs; pic[strip + 8:2 * strip + 8] = cut; save_png(f'{out}/rye_soft.png', pic)
# ---- filling: tuna broken into flakes, bound with mayonnaise, celery and a little onion through it; lettuce below in the same picture
N = 1024; g = (np.arange(N) + .5) / N; U, V_ = np.meshgrid(g, g); im = Image.new('RGB', (N, N // 2), (226, 212, 184)); d = ImageDraw.Draw(im)
for t in range(2300):
    x, y = rng.uniform(-20, N + 20), rng.uniform(-10, N // 2 + 10); a = rng.uniform(0, 6.28); s_ = rng.uniform(9, 34); f = t / 2300; n_ = rng.integers(5, 8); pts = [(x + s_ * (1 if k % 2 else .7) * math.cos(a + 6.28 * k / n_) * rng.uniform(.7, 1.2), y + s_ * .55 * math.sin(a + 6.28 * k / n_) * rng.uniform(.7, 1.2)) for k in range(n_)]; c = np.array([222, 196, 166]) * rng.uniform(.80, 1.06) + np.array([rng.normal(0, 4), rng.normal(0, 4), rng.normal(0, 7)])
    if rng.random() < .30: c = np.array([244, 236, 214]) * rng.uniform(.95, 1.02)
    d.polygon([(p[0] + 2, p[1] + 4) for p in pts], fill=tuple(int(v * .74) for v in c)); d.polygon(pts, fill=tuple(int(min(255, v)) for v in c)); kx = rng.uniform(-.4, .4)
    if s_ > 16: [d.line([(x - s_ * .5, y + j * 4 + kx * 6), (x + s_ * .5, y + j * 4 - kx * 6)], fill=tuple(int(v * .90) for v in c), width=1) for j in (-1, 0, 1)]
for _ in range(120):
    x, y = rng.uniform(0, N), rng.uniform(0, N // 2); s_ = rng.uniform(7, 15); a = rng.uniform(0, 3.14); c = (178, 200, 122) if rng.random() < .72 else (238, 232, 226); pts = [(x + s_ * math.cos(a + k * 1.5708) * (1 if k % 2 else .6), y + s_ * math.sin(a + k * 1.5708) * (1 if k % 2 else .6)) for k in range(4)]; d.polygon([(p[0] + 1, p[1] + 3) for p in pts], fill=(150, 138, 100)); d.polygon(pts, fill=c)
tun = ndimage.gaussian_filter(np.asarray(im, float)[::-1] / 255., (1, 1, 0)); hN = N // 2; v2 = V_[:hN] * 2; lt = L(np.ones((hN, N, 3)) * C(150, 186, 84), C(92, 142, 50), smooth(.45, 1., v2)); vein = smooth(.80, .97, abs(np.sin(U[:hN] * 95 + 5 * noise(N, 8, 60)[:hN] + v2 * 2.2))); lt = L(lt, C(206, 220, 150), vein * .55 + smooth(.4, .0, v2) * .5); lt *= (.93 + .12 * noise(N, 60, 61)[:hN])[..., None]; save_png(f'{out}/tuna_mix.png', np.r_[lt, tun])
# ---- half a sandwich
nxy = (.52, .854); BITES = []; KEEP = None
def fld(x, y):
    f = np.minimum(map_coordinates(td, [(y / TW + .5) * TN - .5, (x / TW + .5) * TN - .5], order=1, mode='nearest'), (x - .0) * nxy[0] + (y + .004) * nxy[1])
    if BITES and BITES[0] == 'crust':                     # what a man who eats round the crust leaves: the rind and a little crumb
        _, x0, x1, wd = BITES; t_ = map_coordinates(td, [(y / TW + .5) * TN - .5, (x / TW + .5) * TN - .5], order=1, mode='nearest'); return np.minimum(np.minimum(f, wd + .0022 * np.sin(x * 260 + 1) + .0012 * np.sin(y * 420) - t_), np.minimum(x - x0, x1 - x) + .0015 * np.sin(y * 600))
    for bx, by, br in BITES: a = np.arctan2(y - by, x - bx); f = np.minimum(f, np.hypot(x - bx, y - by) - br - .0012 * abs(np.sin(a * 5.5)))
    if KEEP is not None: near = ndimage.map_coordinates(KEEP, [np.clip((y / TW + .5) * 256 - .5, 0, 255), np.clip((x / TW + .5) * 256 - .5, 0, 255)], order=1); f = np.where(near < .5, -np.abs(f) - .0005, f)
    return f
def one_piece():
    global KEEP
    KEEP = None
    if not BITES or BITES[0] == 'crust': return
    u = (np.arange(256) + .5) / 256 * TW - TW / 2; gx, gy = np.meshgrid(u, u); lab, n = ndimage.label(fld(gx, gy) > 0); big = 1 + int(np.argmax(ndimage.sum(np.ones_like(lab), lab, range(1, n + 1)))); KEEP = ndimage.binary_dilation(lab == big, iterations=2).astype(float)
def slab(m, thick, up):
    u = (np.arange(m + 1) / m - .5) * TW; gx, gy = np.meshgrid(u, u); h0 = TW / m; f0 = fld(gx, gy); near = (f0 < 0) & (f0 > -h0 * 1.05)
    for _ in range(8): f = fld(gx, gy); e = 3e-4; ax, ay = (fld(gx + e, gy) - fld(gx - e, gy)) / (2 * e), (fld(gx, gy + e) - fld(gx, gy - e)) / (2 * e); st = np.where(near, -f, 0); gx = gx + st * ax * .7; gy = gy + st * ay * .7
    ok = (f0 >= 0) | (near & (fld(gx, gy) > -h0 * .12)); ix = -np.ones(gx.shape, int); ix[ok] = np.arange(ok.sum()); F = []
    for a in range(m):
        for b in range(m):
            k_ = [ix[a, b], ix[a, b + 1], ix[a + 1, b + 1], ix[a + 1, b]]; g_ = [w for w in k_ if w >= 0]
            if len(g_) == 4: F += [(k_[0], k_[1], k_[2]), (k_[0], k_[2], k_[3])]
            elif len(g_) == 3: F.append(tuple(g_))
    x, y = gx[ok], gy[ok]; ed = fld(x, y); sag = -.0016 * smooth(.016, 0, ed) + .0007 * np.sin(x * 90 + 1) * np.sin(y * 80); zt = thick + (sag if up else 0) - .0010 * smooth(.003, 0, ed); zb = (sag if up else 0 * sag); n = len(x); Vt = np.c_[x, y, zt]; Vb = np.c_[x, y, zb]; UV = np.c_[x / TW + .5, .19 + .81 * (y / TW + .5)]; cnt = {}
    for f in F:
        for a, b in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0])): cnt[(a, b)] = 1
    VV, UU, FF = [Vt], [UV], list(F); o = n
    for a, b in [(a, b) for a, b in cnt if (b, a) not in cnt]:
        mx, my = (x[a] + x[b]) / 2, (y[a] + y[b]) / 2; tdm = map_coordinates(td, [[(my / TW + .5) * TN - .5], [(mx / TW + .5) * TN - .5]], order=1)[0]; cr = tdm < .0022; v0 = .012 if cr else .108; s0, s1 = [(math.atan2(y[k], x[k]) / 6.2832 + .5) if cr else ((x[k] * -nxy[1] + y[k] * nxy[0]) / TW * .9 + .5) for k in (a, b)]; s1 = s0 if abs(s0 - s1) > .5 else s1
        VV.append([Vt[a], Vt[b], Vb[b], Vb[a]]); UU.append([[s0, v0 + .066], [s1, v0 + .066], [s1, v0], [s0, v0]]); FF += [(o, o + 2, o + 1), (o, o + 3, o + 2)]; o += 4
    V2, U2 = np.concatenate([np.asarray(v, float) for v in VV]), np.concatenate([np.asarray(v, float) for v in UU]); base = len(V2); FF += [(f[2] + base, f[1] + base, f[0] + base) for f in F]; return new_mesh('bread', np.r_[V2, Vb], FF, np.r_[U2, UV])
def ring(n):
    """the outline as n points seen from a point inside it, with outward directions"""
    gx, gy = np.meshgrid(q[::8], q[::8]); f = fld(gx, gy); c = np.array([gx[f > .006].mean(), gy[f > .006].mean()]) if (f > .006).any() else np.array([gx.ravel()[f.argmax()], gy.ravel()[f.argmax()]]); t = np.linspace(0, 2 * math.pi, n, False); r = np.linspace(.0005, .12, 700); R_ = np.array([r[np.argmax(fld(c[0] + r * math.cos(a), c[1] + r * math.sin(a)) < 0)] for a in t]); P = c + np.c_[np.cos(t), np.sin(t)] * R_[:, None]
    # evenly spaced along the outline
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(np.r_[P, P[:1]], axis=0).T))]; P = np.c_[[np.interp(np.arange(n) / n * s[-1], s, np.r_[P[:, k], P[0, k]]) for k in (0, 1)]].T; T_ = np.roll(P, -1, 0) - np.roll(P, 1, 0); O = np.c_[T_[:, 1], -T_[:, 0]]; return P, O / (np.linalg.norm(O, axis=1)[:, None] + 1e-12), s[-1]
def filling(n, rows, z0, h):
    P, O, ln = ring(n); V, F, UV = [], [], []; tone = noise(256, 10, 70, 4); lump = noise(256, 34, 71, 3)
    for j in range(rows + 1):
        v = j / rows; belly = math.sin(math.pi * v)
        for i in range(n + 1): k = i % n; u = i / n; off = -.0022 + .0030 * belly + .0062 * (tone[int(v * 60) % 256, int(u * 1.0 * 255)] - .5) * (.3 + belly) + .0034 * (lump[int(v * 80) % 256, int(u * 255)] - .5); V.append((*(P[k] + O[k] * off), z0 + h * v + .0010 * math.sin(u * 40 + v * 3) * belly)); UV.append((u * ln / .30 % 1 if False else u * min(1, ln / .30), .52 + .46 * v * .42))
    F = [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(rows) for i in range(n)]; o = new_mesh('fill', V, F, UV); W = co(o)[:, :2] - P.mean(0); vn = np.array([v.normal[:2] for v in o.data.vertices]); [o.data.flip_normals() if (vn * W).sum() < 0 else 0]; return o
def lettuce(n, z0, seed):
    """a frill that shows here and there under the tuna"""
    P, O, ln = ring(n); r = np.random.default_rng(seed); ph = r.uniform(0, 6.28, 3); V, F, UV = [], [], []; show = [smooth(-.15, .5, math.sin(6.2832 * i / n * 2 + ph[0]) + .5 * math.sin(6.2832 * i / n * 5 + ph[1])) for i in range(n)]
    for j in range(4):
        for i in range(n + 1): k = i % n; w = show[k]; e = j / 3; off = -.012 + (.0125 + .0068 * w) * e; wav = math.sin(i * 6.2832 / n * 23 + ph[2]) * .0022 * e * e * w + math.sin(i * 6.2832 / n * 41) * .0010 * e * e * w; V.append((*(P[k] + O[k] * off), z0 + .0006 + wav - .0030 * e ** 3 * w)); UV.append((i / n * 1.0, .02 + .46 * e))
    F = [(j * (n + 1) + i, (j + 1) * (n + 1) + i, (j + 1) * (n + 1) + i + 1, j * (n + 1) + i + 1) for j in range(3) for i in range(n)]; o = new_mesh('leaf', V, F, UV); [o.data.flip_normals() if sum(p.normal.z for p in o.data.polygons) < 0 else 0]; md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = .0005; md.offset = -1; me_ = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.clear(); o.data = me_; me_.shade_smooth(); return o
BT, FH = .0118, .0170; T_B, T_F, T_P = (.5, .5, .25), (.75, .5, .25), (0, 0, .5)
def crust_(k, bites, pose):
    global BITES; BITES = bites; one_piece(); o = slab([26, 12, 5][k], BT, False); c = ring(40)[0].mean(0); set_co(o, co(o) - [*c, 0]); loc, rot = pose; o.data.transform(Matrix.Translation(loc) @ Euler(rot).to_matrix().to_4x4()); o.data.update(); return [(o, T_B, .10, .22)]
def half(k, bites, pose, seed):
    if bites and bites[0] == 'crust': return crust_(k, bites, pose)
    global BITES; BITES = bites; one_piece(); m, n, rows = [(20, 120, 6), (7, 26, 2), (3, 10, 1)][k]; it = [(slab(m, BT, False), T_B, .10, .22), (filling(n, rows, BT - .0006, FH), T_F, .80, .5)]; it += [(lettuce(n, BT + .0004, seed), T_F, .72, .75)] if k < 2 else []; tp = slab(m, BT, True); set_co(tp, co(tp) + [0, 0, BT + FH - .0014]); it.append((tp, T_B, .10, .22)); loc, rot = pose
    ctr = ring(40)[0].mean(0) if not bites or bites[0] == 'crust' else np.array([.020, .022])
    for o, *_ in it: set_co(o, co(o) - [*ctr, 0]); o.data.transform(Matrix.Translation(loc) @ Euler(rot).to_matrix().to_4x4()); o.data.update()
    return it
# ---- the pickle
rb, rpx = load_scan(reuben_scan); V = co(rb); V -= [-.0004, .0130, 0]; V[:, 2] -= V[:, :2] @ np.array([.0411, .0196]); set_co(rb, V); Cc = vert_color(rb, rpx); sat = (Cc.max(1) - Cc.min(1)) / (Cc.max(1) + 1e-6); green = ((Cc[:, 1] > Cc[:, 0] * 1.0) & (sat > .16)).astype(float); ed_ = np.empty(len(rb.data.edges) * 2, int); rb.data.edges.foreach_get('vertices', ed_); ed_ = ed_.reshape(-1, 2); cn = np.bincount(ed_.ravel(), minlength=len(V)) + 1
for _ in range(14): g2 = green.copy(); np.add.at(g2, ed_[:, 0], green[ed_[:, 1]]); np.add.at(g2, ed_[:, 1], green[ed_[:, 0]]); green = g2 / cn          # the scan's pale spots belong to the pickle around them
sel = (green > .5) & (V[:, 1] < -.01) & (V[:, 0] > -.02) & (V[:, 0] < .10); keep_verts(rb, sel); drop_islands(rb, 1500); V = co(rb); print('pickle', V.min(0).round(3), V.max(0).round(3)); V[:, :2] -= (V[:, :2].min(0) + V[:, :2].max(0)) / 2; V[:, 2] -= np.percentile(V[:, 2], 2); set_co(rb, V)
def pickle(t, at=(.012, -.066), rot=1.75):
    o = decimated(rb, t); c, s = math.cos(rot), math.sin(rot); v = co(o) @ np.array([[c, s, 0], [-s, c, 0], [0, 0, 1]]) * .82 + [*at, 0]; v[:, 2] += plate_z(np.hypot(*at)) - .0004; set_co(o, v); seat(o, reach=.005); return (o, T_P, .95, .4)
# ---- three stages
ZP = .0046; A_ = ((-.034, .004, ZP), (0, 0, -.18)); B_ = ((.036, .024, ZP + .001), (0, 0, 1.02)); rim = [(.1085, .1125, (.10, .27, .19)), (.1145, .1155, (.10, .27, .19))]; R = RESTAURANT
STAGE = dict(tuna=dict(halves=[([], A_, 1), ([], B_, 2)], pickle=True, crumbs=14, tile=(.5, .75, .125)), tuna_half=dict(halves=[([(.050, -.004, .0165), (.040, -.018, .0150), (.062, .012, .0150)], B_, 2)], pickle=True, crumbs=50, tile=(.625, .75, .125)), tuna_end=dict(halves=[(['crust', -.030, .046, .0105], ((.020, .020, ZP), (0, 0, .5)), 1), (['crust', -.052, -.012, .0090], ((-.036, -.012, ZP), (0, 0, 2.2)), 2)], pickle=False, crumbs=80, tile=(.5, .875, .125)))
for name, st in STAGE.items():
    def scene(k): it = [p for b_, pose, sd in st['halves'] for p in half(k, b_, pose, sd)]; return it + ([pickle([1500, 100, 22][k])] if st['pickle'] else [])
    S0 = scene(0); tree = bvh([o[0] for o in S0]); pl = plate_picture(512, tree, rim, 21, [((.62, .42, .24), st['crumbs'], .0007, .0, .0, .045), ((.30, .18, .10), st['crumbs'] // 4, .0007, .01, .0, .05)])
    if name != 'tuna': y, x = np.mgrid[0:512, 0:512] / 512 - .5; m_ = smooth(.60, .72, noise(512, 9, 81) + .18 * (1 - np.hypot(x, y) * 4)) * smooth(.36, .28, np.hypot(x, y)); pl = L(pl, C(238, 226, 196) * .96, m_ * .55)
    save_png(f'{out}/plate_{name}.png', pl)
    def out_(k): seg, prof = [(56, R), (20, [R[0], R[3], R[5], R[7], R[9], R[12], R[15]]), (10, [R[0], R[3], R[8], R[14]])][k]; return join([arrays(o, t, tree, w, s) for o, t, w, s in (S0 if k == 0 else scene(k))] + [arrays(plate(prof, seg, .1232), st['tile'], tree, .95, 0)])
    write_dish(f'{out}/{name}.bin', name, [out_(k) for k in range(3)], 'counter', {})
