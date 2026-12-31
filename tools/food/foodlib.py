"""
Food bake: turns a scan (or our own sculpt) into a dish the game can draw. Needs Blender as a Python module (bpy 5.x), numpy, scipy, pillow.
Blender space here: metres, z up, the plate's foot at z = 0, the eater at -y. Written out as y up, the eater at +z.

A dish file is: uint32 length of a JSON header, the header, then one block per detail step: vertices (28 bytes each) and uint16 indices.
  vertex: int16 x3 position (header scale) + int16 0, int8 x4 normal, uint16 x2 uv, uint8 x4 (open sky from above, all-round openness, wetness,
  light passing through), uint8 x4 openness toward +x, +z, -x, -z
"""
import json, math, struct
import bpy, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from scipy import ndimage

def reset(): bpy.ops.wm.read_factory_settings(use_empty=True)

def new_mesh(name, V, F, UV=None):
    m = bpy.data.meshes.new(name); m.from_pydata(np.asarray(V).tolist(), [], [list(map(int, f)) for f in F]); m.update()
    if UV is not None:
        l = m.uv_layers.new(name='UVMap'); li = np.empty(len(m.loops), int); m.loops.foreach_get('vertex_index', li); l.data.foreach_set('uv', np.asarray(UV, float)[li].ravel())
    o = bpy.data.objects.new(name, m); bpy.context.scene.collection.objects.link(o); m.shade_smooth(); return o

def load_scan(path, part=None):
    """one object in world space with its first picture (float RGB, bottom row first)"""
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=path); ms = [o for o in set(bpy.data.objects) - before if o.type == 'MESH']
    for o in ms:
        w = o.matrix_world.copy(); o.parent = None; o.data.transform(w); o.matrix_world.identity()
    if part:                                       # several pieces: (join those whose name has `part`, hand the others back)
        mine = [q for q in ms if part in q.name]; rest = [q for q in ms if q not in mine]
        with bpy.context.temp_override(active_object=mine[0], object=mine[0], selected_editable_objects=mine, selected_objects=mine): bpy.ops.object.join()
        o = mine[0]
    else: o = max(ms, key=lambda q: len(q.data.polygons)); rest = []
    weld(o); used = [n.image for m in o.data.materials for n in m.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image and n.image.size[0] and n.image.colorspace_settings.name == 'sRGB']; im = (used or [i for i in bpy.data.images if i.size[0]])[0]; load_scan.rest = rest
    return o, np.array(im.pixels[:], np.float32).reshape(im.size[1], im.size[0], -1)[:, :, :3]

def weld(o, d=1e-6):
    """glTF splits vertices along picture seams; put them back together or every seam opens when the mesh is thinned"""
    import bmesh
    b = bmesh.new(); b.from_mesh(o.data); size = max(o.dimensions); bmesh.ops.remove_doubles(b, verts=b.verts, dist=d * size); b.to_mesh(o.data); b.free(); o.data.update(); o.data.shade_smooth()

def co(o): v = np.empty(len(o.data.vertices) * 3); o.data.vertices.foreach_get('co', v); return v.reshape(-1, 3)
def set_co(o, v): o.data.vertices.foreach_set('co', np.asarray(v, float).ravel()); o.data.update()
def loops(o): a = np.empty(len(o.data.loops), int); o.data.loops.foreach_get('vertex_index', a); return a
def uvs(o): a = np.empty(len(o.data.loops) * 2); o.data.uv_layers[0].data.foreach_get('uv', a); return a.reshape(-1, 2)
def sample(px, uv): H, W = px.shape[:2]; return px[np.clip((uv[:, 1] * H).astype(int), 0, H - 1), np.clip((uv[:, 0] * W).astype(int), 0, W - 1)]
def vert_color(o, px): c = np.zeros((len(o.data.vertices), 3)); c[loops(o)] = sample(px, uvs(o)); return c

def keep_verts(o, keep):
    import bmesh
    b = bmesh.new(); b.from_mesh(o.data); b.verts.ensure_lookup_table(); bmesh.ops.delete(b, geom=[v for v, k in zip(b.verts, keep) if not k], context='VERTS'); b.to_mesh(o.data); b.free(); o.data.update()
def drop_islands(o, least):
    import bmesh
    b = bmesh.new(); b.from_mesh(o.data); seen = set(); kill = []
    for v in b.verts:
        if v in seen: continue
        st = [v]; isl = [v]; seen.add(v)
        while st:
            for e in st.pop().link_edges:
                for w in e.verts:
                    if w not in seen: seen.add(w); st.append(w); isl.append(w)
        if len(isl) < least: kill += isl
    bmesh.ops.delete(b, geom=kill, context='VERTS'); b.to_mesh(o.data); b.free(); o.data.update()

def seat(o, prof=None, reach=.011):
    """open edges left by taking the scan's plate away go down onto ours, so no slice hangs over it on ragged teeth"""
    e = {}
    for p in o.data.polygons:
        for k in p.edge_keys: e[k] = e.get(k, 0) + 1
    b = np.unique([v for k, n in e.items() if n == 1 for v in k]).astype(int); V = co(o); z = plate_z(np.hypot(V[b, 0], V[b, 1]), prof or RESTAURANT); low = V[b, 2] - z < reach; V[b[low], 2] = np.minimum(V[b[low], 2], z[low] - .0012); set_co(o, V)

def skirt(o, reach=.011, prof=None):
    """like seat, for scans with gappy lower edges: a closed hem from every low open edge down to our plate"""
    import bmesh
    b = bmesh.new(); b.from_mesh(o.data); gz = lambda v: float(plate_z(math.hypot(v.co.x, v.co.y), prof or RESTAURANT)); e = [q for q in b.edges if q.is_boundary and all(v.co.z - gz(v) < reach for v in q.verts)]; g = bmesh.ops.extrude_edge_only(b, edges=e)['geom']
    for v in g:
        if isinstance(v, bmesh.types.BMVert): v.co.z = gz(v) - .0010
    b.to_mesh(o.data); b.free(); o.data.update(); o.data.shade_smooth()

def face_out(o, up=False):
    """every piece faces outward (closed shapes, piece by piece) or, for a skin seen from above, upward"""
    import bmesh
    b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.recalc_face_normals(b, faces=b.faces)
    if up and sum(f.normal.z * f.calc_area() for f in b.faces) < 0: bmesh.ops.reverse_faces(b, faces=b.faces)
    b.to_mesh(o.data); b.free(); o.data.update(); return o

def decimated(o, tris):
    d = o.copy(); d.data = o.data.copy(); bpy.context.scene.collection.objects.link(d); n = sum(len(p.vertices) - 2 for p in d.data.polygons)
    if n > tris:
        md = d.modifiers.new('d', 'DECIMATE'); md.ratio = tris / n; dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(d.evaluated_get(dg)); d.modifiers.clear(); d.data = me
    return d

def fill_gaps(px, used, reach=64):
    """spread island colors outward so small mips never mix in the empty parts"""
    ix = ndimage.distance_transform_edt(~used, return_distances=False, return_indices=True); return px[ix[0], ix[1]]
def used_mask(o, W, H):
    from PIL import Image, ImageDraw
    im = Image.new('L', (W, H)); d = ImageDraw.Draw(im); uv = uvs(o) * [W, H]
    for p in o.data.polygons: d.polygon([tuple(uv[i]) for i in p.loop_indices], fill=255, outline=255)
    return np.array(im) > 0

def bvh(objs):
    V, F = [], []; n = 0
    for o in objs: v = co(o); V += v.tolist(); F += [[i + n for i in p.vertices] for p in o.data.polygons]; n += len(v)
    return BVHTree.FromPolygons([Vector(v) for v in V], F)
def dirs(n):
    i = np.arange(n) + .5; z = 1 - i / n; a = i * math.pi * (3 - math.sqrt(5)); r = np.sqrt(1 - z * z); return np.c_[r * np.cos(a), r * np.sin(a), z]
D = dirs(72); UP = D[:, 2] > .8; SIDE = [(~UP) & (D[:, 0] * x + D[:, 1] * y > .5 * np.hypot(D[:, 0], D[:, 1])) for x, y in ((1, 0), (0, -1), (-1, 0), (0, 1))]   # +x, eater, -x, away
def openness(tree, P, N, off=6e-4, far=.25):
    """per point: from above, all round (cosine weighted), and toward the four sides"""
    out = np.zeros((len(P), 6)); dv = [Vector(d) for d in D]
    for i, (p, n) in enumerate(zip(P, N)):
        c = D @ n; o = Vector(p + n * off); hit = np.array([c[j] > .02 and tree.ray_cast(o, dv[j], far)[0] is None for j in range(len(D))]); f = c > .02
        q = lambda m: (hit & m).sum() / max(1, (f & m).sum())
        w = np.clip(c, 0, 1); out[i] = [q(UP), (hit * w).sum() / max(1e-6, w.sum()) if f.any() else 0, *(q(s) for s in SIDE)]
    return out

def in_air(tree):
    """for a piece in a hand: openness only knows the sky's half, so what faces down would come out black"""
    def f(P, N): o = openness(tree, P, N); d = np.clip(-N[:, 2], 0, 1); o[:, 1] = np.maximum(o[:, 1], d * .72); o[:, 2:] = np.maximum(o[:, 2:], (d > .15)[:, None] * .5); return o
    return f

def plate(profile, seg, uv_r):
    """lathe: profile = [(r, z)...] from the middle of the top round the lip to the foot. Top uv is flat from above; the underside reads the rim"""
    V, F, UV = [], [], []
    for r, z in profile:
        for k in range(seg): a = 2 * math.pi * k / seg; V.append((r * math.cos(a), r * math.sin(a), z)); UV.append((.5 + .5 * min(r, uv_r) / uv_r * .985 * math.cos(a), .5 + .5 * min(r, uv_r) / uv_r * .985 * math.sin(a)))
    for i in range(len(profile) - 1):
        for k in range(seg):
            a, b, c, d = i * seg + k, i * seg + (k + 1) % seg, (i + 1) * seg + (k + 1) % seg, (i + 1) * seg + k
            F.append((a, d, c, b) if profile[i][0] > 1e-6 else (a, d, c))
    return new_mesh('plate', V, F, UV)

def full_normals(o, passes=2):
    """the full scan's own shading, a little calmed; thinned steps borrow it so they don't turn into facets"""
    me = o.data; me.calc_loop_triangles(); T = np.empty(len(me.loop_triangles) * 3, int); me.loop_triangles.foreach_get('vertices', T); T = T.reshape(-1, 3); P = co(o)
    f = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); N = np.zeros_like(P)
    for k in range(3): np.add.at(N, T[:, k], f)
    N /= np.linalg.norm(N, axis=1)[:, None] + 1e-12
    for _ in range(passes):
        M = N * .5
        for a, b in ((0, 1), (1, 2), (2, 0)): np.add.at(M, T[:, a], N[T[:, b]] * .25); np.add.at(M, T[:, b], N[T[:, a]] * .25)
        N = M / (np.linalg.norm(M, axis=1)[:, None] + 1e-12)
    from scipy.spatial import cKDTree
    return cKDTree(P), N
def borrow(full, P, N):
    t, n = full; d, i = t.query(P, k=4); c = n[i]; w = np.clip((c * N[:, None]).sum(2), 0, 1) ** 2 / (d + 1e-5); q = (c * w[..., None]).sum(1); l = np.linalg.norm(q, axis=1); ok = l > 1e-9; N = N.copy(); N[ok] = q[ok] / l[ok, None]; return N

def arrays(o, tile, tree, wet, sss, open_override=None, full=None):
    """unwelded only where uv or normal differ. wet/sss: per-vertex arrays or numbers. tile = (u0, v0, size) in the sheet, v down"""
    me = o.data; me.calc_loop_triangles(); li = loops(o); uv = uvs(o); nr = np.empty(len(me.loops) * 3); me.corner_normals.foreach_get('vector', nr); nr = nr.reshape(-1, 3); P = co(o)
    N = np.zeros_like(P); np.add.at(N, li, nr); N /= np.linalg.norm(N, axis=1)[:, None] + 1e-9
    if full: N = borrow(full, P, N)
    op = open_override(P, N) if open_override else openness(tree, P, N)
    if o.name.startswith('plate'): t = N[:, 2] > .2; op[t, 1] = 1; op[t, 0] = .5 + .5 * op[t, 0]; op[np.ix_(t, [2, 3, 4, 5])] = .1 + .9 * op[np.ix_(t, [2, 3, 4, 5])]   # its picture already carries the food's soft shadow, finer than its few points can
    # wetness of exactly 1 means polished steel (material.ts); food stops short of it
    wet = np.broadcast_to(wet if np.isscalar(wet) and wet == 1 else np.minimum(wet, .972), len(P)); sss = np.broadcast_to(sss, len(P))
    T = np.empty(len(me.loop_triangles) * 3, int); me.loop_triangles.foreach_get('loops', T)
    key = np.c_[li, np.round(uv * 4096).astype(int)][T]; _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); L = T[first]; vi = li[L]
    U = np.c_[tile[0] + np.clip(uv[L, 0], 0, 1) * tile[2], tile[1] + (1 - np.clip(uv[L, 1], 0, 1)) * tile[2]]
    return dict(p=P[vi][:, [0, 2, 1]] * [1, 1, -1], n=N[vi][:, [0, 2, 1]] * [1, 1, -1], uv=U, a=np.c_[op[vi, 0], op[vi, 1], wet[vi], sss[vi]], b=op[vi, 2:6], idx=inv.reshape(-1))
def join(parts):
    n = 0; idx = []
    for q in parts: idx.append(q['idx'] + n); n += len(q['p'])
    return {**{k: np.concatenate([q[k] for q in parts]) for k in ('p', 'n', 'uv', 'a', 'b')}, 'idx': np.concatenate(idx)}
def write_dish(path, name, steps, sheet, extra=None):
    allp = np.concatenate([s['p'] for s in steps]); scale = float(abs(allp).max()) / 32767; head = dict(name=name, sheet=sheet, scale=scale, min=allp.min(0).round(4).tolist(), max=allp.max(0).round(4).tolist(), steps=[], **(extra or {})); body = b''
    for s in steps:
        n = len(s['p']); assert n < 65536
        a = np.zeros(n, np.dtype([('p', '<i2', 4), ('n', 'i1', 4), ('u', '<u2', 2), ('a', 'u1', 4), ('b', 'u1', 4)]))
        a['p'][:, :3] = np.round(s['p'] / scale); a['n'][:, :3] = np.round(s['n'] * 127); a['u'] = np.round(np.clip(s['uv'], 0, 1) * 65535); a['a'] = np.round(np.clip(s['a'], 0, 1) * 255); a['b'] = np.round(np.clip(s['b'], 0, 1) * 255)
        ib = s['idx'].astype('<u2').tobytes(); ib += b'\0' * (-len(ib) % 4); head['steps'].append(dict(verts=n, index=len(s['idx']), at=len(body))); body += a.tobytes() + ib
    h = json.dumps(head).encode(); h += b' ' * (-len(h) % 4); open(path, 'wb').write(struct.pack('<I', len(h)) + h + body); print(path, [(s['verts'], s['index'] // 3) for s in head['steps']], len(body) // 1024, 'KB')

def noise(n, cells, seed, oct=4):
    """tileable value noise 0..1, n x n"""
    r = np.random.default_rng(seed); out = np.zeros((n, n)); amp = 1; tot = 0
    for _ in range(oct):
        g = r.random((cells, cells)); out += amp * ndimage.zoom(np.pad(g, 2, mode='wrap'), n / cells, order=3, mode='nearest', grid_mode=True)[int(2 * n / cells):int(2 * n / cells) + n, int(2 * n / cells):int(2 * n / cells) + n]; tot += amp; amp *= .5; cells *= 2
    return np.clip(out / tot, 0, 1)
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def save_png(path, px):
    from PIL import Image
    Image.fromarray((np.clip(px[::-1], 0, 1) * 255).round().astype(np.uint8)).save(path)

RESTAURANT = [(0, .0045), (.02, .0045), (.045, .0045), (.066, .0052), (.078, .0085), (.088, .0145), (.098, .0190), (.110, .0215), (.119, .0228), (.1222, .0226), (.1232, .0208), (.1205, .0190), (.098, .0140), (.082, .0060), (.074, .0018), (.071, .0), (.066, .0), (.064, .0022), (0, .0024)]   # heavy diner china, 9 3/4 in
def plate_z(r, prof=RESTAURANT): top = np.array(prof[:10]); return np.interp(r, top[:, 0], top[:, 1])
def plate_picture(n, food_tree, band, seed, crumbs=None, R=.1232, prof=RESTAURANT):
    """the top of the plate as a picture: glaze, a printed band, knife marks, crumbs, and the food's own soft shadow"""
    y, x = np.mgrid[0:n, 0:n]; X = ((x + .5) / n - .5) * 2 * R / .985; Y = ((y + .5) / n - .5) * 2 * R / .985; r = np.hypot(X, Y); rng = np.random.default_rng(seed)
    c = np.ones((n, n, 3)) * [.86, .85, .815]; c *= (.985 + .03 * noise(n, 8, seed))[..., None]
    if band:
        for r0, r1, col in band: m = smooth(r0 - 4e-4, r0 + 4e-4, r) * (1 - smooth(r1 - 4e-4, r1 + 4e-4, r)) * (.86 + .14 * noise(n, 48, seed + 1)); c = c * (1 - m[..., None]) + np.array(col) * m[..., None]
    from PIL import Image, ImageDraw
    k = Image.new('L', (n, n)); d = ImageDraw.Draw(k)
    for _ in range(70):
        a = rng.normal(.4, .7); L = rng.uniform(.01, .045); cx, cy = rng.normal(0, .032, 2); d.line([((cx + s * L / 2 * math.cos(a)) / R * .5 * n + n / 2, (cy + s * L / 2 * math.sin(a)) / R * .5 * n + n / 2) for s in (-1, 1)], fill=int(rng.uniform(20, 90)), width=1)
    c *= 1 - .22 * (np.array(k) / 255.)[..., None]
    if crumbs:
        for (col, cnt, sz, cx, cy, sp) in crumbs:
            for _ in range(cnt):
                px, py = rng.normal(cx, sp), rng.normal(cy, sp); s = sz * rng.uniform(.4, 1.4); q = np.hypot((X - px) * rng.uniform(.7, 1.4), Y - py) < s * (1 + .35 * np.sin(np.arctan2(Y - py, X - px) * 3 + px * 900)); c[q] = np.array(col) * rng.uniform(.7, 1.2)
    if food_tree is not None:
        m = 128; g = (np.arange(m) + .5) / m; GX, GY = np.meshgrid((g - .5) * 2 * R / .985, (g - .5) * 2 * R / .985); gr = np.hypot(GX, GY); P = np.c_[GX.ravel(), GY.ravel(), plate_z(gr, prof).ravel()]
        ao = np.ones(m * m); inn = (gr.ravel() < R); ao[inn] = openness(food_tree, P[inn], np.tile([0., 0, 1], (inn.sum(), 1)), off=4e-4)[:, 1]; ao = ndimage.gaussian_filter(ao.reshape(m, m), .6); ao = ndimage.zoom(ao, n / m, order=1, mode='nearest', grid_mode=True); c = c * (.12 + .88 * ao)[..., None]
    return c
