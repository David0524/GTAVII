"""Teddy's hung shirt (shirt.py) as a kit: collar, placket, pocket, buttons, belt, reduced mesh, folds in the normal map, the kit's own
trousers with it.  python shirt_kit.py <export dir> <drape.npz> <kit id> [shirt triangles]"""
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0]); from finish import *
d, f, KIT = os.path.abspath(sys.argv[1]), sys.argv[2], sys.argv[3]; target = int(sys.argv[4]) if len(sys.argv) > 4 else 3300; TR = os.environ.get('TROUSERS'); o = Lead(d); z = np.load(f); tmp = f'{d}/kit'; os.makedirs(tmp, exist_ok=True); idle = o.M['idle']; top = float(z['top']); E = {k: z[k] for k in z.files if k[0] == 'e'}
flat, tri, panel = z['flat'], z['tri'], z['panel']; ids = sew_ids(len(flat), z['seams']); x = together(z['x'], ids); sewn = together(z['sewn'], ids)
body = skin(idle, o.pos, o.sj, o.sw); bodyS = skin(z['start'], o.pos, o.sj, o.sw)
unit = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12); sm = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1))
# ---- skin weights: from the skin it lay on while the arms were up, spread over the cloth ----
T, W, _ = closest(bodyS, o.tri, sewn); w = weights_at(o, T, W); far = [o.ji[n] for n in o.ji if any(s in n for s in ('lowerarm', 'hand', 'thumb', 'index', 'middle', 'ring', 'pinky', 'Head', 'jaw', 'eye'))]; tor = panel < 3
w[np.ix_(tor, far)] = 0; w /= w.sum(1, keepdims=True) + 1e-9; w = smooth(w, tri, ids, 40)
if TR: # the hung trousers (trousers_kit.py), in place of the old kit's
    tz = np.load(TR); tp = {k: tz[k] for k in tz.files}; o.kpos = tp['rest']; o.ksj = tp['sj']; o.ksw = tp['sw'] / 255.; o.ktri = tp['tri']; o.kpiece = np.ones(len(o.kpos), int); o.kslot = np.full(len(o.kpos), 2)
kt = o.ktri[(o.kpiece[o.ktri[:, 0]] == 1)]; kidle = skin(idle, o.kpos, o.ksj, o.ksw); kt = kt[abs(o.kpos[kt[:, 0], 0]) < 0.4]; kw_ = sum(np.eye(len(o.J))[o.ksj[:, c]] * o.ksw[:, c][:, None] for c in range(4))
t_, b_, _ = closest(kidle, kt, x); a_ = 1 - sm((x[:, 1] - top) / 0.03)[:, None]; w = w * (1 - a_) + a_ * (kw_[kt[t_]] * b_[:, :, None]).sum(1) # (the tucked tails go with the trousers)
sj, sw = top4(w)
# ---- under the waistband the tails lie flat behind the trousers ----
Pw, Nw = samples(kidle, kt, vnormals(kidle, kt), 0.006); iw = cKDTree(Pw).query(x)[1]; out_w = ((x - Pw[iw]) * Nw[iw]).sum(1) + 0.004; fw_ = 1 - sm((x[:, 1] - top + 0.004) / 0.012); x = x - (np.clip(out_w, 0, 0.05) * fw_)[:, None] * Nw[iw]
# ---- what shows: the tails end a hand below the waistband ----
tri = tri[x[tri][:, :, 1].max(1) > top - 0.03]; nrm = seam_normals(x, tri, ids); nrm = unit(smooth(nrm, tri, ids, 2))
lowT = reduce(tmp, x, nrm, tri, target); used = np.unique(lowT); re = np.full(len(x), -1); re[used] = np.arange(len(used)); L = dict(x=x[used], tri=re[lowT], src=used); L['ids'] = np.unique(ids[used], return_inverse=True)[1]; L['n'] = seam_normals(L['x'], L['tri'], L['ids'])
Ps, Ns = samples(L['x'], L['tri'], L['n'], 0.004); kd = cKDTree(Ps); Pb, Nb = samples(body, o.tri, vnormals(body, o.tri), 0.004); kb = cKDTree(Pb)
def above(p, c, only=True):
    """moved out to c over the cloth"""
    i = kd.query(p)[1]; dd = ((p - Ps[i]) * Ns[i]).sum(1); m = np.maximum(c - dd, 0) if only else c - dd; return p + m[:, None] * Ns[i]
def offskin(p, lo, hi): i = kb.query(p)[1]; dd = ((p - Pb[i]) * Nb[i]).sum(1); return p + (np.clip(dd, lo, hi) - dd)[:, None] * Nb[i]
def under(p, c): i = kd.query(p)[1]; return Ps[i] - Ns[i] * c
unit = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12); sm = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1))
# ---- uv: metres on the flat pieces, packed ----
K = 1400.; Wpx, Hpx = 2048, 1024; ymax = 0.012; off = {0: (0.29, 0), 1: (0.262, 0), 2: (0.812, 0), 3: (1.27, -0.10), 4: (1.27, -0.36)}
def uv_flat(p, k): a = np.array([off[int(i)] for i in np.atleast_1d(k)]); return (p + a + [0, 0.715 - 0.0]) * K + [6, 0] # (v up; the shoulder point at 0.715 m)
uv = uv_flat(flat, panel); print('uv', uv[np.unique(tri)].min(0), uv[np.unique(tri)].max(0)); parts = []
PATCH = dict(collar=(8, 8, 700, 130), belt=(720, 8, 700, 50), metal=(1440, 8, 40, 40), button=(1500, 8, 40, 40), plain=(1560, 8, 60, 40)) # x, y, w, h (pixels)
def patch(n, u, v): a = PATCH[n]; return np.stack([a[0] + 3 + np.asarray(u) * (a[2] - 6), a[1] + 3 + np.asarray(v) * (a[3] - 6)], -1).reshape(-1, 2)
def part(xp, t, uvp, src, slot, fab=3, vc=1.0, role=0, hung=2):
    """src: the cloth vertex each point goes with"""
    parts.append(dict(x=xp, tri=t, uvp=uvp, sj=sj[src], sw=sw[src], slot=slot, fab=fab, piece=0, role=role, hung=hung, vc=np.broadcast_to(vc, len(xp)).astype(float)))
def grid(ns, nr, loop=False): return np.array([t for i in range(ns - (0 if loop else 1)) for r in range(nr - 1) for t in ((i * nr + r, ((i + 1) % ns) * nr + r, i * nr + r + 1), (((i + 1) % ns) * nr + r, ((i + 1) % ns) * nr + r + 1, i * nr + r + 1))])
near = lambda p: used[cKDTree(L['x']).query(p)[1]]
ao = shade(x, nrm, tri, [(body, o.tri), (kidle, kt)]); ao[np.setdiff1d(np.arange(len(x)), np.unique(tri))] = 1; ao = smooth(together(ao[:, None], ids), tri, ids, 3)[:, 0]; print('open', np.percentile(ao[np.unique(tri)], [5, 50, 95]).round(2))
part(L['x'], L['tri'], uv[used], used, 1, vc=ao[used])
# ---- the sleeves' hems, turned in ----
for k in (3, 4):
    e = [v for v in E[f'e{k}_cuff'] if re[v] >= 0]; p = x[e]; n = L['n'][re[e]]; ax = unit((skin(idle, o.J, np.arange(len(o.J))[:, None].repeat(4, 1), np.eye(4)[np.zeros(len(o.J), int)])[[o.ji['upperarm_l' if k == 3 else 'upperarm_r']]]) - p.mean(0)); r = np.stack([p, p - n * 0.0028, under(p + ax * 0.02, 0.0045)], 1).reshape(-1, 3); g = grid(len(e), 3); 
    part(r, g, patch('plain', np.repeat(np.linspace(0, 1, len(e)), 3), np.tile([0, 0.2, 1], len(e))), np.repeat(e, 3), 1, vc=np.tile([0.75, 0.6, 0.4], len(e)))
# ---- the collar ----
loop = np.concatenate([E['e0_neck'], E['e2_neck'][::-1][1:], E['e2_neck2'][::-1][1:], E['e1_neck'][1:]]); ls = np.r_[0, np.cumsum(np.linalg.norm(np.diff(x[loop], axis=0), axis=1))]; NS = 33; s = np.linspace(0, ls[-1], NS); at = lambda a: np.stack([np.interp(s, ls, a[loop][:, k]) for k in range(3)], 1)
N0 = at(x); Nn = unit(at(nrm)); c0 = N0.mean(0); tg = unit(np.gradient(N0, axis=0)); D = unit(np.cross(tg, Nn)); D *= np.sign((D * (N0 - c0)).sum(1))[:, None]; q = np.minimum(s, ls[-1] - s) / (ls[-1] / 2); away = tg * np.where(s < ls[-1] / 2, 1, -1)[:, None]
stand = 0.014 + 0.019 * sm(q / 0.55); up = unit(np.array([0, 1., 0]) - D * [1, 0, 1] * 0.1); Tp = N0 + up * stand[:, None]; Tp = offskin(Tp, 0.006, 0.013); Tp[1:-1] = (Tp[:-2] + 2 * Tp[1:-1] + Tp[2:]) / 4
fall = 0.013 + 0.09 * (1 - sm(q / 0.62)); sp = 0.8 * np.clip(1 - q / 0.4, 0, 1); O = N0 + unit(D + away * sp[:, None]) * fall[:, None]
for _ in range(3): O = above(O, 0.0045, False); O[1:-1] = (O[:-2] + 2 * O[1:-1] + O[2:]) / 4
O = above(O, 0.004); outw = unit((O - Tp) * [1, 0, 1]); F0 = Tp + up * 0.003 + outw * 0.004
rows = [N0 - Nn * 0.001, Tp, F0] + [above(F0 * (1 - t) + O * t + outw * 0.004 * np.sin(np.pi * t), 0.0042) for t in (0.22, 0.5, 0.78)] + [O, O - unit(O - F0) * 0.012 - Ns[kd.query(O)[1]] * 0.0015]; R = len(rows); P = np.stack(rows, 1).reshape(-1, 3); G = grid(NS, R)
Vn = vnormals(P, G).reshape(NS, R, 3); G = G if (Vn[:, 4] * Ns[kd.query(P.reshape(NS, R, 3)[:, 4])[1]]).sum() > 0 else G[:, ::-1]
li = loop[np.clip(np.searchsorted(ls, s), 0, len(loop) - 1)]; vcC = np.tile([0.45, 0.7, 1, 1, 1, 1, 0.95, 0.4], NS)
part(P, G, patch('collar', np.repeat(s / s[-1], R), np.tile([0, 0.33, 0.38, 0.5, 0.68, 0.85, 0.98, 1], NS)), np.repeat(li, R), 1, vc=vcC)
# ---- buttons ----
def disc(c, n, r, h, k=9): t = unit(np.cross(n, [0, 1., 0.1])); b = np.cross(n, t); a = np.arange(k) / k * 2 * np.pi; ring = np.cos(a)[:, None] * t + np.sin(a)[:, None] * b; P = np.concatenate([c + ring * r, c + ring * r * 0.92 + n * h, [c + n * h * 0.7]]); G = [q for i in range(k) for q in ((i, (i + 1) % k, k + i), ((i + 1) % k, k + (i + 1) % k, k + i), (k + i, k + (i + 1) % k, 2 * k))]; return P, np.array(G)
mid = E['e0_mid']; yb = float(z['nd']) - float(z['opening']) - 0.013
while True:
    v = mid[np.argmin(abs(flat[mid][:, 1] - yb))]
    if x[v][1] < top + 0.035: break
    i = kd.query(x[v])[1]; P, G = disc(Ps[i] + Ns[i] * 0.0008, Ns[i], 0.0056, 0.0022); vn = vnormals(P, G); G = G if vn[-1] @ Ns[i] > 0 else G[:, ::-1]; part(P, G, patch('button', 0.5 + 0.4 * np.cos(np.arange(len(P))), 0.5 + 0.4 * np.sin(np.arange(len(P)))), np.full(len(P), v), 4); yb -= 0.088
# ---- the trousers, cut off level under a belt ----
kv = np.unique(kt); kp = kidle.copy(); hi_ = kp[:, 1] > top - 0.004; nb = {}
for a in kt:
    for i in range(3):
        for j in range(3):
            if i != j: nb.setdefault(a[i], set()).add(a[j])
kt2 = kt[(~hi_[kt]).any(1)]
for v in np.unique(kt2[hi_[kt2]]):
    lo = min((u for u in nb[v] if not hi_[u]), key=lambda u: np.hypot(*(kp[u] - kp[v])[[0, 2]])); t = (top - 0.004 - kidle[lo][1]) / (kidle[v][1] - kidle[lo][1]); kp[v] = kidle[lo] * (1 - t) + kidle[v] * t
kv = np.unique(kt2); kr = np.full(len(kp), -1); kr[kv] = np.arange(len(kv)); kj, kw = top4(sum(np.eye(len(o.J))[o.ksj[kv, c]] * o.ksw[kv, c][:, None] for c in range(4))); kuv = np.fromfile(f'{d}/kit_uv.u16', 'u2').reshape(-1, 2) / 65535.; kfab = np.fromfile(f'{d}/kit_fab.u8', 'u1'); kvc = np.fromfile(f'{d}/kit_vcol.u8', 'u1').reshape(-1, 3)
if TR: kuv = tp['uvp'] / 2048.; kfab = np.full(len(o.kpos), 1); kvc = np.repeat((np.clip(0.80 + 0.2 * tp['vc'], 0.6, 1.1) * 110)[:, None], 3, 1)
Pt, Nt = samples(kp, kt2, vnormals(kp, kt2), 0.006); band = (Pt[:, 1] > top - 0.032) & (abs(Pt[:, 0]) < 0.3); c1 = np.array([Pt[band][:, 0].mean(), Pt[band][:, 2].mean()]); NB = 40; th = np.arange(NB) / NB * 2 * np.pi; ang = np.arctan2(Pt[band][:, 0] - c1[0], Pt[band][:, 2] - c1[1]) % (2 * np.pi); rad = np.hypot(Pt[band][:, 0] - c1[0], Pt[band][:, 2] - c1[1])
rr = np.array([rad[np.minimum(abs(ang - t), 2 * np.pi - abs(ang - t)) < 0.1].mean() for t in th]) + 0.005
for _ in range(2): rr = np.maximum((np.roll(rr, 1) + 2 * rr + np.roll(rr, -1)) / 4, rr - 0.001)
ringp = lambda r, y: np.stack([c1[0] + np.sin(th) * r, np.full(NB, y), c1[1] + np.cos(th) * r], 1); y0, y1 = top - 0.032, top
th = np.linspace(0, 2 * np.pi, NB + 1); rr = np.r_[rr, rr[0]]; NB += 1; P = np.stack([ringp(rr - 0.006, y0), ringp(rr, y0 + 0.001), ringp(rr + 0.0006, (y0 + y1) / 2), ringp(rr, y1 - 0.001), ringp(rr - 0.008, y1)], 1).reshape(-1, 3); G = grid(NB, 5); vn = vnormals(P, G).reshape(NB, 5, 3); G = G if (vn[:, 2] * np.stack([np.sin(th), th * 0, np.cos(th)], 1)).sum() > 0 else G[:, ::-1]
part(P, G, patch('belt', np.repeat(np.arange(NB) / (NB - 1), 5), np.tile([0, 0.08, 0.5, 0.92, 1], NB)), np.zeros(len(P), int), 4, fab=5); bi = kv[cKDTree(kp[kv]).query(P)[1]]; bj, bw = top4(sum(np.eye(len(o.J))[o.ksj[bi, c]] * o.ksw[bi, c][:, None] for c in range(4))); parts[-1]['sj'], parts[-1]['sw'] = bj, bw
zf = c1[1] + rr[0] + 0.001; bx, by, bt = 0.0185, 0.0185, 0.003; ym = (y0 + y1) / 2; fr = []
for a, b in ((bx, by), (bx * 0.72, by * 0.66)): fr.append(np.array([[c1[0] + sx * a, ym + sy * b, 0] for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]))
P = np.concatenate([fr[0] + [0, 0, zf], fr[0] * [1, 1, 1] + [0, 0, zf + bt], fr[1] + [0, 0, zf + bt], fr[1] + [0, 0, zf]]); G = np.array([t for l in range(3) for i in range(4) for t in ((l * 4 + i, l * 4 + (i + 1) % 4, l * 4 + 4 + i), (l * 4 + (i + 1) % 4, l * 4 + 4 + (i + 1) % 4, l * 4 + 4 + i))])
P2 = P[G].reshape(-1, 3); G2 = np.arange(len(P2)).reshape(-1, 3); part(P2, G2, patch('metal', 0.5 + 0.4 * np.cos(np.arange(len(P2)) * 1.7), 0.5 + 0.4 * np.sin(np.arange(len(P2)) * 1.7)), np.zeros(len(P2), int), 4, fab=5); parts[-1]['sj'] = np.repeat(bj[2:3], len(P2), 0); parts[-1]['sw'] = np.repeat(bw[2:3], len(P2), 0)
# ---- the maps: folds of the fine cloth, stitching and edges ----
lo = parts[0]; nm, m = bake(np.asarray(uv), Wpx, Hpx, (x, nrm, tri), (L['x'], L['n'], L['tri'])) if False else (None, None)
uvl = uv[used]; hiT, _b = raster(uv, tri, Wpx, Hpx); 
def bake2():
    ti, bc = raster(uv, tri, Wpx, Hpx); N = lerp(nrm, tri, ti, bc); mm = ti >= 0; N = fill(N, mm); A = lerp(ao[:, None], tri, ti, bc)[..., 0]; A = fill(A, mm); Tn, Bn = tangents(L['x'], uvl, L['tri'], L['n']); t2, b2 = raster(uvl, L['tri'], Wpx, Hpx); m2 = t2 >= 0
    n, t, b = (lerp(a, L['tri'], t2, b2) for a in (L['n'], Tn, Bn)); n, t, b = (a / (np.linalg.norm(a, axis=2, keepdims=True) + 1e-12) for a in (n, t, b)); N /= np.linalg.norm(N, axis=2, keepdims=True) + 1e-12
    r = np.stack([(N * t).sum(2), (N * b).sum(2), (N * n).sum(2)], 2); r[~m2] = [0, 0, 1]; r[..., 2] = np.maximum(r[..., 2], 0.2); return r / np.linalg.norm(r, axis=2, keepdims=True), m2, A, mm
nm, m2, A, mm = bake2(); yy, xx = np.mgrid[0:Hpx, 0:Wpx]; pan = np.full((Hpx, Wpx), -1); ti, _ = raster(uv, tri, Wpx, Hpx); pan[ti >= 0] = panel[tri[ti[ti >= 0]][:, 0]]; hgt = np.zeros((Hpx, Wpx)); dark = np.ones((Hpx, Wpx))
stitch = lambda dd, a, k=1.: -0.00028 * k * np.exp(-((dd - a) / 0.0009) ** 2); step = lambda dd, a, hh: hh * sm((a - dd) / 0.0016 + 0.5)
for k in range(5):
    mk = pan == k; q = np.stack([(xx[mk] + 0.5 - 6) / K, (yy[mk] + 0.5) / K - 0.715], 1) - off[k]; hh = np.zeros(len(q)); dk = np.ones(len(q)); C = lambda n: cKDTree(np.concatenate([np.linspace(a, b, 8, endpoint=False) for a, b in zip(flat[E[f'e{k}_{n}']][:-1], flat[E[f'e{k}_{n}']][1:])])).query(q)[0]
    if k < 3:
        for n in (['armf', 'sh', 'side'] if k < 2 else ['armb', 'armb2', 'sh', 'sh2', 'side', 'side2']): dd = C(n); hh += stitch(dd, 0.0065) + step(dd, 0.008, 0.0005) + (-0.0004 * np.exp(-(dd / 0.0012) ** 2)); dk *= 1 - 0.3 * np.exp(-(dd / 0.0015) ** 2)
    if k < 2: # the placket: the left front over the right, buttons down the middle
        sx = q[:, 0]; ed = 0.0165; hh += step(abs(sx), ed, 0.0011 if k == 0 else 0.0009) + stitch(abs(sx), ed - 0.004); 
        if k == 1: hh += 0.0006 * sm((sx + ed) / 0.0016); dk *= 1 - 0.35 * np.exp(-((sx + ed + 0.0015) / 0.002) ** 2)
    if k == 0: # the breast pocket
        px, py = abs(q[:, 0] - 0.118) - 0.054, abs(q[:, 1] + 0.245) - 0.062; bx_ = np.maximum(px, py + np.maximum(0, px + 0.02) * 0.4 * (q[:, 1] < -0.245)); hh += step(bx_, 0, 0.0009) + stitch(-bx_, 0.0025) + (stitch(abs(q[:, 1] + 0.205), 0) * (bx_ < 0)); dk *= 1 - 0.3 * np.exp(-((bx_ - 0.001) / 0.0018) ** 2)
    if k == 2: hh += stitch(abs(q[:, 1] + 0.105 + 0.0 * q[:, 0]), 0.0035) + step(q[:, 1] * -1, 0.105, 0.0004) # (the yoke)
    if k > 2: dd = C('cuff'); hh += stitch(dd, 0.02) + step(dd, 0.0215, 0.0007); dk *= 1 - 0.2 * np.exp(-((dd - 0.022) / 0.0015) ** 2)
    if k > 2: dd = np.minimum(C('armf'), C('armb')); hh -= 0.0006 * np.exp(-(dd / 0.0016) ** 2)
    hgt[mk] = hh; dark[mk] = dk
def rect(n): a = PATCH[n]; return slice(a[1] - 3, a[1] + a[3] + 3), slice(a[0] - 3, a[0] + a[2] + 3)
ry, rx = rect('collar'); v = (yy[ry, rx] - PATCH['collar'][1] - 3) / (PATCH['collar'][3] - 6); u = (xx[ry, rx] - PATCH['collar'][0] - 3) / (PATCH['collar'][2] - 6); hgt[ry, rx] = stitch(abs(0.98 - v) * 0.09, 0.0055) + stitch(np.minimum(u, 1 - u) * 0.42, 0.0055) * (v > 0.38)
ry, rx = rect('belt'); v = (yy[ry, rx] - PATCH['belt'][1] - 3) / (PATCH['belt'][3] - 6); rng = np.random.default_rng(5); grain = ndimage.gaussian_filter(rng.normal(size=v.shape), 1.1) * 0.00025; hgt[ry, rx] = grain + stitch(abs(v - 0.5) * 0.036, 0.0145)
nm = with_height(nm, hgt, K); hexc = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255; col = np.zeros((Hpx, Wpx, 3)) + hexc('#b0a080'); A = fill(A, mm); A = np.where(A > 0, A, 1); col *= (np.clip(0.62 + 0.45 * A, 0, 1.05) * dark)[..., None]; rough = np.full((Hpx, Wpx), 0.86)
for n, c, r in (('collar', '#b0a080', 0.86), ('plain', '#b0a080', 0.86), ('belt', '#16120f', 0.62), ('metal', '#a98f52', 0.3), ('button', '#d8d0b8', 0.35)): ry, rx = rect(n); col[ry, rx] = hexc(c); rough[ry, rx] = r
old = lambda s, size: np.asarray(Image.open(f"{ROOT}/public/characters/rbg/{o.meta['gmeta']['id']}_{s}.webp").convert('RGB').resize((size, size), Image.LANCZOS))[::-1] / 255. # (v up)
oc, on, orr = old('c', 2048), old('n', 2048), old('r', 2048); lowC, lowN, lowR = (tp['light'][..., None] * hexc('#6e6e6e'), tp['nmap'], tp['rough']) if TR else (oc[:1024], on[:1024] * 2 - 1, orr[:1024, :, 1]); C_ = np.concatenate([lowC, col]); N_ = np.concatenate([lowN, nm]); R_ = np.concatenate([lowR, rough]); save_maps(KIT, C_, N_, R_)
# ---- all of it ----
lum = lambda c: c @ np.array([0.2126, 0.7152, 0.0722]); med = np.median(ao[used])
for p in parts:
    p['rest'] = unskin(idle, p['x'], p['sj'], p['sw'] / 255.); base = lum(hexc('#b0a080')); v = np.clip(0.80 + 0.2 * p['vc'] / med, 0.6, 1.1) if p is parts[0] else np.clip(0.8 + 0.2 * p['vc'], 0.6, 1.1); p['vcol'] = np.repeat(np.clip(base * v * 255, 0, 255)[:, None], 3, 1).round()
UV = np.concatenate([p['uvp'] for p in parts]) / [2048, 2048] + [0, 0.5]
parts.append(dict(rest=unskin(idle, kp[kv], kj, kw / 255.), tri=kr[kt2], sj=kj, sw=kw, slot=np.where(o.kslot[kv] == 3, 2, o.kslot[kv]), fab=kfab[kv], piece=1, role=0, hung=2 if TR else 1, vcol=kvc[kv])); UV = np.concatenate([UV, kuv[kv]])
g = o.meta['gmeta']; slum = list(g['slotLum']); slum[1] = lum(hexc('#b0a080')); slum[2] = 110 / 255. if TR else slum[2]; meta = dict(id=KIT, kind='mh', source='own cut and drape (tools/characters/drape), trousers toigo_male_suit_tie_and_jacket', licence=g['licence'].replace('CC0 (Namuhekam: namuhekam_male_polo_shirt); ', ''), tex=2048, maps=['c', 'n', 'r'], joints={}, slotLum=slum, pairs=[p[:2] for p in g['scales'][0]])
# the skin under it: well inside the cloth's edges
openv = np.concatenate([loop] + [E[k] for k in ('e3_cuff', 'e4_cuff')] + [E['e0_mid'][flat[E['e0_mid']][:, 1] > float(z['nd']) - float(z['opening']) - 0.01]]); u = o.used; de = cKDTree(sewn[openv]).query(bodyS[u])[0]; dc, ic = cKDTree(sewn).query(bodyS[u]); dn = cKDTree(sewn[loop]).query(sewn)[0][ic]; do = cKDTree(sewn[openv[len(loop):]]).query(sewn)[0][ic]; inn = (dc < 0.06) & (do > 0.022) & (dn > 0.018); oh = np.fromfile(f'{d}/kit_hide.u16', 'u2'); oh = oh[o.pos[oh][:, 1] < top - 0.04]
wr = abs(o.pos[oh][:, 0]) < 0.35; write_kit(tmp, o, meta, parts, UV, np.concatenate([u[inn], oh[wr]] + ([tp['hide']] if TR else []))); print('shirt', len(parts[0]['tri']), 'extras', [len(p['tri']) for p in parts[1:]])
np.savez(f'{tmp}/look.npz', x=np.concatenate([p['x'] for p in parts[:-1]]), tri=np.concatenate([p['tri'] + b for p, b in zip(parts[:-1], np.cumsum([0] + [len(p['x']) for p in parts[:-2]]))]), top=top)
