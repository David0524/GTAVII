"""
A table at Hanyang House: grilled marinated beef, rice, ox-bone soup in its white broth, and three side dishes (kimchi, bean sprouts, spinach).
Kimchi: scan "Kimchi" by Donghee_Kim, CC-BY 4.0. The beef's grain: the picture of "Beef for sukiyaki" by seirogan, CC-BY 4.0, recolored to grilled. The rest is our own.
"""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from foodlib import *
from PIL import Image, ImageDraw
kim_scan, beef_scan, out = sys.argv[1:4]; reset(); rng = np.random.default_rng(32); C = lambda *c: np.array(c) / 255.; L = lambda a, b, t: a + (b - a) * np.asarray(t)[..., None]
AT = dict(meat=(0, .095), rice=(-.105, -.105), soup=(.055, -.095), kimchi=(-.185, .035), sprouts=(.180, .060), spinach=(.185, -.055))
def move(o, at, dz=0, rot=0):
    c, s = math.cos(rot), math.sin(rot); set_co(o, co(o) @ np.array([[c, s, 0], [-s, c, 0], [0, 0, 1]]) + [*at, dz]); return o
# ---- porcelain: (outside from the lip down, then inside from the middle up to the lip)
def bowl(R, H, foot, seg):
    o = [(R, H), (R * .985, H * .86), (R * .90, H * .52), (R * .70, H * .20), (foot, H * .07), (foot, 0), (foot * .86, 0), (foot * .82, H * .05), (0, H * .06)]; i = [(0, H * .14), (foot * .8, H * .15), (R * .66, H * .27), (R * .86, H * .56), (R * .95, H * .87), (R * .985, H * 1.005), (R, H)]
    if seg < 20: o = [o[0], o[2], o[3], o[5]] if seg > 9 else [o[0], o[3], o[5]]; i = [i[2], i[4], i[6]] if seg > 9 else [i[3], i[6]]
    r = []
    for prof, sgn in ((o, 1), (i, -1)):
        V, F, UV = [], [], []
        for k, (a, z) in enumerate(prof):
            for q in range(seg + 1): t = 2 * math.pi * q / seg; V.append((a * math.cos(t), a * math.sin(t), z)); UV.append((q / seg, .02 + (.44 if sgn > 0 else .0) + .40 * k / (len(prof) - 1)))
        s = seg + 1
        for k in range(len(prof) - 1):
            for q in range(seg): f = (k * s + q, (k + 1) * s + q, (k + 1) * s + q + 1, k * s + q + 1); F.append(f)
        ob = new_mesh('bowl', V, F, UV); weld(ob, 1e-5); W = co(ob); vn = np.array([v.normal[:] for v in ob.data.vertices]); m = np.hypot(W[:, 0], W[:, 1]) > R * .8
        if ((vn[m, :2] * W[m, :2]).sum() * sgn) < 0: ob.data.flip_normals()
        r.append(ob)
    return r
inside_r = lambda R, H, foot: (lambda z: np.interp(z, [H * .14, H * .27, H * .56, H * .87, H], [foot * .8, R * .66, R * .86, R * .95, R * .985]))
N = 1024; g = (np.arange(N) + .5) / N; U, V_ = np.meshgrid(g, g)
# ---- heaps: a dome over a bowl whose skin is a picture, with loose pieces on it
def heap(R, z0, h, rings, seg, bump, tile=(0, 0, 1), power=1.7, flat=.0):
    V, F, UV = [(0, 0, z0 + h + float(bump(0, 0)))], [], [(tile[0] + tile[2] / 2, tile[1] + tile[2] / 2)]
    for i in range(1, rings + 1):
        for k in range(seg): a = 2 * math.pi * k / seg; q = i / rings; r = R * q; x, y = r * math.cos(a), r * math.sin(a); V.append((x, y, z0 + h * (1 - q ** power) + float(bump(x, y)) * (1 - q ** 6))); UV.append((tile[0] + tile[2] * (.5 + .48 * q * math.cos(a)), tile[1] + tile[2] * (.5 + .48 * q * math.sin(a))))
    F += [(0, 1 + k, 1 + (k + 1) % seg) for k in range(seg)]; F += [(1 + (i - 1) * seg + k, 1 + i * seg + k, 1 + i * seg + (k + 1) % seg, 1 + (i - 1) * seg + (k + 1) % seg) for i in range(1, rings) for k in range(seg)]; return new_mesh('heap', V, F, UV)
def wob(a, s): return lambda x, y: a * (math.sin(x * s + 1) * math.sin(y * s * 1.13 + 2) + .5 * math.sin(x * s * 2.3 + y * s * 1.9))
def tubes(n, seg, sides, make, seed, uvbox):
    """bent strings: make(r) gives center line (k,3) and radii; flat(ish) cross section"""
    r = np.random.default_rng(seed); V, F, UV = [], [], []
    for m in range(n):
        P, w, h = make(r, m); b = len(V); u0, v0 = r.uniform(0, .8), r.uniform(0, .8); K = len(P)
        for i, p in enumerate(P):
            d = P[min(i + 1, K - 1)] - P[max(i - 1, 0)]; d = d / (np.linalg.norm(d) + 1e-9); sd = np.cross([0, 0, 1], d); sd = sd / (np.linalg.norm(sd) + 1e-9); up = np.cross(d, sd)
            for c in range(sides): a = 2 * math.pi * c / sides; V.append(p + sd * math.cos(a) * w[i] + up * math.sin(a) * h[i]); UV.append((uvbox[0] + uvbox[2] * (u0 + .2 * i / K), uvbox[1] + uvbox[3] * (v0 + .2 * c / sides)))
        for i in range(K - 1):
            for c in range(sides): F.append((b + i * sides + c, b + i * sides + (c + 1) % sides, b + (i + 1) * sides + (c + 1) % sides, b + (i + 1) * sides + c))
    return face_out(new_mesh('strings', V, F, UV)) if n else None
# ---- beef: thin slices crumpled on themselves, piled; color from the raw beef's own marbling
import bmesh
def slices(n, a, b, seed=5):
    r = np.random.default_rng(seed); V, F, UV = [], [], []; H = np.zeros((40, 40)); cell = .19 / 40
    for m in range(n):
        rr = .072 * math.sqrt(r.random()); t = r.uniform(0, 6.28); cx, cy = rr * math.cos(t) * 1.12, rr * math.sin(t) * .86; ln, wd = r.uniform(.030, .058), r.uniform(.020, .034); rot = r.uniform(0, 6.28); f1, f2 = r.uniform(70, 150), r.uniform(60, 130); p1, p2, p3 = r.uniform(0, 6.28, 3); amp = r.uniform(.0024, .0052); fold = r.uniform(.0, .8); u0, v0 = r.uniform(.0, .55), r.uniform(.0, .55); ps = []; base = len(V)
        for i in range(a):
            for j in range(b):
                s, q = i / (a - 1) * 2 - 1, j / (b - 1) * 2 - 1; s1, q1 = s * math.sqrt(1 - q * q / 2.3), q * math.sqrt(1 - s * s / 2.3); ed = 1 + .10 * math.sin(4 * s + p1) + .08 * math.sin(7 * q + p2); x, y = s1 * ln / 2 * ed * 1.15, q1 * wd / 2 * (1 + .14 * math.sin(3.3 * s + p3)) * 1.15; z = amp * (math.sin(x * f1 + p1) + .8 * math.sin(y * f2 + p2 + x * 40)) + .0012 * math.sin(x * 330 + p3) * math.sin(y * 290 + p1)
                k = max(0, q - .25) * fold; y2 = y - k * wd * .55; z += math.sin(min(k * 2.2, math.pi)) * .008; ps.append((cx + x * math.cos(rot) - y2 * math.sin(rot), cy + x * math.sin(rot) + y2 * math.cos(rot), z)); UV.append((u0 + .42 * (s + 1) / 2, v0 + .30 * (q + 1) / 2))
        ps = np.array(ps); ix = np.clip((ps[:, 0] / cell + 20).astype(int), 0, 39); iy = np.clip((ps[:, 1] / cell + 20).astype(int), 0, 39); pl = plate_z(np.hypot(ps[:, 0], ps[:, 1]) * .95) + .0012; lo = np.maximum(H[ix, iy] * .80, pl); lift = np.percentile(lo - (ps[:, 2] - ps[:, 2].min()), 82); z = ps[:, 2] - ps[:, 2].min() + lift; z = np.maximum(z * .55 + (lo + .0012 + (ps[:, 2] - ps[:, 2].min()) * .7) * .45, pl); ps[:, 2] = z; np.maximum.at(H, (ix, iy), z + .0010); V += ps.tolist()
        F += [(base + i * b + j, base + (i + 1) * b + j, base + (i + 1) * b + j + 1, base + i * b + j + 1) for i in range(a - 1) for j in range(b - 1)]
    o = new_mesh('beef', V, F, UV); 
    if sum(p.normal.z for p in o.data.polygons) < 0: o.data.flip_normals()
    md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = .0017; md.offset = -1; me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.clear(); o.data = me; me.shade_smooth(); return o, H
b_o, bpx = load_scan(beef_scan); hh, ww = bpx.shape[:2]; uvb = uvs(b_o); cb = vert_color(b_o, bpx); red = (cb[:, 0] - cb[:, 1]) > .18
# the largest clean patch of beef in that picture
um = used_mask(b_o, ww, hh) & ((bpx[..., 0] - bpx[..., 1]) > .10); sz = ww // 5; sm = ndimage.uniform_filter(um.astype(float), sz); cy, cx = np.unravel_index(sm.argmax(), sm.shape); y0, x0 = np.clip(cy - sz // 2, 0, hh - sz), np.clip(cx - sz // 2, 0, ww - sz); patch = bpx[y0:y0 + sz, x0:x0 + sz]; print('beef patch', round(float(sm.max()), 2), sz); patch = fill_gaps(patch, um[y0:y0 + sz, x0:x0 + sz]) if um[y0:y0 + sz, x0:x0 + sz].any() else patch
q = np.concatenate([patch, patch[::-1]]); q = np.concatenate([q, q[:, ::-1]], 1); q = ndimage.zoom(q, (N / q.shape[0], N / q.shape[1], 1), order=1)[:N, :N]; fat = smooth(.35, .75, q[..., 1]); n1, n2, n3 = noise(N, 7, 1), noise(N, 30, 2), noise(N, 120, 3, 2)
beef = L(np.ones((N, N, 3)) * C(128, 74, 44), C(206, 152, 102), np.clip(fat * .9 + .35 * smooth(.55, .8, noise(N, 9, 33)), 0, 1)); beef = L(beef, C(146, 74, 34), smooth(.45, .75, n2) * .5); beef = L(beef, C(40, 21, 13), smooth(.57, .74, n1 * .6 + n2 * .4) * .9); fib = noise(N, 16, 4, 2); beef *= (.86 + .28 * noise(N, 100, 5, 2))[..., None]
def seeds(pic, n, col, a, b, rr):
    k = Image.new('L', (N, N)); d = ImageDraw.Draw(k)
    for _ in range(n): x, y = rr.uniform(0, N, 2); t = rr.uniform(0, 3.14); d.line([(x, y), (x + a * math.cos(t), y + a * math.sin(t))], fill=255, width=b)
    return L(pic, col, ndimage.gaussian_filter(np.array(k) / 255., .8) * .95)
beef = seeds(beef, 170, C(232, 208, 156), 9, 6, rng); save_png(f'{out}/beef.png', beef)
# ---- strings and grains, one sheet of four quarters: sprouts | rice / spinach | soup
quad = np.zeros((N, N, 3)); H2 = N // 2
sprt = L(np.ones((H2, H2, 3)) * C(238, 232, 204), C(214, 200, 150), noise(H2, 8, 10)); sprt[:H2 // 8] = C(222, 184, 84) * (.9 + .2 * noise(H2, 30, 11)[:H2 // 8, :, None])
im = Image.new('RGB', (H2, H2), (196, 193, 184)); d = ImageDraw.Draw(im)
for t in range(5200): x, y = rng.uniform(-8, H2 + 8, 2); a = rng.uniform(0, 3.14); v = 172 + 74 * (t / 5200) + rng.normal(0, 5); l = 9; dx, dy = l * math.cos(a), l * math.sin(a); d.line([(x + 1, y + 2), (x + dx + 1, y + dy + 2)], fill=(int(v * .82),) * 2 + (int(v * .79),), width=8); d.line([(x, y), (x + dx, y + dy)], fill=(int(v), int(v * .995), int(v * .965)), width=6)
ricep = np.asarray(im, float)[::-1] / 255.
spin = L(np.ones((H2, H2, 3)) * C(38, 74, 26), C(20, 44, 16), noise(H2, 7, 12)); vein = smooth(.86, .97, np.abs(np.sin(U[:H2, :H2] * 150 + 6 * noise(H2, 6, 13)))); spin = L(spin, C(96, 128, 58), vein * .55); spin = L(spin, C(120, 148, 74), smooth(.66, .8, noise(H2, 14, 14)) * .4)
qy, qx = np.mgrid[0:H2, 0:H2] / H2 - .5; qr = np.hypot(qx, qy) / .48; sp = L(np.ones((H2, H2, 3)) * C(236, 228, 208), C(222, 210, 184), smooth(.2, .9, noise(H2, 5, 15))); sp = L(sp, C(244, 238, 222), smooth(.86, 1.0, qr) * .6); sp = L(sp, C(150, 112, 84), smooth(.60, .72, noise(H2, 7, 16)) * .22); sp = L(sp, C(206, 190, 150), smooth(.68, .78, noise(H2, 6, 18)) * .10)
for _ in range(150): a_ = rng.uniform(0, 6.28); x, y = np.array([math.cos(a_), math.sin(a_)]) * .46 * rng.random() ** .35; r_ = .003 + .016 * rng.random() ** 3; dd = np.hypot(qx - x, qy - y); sp = L(sp, C(226, 196, 128), np.exp(-((dd - r_) / .0022) ** 2) * .38 + (dd < r_) * .14)
quad[:H2, :H2] = sprt; quad[:H2, H2:] = ricep; quad[H2:, :H2] = spin; quad[H2:, H2:] = sp; save_png(f'{out}/sides.png', quad)
# ---- china picture: plain white with a thin blue line at the lip, the grey of the unglazed foot
ch = np.ones((N, N, 3)) * [.88, .88, .86]; ch *= (.985 + .03 * noise(N, 8, 20))[..., None]; bl = lambda a, b: smooth(a - .001, a + .001, V_) * (1 - smooth(b - .001, b + .001, V_)); lip = np.maximum(bl(.474, .484), bl(.403, .411)) * (.75 + .25 * noise(N, 60, 21)); ch = L(ch, C(46, 70, 128), lip); ch = np.where((V_ > .9)[..., None], np.array([.62, .625, .63]) * (.94 + .12 * noise(N, 90, 22, 2))[..., None], ch)
save_png(f'{out}/china.png', ch)
# ---- kimchi: two cut lengths of the scanned head, side by side
k0, kpx = load_scan(kim_scan); KV = co(k0); KC = vert_color(k0, kpx); kh, kw = kpx.shape[:2]
wood = (KC[:, 2] > .30) & (KC[:, 0] - KC[:, 2] < .42) & (KC[:, 0] > .55) & (KC[:, 1] / (KC[:, 0] + 1e-6) > .72); zt = np.percentile(KV[wood, 2], 60); keep = KV[:, 2] > zt + .03; P_ = KV[keep]; print('kimchi above the board', keep.mean().round(2), P_.min(0).round(2), P_.max(0).round(2))
keep_verts(k0, keep); drop_islands(k0, 400); KV = co(k0); ctr = KV.mean(0); u_, s_, vt = np.linalg.svd((KV - ctr)[::7, :2], full_matrices=False); ax = np.array([[vt[0, 0], vt[0, 1], 0], [-vt[0, 1], vt[0, 0], 0], [0, 0, 1]]); KV = (KV - ctr) @ ax.T; ext = KV.max(0) - KV.min(0); sc = .200 / ext[0]; KV *= sc; KV[:, 2] -= KV[:, 2].min(); print('kimchi size', (ext * sc).round(3)); set_co(k0, KV); save_png(f'{out}/kimchi.png', fill_gaps(kpx, used_mask(k0, kw, kh)))
def kimchi(tris):
    r = []
    for x0, x1, dy, rot in ((-.060, -.026, -.0165, .10), (-.022, .012, .0165, -.12)):
        o = k0.copy(); o.data = k0.data.copy(); bpy.context.scene.collection.objects.link(o); v = co(o); keep_verts(o, (v[:, 0] > x0) & (v[:, 0] < x1) & (abs(v[:, 1]) < .030)); drop_islands(o, 60); v = co(o); v -= [(x0 + x1) / 2, np.median(v[:, 1]), 0]; q = np.hypot(v[:, 0], v[:, 1]) / .034; v[:, 1] *= .92; v[:, 2] = v[:, 2] * 1.05 * (1 - .22 * np.clip(q, 0, 1) ** 2); set_co(o, v); o = decimated(o, tris); move(o, (dy * .1, dy), .0078, rot + .1); V2 = co(o); d_ = np.hypot(V2[:, 0], V2[:, 1]); lim = .0405; f_ = np.where(d_ > lim, lim / np.maximum(d_, 1e-9), 1); V2[:, :2] *= f_[:, None]; d_ = np.minimum(d_, lim); R_, H_, ft = ZB['side']; fl = np.interp(d_, [0, ft * .8, R_ * .66, R_ * .86, R_ * .95], [H_ * .14, H_ * .15, H_ * .27, H_ * .56, H_ * .87]) + .0007; V2[:, 2] = np.maximum(V2[:, 2], fl); set_co(o, V2); r.append(o)
    return r
# ---- the table
ZB = dict(rice=(.0565, .052, .029), soup=(.0740, .058, .036), side=(.0480, .027, .027))
def scene(k):
    sg = [28, 14, 7][k]; o = []; add = lambda ob, tile, w, s, at=None, dz=0, rot=0: o.append((move(ob, at, dz, rot) if at else ob, tile, w, s)); CH, BF, SD, KM = (.5, .5, .25), (.5, 0, .25), (.75, 0, .25), (0, 0, .5)
    prof = [(r * .98, z) for r, z in RESTAURANT]; prof = prof if k == 0 else [prof[i] for i in ([0, 3, 5, 7, 9, 12, 15] if k == 1 else [0, 3, 8, 14])]; pl = plate(prof, [44, 18, 8][k], .1207); add(pl, (.75, .5, .25), .95, 0, AT['meat'])
    bf, H = slices([30, 22, 8][k], [7, 4, 3][k], [5, 3, 2][k]); add(bf, BF, .80, .12, AT['meat'])
    for nm, key in (('rice', 'rice'), ('soup', 'soup'), ('kimchi', 'side'), ('sprouts', 'side'), ('spinach', 'side')):
        for b in bowl(*ZB[key], sg): add(b, CH, .95, .02, AT[nm])
    SQ = dict(sprouts=(0, .02, .46, .44), rice=(.51, .01, .48), spinach=(0, .52, .46, .46), soup=(.5, .5, .5))
    # rice: mounded above the lip, loose grains on its skin
    add(heap(.0535, .040, .023, [9, 4, 2][k], [30, 14, 7][k], wob(.0011, 260), SQ['rice']), SD, .42, .45, AT['rice'])
    def grain(r, m): a, q = r.uniform(0, 6.28), math.sqrt(r.random()) * .96; x, y = .0535 * q * math.cos(a), .0535 * q * math.sin(a); z = .040 + .023 * (1 - q ** 1.7) + .0006; t = r.uniform(0, 6.28); d = np.array([math.cos(t), math.sin(t), r.normal(0, .35)]) * .0031; p = np.array([x, y, z]); return np.array([p - d, p - d * .45, p + d * .45, p + d]), [.0004, .00125, .00125, .0004], [.0004, .0011, .0011, .0004]
    if k == 0: add(tubes(110, 4, 3, grain, 6, (.52, .30, .2, .1)), SD, .50, .5, AT['rice'])
    # soup: white broth, scallion rings, a few shreds of beef breaking the surface
    add(heap(.0672, .0432, 0, [4, 2, 1][k], [40, 16, 8][k], lambda x, y: 0, SQ['soup']), SD, .97, .15, AT['soup'])
    def ring(r, m): a, q = r.normal(.8, 1.3), math.sqrt(r.random()) * .052; c = np.array([q * math.cos(a), q * math.sin(a), .0438]); R = r.uniform(.0022, .0042); t = np.linspace(0, 6.2832, 8 if k == 0 else 5); return np.c_[c[0] + R * np.cos(t), c[1] + R * np.sin(t) * r.uniform(.7, 1), np.full(len(t), c[2])], [.0006] * len(t), [.0010] * len(t)
    add(tubes([20, 7, 1][k], 8, 3, ring, 7, (.05, .80, .1, .1)), SD, .9, .6, AT['soup'])
    # bean sprouts: heads and tails; spinach: wilted ribbons
    def sprout(r, m):
        a, q = r.uniform(0, 6.28), math.sqrt(r.random()) * .030; x, y = q * math.cos(a), q * math.sin(a); t = r.uniform(0, 6.28); K = 7 if k == 0 else 3; ln = r.uniform(.020, .038); bd = r.normal(0, 60); P = []
        for i in range(K): e = math.hypot(x, y) / .044; e = min(e, .92); f = min(1, math.hypot(x, y) and .92 * .044 / max(math.hypot(x, y), 1e-6)); P.append((x * f, y * f, .0205 + .0145 * (1 - e ** 2) + r.uniform(0, .0032) * (1 if i in (0, K - 1) else .6))); t += bd * ln / K; x += math.cos(t) * ln / K; y += math.sin(t) * ln / K
        w = [.0023, .0026] + [.00125] * (K - 3) + [.0004] * (K > 2); return np.array(P), w, w
    add(heap(.0425, .018, .013, [5, 3, 2][k], [22, 12, 7][k], wob(.0012, 300), (.0, .03, .40)), SD, .6, .4, AT['sprouts']); add(tubes([62, 28, 4][k], 8, 3, sprout, 8, SQ['sprouts']), SD, .82, .65, AT['sprouts'])
    def leaf(r, m):
        a, q = r.uniform(0, 6.28), math.sqrt(r.random()) * .031; x, y = q * math.cos(a), q * math.sin(a); t = r.uniform(0, 6.28); K = 6 if k == 0 else 3; ln = r.uniform(.018, .036); bd = r.normal(0, 90); P = []; W = r.uniform(.002, .0052)
        for i in range(K): d_ = math.hypot(x, y); f = min(1, .041 / max(d_, 1e-6)); P.append((x * f, y * f, .0195 + .0140 * (1 - (min(d_, .041) / .044) ** 2) + r.uniform(-.0008, .0030))); t += bd * ln / K; x += math.cos(t) * ln / K; y += math.sin(t) * ln / K
        w = W * np.sin(np.linspace(.35, 2.8, K)); return np.array(P), w * r.uniform(.8, 1.3, K), np.full(K, .0008)
    add(heap(.0425, .018, .012, [5, 3, 2][k], [22, 12, 7][k], wob(.0014, 260), SQ['spinach'][:2] + (.46,)), SD, .8, .3, AT['spinach']); add(tubes([62, 26, 4][k], 7, 3, leaf, 9, SQ['spinach']), SD, .92, .4, AT['spinach'])
    for b in kimchi([1100, 180, 30][k]): add(b, KM, .85, .5, AT['kimchi'])
    # steel chopsticks and spoon at the right
    def stick(r, m): return np.array([(.158 + .008 * m, -.165, .0022), (.156 + .008 * m, .0 - .02, .0022)]) + [0, 0, 0], [.0030, .0014], [.0016, .0011]
    add(tubes(2, 2, 6 if k == 0 else 3, stick, 10, (0, .93, .4, .05)), CH, .97, 0)
    return o
S0 = scene(0); tree = bvh([q[0] for q in S0]); m = 128; gg = ((np.arange(m) + .5) / m - .5) * 2 * .1207 / .985; GX, GY = np.meshgrid(gg, gg); GR = np.hypot(GX, GY); ao = np.ones(m * m); ok = GR.ravel() < .12; PZ = plate_z(GR.ravel() / .98); ao[ok] = openness(tree, np.c_[GX.ravel() + AT['meat'][0], GY.ravel() + AT['meat'][1], PZ][ok], np.tile([0., 0, 1], (ok.sum(), 1)))[:, 1]
pl = plate_picture(512, None, [(.1120, .1138, (.18, .27, .50))], 12, None, R=.1207); ao = ndimage.zoom(ndimage.gaussian_filter(ao.reshape(m, m), .6), 4, order=1, mode='nearest', grid_mode=True); y, x = np.mgrid[0:512, 0:512]; R_ = np.hypot(x - 256, y - 256) / 252; sauce = smooth(.40, .55, noise(512, 5, 40) + .35 * (1 - R_ * 1.25)) * smooth(.80, .66, R_); pl = pl * (1 - sauce[..., None]) + pl * np.array([.52, .30, .14]) * sauce[..., None]; save_png(f'{out}/plate_beef.png', pl * (.12 + .88 * ao)[..., None])
soup_tree = bvh([q[0] for q in S0 if q[0].name.startswith('bowl') or q[0].name.startswith('plate')])
def out_(k):
    q_ = S0 if k == 0 else scene(k); print(k, [(q[0].name.split('.')[0], sum(len(p.vertices) - 2 for p in q[0].data.polygons)) for q in q_]); return join([arrays(q, t, soup_tree if s == .15 else tree, w, s) for q, t, w, s in q_])
write_dish(f'{out}/hanyang.bin', 'hanyang', [out_(0), out_(1), out_(2)], 'hanyang', dict(feet=[[x, -y, r, r] for x, y, r in ((*AT['meat'], .1207), *((*AT[k], ZB[b][0] * .86) for k, b in (('rice', 'rice'), ('soup', 'soup'), ('kimchi', 'side'), ('sprouts', 'side'), ('spinach', 'side'))))]))
