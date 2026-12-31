"""Women's clothes cut flat and hung: blouse (tucked into slacks or a skirt), skirt, shirtwaist dress, shift. The fronts have a bust dart, so
the cloth falls from the bust instead of clinging under it or standing off as a tent.
Over a finished kit (the export made with --kit <that kit>): cardigan, coat, jacket, smock.
  python women.py <export dir> <out.npz> <blouse|skirt|shirtwaist|shift|cardigan|coat|jacket|smock> [edge length, mm] [--sleeve long|short|cap] [--over skirt.npz]"""
import sys, time; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from common import *; from cloth import Cloth
from scipy.spatial import cKDTree, ConvexHull
A = [a for a in sys.argv[1:]]; opt = lambda k, d=None: A[A.index('--' + k) + 1] if '--' + k in A else d
d, out, what = A[:3]; h = float(A[3]) / 1000 if len(A) > 3 and A[3][0].isdigit() else 0.012; o = Lead(d); J, ji = o.J, o.ji; idle = o.M['idle']
arm = np.isin(o.sj, [ji[n] for n in ji if any(s in n for s in ('arm', 'hand', 'thumb', 'index', 'middle', 'ring', 'pinky'))]); aw = (arm * o.sw).sum(1)
def girth(y): p = o.pos[o.used]; return ConvexHull(p[(abs(p[:, 1] - y) < 0.012) & (aw[o.used] < 0.3)][:, [0, 2]]).area
nk, ua, el, ha = (J[ji[n]] for n in ('neck_01', 'upperarm_l', 'lowerarm_l', 'hand_l')); hps = nk[1] + 0.018; ys = np.arange(ua[1] - 0.16, ua[1] - 0.05, 0.01); gs = [girth(y) for y in ys]; bust, by = max(gs), ys[int(np.argmax(gs))] - hps
yw = np.arange(J[ji['spine_01']][1] + 0.06, J[ji['spine_03']][1] + 0.02, 0.01); gw = [girth(y) for y in yw]; WAIST = yw[int(np.argmin(gw))] - 0.022; hy = J[ji['thigh_l']][1] - 0.04; hip = max(girth(y) for y in np.arange(hy - 0.04, hy + 0.05, 0.01)); waist = girth(WAIST); knee = J[ji['calf_l']][1]
print('bust', round(bust, 3), 'at', round(hps + by, 3), 'waist', round(waist, 3), 'at', round(WAIST, 3), 'hip', round(hip, 3), 'at', round(hy, 3), 'knee', round(knee, 3))
P, T, PN, X, E = [], [], [], [], []; base = 0; cnt = {}; S = []; n_ = lambda c: max(2, round(length(c) / h)); mir = lambda c: c[::-1] * [-1, 1]; sew = lambda a, b: S.extend(zip(a, b)); cat = lambda *c: np.concatenate([c[0]] + [k[1:] for k in c[1:]])
start = o.turned({'upperarm_l': [0, 0, 32], 'upperarm_r': [0, 0, -32]})
def add(curves, place, k, out_):
    """out_: which way the piece's outside faces when laid out, per point (n x 3) or one vector"""
    global base
    p, t, e = piece(curves, h, cnt); x = place(p); q = x[t]; nr = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]); r = out_(q.mean(1)) if callable(out_) else np.array(out_, float); sg = np.sign((nr * r).sum()); P.append(p); T.append((t if sg > 0 else t[:, ::-1]) + base); PN.append(np.full(len(p), k)); X.append(x); E.append({a: v + base for a, v in e.items()}); base += len(p); return len(E) - 1
def torso(z, y0=None):
    y0 = hps + 0.012 if y0 is None else y0
    def f(p): r = np.clip(abs(p[:, 0]) / 0.25, 0, 1.1); return np.c_[p[:, 0], y0 + p[:, 1], z * (1 - 0.35 * r ** 2) + 0.012]
    return f
OUT = what in ('cardigan', 'coat', 'jacket', 'smock')
Z = o.pos[o.used][aw[o.used] < 0.2][:, 2]; ZF, ZB = Z.max() + 0.035, Z.min() - 0.03
if OUT: ZF, ZB = max(ZF, o.kpos[:, 2].max() + 0.04), min(ZB, o.kpos[:, 2].min() - 0.04) # (outside the skirt she wears)
def tube(side, front):
    """an outer garment's piece laid round her as a tube, its side seams all but closed (flat in front and behind, a long coat wound itself round her)"""
    def f(p): w = np.interp(-p[:, 1], -side[:, 1], side[:, 0]); th = p[:, 0] / w * np.pi / 2; R = 2 * w / np.pi; cz = 0.045 - 0.02 * np.clip(-p[:, 1] - 0.3, 0, 0.5); return np.c_[1.14 * R * np.sin(th), hps + 0.014 + p[:, 1], cz + (1 if front else -1) * 0.88 * R * np.cos(th)]
    return f
# ---- the bodice ----
dress = what in ('shirtwaist', 'shift'); jewel = what == 'shift'; sleeve = opt('sleeve', 'long' if OUT else 'short' if dress else 'long'); wl = WAIST - hps; hemY = {'coat': knee - 0.085, 'smock': knee + 0.02, 'jacket': hy - float(opt('hem', 0.115)), 'cardigan': hy - 0.03}.get(what, knee - (0.0 if jewel else 0.05)); nx, sx, sy, ah = (0.080, ua[0] + 0.010, 0.046, ua[1] - hps - 0.098) if OUT else (0.070, ua[0] + 0.006, 0.046, ua[1] - hps - 0.075)
D = 0.032; EB = {'blouse': 0.125, 'shirtwaist': 0.115, 'shift': 0.10, 'cardigan': 0.15, 'coat': 0.21, 'jacket': 0.165, 'smock': 0.20}.get(what, 0.09); Wf, Wb = (bust + EB) / 4 + 0.008, (bust + EB) / 4 - 0.008; ndf = {'cardigan': -0.19, 'coat': -0.10, 'jacket': -0.11, 'smock': -0.10}.get(what, -0.030 if jewel else -0.075); ndb = -0.014
half = lambda g, e: (g + e) / 4
def side_low(front, dy):
    """the side seam from the armhole's foot (or the dart) down"""
    W = Wf if front else Wb; s = 0.006 if front else -0.006
    if what == 'blouse': return [(W, ah), (half(waist, 0.11) + s, wl), (half(hip, 0.04) + s, wl - 0.13)], None
    if what == 'shirtwaist': return [(W, ah), (half(waist, 0.10) + s, wl)], None
    if OUT: w_, h_, e_ = {'cardigan': (0.24, 0.07, 0.07), 'coat': (0.26, 0.16, 0.50), 'jacket': (0.15, 0.13, 0.15), 'smock': (0.32, 0.20, 0.34)}[what]; h_ += float(opt('ease', 0)); e_ += 2.2 * float(opt('ease', 0)); pts = [(W, ah), (half(waist, w_) + s, wl)]; return pts + ([(half(hip, h_) + s, hy - hps)] if hemY < hy - 0.05 else []) + [(half(hip, e_) + s, hemY - hps)], None
    return [(W, ah), (half(waist, 0.11) + s, wl), (half(hip, 0.075) + s, hy - hps), (half(hip, 0.27) + s, hemY - hps)], None # (a belted day dress: held at the waist, close over the hips, a little flare)
def spline(pts, n=80):
    from scipy.interpolate import PchipInterpolator; p = np.array(pts, float)[::-1]; y = np.linspace(p[0, 1], p[-1, 1], n); return np.c_[PchipInterpolator(p[:, 1], p[:, 0])(y), y][::-1]
def outline(front):
    W = Wf if front else Wb; dip = 0.024 if front else 0.012; nd = ndf if front else ndb; pts, _ = side_low(front, 0); sd = spline(pts); end = sd[-1]
    c = dict(neck=bez((0, nd), (nx * 0.35, nd * 0.62), (nx * 0.95, nd * 0.30), (nx, 0)) if front and what == 'cardigan' else bez((0, nd), (nx * 0.72, nd), (nx, -0.028 if front else -0.010), (nx, 0)), sh=bez((nx, 0), (sx, -sy)), arm=bez((sx, -sy), (sx - dip, ah * 0.55), (sx - dip * 0.6, ah - 0.004), (W, ah)))
    if not front: c.update(side=sd, hem=bez(end, (0, end[1])), mid=bez((0, end[1]), (0, nd))); return c
    yd = ah - 0.05; i = int(np.argmin(abs(sd[:, 1] - yd))); a = sd[i]; apex = np.array([0.108, by - 0.004]); b = a - [0, D]
    low = sd[i:] - [0, D]; e2 = low[-1]; c.update(sideA=sd[:i + 1], d1=np.array([a, apex]), d2=np.array([apex, b]), side=low, hem=bez(e2, (e2[0] * 0.5, e2[1]), (0, e2[1])), mid=bez((0, e2[1]), (0, nd)))
    c['d1'] = np.linspace(a, apex, 30); c['d2'] = np.linspace(apex, b, 30); return c
opening = {'blouse': 0.075, 'coat': 0.10, 'jacket': 0.17, 'smock': 0.07, 'cardigan': 9.}.get(what, 0.085); Sl = Sr = None
def bodice():
    global Sl, Sr, H, cuff, bw, slv_w
    F, B = outline(True), outline(False); order = ['neck', 'sh', 'arm', 'sideA', 'd1', 'd2', 'side', 'hem', 'mid']; m = B['side'][:, 1]; k = int(np.argmin(abs(m - (ah - 0.05)))); B['sideA'], B['side'] = B['side'][:k + 1], B['side'][k:]
    cnt.update(sh=n_(F['sh']), armf=n_(F['arm']), armb=n_(B['arm']), sideA=n_(F['sideA']), side=n_(B['side']), d1=n_(F['d1']), d2=n_(F['d1']), hem=n_(F['hem'])); N = {'arm': 'armf'}
    fl = [(N.get(k, k), F[k]) for k in order]; fr = [(N.get(k, k), mir(F[k])) for k in order[::-1]]
    if jewel: fl = fl[:-1] + [(k + '2', mir(F[k2])) for k, k2 in [('hem', 'hem'), ('side', 'side'), ('d2', 'd2'), ('d1', 'd1'), ('sideA', 'sideA'), ('armf', 'arm'), ('sh', 'sh'), ('neck', 'neck')]]
    for k in list(cnt): cnt[k + '2'] = cnt[k]
    bk = [('neck', B['neck']), ('sh', B['sh']), ('armb', B['arm']), ('sideA', B['sideA']), ('side', B['side']), ('hem', B['hem']), ('hem2', mir(B['hem'])), ('side2', mir(B['side'])), ('sideA2', mir(B['sideA'])), ('armb2', mir(B['arm'])), ('sh2', mir(B['sh'])), ('neck2', mir(B['neck']))]
    pf, pb = (tube(np.concatenate([F['sideA'], F['side'] + [0, 0]]), True), tube(np.concatenate([B['sideA'], B['side']]), False)) if OUT else (torso(ZF), torso(ZB)); a = add(fl, pf, 0, [0, 0, 1]); b = None if jewel else add(fr, pf, 1, [0, 0, 1]); c = add(bk, pb, 2, [0, 0, -1]); Fl, Bk = E[a], E[c]; Fr = {k: v for k, v in Fl.items()} if jewel else E[b]; u = '2' if jewel else ''
    for k in ('sh', 'sideA', 'side'): sew(Fl[k], Bk[k]); sew(Fr[k + u], Bk[k + '2'])
    sew(Fl['d1'], Fl['d2'][::-1]); sew(Fr['d1' + u], Fr['d2' + u][::-1])
    if not jewel: ml, mr = Fl['mid'], Fr['mid'][::-1]; keep = flat_of(ml)[:, 1] < ndf - opening; sew(ml[keep], mr[keep])
    else: Fr = {k[:-1]: v for k, v in Fl.items() if k.endswith('2')}
    # sleeves
    Lf, Lb = length(F['arm']), length(B['arm']); g = 0.265 if sleeve != 'long' else 0.27; r0 = arm_girth(0.35); bw = (r0 + (0.135 if OUT else 0.075 if sleeve == 'long' else 0.06)) / 2; Lu, Lt = np.linalg.norm(el - ua), np.linalg.norm(el - ua) + np.linalg.norm(ha - el)
    cap_ = lambda H, s: bez((s * bw, 0), (s * bw * 0.60, 0.0), (s * bw * 0.55, H), (0, H)); lo, hi = 0.04, 0.2
    for _ in range(40): H = (lo + hi) / 2; lo, hi = (H, hi) if length(cap_(H, 1)) * 2 < (Lf + Lb) * 1.012 else (lo, H)
    cuff = H - {'long': Lt + (0.075 if what in ('coat', 'jacket') else 0.055 if OUT else 0.062), 'short': 0.205, 'cap': 0.165}[sleeve]
    if OUT: under = lambda s: spline([(bw, 0), (0.172 if what != 'cardigan' else 0.150, H - Lu), (0.138 if what != 'cardigan' else 0.112, cuff)]) * [s, 1]
    elif sleeve == 'long': under = lambda s: spline([(s * bw, 0), (s * 0.150, H - Lu), (s * 0.126, cuff + 0.10), (s * 0.120, cuff + 0.055), (s * 0.098, cuff + 0.035), (s * 0.096, cuff)]) if s > 0 else spline([(0.0 + bw, 0), (0.150, H - Lu), (0.126, cuff + 0.10), (0.120, cuff + 0.055), (0.098, cuff + 0.035), (0.096, cuff)]) * [-1, 1]
    else: under = lambda s: bez((s * bw, 0), (s * (bw - 0.012), cuff))
    slv_w = under(1); cw = abs(slv_w[-1][0]); cnt.update(ub=n_(slv_w), uf=n_(slv_w)); slv = [('armf', cap_(H, 1)), ('armb', cap_(H, -1)[::-1]), ('ub', under(-1)), ('cuff', bez((-cw, cuff), (cw, cuff))), ('uf', under(1)[::-1])]
    print('armholes', round(Lf, 3), round(Lb, 3), 'cap', round(H, 3), 'sleeve', round(H - cuff, 3), 'half width', round(bw, 3))
    for s, Ff, ba in ((1, Fl, 'armb'), (-1, Fr, 'armb2')):
        q = 'l' if s > 0 else 'r'; pt = lambda j: start[ji[f'{j}_{q}']][:3, :3] @ J[ji[f'{j}_{q}']] + start[ji[f'{j}_{q}']][:3, 3]; a_, e_, w_ = pt('upperarm'), pt('lowerarm'), pt('hand'); a1 = (e_ - a_) / np.linalg.norm(e_ - a_); a2 = (w_ - e_) / np.linalg.norm(w_ - e_); L1 = np.linalg.norm(e_ - a_); u1 = np.cross([0, 0, 1.], a1) * s; u1 /= np.linalg.norm(u1); f1 = np.cross(a1, u1); f1 *= np.sign(f1[2]); v = np.cross(a1, a2); R = Rot.from_rotvec(v / (np.linalg.norm(v) + 1e-12) * np.arccos(np.clip(a1 @ a2, -1, 1))); u2, f2 = R.apply(u1), R.apply(f1)
        def place(p):
            t = H + 0.012 - p[:, 1]; b_ = np.clip((t - L1 + 0.05) / 0.1, 0, 1)[:, None]; c_ = np.where((t < L1)[:, None], a_ + a1 * t[:, None], e_ + a2 * (t - L1)[:, None]); hw = np.interp(-p[:, 1], np.r_[-H, -slv_w[:, 1]], np.r_[bw, slv_w[:, 0]]); hw = np.maximum(hw, 0.115); th = p[:, 0] / np.interp(-p[:, 1], np.r_[-H, -slv_w[:, 1]], np.r_[bw, slv_w[:, 0]]) * np.pi; U = u1 * (1 - b_) + u2 * b_; V = f1 * (1 - b_) + f2 * b_; return c_ + 0.008 * U + (hw / np.pi)[:, None] * (np.cos(th)[:, None] * U + np.sin(th)[:, None] * V)
        def outw(c): t = (c - a_) @ a1; ctr = np.where((t < L1)[:, None], a_ + a1 * t[:, None], e_ + a2 * ((c - e_) @ a2)[:, None]); return c - ctr
        i = add(slv, place, 3 if s > 0 else 4, outw); Q = E[i]; sew(Q['armf'], Ff['armf'][::-1] if s > 0 or jewel and False else Ff['armf'] if not jewel else Ff['armf']); sew(Q['armb'], Bk[ba] if s > 0 else Bk[ba][::-1]); sew(Q['ub'], Q['uf'][::-1])
    return Fl, Fr, Bk
def arm_girth(f):
    ax = el - ua; L = np.linalg.norm(ax); ax = ax / L; q = o.pos[o.used] - ua; t = q @ ax; r = np.linalg.norm(q - t[:, None] * ax, axis=1); m = (abs(t - f * L) < 0.012) & (aw[o.used] > 0.6) & (r < 0.12) & (q[:, 0] > -0.1); return 2 * np.pi * r[m].mean()
def flat_of(v): return np.concatenate(P)[v]
# ---- the skirt: front and back, cut A-line ----
def skirt(top_y, ease, L_, hemw, k0, bod=None):
    """bod: (front left, front right, back) edges to sew it to; else a waistband of its own"""
    ids = []
    for front in (True, False):
        s = 0.006 if front else -0.006; w0 = half(waist, ease) + s; yh = hy - top_y; pts = [(w0, 0), (max(half(hip, 0.06) + s, w0 + 0.01), yh), (hemw / 4 + s, -L_)]; sd = spline(pts); c0 = 0.012; top_ = bez((0, -c0), (w0 * 0.6, -c0), (w0, 0)); hm = bez((hemw / 4 + s, -L_), (hemw / 8, -L_ - 0.018), (0, -L_ - 0.018))
        cnt.update(side=n_(sd), side2=n_(sd), top=cnt.get('hem', n_(top_)) if bod else n_(top_)); cnt['top2'] = cnt['top']; cnt['hemS'] = cnt['hemS2'] = n_(hm)
        cv = [('top', top_), ('side', sd), ('hemS', hm), ('hemS2', mir(hm)), ('side2', mir(sd)), ('top2', mir(top_))]; ids.append(add(cv, torso(ZF if front else ZB, top_y), k0 + (0 if front else 1), [0, 0, 1 if front else -1]))
    f, b = E[ids[0]], E[ids[1]]; sew(f['side'], b['side']); sew(f['side2'], b['side2'])
    if bod: Fl, Fr, Bk = bod; sew(f['top'], Fl['hem'][::-1]); sew(f['top2'], Fr['hem'][::-1]); sew(b['top'], Bk['hem'][::-1]); sew(b['top2'], Bk['hem2'][::-1])
if what == 'skirt': skirt(WAIST, 0.03, WAIST - hemY, 1.42, 5)
else:
    bd = bodice()
    if what == 'shirtwaist': skirt(WAIST, 0.10, WAIST - hemY, 1.62, 5, bd)
flat, panel, x0, tri = np.concatenate(P), np.concatenate(PN), np.concatenate(X), np.concatenate(T); isS = panel >= 5
stiff = np.full(len(flat), 1.0e-3); stiff[isS] = 6e-4
if what in ('coat', 'jacket'): stiff[:] = 1.5e-4
if what == 'cardigan': stiff[:] = 3e-3
if not jewel and what != 'skirt': stiff[(panel < 2) & (abs(flat[:, 0]) < 0.022)] = 2e-5
def below_(): return isS | ((flat[:, 1] < wl) & (panel < 3) if what == 'shift' or OUT else np.zeros(len(flat), bool))
c = Cloth(flat, tri, panel, x0, bend=stiff, rho={'coat': 0.34, 'jacket': 0.32, 'cardigan': 0.30, 'smock': 0.2}.get(what, 0.17), thick=0.0045 if OUT else 0.0035 if h > 0.007 else 0.003); c.seams(S)
fy = flat[:, 1]; bz = (panel < 2) & (fy > by - 0.075) & (fy < by + 0.10) if what != 'skirt' else np.zeros(len(flat), bool)
if bz.any(): c.stays(0.045, np.where(bz, 2.5e-4, 9.)) # (lining over the bust: the front bridges it)
if what in ('coat', 'jacket'): c.stays(0.045, np.where(panel > 2, 9., np.where(flat[:, 1] > -0.14, 4e-5, 2.5e-4)))
c.shy = (below_(), None)
rest_s = samples(o.pos, o.tri, o.pos * 0 + 1, k=3)[0]; armS = aw[o.used][cKDTree(o.pos[o.used]).query(rest_s)[1]] > 0.5
# the bust as a bra shapes it: smooth and a little rounder than the bare body, for the cloth to lie on
from scipy.sparse import coo_matrix
e_ = np.concatenate([o.tri[:, [0, 1]], o.tri[:, [1, 2]], o.tri[:, [2, 0]]]); e_ = np.concatenate([e_, e_[:, ::-1]]); L_ = coo_matrix((np.ones(len(e_)), (e_[:, 0], e_[:, 1])), shape=(len(o.pos),) * 2).tocsr(); L_.data[:] = 1; dg = np.asarray(L_.sum(1)).ravel()[:, None] + 1e-9; P1 = o.pos.copy(); fr_z = np.median(o.pos[o.used][aw[o.used] < 0.2][:, 2]); on_ = np.clip(1.3 - abs(P1[:, 1] - hps - by) / 0.085, 0, 1) * (P1[:, 2] > fr_z + 0.02) * (aw < 0.3)
for _ in range(14): P1 = P1 + (on_[:, None] * 0.7) * ((L_ @ P1) / dg - P1)
clearV = np.clip(on_, 0, 1) * 0.008; CLB = samples(np.repeat(clearV[:, None], 3, 1), o.tri, o.pos * 0 + 1, k=3)[0][:, 0]
def bn(M): # (the arms and hands are out of a skirt's way: hanging beside the hip they pushed its side out)
    q = skin(M, P1, o.sj, o.sw); a = samples(q, o.tri, vnormals(q, o.tri), k=3)
    if not OUT: return a
    q = skin(M, o.kpos, o.ksj, o.ksw); b = samples(q, KT, vnormals(q, KT), k=2); m = M[ji['pelvis']]; return np.concatenate([a[0], b[0][GOOD], EP @ m[:3, :3].T + m[:3, 3]]), np.concatenate([a[1], b[1][GOOD], EN @ m[:3, :3].T])
if OUT: # (what she has on under it: its outer faces only)
    KT = o.ktri; q0_, n0_ = samples(o.kpos, KT, vnormals(o.kpos, KT), k=2); b0_, m0_ = samples(P1, o.tri, vnormals(P1, o.tri), k=3); near_ = m0_[cKDTree(b0_).query(q0_)[1]]; rad_ = q0_ - J[ji['pelvis']]; rad_[:, 1] = 0; rad_ /= np.linalg.norm(rad_, axis=1, keepdims=True) + 1e-9; low_ = q0_[:, 1] < J[ji['thigh_l']][1]; GOOD = np.where(low_, (n0_ * rad_).sum(1) > 0.2, (n0_ * near_).sum(1) > 0.35)
    # her skirt below the hips as a smooth envelope: its pleats, all leaning one way, wound a long coat round her
    legk = np.isin(o.ksj, [ji[n] for n in ji if any(s in n for s in ('thigh', 'calf'))]); hasS = ((legk * o.ksw).sum(1)[o.kpos[:, 1] < J[ji['calf_l']][1] + 0.1] < 0.1).any(); EP = np.zeros((0, 3)); EN = np.zeros((0, 3))
    if hasS:
        GOOD &= ~(q0_[:, 1] < J[ji['thigh_l']][1] + 0.02); pc = J[ji['pelvis']]; qs = q0_[q0_[:, 1] < J[ji['thigh_l']][1] + 0.05]; an_ = np.arctan2(qs[:, 0], qs[:, 2] - pc[2]); ra_ = np.hypot(qs[:, 0], qs[:, 2] - pc[2]); th_ = np.arange(90) / 90 * 2 * np.pi - np.pi; hs_ = np.arange(qs[:, 1].min(), J[ji['thigh_l']][1] + 0.03, 0.012); R_ = np.zeros((len(hs_), 90))
        for i, y in enumerate(hs_):
            m = abs(qs[:, 1] - y) < 0.025
            for j, a in enumerate(th_): w = m & (abs((an_ - a + np.pi) % (2 * np.pi) - np.pi) < 0.2); R_[i, j] = ra_[w].max() if w.any() else 0.1
        R_ = np.maximum(R_, R_[:, ::-1][:, np.r_[-1:89]] if False else R_)
        for _ in range(6): R_ = (np.roll(R_, 1, 1) + 2 * R_ + np.roll(R_, -1, 1)) / 4; R_[1:-1] = (R_[:-2] + 2 * R_[1:-1] + R_[2:]) / 4
        dth = (np.roll(R_, -1, 1) - np.roll(R_, 1, 1)) / (2 * 2 * np.pi / 90); dy_ = np.gradient(R_, 0.012, axis=0); s_, c_ = np.sin(th_), np.cos(th_); EP = np.stack([R_ * s_, np.repeat(hs_[:, None], 90, 1), pc[2] + R_ * c_], 2).reshape(-1, 3); EN = np.stack([s_ - dth / R_ * c_, -dy_, c_ + dth / R_ * s_], 2).reshape(-1, 3); EN /= np.linalg.norm(EN, axis=1, keepdims=True)
    ka = np.isin(o.ksj, [ji[n] for n in ji if any(s in n for s in ('arm', 'hand', 'thumb', 'index', 'middle', 'ring', 'pinky'))]); kaw = samples(np.repeat(((ka * o.ksw).sum(1))[:, None], 3, 1), KT, o.kpos * 0 + 1, k=2)[0][:, 0]; GOOD &= kaw < 0.4; CLB = np.concatenate([CLB + 0.004 * (armS * 1.), np.zeros(GOOD.sum() + len(EP))]); armS = np.concatenate([armS, kaw[GOOD] > 0.5, np.zeros(len(EP), bool)])
c.shy = (below_(), armS) # (points of cloth, points of the body they never touch)
us = bn(start); CL = 0.004; t0 = time.time(); belted = what in ('skirt', 'shirtwaist', 'shift'); flatY = np.where(isS, WAIST + flat[:, 1], np.nan)
def cinch(at, tall, room, pts=None):
    """held in to `room` off the body over a band (a waistband, a belt)"""
    Q, N = pts or us; kd = cKDTree(Q)
    def f(x, t): i = kd.query(x)[1]; return Q[i], N[i], np.where(abs(x[:, 1] - at) < tall, -room, 1e9)
    return f
if belted: c.limit = cinch(WAIST - 0.012, 0.014, 0.014)
hold_ = isS & (flat[:, 1] > -0.02) if belted else np.zeros(len(flat), bool)
MID = what in ('coat', 'smock')
def run(sec, body, y, **k):
    """the waist seam kept at its height (a fine mesh stretched under the skirt's weight and slid off the shoulders)"""
    mid_ = MID and k.pop('mid', False); k.pop('mid', None)
    if not hold_.any() and not mid_: return c.run(sec, body, **k)
    sew = k.pop('sew', None); F = max(1, round(sec * 60)); far = c.sr.copy(); log = k.pop('log', None)
    for f in range(F):
        if mid_: c.pin[:] = -1; q_ = (abs(flat[:, 0]) < 0.012) & (panel < 3); c.pin[q_] = 0.15; c.pinx[q_] = c.x[q_]; c.pinx[q_, 0] = flat[q_, 0] # (middles kept in the middle while it is sewn: a long coat wound itself round her)
        c.pinx[hold_] = c.x[hold_]; c.pinx[hold_, 1] = y + flat[hold_, 1] + 0.006; c.pin[hold_] = 0.25
        if sew: c.sr = far * max(0, 1 - (f + 1) / F * sew)
        c.run(1 / 60, body, **k)
run(1.3, lambda t: (*us, CL + CLB), WAIST, mid=True, g=-1.0, sew=1.4, selfc=False, damp=6, log='sew'); run(0.6, lambda t: (*us, CL + CLB), WAIST, mid=True, g=-4, damp=5, log='rest'); sewn = c.x.copy()
if MID: c.pin[:] = -1
# ---- arms down, the cloth carried with them ----
near = o.used[cKDTree(skin(start, o.pos, o.sj, o.sw)[o.used]).query(c.x, k=6)[1]]; cw_ = np.zeros((len(c.x), len(J)))
for a in range(6):
    for b in range(4): np.add.at(cw_, (np.arange(len(c.x)), o.sj[near[:, a], b]), o.sw[near[:, a], b])
pel = c.x[:, 1] < J[ji['thigh_l']][1] + 0.04; cw_[pel] = 0; cw_[pel, ji['pelvis']] = 1; aj = np.argsort(-cw_, 1)[:, :4]; av = np.take_along_axis(cw_, aj, 1); M0 = start; ease = lambda t: t * t * (3 - 2 * t)
for f in range(90): M1 = o.between(start, idle, ease((f + 1) / 90)); c.x = np.ascontiguousarray(skin(M1, unskin(M0, c.x, aj, av), aj, av)); u1 = bn(M1); run(1 / 60, lambda t: (*u1, CL + CLB), (M1[ji['pelvis']] @ np.r_[0, WAIST, 0, 1])[1], g=-7, damp=6, fric=0.1); M0 = M1
ui = bn(idle); pj = lambda y: (idle[ji['pelvis']] @ np.r_[0, y, 0, 1])[1]; WI = pj(WAIST); top = WI
if what == 'coat': c.limit = cinch(WI, 0.016, 0.022, ui)
if belted: c.limit = cinch(WI - 0.012, 0.014, 0.010, ui)
if what == 'blouse':
    if opt('over'): zs = np.load(opt('over')); q, kt = zs['x'], zs['tri']; top = float(zs['top'])
    else: q = skin(idle, o.kpos, o.ksj, o.ksw); kt = o.ktri[o.kslot[o.ktri[:, 0]] == 2]; top = np.sort(q[np.unique(kt)][:, 1])[-20:].mean() - 0.012
    Pt, Nt = samples(q, kt, vnormals(q, kt)); kd = cKDTree(Pt); print('waistband', round(top, 3))
    def tucked(x, t): dd, i = kd.query(x); return Pt[i], Nt[i], np.where((x[:, 1] < top - 0.004) & (dd < 0.12) & ~np.isin(panel, (3, 4)), 0.003, 1e9)
    c.limit = tucked; c.run(0.6, lambda t: (*ui, 0.0015 + CLB), damp=4, log='tuck'); low = c.x[:, 1] < top - 0.05; low &= ~np.isin(panel, (3, 4)); c.pin[low] = 0.15; fr_ = c.x.copy(); c.pinx = fr_.copy()
    for f in range(10): c.pinx[low, 1] = fr_[low, 1] - 0.028 * (f + 1) / 10; c.run(0.07, lambda t: (*ui, 0.0015 + CLB), damp=4) # (the slack smoothed down inside)
    c.pin[:] = -1; c.run(0.3, lambda t: (*ui, 0.0015 + CLB), damp=5); low = (c.x[:, 1] < top - 0.03) & ~np.isin(panel, (3, 4)); c.pin[low] = 0.2; fr_ = c.x.copy(); c.pinx = fr_.copy()
    for f in range(8): c.pinx[low, 1] = fr_[low, 1] + 0.006 * (f + 1) / 8; c.run(0.06, lambda t: (*ui, 0.0015 + CLB), damp=4)
    CL = 0.003
run(1.6, lambda t: (*ui, CL + CLB), WI, damp=2.5, fric=0.12, log='hang'); run(0.6, lambda t: (*ui, CL + CLB), WI, damp=12, log='still'); print('seconds', round(time.time() - t0))
np.savez(out, x=c.x, sewn=sewn, start=start, flat=flat, tri=tri, panel=panel, seams=np.array(S), top=top, h=h, what=what, sleeve=sleeve, WAIST=WAIST, WI=WI, hps=hps, nd=ndf, opening=opening, hipY=hy, hemY=hemY, cuff=0 if what == 'skirt' else cuff, D=D, **{f'e{PN[i][0]}_{k}': v for i, e in enumerate(E) for k, v in e.items()})
