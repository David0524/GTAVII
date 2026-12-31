"""The chocolate layer cake: three dark layers, two of mocha cream, satin frosting put on with a knife. What is left of it on a white footed stand under glass (the glass is the game's: GLASSES in FoodSet.ts),
and one slice on a small plate. On the counter's picture sheet, so they cost Mercy's no draw of their own. All our own.   cake.py - out"""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from shapes import *
out = sys.argv[2]; reset(); H, R = .072, .105; LAY = [(0, .260), (.260, .335), (.335, .585), (.585, .660), (.660, .925), (.925, 1.)]          # cake, cream, cake, cream, cake, frosting: heights of the cut
half = lambda p: p[::2, ::2]
fr = L(flat_(74, 40, 25), C(86, 48, 30), smooth(.35, .7, ns(4, 1400))); st = np.sin((Y + .35 * np.sin(X * 2.2)) * 34 + 3 * ns(5, 1401)); fr = L(fr, C(98, 56, 35), smooth(.5, 1., st) * .22); fr = L(fr, C(62, 33, 20), smooth(.5, 1., -st) * .22)
cu = L(flat_(58, 31, 20), C(84, 48, 31), smooth(.35, .7, ns(26, 1402))); cu = dots(cu, 900, C(30, 15, 9), .8, 3.4, 1403, a=.85); cu = dots(cu, 420, C(112, 70, 46), .7, 2.2, 1404, a=.7)
cm = L(flat_(158, 116, 84), C(180, 140, 106), smooth(.3, .7, ns(7, 1405))); qu = lambda p: p[::4, ::4]; mix = np.vstack([np.hstack([qu(cm), qu(flat_(238, 235, 226) * (.98 + .04 * ns(6, 955))[..., None])]), np.hstack([qu(flat_(206, 206, 204)), qu(cm)])])
SP = [(r * .0790 / .1232, z * .72) for r, z in RESTAURANT]; PF = float(plate_z(.02, SP)) - .0006; pp = plate_picture(256, None, [(.0690, .0708, (.10, .27, .19))], 1406, [((.20, .11, .07), 60, .0010, .004, .012, .042)], R=.0790, prof=SP)
sheet = np.vstack([np.hstack([half(fr) * .74, half(cu)]), np.hstack([mix, pp])]); save_png(f'{out}/cake.png', sheet)
ALL, PT = (.75, .75, .25), (.875, .75, .125); FR, CU = box(0, 0, .5, .5), box(.5, 0, .5, .5); CREAM, WHITE, STEEL = box(0, .5, .25, .25), box(.25, .5, .25, .25), box(0, .75, .25, .25)
def edge(a): return R * (1 + .010 * np.sin(a * 3 + 1) + .006 * np.sin(a * 8))
def frosting(a0, a1, k):
    """top and side in one skin, from the middle over the rounded edge to the foot"""
    n, m = max(3, int((a1 - a0) * pk(k, 9, 4, 2))), pk(k, 10, 4, 2); a = np.linspace(a0, a1, n + 1); P, T = [], []; W = (k < 2) * smooth(0, .16, np.minimum(a - a0, a1 - a))          # smooth toward the cuts, so the two skins meet
    for f in np.linspace(.02, 1, m + 1):
        r = edge(a) * f; e = np.clip((f - .90) / .10, 0, 1); z = H * (1 - .040 * e ** 2) + W * (.0011 * np.sin(f * 21 + a * 2 + .8 * np.sin(a * 5)) + .0009 * np.sin(a * 9 + f * 9)) * (1 - e) * min(1, f * 3); P.append(np.stack([r * np.cos(a), r * np.sin(a), z], -1)); T.append(FR(.5 + .48 * f * np.cos(a), .5 + .48 * f * np.sin(a)))
    for i, t in enumerate(np.linspace(0, 1, pk(k, 5, 3, 2))): z = H * (.90 - .90 * t); r = edge(a) * (1.024 + .010 * math.sin(t * math.pi) * W) + W * (.0011 * np.sin(a * 24 + t * 7) + .0007 * np.sin(t * 16 + a * 6)); P.append(np.stack([r * np.cos(a), r * np.sin(a), np.full(n + 1, max(z, .0002))], -1)); T.append(FR(abs(((a * .55) % 2) - 1), np.full(n + 1, .05 + .5 * t)))
    return outward(grid(P, T, 'frosting'), (.45 * R * math.cos((a0 + a1) / 2), .45 * R * math.sin((a0 + a1) / 2), H * .4)), ALL, .925, .25
def cut(a, side, k, seed):
    """a cut face at angle a: crumbly cake, cream standing a hair proud of it"""
    r = []; n = pk(k, 13, 4, 1); q = np.random.default_rng(seed); d = np.array([math.cos(a), math.sin(a)]); nn = np.array([-d[1], d[0]]) * side; x = np.linspace(.0005, 1, n + 1)
    for i, (z0, z1) in enumerate(LAY):
        cream = i % 2 == 1; rows = pk(k, 2 if cream else 3, 1, 1); u0 = q.uniform(0, .1); P, T = [], []
        for t in np.linspace(0, 1, rows + 1):
            z = (z0 + (z1 - z0) * t) * H * (1 - (.040 * np.clip((x - .90) / .10, 0, 1) ** 2 if i == 5 and t == 1 else 0)) + (0 if i == 0 and t == 0 or i == 5 and t == 1 else .0007 * np.sin(x * 11 + (z0 + (z1 - z0) * t) * 9) * (k < 2)); off = ((.0011 * math.sin(math.pi * t)) if cream else (q.normal(-.0004, .0007, n + 1) if k == 0 and 0 < t < 1 else 0)); rr = edge(a) * x; P.append(np.stack([d[0] * rr + nn[0] * off, d[1] * rr + nn[1] * off, z + 0 * x], -1)); T.append((FR if i == 5 else CREAM if cream else CU)(u0 + .8 * x, np.full(n + 1, (z0 + (z1 - z0) * t) * .9)))
        o = grid(P, T, 'cream' if cream else 'cut'); nz = np.array([p.normal[:2] for p in o.data.polygons]); o.data.flip_normals() if (nz @ nn).sum() < 0 else 0; r.append((o, ALL, .90 if cream else .12, .22 if cream else .06))
    z = np.linspace(0, H * .96, pk(k, 7, 3, 1) + 1); e = edge(a); o = grid([np.stack([d[0] * (e * g_) + 0 * z, d[1] * (e * g_) + 0 * z, z], -1) for g_ in (1., 1.024)], [FR(np.full(len(z), .2 + .1 * g_), z / H) for g_ in (0, 1)], 'cut'); nz = np.array([p.normal[:2] for p in o.data.polygons]); o.data.flip_normals() if (nz @ nn).sum() < 0 else 0; r.append((o, ALL, .85, .2)); return r
def crumbs(pts, z, k, seed):
    q = np.random.default_rng(seed); return [(spun(ball(q.uniform(.0008, .0022), 2, 5, CU, seed + i, (1.2, 1, .7), .2, 'crumb'), (x, y, z + .0008), q.uniform(0, 6)), ALL, .12, .05) for i, (x, y) in enumerate(pts)] if k == 0 else []
def small_plate(k): return plate([SP, [SP[i] for i in (0, 3, 5, 7, 9, 12, 15)], [SP[i] for i in (0, 3, 8, 14)]][k], (34, 16, 9)[k], .0790), PT, .95, 0
def cake_slice(k):
    a = math.radians(21); w = [frosting(-a, a, k)] + cut(-a, -1, k, 1410) + cut(a, 1, k, 1411); q = np.random.default_rng(1412); pts = [(x, y) for x, y in q.normal(0, 1, (16, 2)) * [.014, .011] + [.030, -.020]]
    return [small_plate(k)] + [(spun(o, (.012, -.052, PF), math.pi / 2 + .50), *z) for o, *z in w] + crumbs(pts, PF, k, 1413)
def lathe(pr, sg, uv, name='ware'):
    import bmesh
    an = np.linspace(0, 2 * math.pi, sg + 1); o = grid([np.stack([r * np.cos(an), r * np.sin(an), np.full(sg + 1, z)], -1) for r, z in pr], [uv(an / 6.2832, np.full(sg + 1, i / len(pr))) for i in range(len(pr))], name); weld(o, 1e-5); b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(o.data); b.free(); return o
def cake_stand(k):
    pr = [(.0004, 0), (.062, 0), (.064, .004), (.050, .010), (.016, .020), (.013, .050), (.017, .076), (.060, .086), (.140, .092), (.150, .097), (.1505, .101), (.146, .1015), (.138, .0975), (.0004, .0965)]; r = [(lathe([pr[i] for i in pk(k, range(14), (1, 4, 6, 8, 10, 13), (1, 5, 10, 13))], pk(k, 40, 26, 9), WHITE), ALL, .93, 0)]; Z = .0965; a0, a1 = -math.pi / 2 + .62, 1.5 * math.pi - .80
    w = [frosting(a0, a1, k)] + cut(a0, -1, k, 1420) + cut(a1, 1, k, 1421); q = np.random.default_rng(1422); r += [(spun(o, (0, 0, Z)), *z) for o, *z in w] + crumbs([(.055 * math.cos(t) + dx, .055 * math.sin(t) + dy) for t, dx, dy in zip(q.normal(-1.65, .45, 20), *q.normal(0, .016, (2, 20)))], Z, k, 1423)
    r.append((lathe([(.0004, .2140), (.011, .2145), (.007, .2200), (.012, .2270), (.013, .2330), (.008, .2380), (.0004, .2390)], pk(k, 14, 7, 4), STEEL, 'knob'), ALL, 1., 0)); return r
for name, fn in (('cake_slice', cake_slice), ('cake_stand', cake_stand)):
    res = []
    for k in range(3): it = fn(k); t = bvh([q[0] for q in it if not q[0].name.startswith(('plate', 'crumb'))]); res.append(join([arrays(o, tl, t, w, s, (lambda P, N_: np.maximum(openness(t, P, N_), .06))) for o, tl, w, s in it]))
    write_dish(f'{out}/{name}.bin', name, res, 'counter', None)
