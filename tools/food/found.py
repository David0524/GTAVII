"""Models taken from NVIDIA's SimReady assets (CC-BY 4.0, each package's license read; credits in docs/CREDITS.md), brought to our measure: three steps, our picture sheet, our material.
found.py packages_dir out      The originals stay out of the repository."""
import sys, os, glob; sys.path.insert(0, os.path.dirname(__file__))
from foodlib import *
from PIL import Image; Image.MAX_IMAGE_PIXELS = None
import bmesh          # (only there once bpy is)
src, out = sys.argv[1:3]
PLs = [(r * .0790 / .1232, z * .72) for r, z in RESTAURANT]; PF = float(plate_z(.02, PLs)) - .0006
# package, dish, where its picture lies in the sheet (x, y, size in 2048ths), triangles, on a plate?, thin (light through)
SET = [('cookware_colander_enamel_old_a02', 'found_colander', (0, 0, 1024), (6500, 1500, 300), False, 0), ('kitchenware_shaker_c01', 'found_shaker', (512, 512, 512), (2600, 500, 120), False, .05), ('kitchenware_kettle_v01', 'found_pot', (1024, 512, 512), (6000, 1200, 250), False, 0), ('cookware_pan_aged_a01', 'found_pan', (0, 1024, 1024), (4200, 900, 240), False, 0)]
PLATE = (1536, 0, 512); sheet = np.ones((2048, 2048, 3)) * .5; tile = lambda t: (t[0] / 2048, t[1] / 2048, t[2] / 2048)
def put(t, im): sheet[t[1]:t[1] + t[2], t[0]:t[0] + t[2]] = np.asarray(im.convert('RGB').resize((t[2], t[2]), Image.LANCZOS), float) / 255.
FLOOR = (1024, 0, 512)
def pierced(q):
    """the colander's floor of 300 drilled holes, which no thinning survives, goes; a plain disc with the holes in its picture takes its place"""
    v = co(q); r = np.hypot(v[:, 0], v[:, 1]); z = float(np.median(v[r < .05][:, 2])); near = np.abs(v[:, 2] - z) < .006; Rf = float(np.percentile(r[near & (r < .100)], 99)) * .97; keep_verts(q, ~(near & (r < Rf))); return z, Rf + .006
def load(pkg):
    reset(); f = [q for q in glob.glob(f'{src}/{pkg}/simready_usd/*.usd') if '/sm_' in q] or glob.glob(f'{src}/{pkg}/simready_usd/{pkg}*.usd*') or glob.glob(f'{src}/{pkg}/simready_usd/*.usd*'); bpy.ops.wm.usd_import(filepath=sorted(f, key=len)[0]); bpy.context.view_layer.update(); r = []; names = []
    for o in [q for q in bpy.data.objects if q.type == 'MESH' and not q.hide_render]:
        me = o.data; W = np.array(o.matrix_world); V = co(o) @ W[:3, :3].T + W[:3, 3]; uv = uvs(o); li = loops(o); mats = [m.name if m else '' for m in me.materials] or ['']
        for k, m in enumerate(mats):
            P = [p for p in me.polygons if p.material_index == k]
            if not P: continue
            F, UV = [], []; [(F.append(tuple(p.vertices)), UV.extend(uv[p.loop_start:p.loop_start + p.loop_total])) for p in P]; used, inv = np.unique(np.concatenate(F), return_inverse=True); at = 0; G = []
            for f_ in F: G.append(tuple(inv[at:at + len(f_)])); at += len(f_)
            n = bpy.data.meshes.new('part'); n.from_pydata(V[used].tolist(), [], G); l = n.uv_layers.new(); l.data.foreach_set('uv', np.array(UV).ravel()); q = bpy.data.objects.new('part', n); bpy.context.scene.collection.objects.link(q); n.shade_smooth(); r.append([q, 'metal' in m.lower()]); names.append(o.name)
    if any('lid_mesh' in n or 'cap_mesh' in n for n in names):          # lids and caps come at the origin: set them rim on rim
        body = np.concatenate([co(q) for (q, _), n in zip(r, names) if 'body' in n]); top = body[body[:, 2] > body[:, 2].max() - .012] if 'shaker' in pkg else body
        for part in ('lid_mesh', 'cap_mesh'):
            own = [q for (q, _), n in zip(r, names) if part in n]
            if not own: continue
            v = np.concatenate([co(q) for q in own]); rad = np.hypot(v[:, 0], v[:, 1]); z_rim = v[rad > rad.max() * .97][:, 2].min(); h = np.array([0., 0.])
            for _ in range(4): ring = body[(np.hypot(*(body[:, :2] - h).T) < rad.max() * 1.12) & (body[:, 2] > body[:, 2].max() * .80)]; h = (ring[:, :2].min(0) + ring[:, :2].max(0)) / 2
            zt = np.percentile(ring[:, 2], 99.5) if part == 'lid_mesh' else body[:, 2].max() - .012
            for q in own: set_co(q, co(q) + [h[0], h[1], zt - z_rim])
            print(part, h.round(4), round(float(zt - z_rim), 4))
    lo = min(co(q)[:, 2].min() for q, _ in r); al = np.concatenate([co(q) for q, _ in r]); mid = (al.min(0) + al.max(0)) / 2
    for q, _ in r: set_co(q, (co(q) - [mid[0], mid[1], lo]) * (.74 if 'kettle' in pkg else 1.))          # (the pot holds six cups at home, not thirty)
    tx = {k: glob.glob(f'{src}/{pkg}/simready_usd/Textures/*_{k}.png')[0] for k in ('alb', 'orm')}; return r, Image.open(tx['alb']), Image.open(tx['orm'])
for pkg, name, t, tris, onplate, sss in SET:
    parts, alb, orm = load(pkg); a = np.asarray(alb.convert('RGB').resize((t[2], t[2]), Image.LANCZOS), float) / 255.
    if name == 'found_pot':          # a maker's name printed on it goes: the color of the metal round it
        flat = ndimage.median_filter(a, size=(41, 41, 1)); dark = (flat.mean(2) > .5) & (a.mean(2) < flat.mean(2) - .04); a = np.where(ndimage.binary_dilation(dark, iterations=3)[..., None], flat, a)
    if name in ('found_pot', 'found_shaker'): a = np.repeat(a.mean(2)[..., None], 3, 2) * [1.0, .995, .975]          # theirs are pink
    sheet[t[1]:t[1] + t[2], t[0]:t[0] + t[2]] = a; om = np.asarray(orm.convert('RGB').resize((512, 512), Image.LANCZOS), float)[::-1] / 255.; total = sum(len(q.data.polygons) for q, _ in parts); res = []; [set_co(q, co(q) + [0, 0, PF if onplate else 0]) for q, _ in parts]
    if name in ('found_pot', 'found_shaker'):          # under a lid nobody sees the inside: what no ray from the sky's half or the sides reaches, goes
        tr = bvh([q for q, _ in parts]); near = [np.array(v) for v in [(math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e)) for a in np.arange(12) * math.pi / 6 for e in (-.35, .05, .45, .9)]]
        for q, _ in parts:
            b = bmesh.new(); b.from_mesh(q.data); b.normal_update(); go = [f for f in b.faces if not any(np.dot(d, f.normal) > .05 and tr.ray_cast(f.calc_center_median() + f.normal * 5e-4, Vector(d), .6)[0] is None for d in near)]; print('inside', len(go), 'of', len(b.faces))
            bmesh.ops.delete(b, geom=go, context='FACES'); b.to_mesh(q.data); b.free()
    if name == 'found_colander':
        zf, Rf = pierced(parts[0][0]); n = 512; y_, x_ = (np.mgrid[0:n, 0:n] + .5) / n * 2 - 1; rr, an_ = np.hypot(x_, y_), np.arctan2(y_, x_); fl = np.ones((n, n, 3)) * np.median(a.reshape(-1, 3), 0) * (.97 + .06 * noise(n, 6, 3))[..., None]; hole = np.zeros((n, n))
        for i, r_ in enumerate(np.linspace(.10, .88, 10)): c_ = max(6, int(r_ * 44)); d_ = (an_ / 6.2832 * c_ + i * .37) % 1 - .5; hole = np.maximum(hole, smooth(.0170, .0105, np.hypot(rr - r_, d_ / c_ * 6.2832 * r_)))
        fl = fl * (1 - .82 * hole)[..., None] * (1 - .25 * smooth(.86, 1., rr))[..., None]; put(FLOOR, Image.fromarray((np.clip(fl, 0, 1) * 255).astype(np.uint8))); print('floor', round(zf, 4), round(Rf, 4))
    full = [(full_normals(q, 1)) for q, _ in parts]
    for k in range(3):
        if k == 2: [weld(q, 4e-4) for q, _ in parts]          # open seams stop the thinning
        it = []
        for (q, metal), fn in zip(parts, full): share = max(12, int(tris[k] * sum(len(p.vertices) - 2 for p in q.data.polygons) / sum(sum(len(p.vertices) - 2 for p in z.data.polygons) for z, _ in parts))); it.append((decimated(q, share), metal, fn))
        if k == 2:          # rivets and hinges are what keeps a far step from getting light
            for q, *_ in it:
                b = bmesh.new(); b.from_mesh(q.data); big = max(f.calc_area() for f in b.faces); seen = set(); go = []
                for f in b.faces:
                    if f in seen: continue
                    isl, st = [], [f]; seen.add(f)
                    while st: g = st.pop(); isl.append(g); [(seen.add(h), st.append(h)) for e in g.edges for h in e.link_faces if h not in seen]
                    if sum(g.calc_area() for g in isl) < .0012: go += isl
                if len(go) < len(b.faces): bmesh.ops.delete(b, geom=go, context='FACES'); b.to_mesh(q.data)
                b.free()
        pl = plate([PLs, [PLs[i] for i in (0, 3, 5, 7, 9, 12, 15)], [PLs[i] for i in (0, 3, 8, 14)]][k], (44, 18, 10)[k], .0790) if onplate else None
        tr = bvh([q for q, *_ in it]); r = []
        for q, metal, fn in it:
            if metal and name not in ('found_pan', 'found_colander'): w = 1
            else: s = np.zeros(len(q.data.vertices)); s[loops(q)] = sample(om[..., 1:2], uvs(q))[:, 0]; w = np.clip(1.05 - s, .06, .93)
            r.append(arrays(q, tile(t), tr, w, sss, None, fn if k else None))
        if name == 'found_colander':
            sg = (40, 18, 9)[k]; t_ = np.arange(sg) * 6.2832 / sg; V = [(0, 0, zf)] + [(Rf * math.cos(w), Rf * math.sin(w), zf) for w in t_]; o_ = new_mesh('floor', V, [(0, 1 + j, 1 + (j + 1) % sg) for j in range(sg)], [(.5, .5)] + [(.5 + .49 * math.cos(w), .5 + .49 * math.sin(w)) for w in t_]); r.append(arrays(o_, tile(FLOOR), tr, .80, 0))
        if pl:
            if k == 0: pp = plate_picture(512, None, [(.0690, .0708, (.10, .27, .19))], 970, None, R=.0790, prof=PLs); sheet[PLATE[1]:PLATE[1] + 512, PLATE[0]:PLATE[0] + 512] = pp[::-1]
            r.append(arrays(pl, tile(PLATE), tr, .95, 0))
        res.append(join(r))
    write_dish(f'{out}/{name}.bin', name, res, 'found', None)
save_png(f'{out}/found.png', sheet[::-1])
