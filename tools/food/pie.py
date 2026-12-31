"""A slice of apple pie on a coffee-shop plate: untouched, half eaten from the point, finished. All our own."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from foodlib import *
from PIL import Image, ImageDraw
from mathutils import Matrix
out = sys.argv[2]; reset(); C = lambda *c: np.array(c) / 255.; L = lambda a, b, t: a + (b - a) * np.asarray(t)[..., None]; N = 1024; g = (np.arange(N) + .5) / N; U, V_ = np.meshgrid(g, g); rng = np.random.default_rng(45)
RP, HALF, H0 = .112, math.radians(25), .030; PR0 = .092; PLATE = [(r * PR0 / .1232, z * .82) for r, z in RESTAURANT]          # a 7 1/4 in plate
n1, n2, n3, n4 = noise(N, 6, 1), noise(N, 22, 2), noise(N, 90, 3), noise(N, 220, 4, 2)
# one picture: lower half = the top crust from above (radius up, angle across), then two bands: the cut sides, and the outer crust
fl = smooth(.35, .75, n1 * .5 + n2 * .5); cr = L(np.ones((N, N, 3)) * C(228, 180, 108), C(190, 118, 50), fl); cr = L(cr, C(140, 74, 28), smooth(.62, .82, n2 * .6 + n3 * .4) * .7); cr = L(cr, C(240, 208, 150), smooth(.58, .75, n3) * .25); bl = smooth(.68, .74, noise(N, 34, 9, 3)); cr = L(cr, C(160, 90, 36), bl * .45); vq = V_ / .5
cr = L(cr, C(150, 82, 32), smooth(.86, .98, vq) * .6); sug = Image.new('L', (N, N)); d = ImageDraw.Draw(sug)
for _ in range(1500): x, y = rng.uniform(0, N, 2); s_ = rng.uniform(1.2, 2.8); d.rectangle((x, y, x + s_, y + s_), fill=int(rng.uniform(110, 230)))
cr = L(cr, np.array([.98, .96, .90]), np.asarray(sug, float) / 255. * .8); cr *= (.93 + .14 * n4)[..., None]
sl = np.minimum(abs((U - .30) + (vq - .55) * .18) + smooth(.17, .20, abs(vq - .55)) * 9, abs((U - .70) - (vq - .52) * .18) + smooth(.17, .20, abs(vq - .52)) * 9); cr = L(cr, C(120, 60, 22), smooth(.030, .016, sl) * .8); cr = L(cr, C(74, 34, 12), smooth(.014, .006, sl))          # two steam slits
HB = N // 4; im = Image.new('RGB', (N, HB), (168, 104, 42)); d = ImageDraw.Draw(im)
for t in range(120):
    f = t / 120; x, y = rng.uniform(-40, N + 40), rng.uniform(20, HB - 26); w, h = rng.uniform(80, 200), rng.uniform(34, 68); a = rng.normal(0, .13); c = np.array([238, 204, 128]) * rng.uniform(.84, 1.05); bow = rng.uniform(-10, 10)
    up = [(x + w * (k / 8 - .5) * math.cos(a) - (-h / 2 * math.sin(math.pi * (k + .5) / 9) + bow * math.sin(math.pi * k / 8)) * math.sin(a), y + w * (k / 8 - .5) * math.sin(a) + (-h / 2 * math.sin(math.pi * (k + .5) / 9) + bow * math.sin(math.pi * k / 8)) * math.cos(a)) for k in range(9)]; dn = [(x + w * (k / 8 - .5) * math.cos(a) - (h / 2 * math.sin(math.pi * (k + .5) / 9) + bow * math.sin(math.pi * k / 8)) * math.sin(a), y + w * (k / 8 - .5) * math.sin(a) + (h / 2 * math.sin(math.pi * (k + .5) / 9) + bow * math.sin(math.pi * k / 8)) * math.cos(a)) for k in range(9)][::-1]
    q = lambda m: tuple(int(max(0, min(255, v * m))) for v in c); d.polygon([(p[0] + 2, p[1] + 5) for p in up + dn], fill=(158, 98, 40)); d.polygon(up + dn, fill=q(.97)); d.line(up, fill=q(1.12), width=3); [d.line([(x + rng.normal(0, w * .3), y + rng.normal(0, h * .2)), (x + rng.normal(0, w * .3), y + rng.normal(0, h * .2))], fill=q(.88), width=2) for _ in range(2)]
side = ndimage.gaussian_filter(np.asarray(im, float)[::-1] / 255., (1, 1, 0)); vb = np.linspace(0, 1, HB)[:, None]; cin = smooth(.68, .8, noise(N, 60, 11, 3)[:HB]); side = L(side, C(110, 54, 20), cin * .35); eb = (noise(N, 18, 12)[:HB] - .5) * .05
side = L(side, C(222, 184, 122) * (.88 + .2 * n3[:HB])[..., None], smooth(.165, .140, vb + eb)); side = L(side, C(176, 112, 52), smooth(.030, .012, vb + eb)); side = L(side, C(228, 186, 116) * (.86 + .25 * n3[:HB])[..., None], smooth(.850, .880, vb + eb)); side = L(side, C(172, 104, 44), smooth(.965, .985, vb + eb))
rimp = L(np.ones((HB, N, 3)) * C(206, 142, 70), C(146, 80, 30), smooth(.3, .75, n2[:HB])); rimp = L(rimp, C(228, 180, 106), smooth(.55, .1, vb) * .5); rimp *= (.92 + .16 * n4[:HB])[..., None]; save_png(f'{out}/pie.png', np.r_[cr[:N // 2], side, rimp])
relief = noise(256, 7, 30, 4); RB = lambda x, y: ndimage.map_coordinates(relief, [np.atleast_1d((y / .16 + .5) * 255), np.atleast_1d((x / .16 + .5) * 255)], order=1) - .5
def inside(r0):
    """where the fork has been: the point is gone, the front is ragged"""
    return (lambda a: 0.0) if r0 == 0 else (lambda a: r0 + .0035 * math.sin(a * 11 + 1) + .0012 * math.sin(a * 29))
def pie(k, r0):
    m, n = [(22, 18), (7, 6), (3, 2)][k]; st = inside(r0); V, F, UV = [], [], []; top = np.zeros((m + 1, n + 1, 3))
    for i in range(m + 1):
        for j in range(n + 1):
            a = (j / n * 2 - 1) * HALF; lo = max(st(a), .0003); r = lo + (RP - lo) * i / m; x, y = r * math.sin(a), r * math.cos(a); f = r / RP; z = H0 + .0055 * math.sin(math.pi * min(1, f * .95)) - .004 * smooth(.86, .97, f) + float(RB(x, y)[0]) * .0058 + .0052 * smooth(.90, .97, f) * (.75 + .5 * math.sin(a * 34)); top[i, j] = (x, y, z); V.append((x, y, z)); UV.append(((a / HALF + 1) / 2 * .96 + .02, .01 + .48 * f))
    w = n + 1; F += [(i * w + j, i * w + j + 1, (i + 1) * w + j + 1, (i + 1) * w + j) for i in range(m) for j in range(n)]; parts = [new_mesh('top', V, F, UV)]
    if sum(p.normal.z for p in parts[0].data.polygons) < 0: parts[0].data.flip_normals()
    def wall(edge, v0, v1, lumps, rows, sgn, sl_=0., u0=0.):
        edge = np.array(edge); q = np.r_[0, np.cumsum(np.hypot(*np.diff(edge[:, :2], axis=0).T))]; d_ = np.gradient(edge[:, :2], axis=0); d_ /= np.linalg.norm(d_, axis=1)[:, None] + 1e-9; nn = np.c_[d_[:, 1], -d_[:, 0]] * sgn; V, UV = [], []
        for i, p in enumerate(edge):
            for j in range(rows + 1): v = j / rows; off = lumps * (relief[int(v * 90 + 40) % 256, int(q[i] * 1500 + u0 * 200) % 256] - .5) * math.sin(math.pi * v) * 2 - .0022 * smooth(.05, .18, v) * smooth(.95, .86, v) * (lumps > 0) + sl_ * (1 - v); off *= smooth(0, .010, q[i]) if sl_ == 0 else 1; V.append((*(p[:2] + nn[i] * off), .0 + p[2] * v)); UV.append((u0 + q[i] / .19, v0 + (v1 - v0) * v))
        w_ = rows + 1; o = new_mesh('wall', V, [(i * w_ + j, i * w_ + j + 1, (i + 1) * w_ + j + 1, (i + 1) * w_ + j) for i in range(len(edge) - 1) for j in range(rows)], UV); c = np.array([0, RP * .6]); W = co(o)[:, :2]; vn = np.array([v.normal[:2] for v in o.data.vertices]); [o.data.flip_normals() if (vn * (W - edge[:, :2].mean(0) + (edge[:, :2].mean(0) - c))).sum() < 0 else 0]; return o
    rw = [9, 3, 1][k]; parts += [wall(top[:, 0], .502, .748, .0052, rw, 1), wall(top[:, n], .502, .748, .0052, rw, -1, u0=.36), wall(top[m, :], .752, .998, 0, max(1, rw // 2), 1, sl_=-.004)]
    if r0: parts.append(wall(top[0, :], .502, .748, .0060, rw, 1, u0=.2))
    return parts
def rubble(n, r0):
    """bits of apple and flakes of crust that fell off the fork"""
    r = np.random.default_rng(int(r0 * 1000) + 3); P = []; o = []
    for _ in range(n):
        import bmesh
        b = bmesh.new(); s_ = r.uniform(.0016, .0052); [b.verts.new(p) for p in r.normal(0, 1, (8, 3)) * [s_, s_ * .7, s_ * .35]]; h = bmesh.ops.convex_hull(b, input=b.verts); bmesh.ops.delete(b, geom=list({q for q in h['geom_interior'] + h['geom_unused'] if isinstance(q, bmesh.types.BMVert)}), context='VERTS'); me = bpy.data.meshes.new('bit'); b.to_mesh(me); b.free(); ob = bpy.data.objects.new('bit', me); bpy.context.scene.collection.objects.link(ob); a, q = r.uniform(0, 6.28), math.sqrt(r.random()) * .046; x, y = q * math.cos(a), q * math.sin(a) - .010; v = co(ob); l = me.uv_layers.new(name='UVMap'); u0, v0 = r.uniform(.1, .8), (r.uniform(.56, .68) if r.random() < .5 else r.uniform(.1, .35)); l.data.foreach_set('uv', (v[loops(ob)][:, :2] * 9 + [u0, v0]).ravel()); set_co(ob, v - [0, 0, v[:, 2].min()] + [x, y, float(plate_z(math.hypot(x, y), PLATE))]); face_out(ob); me.shade_smooth(); o.append(ob)
    return o
T_PIE = (0, 0, .5); STAGE = dict(pie=(0., (.5, 0, .25), 5, 2), pie_half=(.058, (.5, .25, .25), 34, 9), pie_end=(None, (0, .5, .25), 60, 13))
for name, (r0, tile, crumbs, bits) in STAGE.items():
    def scene(k):
        it = []
        if r0 is not None:
            for o in pie(k, r0): o.data.transform(Matrix.Translation((.006, -.062, .0046)) @ Matrix.Rotation(-.22, 4, 'Z')); o.data.update(); w = .34 if o.name.startswith('top') else .30 if False else .72; it.append((o, T_PIE, w, .30 if o.name.startswith('top') else .6))
        return it + ([(o, T_PIE, .6, .5) for o in rubble(bits, r0 or 0.)] if k < 2 else [])
    S0 = scene(0); tree = bvh([q[0] for q in S0]); pl = plate_picture(512, tree, [(.0815, .0835, (.36, .20, .12))], 33, [((.76, .52, .28), crumbs, .0009, .0, -.01, .032), ((.50, .28, .12), crumbs // 2, .0007, .0, -.01, .034)], R=PR0, prof=PLATE); y, x = np.mgrid[0:512, 0:512] / 512 - .5
    if name != 'pie': sy = smooth(.52, .66, noise(512, 8, 41, 4) + .30 * (1 - np.hypot(x, y + .10) * 3.4)) * smooth(.36, .28, np.hypot(x, y)); str_ = .72 + .10 * np.sin((x * .8 + y) * 90 + 6 * noise(512, 5, 42)) + .36 * (noise(512, 24, 43) - .5); pl = L(pl, pl * np.array([.88, .62, .30]), sy * str_ * (.85 if name == 'pie_end' else .65))
    save_png(f'{out}/plate_{name}.png', pl); P = PLATE
    def out_(k): seg, prof = [(48, P), (18, [P[0], P[3], P[5], P[7], P[9], P[12], P[15]]), (9, [P[0], P[3], P[8], P[14]])][k]; return join([arrays(o, t, tree, w, s) for o, t, w, s in (S0 if k == 0 else scene(k))] + [arrays(plate(prof, seg, PR0), tile, tree, .95, 0)])
    write_dish(f'{out}/{name}.bin', name, [out_(k) for k in range(3)], 'royal', {})
# ---- one bite in the fork's frame (as egg_bite in eggs.py: z up, tines toward -y): soft apple under a flake of crust
def forkful(m):
    q = np.random.default_rng(51); ph = q.uniform(0, 6.28, 6); an = np.linspace(0, 2 * math.pi, 4 * m + 1); an[-1] = 0; box_ = lambda t: 1 / np.maximum(abs(np.cos(t)), abs(np.sin(t))) ** .75; w = lambda t: .0088 * box_(t) * (1 + .08 * np.sin(3 * t + ph[0]) + .05 * np.sin(7 * t + ph[1])); P, T = [], []
    for z, s_, v in ((.0012, .86, .56), (.0040, 1.0, .60), (.0075, .97, .66), (.0105, .92, .70), (.0118, 1.02, .735)): e = s_ + (.05 * np.sin(5 * an + z * 900 + ph[2])); P.append(np.stack([w(an) * e * np.cos(an), -.0985 + w(an) * e * np.sin(an) * .92, np.full(len(an), z) + .0006 * np.sin(4 * an + ph[3])], -1)); T.append(np.stack([.15 + .25 * an / 6.2832, np.full(len(an), v)], -1))
    sd = grid_(P, T, 'side'); P, T = [], []
    for s_ in np.linspace(1.04, 0, max(2, m // 2) + 1): P.append(np.stack([w(an) * s_ * np.cos(an), -.0985 + w(an) * s_ * np.sin(an) * .92, .0119 + .0030 * max(0., 1 - s_ ** 2) ** .5 + .0008 * np.sin(3 * an + ph[4]) * s_], -1)); T.append(np.stack([.42 + .10 * s_ * np.cos(an), .22 + .10 * s_ * np.sin(an)], -1))
    return [(sd, .80, .6), (grid_(P, T, 'crust'), .34, .30)]
def grid_(P, T, name):
    P, T = np.array(P), np.array(T); a, b = P.shape[:2]; o = new_mesh(name, P.reshape(-1, 3), [(i * b + j, i * b + j + 1, (i + 1) * b + j + 1, (i + 1) * b + j) for i in range(a - 1) for j in range(b - 1)], T.reshape(-1, 2)); weld(o, 1e-6); return face_out(o)
res = []
for m in (9, 4, 2): it = forkful(m); t = bvh([q[0] for q in it]); res.append(join([arrays(o, T_PIE, t, w, s) for o, w, s in it]))
write_dish(f'{out}/pie_bite.bin', 'pie_bite', res, 'royal', dict(feet=[]))
