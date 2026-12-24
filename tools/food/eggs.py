"""
Two eggs sunny side up, home fries, buttered rye. Eggs and potatoes are our own; the bread is the scan "Sliced Bread" by SmallpolyArt, CC-BY 4.0,
recolored to a light deli rye with caraway and toasted.
"""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from foodlib import *
from scipy.ndimage import map_coordinates, gaussian_filter
scan, out = sys.argv[1:3]; reset(); rng = np.random.default_rng(74); L = lambda a, b, t: a + (b - a) * t[..., None]
C = lambda *c: (np.array(c) / 255.) # picture colors, sRGB

# ---------------------------------------------------------------- eggs: one height field, cut along its own ragged edge
S, N = .128, 1024; g = (np.arange(N) + .5) / N * S - S / 2; X, Y = np.meshgrid(g, g); n1, n2, n3 = noise(N, 5, 1), noise(N, 14, 2), noise(N, 60, 3, 3); n4 = noise(N, 9, 11, 2)
YK = [(-.0235, .008, .0182, 1.0), (.0225, -.0075, .0175, .93)]
wx, wy = X + (n1 - .5) * .010, Y + (n4 - .5) * .010
blob = lambda x, y, r, k: np.exp(-((wx - x) ** 2 + (wy - y) ** 2) / (r * r) * k)
field = blob(-.026, .010, .034, 1) + blob(.024, -.010, .033, 1) + .55 * blob(-.010, -.026, .020, 1) + .4 * blob(.034, .020, .018, 1) + (n2 - .5) * .16 + (n3 - .5) * .05
EDGE = .40; e = field - EDGE; dist = ndimage.distance_transform_edt(e > 0) * S / N          # metres in from the ragged edge
thin = .0004 + .0017 * smooth(0, .006, dist); frill = np.exp(-((dist - .0016) / .0014) ** 2) * (.0011 * n2 + .0003) * (n1 > .35)
h = thin + frill + (n2 - .5) * .0007 * smooth(0, .004, dist); yolk = np.zeros((N, N)); veil = np.zeros((N, N)); alb = np.zeros((N, N))
for x, y, r, k in YK:
    d = np.hypot(X - x, Y - y) * (1 + .05 * np.sin(np.arctan2(Y - y, X - x) * 2 + x * 90)); t = np.hypot(wx - x, wy - y) + (n2 - .5) * .004
    a = 1 - smooth(r + .0065, r + .0125, t); h += a * .0034; alb = np.maximum(alb, a)                 # the thick white stands in a ring round the yolk
    dome = np.sqrt(np.clip(1 - (d / r) ** 2, 0, 1)); base = .0042; top = base + .0108 * k * dome ** .82; m = smooth(r * 1.015, r * .975, d)
    h = h * (1 - m) + np.maximum(h, top) * m; h -= .0010 * np.exp(-((d - r * 1.06) / .0011) ** 2); yolk = np.maximum(yolk, smooth(r * 1.0, r * .955, d)); veil = np.maximum(veil, smooth(r * .55, r * 1.0, d + (n1 - .5) * .012) * m)
bub = np.zeros((N, N))                                                                               # blisters set in the thin white
for _ in range(150):
    x, y = rng.uniform(-S / 2, S / 2, 2); i, j = int((y / S + .5) * N), int((x / S + .5) * N)
    if not (.0025 < dist[i, j] < .02) or alb[i, j] > .5: continue
    r = rng.uniform(.0004, .0017) ; q = np.hypot(X - x, Y - y) / r; b = np.clip(1 - q * q, 0, 1); h += b ** .5 * r * .32; bub = np.maximum(bub, np.exp(-((q - 1) / .22) ** 2) * .7)
col = np.ones((N, N, 3)) * C(243, 240, 229); col = L(col, C(228, 224, 206), .6 * smooth(.006, .0015, dist)); col = L(col, C(250, 248, 241), alb * .8); col *= (1 - .05 * n3 - .05 * n2)[..., None]
br = smooth(.0052, .0006, dist + (n2 - .5) * .006) * smooth(.36, .66, n1 + .25 * (n3 - .5)); col = L(col, C(206, 150, 78), np.clip(br * 1.1, 0, .85)); col = L(col, C(118, 62, 24), np.clip((br - .55) * 2.0, 0, .9) * (.4 + .6 * n3)); col = L(col, C(196, 178, 140), bub * .5)
yc = L(np.ones((N, N, 3)) * C(250, 164, 14), C(238, 128, 4), smooth(.3, .8, n1)); yc = L(yc, C(250, 206, 120), veil * .24); col = L(col, yc, yolk)
pep = np.zeros((N, N))
for _ in range(95): x, y = rng.normal(0, .024, 2); r = rng.uniform(.00016, .00045); pep = np.maximum(pep, (np.hypot((X - x) * rng.uniform(.7, 1.3), Y - y) < r) * rng.uniform(.6, 1))
col = L(col, C(44, 34, 28), pep); inside = e > 0; col = fill_gaps(col, inside); save_png(f'{out}/eggs.png', col)
at = lambda a, x, y: map_coordinates(a, [(y / S + .5) * N - .5, (x / S + .5) * N - .5], order=1, mode='nearest')
EX, EY, ROT = -.034, -.026, .25                                                                       # where the eggs lie on the plate
def eggs(m, rim_drop=True):
    u = (np.arange(m + 1) / m - .5) * S; gx, gy = np.meshgrid(u, u); lv = at(e, gx, gy)
    # pull the outer row of points onto the edge so the outline follows the picture
    gy_e, gx_e = np.gradient(gaussian_filter(e, 6), S / N); s = np.hypot(gx_e, gy_e) + 1e-6; near = (lv < 0) & (lv > -.35)
    for _ in range(6): l = at(e, gx, gy); st = np.where(near, np.clip(-l / at(s, gx, gy), -S / m, S / m), 0); gx = gx + st * at(gx_e / s, gx, gy) * .8; gy = gy + st * at(gy_e / s, gx, gy) * .8
    ok = (lv >= 0) | (near & (abs(at(e, gx, gy)) < .02)); idx = -np.ones(gx.shape, int); idx[ok] = np.arange(ok.sum()); F = []
    for i in range(m):
        for j in range(m):
            q = [idx[i, j], idx[i, j + 1], idx[i + 1, j + 1], idx[i + 1, j]]
            if min(q) >= 0: F += [(q[0], q[1], q[2]), (q[0], q[2], q[3])]
            elif sum(k >= 0 for k in q) == 3: F.append(tuple(k for k in q if k >= 0))
    x, y = gx[ok], gy[ok]; z = at(h, x, y); z = np.where(lv[ok] < 0, 0, z); c, sn = math.cos(ROT), math.sin(ROT); wx_, wy_ = EX + x * c - y * sn, EY + x * sn + y * c
    o = new_mesh('eggs', np.c_[wx_, wy_, z + plate_z(np.hypot(wx_, wy_)) + .0002], F, np.c_[x / S + .5, y / S + .5]); return o, x, y
def egg_props(x, y): yk = at(yolk, x, y); return np.clip(.80 + .2 * yk - .45 * at(np.clip(br, 0, 1), x, y), .2, 1), np.clip(.55 + .4 * yk, 0, 1)

# ---------------------------------------------------------------- rye toast from the scanned slice
b0, px = load_scan(scan); V = co(b0); V -= (V.min(0) + V.max(0)) / 2; V *= [.112 / .145, .112 / .145, .0125 / .022]; V[:, 2] -= V[:, 2].min(); set_co(b0, V); H, W = px.shape[:2]
from PIL import Image, ImageDraw
lum = px.mean(2, keepdims=True); crust = smooth(.10, .26, px[..., 0] - px[..., 2]) * smooth(.80, .55, px.max(2)); rye = L(lum * np.array([1.06, .94, .74]), lum * np.array([1.3, .74, .40]) * .8, crust)
import bmesh
from mathutils import Euler, Matrix
# the slice seen straight from above, as a picture and a relief: a clean slab carries it with a tenth of the scan's triangles
TW, TN = .118, 768; tb = bvh([b0]); q = (np.arange(TN) + .5) / TN * TW - TW / 2; me = b0.data; li = loops(b0); uvb = uvs(b0); polyuv = [[uvb[k] for k in p.loop_indices] for p in me.polygons]; polyv = [[me.vertices[k].co for k in p.vertices] for p in me.polygons]
from mathutils.geometry import barycentric_transform
top = np.zeros((TN, TN, 3)); th = np.full((TN, TN), -1.)
for a in range(0, TN, 2):
    for b in range(0, TN, 2):
        hit = tb.ray_cast(Vector((q[b], q[a], .1)), Vector((0, 0, -1)))
        if hit[0] is None: continue
        f = hit[2]; w = barycentric_transform(hit[0], *polyv[f][:3], *(Vector((*u, 0)) for u in polyuv[f][:3])); top[a:a + 2, b:b + 2] = sample(rye, np.array([[w.x, w.y]]))[0]; th[a:a + 2, b:b + 2] = hit[0].z
ins = ndimage.binary_fill_holes(ndimage.binary_opening(th > .003, iterations=4)); td = (ndimage.distance_transform_edt(ins) - ndimage.distance_transform_edt(~ins)) * TW / TN; med = float(np.median(th[ins])); th = np.where(th > 0, th, med)
top = ndimage.gaussian_filter(fill_gaps(top, ins & (th > .004)), (.6, .6, 0)); deep = smooth(.0, .012, td) * np.clip(smooth(.25, .62, noise(TN, 4, 40)) * .8 + .5 * (noise(TN, 70, 41, 3) - .3), 0, 1)          # browned on the grill, pores left pale
lm = top.mean(2, keepdims=True); top = L(top, C(186, 112, 44) * (lm / .66) ** 1.5, .78 * deep); top = np.clip(top + (lm - ndimage.gaussian_filter(lm, (7, 7, 0))) * .9, .03, 1)
k = Image.new('L', (TN, TN)); d = ImageDraw.Draw(k)
for _ in range(95): x, y = rng.uniform(0, TN, 2); a = rng.uniform(0, 3.2); r_ = rng.uniform(3.2, 5.2); d.line([(x, y), (x + r_ * 2.2 * math.cos(a), y + r_ * 2.2 * math.sin(a))], fill=int(rng.uniform(150, 235)), width=3)
top = L(top, C(66, 42, 26), ndimage.gaussian_filter(np.array(k) / 255., .7) * smooth(.004, .008, td)); bt = smooth(.42, .60, noise(TN, 5, 77, 3)) * smooth(.006, .014, td); top = L(top, top * np.array([.96, .80, .48]), bt * .6)   # butter soaked in
strip = int(TN * .085); xs = np.linspace(0, 1, TN); cs = noise(TN, 24, 50, 5)[:strip]; crs = L(np.ones((strip, TN, 3)) * C(168, 104, 52), C(112, 62, 28), cs) * (.9 + .25 * noise(TN, 90, 51, 2)[:strip, :, None]); cut = L(np.ones((strip, TN, 3)) * C(206, 170, 116), C(150, 112, 66), smooth(.45, .75, noise(TN, 44, 52, 3)[:strip])); cut *= (1 - .55 * smooth(.72, .8, noise(TN, 60, 53, 2)[:strip]))[..., None]; cut[:int(strip * .16)] = cut[:int(strip * .16)] * .78; cut[-int(strip * .16):] *= .78
pic = np.zeros((TN, TN, 3)); m0 = int(TN * .19); pic[m0:] = ndimage.zoom(top, ((TN - m0) / TN, 1, 1), order=1); pic[:strip] = crs; pic[strip + 8:2 * strip + 8] = cut; pic[2 * strip + 8:m0] = crs[:1].mean(); save_png(f'{out}/rye.png', pic)
def slab(m, sgn, thick=.0115):
    """half a slice: the scanned outline, cut on the diagonal; sides are crust or, along the cut, crumb"""
    nx, ny = .52 * sgn, .854 * sgn; fld = lambda x, y: np.minimum(map_coordinates(td, [(y / TW + .5) * TN - .5, (x / TW + .5) * TN - .5], order=1, mode='nearest'), x * nx + y * ny); u = (np.arange(m + 1) / m - .5) * TW; gx, gy = np.meshgrid(u, u); h0 = TW / m
    f0 = fld(gx, gy); near = (f0 < 0) & (f0 > -h0 * 1.05)
    for _ in range(8): f = fld(gx, gy); d = 3e-4; ax, ay = (fld(gx + d, gy) - fld(gx - d, gy)) / (2 * d), (fld(gx, gy + d) - fld(gx, gy - d)) / (2 * d); st = np.where(near, -f, 0); gx = gx + st * ax * .7; gy = gy + st * ay * .7
    ok = (f0 >= 0) | (near & (fld(gx, gy) > -h0 * .12)); ix = -np.ones(gx.shape, int); ix[ok] = np.arange(ok.sum()); F = []
    for a in range(m):
        for b in range(m):
            k = [ix[a, b], ix[a, b + 1], ix[a + 1, b + 1], ix[a + 1, b]]; g_ = [w for w in k if w >= 0]
            if len(g_) == 4: F += [(k[0], k[1], k[2]), (k[0], k[2], k[3])]
            elif len(g_) == 3: F.append(tuple(g_))
    x, y = gx[ok], gy[ok]; ed = fld(x, y); zt = thick + np.clip(map_coordinates(ndimage.gaussian_filter(th, 3), [(y / TW + .5) * TN - .5, (x / TW + .5) * TN - .5], order=1) - med, -.002, .001) * .7 - .0012 * smooth(.004, 0, ed); n = len(x); V = np.c_[x, y, zt]; UV = np.c_[x / TW + .5, .19 + .81 * (y / TW + .5)]
    cnt = {}
    for f in F:
        for a, b in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0])): cnt[(a, b)] = 1
    rim = [(a, b) for a, b in cnt if (b, a) not in cnt]; VV, UU, FF = [V], [UV], list(F); o = n; run = 0
    for a, b in rim:
        cutf = abs((x[a] + x[b]) / 2 * nx + (y[a] + y[b]) / 2 * ny) < .0016; v0 = .012 if not cutf else .108; ln = math.hypot(x[a] - x[b], y[a] - y[b]); s0, s1 = [(np.dot((x[k], y[k]), (-ny, nx)) / TW * .9 + .5) if cutf else (math.atan2(y[k], x[k]) / 6.2832 + .5) for k in (a, b)]
        if abs(s0 - s1) > .5: s1 = s0
        VV.append([V[a], V[b], [x[b], y[b], 0], [x[a], y[a], 0]]); UU.append([[s0, v0 + .066], [s1, v0 + .066], [s1, v0], [s0, v0]]); FF += [(o, o + 2, o + 1), (o, o + 3, o + 2)]; o += 4
    V2 = np.concatenate([np.asarray(v, float) for v in VV]); U2 = np.concatenate([np.asarray(v, float) for v in UU]); base = len(V2); V2 = np.r_[V2, V * [1, 1, 0]]; U2 = np.r_[U2, UV]; FF += [(f[2] + base, f[1] + base, f[0] + base) for f in F]; return new_mesh('toast', V2, FF, U2)
def halves(m):
    r = [slab(m, s_) for s_ in (1, -1)]
    for o, (loc, rot) in zip(r, POSE): o.data.transform(Matrix.Translation(loc) @ Euler(rot).to_matrix().to_4x4()); o.data.update()
    return r
POSE = [((-.046, .050, .0135), (.26, .05, 3.0)), ((.012, .056, .0215), (.30, -.12, -.12))]

# ---------------------------------------------------------------- home fries: cut pieces, tumbled onto the plate, fried where edges stand out
scn = bpy.context.scene; bpy.ops.rigidbody.world_add(); KS = 25.; scn.gravity = (0, 0, -9.81 * 8)   # tumbled 25 times larger: the solver can't hold centimetres
chunks = []; hull = []
def chunk(i):
    w = rng.uniform([.0085, .0070, .0042], [.0130, .0102, .0080]); base = np.array([[a, b, c] for a in (-1, 1) for b in (-1, 1) for c in (-1, 1)], float) * w + rng.normal(0, .0021, (8, 3))
    if rng.random() < .45: base[4:, 2] *= rng.uniform(.3, .7)
    if rng.random() < .3: base = np.r_[base, [[0, 0, w[2] * 1.5]]]
    base = base * KS; bm = bmesh.new(); [bm.verts.new(p) for p in base]; r = bmesh.ops.convex_hull(bm, input=bm.verts); bmesh.ops.delete(bm, geom=[q for q in r['geom_interior'] + r['geom_unused'] if isinstance(q, bmesh.types.BMVert)], context='VERTS'); me = bpy.data.meshes.new('c'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('c', me); scn.collection.objects.link(o)
    a = rng.uniform(0, 6.28); q = rng.uniform(0, .020); o.location = tuple(KS * v for v in (.057 + q * math.cos(a), -.010 + 1.3 * q * math.sin(a), .035 + i * .019)); o.rotation_euler = rng.uniform(0, 6.28, 3); return o
pl0 = plate(RESTAURANT, 48, .1232); set_co(pl0, co(pl0) * KS); bpy.context.view_layer.objects.active = pl0; bpy.ops.rigidbody.object_add(type='PASSIVE'); pl0.rigid_body.collision_shape = 'MESH'; pl0.rigid_body.friction = .9; pl0.rigid_body.use_margin = True; pl0.rigid_body.collision_margin = .004
egg_block = new_mesh('eb', [[EX + x, EY + y, z] for x, y in ((-.05, -.05), (.054, -.05), (.054, .05), (-.05, .05)) for z in (0, .02)], [(0, 2, 3, 1), (2, 4, 5, 3), (4, 6, 7, 5), (6, 0, 1, 7), (1, 3, 5, 7)]); set_co(egg_block, co(egg_block) * KS); bpy.context.view_layer.objects.active = egg_block; bpy.ops.rigidbody.object_add(type='PASSIVE'); egg_block.rigid_body.collision_shape = 'CONVEX_HULL'
tube = [[(.058 + .034 * k * math.cos(t), -.010 + .049 * k * math.sin(t), z) for t in np.arange(24) * math.pi / 12] for k, z in ((1, .006), (1.05, .75))]; wall = new_mesh('w', tube[0] + tube[1], [(k, (k + 1) % 24, 24 + (k + 1) % 24, 24 + k) for k in range(24)]); set_co(wall, co(wall) * KS); bpy.context.view_layer.objects.active = wall; bpy.ops.rigidbody.object_add(type='PASSIVE'); wall.rigid_body.collision_shape = 'MESH'; wall.rigid_body.friction = .1; wall.rigid_body.kinematic = True; wall.keyframe_insert('location', frame=110); wall.location.z = .9 * KS; wall.keyframe_insert('location', frame=135)
chunks = [chunk(i) for i in range(33)]
for o in chunks: bpy.context.view_layer.objects.active = o; bpy.ops.rigidbody.object_add(type='ACTIVE'); o.rigid_body.mass = 1.; o.rigid_body.friction = .95; o.rigid_body.linear_damping = .3; o.rigid_body.angular_damping = .6; o.rigid_body.use_margin = True; o.rigid_body.collision_margin = .004
scn.rigidbody_world.substeps_per_frame = 20; scn.rigidbody_world.solver_iterations = 30; scn.rigidbody_world.point_cache.frame_end = 175
for f in range(1, 176): scn.frame_set(f)
dg = bpy.context.evaluated_depsgraph_get(); mats = [Matrix.Scale(1 / KS, 4) @ o.evaluated_get(dg).matrix_world for o in chunks]; bpy.ops.rigidbody.world_remove()
for o, m in zip(chunks, mats): o.matrix_world = m
bpy.data.objects.remove(pl0); bpy.data.objects.remove(wall); bpy.data.objects.remove(egg_block)
keep = [o for o in chunks if math.hypot(o.matrix_world.translation.x, o.matrix_world.translation.y) < .100 and o.matrix_world.translation.z > 0 and o.matrix_world.translation.x > .012]; print('potato pieces', len(keep), [tuple(round(v, 3) for v in o.matrix_world.translation) for o in chunks[:4]])
for o in keep:
    o.data.transform(o.matrix_world); o.matrix_world.identity(); bv = o.modifiers.new('b', 'BEVEL'); bv.width = .0030; bv.segments = 3; bv.limit_method = 'NONE'; su = o.modifiers.new('s', 'SUBSURF'); su.levels = 2; su.subdivision_type = 'SIMPLE'; t = bpy.data.textures.new('t', 'CLOUDS'); t.noise_scale = .0075; dp = o.modifiers.new('d', 'DISPLACE'); dp.texture = t; dp.texture_coords = 'GLOBAL'; dp.strength = .0040; dp.mid_level = .55
def spuds():
    dg = bpy.context.evaluated_depsgraph_get(); bm = bmesh.new()
    for o in keep: me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bm.from_mesh(me)
    me = bpy.data.meshes.new('spuds'); bm.to_mesh(me); bm.free(); q = bpy.data.objects.new('spuds', me); scn.collection.objects.link(q); me.shade_smooth(); return q
hi = spuds()
for o in keep: o.hide_render = True
bpy.context.view_layer.objects.active = hi; [q.select_set(False) for q in scn.objects]; hi.select_set(True)
def box_uv(o, pieces):
    """six flat views a piece, chosen by its calmed shading so islands stay whole; each view has its own cell"""
    me = o.data; cen = np.empty(len(me.polygons) * 3); me.polygons.foreach_get('center', cen); cen = cen.reshape(-1, 3); vn = full_normals(o, 14)[1]; P = co(o); li = loops(o); uv = np.zeros((len(li), 2)); g = math.ceil(math.sqrt(len(pieces) * 6)); lab = ndimage_label(me, len(P)); nx_ = {}
    for p in me.polygons:
        vi = list(p.vertices); n = vn[vi].mean(0); a = int(abs(n).argmax()); f = a * 2 + (n[a] > 0); r = lab[vi[0]]; cell = nx_.setdefault((r, f), len(nx_)); c, R = box[r]; ax = [(1, 2), (0, 2), (0, 1)][a]
        for q in p.loop_indices: d = (P[li[q]] - c) / R; uv[q] = ((cell % g) + .5 + d[ax[0]] * .46, (cell // g) + .5 + d[ax[1]] * .46)
    l = me.uv_layers.new(name='UVMap') if not me.uv_layers else me.uv_layers[0]; l.data.foreach_set('uv', (uv / g).ravel())
def ndimage_label(me, n):
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    e = np.empty(len(me.edges) * 2, int); me.edges.foreach_get('vertices', e); e = e.reshape(-1, 2); return connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)), directed=False)[1]
weld(hi); lab_ = ndimage_label(hi.data, len(hi.data.vertices)); PP = co(hi); box = {r: ((PP[lab_ == r].min(0) + PP[lab_ == r].max(0)) / 2, (PP[lab_ == r].max(0) - PP[lab_ == r].min(0)).max() / 2) for r in range(lab_.max() + 1)}; box_uv(hi, box)
P = co(hi); K = full_normals(hi, 1)[1]
# fried color per point of the picture: brown where edges stand out and where a face lay on the grill, pale inside
im = bpy.data.images.new('spuds', 1024, 1024, float_buffer=True); mt = bpy.data.materials.new('p'); mt.use_nodes = True; nt = mt.node_tree; ti = nt.nodes.new('ShaderNodeTexImage'); ti.image = im; nt.nodes.active = ti; ge = nt.nodes.new('ShaderNodeNewGeometry'); em = nt.nodes.new('ShaderNodeEmission'); nt.links.new(em.outputs[0], nt.nodes['Material Output'].inputs[0]); hi.data.materials.append(mt)
scn.render.engine = 'CYCLES'; scn.cycles.samples = 1; scn.render.bake.margin = 6; ch = []
for sock in ('Position', 'Pointiness'):
    if sock == 'Position': vm = nt.nodes.new('ShaderNodeVectorMath'); vm.operation = 'MULTIPLY_ADD'; vm.inputs[1].default_value = (4, 4, 4); vm.inputs[2].default_value = (.5, .5, .5); nt.links.new(ge.outputs[sock], vm.inputs[0]); nt.links.new(vm.outputs[0], em.inputs[0])
    else: nt.links.new(ge.outputs[sock], em.inputs[0])
    bpy.ops.object.bake(type='EMIT'); ch.append(np.array(im.pixels[:], np.float32).reshape(1024, 1024, 4)[:, :, :3].copy())
pos, pt = (ch[0] - .5) / 4, ch[1][..., 0]
def n3d(p, scale, seed): r = np.random.default_rng(seed).random((48, 48, 48)); q = (p / scale) % 48; return map_coordinates(r, [q[..., i] for i in range(3)], order=1, mode='grid-wrap')
f1, f2, f3 = n3d(pos, .0042, 1), n3d(pos, .0011, 2), n3d(pos, .00042, 3); piece = n3d(pos, .021, 4); fry = np.clip(smooth(.49, .56, pt) * .75 + smooth(.42, .85, f1 * .6 + piece * .4) * .8 + (f2 - .5) * .45, 0, 1); used = abs(pos).sum(2) < .6
pc = L(np.ones((1024, 1024, 3)) * C(236, 196, 104), C(214, 146, 52), smooth(.05, .5, fry)); pc = L(pc, C(150, 82, 26), smooth(.42, .82, fry)); pc = L(pc, C(72, 36, 14), smooth(.82, 1.0, fry + (f3 - .5) * .25) * .8); pc *= (1.05 - .22 * f3 * f2 - .10 * f2)[..., None]; pap = (f3 > .93) & (f1 > .35); pc = L(pc, C(150, 48, 18), pap * .7); pc = L(pc, C(40, 30, 22), ((n3d(pos, .0005, 9) > .975) * .8)); save_png(f'{out}/homefries.png', pc)
fryv = lambda o: sample(fry[..., None], uvs(o))

# ---------------------------------------------------------------- the plate
def scene(m_egg, t_bread, t_spud):
    eg, x, y = eggs(m_egg); hv = halves(t_bread); sp = decimated(hi, t_spud); return eg, x, y, hv, sp
E0, x0, y0, H0, SP0 = scene(150, 60, 30000); tree = bvh([E0, *H0, SP0]); fulls = [full_normals(E0), full_normals(H0[0]), full_normals(H0[1]), full_normals(SP0, 7)]
pl = plate_picture(512, tree, [(.1085, .1125, (.10, .27, .19)), (.1145, .1155, (.10, .27, .19))], 8, [((.56, .34, .14), 40, .0006, .045, -.02, .03), ((.42, .25, .12), 26, .0007, .0, .05, .03)]); save_png(f'{out}/plate_eggs.png', pl)
def food(m_egg, t_bread, t_spud):
    eg, x, y, hv, sp = scene(m_egg, t_bread, t_spud); w, s = egg_props(x, y); P = co(hv[0]); o = [arrays(eg, (0, .5, .25), tree, w, s, full=fulls[0])]
    for q, f in zip(hv, fulls[1:3]): o.append(arrays(q, (.25, .5, .25), tree, .16 + .5 * smooth(.55, .8, noise(64, 5, 77)[(co(q)[:, 1] * 400).astype(int) % 64, (co(q)[:, 0] * 400).astype(int) % 64]), .22, full=f))
    fv = np.zeros(len(sp.data.vertices)); fv[loops(sp)] = sample(fry[..., None], uvs(sp))[:, 0]; o.append(arrays(sp, (0, .75, .25), tree, np.clip(.62 - .22 * fv, .2, 1), .35 - .25 * fv, full=fulls[3])); return o
P1 = lambda seg, prof: arrays(plate(prof, seg, .1232), (.5, .25, .25), tree, .95, .0)
R = RESTAURANT; write_dish(f'{out}/eggs.bin', 'eggs', [join(food(54, 22, 5200) + [P1(56, R)]), join(food(20, 7, 640) + [P1(20, [R[0], R[3], R[5], R[7], R[9], R[12], R[15]])]), join(food(8, 3, 70) + [P1(10, [R[0], R[3], R[8], R[14]])])], 'counter', dict(plate=.1232))
