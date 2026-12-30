"""Porterhouse for two, carved and laid back against the bone. Scan: "Florence Steak - Fiorentina bistecca" by Shahriar Shahrabi, CC-BY 4.0."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from foodlib import *
scan, out = sys.argv[1:3]; reset(); K = .77; R0 = .162; PL = [(r * R0 / .1232, z * 1.12) for r, z in RESTAURANT]; o, px = load_scan(scan, 'FlorenceSteak_Model_3_F'); P = bvh([max(load_scan.rest, key=lambda q: len(q.data.polygons))]); V = co(o); C = vert_color(o, px)
top = lambda x, y: (lambda h: h[0].z if h[0] else -.012)(P.ray_cast(Vector((x, y, .2)), Vector((0, 0, -1))))
base = np.array([top(x, y) for x, y in V[:, :2]]); hz = V[:, 2] - base; sat = (C.max(1) - C.min(1)) / (C.max(1) + 1e-6); white = (sat < .22) & (C.max(1) > .42); r = np.hypot(V[:, 0], V[:, 1]); 
bn = np.arange(0, .225, .015); wh = np.array([np.median(hz[white & (abs(r - b) < .015)]) if (white & (abs(r - b) < .015)).sum() > 8 else np.nan for b in bn]); ok = ~np.isnan(wh); print('its plate over the plain one', wh.round(4)); hz -= np.interp(r, bn[ok], wh[ok])
fat = (sat < .42) & (C.max(1) > .40); keep = (hz > .012) | (~white & ~fat & (hz > -.003)) | (~white & (hz > .005)); keep &= ~((r > .17) & fat & (hz < .012))
V[:, :2] *= K; rr = np.hypot(V[:, 0], V[:, 1]); V[:, 2] = hz * K + plate_z(rr, PL) - .0045; a = math.pi * .5; c, s = math.cos(a), math.sin(a); V[:, :2] = V[:, :2] @ np.array([[c, s], [-s, c]]); set_co(o, V); keep_verts(o, keep); drop_islands(o, 200); open_ = o.copy(); open_.data = o.data.copy(); bpy.context.scene.collection.objects.link(open_); skirt(o, .02, PL); print('food tris', len(o.data.polygons), 'r', np.hypot(*co(o)[:, :2].T).max().round(3))
W = px.shape[1]; save_png(f'{out}/porterhouse.png', fill_gaps(px, used_mask(o, W, W))); tree = bvh([o]); full = full_normals(o)
pl = plate_picture(512, tree, [(.1475, .1500, (.30, .06, .05))], 9, [((.40, .10, .05), 30, .0010, .02, -.04, .05)], R=R0, prof=PL)
n = 512; g = (np.arange(n) + .5) / n * 2 - 1; X, Y = np.meshgrid(g, g); q = np.hypot(X, Y); juice = smooth(.50, .66, noise(n, 5, 31) + .28 * (1 - q * 1.5)) * smooth(.80, .62, q); pl = pl * (1 - juice[..., None]) + pl * np.array([.72, .30, .17]) * juice[..., None]; save_png(f'{out}/plate_porterhouse.png', pl)
def food(t, src=None):
    d = decimated(src or o, t); c = vert_color(d, px); l = c.mean(1); pink = smooth(.08, .25, c[:, 0] - c[:, 1]) * smooth(.35, .55, c[:, 0]); char = smooth(.24, .10, l)
    return arrays(d, (0, 0, .5), tree, np.clip(.62 + .3 * pink - .38 * char, .1, 1), np.clip(.18 + .5 * pink - .1 * char, .04, 1), full=full)
P1 = lambda seg, prof: arrays(plate(prof, seg, R0), (.5, 0, .25), tree, .95, .0)
far_ = open_.copy(); far_.data = open_.data.copy(); bpy.context.scene.collection.objects.link(far_); seat(far_, PL)          # beyond 5 m the closed edge is not worth its triangles
R = PL; write_dish(f'{out}/porterhouse.bin', 'porterhouse', [join([food(11500), P1(56, R)]), join([food(1550), P1(20, [R[0], R[3], R[5], R[7], R[9], R[12], R[15]])]), join([food(200, far_), P1(10, [R[0], R[3], R[8], R[14]])])], 'grill', dict(plate=R0))
# ---- eaten: the carver's slices go one after the other (outlines read off the scan from above, mm; the eater at -y), then the bone and a strip of trimmed fat
M = 1024; gm = (np.arange(M) + .5) / M; Um, Wm = np.meshgrid(gm, gm); C_ = lambda *c: np.array(c) / 255.; mix_ = lambda a, b, t: a + (b - a) * np.asarray(t)[..., None]; b1, b2, b3 = noise(M, 7, 301), noise(M, 30, 302), noise(M, 100, 303); fb = ndimage.zoom(noise(256, 40, 304, 3)[:64], (16, 4), order=1)[:M, :M]
# the sides a knife or a fork laid open. Lower half: a slice, crust at the plate, gray, then pink. Upper half: what clings to the bone
wv = np.clip(Wm * 2, 0, 1) + .10 * (b1 - .5); sl = mix_(mix_(np.ones((M, M, 3)) * C_(52, 30, 20), C_(142, 98, 78), smooth(.10, .26, wv)), C_(196, 104, 98), smooth(.28, .55, wv)); sl = mix_(sl, C_(150, 62, 60), smooth(.5, .8, fb) * smooth(.3, .6, wv) * .6); sl = mix_(sl, C_(226, 178, 158), smooth(.70, .85, b2) * .4); cl = mix_(np.ones((M, M, 3)) * C_(104, 58, 38), C_(46, 27, 19), smooth(.38, .64, b1 * .6 + b2 * .4)); cl = mix_(cl, C_(168, 106, 72), smooth(.60, .78, b2) * .6); cl = mix_(cl, C_(196, 160, 112), smooth(.72, .82, noise(M, 14, 305)) * .5)
save_png(f'{out}/steak_side.png', np.where((Wm < .5)[..., None], sl, cl) * (.88 + .22 * b3)[..., None])
def hem(o, bone, seed):
    """a side under every open edge, down to the plate: its own picture, uneven, drawn in toward the foot"""
    V = co(o); cnt = {}
    for p in o.data.polygons:
        v = list(p.vertices)
        for a, b in zip(v, v[1:] + v[:1]): cnt[(a, b)] = 1
    nxt = {a: b for a, b in cnt if (b, a) not in cnt}; left = set(nxt); ph = np.random.default_rng(seed).uniform(0, 6.28, 6); VV, UU, FF = [], [], []; tri_ = lambda x: abs((x + 1) % 2 - 1) * .98 + .01
    while left:
        a = left.pop(); loop = [a]
        while nxt[loop[-1]] in left: loop.append(nxt[loop[-1]]); left.discard(loop[-1])
        if len(loop) < 8: continue
        L_ = V[loop]; m = len(loop); xy = np.stack([ndimage.gaussian_filter1d(L_[:, k], min(m / 12, 5. if bone else 2.), mode='wrap') for k in (0, 1, 2)], 1); hz_ = xy[:, 2]; xy = xy[:, :2]; d = np.roll(xy, -1, 0) - np.roll(xy, 1, 0); d /= np.linalg.norm(d, axis=1)[:, None] + 1e-9; n_out = np.c_[-d[:, 1], d[:, 0]] * -1; acc = np.r_[0, np.cumsum(np.hypot(*np.diff(np.r_[L_, L_[:1]][:, :2], axis=0).T))]; zp = plate_z(np.hypot(L_[:, 0], L_[:, 1]), PL); h = np.maximum(L_[:, 2] - zp, 0); fr = [0, .30, .65, 1.]; base = len(VV)
        s_ = acc[:-1]; wob = np.sin(s_ * 420 + ph[0]) + .7 * np.sin(s_ * 930 + ph[1]) + .5 * np.sin(s_ * 1700 + ph[2])
        for q, t in enumerate(fr): calm = min(1, t * 3); hh = h * (1 - calm) + np.maximum(hz_ - zp, 0) * calm; off = (-np.minimum((.16 if bone else .06) * hh, .0045) * t ** 1.5 + (.0010 if bone else .0007) * wob * math.sin(math.pi * min(t, .8)) * np.minimum(1, h / .01)); P_ = L_[:, :2] * (1 - calm) + xy * calm + n_out * off[:, None]; z = zp + hh * (1 - t) - .001 * t; VV += np.c_[P_, z].tolist(); UU += [((tri_(s_[i] / .10)), (.5 if bone else 0) + .5 * min(.985, max(.015, 1 - t if not bone else 1 - t * min(1, h[i] / .045)))) for i in range(m)]
        for q in range(len(fr) - 1):
            for i in range(m):
                j = (i + 1) % m
                if max(h[i], h[j]) > 4e-4: FF.append((base + q * m + j, base + q * m + i, base + (q + 1) * m + i, base + (q + 1) * m + j))
    return new_mesh('hem', VV, FF, UU)
def core(q):
    """the bone's skin has gaps below: a solid of charred meat just inside it, standing on the plate"""
    t = bvh([q]); st = .003; n_ = int(.34 / st); ax = (np.arange(n_) + .5) * st - .17; Z = np.zeros((n_, n_))
    for i in range(n_):
        for j in range(n_):
            h = t.ray_cast(Vector((ax[j], ax[i], .3)), Vector((0, 0, -1))); Z[i, j] = h[0].z if h[0] else 0
    m = ndimage.binary_erosion(ndimage.binary_fill_holes(ndimage.binary_closing(Z > 0, iterations=2)), iterations=1); lab, k = ndimage.label(m); m = lab == 1 + int(np.argmax(ndimage.sum(m, lab, range(1, k + 1)))); Zf = np.where(Z > 0, Z, np.nan); idx = ndimage.distance_transform_edt(Z <= 0, return_distances=False, return_indices=True); Z = Z[tuple(idx)]; Z = np.minimum(ndimage.gaussian_filter(Z, .8), Z) - .0022
    pz = plate_z(np.hypot(*np.meshgrid(ax, ax)), PL); Z = np.maximum(Z, pz + .002); vi = -np.ones((n_ + 1, n_ + 1), int); VV, UU, FF = [], [], []
    for i, j in zip(*np.where(m)):
        f = []
        for a, b in ((i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j)):
            if vi[a, b] < 0: cs = [Z[u, v] for u in (a - 1, a) for v in (b - 1, b) if 0 <= u < n_ and 0 <= v < n_ and m[u, v]]; x, y = a * st - .17, b * st - .17; vi[a, b] = len(VV); VV.append((y, x, float(np.mean(cs)))); UU.append((.5 + y * 2.4, .75 + x * 1.3))
            f.append(vi[a, b])
        FF.append(tuple(f))
    o_ = new_mesh('core', VV, FF, UU); return o_, hem(o_, True, 3)
def inside(ring_, p):
    """which points lie within an outline"""
    q = np.array(ring_) / 1000.; hit = np.zeros(len(p), bool)
    for (x0, y0), (x1, y1) in zip(q, np.roll(q, -1, 0)): hit ^= ((y0 > p[:, 1]) != (y1 > p[:, 1])) & (p[:, 0] < (x1 - x0) * (p[:, 1] - y0) / (y1 - y0 + 1e-12) + x0)
    return hit
BONE = [(-120, 104), (-104, 121), (-85, 131), (84, 138), (84, 116), (72, 108), (30, 112), (20, 108), (18, 80), (14, 70), (0, 55), (-9, 52), (-12, 20), (-10, -12), (11, -20), (8, -38), (-10, -57), (-26, -60), (-36, -48), (-38, -30), (-38, 0), (-37, 60), (-42, 92), (-60, 90), (-90, 97), (-110, 100)]
LEFT2 = [(-119, 42), (-117, 23), (-90, 20), (-62, 27), (-61, 40), (-66, 44), (-95, 40)]; LEFT3 = [(-136, 22), (-133, 4), (-115, -10), (-98, -13), (-75, -3), (-44, -2), (-42, 8), (-55, 24), (-66, 26), (-90, 20)]
RIGHT = [(18, 78), (12, 56), (20, 57), (42, 43), (80, 60), (81, 78), (100, 88), (96, 116), (80, 121), (68, 108), (40, 107), (22, 84)]; CUT = [(-1, -88), (30, -80), (37, -98), (22, -132), (-6, -152), (-13, -138), (-8, -105)]; FAT = [(-109, -80), (-96, -67), (-74, -79), (-65, -92), (-85, -98), (-106, -92)]
for name, parts, smear in (('porterhouse_half', [(BONE, 0, 0, 0), (LEFT2, 0, 0, 0), (LEFT3, .10, 4, -3), (RIGHT, 0, 0, 0), (CUT, -.5, 6, 10)], 1), ('porterhouse_end', [(BONE, 0, 0, 0), (FAT, .7, 30, 6), (CUT[:3] + [(18, -112), (-6, -106)], 1.1, 40, 8)], 2)):
    got = []; hems = []
    for ring_, turn, dx, dy in parts:
        q = open_.copy(); q.data = open_.data.copy(); bpy.context.scene.collection.objects.link(q); keep_verts(q, inside(ring_, co(q)[:, :2])); drop_islands(q, 40); v = co(q); m_ = v[:, :2].mean(0); c, s = math.cos(turn), math.sin(turn); z0 = plate_z(np.hypot(v[:, 0], v[:, 1]), PL); v[:, :2] = (v[:, :2] - m_) @ np.array([[c, s], [-s, c]]) + m_ + [dx / 1000., dy / 1000.]; v[:, 2] += plate_z(np.hypot(v[:, 0], v[:, 1]), PL) - z0; set_co(q, v); hems += list(core(q)) if ring_ is BONE else [hem(q, False, len(got))]; got.append(q)
    bpy.ops.object.select_all(action='DESELECT'); [q.select_set(True) for q in got]; bpy.context.view_layer.objects.active = got[0]; bpy.ops.object.join(); o = got[0]; bpy.ops.object.select_all(action='DESELECT'); [q.select_set(True) for q in hems]; bpy.context.view_layer.objects.active = hems[0]; bpy.ops.object.join(); hm = hems[0]; print('hem', len(hm.data.polygons)); tree = bvh([o, hm]); sd = lambda t: arrays(decimated(hm, t), (.5, .75, .25), tree, .42, .30); full = full_normals(o); print(name, 'tris', len(o.data.polygons))
    pl = plate_picture(512, tree, [(.1475, .1500, (.30, .06, .05))], 9 + smear, [((.40, .10, .05), 40, .0010, .02, -.04, .06), ((.12, .07, .05), 50, .0008, 0, 0, .06)], R=R0, prof=PL); streak = noise(n, 5, 41 + smear); juice = np.clip(smooth(.44, .62, noise(n, 5, 31) + .28 * (1 - np.hypot(X, Y) * 1.5)) * (.55 + .45 * smooth(.35, .6, streak)), 0, 1) * smooth(.84, .62, np.hypot(X, Y)); pl = pl * (1 - juice[..., None]) + pl * np.array([.70, .32, .19]) * juice[..., None]
    for k in range(9 * smear): r1 = np.random.default_rng(70 + k); x0, y0, a_ = r1.uniform(-.45, .45), r1.uniform(-.6, .1), r1.uniform(-.5, .5) + (0 if k % 2 else 1.5); u_, v_ = (X - x0) * math.cos(a_) - (Y + y0) * math.sin(a_), (X - x0) * math.sin(a_) + (Y + y0) * math.cos(a_); pl *= (1 - .10 * np.exp(-(v_ / .0035) ** 2) * smooth(.22, .16, abs(u_)))[..., None]          # the steak knife's marks
    save_png(f'{out}/plate_{name}.png', pl); tl = (.5, .5, .25) if smear == 1 else (.75, .5, .25); big, mid, small = (7600, 950, 150) if smear == 1 else (4600, 600, 100); P2 = lambda seg, prof: arrays(plate(prof, seg, R0), tl, tree, .95, .0)
    write_dish(f'{out}/{name}.bin', name, [join([food(big), sd(2600), P2(56, R)]), join([food(mid), sd(260), P2(20, [R[0], R[3], R[5], R[7], R[9], R[12], R[15]])]), join([food(small), sd(50), P2(10, [R[0], R[3], R[8], R[14]])])], 'grill', dict(plate=R0))
