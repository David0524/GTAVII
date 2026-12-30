"""Men's suit trousers, straight 1974 leg: two fronts and two backs cut flat, sewn round the legs, held at the waistband, breaking over
the shoe. The export should be made with --q oldrest (standing square).  python trousers.py <export dir> <out.npz> [edge, mm] [hem width laid flat, m]"""
import sys, time; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from common import *; from cloth import Cloth
from scipy.spatial import cKDTree, ConvexHull
WOMEN = '--women' in sys.argv; sys.argv = [a for a in sys.argv if a != '--women'] # (a higher waist, held in to the hollow of the back)
d, out = sys.argv[1], sys.argv[2]; h = float(sys.argv[3]) / 1000 if len(sys.argv) > 3 else 0.01; HEM = float(sys.argv[4]) if len(sys.argv) > 4 else 0.24; o = Lead(d); J, ji = o.J, o.ji; idle = o.M['idle']
arm = np.isin(o.sj, [ji[n] for n in ji if any(s in n for s in ('arm', 'hand', 'thumb', 'index', 'middle', 'ring', 'pinky'))]); aw = (arm * o.sw).sum(1); P0 = o.pos[o.used]; P0 = P0[aw[o.used] < 0.3]
def girth(y): return ConvexHull(P0[abs(P0[:, 1] - y) < 0.012][:, [0, 2]]).area
BELT = J[ji['spine_01']][1] + (0.054 if WOMEN else 0.022); th, kn, an = J[ji['thigh_l']], J[ji['calf_l']], J[ji['foot_l']]; waist = girth(BELT); hip = max(girth(y) for y in np.arange(th[1] - 0.06, th[1] + 0.05, 0.02))
mid = P0[(abs(P0[:, 0]) < 0.012) & (P0[:, 1] < th[1])]; crotch = mid[:, 1].min(); print('waist', round(waist, 3), 'hip', round(hip, 3), 'crotch', round(crotch, 3), 'belt', round(BELT, 3))
# ---- the cut (y down from the waistband, x out from the middle) ----
D = BELT - crotch + 0.012; Yk, Yh = -(BELT - kn[1]), -(BELT - 0.081); Hq, Wq = (hip + 0.025) / 4, (waist + (0.02 if WOMEN else 0.03)) / 4
def cut(front):
    e, kw, hw, hq = (0.042, HEM / 2 - 0.018, HEM / 2 - 0.010, Hq) if front else (0.090, HEM / 2 - 0.006, HEM / 2 + 0.008, Hq + 0.006); xc = (hq - 0.045) / 2 + 0.002; rise = 0.0 if front else 0.018
    side = np.concatenate([bez((Wq, 0), (Wq + (hq - Wq) * 0.55, -0.06), (hq - 0.006, -D * 0.68)), bez((hq - 0.006, -D * 0.68), (hq + 0.001, -D - 0.03), (xc + kw, Yk))[1:], bez((xc + kw, Yk), (xc + hw, Yh))[1:]])
    inn = np.concatenate([bez((xc - hw, Yh), (xc - kw, Yk)), bez((xc - kw, Yk), (xc - kw * 1.02, -D - 0.10), (-e, -D))[1:]]); cr = bez((-e, -D), (-0.004, -D + 0.002), (0, -D + 0.075), (0 if front else 0.012, rise))
    return dict(waist=bez((0 if front else 0.012, rise), (Wq, 0)), side=side, hem=bez((xc + hw, Yh), (xc - hw, Yh)), inn=inn, crotch=cr), xc
(F, xf), (B, xb) = cut(True), cut(False); n = lambda c: max(2, round(length(c) / h)); mir = lambda c: c[::-1] * [-1, 1]
cnt = {'side': n(F['side']), 'inn': n(F['inn'])}; order = ['waist', 'side', 'hem', 'inn', 'crotch']; P, T, PN, X, E = [], [], [], [], []; base = 0
start = o.M['idle'] * 0 + np.eye(4); tr = lambda y: np.interp(-y, [0, 0.12, D, -Yk, -Yh], [0, 0, 1, 1, 1]); ax = lambda y: np.interp(-y, [BELT - th[1], -Yk, -Yh], [th[0], kn[0], an[0]]); az = lambda y: np.interp(-y, [0, BELT - th[1], -Yk, -Yh], [0.01, th[2], kn[2], an[2]])
def add(c, s, front, k):
    global base
    cur = [(q, c[q]) for q in order] if s > 0 else [(q, mir(c[q])) for q in order[::-1]]; cn = {**cnt, 'crotch': n(c['crotch']), 'waist': n(c['waist']), 'hem': n(c['hem'])}; p, t, e = piece(cur, h, cn); xc = xf if front else xb; ap = abs(p[:, 0]) if False else p[:, 0] * s
    xw = ap + tr(p[:, 1]) * (ax(p[:, 1]) - xc); x = np.c_[xw * s, BELT + p[:, 1], az(p[:, 1]) + (0.135 if front else -0.145) * (1 - 0.25 * np.clip(abs(ap - xc) / 0.12, 0, 1.2) ** 2)]
    P.append(p); T.append((t, base)); PN.append(np.full(len(p), k)); X.append(x); E.append({a: (v if s > 0 else v[::-1]) + base for a, v in e.items()}); base += len(p)
add(F, 1, True, 0); add(F, -1, True, 1); add(B, 1, False, 2); add(B, -1, False, 3)
flat, panel, x0 = np.concatenate(P), np.concatenate(PN), np.concatenate(X); tris = []
for k, (t, b) in enumerate(T): q = x0[t + b]; sg = np.sign(np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0])[:, 2].sum()) * (1 if k < 2 else -1); tris.append((t if sg > 0 else t[:, ::-1]) + b)
tri = np.concatenate(tris); S = []; sew = lambda a, b: S.extend(zip(a, b)); Fl, Fr, Bl, Br = E
sew(Fl['side'], Bl['side']); sew(Fr['side'], Br['side']); sew(Fl['inn'], Bl['inn']); sew(Fr['inn'], Br['inn']); sew(Fl['crotch'], Fr['crotch']); sew(Bl['crotch'], Br['crotch'])
xc_ = np.where(panel < 2, xf, xb); crease = abs(abs(flat[:, 0]) - xc_); stiff = np.where(crease < 0.010, 5e-6, 2.5e-4); stiff[flat[:, 1] < Yh + 0.035] = 1e-4
c = Cloth(flat, tri, panel, x0, bend=stiff, stretch=1.5e-7, rho=0.30, thick=0.0045); c.seams(S); soft = np.where(crease < 0.02, 4e-5, 1.2e-3); c.stays(0.035, soft)
foot = np.isin(o.sj, [ji[n_] for n_ in ('foot_l', 'foot_r', 'ball_l', 'ball_r')]); fw = (foot * o.sw).sum(1)
def pts(M): b = skin(M, o.pos, o.sj, o.sw); q, nn = samples(b, o.tri, vnormals(b, o.tri), k=3); f, _ = samples(np.repeat(fw[:, None], 3, 1), o.tri, np.ones_like(o.pos), k=3); a, _ = samples(np.repeat(aw[:, None], 3, 1), o.tri, np.ones_like(o.pos), k=3); m = a[:, 0] < 0.5; return q[m], nn[m], (0.0045 + 0.021 * f[:, 0])[m]
us = pts(start); ui = pts(idle); top = np.concatenate([e['waist'] for e in E]); t0 = time.time()
def held(sec, body, **k):
    for f in range(max(1, round(sec * 60))): c.pinx[top] = c.x[top]; c.pinx[top, 1] = BELT + flat[top, 1] * 0.6 + rise0; c.pin[top] = 0.4; c.run(1 / 60, body, **k)
if WOMEN:
    def cinch(x, t): q, nn, _ = CUR[0]; i = cKDTree(q).query(x)[1]; return q[i], nn[i], np.where(x[:, 1] > top_y() - 0.03, -0.009, 1e9)
    CUR = [us]; top_y = lambda: c.x[top, 1].min(); c.limit = cinch
rise0 = 0.0; held(1.4 * 0.05, lambda t: us, g=0, selfc=False, damp=6); sr = c.sr0.copy()
for f in range(80): c.sr = sr * max(0, 1 - (f + 1) / 62); c.pinx[top] = c.x[top]; c.pinx[top, 1] = BELT + flat[top, 1] * 0.6; c.pin[top] = 0.4; c.run(1 / 60, lambda t: us, g=-0.5, selfc=False, damp=6)
sewn = c.x.copy(); print('gap', round(float(np.linalg.norm(c.x[c.S[:, 0]] - c.x[c.S[:, 1]], axis=1).max() * 1000), 1), 'mm')
near = o.used[cKDTree(skin(start, o.pos, o.sj, o.sw)[o.used][aw[o.used] < 0.3]).query(c.x, k=6)[1]] if False else np.array(o.used[aw[o.used] < 0.3])[cKDTree(o.pos[o.used][aw[o.used] < 0.3]).query(c.x, k=6)[1]]; cw = np.zeros((len(c.x), len(J)))
for a in range(6):
    for b in range(4): np.add.at(cw, (np.arange(len(c.x)), o.sj[near[:, a], b]), o.sw[near[:, a], b])
aj = np.argsort(-cw, 1)[:, :4]; av = np.take_along_axis(cw, aj, 1); M0 = start; ease = lambda t: t * t * (3 - 2 * t)
for f in range(50): M1 = o.between(start, idle, ease((f + 1) / 50)); c.x = np.ascontiguousarray(skin(M1, unskin(M0, c.x, aj, av), aj, av)); u1 = pts(M1); CUR = [u1]; held(1 / 60, lambda t: u1, g=-6, damp=6, fric=0.1); M0 = M1
CUR = [ui]; held(1.6, lambda t: ui, damp=3, fric=0.12); held(0.6, lambda t: ui, damp=12, fric=0.12); print('seconds', round(time.time() - t0), 'speed', round(float(np.linalg.norm(c.v, axis=1).mean()), 3))
np.savez(out, x=c.x, x0=x0, sewn=sewn, start=start, flat=flat, tri=tri, panel=panel, seams=np.array(S), top=BELT, BELT=BELT, h=h, D=D, Yk=Yk, Yh=Yh, xf=xf, xb=xb, HEM=HEM, Hq=Hq, Wq=Wq, **{f'e{i}_{k}': v for i, e in enumerate(E) for k, v in e.items()})
