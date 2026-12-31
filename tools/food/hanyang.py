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
            for q in range(seg + 1): t = 2 * math.pi * q / seg; V.append((a * math.cos(t), a * math.sin(t), z)); UV.append((.012 + .976 * q / seg, .02 + (.44 if sgn > 0 else .0) + .40 * k / (len(prof) - 1)))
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
        F += [tuple(b + c for c in range(sides)), tuple(b + (K - 1) * sides + c for c in range(sides))[::-1]]
        for i in range(K - 1):
            for c in range(sides): F.append((b + i * sides + c, b + i * sides + (c + 1) % sides, b + (i + 1) * sides + (c + 1) % sides, b + (i + 1) * sides + c))
    return face_out(new_mesh('strings', V, F, UV)) if n else None
# ---- beef: thin slices crumpled on themselves, piled; color from the raw beef's own marbling
import bmesh
def slices(n, a, b, seed=5):
    r = np.random.default_rng(seed); V, F, UV = [], [], []; cell = .19 / 60; H = np.zeros((60, 60)); al, be = np.meshgrid(np.linspace(-1, 1, a), np.linspace(-1, 1, b), indexing='ij')
    for m in range(n):
        rr = .073 * math.sqrt((m + .5) / n) if m < n * .6 else .046 * math.sqrt(r.random()); t = m * 2.39996 + r.normal(0, .3); cx, cy = rr * math.cos(t) * 1.12, rr * math.sin(t) * .84; ln, wd = r.uniform(.034, .058), r.uniform(.018, .028); rot = r.uniform(0, 6.28); p1, p2, p3 = r.uniform(0, 6.28, 3); wv = r.uniform(1.6, 3.0); amp = r.uniform(.0022, .0046); bend = r.normal(0, .8)
        taper = 1 - .30 * abs(al) ** 3; x = al * ln / 2; y = be * wd / 2 * taper * (1 + .10 * np.sin(5 * al + p3)); z = amp * np.sin(al * math.pi * wv + p1 + be * .9 * math.sin(p2)) * (.75 + .35 * be * math.sin(p3)) + .0030 * be ** 2 * math.sin(p2 + al.mean()) + .0016 * np.sin(be * 2.6 + al * 4 + p2); roll = np.clip(be - .35, 0, 1) * (r.random() < .45); y = y - roll * wd * .42; z = z + np.sin(np.clip(roll * 2.4, 0, math.pi)) * .0055
        an = rot + bend * al * .5; X_ = cx + x * np.cos(an) - y * np.sin(an); Y_ = cy + x * np.sin(an) + y * np.cos(an); ix = np.clip((X_ / cell + 30).astype(int), 0, 59); iy = np.clip((Y_ / cell + 30).astype(int), 0, 59); pl = plate_z(np.hypot(X_, Y_) * 1.02) + .0011; lo = np.maximum(H[ix, iy], pl); rel = z - z.min(); base_ = np.percentile(lo - rel, 60); drape = np.maximum(rel + base_, lo + .0010 + rel * .55); z = np.minimum(drape, lo + .0110)
        for q in range(1, a - 1): z[q] = z[q] * .5 + (z[q - 1] + z[q + 1]) * .25
        z = np.maximum(z, pl); np.maximum.at(H, (ix, iy), np.minimum(z, .034)); base = len(V); V += np.c_[X_.ravel(), Y_.ravel(), z.ravel()].tolist(); c = r.integers(0, 16); fl = -1 if r.random() < .5 else 1; UV += np.c_[(c % 4 + .5 + .46 * al.ravel() * fl) / 4, (c // 4 + .5 + .44 * be.ravel()) / 4].tolist()
        F += [(base + p * b + q, base + (p + 1) * b + q, base + (p + 1) * b + q + 1, base + p * b + q + 1) for p in range(a - 1) for q in range(b - 1)]
    o = new_mesh('beef', V, F, UV)
    if sum(p.normal.z for p in o.data.polygons) < 0: o.data.flip_normals()
    md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = .0013; md.offset = -1; me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.clear(); o.data = me; me.shade_smooth(); return o, H
b_o, bpx = load_scan(beef_scan); hh, ww = bpx.shape[:2]; uvb = uvs(b_o); cb = vert_color(b_o, bpx); red = (cb[:, 0] - cb[:, 1]) > .18
# the largest clean patch of beef in that picture
um = used_mask(b_o, ww, hh) & ((bpx[..., 0] - bpx[..., 1]) > .10); sz = ww // 5; sm = ndimage.uniform_filter(um.astype(float), sz); cy, cx = np.unravel_index(sm.argmax(), sm.shape); y0, x0 = np.clip(cy - sz // 2, 0, hh - sz), np.clip(cx - sz // 2, 0, ww - sz); patch = bpx[y0:y0 + sz, x0:x0 + sz]; print('beef patch', round(float(sm.max()), 2), sz); patch = fill_gaps(patch, um[y0:y0 + sz, x0:x0 + sz]) if um[y0:y0 + sz, x0:x0 + sz].any() else patch
q = np.concatenate([patch, patch[::-1]]); q = np.concatenate([q, q[:, ::-1]], 1); q = ndimage.zoom(q, (N / q.shape[0], N / q.shape[1], 1), order=1)[:N, :N]; fat = smooth(.35, .75, q[..., 1]); n1, n2, n3 = noise(N, 7, 1), noise(N, 30, 2), noise(N, 120, 3, 2)
u4, v4 = (U * 4) % 1, (V_ * 4) % 1; cid = (np.floor(U * 4) + 4 * np.floor(V_ * 4)).astype(int); tone = np.random.default_rng(3).uniform(-1, 1, 16)[cid]; grain = np.stack([noise(N, 9, 50 + k, 3) for k in range(2)]); fine = ndimage.zoom(noise(256, 32, 60, 3), (4, 1), order=1); fine = np.tile(fine, (1, 4)) if fine.shape[1] < N else fine
edge = np.minimum(np.minimum(u4, 1 - u4) * 1.6, np.minimum(v4, 1 - v4)) + (n2 - .5) * .10 + (n1 - .5) * .07
beef = L(np.ones((N, N, 3)) * C(134, 92, 64), C(108, 66, 42), smooth(-.6, .8, tone)); beef = L(beef, C(168, 128, 94), smooth(.52, .78, fine) * .55); beef = L(beef, C(204, 172, 130), smooth(.55, .85, fat) * .45); beef = L(beef, C(150, 78, 30), smooth(.45, .72, grain[0]) * .45); beef = L(beef, C(58, 28, 14), smooth(.17, .04, edge) * .88); beef = L(beef, C(38, 20, 12), smooth(.64, .78, grain[1]) * .8); beef *= (.90 + .20 * n3)[..., None]
def seeds(pic, n, col, a, b, rr):
    k = Image.new('L', (N, N)); d = ImageDraw.Draw(k)
    for _ in range(n): x, y = rr.uniform(0, N, 2); t = rr.uniform(0, 3.14); d.line([(x, y), (x + a * math.cos(t), y + a * math.sin(t))], fill=255, width=b)
    return L(pic, col, ndimage.gaussian_filter(np.array(k) / 255., .8) * .95)
beef = seeds(beef, 210, C(236, 214, 164), 8, 6, rng); save_png(f'{out}/beef.png', beef)
# ---- strings and grains, one sheet of four quarters: sprouts | rice / spinach | soup
quad = np.zeros((N, N, 3)); H2 = N // 2
im = Image.new('RGB', (N, N), (206, 203, 192)); d = ImageDraw.Draw(im); rg = np.random.default_rng(12)
for t in range(5200):
    x, y = rg.uniform(-20, N + 20, 2); a = rg.uniform(0, 3.14); f = t / 5200; v = 214 + 34 * f + rg.normal(0, 4); l = rg.uniform(15, 21); dx, dy = l * math.cos(a), l * math.sin(a); w = int(rg.uniform(17, 22))
    def cap_(o, wd, c): d.line([(x - dx / 2 + o[0], y - dy / 2 + o[1]), (x + dx / 2 + o[0], y + dy / 2 + o[1])], fill=c, width=wd); [d.ellipse((x + k * dx / 2 + o[0] - wd / 2, y + k * dy / 2 + o[1] - wd / 2, x + k * dx / 2 + o[0] + wd / 2, y + k * dy / 2 + o[1] + wd / 2), fill=c) for k in (-1, 1)]
    cap_((2, 3), w + 3, tuple(int(v * k) for k in (.90, .885, .85))); cap_((0, 0), w, tuple(int(min(255, v * k)) for k in (1, .995, .965))); cap_((-2, -3), max(3, w // 3), tuple(int(min(255, v * k + 9)) for k in (1, 1, .985)))
save_png(f'{out}/rice.png', ndimage.gaussian_filter(np.asarray(im, float)[::-1] / 255., (1.1, 1.1, 0)))
sprt = L(np.ones((H2, H2, 3)) * C(238, 232, 204), C(214, 200, 150), noise(H2, 8, 10)); sbed = Image.new('RGB', (H2, H2), (170, 158, 112)); sd_ = ImageDraw.Draw(sbed); rs = np.random.default_rng(13)
for t in range(620):
    x, y = rs.uniform(-10, H2 + 10, 2); a = rs.uniform(0, 6.28); bn = rs.normal(0, .12); pts = [(x, y)]; v = .72 + .28 * t / 620
    for _ in range(9): a += bn; x += math.cos(a) * 8; y += math.sin(a) * 8; pts.append((x, y))
    sd_.line([(p[0] + 1, p[1] + 3) for p in pts], fill=tuple(int(c * v * .72) for c in (226, 218, 184)), width=10, joint='curve'); sd_.line(pts, fill=tuple(int(c * v) for c in (243, 237, 210)), width=8, joint='curve')
bedp = np.asarray(sbed, float)[::-1] / 255.; sprt[int(H2 * .5):] = bedp[int(H2 * .5):]; sprt[:H2 // 8] = C(222, 184, 84) * (.9 + .2 * noise(H2, 30, 11)[:H2 // 8, :, None])
im = Image.new('RGB', (H2, H2), (196, 193, 184)); d = ImageDraw.Draw(im)
for t in range(5200): x, y = rng.uniform(-8, H2 + 8, 2); a = rng.uniform(0, 3.14); v = 172 + 74 * (t / 5200) + rng.normal(0, 5); l = 9; dx, dy = l * math.cos(a), l * math.sin(a); d.line([(x + 1, y + 2), (x + dx + 1, y + dy + 2)], fill=(int(v * .82),) * 2 + (int(v * .79),), width=8); d.line([(x, y), (x + dx, y + dy)], fill=(int(v), int(v * .995), int(v * .965)), width=6)
ricep = np.asarray(im, float)[::-1] / 255.
spin = L(np.ones((H2, H2, 3)) * C(38, 74, 26), C(20, 44, 16), noise(H2, 7, 12)); vein = smooth(.86, .97, np.abs(np.sin(U[:H2, :H2] * 150 + 6 * noise(H2, 6, 13)))); spin = L(spin, C(96, 128, 58), vein * .55); spin = L(spin, C(120, 148, 74), smooth(.66, .8, noise(H2, 14, 14)) * .4)
qy, qx = np.mgrid[0:H2, 0:H2] / H2 - .5; qr = np.hypot(qx, qy) / .48; sp = L(np.ones((H2, H2, 3)) * C(236, 228, 208), C(222, 210, 184), smooth(.2, .9, noise(H2, 5, 15))); sp = L(sp, C(244, 238, 222), smooth(.86, 1.0, qr) * .6); sp = L(sp, C(150, 112, 84), smooth(.60, .72, noise(H2, 7, 16)) * .06); sp = L(sp, C(206, 190, 150), smooth(.68, .78, noise(H2, 6, 18)) * .10)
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
# how much is left: beef slices, rice (level, mound), soup level, kimchi pieces, greens
STAGES = dict(hanyang=dict(beef=1., rice=(.040, .023), soup=.0432, kim=2, side=1.), hanyang_half=dict(beef=.40, rice=(.032, .014), soup=.0290, kim=1, side=.5), hanyang_end=dict(beef=.11, rice=None, soup=.0125, kim=0, side=.0)); Q = STAGES['hanyang']
floor_ = lambda key, d: np.interp(d, *(lambda R, H, ft: ([0, ft * .8, R * .66, R * .86, R * .95, R * .985], [H * .14, H * .15, H * .27, H * .56, H * .87, H]))(*ZB[key]))
ZB = dict(rice=(.0565, .052, .029), soup=(.0740, .058, .036), side=(.0480, .027, .027))
def scene(k):
    sg = [28, 14, 7][k]; o = []; add = lambda ob, tile, w, s, at=None, dz=0, rot=0: o.append((move(ob, at, dz, rot) if at else ob, tile, w, s)); CH, BF, SD, KM, RC = (.5, .5, .25), (0, .5, .5), (.75, 0, .25), (0, 0, .5), (.5, 0, .25)
    prof = [(r * .98, z) for r, z in RESTAURANT]; prof = prof if k == 0 else [prof[i] for i in ([0, 3, 5, 7, 9, 12, 15] if k == 1 else [0, 3, 8, 14])]; pl = plate(prof, [44, 18, 8][k], .1207); add(pl, PIC[name][1], .95, 0, AT['meat'])
    bf, H = slices(max(2, round([37, 24, 9][k] * Q['beef'])), [9, 5, 3][k], [4, 3, 2][k]); add(bf, BF, .70, .16, AT['meat'])
    def scal(r, m):
        a, q = r.uniform(0, 6.28), math.sqrt(r.random()) * .058; x, y = q * math.cos(a) * 1.1, q * math.sin(a) * .85; c = .19 / 60; ix, iy = min(59, int(x / c + 30)), min(59, int(y / c + 30)); z = max(H[ix, iy], .006) + .0012; t = r.uniform(0, 6.28); ln = r.uniform(.006, .013); d = np.array([math.cos(t), math.sin(t), r.normal(0, .15)]) * ln / 2; n_ = np.array([-math.sin(t), math.cos(t), 0]) * ln * r.uniform(-.2, .2); p = np.array([x, y, z]); return np.array([p - d, p + n_, p + d]), [.0012, .0019, .0011], [.0006] * 3
    if k < 2: add(tubes(max(4, round([15, 7][k] * Q['beef'] ** .5)), 3, 4 if k == 0 else 3, scal, 14, (.05, .80, .1, .1)), SD, .8, .5, AT['meat'])
    for nm, key in (('rice', 'rice'), ('soup', 'soup'), ('kimchi', 'side'), ('sprouts', 'side'), ('spinach', 'side')):
        for b in bowl(*ZB[key], sg): add(b, CH, .95, .02, AT[nm])
    SQ = dict(sprouts=(0, .07, .46, .16), rice=(.51, .01, .48), spinach=(0, .52, .46, .46), soup=(.5, .5, .5))
    # rice: mounded above the lip, loose grains on its skin
    full = Q['side'] == 1; z_, h_ = Q['rice'] or (0, 0); Rr = .0535 if full else float(inside_r(*ZB['rice'])(z_)) * .99; dig = wob(.0012, 230) if full else (lambda x, y, w=wob(.0014, 230): w(x, y) - .021 / (1 + math.exp((math.hypot(x - .020, y + .024) - .026) / .0022)))          # half: dug into from the eater's side
    if Q['rice']: add(heap(Rr, z_, h_, [9, 4, 2][k], [30, 14, 7][k], dig, (.01, .01, .98)), RC, .60, .75, AT['rice'])
    def grain(r, m):
        a, q = r.uniform(0, 6.28), math.sqrt(r.random()) * .97
        if Q['rice']: x, y = Rr * q * math.cos(a), Rr * q * math.sin(a); z = z_ + h_ * (1 - q ** 1.7) + .0009 + (0 if full else dig(x, y) * (1 - q ** 6))
        else: q *= .046; x, y = q * math.cos(a), q * math.sin(a); z = float(floor_('rice', q)) + .0012; q = 0
        t = r.uniform(0, 6.28); d = np.array([math.cos(t), math.sin(t), -.55 * q * math.cos(t - a)]) * .0029; p = np.array([x, y, z]); return np.array([p - d, p - d * .62, p + d * .62, p + d]), [.0007, .00125, .00125, .0007], [.0006, .0011, .0011, .0006]
    if k == 0: add(tubes(74 if Q['rice'] else 26, 4, 3, grain, 6, (.3, .3, .1, .1)), RC, .62, .8, AT['rice'])
    # soup: white broth, scallion rings, a few shreds of beef breaking the surface
    zs = Q['soup']; Rs = .0672 if full else float(inside_r(*ZB['soup'])(zs)) * .995; add(heap(Rs, zs, 0, [4, 2, 1][k], [40, 16, 8][k], lambda x, y: 0, SQ['soup']), SD, .97, .15, AT['soup'])
    def ring(r, m): a, q = r.normal(.8, 1.3), math.sqrt(r.random()) * (.052 if full else Rs * .8); c = np.array([q * math.cos(a), q * math.sin(a), zs + .0006]); R = r.uniform(.0022, .0042); t = np.linspace(0, 6.2832, 8 if k == 0 else 5); return np.c_[c[0] + R * np.cos(t), c[1] + R * np.sin(t) * r.uniform(.7, 1), np.full(len(t), c[2])], [.0006] * len(t), [.0010] * len(t)
    add(tubes(max(1, round([20, 7, 1][k] * (1 if full else .5 if Q['rice'] else .25))), 8, 3, ring, 7, (.05, .80, .1, .1)), SD, .9, .6, AT['soup'])
    # bean sprouts: heads and tails; spinach: wilted ribbons
    sd_ = Q['side']; low = 0 if full else -.0075; ra = 1 if full else .74; put = lambda x, y, z: z + low if full else max(z + low, float(floor_('side', math.hypot(x, y))) + .0010) if sd_ else float(floor_('side', math.hypot(x, y))) + .0014
    num = lambda n: n if full else max(1, round(n * (sd_ * .75 if sd_ else .09)))
    def sprout(r, m):
        a, q = r.uniform(0, 6.28), math.sqrt(r.random()) * .030 * ra; x, y = q * math.cos(a), q * math.sin(a); t = r.uniform(0, 6.28); K = 7 if k == 0 else 3; ln = r.uniform(.020, .038); bd = r.normal(0, 60); P = []
        for i in range(K): e = math.hypot(x, y) / .044; e = min(e, .92); f = min(1, math.hypot(x, y) and .92 * .044 / max(math.hypot(x, y), 1e-6)); P.append((x * f, y * f, put(x * f, y * f, .0205 + .0145 * (1 - e ** 2) * ra + r.uniform(0, .0032) * (1 if i in (0, K - 1) else .6)))); t += bd * ln / K; x += math.cos(t) * ln / K; y += math.sin(t) * ln / K
        w = [.0023, .0026] + [.00125] * (K - 3) + [.0004] * (K > 2); return np.array(P), w, w
    hp = lambda h, w, tl: heap(.0425, .018, h, [5, 3, 2][k], [22, 12, 7][k], w, tl) if full else heap(.0350, .0115, h * .6, [5, 3, 2][k], [22, 12, 7][k], w, tl)
    if sd_: add(hp(.013, wob(.0012, 300), (.02, .255, .225)), SD, .7, .5, AT['sprouts'])
    add(tubes(num([62, 34, 5][k]), 8, 3, sprout, 8, SQ['sprouts']), SD, .82, .65, AT['sprouts'])
    def leaf(r, m):
        a, q = r.uniform(0, 6.28), math.sqrt(r.random()) * .031 * ra; x, y = q * math.cos(a), q * math.sin(a); t = r.uniform(0, 6.28); K = 6 if k == 0 else 3; ln = r.uniform(.018, .036); bd = r.normal(0, 90); P = []; W = r.uniform(.002, .0052)
        for i in range(K): d_ = math.hypot(x, y); f = min(1, .041 / max(d_, 1e-6)); P.append((x * f, y * f, put(x * f, y * f, .0195 + .0140 * (1 - (min(d_, .041) / .044) ** 2) * ra + r.uniform(-.0008, .0030)))); t += bd * ln / K; x += math.cos(t) * ln / K; y += math.sin(t) * ln / K
        w = W * np.sin(np.linspace(.35, 2.8, K)); return np.array(P), w * r.uniform(.8, 1.3, K), np.full(K, .0008)
    [add(hp(.012, wob(.0014, 260), SQ['spinach'][:2] + (.46,)), SD, .8, .3, AT['spinach'])] if sd_ else 0; add(tubes(num([50, 24, 4][k]), 7, 3, leaf, 9, SQ['spinach']), SD, .92, .4, AT['spinach'])
    for b in kimchi([850, 180, 30][k])[:Q['kim']]: add(b, KM, .85, .5, AT['kimchi'])
    # steel chopsticks and spoon at the right
    def stick(r, m): return np.array([(.158 + .008 * m, -.165, .0022), (.156 + .008 * m, .0 - .02, .0022)]) + [0, 0, 0], [.0030, .0014], [.0016, .0011]
    add(tubes(2, 2, 6 if k == 0 else 3, stick, 10, (0, .93, .4, .05)), CH, .97, 0)
    return o
PIC = dict(hanyang=('plate_beef', (.75, .5, .25)), hanyang_half=('plate_beef_half', (.5, .25, .25)), hanyang_end=('plate_beef_end', (.75, .25, .25)))
for name in STAGES:
    Q = STAGES[name]
    S0 = scene(0); tree = bvh([q[0] for q in S0]); m = 128; gg = ((np.arange(m) + .5) / m - .5) * 2 * .1207 / .985; GX, GY = np.meshgrid(gg, gg); GR = np.hypot(GX, GY); ao = np.ones(m * m); ok = GR.ravel() < .12; PZ = plate_z(GR.ravel() / .98); ao[ok] = openness(tree, np.c_[GX.ravel() + AT['meat'][0], GY.ravel() + AT['meat'][1], PZ][ok], np.tile([0., 0, 1], (ok.sum(), 1)))[:, 1]
    pl = plate_picture(512, None, [(.1120, .1138, (.18, .27, .50))], 12, None, R=.1207); ao = ndimage.zoom(ndimage.gaussian_filter(ao.reshape(m, m), .6), 4, order=1, mode='nearest', grid_mode=True); y, x = np.mgrid[0:512, 0:512]; R_ = np.hypot(x - 256, y - 256) / 252; sauce = smooth(.40, .55, noise(512, 5, 40 + 3 * list(STAGES).index(name)) + .35 * (1 - R_ * 1.25)) * smooth(.70 + (.12 if name != 'hanyang' else 0), .50, R_) * .8; pl = pl * (1 - sauce[..., None]) + pl * np.array([.50, .27, .11]) * sauce[..., None]; save_png(f'{out}/{PIC[name][0]}.png', pl * (.12 + .88 * ao)[..., None])
    # a few big triangles under loose grains would turn black where one grain covers a corner: heaps see only their bowl
    soup_tree = bvh([q[0] for q in S0 if q[0].name.startswith('bowl') or q[0].name.startswith('plate')])
    def out_(k):
        q_ = S0 if k == 0 else scene(k); print(k, [(q[0].name.split('.')[0], sum(len(p.vertices) - 2 for p in q[0].data.polygons)) for q in q_]); return join([arrays(q, t, soup_tree if s in (.15, .75, .8) or (s == .02 and name == 'hanyang_end') else tree, w, s) for q, t, w, s in q_])
    write_dish(f'{out}/{name}.bin', name, [out_(0), out_(1), out_(2)], 'hanyang', dict(feet=[[x, -y, r, r] for x, y, r in ((*AT['meat'], .1207), *((*AT[k], ZB[b][0] * .86) for k, b in (('rice', 'rice'), ('soup', 'soup'), ('kimchi', 'side'), ('sprouts', 'side'), ('spinach', 'side'))))]))
