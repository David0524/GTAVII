"""Teddy's shirt: a short-sleeved cotton dress shirt cut flat (two fronts, back, two sleeves), sewn round him with the arms raised, the
arms let down, tucked behind the waistband and pulled up a little over the belt.
  python shirt.py <export dir> <out.npz> [edge length, mm]"""
import sys, time; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from common import *; from cloth import Cloth
from scipy.spatial import cKDTree
d, out = sys.argv[1], sys.argv[2]; h = float(sys.argv[3]) / 1000 if len(sys.argv) > 3 else 0.01; o = Lead(d); J, ji = o.J, o.ji
arm = np.isin(o.sj, [ji[n] for n in ji if any(s in n for s in ('arm', 'hand', 'thumb', 'index', 'middle', 'ring', 'pinky'))]); aw = (arm * o.sw).sum(1)
from scipy.spatial import ConvexHull
def girth(y): p = o.pos[o.used]; return ConvexHull(p[(abs(p[:, 1] - y) < 0.012) & (aw[o.used] < 0.3)][:, [0, 2]]).area
nk = J[ji['neck_01']]; ua = J[ji['upperarm_l']]; el = J[ji['lowerarm_l']]; BELT = J[ji['spine_01']][1] + 0.022; belt = BELT - 0.02
hps = nk[1] + 0.022; chest = max(girth(y) for y in np.arange(ua[1] - 0.16, ua[1] - 0.05, 0.02)); waist = girth(belt)
# ---- the cut ----
W = (chest + 0.12) / 4; WW = (waist + 0.11) / 4; sx, sy = ua[0] + 0.012, 0.052; nx = 0.078; ah = -0.235; hem = belt - 0.17 - hps
def body_curves(front):
    nd = -0.085 if front else -0.02; dip = 0.026 if front else 0.014
    side = np.concatenate([bez((W, ah), (WW, belt - hps + 0.02)), bez((WW, belt - hps + 0.02), (WW + 0.025, hem))[1:]])
    armh = bez((sx, -sy), (sx - dip, ah * 0.55), (sx - dip * 0.6, ah - 0.004), (W, ah)); neck = bez((0, nd), (nx * 0.72, nd), (nx, -0.03 if front else -0.012), (nx, 0))
    return dict(neck=neck, sh=bez((nx, 0), (sx, -sy)), arm=armh, side=side, hem=bez((WW + 0.025, hem), (0, hem)), mid=bez((0, hem), (0, nd)))
F, B = body_curves(True), body_curves(False); Lf, Lb = length(F['arm']), length(B['arm']); bw = 0.181; sl = 0.235; hw = 0.156
def cap(H, s): return bez((s * bw, 0), (s * bw * 0.58, 0.0), (s * bw * 0.52, H), (0, H))
lo, hi = 0.05, 0.2
for _ in range(40): H = (lo + hi) / 2; lo, hi = (H, hi) if length(cap(H, 1)) * 2 < (Lf + Lb) * 1.02 else (lo, H)
print('chest', round(chest, 3), 'waist', round(waist, 3), 'armholes', round(Lf, 3), round(Lb, 3), 'cap', round(H, 3))
n = lambda c: max(2, round(length(c) / h)); cnt = {'sh': n(F['sh']), 'side': n(F['side']), 'armf': n(F['arm']), 'armb': n(B['arm']), 'mid': n(F['mid']), 'under': max(2, round((sl - H) / h))}
mir = lambda c: c[::-1] * [-1, 1]
fl = [('neck', F['neck']), ('sh', F['sh']), ('armf', F['arm']), ('side', F['side']), ('hem', F['hem']), ('mid', F['mid'])]
fr = [('mid', mir(F['mid'])), ('hem', mir(F['hem'])), ('side', mir(F['side'])), ('armf', mir(F['arm'])), ('sh', mir(F['sh'])), ('neck', mir(F['neck']))]
bk = [('neck', B['neck']), ('sh', B['sh']), ('armb', B['arm']), ('side', B['side']), ('hem', np.concatenate([B['hem'], mir(B['hem'])[1:]])), ('side2', mir(B['side'])), ('armb2', mir(B['arm'])), ('sh2', mir(B['sh'])), ('neck2', mir(B['neck']))]
slv = [('armf', cap(H, 1)), ('armb', cap(H, -1)[::-1]), ('ub', bez((-bw, 0), (-hw, H - sl))), ('cuff', bez((-hw, H - sl), (hw, H - sl))), ('uf', bez((hw, H - sl), (bw, 0)))]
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
add(fl, torso(0.185), 0); add(fr, torso(0.185), 1); add(bk, torso(-0.165), 2); add(slv, sleeve(1), 3); add(slv, sleeve(-1), 4)
flat = np.concatenate(P); panel = np.concatenate(PN); x0 = np.concatenate(X)
# outward: every piece turned so its outside faces away from the body
tris = []
for k, (t, b) in enumerate(T):
    q = x0[t + b]; nrm = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]); c = q.mean(1); ref = np.array([0, 0, 1.]) if k < 2 else np.array([0, 0, -1.]) if k == 2 else None
    if ref is None: ctr = c.mean(0); s = 1 if k == 3 else -1; Mu = start[ji['upperarm_l' if s > 0 else 'upperarm_r']][:3, :3]; ax = Mu @ ((el - ua) * [s, 1, 1]); ax /= np.linalg.norm(ax); r = c - ctr; r -= (r @ ax)[:, None] * ax; sg = np.sign((nrm * r).sum())
    else: sg = np.sign((nrm @ ref).sum())
    tris.append((t if sg > 0 else t[:, ::-1]) + b)
tri = np.concatenate(tris); S = []
sew = lambda a, b: S.extend(zip(a, b))
Fl, Fr, Bk, Sl, Sr = E
sew(Fl['sh'], Bk['sh']); sew(Fr['sh'], Bk['sh2']); sew(Fl['side'], Bk['side']); sew(Fr['side'], Bk['side2'])
sew(Sl['armf'], Fl['armf'][::-1]); sew(Sl['armb'], Bk['armb']); sew(Sr['armf'], Fr['armf']); sew(Sr['armb'], Bk['armb2'][::-1])
sew(Sl['ub'], Sl['uf'][::-1]); sew(Sr['ub'], Sr['uf'][::-1])
opening = 0.105; ml, mr = Fl['mid'], Fr['mid'][::-1]; fy = flat[ml][:, 1]; keep = fy < F['neck'][0][1] - opening + 0.0; sew(ml[keep], mr[keep]) # (buttoned up to the second button)
stiff = np.full(len(flat), 1e-3); stiff[(panel < 2) & (abs(flat[:, 0]) < 0.022)] = 2e-5 # (the placket: three layers)
hemy = H - sl; stiff[(panel > 2) & (flat[:, 1] < hemy + 0.022)] = 5e-5
c = Cloth(flat, tri, panel, x0, bend=stiff, thick=0.0035 if h > 0.007 else 0.003); c.seams(S)
bn = lambda M: (lambda p: samples(p, o.tri, vnormals(p, o.tri)))(skin(M, o.pos, o.sj, o.sw))
Ps, Ns = bn(start); t0 = time.time(); clear = 0.004
c.run(1.3, lambda t: (Ps, Ns, clear), g=-1.0, sew=1.4, selfc=False, damp=6, log='sew')
c.run(0.5, lambda t: (Ps, Ns, clear), g=-4, damp=5, log='rest')
sewn = c.x.copy(); ease = lambda t: t * t * (3 - 2 * t)
c.run(1.4, lambda t: (*bn(o.between(start, idle, ease(t))), clear), g=-6, damp=4, log='arms')
Pi, Ni = bn(idle)
# the waistband: the tails held in behind the trousers, then lifted over the belt for the slack
q = skin(idle, o.kpos, o.ksj, o.ksw); kt = o.ktri[(o.kslot[o.ktri[:, 0]] == 2) & (abs(q[o.ktri[:, 0], 0]) < 0.3)]; Pt, Nt = samples(q, kt, vnormals(q, kt)); top = BELT; print('waistband top', round(top, 3), 'belt', round(belt, 3)); kd = cKDTree(Pt)
def tucked(x, t): dd, i = kd.query(x); ld = np.where((x[:, 1] < top - 0.004) & (dd < 0.12), 0.003, 1e9); return Pt[i], Nt[i], ld
c.limit = tucked; c.run(1.0, lambda t: (Pi, Ni, 0.0015), damp=4, log='tuck')
low = c.x[:, 1] < top - 0.03; c.pin[low] = 0.2; from_ = c.x.copy(); c.pinx = from_.copy()
for f in range(8): c.pinx[low, 1] = from_[low, 1] + 0.017 * (f + 1) / 8; c.run(0.06, lambda t: (Pi, Ni, 0.0015), damp=4)
c.run(1.2, lambda t: (Pi, Ni, 0.0015), damp=3, log='hang'); c.run(0.5, lambda t: (Pi, Ni, 0.0015), damp=12, log='still')
print('seconds', round(time.time() - t0))
np.savez(out, x=c.x, sewn=sewn, start=start, nd=F['neck'][0][1], nx=nx, x0=x0, flat=flat, tri=tri, panel=panel, seams=np.array(S), top=top, belt=belt, h=h, H=H, sl=sl, hemy=hemy, opening=opening, **{f'e{i}_{k}': v for i, e in enumerate(E) for k, v in e.items()})
