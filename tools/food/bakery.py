"""Doughnut, bagel, the layer cake whole on its stand and by the slice, and what stands on top of Zelnick's glass case: bagels, seeded rolls, rye loaves, sausages on a rail.
The baked things and the sausages are NVIDIA's SimReady assets (CC-BY 4.0, each package's license read; credits in docs/CREDITS.md); trays, stand, rail and the arranging are ours.
bakery.py packages_dir out      The originals stay out of the repository."""
import sys, os, glob; sys.path.insert(0, os.path.dirname(__file__))
from shapes import *
Image.MAX_IMAGE_PIXELS = None
src, out = sys.argv[1:3]; want = sys.argv[3:]; reset(); sheet = np.ones((2048, 2048, 3)) * .5; T_ = lambda x, y, s: (x / 2048, y / 2048, s / 2048)
def put(x, y, s, a): sheet[y:y + s, x:x + s] = a
PLs = [(r * .0790 / .1232, z * .72) for r, z in RESTAURANT]; PF = float(plate_z(.02, PLs)) - .0006
# model: package, its square in the sheet, scale, how much light comes through, turn, triangles of one piece at the three steps when it stands alone
M_ = {'donut': ('food_prepared_donut_p01', (0, 0, 512), 1., .30), 'bagel_b': ('food_prepared_bagel_b01', (512, 0, 512), 1.12, .22), 'bagel_h': ('food_prepared_bagel_h01', (1024, 0, 512), 1.08, .22), 'roll': ('food_packaged_bread_danish_c01', (1536, 0, 512), 1.12, .22),
      'rye': ('grocery_bakery_bread_a01', (0, 512, 512), 1.28, .10), 'pump': ('grocery_bakery_bread_cutted_b01', (512, 512, 512), 1.10, .10), 'sausage': ('food_sausage_cured_a01', (1024, 512, 512), 1.12, .18), 'cake': ('food_prepared_cake_a01', (1536, 512, 512), 1., .12)}
PLATE, PLAIN, CRUMB = (0, 1024, 512), (512, 1024, 512), (1024, 1024, 64); U4 = lambda i, j: box(i / 2, j / 2, .5, .5); STEEL, WHITE, PAPER, STRING = U4(0, 0), U4(1, 0), U4(0, 1), U4(1, 1)
class Model: pass
def model(key):
    pkg, sq, sc, sss = M_[key]; f = sorted(glob.glob(f'{src}/{pkg}/simready_usd/sm_*.usd*'), key=len)[0]; old = set(bpy.data.objects); bpy.ops.wm.usd_import(filepath=f); bpy.context.view_layer.update(); o = [q for q in set(bpy.data.objects) - old if q.type == 'MESH'][0]; W = np.array(o.matrix_world); v = co(o) @ W[:3, :3].T + W[:3, 3]; uv = uvs(o); li = loops(o)
    if key != 'sausage': v = v - [(v[:, 0].min() + v[:, 0].max()) / 2, (v[:, 1].min() + v[:, 1].max()) / 2, v[:, 2].min()] if key != 'cake' else v - [0, v[:, 1].min(), v[:, 2].min()]
    if key == 'cake': d = v[:, 1].max(); a = np.arctan2(v[:, 0], v[:, 1]); r = np.hypot(v[:, 0], v[:, 1]) * np.cos(a); a = a * (math.pi / 8) / np.percentile(abs(a[r > d * .6]), 99.5); v = np.c_[r * np.sin(a), r * np.cos(a), v[:, 2]]          # its straight back becomes a piece of a round cake, an eighth of it
    n = bpy.data.meshes.new(key); F = []; at = 0
    for p in o.data.polygons: F.append(li[at:at + p.loop_total].tolist()); at += p.loop_total
    n.from_pydata((v * sc).tolist(), [], F); l = n.uv_layers.new(); l.data.foreach_set('uv', uv.ravel()); q = bpy.data.objects.new(key, n); bpy.context.scene.collection.objects.link(q); weld(q, 1e-5); tx = {k: glob.glob(f'{src}/{pkg}/simready_usd/Textures/*_{k}.png')[0] for k in ('alb', 'orm')}
    a = np.asarray(Image.open(tx['alb']).convert('RGB').resize((sq[2],) * 2, Image.LANCZOS), float) / 255.; put(*sq, a); m = Model(); m.key, m.o, m.sss, m.tile, m.orm, m.full, m.low = key, q, sss, T_(*sq), np.asarray(Image.open(tx['orm']).convert('RGB').resize((512, 512)), float)[::-1] / 255., full_normals(q, 1), {}; return m
def hull(m, tris):
    """from across the room a loaf is its outline; every face takes one color of the crust under it"""
    from scipy.spatial import cKDTree
    P = co(m.o); lo, hi = P.min(0), P.max(0); d = ball(1., 4, 6 if tris < 50 else 8, lambda a, b: np.stack(np.broadcast_arrays(a, b), -1), 3, (1, 1, 1), 0., 'hull'); v = co(d); v = np.sign(v) * abs(v) ** .75; set_co(d, (lo + hi) / 2 + v / abs(v).max(0) * (hi - lo) / 2)
    at = np.zeros((len(P), 2)); at[loops(m.o)] = uvs(m.o); c = np.array([p.center[:] for p in d.data.polygons]); near = at[cKDTree(P).query(c)[1]]; d.data.uv_layers[0].data.foreach_set('uv', np.repeat(near, [p.loop_total for p in d.data.polygons], axis=0).ravel()); return d
def piece(m, tris, at=(0, 0, 0), rot=0., tilt=0., roll=0., keep=None):
    """a thinned copy of a model with the full one's shading, set down somewhere"""
    if tris not in m.low:
        d = decimated(m.o, tris) if tris > 90 else None
        if d is None: d = hull(m, tris) if m.key in ('rye', 'pump') else decimated(decimated(m.o, 400), tris)
        P = co(d); nr = np.empty(len(d.data.loops) * 3); d.data.corner_normals.foreach_get('vector', nr); N = np.zeros_like(P); np.add.at(N, loops(d), nr.reshape(-1, 3)); N /= np.linalg.norm(N, axis=1)[:, None] + 1e-9; g = np.zeros(len(P)); g[loops(d)] = sample(m.orm[..., 1:2], uvs(d))[:, 0]; m.low[tris] = (d, (N if d.name.startswith('hull') else borrow(m.full, P, N)), np.clip(1.05 - g, .06, .93))
    d, N, wet = m.low[tris]; o = d.copy(); o.data = d.data.copy(); bpy.context.scene.collection.objects.link(o); P0 = co(o); spun(o, at, rot, tilt, roll); from_ = np.array(at); P1 = co(o); A = np.linalg.lstsq(np.c_[P0, np.ones(len(P0))], P1, rcond=None)[0][:3]; N = N @ A
    if keep is not None:          # faces inside the cake, where one slice stands against the next
        import bmesh
        ok = keep(P0, N @ A.T); b = bmesh.new(); b.from_mesh(o.data); b.verts.ensure_lookup_table(); bmesh.ops.delete(b, geom=[f for f in b.faces if not all(ok[v.index] for v in f.verts)], context='FACES_ONLY'); loose = [v for v in b.verts if not v.link_faces]; left = np.array([bool(v.link_faces) for v in b.verts]); bmesh.ops.delete(b, geom=loose, context='VERTS'); b.to_mesh(o.data); b.free(); N, wet = N[left], wet[left]
    from scipy.spatial import cKDTree
    return (o, m.tile, wet, m.sss, (cKDTree(co(o)), N))
own = lambda o, wet, sss=0: (o, T_(*PLAIN), wet, sss, None)
def pan(w, d, k, h=.020):
    """an aluminum sheet pan with a sheet of white paper in it"""
    c, s = pk(k, 5, 3, 1), .022; an = np.concatenate([np.linspace(q * math.pi / 2, (q + 1) * math.pi / 2, c + 1) for q in range(4)]); cx = np.repeat([1, -1, -1, 1], c + 1); cy = np.repeat([1, 1, -1, -1], c + 1); ring = lambda e, z: np.stack([cx * (w / 2 - s) + (s + e) * np.cos(an), cy * (d / 2 - s) + (s + e) * np.sin(an), np.full(len(an), z)], -1)
    close = lambda p: np.r_[p, p[:1]]; ln = np.linspace(0, 1, len(an) + 1); wall = lambda pr, n: grid([close(ring(e, z)) for e, z in pr], [STEEL(ln, np.full(len(ln), i / len(pr))) for i in range(len(pr))], n); a = wall([(-.010, 0), (-.002, h), (.002, h + .001)], 'pan'); outward(a, (0, 0, h / 2)); b = wall([(.002, h + .001), (-.003, h - .001), (-.011, .002)], 'pan'); outward(b, (0, 0, h / 2)); b.data.flip_normals()
    p = paper(w - .040, d - .040, k, int(w * 1e3), PAPER, .006); set_co(p, co(p) + [0, 0, .0018]); return [own(a, 1.), own(b, 1.), own(p, .35, .4)]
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
def small_plate(k): p = plate([PLs, [PLs[i] for i in (0, 3, 5, 7, 9, 12, 15)], [PLs[i] for i in (0, 3, 8, 14)]][k], (44, 18, 10)[k], .0790); return (p, T_(*PLATE), .95, 0, None)
ALLM = {}; G_ = lambda key: ALLM.setdefault(key, None) or ALLM.__setitem__(key, model(key)) or ALLM[key]
def lathe(pr, sg, uv, name='ware'): an = np.linspace(0, 2 * math.pi, sg + 1); o = grid([np.stack([r * np.cos(an), r * np.sin(an), np.full(sg + 1, z)], -1) for r, z in pr], [uv(an / 6.2832, np.full(sg + 1, i / len(pr))) for i in range(len(pr))], name); weld(o, 1e-5); import bmesh; b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(o.data); b.free(); return o
# ---- dishes
doughnut = lambda k: [small_plate(k), piece(G_('donut'), (2600, 640, 150)[k], (0, 0, PF), .4)]
bagel = lambda k: [small_plate(k), piece(G_('bagel_h'), (3000, 700, 160)[k], (0, 0, PF), .5)]
cake_slice = lambda k: [small_plate(k), piece(G_('cake'), (3000, 700, 160)[k], (.026, -.040, PF), .55)]
def cake_stand(k):
    """the layer cake under glass on a white footed stand, two slices sold. The glass is the game's (GLASSES in FoodSet.ts)"""
    pr = [(.0004, 0), (.062, 0), (.064, .004), (.050, .010), (.016, .020), (.013, .050), (.017, .076), (.060, .086), (.140, .092), (.150, .097), (.1505, .101), (.146, .1015), (.138, .0975), (.0004, .0965)]; r = [own(lathe([pr[i] for i in pk(k, range(14), (0, 1, 3, 5, 7, 9, 11, 13), (1, 5, 10, 13))], pk(k, 56, 24, 10), WHITE), .93)]; m = G_('cake'); half = math.pi / 8
    for i in range(6):
        l, h = i > 0, i < 5          # is there a slice on this side, on that side
        def keep(P, N, l=l, h=h): a = np.arctan2(P[:, 0], P[:, 1]); e = np.hypot(P[:, 0], P[:, 1]); near = lambda s: (e * np.sin(half - s * a) < .008) & (P[:, 2] < .061) & (e < .094); return ~((l & near(-1)) | (h & near(1)))
        r.append(piece(m, (1500, 210, 32)[k], (0, 0, .0965), -i * math.pi / 4 * .985 - 2.5, 0, 0, keep if k < 2 else None))
    if k < 2:          # what is behind the cuts: dark cake, no daylight
        a1, a0 = math.pi / 2 - 2.5 + half - .05, math.pi / 2 - 2.5 - 5 * math.pi / 4 * .985 - half + .05; t = np.linspace(a0, a1, pk(k, 25, 13)); z0 = .0965; ring = lambda q, z: np.stack([q * np.cos(t), q * np.sin(t), np.full(len(t), z)], -1); dark = lambda n: np.tile([[.5, .5]], (n, 1)); o = grid([ring(.099, z0), ring(.099, z0 + .058), ring(.002, z0 + .058)], [dark(len(t))] * 3, 'core'); r.append((outward(o, (0, 0, z0)), T_(*CRUMB), .2, .1, None))
    knob = lathe([(.0004, .2140), (.011, .2145), (.007, .2200), (.012, .2270), (.013, .2330), (.008, .2380), (.0004, .2390)][:pk(k, 7, 7, 7)], pk(k, 18, 9, 4), STEEL, 'knob'); r.append(own(knob, 1.)); return r
def deli_bagels(k):
    heap.flat = 12; g = [(x, y) for y in (-.100, .008, .116) for x in (-.170, -.057, .057, .170)]; q = np.random.default_rng(5); g += [(x + q.normal(0, .010), y + q.normal(0, .010)) for y in (-.045, .062) for x in (-.112, .002, .114)]; return pan(.48, .36, k) + heap([G_('bagel_b'), G_('bagel_h'), G_('bagel_h')], g, 11, (290, 74, 11), k)
def deli_rolls(k):
    heap.flat = 9; g = [(x, y) for y in (-.104, .004, .112) for x in (-.108, 0, .108)] + [(-.052, -.050), (.058, -.046), (-.056, .060), (.050, .064), (.002, .008)]; return pan(.35, .36, k) + heap([G_('roll')], g, 23, (390, 100, 16), k)
def deli_loaves(k):
    """five ryes side by side on paper, one across them; half a pumpernickel, its cut side to the customer"""
    q = np.random.default_rng(31); p = paper(.86, .38, k, 861, PAPER, .004); r = [own(p, .30, .4)]; m = G_('rye'); T = (720, 160, 34)[k]
    for i in range(5): r.append(piece(m, T, (-.355 + i * .130, .010 + q.normal(0, .008), .002), math.pi / 2 + q.normal(0, .06) + (math.pi if i % 2 else 0), 0, 0))
    r.append(piece(m, T, (-.165, .015, .0785), .30, .02, .05)); r.append(piece(G_('pump'), (1100, 380, 70)[k], (.330, .000, .002), -math.pi / 2 + .18)); return r
def deli_sausages(k):
    """pairs of dried sausage over a steel rail on two feet"""
    r = []; sg = pk(k, 12, 7, 4)
    for s in (-1, 1): r += [own(lathe([(.046, 0), (.045, .004), (.030, .0075), (.0055, .009), (.0055, .324), (.0085, .327), (.0085, .334), (.0004, .337)][::pk(k, 1, 1, 1)], pk(k, 16, 9, 4), STEEL, 'post'), 1.)]; set_co(r[-1][0], co(r[-1][0]) + [s * .205, 0, 0])
    r.append(own(tube([(x, 0, .325) for x in (-.218, -.10, .10, .218)], .0055, sg, STEEL, 'rail'), 1.)); q = np.random.default_rng(41)
    for i in range(7): r.append(piece(G_('sausage'), (700, 160, 26)[k], (-.168 + i * .056 + q.normal(0, .004), 0, .3245), math.pi / 2 * (1 if i % 2 else -1) + q.normal(0, .12), 0, 0))
    return r
D_ = dict(doughnut=doughnut, bagel=bagel, cake_slice=cake_slice, cake_stand=cake_stand, deli_bagels=deli_bagels, deli_rolls=deli_rolls, deli_loaves=deli_loaves, deli_sausages=deli_sausages)
f4 = lambda a, b, c, d: np.vstack([np.hstack([a[:256, :256], b[:256, :256]]), np.hstack([c[:256, :256], d[:256, :256]])]); put(*PLAIN, f4(flat_(206, 206, 204) * (.95 + .08 * ns(40, 956))[..., None], flat_(238, 235, 226) * (.98 + .04 * ns(6, 955))[..., None], L(flat_(238, 236, 228), C(226, 222, 206), smooth(.5, .8, ns(6, 957)) * .6), flat_(196, 178, 138))[::-1])
put(*PLATE, plate_picture(512, None, [(.0690, .0708, (.10, .27, .19))], 970, None, R=.0790, prof=PLs)[::-1])
sheet[1024:1088, 1024:1088] = [.16, .085, .05]; [G_(k) for k in M_]; save_png(f'{out}/bakery.png', sheet[::-1])
for name in want or D_:
    res = []
    for k in range(3): it = D_[name](k); t = bvh([q[0] for q in it if not q[0].name.startswith('plate')]); res.append(join([arrays(o, tl, t, w, s, (lambda P, N_: np.maximum(openness(t, P, N_), .05)), fn) for o, tl, w, s, fn in it]))
    write_dish(f'{out}/{name}.bin', name, res, 'bakery', dict(feet=[[-.205, 0, .046, .046, .012], [.205, 0, .046, .046, .012]]) if name == 'deli_sausages' else None)
