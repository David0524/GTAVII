"""Teddy's shirt: a short-sleeved cotton dress shirt cut flat (two fronts, back, two sleeves), sewn round him with the arms raised, the
arms let down, tucked behind the waistband and pulled up a little over the belt.
The same cut, by style, makes the shared men's shirts (long or rolled sleeves, a neck buttoned up for a tie, a polo or a T-shirt worn out).
  python shirt.py <export dir> <out.npz> [edge length, mm] [style]"""
import os, sys, time; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from common import *; from cloth import Cloth
from scipy.spatial import cKDTree
BASE = dict(sleeve='short', opening=0.105, nx=0.078, nd=-0.085, tuck=True, chest=0.12, waist=0.11, bend=1e-3, bw=0.181, hw=0.156, sl=0.235, hemdrop=0.17)
STYLES = dict(khaki={}, tie=dict(opening=0.0, nx=0.071, nd=-0.068), long=dict(sleeve='long', opening=0.095), longtie=dict(sleeve='long', opening=0.0, nx=0.071, nd=-0.068), rolled=dict(sleeve='rolled', opening=0.105, chest=0.14, waist=0.13),
              out=dict(tuck=False, chest=0.13, waist=0.16, bend=1.5e-3, hemdrop=0.17), polo=dict(opening=0.125, nd=-0.078, tuck=False, chest=0.115, waist=0.14, bend=3e-3, hw=0.15, sl=0.225, hemdrop=0.15), tee=dict(opening=0.0, nx=0.082, nd=-0.075, tuck=False, chest=0.115, waist=0.13, bend=4e-3, hw=0.152, sl=0.215, hemdrop=0.15))
STY = sys.argv[4] if len(sys.argv) > 4 else 'khaki'; ST = {**BASE, **STYLES[STY]}; LONG = ST['sleeve'] != 'short'
d, out = sys.argv[1], sys.argv[2]; h = float(sys.argv[3]) / 1000 if len(sys.argv) > 3 else 0.01; o = Lead(d)
if os.environ.get('TROUSERS'): # (over or into the hung trousers, trousers_kit.py)
    tp = np.load(os.environ['TROUSERS']); o.kpos = tp['rest']; o.ksj = tp['sj']; o.ksw = tp['sw'] / 255.; o.ktri = tp['tri']; o.kslot = np.full(len(o.kpos), 2); o.kpiece = np.ones(len(o.kpos), int)
J, ji = o.J, o.ji
arm = np.isin(o.sj, [ji[n] for n in ji if any(s in n for s in ('arm', 'hand', 'thumb', 'index', 'middle', 'ring', 'pinky'))]); aw = (arm * o.sw).sum(1)
from scipy.spatial import ConvexHull
def girth(y): p = o.pos[o.used]; return ConvexHull(p[(abs(p[:, 1] - y) < 0.012) & (aw[o.used] < 0.3)][:, [0, 2]]).area
nk = J[ji['neck_01']]; ua = J[ji['upperarm_l']]; el = J[ji['lowerarm_l']]; BELT = J[ji['spine_01']][1] + 0.022; belt = BELT - 0.02
hps = nk[1] + 0.022; chest = max(girth(y) for y in np.arange(ua[1] - 0.16, ua[1] - 0.05, 0.02)); waist = girth(belt)
# ---- the cut ----
W = (chest + ST['chest']) / 4; WW = (waist + ST['waist']) / 4; sx, sy = ua[0] + 0.012, 0.052; nx = ST['nx']; ah = -0.235; hem = belt - ST['hemdrop'] - hps; HW = WW + 0.025 if ST['tuck'] else max(WW, (girth(hps + hem + 0.02) + 0.085) / 4)
def body_curves(front):
    nd = ST['nd'] if front else -0.02; dip = 0.026 if front else 0.014
    side = np.concatenate([bez((W, ah), (WW, belt - hps + 0.02)), bez((WW, belt - hps + 0.02), (HW, hem))[1:]])
    armh = bez((sx, -sy), (sx - dip, ah * 0.55), (sx - dip * 0.6, ah - 0.004), (W, ah)); neck = bez((0, nd), (nx * 0.72, nd), (nx, -0.03 if front else -0.012), (nx, 0))
    return dict(neck=neck, sh=bez((nx, 0), (sx, -sy)), arm=armh, side=side, hem=bez((HW, hem), (0, hem)), mid=bez((0, hem), (0, nd)))
F, B = body_curves(True), body_curves(False); Lf, Lb = length(F['arm']), length(B['arm']); bw, sl, hw = ST['bw'], ST['sl'], ST['hw']; ha = J[ji['hand_l']]; La = np.linalg.norm(el - ua); Lh = np.linalg.norm(ha - el)
if LONG: sl = La + Lh + 0.062 if ST['sleeve'] == 'long' else La + 0.085
def cap(H, s): return bez((s * bw, 0), (s * bw * 0.58, 0.0), (s * bw * 0.52, H), (0, H))
lo, hi = 0.05, 0.2
for _ in range(40): H = (lo + hi) / 2; lo, hi = (H, hi) if length(cap(H, 1)) * 2 < (Lf + Lb) * 1.02 else (lo, H)
print('chest', round(chest, 3), 'waist', round(waist, 3), 'armholes', round(Lf, 3), round(Lb, 3), 'cap', round(H, 3))
n = lambda c: max(2, round(length(c) / h)); 
def under(s):
    if not LONG: return bez((s * bw, 0), (s * hw, H - sl))
    ey = H - La - 0.02; cu = H - sl
    return np.array([(s * bw, 0), (s * 0.158, ey), (s * 0.136, cu + 0.070), (s * 0.114, cu + 0.060), (s * 0.114, cu)]) if ST['sleeve'] == 'long' else np.array([(s * bw, 0), (s * 0.160, ey + 0.03), (s * 0.150, cu)]) # (a buttoned cuff takes the sleeve's end in)
if LONG: hw = abs(under(1)[-1, 0])
cnt = {'sh': n(F['sh']), 'side': n(F['side']), 'armf': n(F['arm']), 'armb': n(B['arm']), 'mid': n(F['mid']), 'under': max(2, round(length(under(1)) / h))}
mir = lambda c: c[::-1] * [-1, 1]
fl = [('neck', F['neck']), ('sh', F['sh']), ('armf', F['arm']), ('side', F['side']), ('hem', F['hem']), ('mid', F['mid'])]
fr = [('mid', mir(F['mid'])), ('hem', mir(F['hem'])), ('side', mir(F['side'])), ('armf', mir(F['arm'])), ('sh', mir(F['sh'])), ('neck', mir(F['neck']))]
bk = [('neck', B['neck']), ('sh', B['sh']), ('armb', B['arm']), ('side', B['side']), ('hem', np.concatenate([B['hem'], mir(B['hem'])[1:]])), ('side2', mir(B['side'])), ('armb2', mir(B['arm'])), ('sh2', mir(B['sh'])), ('neck2', mir(B['neck']))]
slv = [('armf', cap(H, 1)), ('armb', cap(H, -1)[::-1]), ('ub', under(-1)), ('cuff', bez((-hw, H - sl), (hw, H - sl))), ('uf', under(1)[::-1])]
cnt.update(side2=cnt['side'], armb2=cnt['armb'], sh2=cnt['sh'], ub=cnt['under'], uf=cnt['under'])
# ---- round him: fronts before, back behind, sleeves as tubes on the arms raised a little below level ----
start = o.turned({'upperarm_l': [0, 0, 32], 'upperarm_r': [0, 0, -32]}); idle = o.M['idle']
P, T, PN, X, E = [], [], [], [], []; base = 0; zf = o.pos[o.used][aw[o.used] < 0.2][:, 2]
def add(curves, place, k):
    global base
    p, t, e = piece(curves, h, cnt); x = place(p); P.append(p); T.append((t, base)); PN.append(np.full(len(p), k)); X.append(x); E.append({a: v + base for a, v in e.items()}); base += len(p)
def torso(z):
    def f(p): r = np.clip(abs(p[:, 0]) / 0.25, 0, 1.1); return np.c_[p[:, 0], hps + 0.012 + p[:, 1], z * (1 - 0.35 * r ** 2) + 0.01]
    return f
def sleeve(s):
    Mu = start[ji['upperarm_l' if s > 0 else 'upperarm_r']]; a0 = J[ji['upperarm_l' if s > 0 else 'upperarm_r']]; e0 = J[ji['lowerarm_l' if s > 0 else 'lowerarm_r']]; a = Mu[:3, :3] @ a0 + Mu[:3, 3]; e = Mu[:3, :3] @ e0 + Mu[:3, 3]; ax = (e - a) / np.linalg.norm(e - a); z = np.array([0, 0, 1.]); u = np.cross(z, ax) * s; u /= np.linalg.norm(u); r = bw / np.pi
    def f(p): th = p[:, 0] / r; return a + 0.012 * u + ax * (H + 0.012 - p[:, 1])[:, None] + r * (np.cos(th)[:, None] * u + np.sin(th)[:, None] * z)
    return f
def J_at(M, j): return M[ji[j]][:3, :3] @ J[ji[j]] + M[ji[j]][:3, 3]
def longsleeve(s):
    k = 'l' if s > 0 else 'r'; a, e, w_ = (J_at(start, f'{n_}_{k}') for n_ in ('upperarm', 'lowerarm', 'hand')); ax1 = (e - a) / La; ax2 = (w_ - e) / Lh; z = np.array([0, 0, 1.]); u1 = np.cross(z, ax1) * s; u1 /= np.linalg.norm(u1); f1 = np.cross(ax1, u1); f1 *= np.sign(f1[2])
    v = np.cross(ax1, ax2); R = Rot.from_rotvec(v / (np.linalg.norm(v) + 1e-12) * np.arccos(np.clip(ax1 @ ax2, -1, 1))); u2, f2 = R.apply(u1), R.apply(f1); uy, ux = -under(1)[:, 1], under(1)[:, 0]
    def g(p):
        t = H + 0.012 - p[:, 1]; b = np.clip((t - La + 0.05) / 0.1, 0, 1)[:, None]; c = np.where((t < La)[:, None], a + ax1 * t[:, None], e + ax2 * (t - La)[:, None]); half = np.interp(-p[:, 1], np.r_[-H, uy], np.r_[bw, ux]); th = p[:, 0] / half * np.pi; r = (half / np.pi)[:, None]; U = u1 * (1 - b) + u2 * b; V = f1 * (1 - b) + f2 * b
        return c + 0.008 * U + r * (np.cos(th)[:, None] * U + np.sin(th)[:, None] * V)
    return g
if LONG: sleeve = longsleeve
add(fl, torso(0.185), 0); add(fr, torso(0.185), 1); add(bk, torso(-0.165), 2); add(slv, sleeve(1), 3); add(slv, sleeve(-1), 4)
flat = np.concatenate(P); panel = np.concatenate(PN); x0 = np.concatenate(X)
# outward: every piece turned so its outside faces away from the body
tris = []
for k, (t, b) in enumerate(T):
    q = x0[t + b]; nrm = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]); c = q.mean(1); ref = np.array([0, 0, 1.]) if k < 2 else np.array([0, 0, -1.]) if k == 2 else None
    if ref is None: ctr = c.mean(0); s = 1 if k == 3 else -1; Mu = start[ji['upperarm_l' if s > 0 else 'upperarm_r']][:3, :3]; ax = Mu @ ((el - ua) * [s, 1, 1]); ax /= np.linalg.norm(ax); up_ = flat[t + b][:, :, 1].mean(1) > (H - La + 0.05 if LONG else -9); ctr = J_at(start, 'upperarm_l' if s > 0 else 'upperarm_r') if LONG else ctr; r = c - ctr; r -= (r @ ax)[:, None] * ax; sg = np.sign((nrm * r)[up_].sum())
    else: sg = np.sign((nrm @ ref).sum())
    tris.append((t if sg > 0 else t[:, ::-1]) + b)
tri = np.concatenate(tris); S = []
sew = lambda a, b: S.extend(zip(a, b))
Fl, Fr, Bk, Sl, Sr = E
sew(Fl['sh'], Bk['sh']); sew(Fr['sh'], Bk['sh2']); sew(Fl['side'], Bk['side']); sew(Fr['side'], Bk['side2'])
sew(Sl['armf'], Fl['armf'][::-1]); sew(Sl['armb'], Bk['armb']); sew(Sr['armf'], Fr['armf']); sew(Sr['armb'], Bk['armb2'][::-1])
sew(Sl['ub'], Sl['uf'][::-1]); sew(Sr['ub'], Sr['uf'][::-1])
opening = ST['opening']; ml, mr = Fl['mid'], Fr['mid'][::-1]; fy = flat[ml][:, 1]; keep = fy < F['neck'][0][1] - opening + (0.0 if opening else 1.0); sew(ml[keep], mr[keep]) # (buttoned up to the second button)
stiff = np.full(len(flat), ST['bend']); stiff[(panel < 2) & (abs(flat[:, 0]) < 0.022) & ((flat[:, 1] > ST['nd'] - 0.15) if not ST['tuck'] else True)] = 2e-5 if ST['bend'] < 4e-3 else 4e-3 # (the placket: three layers)
hemy = H - sl; stiff[(panel > 2) & (flat[:, 1] < hemy + (0.06 if LONG else 0.022))] = 5e-5
if not ST['tuck']: stiff[(panel < 3) & (flat[:, 1] < hem + 0.022)] = 1e-4
c = Cloth(flat, tri, panel, x0, bend=stiff, thick=0.0035 if h > 0.007 else 0.003); c.seams(S)
bn = lambda M: (lambda p: samples(p, o.tri, vnormals(p, o.tri)))(skin(M, o.pos, o.sj, o.sw))
if STY != 'khaki': # (the same points in every pose; worn out, the trousers and their waistband lie under it)
    kt_ = o.ktri[(o.kslot[o.ktri[:, 0]] == 2) & (abs(o.kpos[o.ktri[:, 0], 0]) < 0.4)] if not ST['tuck'] else None
    if kt_ is not None: q_ = skin(idle, o.kpos, o.ksj, o.ksw); P_, N_ = samples(q_, kt_, vnormals(q_, kt_), k=2); c_ = P_.mean(0); r_ = (P_ - c_) * [1, 0, 1]; r_ /= np.linalg.norm(r_, axis=1, keepdims=True); kok_ = (P_[:, 1] < BELT - 0.004) & ((N_ * r_).sum(1) > 0.4) # (not the waistband's own edge: it stuck out as a knob at the navel)
    def bn(M):
        p = skin(M, o.pos, o.sj, o.sw); A = samples(p, o.tri, vnormals(p, o.tri), k=3)
        if kt_ is None: return A
        q = skin(M, o.kpos, o.ksj, o.ksw); B_ = samples(q, kt_, vnormals(q, kt_), k=2); B_ = (B_[0][kok_], B_[1][kok_]); return np.concatenate([A[0], B_[0]]), np.concatenate([A[1], B_[1]])
Ps, Ns = bn(start); t0 = time.time(); clear = 0.004
c.run(1.3, lambda t: (Ps, Ns, clear), g=-1.0, sew=1.4, selfc=False, damp=6, log='sew')
c.run(0.5, lambda t: (Ps, Ns, clear), g=-4, damp=5, log='rest')
sewn = c.x.copy(); ease = lambda t: t * t * (3 - 2 * t)
if STY == 'khaki': c.run(1.4, lambda t: (*bn(o.between(start, idle, ease(t))), clear), g=-6, damp=4, log='arms')
else: # (carried with the arms, as in jacket.py)
    near = o.used[cKDTree(skin(start, o.pos, o.sj, o.sw)[o.used]).query(c.x, k=6)[1]]; cw_ = np.zeros((len(c.x), len(J)))
    for a in range(6):
        for b in range(4): np.add.at(cw_, (np.arange(len(c.x)), o.sj[near[:, a], b]), o.sw[near[:, a], b])
    aj = np.argsort(-cw_, 1)[:, :4]; av = np.take_along_axis(cw_, aj, 1); M0 = start
    for f in range(100): M1 = o.between(start, idle, ease((f + 1) / 100)); c.x = np.ascontiguousarray(skin(M1, unskin(M0, c.x, aj, av), aj, av)); u1 = bn(M1); c.run(1 / 60, lambda t: (*u1, clear), g=-6, damp=5, fric=0.1); M0 = M1
Pi, Ni = bn(idle)
# the waistband: the tails held in behind the trousers, then lifted over the belt for the slack
q = skin(idle, o.kpos, o.ksj, o.ksw); kt = o.ktri[(o.kslot[o.ktri[:, 0]] == 2) & (abs(q[o.ktri[:, 0], 0]) < 0.3)]; Pt, Nt = samples(q, kt, vnormals(q, kt)); top = BELT; print('waistband top', round(top, 3), 'belt', round(belt, 3)); kd = cKDTree(Pt)
def tucked(x, t): dd, i = kd.query(x); ld = np.where((x[:, 1] < top - 0.004) & (dd < 0.12) & (panel < 3), 0.003, 1e9); return Pt[i], Nt[i], ld
if ST['tuck']:
    c.limit = tucked; c.run(1.0, lambda t: (Pi, Ni, 0.0015), damp=4, log='tuck')
    low = (c.x[:, 1] < top - 0.03) & (panel < 3); # (not a cuff hanging beside the hip)
    c.pin[low] = 0.2; from_ = c.x.copy(); c.pinx = from_.copy()
    for f in range(8): c.pinx[low, 1] = from_[low, 1] + 0.017 * (f + 1) / 8; c.run(0.06, lambda t: (Pi, Ni, 0.0015), damp=4)
hc = 0.0015 if ST['tuck'] else 0.003
c.run(1.2, lambda t: (Pi, Ni, hc), damp=3, log='hang'); c.run(0.5, lambda t: (Pi, Ni, hc), damp=12, log='still')
print('seconds', round(time.time() - t0))
np.savez(out, x=c.x, sewn=sewn, start=start, nd=F['neck'][0][1], nx=nx, x0=x0, flat=flat, tri=tri, panel=panel, seams=np.array(S), top=top, belt=belt, h=h, H=H, sl=sl, hemy=hemy, opening=opening, style=STY, hem=hem, sx=sx, sy=sy, hps=hps, **{f'e{i}_{k}': v for i, e in enumerate(E) for k, v in e.items()})
