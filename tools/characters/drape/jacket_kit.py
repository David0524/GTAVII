"""Nick's hung coat (jacket.py) as a kit: lapels, collar, pocket flaps, buttons, turned edges, reduced mesh, folds in the normal map, with
the shirt, tie and trousers of his old kit.  python jacket_kit.py <export dir> <drape.npz> <kit id> [coat triangles]"""
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0]); from finish import *
d, f, KIT = os.path.abspath(sys.argv[1]), sys.argv[2], sys.argv[3]; target = int(sys.argv[4]) if len(sys.argv) > 4 else 3800; o = Lead(d); z = np.load(f); tmp = f'{d}/kit'; os.makedirs(tmp, exist_ok=True); idle = o.M['idle']; E = {k: z[k] for k in z.files if k[0] == 'e'}
flat, tri, panel = z['flat'], z['tri'], z['panel']; hps, hem, wl, cuff, nx, sx, sy = (float(z[k]) for k in ('hps', 'hem', 'wl', 'cuff', 'nx', 'sx', 'sy')); GP, BP = z['G'], z['B']; from cuts import CUTS; cut = CUTS[str(z['cut'])]; HW, WW, ov = (float(z[k]) for k in ('HW', 'WW', 'ov')); SUIT = str(z['cut']) in ('suit', 'belly', 'pantsuit'); FAB = cut['fab']
ids = sew_ids(len(flat), z['seams']); x = together(z['x'], ids); sewn = together(z['sewn'], ids); body = skin(idle, o.pos, o.sj, o.sw); bodyS = skin(z['start'], o.pos, o.sj, o.sw)
unit = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12); sm = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1)); NJ = len(o.J); full = lambda j, w: sum(np.eye(NJ)[j[:, c]] * w[:, c][:, None] for c in range(4))
FD = float(os.environ.get('FD', 0.02)); ADD = float(os.environ.get('ADD', 1)); HEMGAP = float(os.environ.get('HEMGAP', 0.018)); GAP = float(os.environ.get('GAP', 0.022 if str(z['cut']) in ('belly', 'suit') else 0.007 if str(z['cut']) == 'pantsuit' else 0.014)); IT = int(os.environ.get('IT', 20)); LEG = float(os.environ.get('LEG', 0.5 if str(z['cut']) in ('belly', 'suit', 'pantsuit') else 1))
# ---- what is worn under it: the export's kit, its trousers a part of their own ----
full = lambda j, w: sum(np.eye(len(o.J))[j[:, c]] * w[:, c][:, None] for c in range(4))
KUV = np.fromfile(f'{d}/kit_uv.u16', 'u2').reshape(-1, 2) / 65535.; KFAB = np.fromfile(f'{d}/kit_fab.u8', 'u1'); KVC = np.fromfile(f'{d}/kit_vcol.u8', 'u1').reshape(-1, 3); UNDER = o.meta['gmeta']['id']
TR = os.environ.get('TROUSERS') # the hung trousers (trousers_kit.py); all pieces hung on the same export. Without: the old kit's own
CROP = dict(mh_nick_suit=(0.55, 0.47, 0.96, 1.0), mh_teddy_khaki=(0.0, 0.5, 1.0, 1.0)).get(UNDER, (0, 0, 1, 1)) # the part of the old kit's picture that is still worn, beside the trousers' own
def worn():
    """everything under the coat in one set of arrays; uv over the lower half of the kit's picture: with hung trousers they take its left half, the shirt and tie the right"""
    if TR:
        o.wear_trousers(TR); v, tp = o.kold, o.tr; m = len(tp['rest']); u0, v0, u1, v1 = CROP; a = (KUV[v] - [u0, v0]) / [u1 - u0, v1 - v0] * [0.5, 1] + [0.5, 0]; uv_ = np.concatenate([a, tp['uvp'] / [2048, 1024] * [0.5, 1]]); fab_ = np.concatenate([KFAB[v], np.full(m, FAB if SUIT else 1)]); vc_ = np.concatenate([KVC[v], np.repeat(np.clip(127.5 * np.clip(0.78 + 0.22 * tp['vc'], 0.6, 1.1), 0, 255)[:, None], 3, 1)])
    else: uv_, fab_, vc_ = KUV, KFAB, KVC
    keep = o.ktri[(o.kslot[o.ktri[:, 0]] != 3) & (abs(o.kpos[o.ktri[:, 0], 0]) < np.where(o.kslot[o.ktri[:, 0]] == 2, 0.4, 9))]
    return dict(x=skin(idle, o.kpos, o.ksj, o.ksw), tri=keep, w=full(o.ksj, o.ksw), slot=o.kslot, role=o.krole, uv=uv_, fab=fab_, vcol=vc_)
KU = worn(); kidle = KU['x']
SHIRTFOLD = 0. # (the height of the shirt collar's fold behind: the coat's collar ends a finger's width under it)
# ---- the shirt's collar on this neck: it was hung on another man's, and stood three centimetres clear of this one, up to the jaw ----
if SUIT and UNDER == 'mh_h_longshirt_tie' and not os.environ.get('OLDCOLLAR'):
    c_ = (KUV[o.kold] if TR else KUV) * 2048; ci = np.where((KU['slot'][:len(c_)] == 1) & (c_[:, 0] >= 8) & (c_[:, 0] <= 708) & (c_[:, 1] >= 1031) & (c_[:, 1] <= 1163))[0]; cv0 = (c_[ci][:, 1] - 1035) / 124; p = kidle[ci]; mid = p[cv0 < 0.1].mean(0)
    az = np.arctan2(p[:, 0] - mid[0], p[:, 2] - mid[2]); bnn = vnormals(body, o.tri); near_ = o.used[(abs(body[o.used][:, 1] - mid[1]) < 0.12) & (abs(body[o.used][:, 0] - mid[0]) < 0.12)]; _, i = cKDTree(body[near_]).query(p); off = ((p - body[near_][i]) * bnn[near_][i]).sum(1)
    def ring(m, val): # (a row's value round the neck, smooth)
        A, V = az[m], val[m]; T = np.linspace(-np.pi, np.pi, 73); w = np.exp(-(((T[:, None] - A + np.pi) % (2 * np.pi) - np.pi) / 0.16) ** 2) + 1e-9; return lambda t: np.interp(t, T, (w * V).sum(1) / w.sum(1))
    foot, fold, clear = ring(cv0 < 0.1, p[:, 1]), ring((cv0 > 0.22) & (cv0 < 0.3), p[:, 1]), ring((cv0 > 0.22) & (cv0 < 0.3), off); b_ = sm((abs(az) - 0.5) / 1.6)
    t = sm((p[:, 1] - foot(az)) / (fold(az) - foot(az))); drop = 0.004 + 0.007 * b_; pull = np.maximum(clear(az) - (0.008 + 0.006 * b_), 0); rad = (p - mid) * [1, 0, 1]; rad /= np.linalg.norm(rad, axis=1, keepdims=True)
    kidle[ci] = p - rad * (pull * t)[:, None] - np.array([0, 1., 0]) * (drop * t)[:, None]; SHIRTFOLD = float(fold(np.pi)) - 0.011; q_ = np.where(KU['slot'] == 5)[0]; y1 = float(fold(0.)) - 0.004 - 0.005; q_ = q_[kidle[q_][:, 1] > y1 - 0.02]; kidle[q_, 1] = y1 - 0.02 + (kidle[q_][:, 1] - y1 + 0.02) * 0.02 / max(kidle[q_][:, 1].max() - y1 + 0.02, 0.02) # (the knot's top ends under the fold)
    print('shirt collar drawn to the neck by up to', round((pull * t).max() * 1000), 'mm, lowered by up to', round((drop * t).max() * 1000), 'mm; its fold behind at', round(float(fold(np.pi)) - 0.011, 3))
if os.environ.get('NOCOLLAR'): # (a blouse of women_kit.py worn as a collarless shell: its collar's strip of the picture)
    c_ = KUV * 2048; isC = (KU['slot'] == 1) & (c_[:, 0] >= 8) & (c_[:, 0] <= 628) & (c_[:, 1] >= 1032) & (c_[:, 1] <= 1162); q_ = KU['tri']; KU['tri'] = q_[~isC[q_].all(1)]; print('collar left out', len(q_) - len(KU['tri']))
if SUIT: q_ = KU['tri']; KU['tri'] = q_[~(np.isin(KU['slot'][q_[:, 0]], (1, 5)) & (kidle[q_][:, :, 1].max(1) < hps + BP[1] - 0.012))] # (the shirt and the tie end behind the top button)
if SUIT: v_ = np.unique(KU['tri'][np.isin(KU['slot'][KU['tri'][:, 0]], (1, 5))]); lim = hps + BP[1] - 0.012; v_ = v_[kidle[v_][:, 1] < lim]; v_ = v_[abs(kidle[v_][:, 0] - body[o.used][:, 0].mean()) < 0.12]; kidle[v_, 1] = lim; kidle[v_, 2] -= 0.012 # (their long triangles ran on down past it: red slivers on Nick's belly)
ktri_, kslot_ = KU['tri'], KU['slot']
# ---- an even hem: no wing at the sides, no steps along it ----
kt0 = ktri_[np.isin(kslot_[ktri_[:, 0]], (2, 4))]; k0 = kidle; Pu, Nu = samples(np.concatenate([body, k0]), np.concatenate([o.tri[(o.sw * np.isin(o.sj, [o.ji[n] for n in o.ji if 'arm' in n or 'hand' in n or n[-4:-2] in ('01', '02', '03') and 'spine' not in n])).sum(1)[o.tri].max(1) < 0.2], kt0 + len(body)]), vnormals(np.concatenate([body, k0]), np.concatenate([o.tri, kt0 + len(body)])), 0.006)
if cut['zip'] is None:
    lowp = np.where((panel < 3) & (flat[:, 1] < hem + 0.22))[0]; cv = x[lowp]; out = cv - [body[:, 0][abs(body[:, 1] - (hps + hem)) < 0.05].mean(), 0, body[:, 2][abs(body[:, 1] - (hps + hem)) < 0.05].mean()]; out[:, 1] = 0; out = unit(out) if False else out / (np.linalg.norm(out, axis=1, keepdims=True) + 1e-9)
    i_ = cKDTree(Pu).query(cv)[1]; gap_ = ((cv - Pu[i_]) * out).sum(1); ramp = np.clip((hem + 0.22 - flat[lowp][:, 1]) / 0.15, 0, 1); mx = HEMGAP + 0.010 * ramp; pull = np.maximum(gap_ - mx, 0) * 0.85 * ramp * (not cut['long']) * ((1 - sm((out[:, 2] - 0.1) / 0.5)) if str(z['cut']) == 'belly' else 1); d_ = np.zeros((len(x), 1)); d_[lowp, 0] = pull; d_ = smooth(d_, tri, ids, 25)[lowp, 0]; x[lowp] -= out * d_[:, None]; print('hem drawn in by up to', round(d_.max() * 1000), 'mm')
    hv = np.concatenate([E['e2_hem'], E['e0_hem'], E['e1_hem']]); hv = hv[abs(flat[hv][:, 0]) > np.where(panel[hv] < 2, 0.11, 0)]; an = np.arctan2(x[hv][:, 0], x[hv][:, 2] - x[hv][:, 2].mean()); o_ = np.argsort(an); yy_ = ndimage.gaussian_filter1d(np.r_[x[hv][o_, 1]], 14, mode='nearest'); dy = np.zeros(len(hv)); dy[o_] = yy_ - x[hv][o_, 1]; dd_, j_ = cKDTree(x[hv][:, [0, 2]]).query(x[lowp][:, [0, 2]]); x[lowp, 1] += dy[j_] * np.clip(1 - (flat[lowp][:, 1] - hem) / 0.10, 0, 1); x = together(x, ids); print('hem levelled by up to', round(abs(dy).max() * 1000), 'mm')
if str(z['cut']) == 'belly': # (the lined fronts of a heavy man's coat fall plumb from the belly's fullest height; hung as cloth they tucked in under it and curled)
    PLG, PLA = np.zeros(len(x)), np.zeros(len(x), int); f3_ = np.c_[flat, np.zeros(len(flat))]; mx_ = body[o.used][:, 0].mean()
    for k in (0, 1):
        tk = tri[panel[tri[:, 0]] == k]; at_ = lambda q: (lambda T_, W_: (x[tk[T_]] * W_[:, :, None]).sum(1))(*closest(f3_, tk, np.c_[q, np.zeros(len(q))])[:2]); ys = np.linspace(hem + 0.16, wl + 0.06, 40); sg = 1 if k == 0 else -1
        yb = ys[at_(np.c_[np.full(40, 0.05 * sg), ys])[:, 2].argmax()]; v_ = np.where((panel == k) & (flat[:, 1] < yb))[0]; dn = yb - flat[v_][:, 1]; ap = at_(np.c_[flat[v_][:, 0], np.full(len(v_), yb)]); ou = (ap - [mx_, 0, body[o.used][:, 2].mean()]) * [1, 0, 1]; ou /= np.linalg.norm(ou, axis=1, keepdims=True)
        w_ = sm((ou[:, 2] - 0.25) / 0.45) * sm(dn / 0.05); tg_ = ap - np.array([0, 1., 0]) * dn[:, None] - ou * (0.10 * np.maximum(dn - 0.02, 0))[:, None]; tg_ -= ou * (0.0065 * sm((0.075 - abs(flat[v_][:, 0])) / 0.03) * (k == 1))[:, None]; x[v_] = x[v_] * (1 - w_[:, None]) + tg_ * w_[:, None]; row_ = np.where((panel == k) & (abs(flat[:, 1] - yb) < 0.012))[0]; PLG[v_] = w_; PLA[v_] = row_[abs(flat[v_][:, 0][:, None] - flat[row_][:, 0]).argmin(1)]; print('front', k, 'falls plumb from', round(hps + yb, 3), 'moved by up to', round(np.linalg.norm((tg_ - x[v_]) * w_[:, None], axis=1).max() * 1000), 'mm')
    x = together(x, ids)
x, LOCK = clean_edges(x, tri, ids, E, ('e0_hem', 'e2_hem', 'e1_hem'))
if SUIT: # (no point of the coat's lower part inside the trousers: one at the hem came through them at every step)
    Pt0, Nt0 = samples(kidle, kt0, vnormals(kidle, kt0), 0.004); Tt0 = cKDTree(Pt0); lo_ = np.where((panel < 3) & (flat[:, 1] < hem + 0.12))[0]; fade = 1 - sm((flat[lo_][:, 1] - hem - 0.05) / 0.07); x0_ = x.copy()
    for r_ in range(6): # (in soft rounds: point by point it dented the cloth)
        i_ = Tt0.query(x[lo_], k=12)[1]; n_ = unit(Nt0[i_].mean(1)); e_ = ((x[lo_] - Pt0[i_].mean(1)) * n_).sum(1); m_ = (e_ < 0.004) & (e_ > -0.03)
        d_ = np.zeros_like(x); d_[lo_[m_]] = ((0.005 - e_[m_]) * fade[m_])[:, None] * n_[m_]; x = together(x + smooth(d_, tri, ids, 14) * 1.3, ids)
    hv_ = np.concatenate([E['e2_hem'], E['e0_hem'], E['e1_hem']]); i_ = Tt0.query(x[hv_], k=12)[1]; n_ = unit(Nt0[i_].mean(1)); e_ = ((x[hv_] - Pt0[i_].mean(1)) * n_).sum(1); m_ = (e_ < 0.010) & (e_ > -0.03) & (abs(x[hv_][:, 0] - body[o.used][:, 0].mean()) > 0.10); d_ = np.zeros_like(x); d_[hv_[m_]] = (0.010 - e_[m_])[:, None] * n_[m_]; x = together(x + smooth(d_, tri, ids, 2), ids); print('hem points at the thighs', m_.sum(), 'by up to', round((0.010 - e_[m_]).max(initial=0) * 1000), 'mm') # (the hem itself a centimetre clear at the thighs: its turned-up edge lies inside it)
    print('coat put outside the trousers: up to', round(np.linalg.norm(x - x0_, axis=1).max() * 1000), 'mm')
# ---- weights ----
T, W, _ = closest(bodyS, o.tri, sewn); w = weights_at(o, T, W); far = [o.ji[n] for n in o.ji if any(s in n for s in ('lowerarm', 'hand', 'thumb', 'index', 'middle', 'ring', 'pinky', 'Head', 'jaw', 'eye'))]; tor = panel < 3; w[np.ix_(tor, far)] = 0
for s in 'lr': # (the skirts swing with the hips more than with the legs)
    a, b = o.ji[f'thigh_{s}'], o.ji[f'calf_{s}']; w[:, o.ji['pelvis']] += w[:, a] * (1 - LEG) + w[:, b] * (not cut['long']); w[:, a] = w[:, a] * LEG + w[:, b] * cut['long']; w[:, b] = 0
w /= w.sum(1, keepdims=True) + 1e-9; w = smooth(w, tri, ids, 40); w1 = smooth(w, tri, ids, IT); wb_ = w.copy(); th_ = [o.ji[f'thigh_{q}'] for q in 'lr']; wb_[:, o.ji['pelvis']] += wb_[:, th_].sum(1); wb_[:, th_] = 0; w1 = w1 * (1 - PLG[:, None]) + wb_[PLA] * PLG[:, None] if str(z['cut']) == 'belly' else w1; w = w * (1 - PLG[:, None]) + wb_[PLA] * PLG[:, None] if str(z['cut']) == 'belly' else w; # (what hangs from the belly moves with the belly: between two thighs' weights the front folded beside its edge)
a_ = sm((hps + wl - 0.03 - x[:, 1]) / 0.10)[:, None] * (panel < 3)[:, None]; w = w * (1 - a_) + w1 * a_; sj, sw = top4(w)
if SUIT: # the armhole's foot sits close, as a tailor cuts it: the cloth to spare there was squeezed out in a flap on a man whose arms hang otherwise than the one's it was hung on
    ft_ = np.unique(np.concatenate([E[k][[0, -1]] for k in ('e0_armf', 'e1_armf', 'e2_armb', 'e2_armb2') if k in E])); ft_ = ft_[x[ft_][:, 1] < hps - 0.12]; near_ = sm((0.095 - cKDTree(x[ft_]).query(x)[0]) / 0.06); m_ = np.where(near_ > 0)[0]; Pb_, Nb_ = samples(body, o.tri, vnormals(body, o.tri), 0.004); x0_ = x.copy()
    for _ in range(5):
        i_ = cKDTree(Pb_).query(x[m_])[1]; e_ = ((x[m_] - Pb_[i_]) * Nb_[i_]).sum(1); d_ = np.zeros_like(x); d_[m_] = (np.clip(e_, 0.004, 0.009) - e_)[:, None] * Nb_[i_] * near_[m_][:, None] * 0.7; x = together(x + smooth(d_, tri, ids, 3), ids); x = x + (smooth(x, tri, ids, 8) - x) * near_[:, None]
    print('the armholes\' feet drawn in by up to', round(np.linalg.norm(x - x0_, axis=1).max() * 1000), 'mm')
x = iron(x, tri, ids); nrm = seam_normals(x, tri, ids); nrm = unit(smooth(nrm, tri, ids, 2)); closed = not SUIT and not cut['open'] and cut['zip'] is None
if closed and ov > 0.018: # (the right front where the left lies over it: never seen, and it fought with the layer on top)
    q_ = flat[tri]; tri = tri[~((panel[tri[:, 0]] == 1) & (q_[:, :, 0].min(1) > -ov + 0.012) & (q_[:, :, 1].max(1) < BP[1] - 0.03) & (q_[:, :, 1].min(1) > (z['buttons'][:, 1].min() - 0.03 if cut['long'] else -9)))]
if closed and ov <= 0.018: m_ = (panel == 1) & (flat[:, 0] > -ov - 0.004) & (flat[:, 1] < BP[1] - 0.02); x[m_] -= nrm[m_] * 0.003; x = together(x, ids)
lowT = reduce(tmp, x, nrm, tri, target, lock=LOCK); used = np.unique(lowT); re = np.full(len(x), -1); re[used] = np.arange(len(used)); L = dict(x=x[used], tri=re[lowT]); L['ids'] = np.unique(ids[used], return_inverse=True)[1]; L['n'] = seam_normals(L['x'], L['tri'], L['ids'])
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
if not SUIT: # (packed by the pieces' own sizes)
    wF = flat[panel == 0][:, 0].max(); o0 = flat[panel == 0][:, 0].min(); wB = flat[panel == 2][:, 0].max(); wS = flat[panel == 3][:, 0].max(); g_ = 0.012; H_ = -flat[panel < 3][:, 1].min() + 0.02; x_ = g_ - o0; off = {0: (x_, 0)}; x_ += wF + g_ + wF; off[1] = (x_, 0); x_ += -o0 + g_ + wB; off[2] = (x_, 0); x_ += wB + g_ + wS; off[3] = (x_, -0.16); x_ += 2 * wS + g_; off[4] = (x_, -0.16); K = min(2040 / (x_ + wS + g_), (1024 - 150) / (H_ + 0.01)); TOPV = 1015 / K; print('pixels per metre', round(K))
uv_flat = lambda p, k: (p + np.array([off[int(i)] for i in np.atleast_1d(k)]) + [0, TOPV]) * K; uv = uv_flat(flat, panel); print('uv', uv.min(0), uv.max(0)); parts = []
PATCH = dict(lapel=(8, 8, 420, 130), collar=(440, 8, 620, 110), flap=(1070, 8, 160, 70), welt=(1240, 8, 110, 34), button=(1360, 8, 48, 48), plain=(1420, 8, 80, 40), shirt=(1510, 8, 60, 40), pocket=(1580, 8, 150, 130), belt=(8, 8, 0, 0))
if not SUIT: PATCH.update(belt=(1740, 8, 300, 40))
def patch(n, u, v): a = PATCH[n]; return np.stack([a[0] + 3 + np.asarray(u) * (a[2] - 6), a[1] + 3 + np.asarray(v) * (a[3] - 6)], -1).reshape(-1, 2)
def part(xp, t, uvp, src, slot=3, fab=FAB, vc=1.0, role=0): parts.append(dict(x=xp, tri=t, uvp=uvp, sj=sj[src], sw=sw[src], slot=slot, fab=fab, piece=0, role=role, hung=2, vc=np.broadcast_to(vc, len(xp)).astype(float)))
def grid(ns, nr): return np.array([t for i in range(ns - 1) for r in range(nr - 1) for t in ((i * nr + r, (i + 1) * nr + r, i * nr + r + 1), ((i + 1) * nr + r, (i + 1) * nr + r + 1, i * nr + r + 1))])
def facing(P, G, n): return G if (vnormals(P, G) * n).sum() > 0 else G[:, ::-1]
ao = shade(x, nrm, tri, [(body, o.tri)]); ao = smooth(together(ao[:, None], ids), tri, ids, 3)[:, 0]; print('open', np.percentile(ao, [5, 50, 95]).round(2)); part(L['x'], L['tri'], uv[used], used, vc=ao[used])
# ---- edges turned in: hem, fronts, cuffs ----
def turned_in(vs, back, depth):
    e = [v for v in vs if re[v] >= 0]; p = x[e]; n = nrm[e]; q = p + unit(back(p)) * depth; own_ = side_[panel[e[0]]]; j_ = skd[panel[e[0]]].query(q)[1]; r = np.stack([p, p - n * 0.003, own_[0][j_] - own_[1][j_] * 0.0045], 1).reshape(-1, 3); G = grid(len(e), 3); part(r, G, patch('plain', np.repeat(np.linspace(0, 1, len(e)), 3), np.tile([0, 0.2, 1], len(e))), np.repeat(e, 3), vc=np.tile([0.7, 0.55, 0.35], len(e)))
jp = lambda n: (idle[o.ji[n]] @ np.r_[o.J[o.ji[n]], 1])[:3]
for k, s in ((3, 'l'), (4, 'r')): turned_in(E[f'e{k}_cuff'], lambda p: jp(f'lowerarm_{s}') - p.mean(0) + 0 * p, 0.03)
turned_in(E['e2_hem'], lambda p: np.array([0, 1., 0]) + 0 * p, 0.03)
for k, s in ((0, 1), (1, -1)): turned_in(E[f'e{k}_hem'], lambda p: np.array([0, 1., 0]) + 0 * p, 0.03); None if closed and k == 1 else turned_in(E[f'e{k}_edge'], lambda p: np.array([s, 0.2, 0]) + 0 * p, 0.03)
# ---- lapels: the facing folded back over the chest along the roll line ----
LP = np.array(cut['LP'] or (0.1, -0.1)); roll = z['roll'][::-1]; (a_, b_) = cut['outer']; outer = bez(LP, a_, (b_[0], BP[1] + b_[1]), BP); LAPEL_EDGE = outer; NT = 22; us = np.array([0, 0.05, 0.3, 0.6, 0.85, 1.0, 0.9]); hs = np.array([0.0005, 0.0065, 0.0062, 0.0056, 0.0048, 0.0042, 0.0016])
Rr, Oo = resample(roll, NT - 1), resample(outer, NT - 1)
for k, s in ((0, 1), (1, -1)) if cut['LP'] else ():
    q = (Rr[:, None] * (1 - us[None, :, None]) + Oo[:, None] * us[None, :, None]); q = q * [s, 1]; tt = np.repeat(np.linspace(0, 1, NT), len(us)); hh = np.tile(hs, NT) * np.clip((1 - tt) * 8, 0.35, 1); P, n, src = surf(k, q.reshape(-1, 2), hh); G = facing(P, grid(NT, len(us)), n); part(P, G, patch('lapel', tt, np.tile([0, 0.05, 0.3, 0.6, 0.85, 0.98, 1], NT)), src, role=0, vc=np.tile([0.7, 1, 1, 1, 1, 0.95, 0.4], NT))
    e = Rr[[0]] * [s, 1]
# ---- collar ----
loop = np.concatenate([E['e0_neck'], E['e2_neck'][::-1][1:], E['e2_neck2'][::-1][1:], E['e1_neck'][::-1][1:] if np.linalg.norm(x[E['e1_neck'][0]] - x[E['e2_neck2'][0]]) > 0.03 else E['e1_neck'][1:]]); ls = np.r_[0, np.cumsum(np.linalg.norm(np.diff(x[loop], axis=0), axis=1))]; print('neckline', round(ls[-1], 3), 'largest step', round(np.diff(ls).max(), 4))
SUITC = CUTS['suit']['collar']; NS = 29; s = np.linspace(0, ls[-1], NS); at = lambda a: np.stack([np.interp(s, ls, a[loop][:, k]) for k in range(3)], 1); N0, Nn = at(x), unit(at(nrm)); half = ls[-1] / 2; lf = np.linalg.norm(np.diff(x[E['e0_neck']], axis=0), axis=1).sum(); m = np.minimum(s, ls[-1] - s); sd = np.where(s <= half, 1, -1); cl = cut['collar'] or SUITC; C0 = np.array(cl[0]); C1 = np.array([nx + cl[1][0], cl[1][1]]); C2 = np.array([0, -0.018 - cl[2]]); O = np.zeros((NS, 3))
for i in range(NS):
    if m[i] < lf: a = m[i] / lf; q = C0 * (1 - a) + C1 * a; k = 0 if sd[i] > 0 else 1
    else: a = (m[i] - lf) / (half - lf); q = np.array([C1[0] * np.cos(a * np.pi / 2), C1[1] + (C2[1] - C1[1]) * np.sin(a * np.pi / 2)]); k = 2
    O[i] = surf(k, [q * [sd[i], 1]], 0.0055)[0][0]
COLL = (C0, C1, C2); O[1:-1] = (O[:-2] + 2 * O[1:-1] + O[2:]) / 4; O = above(O, 0.0048); stand = 0.002 + cut['stand'] * sm(m / (lf * 1.25)) + (np.clip(SHIRTFOLD - 0.017 - N0[NS // 2, 1] - 0.002 - cut['stand'], -0.012, 0.016) * sm((m - lf * 0.7) / (half - lf) / 0.7) if SHIRTFOLD else 0); up = np.array([0, 1., 0]); Tp = N0 + up * stand[:, None]; print('coat collar behind at', round(Tp[NS // 2][1], 3)); mm_ = m > lf * 0.6; Tp[mm_] = offskin(Tp, *((0.011, 0.015) if SUIT and UNDER == 'mh_h_longshirt_tie' else (0.014, 0.019)))[mm_]; Tp[1:-1] = (Tp[:-2] + 2 * Tp[1:-1] + Tp[2:]) / 4; outw = unit((O - Tp) * [1, 0, 1]); F0 = Tp + up * 0.003 + outw * 0.004
rows = [N0 - Nn * 0.001, Tp, F0] + [above(F0 * (1 - t) + O * t + outw * 0.004 * np.sin(np.pi * t), 0.0052) for t in (0.25, 0.55, 0.8)] + [O, under(O - unit(O - F0) * 0.01, -0.0012)]; R = len(rows); P = np.stack(rows, 1).reshape(-1, 3); G = facing(P.reshape(NS, R, 3)[:, :].reshape(-1, 3), grid(NS, R), np.where(np.arange(NS * R)[:, None] % R == 4, Ns[kd.query(P)[1]], 0)); li = loop[np.clip(np.searchsorted(ls, s), 0, len(loop) - 1)]
lw_ = np.repeat(li, R).reshape(NS, R); trk_ = np.where(panel < 3)[0]; lw_[:, 4:] = trk_[cKDTree(x[trk_]).query(P.reshape(NS, R, 3)[:, 4:])[1]]; lw_ = lw_.ravel() # (its outer half moves with the cloth it lies on: with the neckline it stood off the shoulder as a point)
if cut['collar']: part(P, G, patch('collar', np.repeat(s / s[-1], R), np.tile([0, 0.33, 0.38, 0.5, 0.68, 0.85, 0.98, 1], NS)), lw_, vc=np.tile([0.4, 0.65, 1, 1, 1, 1, 0.95, 0.4], NS))
# ---- pockets ----
def slab(k, corner, name, nu, vs, h_): # corner: four flat corners (top-in, top-out, bottom-in, bottom-out)
    a, b, c, e = map(np.array, corner); u = np.linspace(0, 1, nu); q = np.array([[(a * (1 - i) + b * i) * (1 - v) + (c * (1 - i) + e * i) * v for v in vs] for i in u]); P, n, src = surf(k, q.reshape(-1, 2), np.tile(h_, nu)); part(P, facing(P, grid(nu, len(vs)), n), patch(name, np.repeat(u, len(vs)), 1 - np.tile(vs, nu)), src, vc=np.tile(np.where(np.array(h_) < 0.002, 0.5, 1), nu))
y0 = wl - 0.075
if cut['pockets'] == 'flap':
    for k, s_ in ((0, 1), (1, -1)): slab(k, [(s_ * 0.082, y0), (s_ * 0.218, y0 + 0.010), (s_ * 0.080, y0 - 0.052), (s_ * 0.220, y0 - 0.042)], 'flap', 7, [0, 0.12, 0.55, 1, 1.0], [0.0012, 0.0045, 0.005, 0.0046, 0.0008])
    slab(0, [(0.112, -0.222), (0.200, -0.208), (0.112, -0.244), (0.200, -0.230)], 'welt', 5, [0, 0.15, 0.85, 1], [0.0008, 0.004, 0.004, 0.0008])
elif cut['pockets'] == 'patch':
    yp = (hem + 0.075 + 0.155 if not cut['long'] else wl - 0.10); xp = min(0.075, HW - 0.2)
    for k, s_ in ((0, 1), (1, -1)): slab(k, [(s_ * xp, yp), (s_ * (xp + 0.135), yp + 0.006), (s_ * (xp + 0.004), yp - 0.15), (s_ * (xp + 0.133), yp - 0.146)], 'pocket', 7, [0, 0.03, 0.2, 0.4, 0.6, 0.8, 0.98, 1], [0.0006, 0.0044, 0.0044, 0.0044, 0.0044, 0.0044, 0.0042, 0.0006])
elif cut['pockets'] == 'slant':
    yp = wl - 0.05 if cut['long'] else hem + 0.19
    for k, s_ in ((0, 1), (1, -1)): slab(k, [(s_ * 0.118, yp), (s_ * 0.140, yp + 0.006), (s_ * 0.172, yp - 0.13), (s_ * 0.194, yp - 0.124)], 'welt', 6, [0, 0.06, 0.35, 0.65, 0.94, 1], [0.0006, 0.004, 0.004, 0.004, 0.004, 0.0006])
# ---- buttons ----
def disc(c, n, r, h, k=12): t = unit(np.cross(n, [0, 1., 0.1])); b = np.cross(n, t); a = np.arange(k) / k * 2 * np.pi; ring = np.cos(a)[:, None] * t + np.sin(a)[:, None] * b; P = np.concatenate([c + ring * r, c + ring * r * 0.9 + n * h, [c + n * h * 0.6]]); G = [q for i in range(k) for q in ((i, (i + 1) % k, k + i), ((i + 1) % k, k + (i + 1) % k, k + i), (k + i, k + (i + 1) % k, 2 * k))]; u = np.concatenate([np.c_[np.cos(a), np.sin(a)] * 0.48, np.c_[np.cos(a), np.sin(a)] * 0.42, [[0, 0]]]) + 0.5; return P, np.array(G), u
cwid = abs(flat[E['e3_cuff']][:, 0]).max(); spots = [(0, q, 0.0105, 0.0035) for q in z['buttons']] + [(k, (-(cwid - 0.016) , cuff + 0.028 + 0.017 * i), 0.0072, 0.0028) for k in (3, 4) for i in range(3) if cut['sleeve_buttons']]
for k, q, r, hh in spots: P0, n0, src = surf(k, [q], 0.0028); P, G, u = disc(P0[0], n0[0], r, hh, 12 if r > 0.01 else 8); G = facing(P, G, n0[0]); part(P, G, patch('button', u[:, 0], u[:, 1]), np.full(len(P), src[0]), slot=4, fab=5)
if cut['belt']: # (the coat's own belt, tied in at the waist, with a buckle)
    tk = panel[used][L['tri'][:, 0]] < 3; Pq, Nq = samples(L['x'], L['tri'][tk], L['n'], 0.005); yw = hps + wl - 0.012; bd = abs(Pq[:, 1] - yw) < 0.026; c1 = np.array([(Pq[bd][:, k].min() + Pq[bd][:, k].max()) / 2 for k in (0, 2)]); NB = 45; th = np.linspace(0, 2 * np.pi, NB); an = np.arctan2(Pq[bd][:, 0] - c1[0], Pq[bd][:, 2] - c1[1]) % (2 * np.pi); rd = np.hypot(Pq[bd][:, 0] - c1[0], Pq[bd][:, 2] - c1[1]); rr = np.array([np.percentile(rd[np.minimum(abs(an - a), 2 * np.pi - abs(an - a)) < 0.09], 92) for a in th]) + 0.003
    rr[1:-1] = (rr[:-2] + 2 * rr[1:-1] + rr[2:]) / 4; ringp = lambda r, y: np.stack([c1[0] + np.sin(th) * r, np.full(NB, y), c1[1] + np.cos(th) * r], 1); P = np.stack([ringp(rr - 0.007, yw - 0.023), ringp(rr, yw - 0.0215), ringp(rr + 0.0008, yw), ringp(rr, yw + 0.0215), ringp(rr - 0.007, yw + 0.023)], 1).reshape(-1, 3); G = facing(P, grid(NB, 5), np.repeat(np.stack([np.sin(th), th * 0, np.cos(th)], 1), 5, 0))
    near_ = used[np.where(panel[used] < 3)[0][cKDTree(x[used[panel[used] < 3]]).query(P)[1]]]; part(P, G, patch('belt', np.repeat(np.arange(NB) / (NB - 1), 5), np.tile([0, 0.08, 0.5, 0.92, 1], NB)), near_, vc=np.tile([0.5, 0.95, 1, 0.95, 0.5], NB))
    zf = c1[1] + rr[0] + 0.002; fr_ = [np.array([[c1[0] + 0.03 + sx_ * a, yw + sy_ * b, zf + (0.004 if l in (1, 2) else 0)] for sx_, sy_ in ((-1, -1), (1, -1), (1, 1), (-1, 1))]) for l, (a, b) in enumerate(((0.026, 0.03), (0.026, 0.03), (0.019, 0.022), (0.019, 0.022)))]; P = np.concatenate(fr_); G = np.array([t for l in range(3) for i in range(4) for t in ((l * 4 + i, l * 4 + (i + 1) % 4, l * 4 + 4 + i), (l * 4 + (i + 1) % 4, l * 4 + 4 + (i + 1) % 4, l * 4 + 4 + i))]); P = P[G].reshape(-1, 3); G = np.arange(len(P)).reshape(-1, 3)
    part(P, G, patch('button', 0.5 + 0.4 * np.cos(np.arange(len(P)) * 1.7), 0.5 + 0.4 * np.sin(np.arange(len(P)) * 1.7)), np.full(len(P), near_[2]), slot=4, fab=5)
# ---- the maps ----
uvl = uv[used]; ti, bc = raster(uv, tri, Wpx, Hpx); N = lerp(nrm, tri, ti, bc); mm = ti >= 0; N = fill(N, mm); A = fill(lerp(ao[:, None], tri, ti, bc)[..., 0], mm); Tn, Bn = tangents(L['x'], uvl, L['tri'], L['n']); t2, b2 = raster(uvl, L['tri'], Wpx, Hpx); m2 = t2 >= 0
n_, t_, b_ = (lerp(a, L['tri'], t2, b2) for a in (L['n'], Tn, Bn)); n_, t_, b_ = (a / (np.linalg.norm(a, axis=2, keepdims=True) + 1e-12) for a in (n_, t_, b_)); N /= np.linalg.norm(N, axis=2, keepdims=True) + 1e-12
nm = np.stack([(N * t_).sum(2), (N * b_).sum(2), (N * n_).sum(2)], 2); nm[~m2] = [0, 0, 1]; nm[..., 2] = np.maximum(nm[..., 2], 0.2); nm /= np.linalg.norm(nm, axis=2, keepdims=True)
yy, xx = np.mgrid[0:Hpx, 0:Wpx]; pan = np.full((Hpx, Wpx), -1); pan[mm] = panel[tri[ti[mm]][:, 0]]; hgt = np.zeros((Hpx, Wpx)); dark = np.ones((Hpx, Wpx)); step = lambda dd, a, hh: hh * sm((a - dd) / 0.002 + 0.5)
groove = lambda dd, a=0.0006, wd=0.0018: -a * np.exp(-(dd / wd) ** 2)
for k in range(5):
    mk = pan == k; q = np.stack([(xx[mk] + 0.5) / K, (yy[mk] + 0.5) / K - TOPV], 1) - off[k]; hh = np.zeros(len(q)); dk = np.ones(len(q)); C = lambda n: cKDTree(np.concatenate([np.linspace(a, b, 8, endpoint=False) for a, b in zip(flat[E[f'e{k}_{n}']][:-1], flat[E[f'e{k}_{n}']][1:])])).query(q)[0]
    for n in ((['sh', 'side', 'armf'] if k < 2 else ['sh', 'sh2', 'side', 'side2', 'armb', 'armb2']) if k < 3 else ['armf', 'armb', 'ub', 'uf']): dd = C(n); hh += groove(dd); dk *= 1 - 0.3 * np.exp(-(dd / 0.002) ** 2)
    if k > 2: dd = np.minimum(C('armf'), C('armb')); hh += 0.0022 * (cut['pad'] >= 0.01) * np.exp(-((dd - 0.008) / 0.006) ** 2) * (q[:, 1] > 0.03) # (the roped sleeve head)
    if k == 2 and cut['vent']: dd = abs(q[:, 0]); hh += groove(dd); vent = q[:, 1] < hem + 0.2; hh += np.where(vent, step(q[:, 0], 0.0, 0.0012) * sm((q[:, 0] + 0.05) / 0.045) * sm((hem + 0.2 - q[:, 1]) / 0.03), 0); dk *= np.where(vent, 1 - 0.45 * np.exp(-((q[:, 0] - 0.001) / 0.002) ** 2), 1 - 0.25 * np.exp(-(dd / 0.002) ** 2)) # (centre seam, the vent below it)
    if k < 2 and cut['dart']: dx = abs(abs(q[:, 0]) - 0.125 - 0.02 * (q[:, 1] - wl)); hh += groove(dx, 0.0004) * (q[:, 1] < -0.26) * (q[:, 1] > y0) # (the front dart)
    if cut['rib']: # (ribbed bands: hem, cuffs, a cardigan's front edge)
        rb = lambda m, u: m * (-0.0006 * (0.5 + 0.5 * np.cos(u * 2 * np.pi / 0.0055)) - 0.0004); lowb = sm((float((hem if k < 3 else cuff)) + cut['rib'] - q[:, 1]) / 0.002 + 0.5); hh += rb(lowb, q[:, 0])
        if k < 2 and cut['collar'] is None: de_ = np.minimum(C('edge'), np.minimum(C('roll'), C('neck'))); fb = sm((0.03 - de_) / 0.002 + 0.5) * (1 - lowb); hh += rb(fb, q[:, 1]); dk *= 1 - 0.25 * np.exp(-((de_ - 0.031) / 0.0018) ** 2)
        if k == 2 and cut['collar'] is None: de_ = np.minimum(C('neck'), C('neck2')); fb = sm((0.03 - de_) / 0.002 + 0.5); hh += rb(fb, q[:, 0]); dk *= 1 - 0.25 * np.exp(-((de_ - 0.031) / 0.0018) ** 2)
    if k < 2 and cut['zip'] is not None: dd = C('edge'); hh += groove(dd - 0.012, 0.0005, 0.0012) + 0.0005 * np.exp(-(dd / 0.003) ** 2) * (np.sin(q[:, 1] * 2 * np.pi / 0.0035) > 0); dk *= 1 - 0.3 * np.exp(-(dd / 0.003) ** 2)
    if k < 2 and closed and cut['collar']: hh += groove(C('edge') - 0.007, 0.0003, 0.001)
    if k < 3 and cut['LP'] and cut['collar']: C0, C1, C2 = COLL
    if k < 2 and cut['LP'] and cut['collar']: # (the shade right under the lapel's and the collar's edge: without it a dark coat had no lapels)
        ln = lambda *p: np.concatenate([np.linspace(a_1, b_1, 60) for a_1, b_1 in zip(p[:-1], p[1:])]); eg = np.concatenate([LAPEL_EDGE, ln(GP, LP), ln(GP * 0.4 + C0 * 0.6 - [0, 0.012], C0, C1)]); dd = cKDTree(eg).query(q * [1 if k == 0 else -1, 1])[0]; dk *= 1 - 0.5 * np.exp(-dd / 0.0035)
    if k == 2 and cut['collar'] and SUIT: dd = abs(np.linalg.norm((q - [0, C1[1]]) / [C1[0], C2[1] - C1[1]], axis=1) - 1) * abs(C2[1] - C1[1]); dk *= 1 - 0.4 * np.exp(-dd / 0.004) * (q[:, 1] < 0.01)
    hgt[mk] = hh; dark[mk] = dk
def rect(n): a = PATCH[n]; return slice(a[1] - 3, a[1] + a[3] + 3), slice(a[0] - 3, a[0] + a[2] + 3)
def uvof(n): ry, rx = rect(n); a = PATCH[n]; return ry, rx, (xx[ry, rx] - a[0] - 3) / (a[2] - 6), (yy[ry, rx] - a[1] - 3) / (a[3] - 6)
ry, rx, u, v = uvof('lapel'); hgt[ry, rx] = groove(abs(0.98 - v) * 0.1 - 0.006, 0.0003, 0.001) + groove(u * 0.36 - 0.002, 0.0008); 
dark[ry, rx] = np.minimum(dark[ry, rx], (1 - 0.55 * np.exp(-u * 0.36 / 0.0022)) * (1 - 0.35 * np.exp(-np.abs(1 - v) * 0.1 / 0.0012))) if SUIT else dark[ry, rx]
yb = 0.75; hgt[ry, rx] += groove(np.hypot((u - 0.09) * 0.36, np.maximum(abs(v - yb) * 0.1 - 0.009, 0)), 0.0006, 0.0012) * 1. # (the buttonhole)
ry, rx, u, v = uvof('collar'); hgt[ry, rx] = groove(abs(0.98 - v) * 0.08 - 0.006, 0.0003, 0.001); dark[ry, rx] = np.minimum(dark[ry, rx], 1 - 0.35 * np.exp(-np.abs(1 - v) * 0.08 / 0.0012)) if SUIT else dark[ry, rx]
ry, rx, u, v = uvof('flap'); hgt[ry, rx] = groove(np.minimum(np.minimum(u, 1 - u) * 0.138, v * 0.052) - 0.005, 0.0003, 0.001)
if not SUIT:
    ry, rx, u, v = uvof('pocket'); dd = np.minimum(np.minimum(u, 1 - u) * 0.133, v * 0.15); hgt[ry, rx] = groove(dd - 0.004, 0.0003, 0.001) + groove((1 - v) * 0.15 - 0.02, 0.0003, 0.001)
    ry, rx, u, v = uvof('belt'); hgt[ry, rx] = groove(np.minimum(v, 1 - v) * 0.046 - 0.005, 0.0003, 0.001)
ry, rx, u, v = uvof('button'); r_ = np.hypot(u - 0.5, v - 0.5) * 0.021; hgt[ry, rx] = -0.0006 * sm((0.0075 - r_) / 0.0015) - 0.0009 * sum(np.exp(-(np.hypot(u - 0.5 - a, v - 0.5 - b) * 0.021 / 0.0011) ** 2) for a in (-0.1, 0.1) for b in (-0.1, 0.1))
# (the suit's base: what the shader divides by, rbGarment.ts measureCloth; painted navy, every suit was drawn at 0.38 of its cloth)
nm = with_height(nm, hgt, K); hexc = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255; base = '#7f7f7f' if SUIT else '#9a9488'; col = np.zeros((Hpx, Wpx, 3)) + hexc(base); A = np.where(A > 0, A, 1); col *= (np.clip(0.8 + 0.22 * A, 0, 1.05) * dark)[..., None]; rough = np.full((Hpx, Wpx), 0.8)
for n, c, r in (('lapel', base, 0.8), ('collar', base, 0.8), ('flap', base, 0.8), ('welt', base, 0.8), ('plain', base, 0.8), ('button', '#1a1512', 0.35), ('shirt', '#e8e0cc', 0.85), ('pocket', base, 0.8), ('belt', base, 0.75)): ry, rx = rect(n); col[ry, rx] = hexc(c); rough[ry, rx] = r
old = lambda s: np.asarray(Image.open(f"{ROOT}/public/characters/rbg/{o.meta['gmeta']['id']}_{s}.webp").convert('RGB').resize((2048, 1024), Image.LANCZOS))[::-1] / 255.
def under_maps():
    """the lower half of the kit's picture (colour, normals, roughness; 1024 x 2048, v up): trousers and shirt"""
    big = lambda s: np.asarray(Image.open(f"{ROOT}/public/characters/rbg/{UNDER}_{s}.webp").convert('RGB').resize((2048, 2048), Image.LANCZOS))[::-1] / 255.
    a = [big('c'), big('n') * 2 - 1, big('r')]
    if UNDER == 'mh_nick_suit':
        s_ = lambda u0, v0, u1, v1: (slice(int(v0 * 2048), int(v1 * 2048)), slice(int(u0 * 2048), int(u1 * 2048))); q_ = s_(0.83, 0.72, 0.95, 1.0); a[1][q_] = a[1][q_] * [0.25, 0.25, 1]; a[2][q_] = 0.75 # (the tie glittered)
        for r_ in ((0, 0, 0.27, 0.99), (0.33, 0.77, 0.54, 0.83)): q_ = s_(*r_); a[1][q_] = np.stack([ndimage.gaussian_filter(a[1][..., c_][q_], (5, 9)) for c_ in range(3)], 2); a[2][q_] = 0.8 # (a suit is one cloth: no pinstripe on the old trousers)
    if not TR: return [m_.reshape(1024, 2, 2048, 3).mean(1) for m_ in a]
    u0, v0, u1, v1 = (int(c_ * 2048) for c_ in CROP); fit_ = lambda m_, lo_: np.stack([np.asarray(Image.fromarray(((m_[..., c_] - lo_) / (1 - lo_)).astype('f4')).resize((1024, 1024), Image.BOX if m_.shape[1] % 1024 == 0 else Image.LANCZOS)) * (1 - lo_) + lo_ for c_ in range(3)], 2)
    t_ = [np.repeat(o.tr['light'][..., None], 3, 2) * 0.43, o.tr['nmap'], np.repeat(np.full_like(o.tr['rough'], 0.8 if SUIT else 0.82)[..., None], 3, 2)]
    return [np.concatenate([fit_(b_, l_), fit_(a_[v0:v1, u0:u1], l_)], 1) for a_, b_, l_ in zip(a, t_, (0., -1., 0.))]
oc, on, orr = under_maps(); on /= np.linalg.norm(on, axis=2, keepdims=True) + 1e-9; save_maps(KIT, np.concatenate([oc, col]), np.concatenate([on, nm]), np.concatenate([orr[..., 1], rough]))
# ---- the shirt, tie and trousers under it ----
from mathutils.bvhtree import BVHTree
allx = np.concatenate([p['x'] for p in parts]); allt = np.concatenate([p['tri'] + b for p, b in zip(parts, np.cumsum([0] + [len(p['x']) for p in parts[:-1]]))]); ltor = L['tri'][Lp_ < 3]; bv = BVHTree.FromPolygons(L['x'].tolist(), ltor.tolist()); # (the body of the coat: a sleeve hanging beside the hip is no cover)
hemv = np.concatenate([E[f'e{k}_hem'] for k in (0, 1, 2)]); dh = cKDTree(x[hemv])
def coat_at(h): t_ = ltor[h[2]]; a_, b_, c_ = L['x'][t_]; M_ = np.linalg.lstsq(np.stack([b_ - a_, c_ - a_], 1), np.array(h[0]) - a_, rcond=None)[0]; m_ = np.clip([1 - M_.sum(), *M_], 0, 1); m_ /= m_.sum(); v_ = used[t_]; return (full(sj[v_], sw[v_] / 255.) * m_[:, None]).sum(0)
opens = np.concatenate([loop] + [E[f'e{k}_{n}'] for k in (0, 1) for n in ('roll', 'edge', 'hem')] + [E['e2_hem'], E['e3_cuff'], E['e4_cuff']]); do = cKDTree(x[opens])
arms_ = [o.ji[n] for n in o.ji if any(s in n for s in ('arm', 'hand', 'thumb', 'index', 'middle', 'ring', 'pinky'))]; kaw = KU['w'][:, arms_].sum(1)
kt = ktri_[~(np.isin(kslot_[ktri_[:, 0]], (1, 4)) & (kaw[ktri_].max(1) > np.where(kidle[ktri_][:, :, 1].min(1) > hps - 0.22, 0.62, 0.3)))]; kv = np.unique(kt); kn = vnormals(kidle, kt); cov = np.zeros(len(kidle)); W2 = KU['w'].copy()
BIB = UNDER == 'mh_nick_suit'
mid_ = o.used[(abs(body[o.used][:, 0]) < 0.035) & (body[o.used][:, 2] > jp('spine_03')[2] + 0.02)]; tw = full(o.sj[mid_], o.sw[mid_]); tw[:, [o.ji[n] for n in o.ji if 'clav' in n or 'arm' in n or 'Head' in n or 'jaw' in n]] = 0; tw /= tw.sum(1, keepdims=True) + 1e-9; ty = body[mid_][:, 1]
dl = cKDTree(x[loop]); LW = full(sj[loop], sw[loop] / 255.)
def collar_w(p): d_, i_ = dl.query(p, k=12); g_ = 1 / (d_ + 0.004) ** 2; return (LW[i_] * g_[:, None]).sum(0) / g_.sum() # (the shirt's collar goes with the coat's neckline, whole: turned head, shrugged shoulders, arms forward)
def shirt_front(p, w0, h):
    """the shirt front, its filling and the tie move as one with the breastbone, not with the collarbones (aiming tore the front); well under the coat with the coat; at the throat with the neck"""
    k_ = np.exp(-((ty - p[1]) / 0.025) ** 2) + 1e-9; w_ = (tw * k_[:, None]).sum(0) / k_.sum(); a = sm((p[1] - (hps - 0.075)) / 0.05); w_ = w_ * (1 - a) + w0 * a
    if h is not None and h[0] is not None: b = sm(do.query(np.array(h[0]))[0] / 0.014); w_ = w_ * (1 - b) + coat_at(h) * b
    return w_
behind = lambda p: float((1 - sm((p[1] - (hps + BP[1] - 0.012)) / 0.045)) * (1 - sm((abs(p[0]) - 0.10) / 0.05))) if SUIT else 0. # (the front only: at the sides the ray out meets the sleeve, and the shirt swung with the arm) (down behind the top button shirt and tie go with the coat, however near its edge: on their own they came out over it)
for v in kv:
    h = bv.ray_cast((kidle[v] - kn[v] * 0.02).tolist(), kn[v].tolist(), 0.17 if str(z['cut']) == 'belly' else 0.09) # (it hangs off a belly clear of the trousers)
    if h[0] is None and kslot_[v] == 2: # (just below the hem: the thigh lifts it there when he sits)
        dd, i = dh.query(kidle[v]); a = float(sm(1 - dd / 0.05)); W2[v] = W2[v] * (1 - a) + full(sj[[hemv[i]]], sw[[hemv[i]]] / 255.)[0] * a
    if BIB and kslot_[v] in (1, 5): W2[v] = shirt_front(kidle[v], W2[v], h if kslot_[v] == 1 else None); cov[v] = do.query(np.array(h[0]))[0] if h[0] is not None and kslot_[v] == 1 and kidle[v][1] < hps - 0.06 else 0; continue
    if not BIB and kslot_[v] == 1 and (h[0] is None or kidle[v][1] > hps - 0.06): # (the shirt beside the coat's edge goes with the edge: arms forward, it came out over it in tatters)
        dd, i = do.query(kidle[v]); a = float(sm(1 - (dd - 0.012) / 0.05)); w_ = W2[v] * (1 - a) + full(sj[[opens[i]]], sw[[opens[i]]] / 255.)[0] * a; a = float(sm((kidle[v][1] - (hps - 0.085)) / 0.05)); W2[v] = w_ * (1 - a) + collar_w(kidle[v]) * a; cov[v] = do.query(np.array(h[0]))[0] if h[0] is not None else 0; continue
    if kslot_[v] == 5 and h[0] is not None and SUIT: # (the tie goes under the buttoned front, and there with it: on its own weights it came through the belly at every step)
        dd = do.query(np.array(h[0]))[0]; cov[v] = dd; a = max(sm((dd - 0.006) / 0.03), behind(kidle[v])); W2[v] = W2[v] * (1 - a) + coat_at(h) * a; continue
    if h[0] is None or kslot_[v] == 5 or (kslot_[v] == 1 and kidle[v][1] > hps - 0.06): continue
    dd = do.query(np.array(h[0]))[0]; cov[v] = dd; a = max(sm(dd / FD + ADD), behind(kidle[v]) if kslot_[v] == 1 else 0); W2[v] = W2[v] * (1 - a) + coat_at(h) * a
# (the shirt's chest is kept further in than the rest: seen aslant past the lapel it had holes)
W2 /= W2.sum(1, keepdims=True); kt = kt[~(cov[kt] > np.where(np.isin(kslot_[kt[:, 0]], (2, 4)), 0.26 if str(z['cut']) == 'pantsuit' else 0.13 if cut['open'] or cut['rib'] else 0.075, np.where(kidle[kt][:, :, 1].min(1) > hps - 0.30, 0.13, 0.06))[:, None]).all(1)]; 
if SUIT: sd_ = (kslot_ == 1) & (kidle[:, 1] < hps - 0.18) & (abs(kidle[:, 0] - body[o.used][:, 0].mean()) > 0.15); print('shirt left out at the sides', sd_[kt].any(1).sum()); kt = kt[~sd_[kt].any(1)] # (a buttoned coat never shows it there: under the arms it came out white)
if os.environ.get('NOCOLLAR'): # (the coat was hung without the shell, which stands out of it where it is fuller: only what shows in the opening stays, and a hand's breadth under the edge)
    Tq, Wq, _ = closest(x, tri[panel[tri[:, 0]] < 3], kidle); tq = tri[panel[tri[:, 0]] < 3][Tq]; on_ = (x[tq] * Wq[:, :, None]).sum(1); nn_ = (nrm[tq] * Wq[:, :, None]).sum(1); far2 = do.query(on_)[0]; near2 = np.linalg.norm(on_ - kidle, axis=1) < 0.05
    sd_ = (kslot_ == 1) & near2 & (far2 > 0.07); n0_ = len(kt); kt = kt[~sd_[kt].any(1)]; print('shell under the coat left out', n0_ - len(kt))
    m_ = (kslot_ == 1) & near2 & (far2 > 0.004); e_ = ((kidle - on_) * nn_).sum(1); g_ = 0.007 * sm(far2 / 0.02); p_ = m_ & (e_ > -g_); kidle[p_] -= ((e_ + g_)[:, None] * nn_)[p_]
kv = np.unique(kt); kr = np.full(len(kidle), -1); kr[kv] = np.arange(len(kv)); kj, kw = top4(W2[kv]); kx = kidle[kv].copy()
inside_ = cov[kv] > 0.004 # (a covered point sits at least 4 mm under the coat)
Pt_ = np.concatenate([side_[k][0] for k in range(3)]); Nt_ = np.concatenate([side_[k][1] for k in range(3)]); far_, i = cKDTree(Pt_).query(kx); dd = ((kx - Pt_[i]) * Nt_[i]).sum(1); gap = np.where(kslot_[kv] == 2, GAP, np.where(kidle[kv][:, 1] > hps - 0.06, 0.004, 0.010)) * sm((cov[kv] + 0.005) / 0.02); mv = inside_ & (dd > -gap) & (dd < 0.03) & ((far_ < 0.03) & (abs(kidle[kv][:, 0]) > 0.075) | (kslot_[kv] != 1) | (kidle[kv][:, 1] < hps - 0.12)); # (the collar's front beside the open lapel is not under it)
kx[mv] -= ((dd + gap)[:, None] * Nt_[i])[mv]; print('pulled in', mv.sum())
kuv, kfab, kvc = KU['uv'], KU['fab'], KU['vcol']
# the shirt's cuffs, a finger's breadth out of the sleeves
for k, s in ((3, 'l'), (4, 'r')) if cut['shirt_cuffs'] else ():
    e = E[f'e{k}_cuff'][:-1][::3]; p = x[e]; c_ = p.mean(0); ax = unit(jp(f'hand_{s}') - jp(f'lowerarm_{s}')); r_ = p - c_; r_ -= (r_ @ ax)[:, None] * ax; p0 = c_ + r_ * 0.86; al = ((p - c_) @ ax)[:, None] * ax
    rr = [under(p - ax * 0.018, 0.011) if a < -0.03 else offskin(p0 + al + ax * a, 0.0045 + b, 0.03) for a, b in ((-0.035, 0.001), (0.004, 0.001), (0.0135, 0.001), (0.0145, 0), (0.0145, -0.0015), (-0.005, -0.002))]; ne = len(e); P = np.stack([np.concatenate([q_, q_[:1]]) for q_ in rr], 1).reshape(-1, 3); G = facing(P, grid(ne + 1, len(rr)), np.repeat(np.concatenate([r_, r_[:1]]), len(rr), 0) * np.where(np.arange(len(P)) % len(rr) < 3, 1, 0)[:, None]); src = np.repeat(np.r_[e, e[:1]], len(rr))
    part(P, G, patch('shirt', np.repeat(np.linspace(0, 1, ne + 1), len(rr)), np.tile(np.linspace(0, 1, len(rr)), ne + 1)), src, slot=1, fab=3, vc=np.tile([0.5, 0.9, 1, 1, 0.8, 0.4], ne + 1))
# the shirt's own front beside the old bib (its edge showed skin beside the lapels)
chest_ = np.zeros(0, int); mk = np.zeros(len(o.tri), bool); fv = np.zeros(0, int); FILL = UNDER == 'mh_nick_suit'
if FILL:
    bn = vnormals(body, o.tri); q = body[o.tri]; mk = (abs(q[:, :, 0]) < 0.115).all(1) & (q[:, :, 1] > hps + BP[1] - 0.05).all(1) & (q[:, :, 1] < jp('neck_01')[1] - 0.012).all(1) & (bn[o.tri][:, :, 2] > 0.1).all(1); ft = o.tri[mk]; fv = np.unique(ft); fr = np.full(len(body), -1); fr[fv] = np.arange(len(fv)); fx = body[fv] + bn[fv] * 0.0045
    bib = np.unique(kt[kslot_[kt[:, 0]] == 1]); kb2 = cKDTree(kidle[bib]); dd, i = kb2.query(fx); nn = kn[bib[i]]; e_ = ((fx - kidle[bib[i]]) * nn).sum(1); mv = (dd < 0.02) & (e_ > -0.003); fx[mv] -= ((e_ + 0.003)[:, None] * nn)[mv]; i = kd.query(fx)[1]; e_ = ((fx - Ps[i]) * Ns[i]).sum(1); deep = 0.004 + 0.008 * sm(do.query(Ps[i])[0] / 0.03); mv = (e_ > -deep) & (np.linalg.norm(fx - Ps[i], axis=1) < 0.016); fx[mv] -= ((e_ + deep)[:, None] * Ns[i])[mv]
    part(fx, fr[ft], patch('shirt', (fx[:, 0] + 0.16) / 0.32, (fx[:, 1] - hps - BP[1] + 0.06) / (0.5)), np.zeros(len(fv), int), slot=1, fab=3); fw = full(o.sj[fv], o.sw[fv])
    for j, v in enumerate(fv):
        h = bv.ray_cast((fx[j] - bn[v] * 0.02).tolist(), bn[v].tolist(), 0.09)
        fw[j] = shirt_front(fx[j], fw[j], h)
    parts[-1]['sj'], parts[-1]['sw'] = top4(fw)
lum = lambda c: c @ np.array([0.2126, 0.7152, 0.0722]); med = np.median(ao[used]); g = o.meta['gmeta']; slum = list(g['slotLum']); bl = 0.5; slum[3] = bl
for p in parts: p['rest'] = unskin(idle, p['x'], p['sj'], p['sw'] / 255.); v = np.clip(0.78 + 0.22 * p['vc'] / (med if p is parts[0] else 1), 0.6, 1.1); p['vcol'] = np.repeat(np.clip((bl if p['slot'] != 1 else slum[1]) * v * 255, 0, 255)[:, None], 3, 1).round()
UV = np.concatenate([np.concatenate([p['uvp'] for p in parts]) / [2048, 2048] + [0, 0.5], kuv[kv] * [1, 0.5]])
KV = kvc[kv].copy()
if TR: slum[2] = 0.5
elif UNDER == 'mh_nick_suit': m_ = kslot_[kv] == 2; KV[m_] = np.clip(slum[2] * 0.97 * 255, 0, 255).round().astype(np.uint8)
parts.append(dict(rest=unskin(idle, kx, kj, kw / 255.), tri=kr[kt], sj=kj, sw=kw, slot=kslot_[kv], fab=kfab[kv], piece=1, role=np.where(KU['role'][kv] == 1, 0, KU['role'][kv]), hung=np.where((kslot_[kv] == 2) & (cov[kv] > 0.012), 3, 2) if TR and cut['long'] else 2 if TR else 1, vcol=KV))
meta = dict(id=KIT, kind='mh', source='own cut and drape (tools/characters/drape), shirt front and tie toigo_male_suit_3' if FILL and TR else 'own cut and drape (tools/characters/drape), shirt, tie and trousers toigo_male_suit_3' if FILL else 'own cut and drape (tools/characters/drape)', licence=g['licence'], tex=2048, maps=['c', 'n', 'r'], joints={}, slotLum=slum, pairs=[p[:2] for p in (g['scales'][0] if np.ndim(g['scales'][0][0]) else g['scales'])])
aw_ = full(o.sj, o.sw)[:, arms_].sum(1)
openv = np.concatenate([loop, E['e0_roll'], E['e1_roll'], E['e3_cuff'], E['e4_cuff']]); u = o.used; dc, ic = cKDTree(sewn).query(bodyS[u]); cv_ = cKDTree(sewn[np.concatenate([E['e3_cuff'], E['e4_cuff']])]).query(sewn)[0][ic]; inn = (dc < 0.06) & (cKDTree(sewn[openv]).query(sewn)[0][ic] > 0.03) & (cv_ > (0.07 if cut["shirt_cuffs"] else 0.075)); oh = np.fromfile(f'{d}/kit_hide.u16', 'u2'); out_ = np.unique(o.tri[~mk]); chest_ = np.setdiff1d(fv, out_) if FILL else fv; nv = np.unique(ktri_[kslot_[ktri_[:, 0]] == 1]); nv = nv[kidle[nv][:, 1] > hps - 0.03]; cN = kidle[nv]; az = np.arctan2(cN[:, 0], cN[:, 2] - jp('neck_01')[2]); bz = np.arctan2(body[u][:, 0], body[u][:, 2] - jp('neck_01')[2]); nh = []
for i_, v_ in enumerate(u): # (the neck behind the shirt's collar: a thicker neck than this one came through it)
    if not (hps - 0.06 < body[v_][1] < hps + 0.09) or abs(body[v_][0]) > 0.10: continue
    m_ = abs((az - bz[i_] + np.pi) % (2 * np.pi) - np.pi) < 0.16
    if m_.sum() > 2 and cN[m_][:, 1].max() - 0.044 > body[v_][1] and np.linalg.norm(cN - body[v_], axis=1).min() < 0.03: nh.append(v_)
st = np.concatenate([ktri_[kslot_[ktri_[:, 0]] == 1]]); bs = BVHTree.FromPolygons(kidle.tolist(), st.tolist()); bN = vnormals(body, o.tri) # (skin with the shirt over it, at the spot and 1 cm to every side)
throat = [v_ for i_, v_ in enumerate(u) if body[v_][1] > cN[abs(az - bz[i_]) < 0.2][:, 1].max(initial=0) - 0.044 and body[v_][1] > hps - 0.09] # (one looks down between the collar and the throat: that skin stays)
def shirted(p, n):
    t1 = np.cross(n, [0, 1, 0.01]); t1 /= np.linalg.norm(t1) + 1e-9; t2 = np.cross(n, t1); return all((lambda h_: h_[0] is not None)(bs.ray_cast((p + a_ * t1 + b_ * t2 - n * 0.012).tolist(), n.tolist(), 0.045)) for a_, b_ in ((0, 0), (0.01, 0), (-0.01, 0), (0, 0.01), (0, -0.01)))
und = [v_ for v_ in u if aw_[v_] < 0.3 and v_ not in throat and hps + BP[1] - 0.2 < body[v_][1] < hps + 0.06 and shirted(body[v_], bN[v_])]; print('skin under the shirt', len(und))
fr_ = lambda v: (lambda b: round(float(b[(abs(b[:, 0]) < 0.03) & (b[:, 2] > jp('neck_01')[2])][:, 1].max(initial=0)), 3))(body[np.asarray(v, int)]); print('throat skin hidden up to: under the shirt', fr_(und), 'coat', fr_(u[inn]), 'old', fr_(oh), 'neck', fr_(nh), 'chest', fr_(chest_), 'collar', round(float(cN[(abs(cN[:, 0]) < 0.02) & (cN[:, 2] > jp('neck_01')[2])][:, 1].max(initial=0)), 3))
hid = np.concatenate([np.array(und, int), u[inn], oh, chest_, np.array(nh, int)] + ([o.tr['hide']] if TR else [])); hid = np.setdiff1d(hid, u[(aw_[u] > 0.5) & (cv_ < 0.085)]) if SUIT else hid; print('neck hidden', len(nh)); 
write_kit(tmp, o, meta, parts, UV, hid); print('coat', len(parts[0]['tri']), 'extras', sum(len(p['tri']) for p in parts[1:-1]), 'under', len(kt)); np.savez(f'{tmp}/look.npz', x=np.concatenate([p['x'] for p in parts[:-2]]), tri=allt, top=float(z['top']))
