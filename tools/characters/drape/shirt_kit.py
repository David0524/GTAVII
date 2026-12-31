"""Teddy's hung shirt (shirt.py) as a kit: collar, placket, pocket, buttons, belt, reduced mesh, folds in the normal map, the kit's own
trousers with it; the other styles of shirt.py the same way, with a tie, a bow tie, braces.
  python shirt_kit.py <export dir> <drape.npz> <kit id> [shirt triangles] [bow]"""
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0]); from finish import *
d, f, KIT = os.path.abspath(sys.argv[1]), sys.argv[2], sys.argv[3]; target = int(sys.argv[4]) if len(sys.argv) > 4 else 3300; TR = os.environ.get('TROUSERS'); o = Lead(d); z = np.load(f); STY = str(z['style']) if 'style' in z.files else 'khaki'; LONG = STY in ('long', 'longtie'); ROLL = STY == 'rolled'; OUT = STY in ('polo', 'tee', 'out'); CLOSED = STY in ('tie', 'longtie'); BOW = 'bow' in sys.argv; BASEC = '#b0a080' if STY == 'khaki' else '#b2b0ac'; tmp = f'{d}/kit_{KIT}'; os.makedirs(tmp, exist_ok=True); idle = o.M['idle']; top = float(z['top']); E = {k: z[k] for k in z.files if k[0] == 'e'}
flat, tri, panel = z['flat'], z['tri'], z['panel']; ids = sew_ids(len(flat), z['seams']); x = together(z['x'], ids); sewn = together(z['sewn'], ids)
body = skin(idle, o.pos, o.sj, o.sw); bodyS = skin(z['start'], o.pos, o.sj, o.sw)
unit = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12); sm = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1))
# ---- skin weights: from the skin it lay on while the arms were up, spread over the cloth ----
T, W, _ = closest(bodyS, o.tri, sewn); w = weights_at(o, T, W); far = [o.ji[n] for n in o.ji if any(s in n for s in ('lowerarm', 'hand', 'thumb', 'index', 'middle', 'ring', 'pinky', 'Head', 'jaw', 'eye'))]; tor = panel < 3
w[np.ix_(tor, far)] = 0; w /= w.sum(1, keepdims=True) + 1e-9; w = smooth(w, tri, ids, 40)
if TR: # the hung trousers (trousers_kit.py), in place of the old kit's
    tz = np.load(TR); tp = {k: tz[k] for k in tz.files}; o.kpos = tp['rest']; o.ksj = tp['sj']; o.ksw = tp['sw'] / 255.; o.ktri = tp['tri']; o.kpiece = np.ones(len(o.kpos), int); o.kslot = np.full(len(o.kpos), 2)
kt = o.ktri[(o.kpiece[o.ktri[:, 0]] == 1)]; kidle = skin(idle, o.kpos, o.ksj, o.ksw); kt = kt[abs(o.kpos[kt[:, 0], 0]) < 0.4]; kw_ = sum(np.eye(len(o.J))[o.ksj[:, c]] * o.ksw[:, c][:, None] for c in range(4))
t_, b_, _ = closest(kidle, kt, x); a_ = 1 - sm((x[:, 1] - top) / 0.03)[:, None]; a_ = a_ * (panel < 3)[:, None] * (0 if OUT else 1); w = w * (1 - a_) + a_ * (kw_[kt[t_]] * b_[:, :, None]).sum(1) # (the tucked tails go with the trousers)
sj, sw = top4(w)
if not OUT: # under the waistband the tails lie flat behind the trousers
    Pw, Nw = samples(kidle, kt, vnormals(kidle, kt), 0.006); iw = cKDTree(Pw).query(x)[1]; out_w = ((x - Pw[iw]) * Nw[iw]).sum(1) + 0.004; fw_ = (1 - sm((x[:, 1] - top + 0.004) / 0.012)) * (panel < 3); x = x - (np.clip(out_w, 0, 0.05) * fw_)[:, None] * Nw[iw]
# ---- what shows: the tails end a hand below the waistband ----
tri = tri if OUT else tri[(x[tri][:, :, 1].max(1) > top - 0.03) | (panel[tri[:, 0]] > 2)]; x = iron(x, tri, ids); nrm = seam_normals(x, tri, ids); nrm = unit(smooth(nrm, tri, ids, 2))
lock = None
if STY != 'khaki': # (the foot of the neck opening keeps its points: reduced, it gaped into a dark hole)
    lock = np.zeros(len(x)); ye = float(z['nd']) - float(z['opening'])
    if float(z['opening']) > 0: m_ = np.concatenate([E['e0_mid'], E['e1_mid']]); lock[m_[(abs(flat[m_][:, 1] - ye) < 0.0065)]] = 1
lowT = reduce(tmp, x, nrm, tri, target, lock=lock); used = np.unique(lowT); re = np.full(len(x), -1); re[used] = np.arange(len(used)); L = dict(x=x[used], tri=re[lowT], src=used); L['ids'] = np.unique(ids[used], return_inverse=True)[1]; L['n'] = seam_normals(L['x'], L['tri'], L['ids'])
Ps, Ns = samples(L['x'], L['tri'], L['n'], 0.004); kd = cKDTree(Ps); Pb, Nb = samples(body, o.tri, vnormals(body, o.tri), 0.004); kb = cKDTree(Pb)
def above(p, c, only=True):
    """moved out to c over the cloth"""
    i = kd.query(p)[1]; dd = ((p - Ps[i]) * Ns[i]).sum(1); m = np.maximum(c - dd, 0) if only else c - dd; return p + m[:, None] * Ns[i]
def offskin(p, lo, hi): i = kb.query(p)[1]; dd = ((p - Pb[i]) * Nb[i]).sum(1); return p + (np.clip(dd, lo, hi) - dd)[:, None] * Nb[i]
def under(p, c): i = kd.query(p)[1]; return Ps[i] - Ns[i] * c
unit = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12); sm = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1))
# ---- uv: metres on the flat pieces, packed ----
Wpx, Hpx = 2048, 1024; K = 1400. if not (LONG or ROLL or OUT) else 1250. if OUT else 1060.; TOPV = 0.715 if K == 1400 else 1001 / K
off = {0: (0.29, 0), 1: (0.262, 0), 2: (0.812, 0), 3: (1.27, -0.10), 4: (1.27, -0.36)} if not (LONG or ROLL or OUT) else {0: (0.30, 0), 1: (0.272, 0), 2: (0.846, 0), 3: (1.335, -0.12), 4: (1.335, -0.38)} if OUT else {0: (0.29, 0), 1: (0.262, 0), 2: (0.812, 0), 3: (1.262, -0.13), 4: (1.638, -0.13)}
def uv_flat(p, k): a = np.array([off[int(i)] for i in np.atleast_1d(k)]); return (p + a + [0, TOPV]) * K + [6, 0] # (v up; the shoulder point at 0.715 m)
uv = uv_flat(flat, panel); print('uv', uv[np.unique(tri)].min(0), uv[np.unique(tri)].max(0)); parts = []
PATCH = dict(collar=(8, 8, 700, 130), belt=(720, 8, 700, 50), metal=(1440, 8, 40, 40), button=(1500, 8, 40, 40), plain=(1560, 8, 60, 40), tie=(8, 150, 500, 126), knot=(520, 150, 64, 64), brace=(1830, 8, 60, 130), cuff=(1900, 8, 140, 60)) # x, y, w, h (pixels)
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
    e = [v for v in E[f'e{k}_cuff'] if re[v] >= 0]; p = x[e]; n = L['n'][re[e]]; ax = unit((skin(idle, o.J, np.arange(len(o.J))[:, None].repeat(4, 1), np.eye(4)[np.zeros(len(o.J), int)])[[o.ji[('lowerarm_' if LONG or ROLL else 'upperarm_') + ('l' if k == 3 else 'r')]]]) - p.mean(0)); r = np.stack([p, p - n * 0.0028, under(p + ax * 0.02, 0.0045)], 1).reshape(-1, 3); g = grid(len(e), 3); 
    part(r, g, patch('plain', np.repeat(np.linspace(0, 1, len(e)), 3), np.tile([0, 0.2, 1], len(e))), np.repeat(e, 3), 1, vc=np.tile([0.75, 0.6, 0.4], len(e)))
    if ROLL: # (the sleeve turned up twice: a flat band round the arm, open edge at the top)
        q_ = [p - n * 0.003, p + n * 0.004] + [above(p + ax * a, c) for a, c in ((0.012, 0.0062), (0.030, 0.0062), (0.046, 0.0055), (0.050, 0.0035), (0.049, 0.0008))]; r = np.stack(q_, 1).reshape(-1, 3); g = grid(len(e), len(q_)); nn_ = np.repeat(n, len(q_), 0); g = g if (vnormals(r, g) * nn_)[np.arange(len(r)) % len(q_) == 3].sum() > 0 else g[:, ::-1]
        part(r, g, patch('cuff', np.repeat(np.linspace(0, 1, len(e)), len(q_)), np.tile([0, 0.12, 0.3, 0.6, 0.9, 0.98, 1], len(e))), np.repeat(e, len(q_)), 1, vc=np.tile([0.5, 0.9, 1, 1, 1, 0.9, 0.45], len(e)))
# ---- the collar ----
loop = np.concatenate([E['e0_neck'], E['e2_neck'][::-1][1:], E['e2_neck2'][::-1][1:], E['e1_neck'][1:]]); ls = np.r_[0, np.cumsum(np.linalg.norm(np.diff(x[loop], axis=0), axis=1))]; NS = 33 if STY == 'khaki' else 49; s = np.linspace(0, ls[-1], NS); at = lambda a: np.stack([np.interp(s, ls, a[loop][:, k]) for k in range(3)], 1)
N0 = at(x); Nn = unit(at(nrm)); c0 = N0.mean(0); tg = unit(np.gradient(N0, axis=0)); D = unit(np.cross(tg, Nn)); D *= np.sign((D * (N0 - c0)).sum(1))[:, None]; q = np.minimum(s, ls[-1] - s) / (ls[-1] / 2); away = tg * np.where(s < ls[-1] / 2, 1, -1)[:, None]
q_st = q; stand = 0.027 + 0.007 * sm(q / 0.4) if CLOSED else (0.010 + 0.016 * sm(q / 0.55) if STY == 'polo' else 0.014 + 0.019 * sm(q / 0.55)); up = unit(np.array([0, 1., 0]) - D * [1, 0, 1] * 0.1); Tp = N0 + up * stand[:, None]; Tp = offskin(Tp, 0.006, 0.013) if STY == 'khaki' else offskin(Tp, 0.006 + 0.008 * sm((q - 0.4) / 0.3), 0.013 + 0.006 * sm((q - 0.4) / 0.3)); # (at the nape the drawn head's neck stands a little further out than this body's)
Tp[1:-1] = (Tp[:-2] + 2 * Tp[1:-1] + Tp[2:]) / 4
fall = 0.026 + 0.056 * np.clip(1 - q / 0.46, 0, 1) ** 1.15 if CLOSED else 0.022 + 0.050 * (1 - sm(q / 0.6)) if STY == 'polo' else 0.013 + 0.09 * (1 - sm(q / 0.62)) if STY == 'khaki' else 0.024 + 0.079 * (1 - sm(q / 0.62)); sp = (0.55 if CLOSED else 0.8) * np.clip(1 - q / 0.4, 0, 1); 
if STY != 'khaki': bk_ = sm((q - 0.5) / 0.25)[:, None]; D = unit(D * (1 - bk_) + bk_ * (unit(D * [1, 0, 1]) * 0.45 - [0, 1, 0])) # (behind the neck the leaf turns down: where the neckline had folded in it stood off level, and skin showed under it)
O = N0 + unit(D + away * sp[:, None]) * fall[:, None]
for _ in range(3): O = above(O, 0.0045, False); O[1:-1] = (O[:-2] + 2 * O[1:-1] + O[2:]) / 4
O = above(O, 0.004); outw = unit(unit((O - Tp) * [1, 0, 1]) * 0.35 + unit((N0 - c0) * [1, 0, 1])); # (at the front the leaf runs sideways: folded that way it lay in the stand)
F0 = Tp + up * 0.003 + outw * 0.004
TL = np.array([0.12, 0.3, 0.5, 0.7, 0.88, 1.0]); THK = 0.0028 # the leaf: stiff (interlined) cloth of two layers, so it bridges the shirt's folds, and its edge is as thick as it is
S_ = np.stack([F0 * (1 - t) + O * t + outw * 0.003 * np.sin(np.pi * t) for t in TL], 1); cl_ = np.array([0.0045, 0.0050, 0.0052, 0.0054, 0.0058, 0.0064]);
for it in range(4):
    fl = S_.reshape(-1, 3); dq, iq = kd.query(fl, k=12); hh_ = ((fl[:, None] - Ps[iq]) * Ns[iq]).sum(2); hh_[dq > 0.012] = 9; hgt_ = np.minimum(hh_.min(1), ((fl - Ps[iq[:, 0]]) * Ns[iq[:, 0]]).sum(1)).reshape(NS, len(TL)); need = np.maximum(cl_ - hgt_, 0)
    need = np.maximum(ndimage.gaussian_filter(ndimage.maximum_filter(need, (5, 3), mode='nearest'), (2.0, 0.8), mode='nearest'), 0); nS = unit(ndimage.gaussian_filter(Ns[iq[:, 0]].reshape(NS, len(TL), 3), (4, 1, 0), mode='nearest')); S_ = S_ + nS * need[..., None]
O = S_[:, -1]
Pu_, Nu_ = samples(S_.reshape(-1, 3) - nS.reshape(-1, 3) * THK, grid(NS, len(TL)), nS.reshape(-1, 3), 0.002); du, iu = cKDTree(Pu_).query(L['x']); h_ = ((L['x'] - Pu_[iu]) * Nu_[iu]).sum(1); lat = np.sqrt(np.maximum(du ** 2 - h_ ** 2, 0)); ib = kb.query(L['x'])[1]; room = ((L['x'] - Pb[ib]) * Nb[ib]).sum(1) - 0.0015
mv = np.clip(h_ + 0.0016, 0, np.maximum(room, 0)) * (lat < 0.006) * (STY != 'tee'); L['x'] -= Nu_[iu] * mv[:, None]; print('shirt pressed down under the collar', (mv > 0).sum(), round(mv.max() * 1000, 1), 'mm') # (the points of its shoulder seams stood through the leaf)
ed_ = unit(S_[:, -1] - S_[:, -2]); rows = [N0 - Nn * 0.001, Tp, F0] + [S_[:, k] for k in range(len(TL))] + [O + ed_ * 0.0009 - nS[:, -1] * THK * 0.5] + [S_[:, k] - nS[:, k] * THK for k in (5, 4, 3, 2, 1, 0)]; LEAF = 3
R = len(rows); P = np.stack(rows, 1).reshape(-1, 3); G = grid(NS, R); COLR = R
Vn = vnormals(P, G).reshape(NS, R, 3); fl_ = (Vn[:, 5] * nS[:, 2]).sum() > 0; G = G if fl_ else G[:, ::-1]
if STY == 'tee': # (a ribbed band instead)
    b1 = offskin(N0 + up * 0.019, 0.004, 0.011); b1[1:-1] = (b1[:-2] + 2 * b1[1:-1] + b1[2:]) / 4; b1[0] = b1[-1] = (b1[0] + b1[-1]) / 2; rows = [above(N0 + D * 0.004, 0.0012), above(N0 + D * 0.002, 0.0026), (N0 + b1) / 2 + Nn * 0.0022, b1 + Nn * 0.001, b1 - Nn * 0.0012, N0 - Nn * 0.002]
    for r_ in rows: r_[0] = r_[-1] = (r_[0] + r_[-1]) / 2
    R = len(rows); P = np.stack(rows, 1).reshape(-1, 3); G = grid(NS, R); G = G if (vnormals(P, G).reshape(NS, R, 3)[:, 2] * Nn).sum() > 0 else G[:, ::-1]
li = loop[np.clip(np.searchsorted(ls, s), 0, len(loop) - 1)]; vcC = np.tile([0.35, 0.8, 1, 1, 1, 1, 1, 1, 1, 0.8, 0.45, 0.4, 0.35, 0.3, 0.25, 0.2] if STY != 'tee' else [0.8, 1, 1, 0.95, 0.7, 0.45], NS); vC = [0, 0.2, 0.26, *(0.28 + 0.64 * TL), 0.94, 0.95, 0.96, 0.97, 0.98, 0.99, 1] if STY != 'tee' else [0.4, 0.45, 0.62, 0.9, 0.97, 1]
part(P, G, patch('collar', np.repeat(s / s[-1], R), np.tile(vC, NS)), np.repeat(li, R), 1, vc=vcC)
if STY != 'tee': # (the leaf's own front edges, closed)
    LLEN = np.linalg.norm(np.diff(np.concatenate([F0[:, None], S_], 1), axis=1), axis=2).sum(1)
    for c_, sg in ((0, 1), (NS - 1, -1)):
        a_ = np.concatenate([F0[c_][None], S_[c_]]); n_ = np.concatenate([nS[c_][:1], nS[c_]]); out_ = -unit(away[c_]); Q_ = np.stack([a_, a_ + out_ * 0.0008 - n_ * THK / 2, a_ - n_ * THK], 1).reshape(-1, 3); g_ = grid(len(a_), 3); g_ = g_ if (vnormals(Q_, g_) @ out_).sum() > 0 else g_[:, ::-1]
        part(Q_, g_, patch('plain', np.repeat(np.linspace(0, 1, len(a_)), 3), np.tile([0, 0.5, 1], len(a_))), np.full(len(Q_), li[c_]), 1, vc=np.tile([1, 0.85, 0.5], len(a_)))
# ---- buttons ----
def disc(c, n, r, h, k=9): t = unit(np.cross(n, [0, 1., 0.1])); b = np.cross(n, t); a = np.arange(k) / k * 2 * np.pi; ring = np.cos(a)[:, None] * t + np.sin(a)[:, None] * b; P = np.concatenate([c + ring * r, c + ring * r * 0.92 + n * h, [c + n * h * 0.7]]); G = [q for i in range(k) for q in ((i, (i + 1) % k, k + i), ((i + 1) % k, k + (i + 1) % k, k + i), (k + i, k + (i + 1) % k, 2 * k))]; return P, np.array(G)
mid = E['e0_mid']; yb = float(z['nd']) - float(z['opening']) - (0.013 if STY == 'khaki' else 0.007) - (0.10 if CLOSED else 0)
while STY != 'tee':
    v = mid[np.argmin(abs(flat[mid][:, 1] - yb))]
    if x[v][1] < top + 0.035: break
    i = kd.query(x[v])[1]; P, G = disc(Ps[i] + Ns[i] * 0.0008, Ns[i], 0.0056, 0.0022); vn = vnormals(P, G); G = G if vn[-1] @ Ns[i] > 0 else G[:, ::-1]; part(P, G, patch('button', 0.5 + 0.4 * np.cos(np.arange(len(P))), 0.5 + 0.4 * np.sin(np.arange(len(P)))), np.full(len(P), v), 4); yb -= 0.088
    if STY == 'polo': break
if LONG: # (one at each cuff, over the seam)
    for k in (3, 4): c_ = E[f'e{k}_cuff']; v = np.where(panel == k)[0]; tgt = np.array([-0.114 + 0.016, float(z['hemy']) + 0.03]); v = v[np.argmin(np.linalg.norm(flat[v] - tgt, axis=1))]; i = kd.query(x[v])[1]; P, G = disc(Ps[i] + Ns[i] * 0.0008, Ns[i], 0.0052, 0.002); G = G if vnormals(P, G)[-1] @ Ns[i] > 0 else G[:, ::-1]; part(P, G, patch('button', 0.5 + 0.4 * np.cos(np.arange(len(P))), 0.5 + 0.4 * np.sin(np.arange(len(P)))), np.full(len(P), v), 4)
# ---- a tie hanging from the collar; a bow tie; braces ----
fr_ = panel[used][L['tri'][:, 0]] < 2; Pf, Nf = samples(L['x'], L['tri'][fr_], L['n'], 0.004); fm = mid[np.argsort(flat[mid][:, 1])]
def slab(P0, back, uvn, src, slot, fab, wrap, vc=1.0, turn=False, lens=None): # P0: rows x columns of outer points; back: how far the reverse lies behind
    nr, nc = P0.shape[:2]; N_ = vnormals(P0.reshape(-1, 3), grid(nr, nc)).reshape(nr, nc, 3); N_ *= np.sign((N_[:, nc // 2, 2]).sum() or 1); L_ = P0[:, :1] - N_[:, :1] * back; R_ = P0[:, -1:] - N_[:, -1:] * back; Q = np.concatenate([L_, P0, R_], 1); g = grid(nr, nc + 2); g = g if (vnormals(Q.reshape(-1, 3), g).reshape(nr, nc + 2, 3)[:, 1:-1] * N_).sum() > 0 else g[:, ::-1]; u = np.r_[0, np.linspace(0.06, 0.94, nc), 1]
    uu, vv = np.tile(u, nr), np.repeat(np.linspace(1, 0, nr) if lens is None else (lens - lens[0]) / (lens[-1] - lens[0]), nc + 2)
    if turn: w_ = np.repeat(np.linalg.norm(P0[:, -1] - P0[:, 0], axis=1), nc + 2); uu, vv = vv, 0.5 + (uu - 0.5) * w_ / 0.108 # (laid along the picture, its width true: the pattern keeps its size)
    part(Q.reshape(-1, 3), g, patch(uvn, uu, vv), np.repeat(src, nc + 2), slot, fab=fab, vc=np.tile(np.r_[0.5, np.ones(nc), 0.5], nr) * np.repeat(np.broadcast_to(vc, nr), nc + 2))
atmid = lambda y: fm[np.clip(np.searchsorted(x[fm][:, 1], y), 0, len(fm) - 1)]
if CLOSED:
    cx = x[E['e0_neck'][0]][0]; ny = x[E['e0_neck'][0]][1]; kt_ = ny + (0.022 if BOW else 0.0265); kbm = kt_ - (0.030 if BOW else 0.044)
    def zat(xs, y, r=0.012): m = (abs(Pf[:, 0] - xs) < r) & (abs(Pf[:, 1] - y) < 0.014); return Pf[m][:, 2].max() if m.any() else np.nan
    colP = np.concatenate([S_.reshape(-1, 3), Tp, F0]); zk = max(np.nanmax([zat(cx, ny - 0.008), -9]), colP[abs(colP[:, 0] - cx) < 0.02][:, 2].max()) + 0.004; EDGE = []
    if not BOW: # a half-Windsor: a full three-cornered knot pushed up between the collar's leaves, a dimple under it, the blade widening to 10.5 cm
        cs = np.linspace(-1, 1, 9); Pl, _n = samples(P, G, vnormals(P, G), 0.003); zl = lambda xs, y: max([Pl[m][:, 2].max() for m in [(abs(Pl[:, 0] - xs) < 0.004) & (abs(Pl[:, 1] - y) < 0.004)] if m.any()] + [v for v in [zat(xs, y, 0.006)] if v == v] + [-9.])
        kbm = kt_ - 0.041; yk = np.array([kt_ + 0.001, kt_ - 0.002, kt_ - 0.009, kt_ - 0.017, kt_ - 0.025, kt_ - 0.033, kbm + 0.002, kbm, kbm + 0.004]); f_ = (kt_ - yk) / 0.041; hk = 0.0225 - 0.0085 * sm(f_) + 0.0012 * np.sin(np.pi * f_); hk[0] *= 0.92; hk[-1] *= 0.86
        ze = np.array([[zl(cx + s_ * h * 0.95, y) for s_ in (-1, 1)] for h, y in zip(hk, yk)]); ze[ze < -1] = np.nan; ze = np.where(np.isnan(ze), np.nanmedian(ze), ze); ze = ndimage.gaussian_filter1d(ndimage.maximum_filter1d(ze, 3, axis=0), 1.2, axis=0) - 0.001
        bul = np.array([0.004, 0.0085, 0.0125, 0.0145, 0.0145, 0.0130, 0.0105, 0.0070, 0.001]); mid_ = ze.max(1) + bul; ks = np.stack([np.stack([cx + hk * a, yk - 0.0025 * a * a * (f_ < 0.3) + 0.0015 * a * (f_ > 0.6), (ze[:, 0] * (1 - a) / 2 + ze[:, 1] * (1 + a) / 2) * (abs(a) ** 2.2) + mid_ * (1 - abs(a) ** 2.2)], 1) for a in cs], 1); slab(ks, 0.004, 'knot', np.full(len(yk), E['e0_neck'][0]), 5, 1, 1, vc=[0.45, 0.85, 1, 1, 1, 1, 0.95, 0.7, 0.35]); EDGE.append(ks.reshape(-1, 3))
        ys = np.r_[kbm + 0.007, kbm - 0.002, kbm - 0.011, kbm - 0.022, kbm - 0.036, np.linspace(kbm - 0.055, top - 0.012, 13)]; yk = np.r_[ys, ys[-1] - 0.05]; dn_ = kbm - yk; bw = np.interp(dn_, [-0.007, 0.0, 0.03, dn_[-2] - 0.05, dn_[-2]], [0.0118, 0.0128, 0.0215, 0.0525, 0.0525]); bw[-1] = 0.002
        zc = np.array([np.nanmax([zat(cx + a, y) for a in (-0.03, 0, 0.03)]) for y in np.maximum(yk, top + 0.004)]); zc = np.maximum(ndimage.maximum_filter1d(zc, 3), 0)
        for _ in range(3): zc = np.maximum(np.r_[zc[0], (zc[:-2] + 2 * zc[1:-1] + zc[2:]) / 4, zc[-1]], zc - 0.002)
        zc[yk < top + 0.004] = zc[yk >= top + 0.004][-1] + 0.006; zc = zc + 0.0055; zc += (mid_[6] - 0.0045 - zc[1]) * np.exp(-np.maximum(dn_, 0) / 0.022); g_ = np.exp(-(np.maximum(dn_ - 0.006, 0) / 0.042) ** 2)
        P0 = np.stack([np.stack([cx + bw * a, yk, zc - 0.0045 * abs(a) ** 2.5 + g_ * (0.0028 * np.exp(-((abs(a) - 0.5) / 0.26) ** 2) - 0.0050 * np.exp(-((a - 0.04) / 0.2) ** 2))], 1) for a in cs], 1); slab(P0, 0.0032, 'tie', np.array([atmid(max(y, top + 0.02)) for y in yk]), 5, 1, 1, vc=np.r_[0.4, 0.55, 0.85, np.ones(len(yk) - 3)], turn=True, lens=dn_); EDGE.append(np.concatenate([P0[:, 0], P0[:, -1]]))
    else:
        kc = np.array([cx, ny + 0.004, zk]); xs_ = np.array([0.006, 0.02, 0.038, 0.058]); hh_ = np.array([0.011, 0.019, 0.026, 0.024])
        for s_ in (1, -1):
            for dz, k_ in ((0.003, 1.0), (0.0, 0.93)): P0 = np.stack([np.stack([np.full(5, kc[0] + s_ * a * (1 if dz else 1.07)), kc[1] + np.linspace(-1, 1, 5) * b * k_ - 0.06 * a, kc[2] + dz + np.array([-0.003, 0.0015, 0.0005, 0.0015, -0.003]) * min(1, a / 0.03) - 2.2 * a * a], 1) for a, b in zip(xs_, hh_)], 0); slab(P0, 0.002, 'tie', np.full(4, E['e0_neck'][0]), 5, 1, 1)
        cs = np.array([-1, -0.5, 0, 0.5, 1]); yk = np.linspace(0.0125, -0.0125, 4); P0 = np.stack([np.stack([kc[0] + 0.0085 * a + 0 * yk, kc[1] + yk, kc[2] + 0.009 - 0.004 * a * a + 0 * yk], 1) for a in cs], 1); slab(P0, 0.009, 'tie', np.full(4, E['e0_neck'][0]), 5, 1, 1)
if BOW or ROLL:
    hp, sx_, sy_ = float(z['hps']), float(z['sx']), float(z['sy']); f3 = np.c_[flat, np.zeros(len(flat))]; tr_ = {k: z['tri'][panel[z['tri'][:, 0]] == k] for k in (0, 1, 2)}
    def on(k, q): T_, W_, _ = closest(f3, tr_[k], np.c_[q, np.zeros(len(q))]); t_ = tr_[k][T_]; return (x[t_] * W_[:, :, None]).sum(1), t_[np.arange(len(t_)), W_.argmax(1)]
    yb_ = lambda k, xx_: flat[panel == k][np.argmin(abs(x[panel == k][:, 1] - top) + 3 * abs(flat[panel == k][:, 0] - xx_))][1]
    for s_, kf in ((1, 0), (-1, 1)):
        xt = 0.112; yt = -sy_ * (xt - nx_) / (sx_ - nx_) if (nx_ := float(z['nx'])) else 0; f0 = np.array([0.085, yb_(kf, s_ * 0.085) - 0.004]); b0 = np.array([0.035, yb_(2, s_ * 0.035) - 0.004]); qf = bez(f0, (0.090, -0.25), (xt, yt)); qb = bez((xt, yt), (0.105, -0.20), b0); cl = []; sr = []
        for k_, q_ in ((kf, resample(qf, 15)), (2, resample(qb, 17)[1:])): a_, b_ = on(k_, q_ * [s_, 1]); cl.append(a_); sr.append(b_)
        cl = np.concatenate(cl); sr = np.concatenate(sr)
        for _ in range(6): cl[1:-1] = (cl[:-2] + 2 * cl[1:-1] + cl[2:]) / 4
        i = kd.query(cl)[1]; nb_ = unit(ndimage.uniform_filter1d(Ns[i], 5, axis=0)); cl = above(cl, 0.0035); tg_ = unit(np.gradient(cl, axis=0)); lat = unit(np.cross(tg_, nb_)); P0 = np.stack([above(cl + lat * a, 0.0032) + nb_ * 0.0008 for a in (-0.016, 0, 0.016)], 1); nr = len(cl); Q = np.concatenate([P0[:, :1] - nb_[:, None] * 0.0028, P0, P0[:, -1:] - nb_[:, None] * 0.0028], 1); g = grid(nr, 5); g = g if (vnormals(Q.reshape(-1, 3), g).reshape(nr, 5, 3)[:, 2] * nb_).sum() > 0 else g[:, ::-1]
        part(Q.reshape(-1, 3), g, patch('brace', np.tile([0, 0.08, 0.5, 0.92, 1], nr), np.repeat(np.linspace(0, 1, nr), 5)), np.repeat(sr, 5), 6, fab=5, vc=np.tile([0.5, 1, 1, 1, 0.5], nr)) # (slot 6: drawn only on who wears them)
# ---- the trousers, cut off level at the waistband: a part of their own, to swap ----
def trousers_part():
    """what goes on the legs, standing in the idle pose: dict(x: points (lifted), tri, sj, sw: 4 joints and weights 0..255, uv: 0..1 in the atlas' LOWER half,
    slot (2), fab, vcol (n x 3), maps: (colour, normal -1..1, roughness) 1024 x 2048 each, v up). Its top edge lies level at `top - 0.004`; the belt is laid on it and
    shirts worn out move what they cover of it. Here: the old kit's pair."""
    kp = kidle.copy(); hi_ = kp[:, 1] > top - 0.004; nb = {}
    for a in kt:
        for i in range(3):
            for j in range(3):
                if i != j: nb.setdefault(a[i], set()).add(a[j])
    t2 = kt[(~hi_[kt]).any(1)]
    for v in np.unique(t2[hi_[t2]]):
        lo = min((u for u in nb[v] if not hi_[u]), key=lambda u: np.hypot(*(kp[u] - kp[v])[[0, 2]])); t = (top - 0.004 - kidle[lo][1]) / (kidle[v][1] - kidle[lo][1]); kp[v] = kidle[lo] * (1 - t) + kidle[v] * t
    kv = np.unique(t2); kr = np.full(len(kp), -1); kr[kv] = np.arange(len(kv)); kj, kw = top4(sum(np.eye(len(o.J))[o.ksj[kv, c]] * o.ksw[kv, c][:, None] for c in range(4))); rd = lambda n, ty: np.fromfile(f'{d}/{n}', ty)
    if TR: grey = np.array([110, 110, 110]) / 255; return dict(x=kp[kv], tri=kr[t2], sj=kj, sw=kw, uv=tp['uvp'][kv] / 2048., slot=o.kslot[kv], fab=np.full(len(kv), 1), vcol=np.repeat((np.clip(0.80 + 0.2 * tp['vc'][kv], 0.6, 1.1) * 110)[:, None], 3, 1), maps=(tp['light'][..., None] * grey, tp['nmap'], tp['rough']))
    old = lambda s: np.asarray(Image.open(f"{ROOT}/public/characters/rbg/{o.meta['gmeta']['id']}_{s}.webp").convert('RGB').resize((2048, 2048), Image.LANCZOS))[::-1][:1024] / 255. # (v up)
    return dict(x=kp[kv], tri=kr[t2], sj=kj, sw=kw, uv=rd('kit_uv.u16', 'u2').reshape(-1, 2)[kv] / 65535., slot=np.where(o.kslot[kv] == 3, 2, o.kslot[kv]), fab=rd('kit_fab.u8', 'u1')[kv], vcol=rd('kit_vcol.u8', 'u1').reshape(-1, 3)[kv], maps=(old('c'), old('n') * 2 - 1, old('r')[..., 1]))
LEGS = trousers_part(); kp, kt2, kj, kw = LEGS['x'].copy(), LEGS['tri'], LEGS['sj'], LEGS['sw']; kv = np.arange(len(kp))
if not OUT:
    Pt, Nt = samples(kp, kt2, vnormals(kp, kt2), 0.006); band = (Pt[:, 1] > top - 0.032) & (abs(Pt[:, 0]) < 0.3); c1 = np.array([Pt[band][:, 0].mean(), Pt[band][:, 2].mean()]); NB = 40; th = np.arange(NB) / NB * 2 * np.pi; ang = np.arctan2(Pt[band][:, 0] - c1[0], Pt[band][:, 2] - c1[1]) % (2 * np.pi); rad = np.hypot(Pt[band][:, 0] - c1[0], Pt[band][:, 2] - c1[1])
    rr = np.array([rad[np.minimum(abs(ang - t), 2 * np.pi - abs(ang - t)) < 0.1].mean() for t in th]) + 0.005
    for _ in range(2): rr = np.maximum((np.roll(rr, 1) + 2 * rr + np.roll(rr, -1)) / 4, rr - 0.001)
    ringp = lambda r, y: np.stack([c1[0] + np.sin(th) * r, np.full(NB, y), c1[1] + np.cos(th) * r], 1); y0, y1 = top - 0.032, top
    th = np.linspace(0, 2 * np.pi, NB + 1); rr = np.r_[rr, rr[0]]; NB += 1; P = np.stack([ringp(rr - 0.006, y0), ringp(rr, y0 + 0.001), ringp(rr + 0.0006, (y0 + y1) / 2), ringp(rr, y1 - 0.001), ringp(rr - 0.008, y1)], 1).reshape(-1, 3); G = grid(NB, 5); vn = vnormals(P, G).reshape(NB, 5, 3); G = G if (vn[:, 2] * np.stack([np.sin(th), th * 0, np.cos(th)], 1)).sum() > 0 else G[:, ::-1]
    part(P, G, patch('belt', np.repeat(np.arange(NB) / (NB - 1), 5), np.tile([0, 0.08, 0.5, 0.92, 1], NB)), np.zeros(len(P), int), 4, fab=5); bi = cKDTree(kp).query(P)[1]; bj, bw = kj[bi], kw[bi]; parts[-1]['sj'], parts[-1]['sw'] = bj, bw
    zf = c1[1] + rr[0] + 0.001; bx, by, bt = 0.0185, 0.0185, 0.003; ym = (y0 + y1) / 2; fr = []
    for a, b in ((bx, by), (bx * 0.72, by * 0.66)): fr.append(np.array([[c1[0] + sx * a, ym + sy * b, 0] for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]))
    P = np.concatenate([fr[0] + [0, 0, zf], fr[0] * [1, 1, 1] + [0, 0, zf + bt], fr[1] + [0, 0, zf + bt], fr[1] + [0, 0, zf]]); G = np.array([t for l in range(3) for i in range(4) for t in ((l * 4 + i, l * 4 + (i + 1) % 4, l * 4 + 4 + i), (l * 4 + (i + 1) % 4, l * 4 + 4 + (i + 1) % 4, l * 4 + 4 + i))])
    P2 = P[G].reshape(-1, 3); G2 = np.arange(len(P2)).reshape(-1, 3); part(P2, G2, patch('metal', 0.5 + 0.4 * np.cos(np.arange(len(P2)) * 1.7), 0.5 + 0.4 * np.sin(np.arange(len(P2)) * 1.7)), np.zeros(len(P2), int), 4, fab=5); parts[-1]['sj'] = np.repeat(bj[2:3], len(P2), 0); parts[-1]['sw'] = np.repeat(bw[2:3], len(P2), 0)
else: # worn out: what the shirt covers of the trousers moves with it and stays under it (as in jacket_kit.py)
    import bpy; from mathutils.bvhtree import BVHTree
    ltor = L['tri'][panel[used][L['tri'][:, 0]] < 3]; bv = BVHTree.FromPolygons(L['x'].tolist(), ltor.tolist()); hemv = np.concatenate([E[f'e{k}_hem'] for k in (0, 1, 2)]); dh = cKDTree(x[hemv]); full = lambda j, w_: sum(np.eye(len(o.J))[j[:, c]] * w_[:, c][:, None] for c in range(4)); W2 = full(kj, kw / 255.); kn = vnormals(kp, kt2); cov = np.zeros(len(kv)); Pt_, Nt_ = samples(L['x'], ltor, L['n'], 0.004); kq = cKDTree(Pt_)
    for i, v in enumerate(kv):
        h_ = bv.ray_cast((kp[v] - kn[v] * 0.02).tolist(), kn[v].tolist(), 0.09); dd, j = dh.query(kp[v])
        if h_[0] is None: a_ = float(sm(1 - dd / 0.05)) if kp[v][1] < x[hemv].mean(0)[1] + 0.03 else 0; W2[i] = W2[i] * (1 - a_) + full(sj[[hemv[j]]], sw[[hemv[j]]] / 255.)[0] * a_; continue
        t_ = ltor[h_[2]]; a0, b0, c0_ = L['x'][t_]; M_ = np.linalg.lstsq(np.stack([b0 - a0, c0_ - a0], 1), np.array(h_[0]) - a0, rcond=None)[0]; m_ = np.clip([1 - M_.sum(), *M_], 0, 1); m_ /= m_.sum(); W2[i] = (full(sj[used[t_]], sw[used[t_]] / 255.) * m_[:, None]).sum(0); cov[i] = max(dd, 0.005)
    kj, kw = top4(W2); i = kq.query(kp[kv])[1]; dd = ((kp[kv] - Pt_[i]) * Nt_[i]).sum(1); gap = 0.018 * sm((cov + 0.012) / 0.02); mv = (cov > 0.004) & (dd > -gap) & (dd < 0.03); kp[kv[mv]] -= ((dd + gap)[:, None] * Nt_[i])[mv]
    dn_, j = dh.query(kp); lowr = (cov == 0) & (dn_ < 0.05); kp[lowr] -= (0.010 * sm(1 - dn_ / 0.05))[lowr, None] * kn[lowr] # (and eases out below the hem: a thigh coming forward poked through its edge)
# ---- the maps: folds of the fine cloth, stitching and edges ----
lo = parts[0]; nm, m = bake(np.asarray(uv), Wpx, Hpx, (x, nrm, tri), (L['x'], L['n'], L['tri'])) if False else (None, None)
uvl = uv[used]; hiT, _b = raster(uv, tri, Wpx, Hpx); 
def bake2():
    ti, bc = raster(uv, tri, Wpx, Hpx); N = lerp(nrm, tri, ti, bc); mm = ti >= 0; N = fill(N, mm); A = lerp(ao[:, None], tri, ti, bc)[..., 0]; A = fill(A, mm); Tn, Bn = tangents(L['x'], uvl, L['tri'], L['n']); t2, b2 = raster(uvl, L['tri'], Wpx, Hpx); m2 = t2 >= 0
    n, t, b = (lerp(a, L['tri'], t2, b2) for a in (L['n'], Tn, Bn)); n, t, b = (a / (np.linalg.norm(a, axis=2, keepdims=True) + 1e-12) for a in (n, t, b)); N /= np.linalg.norm(N, axis=2, keepdims=True) + 1e-12
    r = np.stack([(N * t).sum(2), (N * b).sum(2), (N * n).sum(2)], 2); r[~m2] = [0, 0, 1]; r[..., 2] = np.maximum(r[..., 2], 0.2); return r / np.linalg.norm(r, axis=2, keepdims=True), m2, A, mm
nm, m2, A, mm = bake2(); yy, xx = np.mgrid[0:Hpx, 0:Wpx]; pan = np.full((Hpx, Wpx), -1); ti, _ = raster(uv, tri, Wpx, Hpx); pan[ti >= 0] = panel[tri[ti[ti >= 0]][:, 0]]; hgt = np.zeros((Hpx, Wpx)); dark = np.ones((Hpx, Wpx))
groove_ = lambda dd: -0.0007 * np.exp(-(dd / 0.0014) ** 2)
stitch = lambda dd, a, k=1.: -0.00028 * k * np.exp(-((dd - a) / 0.0009) ** 2); step = lambda dd, a, hh: hh * sm((a - dd) / 0.0016 + 0.5)
for k in range(5):
    mk = pan == k; q = np.stack([(xx[mk] + 0.5 - 6) / K, (yy[mk] + 0.5) / K - TOPV], 1) - off[k]; hh = np.zeros(len(q)); dk = np.ones(len(q)); C = lambda n: cKDTree(np.concatenate([np.linspace(a, b, 8, endpoint=False) for a, b in zip(flat[E[f'e{k}_{n}']][:-1], flat[E[f'e{k}_{n}']][1:])])).query(q)[0]
    if k < 3:
        for n in (['armf', 'sh', 'side'] if k < 2 else ['armb', 'armb2', 'sh', 'sh2', 'side', 'side2']): dd = C(n); hh += stitch(dd, 0.0065) + step(dd, 0.008, 0.0005) + (-0.0004 * np.exp(-(dd / 0.0012) ** 2)); dk *= 1 - 0.3 * np.exp(-(dd / 0.0015) ** 2)
    if k < 2 and STY != 'tee' : # the placket: the left front over the right, buttons down the middle
        sx = q[:, 0]; ed = 0.0165; pk = 1. if STY != 'polo' else (q[:, 1] > float(z['nd']) - float(z['opening']) - 0.03) * 1.; hh += pk * (step(abs(sx), ed, 0.0011 if k == 0 else 0.0009) + stitch(abs(sx), ed - 0.004))
        if k == 1: hh += pk * 0.0006 * sm((sx + ed) / 0.0016); dk *= 1 - pk * 0.35 * np.exp(-((sx + ed + 0.0015) / 0.002) ** 2)
    if (k == 0 and (not OUT or STY == 'out')) or (k == 1 and ROLL): # the breast pocket
        px, py = abs(abs(q[:, 0]) - 0.118) - 0.054, abs(q[:, 1] + 0.245) - 0.062; bx_ = np.maximum(px, py + np.maximum(0, px + 0.02) * 0.4 * (q[:, 1] < -0.245)); hh += step(bx_, 0, 0.0009) + stitch(-bx_, 0.0025) + (stitch(abs(q[:, 1] + 0.205), 0) * (bx_ < 0)); dk *= 1 - 0.3 * np.exp(-((bx_ - 0.001) / 0.0018) ** 2)
    if (k == 0 or k == 1) and ROLL: fy_ = q[:, 1] + 0.185; dy = np.maximum(abs(abs(q[:, 0]) - 0.118) - 0.056, np.maximum(fy_, -fy_ - 0.045 + 0.25 * abs(abs(q[:, 0]) - 0.118))); hh += step(dy, 0, 0.0011) + stitch(-dy, 0.0028); dk *= 1 - 0.35 * np.exp(-((dy - 0.001) / 0.0018) ** 2) # (its flap)
    if k == 2 and not OUT: hh += stitch(abs(q[:, 1] + 0.105 + 0.0 * q[:, 0]), 0.0035) + step(q[:, 1] * -1, 0.105, 0.0004) # (the yoke)
    if k > 2 and LONG: dd = C('cuff'); hh += step(dd, 0.060, 0.0009) + stitch(dd, 0.005) + stitch(dd, 0.055); dk *= 1 - 0.3 * np.exp(-((dd - 0.0615) / 0.0015) ** 2); sl_ = abs(q[:, 0] + 0.075) + 9 * (dd < 0.06) + 9 * (dd > 0.15); hh += groove_(sl_)
    if OUT and k < 3: dd = C('hem'); hh += stitch(dd, 0.02) + step(dd, 0.0215, 0.0005)
    if k > 2 and not LONG and not ROLL: dd = C('cuff'); hh += stitch(dd, 0.02) + step(dd, 0.0215, 0.0007); dk *= 1 - 0.2 * np.exp(-((dd - 0.022) / 0.0015) ** 2)
    if k > 2: dd = np.minimum(C('armf'), C('armb')); hh -= 0.0006 * np.exp(-(dd / 0.0016) ** 2)
    hgt[mk] = hh; dark[mk] = dk
def rect(n): a = PATCH[n]; return slice(a[1] - 3, a[1] + a[3] + 3), slice(a[0] - 3, a[0] + a[2] + 3)
ry, rx = rect('collar'); v = (yy[ry, rx] - PATCH['collar'][1] - 3) / (PATCH['collar'][3] - 6); u = (xx[ry, rx] - PATCH['collar'][0] - 3) / (PATCH['collar'][2] - 6); thread = {}
if STY != 'tee': ll_ = np.interp(u, s / s[-1], LLEN); de_ = np.minimum((0.92 - v) / 0.64 * ll_, np.minimum(u, 1 - u) * s[-1] + 9 * (v < 0.26)); hgt[ry, rx] = stitch(de_, 0.006, 1.6) - 0.0003 * np.exp(-((de_ - 0.0045) / 0.0012) ** 2); thread['collar'] = 1 - 0.16 * np.exp(-((de_ - 0.0062) / 0.0011) ** 2) * (0.6 + 0.4 * np.sign(np.sin(u * s[-1] / 0.0024 * np.pi)))
if STY not in ('tee', 'khaki'): # the shade the collar's leaf and the tie throw on the shirt right beside them
    ti_, bc_ = raster(uv, tri, Wpx, Hpx); mm_ = (ti_ >= 0) & (pan >= 0) & (pan < 3); q3 = lerp(x, tri, ti_, bc_)[mm_]; ln_ = lambda a: np.concatenate([a[:-1] * (1 - f) + a[1:] * f for f in (0, 0.25, 0.5, 0.75)]); eg = np.concatenate([ln_(O), ln_(np.concatenate([F0[:1], S_[0]])), ln_(np.concatenate([F0[-1:], S_[-1]]))]); dc = cKDTree(eg).query(q3)[0]; dk = 1 - 0.42 * np.exp(-(np.maximum(dc - 0.005, 0) / 0.007))
    if CLOSED and not BOW: h_ = len(EDGE[1]) // 2; dt = cKDTree(np.concatenate([ln_(EDGE[1][:h_]), ln_(EDGE[1][h_:])])).query(q3)[0]; dk *= 1 - 0.38 * np.exp(-(np.maximum(dt - 0.004, 0) / 0.006))
    dark[mm_] *= dk
if STY == 'tee': ry, rx = rect('collar'); hgt[ry, rx] = 0.0003 * np.sin((xx[ry, rx]) * np.pi / 3)
if CLOSED and not BOW: # (silk: the gathers under the knot run on down the blade; the knot's last turn crosses it aslant)
    ry, rx = rect('tie'); v = (yy[ry, rx] - PATCH['tie'][1] - 3) / (PATCH['tie'][3] - 6) - 0.5; u = (xx[ry, rx] - PATCH['tie'][0] - 3) / (PATCH['tie'][2] - 6); hgt[ry, rx] = 0.0011 * np.exp(-(u / 0.16) ** 2) * (np.sin(v * 95 + 0.7) + 0.6 * np.sin(v * 160 + 2)); thread['tie'] = 1 + 0.10 * np.exp(-(u / 0.16) ** 2) * np.sin(v * 95 + 0.7)
    ry, rx = rect('knot'); v = (yy[ry, rx] - PATCH['knot'][1] - 3) / (PATCH['knot'][3] - 6); u = (xx[ry, rx] - PATCH['knot'][0] - 3) / (PATCH['knot'][2] - 6); dl = (u - 0.24) - 0.32 * (1 - v); hgt[ry, rx] = 0.0014 * sm(dl / 0.05 + 0.5) + 0.0005 * np.sin((u + 0.3 * v) * 17); thread['knot'] = 1 - 0.35 * np.exp(-((dl + 0.02) / 0.035) ** 2)
if BOW or ROLL: ry, rx = rect('brace'); hgt[ry, rx] = 0.0002 * np.sin(xx[ry, rx] * np.pi / 2.5); 
ry, rx = rect('belt'); v = (yy[ry, rx] - PATCH['belt'][1] - 3) / (PATCH['belt'][3] - 6); rng = np.random.default_rng(5); grain = ndimage.gaussian_filter(rng.normal(size=v.shape), 1.1) * 0.00025; hgt[ry, rx] = grain + stitch(abs(v - 0.5) * 0.036, 0.0145)
nm = with_height(nm, hgt, K); hexc = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255; col = np.zeros((Hpx, Wpx, 3)) + hexc(BASEC); A = fill(A, mm); A = np.where(A > 0, A, 1); col *= (np.clip(0.62 + 0.45 * A, 0, 1.05) * dark)[..., None]; rough = np.full((Hpx, Wpx), 0.86)
for n, c, r in (('collar', BASEC, 0.86), ('plain', BASEC, 0.86), ('cuff', BASEC, 0.86), ('tie', '#808080', 0.95), ('knot', '#808080', 0.95), ('brace', '#5a2a22' if BOW else '#4a3626', 0.9), ('belt', '#16120f', 0.62), ('metal', '#a98f52', 0.3), ('button', '#d8d0b8', 0.35)): ry, rx = rect(n); col[ry, rx] = hexc(c); rough[ry, rx] = r
for n, k_ in thread.items(): ry, rx = rect(n); col[ry, rx] *= k_[..., None]
lc, ln, lr = LEGS['maps']; C_ = np.concatenate([lc, col]); N_ = np.concatenate([ln, nm]); R_ = np.concatenate([lr, rough]); save_maps(KIT, C_, N_, R_)
# ---- all of it ----
lum = lambda c: c @ np.array([0.2126, 0.7152, 0.0722]); med = np.median(ao[used])
for p in parts:
    p['rest'] = unskin(idle, p['x'], p['sj'], p['sw'] / 255.); base = lum(hexc('#808080' if p['slot'] == 5 else BASEC)); v = np.clip(0.80 + 0.2 * p['vc'] / med, 0.6, 1.1) if p is parts[0] else np.clip(0.8 + 0.2 * p['vc'], 0.6, 1.1); p['vcol'] = np.repeat(np.clip(base * v * 255, 0, 255)[:, None], 3, 1).round()
UV = np.concatenate([p['uvp'] for p in parts]) / [2048, 2048] + [0, 0.5]
parts.append(dict(rest=unskin(idle, kp, kj, kw / 255.), tri=kt2, sj=kj, sw=kw, slot=LEGS['slot'], fab=LEGS['fab'], piece=1, role=0, hung=2 if TR else 1, vcol=LEGS['vcol'])); UV = np.concatenate([UV, LEGS['uv']])
g = o.meta['gmeta']; slum = list(g['slotLum']); slum[1] = lum(hexc(BASEC)); slum += [0.5] * (7 - len(slum)); slum[6] = lum(hexc(BASEC)) if STY != 'khaki' else 0.5; slum[2] = 110 / 255. if TR else slum[2]; meta = dict(id=KIT, kind='mh', source='own cut and drape (tools/characters/drape), ' + ('trousers too' if TR else 'trousers toigo_male_suit_tie_and_jacket'), licence='own work of this project; no outside asset' if TR else g['licence'].replace('CC0 (Namuhekam: namuhekam_male_polo_shirt); ', ''), tex=2048, maps=['c', 'n', 'r'], joints={}, slotLum=slum, pairs=[p[:2] for p in g['scales'][0]])
# the skin under it: well inside the cloth's edges
openv = np.concatenate([loop] + [E[k] for k in ('e3_cuff', 'e4_cuff')] + [E['e0_mid'][flat[E['e0_mid']][:, 1] > float(z['nd']) - float(z['opening']) - (0.01 if STY == 'khaki' else 0.03)]]); u = o.used; de = cKDTree(sewn[openv]).query(bodyS[u])[0]; dc, ic = cKDTree(sewn).query(bodyS[u]); dn = cKDTree(sewn[loop]).query(sewn)[0][ic]; do = cKDTree(sewn[openv[len(loop):]]).query(sewn)[0][ic]; inn = (dc < 0.06) & (do > (0.022 if STY == 'khaki' else 0.036)) & (dn > (0.018 if STY == 'khaki' else 0.008)); 
if STY not in ('khaki', 'tee'): # (inside a standing collar nobody sees the neck: on a thicker one it came through)
    ds, is_ = cKDTree(Tp).query(body[u]); inn |= (ds < 0.05) & (body[u][:, 1] < Tp[is_][:, 1] - (0.044 if CLOSED else 0.012)) & (CLOSED | (q_st[is_] > 0.45))
fr_n = (abs(body[u][:, 0] - N0[0][0]) < 0.03) & (body[u][:, 2] > c0[2]) & (body[u][:, 1] > N0[0][1] - 0.05); print('throat: hidden up to', round((body[u][fr_n & inn][:, 1].max() if (fr_n & inn).any() else 0) - N0[0][1], 3), 'collar top', round(Tp[0][1] - N0[0][1], 3), 'shown from', round(body[u][fr_n & ~inn][:, 1].min() - N0[0][1], 3))
oh = np.fromfile(f'{d}/kit_hide.u16', 'u2'); oh = oh[o.pos[oh][:, 1] < top - 0.04]
wr = abs(o.pos[oh][:, 0]) < 0.35; write_kit(tmp, o, meta, parts, UV, np.concatenate([u[inn], oh[wr]] + ([tp['hide']] if TR else []))); print('shirt', STY, len(parts[0]['tri']), 'extras', [len(p['tri']) for p in parts[1:]])
np.savez(f'{tmp}/look.npz', x=np.concatenate([p['x'] for p in parts[:-1]]), tri=np.concatenate([p['tri'] + b for p, b in zip(parts[:-1], np.cumsum([0] + [len(p['x']) for p in parts[:-2]]))]), top=top)
