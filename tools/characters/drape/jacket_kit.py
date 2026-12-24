"""Nick's hung coat (jacket.py) as a kit: lapels, collar, pocket flaps, buttons, turned edges, reduced mesh, folds in the normal map, with
the shirt, tie and trousers of his old kit.  python jacket_kit.py <export dir> <drape.npz> <kit id> [coat triangles]"""
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0]); from finish import *
d, f, KIT = os.path.abspath(sys.argv[1]), sys.argv[2], sys.argv[3]; target = int(sys.argv[4]) if len(sys.argv) > 4 else 3800; o = Lead(d); z = np.load(f); tmp = f'{d}/kit'; os.makedirs(tmp, exist_ok=True); idle = o.M['idle']; E = {k: z[k] for k in z.files if k[0] == 'e'}
flat, tri, panel = z['flat'], z['tri'], z['panel']; hps, hem, wl, cuff, nx, sx, sy = (float(z[k]) for k in ('hps', 'hem', 'wl', 'cuff', 'nx', 'sx', 'sy')); GP, BP = z['G'], z['B']
ids = sew_ids(len(flat), z['seams']); x = together(z['x'], ids); sewn = together(z['sewn'], ids); body = skin(idle, o.pos, o.sj, o.sw); bodyS = skin(z['start'], o.pos, o.sj, o.sw)
unit = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12); sm = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1)); NJ = len(o.J); full = lambda j, w: sum(np.eye(NJ)[j[:, c]] * w[:, c][:, None] for c in range(4))
# ---- weights ----
FD = float(os.environ.get('FD', 0.02)); ADD = float(os.environ.get('ADD', 1)); GAP = float(os.environ.get('GAP', 0.018)); IT = int(os.environ.get('IT', 20)); LEG = float(os.environ.get('LEG', 1))
T, W, _ = closest(bodyS, o.tri, sewn); w = weights_at(o, T, W); far = [o.ji[n] for n in o.ji if any(s in n for s in ('lowerarm', 'hand', 'thumb', 'index', 'middle', 'ring', 'pinky', 'Head', 'jaw', 'eye'))]; tor = panel < 3; w[np.ix_(tor, far)] = 0
for s in 'lr': # (the skirts swing with the hips more than with the legs)
    a, b = o.ji[f'thigh_{s}'], o.ji[f'calf_{s}']; w[:, o.ji['pelvis']] += w[:, a] * (1 - LEG) + w[:, b]; w[:, a] *= LEG; w[:, b] = 0
w /= w.sum(1, keepdims=True) + 1e-9; w = smooth(w, tri, ids, 40); w1 = smooth(w, tri, ids, IT); a_ = sm((hps + wl - 0.03 - x[:, 1]) / 0.10)[:, None] * (panel < 3)[:, None]; w = w * (1 - a_) + w1 * a_; sj, sw = top4(w)
nrm = seam_normals(x, tri, ids); nrm = unit(smooth(nrm, tri, ids, 2)); lowT = reduce(tmp, x, nrm, tri, target); used = np.unique(lowT); re = np.full(len(x), -1); re[used] = np.arange(len(used)); L = dict(x=x[used], tri=re[lowT]); L['ids'] = np.unique(ids[used], return_inverse=True)[1]; L['n'] = seam_normals(L['x'], L['tri'], L['ids'])
Ps, Ns = samples(L['x'], L['tri'], L['n'], 0.004); kd = cKDTree(Ps); Pb, Nb = samples(body, o.tri, vnormals(body, o.tri), 0.004); kb = cKDTree(Pb)
def above(p, c, only=True): i = kd.query(p)[1]; dd = ((p - Ps[i]) * Ns[i]).sum(1); m = np.maximum(c - dd, 0) if only else c - dd; return p + np.reshape(m, (-1, 1)) * Ns[i]
Lp_ = panel[used][L['tri'][:, 0]]; side_ = [samples(L['x'], L['tri'][Lp_ == k], L['n'], 0.004) for k in range(5)]; skd = [cKDTree(a) for a, _ in side_]
def above_of(k, p, c): i = skd[k].query(p)[1]; dd = ((p - side_[k][0][i]) * side_[k][1][i]).sum(1); return p + np.maximum(c - dd, 0)[:, None] * side_[k][1][i] # (over its own front only: the right lapel's foot goes under the left front)
def under(p, c): i = kd.query(p)[1]; return Ps[i] - Ns[i] * c
def offskin(p, lo, hi): i = kb.query(p)[1]; dd = ((p - Pb[i]) * Nb[i]).sum(1); return p + (np.clip(dd, lo, hi) - dd)[:, None] * Nb[i]
flat3 = np.c_[flat, np.zeros(len(flat))]; ptri = [tri[panel[tri[:, 0]] == k] for k in range(5)]
def surf(k, q, c):
    """the coat's surface at places of flat piece k, c above it"""
    q = np.asarray(q, float); T_, W_, _ = closest(flat3, ptri[k], np.c_[q, np.zeros(len(q))]); t = ptri[k][T_]; p = (x[t] * W_[:, :, None]).sum(1); n = unit((nrm[t] * W_[:, :, None]).sum(1)); return above_of(k, p + n * np.reshape(c, (-1, 1)), np.broadcast_to(c, len(q))), n, t[np.arange(len(t)), W_.argmax(1)]
# ---- uv ----
K = 1000.; Wpx, Hpx = 2048, 1024; off = {0: (0.03, 0), 1: (0.612, 0), 2: (0.936, 0), 3: (1.436, -0.14), 4: (1.840, -0.14)}; TOPV = 1.015
uv_flat = lambda p, k: (p + np.array([off[int(i)] for i in np.atleast_1d(k)]) + [0, TOPV]) * K; uv = uv_flat(flat, panel); print('uv', uv.min(0), uv.max(0)); parts = []
PATCH = dict(lapel=(8, 8, 420, 130), collar=(440, 8, 620, 110), flap=(1070, 8, 160, 70), welt=(1240, 8, 110, 34), button=(1360, 8, 48, 48), plain=(1420, 8, 80, 40), shirt=(1510, 8, 60, 40))
def patch(n, u, v): a = PATCH[n]; return np.stack([a[0] + 3 + np.asarray(u) * (a[2] - 6), a[1] + 3 + np.asarray(v) * (a[3] - 6)], -1).reshape(-1, 2)
def part(xp, t, uvp, src, slot=3, fab=0, vc=1.0, role=0): parts.append(dict(x=xp, tri=t, uvp=uvp, sj=sj[src], sw=sw[src], slot=slot, fab=fab, piece=0, role=role, hung=2, vc=np.broadcast_to(vc, len(xp)).astype(float)))
def grid(ns, nr): return np.array([t for i in range(ns - 1) for r in range(nr - 1) for t in ((i * nr + r, (i + 1) * nr + r, i * nr + r + 1), ((i + 1) * nr + r, (i + 1) * nr + r + 1, i * nr + r + 1))])
def facing(P, G, n): return G if (vnormals(P, G) * n).sum() > 0 else G[:, ::-1]
kidle = skin(idle, o.kpos, o.ksj, o.ksw); ao = shade(x, nrm, tri, [(body, o.tri)]); ao = smooth(together(ao[:, None], ids), tri, ids, 3)[:, 0]; print('open', np.percentile(ao, [5, 50, 95]).round(2)); part(L['x'], L['tri'], uv[used], used, vc=ao[used])
# ---- edges turned in: hem, fronts, cuffs ----
def turned_in(vs, back, depth):
    e = [v for v in vs if re[v] >= 0]; p = x[e]; n = nrm[e]; q = p + unit(back(p)) * depth; r = np.stack([p, p - n * 0.003, under(q, 0.0045)], 1).reshape(-1, 3); G = grid(len(e), 3); part(r, G, patch('plain', np.repeat(np.linspace(0, 1, len(e)), 3), np.tile([0, 0.2, 1], len(e))), np.repeat(e, 3), vc=np.tile([0.7, 0.55, 0.35], len(e)))
jp = lambda n: (idle[o.ji[n]] @ np.r_[o.J[o.ji[n]], 1])[:3]
for k, s in ((3, 'l'), (4, 'r')): turned_in(E[f'e{k}_cuff'], lambda p: jp(f'lowerarm_{s}') - p.mean(0) + 0 * p, 0.03)
turned_in(E['e2_hem'], lambda p: np.array([0, 1., 0]) + 0 * p, 0.03)
for k, s in ((0, 1), (1, -1)): turned_in(E[f'e{k}_hem'], lambda p: np.array([0, 1., 0]) + 0 * p, 0.03); turned_in(E[f'e{k}_edge'], lambda p: np.array([s, 0.2, 0]) + 0 * p, 0.03)
# ---- lapels: the facing folded back over the chest along the roll line ----
LP = np.array([0.158, -0.098]); roll = z['roll'][::-1]; outer = bez(LP, (0.150, -0.20), (0.075, BP[1] + 0.09), BP); NT = 22; us = np.array([0, 0.05, 0.3, 0.6, 0.85, 1.0, 0.9]); hs = np.array([0.0005, 0.0065, 0.0062, 0.0056, 0.0048, 0.0042, 0.0016])
Rr, Oo = resample(roll, NT - 1), resample(outer, NT - 1)
for k, s in ((0, 1), (1, -1)):
    q = (Rr[:, None] * (1 - us[None, :, None]) + Oo[:, None] * us[None, :, None]); q = q * [s, 1]; tt = np.repeat(np.linspace(0, 1, NT), len(us)); hh = np.tile(hs, NT) * np.clip((1 - tt) * 8, 0.35, 1); P, n, src = surf(k, q.reshape(-1, 2), hh); G = facing(P, grid(NT, len(us)), n); part(P, G, patch('lapel', tt, np.tile([0, 0.05, 0.3, 0.6, 0.85, 0.98, 1], NT)), src, role=0, vc=np.tile([0.7, 1, 1, 1, 1, 0.95, 0.4], NT))
    e = Rr[[0]] * [s, 1]
# ---- collar ----
loop = np.concatenate([E['e0_neck'], E['e2_neck'][::-1][1:], E['e2_neck2'][::-1][1:], E['e1_neck'][::-1][1:] if np.linalg.norm(x[E['e1_neck'][0]] - x[E['e2_neck2'][0]]) > 0.03 else E['e1_neck'][1:]]); ls = np.r_[0, np.cumsum(np.linalg.norm(np.diff(x[loop], axis=0), axis=1))]; print('neckline', round(ls[-1], 3), 'largest step', round(np.diff(ls).max(), 4))
NS = 29; s = np.linspace(0, ls[-1], NS); at = lambda a: np.stack([np.interp(s, ls, a[loop][:, k]) for k in range(3)], 1); N0, Nn = at(x), unit(at(nrm)); half = ls[-1] / 2; lf = np.linalg.norm(np.diff(x[E['e0_neck']], axis=0), axis=1).sum(); m = np.minimum(s, ls[-1] - s); sd = np.where(s <= half, 1, -1); C0 = np.array([0.126, -0.050]); C1 = np.array([nx + 0.040, -0.014]); C2 = np.array([0, -0.018 - 0.034]); O = np.zeros((NS, 3))
for i in range(NS):
    if m[i] < lf: a = m[i] / lf; q = C0 * (1 - a) + C1 * a; k = 0 if sd[i] > 0 else 1
    else: a = (m[i] - lf) / (half - lf); q = np.array([C1[0] * np.cos(a * np.pi / 2), C1[1] + (C2[1] - C1[1]) * np.sin(a * np.pi / 2)]); k = 2
    O[i] = surf(k, [q * [sd[i], 1]], 0.0055)[0][0]
O[1:-1] = (O[:-2] + 2 * O[1:-1] + O[2:]) / 4; O = above(O, 0.0048); stand = 0.002 + 0.027 * sm(m / (lf * 1.25)); up = np.array([0, 1., 0]); Tp = N0 + up * stand[:, None]; mm_ = m > lf * 0.6; Tp[mm_] = offskin(Tp, 0.014, 0.019)[mm_]; Tp[1:-1] = (Tp[:-2] + 2 * Tp[1:-1] + Tp[2:]) / 4; outw = unit((O - Tp) * [1, 0, 1]); F0 = Tp + up * 0.003 + outw * 0.004
rows = [N0 - Nn * 0.001, Tp, F0] + [above(F0 * (1 - t) + O * t + outw * 0.004 * np.sin(np.pi * t), 0.0052) for t in (0.25, 0.55, 0.8)] + [O, under(O - unit(O - F0) * 0.01, -0.0012)]; R = len(rows); P = np.stack(rows, 1).reshape(-1, 3); G = facing(P.reshape(NS, R, 3)[:, :].reshape(-1, 3), grid(NS, R), np.where(np.arange(NS * R)[:, None] % R == 4, Ns[kd.query(P)[1]], 0)); li = loop[np.clip(np.searchsorted(ls, s), 0, len(loop) - 1)]
part(P, G, patch('collar', np.repeat(s / s[-1], R), np.tile([0, 0.33, 0.38, 0.5, 0.68, 0.85, 0.98, 1], NS)), np.repeat(li, R), vc=np.tile([0.4, 0.65, 1, 1, 1, 1, 0.95, 0.4], NS))
# ---- pockets ----
def slab(k, corner, name, nu, vs, h_): # corner: four flat corners (top-in, top-out, bottom-in, bottom-out)
    a, b, c, e = map(np.array, corner); u = np.linspace(0, 1, nu); q = np.array([[(a * (1 - i) + b * i) * (1 - v) + (c * (1 - i) + e * i) * v for v in vs] for i in u]); P, n, src = surf(k, q.reshape(-1, 2), np.tile(h_, nu)); part(P, facing(P, grid(nu, len(vs)), n), patch(name, np.repeat(u, len(vs)), 1 - np.tile(vs, nu)), src, vc=np.tile(np.where(np.array(h_) < 0.002, 0.5, 1), nu))
y0 = wl - 0.075
for k, s_ in ((0, 1), (1, -1)): slab(k, [(s_ * 0.082, y0), (s_ * 0.218, y0 + 0.010), (s_ * 0.080, y0 - 0.052), (s_ * 0.220, y0 - 0.042)], 'flap', 7, [0, 0.12, 0.55, 1, 1.0], [0.0012, 0.0045, 0.005, 0.0046, 0.0008])
slab(0, [(0.112, -0.222), (0.200, -0.208), (0.112, -0.244), (0.200, -0.230)], 'welt', 5, [0, 0.15, 0.85, 1], [0.0008, 0.004, 0.004, 0.0008])
# ---- buttons ----
def disc(c, n, r, h, k=12): t = unit(np.cross(n, [0, 1., 0.1])); b = np.cross(n, t); a = np.arange(k) / k * 2 * np.pi; ring = np.cos(a)[:, None] * t + np.sin(a)[:, None] * b; P = np.concatenate([c + ring * r, c + ring * r * 0.9 + n * h, [c + n * h * 0.6]]); G = [q for i in range(k) for q in ((i, (i + 1) % k, k + i), ((i + 1) % k, k + (i + 1) % k, k + i), (k + i, k + (i + 1) % k, 2 * k))]; u = np.concatenate([np.c_[np.cos(a), np.sin(a)] * 0.48, np.c_[np.cos(a), np.sin(a)] * 0.42, [[0, 0]]]) + 0.5; return P, np.array(G), u
cwid = abs(flat[E['e3_cuff']][:, 0]).max(); spots = [(0, q, 0.0105, 0.0035) for q in z['buttons']] + [(k, (-(cwid - 0.016) , cuff + 0.028 + 0.017 * i), 0.0072, 0.0028) for k in (3, 4) for i in range(3)]
for k, q, r, hh in spots: P0, n0, src = surf(k, [q], 0.001); P, G, u = disc(P0[0], n0[0], r, hh, 12 if r > 0.01 else 8); G = facing(P, G, n0[0]); part(P, G, patch('button', u[:, 0], u[:, 1]), np.full(len(P), src[0]), slot=4, fab=5)
# ---- the maps ----
uvl = uv[used]; ti, bc = raster(uv, tri, Wpx, Hpx); N = lerp(nrm, tri, ti, bc); mm = ti >= 0; N = fill(N, mm); A = fill(lerp(ao[:, None], tri, ti, bc)[..., 0], mm); Tn, Bn = tangents(L['x'], uvl, L['tri'], L['n']); t2, b2 = raster(uvl, L['tri'], Wpx, Hpx); m2 = t2 >= 0
n_, t_, b_ = (lerp(a, L['tri'], t2, b2) for a in (L['n'], Tn, Bn)); n_, t_, b_ = (a / (np.linalg.norm(a, axis=2, keepdims=True) + 1e-12) for a in (n_, t_, b_)); N /= np.linalg.norm(N, axis=2, keepdims=True) + 1e-12
nm = np.stack([(N * t_).sum(2), (N * b_).sum(2), (N * n_).sum(2)], 2); nm[~m2] = [0, 0, 1]; nm[..., 2] = np.maximum(nm[..., 2], 0.2); nm /= np.linalg.norm(nm, axis=2, keepdims=True)
yy, xx = np.mgrid[0:Hpx, 0:Wpx]; pan = np.full((Hpx, Wpx), -1); pan[mm] = panel[tri[ti[mm]][:, 0]]; hgt = np.zeros((Hpx, Wpx)); dark = np.ones((Hpx, Wpx)); step = lambda dd, a, hh: hh * sm((a - dd) / 0.002 + 0.5)
groove = lambda dd, a=0.0006, wd=0.0018: -a * np.exp(-(dd / wd) ** 2)
for k in range(5):
    mk = pan == k; q = np.stack([(xx[mk] + 0.5) / K, (yy[mk] + 0.5) / K - TOPV], 1) - off[k]; hh = np.zeros(len(q)); dk = np.ones(len(q)); C = lambda n: cKDTree(np.concatenate([np.linspace(a, b, 8, endpoint=False) for a, b in zip(flat[E[f'e{k}_{n}']][:-1], flat[E[f'e{k}_{n}']][1:])])).query(q)[0]
    for n in ((['sh', 'side', 'armf'] if k < 2 else ['sh', 'sh2', 'side', 'side2', 'armb', 'armb2']) if k < 3 else ['armf', 'armb', 'ub', 'uf']): dd = C(n); hh += groove(dd); dk *= 1 - 0.3 * np.exp(-(dd / 0.002) ** 2)
    if k > 2: dd = np.minimum(C('armf'), C('armb')); hh += 0.0022 * np.exp(-((dd - 0.008) / 0.006) ** 2) * (q[:, 1] > 0.03) # (the roped sleeve head)
    if k == 2: dd = abs(q[:, 0]); hh += groove(dd); vent = q[:, 1] < hem + 0.2; hh += np.where(vent, step(q[:, 0], 0.0, 0.0012), 0); dk *= np.where(vent, 1 - 0.45 * np.exp(-((q[:, 0] - 0.001) / 0.002) ** 2), 1 - 0.25 * np.exp(-(dd / 0.002) ** 2)) # (centre seam, the vent below it)
    if k < 2: dx = abs(abs(q[:, 0]) - 0.125 - 0.02 * (q[:, 1] - wl)); hh += groove(dx, 0.0004) * (q[:, 1] < -0.26) * (q[:, 1] > y0) # (the front dart)
    hgt[mk] = hh; dark[mk] = dk
def rect(n): a = PATCH[n]; return slice(a[1] - 3, a[1] + a[3] + 3), slice(a[0] - 3, a[0] + a[2] + 3)
def uvof(n): ry, rx = rect(n); a = PATCH[n]; return ry, rx, (xx[ry, rx] - a[0] - 3) / (a[2] - 6), (yy[ry, rx] - a[1] - 3) / (a[3] - 6)
ry, rx, u, v = uvof('lapel'); hgt[ry, rx] = groove(abs(0.98 - v) * 0.1 - 0.006, 0.0003, 0.001) + groove(u * 0.36 - 0.002, 0.0008); 
yb = 0.75; hgt[ry, rx] += groove(np.hypot((u - 0.09) * 0.36, np.maximum(abs(v - yb) * 0.1 - 0.009, 0)), 0.0006, 0.0012) * 1. # (the buttonhole)
ry, rx, u, v = uvof('collar'); hgt[ry, rx] = groove(abs(0.98 - v) * 0.08 - 0.006, 0.0003, 0.001)
ry, rx, u, v = uvof('flap'); hgt[ry, rx] = groove(np.minimum(np.minimum(u, 1 - u) * 0.138, v * 0.052) - 0.005, 0.0003, 0.001)
ry, rx, u, v = uvof('button'); r_ = np.hypot(u - 0.5, v - 0.5) * 0.021; hgt[ry, rx] = -0.0006 * sm((0.0075 - r_) / 0.0015) - 0.0009 * sum(np.exp(-(np.hypot(u - 0.5 - a, v - 0.5 - b) * 0.021 / 0.0011) ** 2) for a in (-0.1, 0.1) for b in (-0.1, 0.1))
nm = with_height(nm, hgt, K); hexc = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255; base = '#1e2638'; col = np.zeros((Hpx, Wpx, 3)) + hexc(base); A = np.where(A > 0, A, 1); col *= (np.clip(0.55 + 0.5 * A, 0, 1.05) * dark)[..., None]; rough = np.full((Hpx, Wpx), 0.8)
for n, c, r in (('lapel', base, 0.8), ('collar', base, 0.8), ('flap', base, 0.8), ('welt', base, 0.8), ('plain', base, 0.8), ('button', '#1a1512', 0.35), ('shirt', '#e8e0cc', 0.85)): ry, rx = rect(n); col[ry, rx] = hexc(c); rough[ry, rx] = r
old = lambda s: np.asarray(Image.open(f"{ROOT}/public/characters/rbg/{o.meta['gmeta']['id']}_{s}.webp").convert('RGB').resize((2048, 1024), Image.LANCZOS))[::-1] / 255.
oc, on, orr = old('c'), old('n') * 2 - 1, old('r'); tie = (slice(int(0.72 * 1024), 1024), slice(int(0.83 * 2048), int(0.95 * 2048))); on[tie] = on[tie] * [0.25, 0.25, 1]; orr[tie] = 0.75; on /= np.linalg.norm(on, axis=2, keepdims=True) + 1e-9; save_maps(KIT, np.concatenate([oc, col]), np.concatenate([on, nm]), np.concatenate([orr[..., 1], rough]))
# ---- the shirt, tie and trousers under it ----
from mathutils.bvhtree import BVHTree
allx = np.concatenate([p['x'] for p in parts]); allt = np.concatenate([p['tri'] + b for p, b in zip(parts, np.cumsum([0] + [len(p['x']) for p in parts[:-1]]))]); ltor = L['tri'][Lp_ < 3]; bv = BVHTree.FromPolygons(L['x'].tolist(), ltor.tolist()); # (the body of the coat: a sleeve hanging beside the hip is no cover)
hemv = np.concatenate([E[f'e{k}_hem'] for k in (0, 1, 2)]); dh = cKDTree(x[hemv])
def coat_at(h): t_ = ltor[h[2]]; a_, b_, c_ = L['x'][t_]; M_ = np.linalg.lstsq(np.stack([b_ - a_, c_ - a_], 1), np.array(h[0]) - a_, rcond=None)[0]; m_ = np.clip([1 - M_.sum(), *M_], 0, 1); m_ /= m_.sum(); v_ = used[t_]; return (full(sj[v_], sw[v_] / 255.) * m_[:, None]).sum(0)
opens = np.concatenate([loop] + [E[f'e{k}_{n}'] for k in (0, 1) for n in ('roll', 'edge', 'hem')] + [E['e2_hem'], E['e3_cuff'], E['e4_cuff']]); do = cKDTree(x[opens])
arms_ = [o.ji[n] for n in o.ji if any(s in n for s in ('arm', 'hand', 'thumb', 'index', 'middle', 'ring', 'pinky'))]; kaw = full(o.ksj, o.ksw)[:, arms_].sum(1)
kt = o.ktri[(o.kslot[o.ktri[:, 0]] != 3) & ~((o.kslot[o.ktri[:, 0]] == 1) & (kaw[o.ktri].max(1) > 0.3))]; kv = np.unique(kt); kn = vnormals(kidle, kt); cov = np.zeros(len(kidle)); kj = o.ksj.copy(); kw = o.ksw.copy(); W2 = full(kj, kw); hits = {}
for v in kv:
    h = bv.ray_cast((kidle[v] - kn[v] * 0.02).tolist(), kn[v].tolist(), 0.09)
    if h[0] is None and o.kslot[v] == 2: # (just below the hem: the thigh lifts it there when he sits)
        dd, i = dh.query(kidle[v]); a = float(sm(1 - dd / 0.05)); W2[v] = W2[v] * (1 - a) + full(sj[[hemv[i]]], sw[[hemv[i]]] / 255.)[0] * a
    if h[0] is None or o.kslot[v] == 5 or (o.kslot[v] == 1 and (kidle[v][1] > hps - 0.06 or abs(kidle[v][0]) < 0.055 and kidle[v][2] > 0.05)): continue
    dd = do.query(np.array(h[0]))[0]; cov[v] = dd; a = sm(dd / FD + ADD); W2[v] = W2[v] * (1 - a) + coat_at(h) * a
W2 /= W2.sum(1, keepdims=True); kt = kt[~(cov[kt] > np.where(o.kslot[kt[:, 0]] == 2, 0.13, 0.06)[:, None]).all(1)]; kv = np.unique(kt); kr = np.full(len(kidle), -1); kr[kv] = np.arange(len(kv)); kj, kw = top4(W2[kv]); kx = kidle[kv].copy()
inside_ = cov[kv] > 0.004 # (a covered point sits at least 4 mm under the coat)
Pt_ = np.concatenate([side_[k][0] for k in range(3)]); Nt_ = np.concatenate([side_[k][1] for k in range(3)]); i = cKDTree(Pt_).query(kx)[1]; dd = ((kx - Pt_[i]) * Nt_[i]).sum(1); gap = np.where(o.kslot[kv] == 2, GAP, 0.004) * sm((cov[kv] + 0.005) / 0.02); mv = inside_ & (dd > -gap) & (dd < 0.03); kx[mv] -= ((dd + gap)[:, None] * Nt_[i])[mv]; print('pulled in', mv.sum())
kuv = np.fromfile(f'{d}/kit_uv.u16', 'u2').reshape(-1, 2) / 65535.; kfab = np.fromfile(f'{d}/kit_fab.u8', 'u1'); kvc = np.fromfile(f'{d}/kit_vcol.u8', 'u1').reshape(-1, 3)
# the shirt's cuffs, a finger's breadth out of the sleeves
for k, s in ((3, 'l'), (4, 'r')):
    e = E[f'e{k}_cuff'][:-1][::3]; p = x[e]; c_ = p.mean(0); ax = unit(jp(f'hand_{s}') - jp(f'lowerarm_{s}')); r_ = p - c_; r_ -= (r_ @ ax)[:, None] * ax; p0 = c_ + r_ * 0.86; al = ((p - c_) @ ax)[:, None] * ax
    rr = [offskin(p0 + al + ax * a, 0.0045 + b, 0.03) for a, b in ((-0.035, 0.001), (0.004, 0.001), (0.0135, 0.001), (0.0145, 0), (0.0145, -0.0015), (-0.005, -0.002))]; ne = len(e); P = np.stack([np.concatenate([q_, q_[:1]]) for q_ in rr], 1).reshape(-1, 3); G = facing(P, grid(ne + 1, len(rr)), np.repeat(np.concatenate([r_, r_[:1]]), len(rr), 0) * np.where(np.arange(len(P)) % len(rr) < 3, 1, 0)[:, None]); src = np.repeat(np.r_[e, e[:1]], len(rr))
    part(P, G, patch('shirt', np.repeat(np.linspace(0, 1, ne + 1), len(rr)), np.tile(np.linspace(0, 1, len(rr)), ne + 1)), src, slot=1, fab=3, vc=np.tile([0.5, 0.9, 1, 1, 0.8, 0.4], ne + 1))
# the shirt's own front beside the old bib (its edge showed skin beside the lapels)
bn = vnormals(body, o.tri); q = body[o.tri]; mk = (abs(q[:, :, 0]) < 0.115).all(1) & (q[:, :, 1] > hps + BP[1] - 0.05).all(1) & (q[:, :, 1] < jp('neck_01')[1] - 0.012).all(1) & (bn[o.tri][:, :, 2] > 0.1).all(1); ft = o.tri[mk]; fv = np.unique(ft); fr = np.full(len(body), -1); fr[fv] = np.arange(len(fv)); fx = body[fv] + bn[fv] * 0.0045
bib = np.unique(kt[o.kslot[kt[:, 0]] == 1]); kb2 = cKDTree(kidle[bib]); dd, i = kb2.query(fx); nn = kn[bib[i]]; e_ = ((fx - kidle[bib[i]]) * nn).sum(1); mv = (dd < 0.02) & (e_ > -0.003); fx[mv] -= ((e_ + 0.003)[:, None] * nn)[mv]; i = kd.query(fx)[1]; e_ = ((fx - Ps[i]) * Ns[i]).sum(1); mv = (e_ > -0.004) & (np.linalg.norm(fx - Ps[i], axis=1) < 0.012); fx[mv] -= ((e_ + 0.004)[:, None] * Ns[i])[mv]
part(fx, fr[ft], patch('shirt', (fx[:, 0] + 0.16) / 0.32, (fx[:, 1] - hps - BP[1] + 0.06) / (0.5)), np.zeros(len(fv), int), slot=1, fab=3); fw = full(o.sj[fv], o.sw[fv])
for j, v in enumerate(fv):
    h = bv.ray_cast((fx[j] - bn[v] * 0.02).tolist(), bn[v].tolist(), 0.09)
    if h[0] is not None: a = sm(do.query(np.array(h[0]))[0] / 0.05); fw[j] = fw[j] * (1 - a) + coat_at(h) * a
parts[-1]['sj'], parts[-1]['sw'] = top4(fw)
lum = lambda c: c @ np.array([0.2126, 0.7152, 0.0722]); med = np.median(ao[used]); g = o.meta['gmeta']; slum = list(g['slotLum']); bl = 0.5; slum[3] = bl
for p in parts: p['rest'] = unskin(idle, p['x'], p['sj'], p['sw'] / 255.); v = np.clip(0.78 + 0.22 * p['vc'] / (med if p is parts[0] else 1), 0.6, 1.1); p['vcol'] = np.repeat(np.clip((bl if p['slot'] != 1 else slum[1]) * v * 255, 0, 255)[:, None], 3, 1).round()
UV = np.concatenate([np.concatenate([p['uvp'] for p in parts]) / [2048, 2048] + [0, 0.5], kuv[kv] * [1, 0.5]])
parts.append(dict(rest=unskin(idle, kx, kj, kw / 255.), tri=kr[kt], sj=kj, sw=kw, slot=o.kslot[kv], fab=kfab[kv], piece=1, role=np.where(o.krole[kv] == 1, 0, o.krole[kv]), hung=1, vcol=kvc[kv]))
meta = dict(id=KIT, kind='mh', source='own cut and drape (tools/characters/drape), shirt, tie and trousers toigo_male_suit_3', licence=g['licence'], tex=2048, maps=['c', 'n', 'r'], joints={}, slotLum=slum, pairs=[p[:2] for p in (g['scales'][0] if np.ndim(g['scales'][0][0]) else g['scales'])])
openv = np.concatenate([loop, E['e0_roll'], E['e1_roll'], E['e3_cuff'], E['e4_cuff']]); u = o.used; dc, ic = cKDTree(sewn).query(bodyS[u]); inn = (dc < 0.06) & (cKDTree(sewn[openv]).query(sewn)[0][ic] > 0.03); oh = np.fromfile(f'{d}/kit_hide.u16', 'u2'); out_ = np.unique(o.tri[~mk]); chest_ = np.setdiff1d(fv, out_); hid = np.concatenate([u[inn], oh, chest_]); 
write_kit(tmp, o, meta, parts, UV, hid); print('coat', len(parts[0]['tri']), 'extras', sum(len(p['tri']) for p in parts[1:-1]), 'under', len(kt)); np.savez(f'{tmp}/look.npz', x=np.concatenate([p['x'] for p in parts[:-2]]), tri=allt, top=float(z['top']))
