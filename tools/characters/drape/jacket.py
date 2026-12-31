"""Nick's jacket: a two-button single-breasted suit coat of 1974 cut flat (two fronts to the roll line, back, two sleeves), over padded
shoulders and his own shirt and trousers, sewn with the arms raised, buttoned left over right, the arms let down.
Other coats are the same cut with other numbers (cuts.py): sport coat worn open, blouson, cardigan, shop coat, belted overcoat.
  python jacket.py <export dir> <out.npz> [edge length, mm] [cut]"""
import sys, time; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from common import *; from cloth import Cloth
from scipy.spatial import cKDTree, ConvexHull
from cuts import CUTS
cut = CUTS[sys.argv[4] if len(sys.argv) > 4 else 'suit']
d, out = sys.argv[1], sys.argv[2]; h = float(sys.argv[3]) / 1000 if len(sys.argv) > 3 else 0.01; o = Lead(d); import os; os.environ.get('TROUSERS') and o.wear_trousers(os.environ['TROUSERS']); J, ji = o.J, o.ji; idle = o.M['idle']
arm = np.isin(o.sj, [ji[n] for n in ji if any(s in n for s in ('arm', 'hand', 'thumb', 'index', 'middle', 'ring', 'pinky'))]); aw = (arm * o.sw).sum(1)
if sys.argv[4:5] == ['pantsuit']: # (a lined jacket bridges the bust, it does not cling to it: the chest it hangs on is a dressmaker's form, its hollows filled to a curve of 9 cm and its tips planed off)
    ua_ = o.J[o.ji['upperarm_l']][1]; wst = o.J[o.ji['spine_01']][1]; cz_ = o.J[o.ji['spine_03']][2]; f_ = lambda t: np.clip(t, 0, 1); k_ = f_((ua_ + 0.02 - o.pos[:, 1]) / 0.05) * f_((o.pos[:, 1] - wst - 0.02) / 0.05) * f_((o.pos[:, 2] - cz_) / 0.04) * f_((0.3 - aw) / 0.2)
    from scipy import ndimage as nd; kt_ = o.tri[aw[o.tri].max(1) < 0.3]; sp_ = samples(o.pos, kt_, vnormals(o.pos, o.tri), k=7)[0]; g_ = 0.004; lo_ = sp_[:, :2].min(0); ix = np.round((sp_[:, :2] - lo_) / g_).astype(int); H_ = np.full(ix.max(0) + 1, -9.); np.maximum.at(H_, (ix[:, 0], ix[:, 1]), sp_[:, 2]); bad = H_ < -8; H_ = H_[tuple(nd.distance_transform_edt(bad, return_indices=True, return_distances=False))]
    yy = np.arange(-12, 13) * g_; r2 = yy[:, None] ** 2 + yy[None] ** 2; ball = lambda R_: -r2 / (2 * R_)
    H_ = nd.grey_opening(H_, structure=ball(0.02)); H_ = nd.gaussian_filter(nd.grey_closing(H_, structure=ball(0.09)), 2.5); v_ = np.where(k_ > 0)[0]; q_ = nd.map_coordinates(H_, ((o.pos[v_][:, :2] - lo_) / g_).T, order=1, mode='nearest') + 0.007; d_ = (q_ - o.pos[v_][:, 2]) * k_[v_]; o.pos[v_, 2] += d_; print('chest form: filled by up to', round(np.percentile(d_, 98) * 1000), 'mm, planed by up to', round(-d_.min() * 1000), 'mm')
def girth(y): p = o.pos[o.used]; return ConvexHull(p[(abs(p[:, 1] - y) < 0.012) & (aw[o.used] < 0.3)][:, [0, 2]]).area
nk, ua, el, ha = (J[ji[n]] for n in ('neck_01', 'upperarm_l', 'lowerarm_l', 'hand_l')); hps = nk[1] + 0.028
chest = max(girth(y) for y in np.arange(ua[1] - 0.16, ua[1] - 0.05, 0.02)); wy = J[ji['spine_02']][1]; waist = girth(wy); hip = girth(J[ji['pelvis']][1])
# ---- the cut (metres from the shoulder's highest point) ----
W, WW, HW = (chest + cut['ease'][0]) / 4, (waist + cut['ease'][1]) / 4, (hip + cut['ease'][2]) / 4; sx, sy = ua[0] + cut.get('sx', 0.024), 0.045; nx = 0.071; ah = cut['ah']; hem = (J[ji[cut['hem'][0]]][1] + cut['hem'][1]) - hps; wl = wy - hps
G = np.array(cut['G']); ov = cut['over']; B = np.array([-ov, wl + cut['break_']]) # (ov: how far each front reaches past the middle; negative: worn open)
buttons = [np.array([0, B[1] - 0.032 - b]) for b in cut['buttons']]; low_button = np.array([0, B[1] - 0.137])
print('chest', round(chest, 3), 'waist', round(waist, 3), 'hip', round(hip, 3), 'break', round(hps + B[1], 3), 'hem', round(hps + hem, 3))
def side(k=0.): w_ = WW - k; return np.concatenate([bez((W, ah), (w_ + 0.004, ah * 0.6 + wl * 0.4), (w_, wl)), bez((w_, wl), (w_ + 0.004, wl * 0.6 + hem * 0.4), (HW, hem))[1:]]) # (k: the back taken in at the waist)
Fa = bez((sx, -sy), (sx - 0.036, ah * 0.5), (sx - 0.026, ah), (W, ah)); Ba = bez((sx, -sy), (sx - 0.016, ah * 0.5), (sx - 0.012, ah - 0.002), (W, ah))
F = dict(neck=bez(G, (nx - 0.001, -0.03), (nx, 0)), sh=bez((nx, 0), (sx, -sy)), armf=Fa, side=side(), **({} if cut['round'] else dict(hem=bez((HW, hem), (-ov, hem)), edge=bez((-ov, hem), B))))
if cut['round']: F['hem'] = np.concatenate([bez((HW, hem), (0.10, hem - 0.004)), bez((0.10, hem - 0.004), (0.028, hem - 0.004), (0.004, hem + 0.045))[1:]]); F['edge'] = bez((0.004, hem + 0.045), (-ov + 0.002, low_button[1] - 0.03), (-ov, low_button[1]), B)
if cut.get('front_low'): # (front_drop: a heavy man's front is cut longer, or the belly takes the length and the hem climbs)
    fd = cut.get('front_drop', 0); h0 = hem - 0.002 - fd; F['hem'] = np.concatenate([bez((HW, hem), (HW * 0.7, hem - fd * 0.25), (0.13, h0), (0.07, h0)), bez((0.07, h0), (-ov + 0.012, h0), (-ov + 0.004, h0 + 0.057))[1:]]); F['edge'] = bez((-ov + 0.004, h0 + 0.057), (-ov, low_button[1] - 0.03), (-ov, low_button[1]), B)
F['roll'] = bez(B, G + [0.004, -0.10], G) if cut['roll'] else bez(B, G + np.array(cut['roll_c']), G)
Bk = dict(neck=bez((0, -0.018), (nx * 0.72, -0.018), (nx, -0.010), (nx, 0)), sh=bez((nx, 0), (sx, -sy + 0.002)), armb=Ba, side=side(cut['back_in']), hem=bez((HW, hem), (0, hem)))
Lf, Lb = length(Fa), length(Ba); bw, ew, cw = cut['sleeve']; Ls = np.linalg.norm(el - ua) + np.linalg.norm(ha - el) + cut['sleeve_len']
def cap(H, s): return bez((s * bw, 0), (s * bw * 0.62, 0.0), (s * bw * 0.60, H), (0, H))
lo, hi = 0.05, 0.24
for _ in range(40): H = (lo + hi) / 2; lo, hi = (H, hi) if length(cap(H, 1)) * 2 < (Lf + Lb) * cut.get('cap', 1.045) else (lo, H)
el_y = H - np.linalg.norm(el - ua) - 0.02; cuff = H - Ls; print('armholes', round(Lf, 3), round(Lb, 3), 'cap', round(H, 3), 'sleeve', round(Ls, 3))
def under(s): return bez((s * bw, 0), (s * ew, el_y * 0.9), (s * cw, cuff))
n = lambda c: max(2, round(length(c) / h)); mir = lambda c: c[::-1] * [-1, 1]
cnt = {'sh': n(F['sh']), 'side': n(F['side']), 'armf': n(Fa), 'armb': n(Ba), 'uf': n(under(1)), 'ub': n(under(1))}; cnt.update(sh2=cnt['sh'], side2=cnt['side'], armb2=cnt['armb'])
order = ['neck', 'sh', 'armf', 'side', 'hem', 'edge', 'roll']; fl = [(k, F[k]) for k in order]; fr = [(k, mir(F[k])) for k in order[::-1]]
bk = [('neck', Bk['neck']), ('sh', Bk['sh']), ('armb', Ba), ('side', Bk['side']), ('hem', np.concatenate([Bk['hem'], mir(Bk['hem'])[1:]])), ('side2', mir(Bk['side'])), ('armb2', mir(Ba)), ('sh2', mir(Bk['sh'])), ('neck2', mir(Bk['neck']))]
slv = [('armf', cap(H, 1)), ('armb', cap(H, -1)[::-1]), ('ub', under(-1)), ('cuff', bez((-cw, cuff), (cw, cuff))), ('uf', under(1)[::-1])]
start = o.turned({'upperarm_l': [0, 0, 32], 'upperarm_r': [0, 0, -32]}); P, T, PN, X, E = [], [], [], [], []; base = 0
def add(curves, place, k):
    global base
    p, t, e = piece(curves, h, cnt); x = place(p); P.append(p); T.append((t, base)); PN.append(np.full(len(p), k)); X.append(x); E.append({a: v + base for a, v in e.items()}); base += len(p)
def torso(z, dz=0):
    def f(p): r = np.clip(abs(p[:, 0]) / 0.27, 0, 1.1); return np.c_[p[:, 0], hps + 0.016 + p[:, 1], z * (1 - 0.35 * r ** 2) + 0.01 + dz]
    return f
def J_at(M, j): return M[ji[j]][:3, :3] @ J[ji[j]] + M[ji[j]][:3, 3]
def sleeve(s):
    k = 'l' if s > 0 else 'r'; a, e, w_ = (J_at(start, f'{n_}_{k}') for n_ in ('upperarm', 'lowerarm', 'hand')); ax1 = (e - a) / np.linalg.norm(e - a); ax2 = (w_ - e) / np.linalg.norm(w_ - e); L1 = np.linalg.norm(e - a); z = np.array([0, 0, 1.]); u1 = np.cross(z, ax1) * s; u1 /= np.linalg.norm(u1); f1 = np.cross(ax1, u1); f1 *= np.sign(f1[2])
    v = np.cross(ax1, ax2); R = Rot.from_rotvec(v / (np.linalg.norm(v) + 1e-12) * np.arccos(np.clip(ax1 @ ax2, -1, 1))); u2, f2 = R.apply(u1), R.apply(f1)
    def g(p):
        t = H + 0.014 - p[:, 1]; b = np.clip((t - L1 + 0.05) / 0.1, 0, 1)[:, None]; c = np.where((t < L1)[:, None], a + ax1 * t[:, None], e + ax2 * (t - L1)[:, None]); half = np.interp(-p[:, 1], [-H, 0, -el_y * 0.9, -cuff], [bw, bw, ew, cw]); th = p[:, 0] / half * np.pi; r = (half / np.pi)[:, None]; U = u1 * (1 - b) + u2 * b; V = f1 * (1 - b) + f2 * b
        return c + 0.010 * U + r * (np.cos(th)[:, None] * U + np.sin(th)[:, None] * V)
    return g
add(fl, torso(0.215 + cut['away'], 0.010), 0); add(fr, torso(0.215 + cut['away']), 1); add(bk, torso(-0.185 - cut['away']), 2); add(slv, sleeve(1), 3); add(slv, sleeve(-1), 4)
flat, panel, x0 = np.concatenate(P), np.concatenate(PN), np.concatenate(X); tris = []
for k, (t, b) in enumerate(T):
    q = x0[t + b]; nr = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0])
    if k < 3: sg = np.sign(nr[:, 2].sum()) * (1 if k < 2 else -1)
    else: m = flat[t + b][:, :, 1].mean(1) > el_y + 0.05; s = 'l' if k == 3 else 'r'; a, e = J_at(start, f'upperarm_{s}'), J_at(start, f'lowerarm_{s}'); ax = (e - a) / np.linalg.norm(e - a); r = q.mean(1) - a; r -= (r @ ax)[:, None] * ax; sg = np.sign((nr * r)[m].sum())
    tris.append((t if sg > 0 else t[:, ::-1]) + b)
tri = np.concatenate(tris); S = []; sew = lambda a, b: S.extend(zip(a, b)); Fl, Fr, Bc, Sl, Sr = E
sew(Fl['sh'], Bc['sh']); sew(Fr['sh'], Bc['sh2']); sew(Fl['side'], Bc['side']); sew(Fr['side'], Bc['side2']); sew(Sl['armf'], Fl['armf'][::-1]); sew(Sl['armb'], Bc['armb']); sew(Sr['armf'], Fr['armf']); sew(Sr['armb'], Bc['armb2'][::-1]); sew(Sl['ub'], Sl['uf'][::-1]); sew(Sr['ub'], Sr['uf'][::-1]); seams = len(S)
def spot(k, q): m = np.where(panel == k)[0]; return m[np.argsort(np.linalg.norm(flat[m] - q, axis=1))[:4]]
ff = np.linalg.norm(flat, axis=1) * 0; fx = np.where(panel == 1, -flat[:, 0], flat[:, 0]); front = panel < 2; rl = np.full(len(flat), 9.); rl[front] = cKDTree(np.concatenate([F['roll'], F['edge']])).query(np.c_[fx, flat[:, 1]][front])[0]
stiff = np.where(panel > 2, 4e-4 * cut['arm_bend'], np.where(front, 3e-5, 8e-5) * cut['front_bend']) * cut['soft']; stiff[rl < 0.05] = 4e-6; stiff[(panel < 3) & (flat[:, 1] < hem + 0.04)] = 1.5e-5; stiff[(panel > 2) & (flat[:, 1] < cuff + 0.05)] = 2e-5; stiff[(panel < 3) & (flat[:, 1] > -0.13)] = 1.5e-5 # (canvas in the fronts and shoulders, facing along the edges)
c = Cloth(flat, tri, panel, x0, bend=stiff, stretch=1e-7, rho=0.38, thick=0.0045); c.seams(S); soft = np.where(panel > 2, 3e-2 * cut['arm_soft'], np.where(front, 7e-5, 5e-4)); soft[(panel < 3) & (flat[:, 1] > -0.14)] = 1.5e-5; soft[rl < 0.06] = 1e-5; soft = soft * cut['stay']; c.stays(0.036, soft); c.stays(0.08, np.where(panel > 2, 9.0, soft * 2))
for lo_, hi_, k, pans in cut['bands'](dict(hem=hem, wl=wl, cuff=cuff)): # (knitted or belted bands: that stretch of cloth is shorter across)
    m = np.isin(panel, pans) & (flat[:, 1] >= lo_) & (flat[:, 1] <= hi_); e = m[c.E].all(1); dx, dy = (flat[c.E[:, 0]] - flat[c.E[:, 1]]).T; c.L = np.where(e, np.hypot(dx * k, dy), c.L)
# ---- under it: his body, the shirt, tie and trousers, and the pads ----
kaw = (np.isin(o.ksj, [ji[n_] for n_ in ji if any(s in n_ for s in ('arm', 'hand', 'thumb', 'index', 'middle', 'ring', 'pinky'))]) * o.ksw).sum(1)
kt = o.ktri[np.isin(o.kslot[o.ktri[:, 0]], (2,) if os.environ.get('UNDER') == 'trousers' else (1, 2, 5))]; kt = kt[kaw[kt].max(1) < 0.3] # (the shirt's sleeves and cuffs have insides that pushed the coat's sleeve off the arm: there his arm, a little thicker)
q0, n0 = samples(o.pos, o.tri, vnormals(o.pos, o.tri), k=3); q1, n1 = samples(o.kpos, kt, vnormals(o.kpos, kt), k=2); good = (n1 * n0[cKDTree(q0).query(q1)[1]]).sum(1) > 0.3
armw = np.clip(aw[o.used][cKDTree(o.pos[o.used]).query(q0)[1]] * 2 - 1, 0, 1)
tip = ua + [0.012, 0.030, -0.002]
def under_(M):
    b = skin(M, o.pos, o.sj, o.sw); k = skin(M, o.kpos, o.ksj, o.ksw); A, NA = samples(b, o.tri, vnormals(b, o.tri), k=3); C, NC = samples(k, kt, vnormals(k, kt), k=2); C, NC = C[good], NC[good]; Q, N = np.concatenate([A, C]), np.concatenate([NA, NC]); clear = np.full(len(Q), 0.0045); clear[:len(A)] += 0.005 * armw
    for s in ('l', 'r'): # (the pad: 11 mm at the shoulder's end, nothing at the neck)
        Mu = M[ji[f'clavicle_{s}']]; m = np.array([1 if s == 'l' else -1, 1, 1]); t = Mu[:3, :3] @ (tip * m) + Mu[:3, 3]; nn = Mu[:3, :3] @ ([nx * m[0], hps - 0.01, 0]) + Mu[:3, 3]; v = t - nn; L2 = v @ v; a = np.clip(((Q - nn) @ v) / L2, 0, 1.0); dd = np.linalg.norm(Q - (nn + a[:, None] * v), axis=1); clear += cut['pad'] * a ** 1.3 * np.clip(1 - (dd - 0.02) / 0.06, 0, 1) * np.clip(N[:, 1] * 1.6 + 0.25, 0, 1)
    return Q, N, clear
def pts(M): return under_(M)
us = pts(start); t0 = time.time(); order_ = lambda x, t: None
c.run(1.3, lambda t: us, g=-1.0, sew=1.4, selfc=False, damp=6, log='sew')
c.run(0.5, lambda t: us, g=-4, damp=5, log='rest'); sewn = c.x.copy()
# buttoned: the left front over the right
for q in buttons: a, b = spot(0, q), spot(1, q); S += [(i, j) for i, j in zip(a, b[[np.argmin(np.linalg.norm(flat[b] - flat[i], axis=1)) for i in a]])]
if cut['zip'] is not None: # (zipped from the hem up to here, edge to edge)
    a, b = E[0]['edge'], E[1]['edge'][::-1]; m = flat[a][:, 1] < hem + (B[1] - hem) * cut['zip']; S += list(zip(a[m], b[m]))
c.S = np.array(S); c.sr0 = np.linalg.norm(c.x[c.S[:, 0]] - c.x[c.S[:, 1]], axis=1); c.sr0[:seams] = 0; c.sr0[seams:] = np.maximum(c.sr0[seams:], 0.006); hold = np.r_[np.zeros(seams), np.full(len(S) - seams, 0.005 if cut['zip'] is None else 0.001)]; far = c.sr0.copy()
for f in range(20): t = (f + 1) / 20; c.sr = far * (1 - t) + hold * t; c.run(0.034, lambda t: us, g=-4, damp=5)
sewn = c.x.copy(); ease = lambda t: t * t * (3 - 2 * t)
# (the cloth is carried with the arms, frame by frame, then left to itself: swept through the air, a sleeve slid off the forearm)
near = o.used[cKDTree(skin(start, o.pos, o.sj, o.sw)[o.used]).query(c.x, k=6)[1]]; cw_ = np.zeros((len(c.x), len(J)))
for a in range(6):
    for b in range(4): np.add.at(cw_, (np.arange(len(c.x)), o.sj[near[:, a], b]), o.sw[near[:, a], b])
aj = np.argsort(-cw_, 1)[:, :4]; av = np.take_along_axis(cw_, aj, 1); M0 = start
for f in range(100): M1 = o.between(start, idle, ease((f + 1) / 100)); c.x = np.ascontiguousarray(skin(M1, unskin(M0, c.x, aj, av), aj, av)); u1 = pts(M1); c.run(1 / 60, lambda t: u1, g=-7, damp=6, fric=0.04); M0 = M1
ui = pts(idle)
if cut['open']: # (worn open: the fronts drawn aside by the hand, then left to hang)
    low = (panel < 2) & (flat[:, 1] < wl + 0.10) & (abs(flat[:, 0]) < 0.10); sg = np.where(panel == 0, 1., -1.); x1 = c.x.copy(); k_ = np.clip((wl + 0.10 - flat[:, 1]) / 0.25, 0, 1); c.pin[low] = 0.15
    for f in range(12): c.pinx = x1.copy(); c.pinx[low, 0] += (sg * k_ * cut['open'] * (f + 1) / 12)[low]; c.run(0.05, lambda t: ui, damp=5, fric=0.04)
    c.pin[:] = -1
if cut['lift']: # (the band rides up over the hips: slack above it)
    band = (panel < 3) & (flat[:, 1] < hem + 0.05); x1 = c.x.copy(); c.pin[band] = 0.15
    for f in range(10): c.pinx = x1.copy(); c.pinx[band, 1] += cut['lift'] * (f + 1) / 10; c.run(0.05, lambda t: ui, damp=4, fric=0.1)
    c.pin[band] = 0.02
if cut['cuff_up']: # (a sleeve is cut longer than the bent arm and breaks at the elbow)
    cb = (panel > 2) & (flat[:, 1] < cuff + 0.045); x1 = c.x.copy(); av_ = {k: (lambda a_, b_: (a_ - b_) / np.linalg.norm(a_ - b_))(J_at(idle, f'lowerarm_{s}'), J_at(idle, f'hand_{s}')) for k, s in ((3, 'l'), (4, 'r'))}; up_ = np.where((panel == 3)[:, None], av_[3], av_[4]); c.pin[cb] = 0.12
    for f in range(12): c.pinx = x1.copy(); c.pinx[cb] += up_[cb] * cut['cuff_up'] * (f + 1) / 12; c.run(0.05, lambda t: ui, damp=4, fric=0.1)
    c.pin[cb] = 0.03
c.run(1.6, lambda t: ui, damp=3, fric=0.04, log='hang'); c.run(0.6, lambda t: ui, damp=12, fric=0.04, log='still'); print('seconds', round(time.time() - t0))
np.savez(out, x=c.x, x0=x0, sewn=sewn, start=start, flat=flat, tri=tri, panel=panel, seams=np.array(S[:seams]), top=hps + hem + 0.12, hps=hps, h=h, H=H, cuff=cuff, hem=hem, wl=wl, G=G, B=B, nx=nx, cut=sys.argv[4] if len(sys.argv) > 4 else 'suit', HW=HW, WW=WW, ov=ov, G2=np.array(cut['G']), sx=sx, sy=sy, W=W, buttons=np.array(buttons).reshape(-1, 2), roll=F['roll'], **{f'e{i}_{k}': v for i, e in enumerate(E) for k, v in e.items()})
