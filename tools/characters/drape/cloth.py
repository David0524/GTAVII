"""Cloth: extended position-based dynamics in small steps (Macklin et al. 2016, 2019), one pass per step. Stretch along the edges and
across each pair of triangles (shear and bending) against the flat piece's own lengths, seams pulled together, the body and the clothes
under it as points with normals, cloth against cloth by points. Needs numba."""
import numpy as np
from common import cross2
from numba import njit
from scipy.spatial import cKDTree

@njit(cache=True, fastmath=True)
def steps(x, v, w, E, L, al, comp, S, sr, sal, cp, cn, cd, fric, selfp, sd, pin, pinx, g, dt, n, damp, lim, limn, limd, vmax):
    N = len(x); ne = len(E); k0 = 1.0 - damp * dt
    for it in range(n):
        p = x.copy()
        for i in range(N):
            if w[i] > 0:
                v[i, 1] += g * dt; s = np.sqrt(v[i, 0] ** 2 + v[i, 1] ** 2 + v[i, 2] ** 2); k = k0 * (vmax / s if s > vmax else 1.0)
                for c in range(3): v[i, c] *= k; x[i, c] += v[i, c] * dt
            if pin[i] >= 0: 
                for c in range(3): x[i, c] += (pinx[i, c] - x[i, c]) * pin[i]
        for e in range(ne):
            a = E[e, 0]; b = E[e, 1]; dx = x[a, 0] - x[b, 0]; dy = x[a, 1] - x[b, 1]; dz = x[a, 2] - x[b, 2]; l = np.sqrt(dx * dx + dy * dy + dz * dz) + 1e-12; c = l - L[e]
            if al[e] < 0 and c >= 0: continue # (a stay: holds the cloth from folding, lets it stretch)
            ac = abs(al[e]) * (comp if c < 0 else 1.0) / (dt * dt); ws = w[a] + w[b]
            if ws == 0: continue
            q = -c / (ws + ac) / l; x[a, 0] += w[a] * q * dx; x[a, 1] += w[a] * q * dy; x[a, 2] += w[a] * q * dz; x[b, 0] -= w[b] * q * dx; x[b, 1] -= w[b] * q * dy; x[b, 2] -= w[b] * q * dz
        for e in range(len(S)):
            a = S[e, 0]; b = S[e, 1]; dx = x[a, 0] - x[b, 0]; dy = x[a, 1] - x[b, 1]; dz = x[a, 2] - x[b, 2]; l = np.sqrt(dx * dx + dy * dy + dz * dz) + 1e-12; c = l - sr[e]
            if c <= 0: continue
            q = -c / (w[a] + w[b] + sal / (dt * dt)) / l
            for k in range(3): d = (dx, dy, dz)[k]; x[a, k] += w[a] * q * d; x[b, k] -= w[b] * q * d
        for e in range(len(selfp)):
            a = selfp[e, 0]; b = selfp[e, 1]; dx = x[a, 0] - x[b, 0]; dy = x[a, 1] - x[b, 1]; dz = x[a, 2] - x[b, 2]; l = np.sqrt(dx * dx + dy * dy + dz * dz) + 1e-12
            if l < sd[e]:
                q = 0.25 * (sd[e] - l) / l
                for k in range(3): d = (dx, dy, dz)[k]; x[a, k] += q * d; x[b, k] -= q * d
        for i in range(N):
            if w[i] == 0: continue
            if limd[i] < 1e8: # (held in by the layer over it)
                c = (x[i, 0] - lim[i, 0]) * limn[i, 0] + (x[i, 1] - lim[i, 1]) * limn[i, 1] + (x[i, 2] - lim[i, 2]) * limn[i, 2] + limd[i]
                if c > 0:
                    for k in range(3): x[i, k] -= min(c, 0.002) * limn[i, k]
            c = cd[i] - ((x[i, 0] - cp[i, 0]) * cn[i, 0] + (x[i, 1] - cp[i, 1]) * cn[i, 1] + (x[i, 2] - cp[i, 2]) * cn[i, 2])
            if c > 0:
                m = min(c, 0.003)
                for k in range(3): x[i, k] += m * cn[i, k]
                tx = x[i, 0] - p[i, 0]; ty = x[i, 1] - p[i, 1]; tz = x[i, 2] - p[i, 2]; nn = tx * cn[i, 0] + ty * cn[i, 1] + tz * cn[i, 2]; tx -= nn * cn[i, 0]; ty -= nn * cn[i, 1]; tz -= nn * cn[i, 2]; tl = np.sqrt(tx * tx + ty * ty + tz * tz) + 1e-12
                f = min(1.0, fric * c / tl); x[i, 0] -= f * tx; x[i, 1] -= f * ty; x[i, 2] -= f * tz
        for i in range(N):
            for c in range(3): v[i, c] = (x[i, c] - p[i, c]) / dt

class Cloth:
    def __init__(o, flat, tri, panel, x, stretch=2e-7, bend=2e-5, rho=0.16, thick=0.003, grain=None):
        o.flat, o.tri, o.panel, o.x = flat, tri, panel, x.astype(float).copy(); o.v = np.zeros_like(o.x); n = len(x); a = np.zeros(n)
        ar = 0.5 * abs(cross2(flat[tri[:, 1]] - flat[tri[:, 0]], flat[tri[:, 2]] - flat[tri[:, 0]])); [np.add.at(a, tri[:, k], ar / 3) for k in range(3)]
        o.w = 1 / np.maximum(a * rho, 1e-7); o.thick = thick; adj = {}; E = {}
        for t in tri:
            for k in range(3): i, j, l = t[k], t[(k + 1) % 3], t[(k + 2) % 3]; adj.setdefault((min(i, j), max(i, j)), []).append(l)
        e = np.array(list(adj)); b = np.array([v for v in adj.values() if len(v) == 2]); bend = np.broadcast_to(bend, n) if np.ndim(bend) else np.full(n, bend)
        o.E = np.concatenate([e, b]); o.L = np.linalg.norm(flat[o.E[:, 0]] - flat[o.E[:, 1]], axis=1); o.al = np.r_[np.full(len(e), stretch), bend[b].mean(1)]
        r = np.random.default_rng(0).permutation(len(o.E)); o.E, o.L, o.al = o.E[r], o.L[r], o.al[r]; o.S = np.zeros((0, 2), int); o.sr = np.zeros(0); o.pin = np.full(n, -1.); o.pinx = o.x.copy(); o.limit = None; o.edge = np.median(o.L)
    def seams(o, S):
        o.S = np.array(S); o.sr0 = np.linalg.norm(o.x[o.S[:, 0]] - o.x[o.S[:, 1]], axis=1); o.sr = o.sr0.copy()
        o.sewd = np.full(len(o.x), 9.); on = np.unique(o.S)
        for q in np.unique(o.panel): m = np.where(o.panel == q)[0]; s = on[o.panel[on] == q]; o.sewd[m] = cKDTree(o.flat[s]).query(o.flat[m])[0] if len(s) else 9.
    def stays(o, r, soft):
        """canvas and pads: each point held off points of its piece about r away, softness per point (a big fold costs, a gentle bend hardly)"""
        E = []
        for q in np.unique(o.panel):
            m = np.where(o.panel == q)[0]; k = cKDTree(o.flat[m])
            for a in np.arange(8) / 8 * np.pi: d, i = k.query(o.flat[m] + r * np.array([np.cos(a), np.sin(a)])); ok = d < o.edge * 0.7; E.append(np.c_[m[ok], m[i[ok]]])
        E = np.concatenate(E); E = E[np.maximum(soft[E[:, 0]], soft[E[:, 1]]) < 1]; r_ = np.random.default_rng(2).permutation(len(E)); E = E[r_]; o.E = np.concatenate([o.E, E]); o.L = np.r_[o.L, np.linalg.norm(o.flat[E[:, 0]] - o.flat[E[:, 1]], axis=1)]; o.al = np.r_[o.al, -np.maximum(soft[E[:, 0]], soft[E[:, 1]])]
    def run(o, sec, body, g=-9.81, sew=None, fric=0.35, selfc=True, damp=2.0, sub=20, comp=1.0, fps=60, vmax=2.0, log=None):
        """body(t in 0..1) -> (points, normals, clearance per point)"""
        F = max(1, round(sec * fps)); dt = 1 / fps / sub
        for f in range(F):
            t = (f + 1) / F; P, N, C = body(t); k = cKDTree(P); d, i = k.query(o.x, k=1, workers=-1)
            if getattr(o, 'shy', None) and o.shy[0].any(): m, a = o.shy; ok = np.where(~a)[0]; i[m] = ok[cKDTree(P[ok]).query(o.x[m], workers=-1)[1]] # (a skirt does not feel the hands beside it)
            if sew: o.sr = o.sr0 * max(0, 1 - t * sew)
            sp = np.zeros((0, 2), int); sd = np.zeros(0)
            if selfc:
                sp = cKDTree(o.x).query_pairs(o.thick * 2.2, output_type='ndarray'); same = o.panel[sp[:, 0]] == o.panel[sp[:, 1]]; fd = np.linalg.norm(o.flat[sp[:, 0]] - o.flat[sp[:, 1]], axis=1); sp = sp[~same | (fd > o.thick * 3.5)]
                if len(o.S): same = o.panel[sp[:, 0]] == o.panel[sp[:, 1]]; sp = sp[same | (o.sewd[sp[:, 0]] + o.sewd[sp[:, 1]] > o.thick * 4)] # (beside a seam the two pieces lie close)
                sd = np.full(len(sp), o.thick * 1.6)
            if o.limit: lp, ln, ld = o.limit(o.x, t)
            else: lp = ln = o.x; ld = np.full(len(o.x), 1e9)
            steps(o.x, o.v, o.w, o.E, o.L, o.al, comp, o.S, o.sr, 1e-8, P[i], N[i], C[i] if np.ndim(C) else np.full(len(o.x), C), fric, sp, sd, o.pin, o.pinx, g, dt, sub, damp, np.ascontiguousarray(lp), np.ascontiguousarray(ln), ld, vmax)
            if log and f % 15 == 0: print(log, f, 'speed', round(float(np.linalg.norm(o.v, axis=1).mean()), 3), 'gap', round(float(np.linalg.norm(o.x[o.S[:, 0]] - o.x[o.S[:, 1]], axis=1).max() * 1000), 1) if len(o.S) else '', flush=True)
