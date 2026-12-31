"""Scans (NVIDIA SimReady packages) as pieces for our dishes: loaded once, thinned to a wanted number of triangles with the full one's shading, set down, heaped. Used by bakery.py and market.py.
setup(packages_dir, sheet, models): models = {key: (package, (x, y, size) in the 2048 sheet, scale, light through)}"""
import glob
from shapes import *
Image.MAX_IMAGE_PIXELS = None; T_ = lambda x, y, s: (x / 2048, y / 2048, s / 2048)
def setup(src_, sheet_, models_):
    global src, sheet, M_
    src, sheet, M_ = src_, sheet_, models_
def put(x, y, s, a): sheet[y:y + s, x:x + s] = a
class Model: pass
def model(key):
    pkg, sq, sc, sss = M_[key]; f = sorted(glob.glob(f'{src}/{pkg}/simready_usd/sm_*.usd*'), key=len)[0]; old = set(bpy.data.objects); bpy.ops.wm.usd_import(filepath=f); bpy.context.view_layer.update(); o = [q for q in set(bpy.data.objects) - old if q.type == 'MESH'][0]; W = np.array(o.matrix_world); v = co(o) @ W[:3, :3].T + W[:3, 3]; uv = uvs(o); li = loops(o)
    if key != 'sausage': v = v - [(v[:, 0].min() + v[:, 0].max()) / 2, (v[:, 1].min() + v[:, 1].max()) / 2, v[:, 2].min()]
    n = bpy.data.meshes.new(key); F = []; at = 0
    for p in o.data.polygons: F.append(li[at:at + p.loop_total].tolist()); at += p.loop_total
    n.from_pydata((v * sc).tolist(), [], F); l = n.uv_layers.new(); l.data.foreach_set('uv', uv.ravel()); q = bpy.data.objects.new(key, n); bpy.context.scene.collection.objects.link(q); weld(q, 1e-5); tx = {k: glob.glob(f'{src}/{pkg}/simready_usd/Textures/*_{k}.png')[0] for k in ('alb', 'orm')}
    a = np.asarray(Image.open(tx['alb']).convert('RGB').resize((sq[2],) * 2, Image.LANCZOS), float) / 255.; put(*sq, a); m = Model(); m.key, m.o, m.sss, m.tile, m.orm, m.full, m.low = key, q, sss, T_(*sq), np.asarray(Image.open(tx['orm']).convert('RGB').resize((512, 512)), float)[::-1] / 255., full_normals(q, 1), {}; return m
def islands(m):
    """the scan's picture falls into islands; which one each of its corners belongs to"""
    from scipy.spatial import cKDTree; from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    if hasattr(m, 'isl'): return
    P, li, uv = co(m.o), loops(m.o), uvs(m.o); key = np.c_[li, np.round(uv * 8192).astype(int)]; _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); tot = np.array([p.loop_total for p in m.o.data.polygons]); st = np.r_[0, np.cumsum(tot)[:-1]]; nxt = np.arange(len(li)) + 1; nxt[st + tot - 1] = st
    m.pt, m.uv = P[li[first]], uv[first]; m.isl = connected_components(coo_matrix((np.ones(len(li)), (inv, inv[nxt])), (len(first),) * 2), False)[1]; m.near = cKDTree(m.pt); m.each = {}; m.tree = bvh([m.o])
def repaint(m, d):
    """each face of a thinned copy takes its picture from one island: no stripes where the thinning went across a seam"""
    from scipy.spatial import cKDTree
    islands(m); cen = np.array([p.center[:] for p in d.data.polygons]); isl = m.isl[m.near.query(cen, k=5)[1]]; V = co(d); li = loops(d); out_ = np.zeros((len(li), 2))
    for p, near5 in zip(d.data.polygons, isl):
        k_ = np.bincount(near5).argmax()
        if k_ not in m.each: s_ = np.flatnonzero(m.isl == k_); m.each[k_] = (cKDTree(m.pt[s_]), m.uv[s_])
        t, uv_ = m.each[k_]; r_ = range(p.loop_start, p.loop_start + p.loop_total); mid = uv_[t.query(np.array(p.center[:]))[1]]; near_ = t.query(V[li[r_]], k=min(10, len(uv_)))[1].reshape(len(r_), -1); d3 = np.linalg.norm(t.data[near_] - V[li[r_]][:, None], axis=2); u2 = np.linalg.norm(uv_[near_] - mid, axis=2); out_[r_] = uv_[near_[np.arange(len(r_)), np.argmin(np.where(d3 < d3.min(1, keepdims=True) + 2e-3, u2, 9 + d3), axis=1)]]          # at a cut the same spot has two places in the picture: the one on this face's side
    d.data.uv_layers[0].data.foreach_set('uv', out_.ravel()); return d
TOPS = {}          # model: a free 256 square of the sheet for its picture from above
def from_above(m, d):
    """a scan whose picture is cut into strips narrower than a thinned face: its colors as seen from above, laid on flat"""
    P = co(m.o); lo, hi = P.min(0), P.max(0); x, y, n = TOPS[m.key]
    if not hasattr(m, 'above'):
        islands(m); a_ = sheet[int(round(m.tile[1] * 2048)):][:int(round(m.tile[2] * 2048)), int(round(m.tile[0] * 2048)):][:, :int(round(m.tile[2] * 2048))]; g = (np.arange(n) + .5) / n; pic = np.zeros((n, n, 3)); got = np.zeros((n, n), bool)
        for j, v in enumerate(g):
            for i, u in enumerate(g):
                h = m.tree.ray_cast(Vector((lo[0] + u * (hi[0] - lo[0]), lo[1] + v * (hi[1] - lo[1]), hi[2] + .1)), Vector((0, 0, -1)), 1.)[0]
                if h is not None: w = m.uv[m.near.query(h)[1]]; pic[j, i] = a_[min(len(a_) - 1, int((1 - w[1]) * len(a_))), min(len(a_) - 1, int(w[0] * len(a_)))]; got[j, i] = True
        hole = ~got & ndimage.binary_fill_holes(got); pic = fill_gaps(pic, got); pic[hole] *= .22; sheet[y:y + n, x:x + n] = pic[::-1]; m.above = T_(x, y, n)
    v = co(d); d.data.uv_layers[0].data.foreach_set('uv', ((v[:, :2] - lo[:2]) / (hi - lo)[:2])[loops(d)].ravel()); d['above'] = 1; return d
def puck(m):
    """from across the room: a six-sided cake, a little sunken in the middle, with the picture from above"""
    P = co(m.o); lo, hi = P.min(0), P.max(0); c, h = (lo + hi) / 2, (hi - lo) / 2; a = np.arange(6) * math.pi / 3 + .3; V = [(c[0], c[1], hi[2] - h[2] * .55)] + [(c[0] + h[0] * f * math.cos(t), c[1] + h[1] * f * math.sin(t), z) for f, z in ((.70, hi[2]), (1.02, lo[2] + h[2] * .5)) for t in a]
    d = new_mesh('puck', V, [(0, 1 + j, 1 + (j + 1) % 6) for j in range(6)] + [(1 + j, 7 + j, 7 + (j + 1) % 6, 1 + (j + 1) % 6) for j in range(6)], np.zeros((13, 2))); return from_above(m, upward(d))
def wrap(m, a, b):
    """a clean skin of a x b drawn over a scan too torn to be thinned"""
    islands(m); P = co(m.o); lo, hi = P.min(0), P.max(0); c = (lo + hi) / 2; d = ball(1., a, b, lambda u, v: np.stack(np.broadcast_arrays(u, v), -1), 3, (1, 1, 1), 0., 'wrap'); v = co(d); u = v * (hi - lo) / 2; u /= np.linalg.norm(u, axis=1)[:, None]; R = float(np.linalg.norm(hi - lo)); w = []
    for q in u: h = m.tree.ray_cast(Vector(c + q * R), Vector(-q), 2 * R)[0]; w.append(np.array(h) if h is not None else c + q * .02)
    set_co(d, np.array(w)); outward(d, c); return repaint(m, d)
def piece(m, tris, at=(0, 0, 0), rot=0., tilt=0., roll=0., long=1.):
    """a thinned copy of a model with the full one's shading, set down somewhere"""
    if tris not in m.low:
        q_ = None if m.key in ('rye', 'pump') and tris < 500 else decimated(m.o, tris) if tris > 90 else decimated(decimated(m.o, 400), tris)
        d = wrap(m, *((8, 11) if tris > 250 else (6, 14) if tris > 90 else (3, 7))) if m.key in ('rye', 'pump') and tris < 500 else puck(m) if m.key in TOPS and tris < 30 else from_above(m, q_) if m.key == 'bagel_h' and tris < 200 else (repaint(m, q_) if m.key in ('long', 'round') and tris < 200 else q_)
        P = co(d); nr = np.empty(len(d.data.loops) * 3); d.data.corner_normals.foreach_get('vector', nr); N = np.zeros_like(P); np.add.at(N, loops(d), nr.reshape(-1, 3)); N /= np.linalg.norm(N, axis=1)[:, None] + 1e-9; g = np.zeros(len(P)); g[loops(d)] = sample(m.orm[..., 1:2], uvs(d))[:, 0]; m.low[tris] = (d, borrow(m.full, P, N), np.clip(1.05 - g, .06, .93))
    d, N, wet = m.low[tris]; o = d.copy(); o.data = d.data.copy(); bpy.context.scene.collection.objects.link(o); P0 = co(o) * [1, 1, long]; set_co(o, P0); spun(o, at, rot, tilt, roll); from_ = np.array(at); P1 = co(o); A = np.linalg.lstsq(np.c_[P0, np.ones(len(P0))], P1, rcond=None)[0][:3]; N = N @ A
    from scipy.spatial import cKDTree
    return (o, m.above if d.get('above') else m.tile, wet, m.sss, (cKDTree(co(o)), N))
def settle(items, seed):
    """each piece comes to rest on what already lies there: (function of (at) -> piece, x, y); heights on a 3 mm grid"""
    G = .003; H = {}; done = []
    for make, x, y, low in items:
        P = low(x, y); c = np.round(P[:, :2] / G).astype(int); f_ = np.array([H.get(tuple(q), 0.) - h for q, h in zip(c, P[:, 2])]) if len(H) else np.array([-P[:, 2].min()]); low_ = P[:, 2] < np.median(P[:, 2]); z = max(float(np.percentile(f_[low_], 84)) if len(f_) > 1 else f_[0], -P[:, 2].min());          # bread gives a little: not one crumb alone carries it
        done.append((make, (x, y, float(z)))); 
        for q, h in zip(c, P[:, 2] + z): H[tuple(q)] = max(H.get(tuple(q), 0.), h)
    return done
def heap(ms, spots, seed, tris, k, base=.0035, tiltby=.16):
    """the same heap at every step: resting places are found once, on the fine models"""
    key = (tuple(m.key for m in ms), seed)
    if key not in heap.at:
        q = np.random.default_rng(seed); L = []; its = []
        for i, (x, y) in enumerate(spots):
            m = ms[int(q.integers(len(ms)))]; P = co(m.o); up = i >= heap.flat; e = (q.uniform(0, 6.28), q.normal(0, tiltby if up else .03), q.normal(0, tiltby if up else .03)); from mathutils import Euler; R = np.array(Euler((e[2], e[1], e[0])).to_matrix()); jit = .016 if up else .004; V = P[::max(1, len(P) // 9000)] @ R.T; its.append((m, x + q.normal(0, jit), y + q.normal(0, jit), lambda X, Y, V=V: V + [X, Y, 0])); L.append((m, e))
        heap.at[key] = [(m, at, e) for (m, at), (_, e) in zip(settle(its, seed), L)]
    return [piece(m, tris[k], (at[0], at[1], at[2] + base - .0012), *e) for i, (m, at, e) in enumerate(heap.at[key]) if k < 2 or i % 3]
heap.at = {}; heap.flat = 0
ALLM = {}; G_ = lambda key: ALLM.setdefault(key, None) or ALLM.__setitem__(key, model(key)) or ALLM[key]
def lathe(pr, sg, uv, name='ware'): an = np.linspace(0, 2 * math.pi, sg + 1); o = grid([np.stack([r * np.cos(an), r * np.sin(an), np.full(sg + 1, z)], -1) for r, z in pr], [uv(an / 6.2832, np.full(sg + 1, i / len(pr))) for i in range(len(pr))], name); weld(o, 1e-5); import bmesh; b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(o.data); b.free(); return o
