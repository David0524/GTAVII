"""Reading tools/characters/drape/export.ts, skinning, poses between rest and a pose, panel meshes and drawings of the result."""
import json, numpy as np
from scipy.spatial import Delaunay
from scipy.spatial.transform import Rotation as Rot, Slerp

class Lead:
    def __init__(o, d):
        r = lambda n, t: np.fromfile(f'{d}/{n}', t); m = json.load(open(f'{d}/meta.json')); o.meta = m; o.dir = d; up = np.array([0, m['lift'], 0])
        o.pos = r('body_pos.f32', 'f4').reshape(-1, 3).astype(float) + up; o.sj = r('body_skinJ.u8', 'u1').reshape(-1, 4); o.sw = r('body_skinW.u8', 'u1').reshape(-1, 4) / 255.
        o.tri = r('body_tri.u32', 'u4').reshape(-1, 3).astype(int); o.J = r('joints.f32', 'f4').reshape(-1, 3).astype(float) + up
        o.kpos = r('kit_pos.f32', 'f4').reshape(-1, 3).astype(float) + up; o.ksj = r('kit_sj.u8', 'u1').reshape(-1, 4); o.ksw = r('kit_sw.f32', 'f4').reshape(-1, 4)
        o.kslot = r('kit_slot.u8', 'u1'); o.kpiece = r('kit_piece.u8', 'u1'); o.krole = r('kit_role.u8', 'u1'); o.ktri = r('kit_tri.u32', 'u4').reshape(-1, 3).astype(int)
        o.ji = {n: i for i, n in enumerate(m['joints'])}; o.par = m['parents']; o.M = {k: np.array(v).reshape(-1, 4, 4).transpose(0, 2, 1) for k, v in m['poses'].items()}
        # the pose's root bone moves too (the pelvis' height), so it is kept as a translation; the joints were exported unlifted
        o.used = np.unique(o.tri)
    def wear_trousers(o, f):
        """the export's kit with its trousers (and any old coat) taken off and hung ones (trousers_kit.py) put on; o.tr: their file's arrays"""
        q = np.load(f); o.tr = {k: q[k] for k in q.files}; keep = o.ktri[~np.isin(o.kslot[o.ktri], (2, 3)).any(1)]; v = np.unique(keep); r = np.full(len(o.kslot), -1); r[v] = np.arange(len(v)); n = len(v); m = len(q['rest'])
        o.kold = v; o.ktri = np.concatenate([r[keep], o.tr['tri'] + n]); o.kpos = np.concatenate([o.kpos[v], o.tr['rest']]); o.ksj = np.concatenate([o.ksj[v], o.tr['sj']]); o.ksw = np.concatenate([o.ksw[v], o.tr['sw'] / 255.])
        o.kslot = np.concatenate([o.kslot[v], np.full(m, 2)]); o.kpiece = np.concatenate([o.kpiece[v], np.full(m, 9)]); o.krole = np.concatenate([o.krole[v], np.zeros(m, int)])
    def local(o, M):
        """per joint: rotation against its parent, and the joints' places"""
        n = len(M); R = M[:, :3, :3]; P = np.einsum('nij,nj->ni', R, o.J) + M[:, :3, 3]
        L = np.stack([R[j] if o.par[j] < 0 else R[o.par[j]].T @ R[j] for j in range(n)]); return L, P
    def between(o, A, B, t):
        """skinning matrices between two poses, joint by joint"""
        La, Pa = o.local(A); Lb, Pb = o.local(B); n = len(A); G = np.zeros((n, 3, 3)); P = np.zeros((n, 3)); M = np.tile(np.eye(4), (n, 1, 1))
        for j in range(n):
            q = Slerp([0, 1], Rot.from_matrix(np.stack([La[j], Lb[j]])))(t).as_matrix(); p = o.par[j]
            if p < 0 or o.meta['joints'][j] == 'pelvis': G[j] = q if p < 0 else G[p] @ q; P[j] = Pa[j] * (1 - t) + Pb[j] * t
            else: G[j] = G[p] @ q; P[j] = P[p] + G[p] @ (o.J[j] - o.J[p])
            M[j, :3, :3] = G[j]; M[j, :3, 3] = P[j] - G[j] @ o.J[j]
        return M
    def turned(o, turns):
        """the rest pose with joints turned (name -> rotation vector, degrees, body axes)"""
        n = len(o.J); G = np.zeros((n, 3, 3)); P = np.zeros((n, 3)); M = np.tile(np.eye(4), (n, 1, 1))
        for j in range(n):
            p = o.par[j]; q = Rot.from_rotvec(np.radians(turns.get(o.meta['joints'][j], [0, 0, 0]))).as_matrix(); G[j] = q if p < 0 else G[p] @ q; P[j] = o.J[j] if p < 0 else P[p] + G[p] @ (o.J[j] - o.J[p])
            M[j, :3, :3] = G[j]; M[j, :3, 3] = P[j] - G[j] @ o.J[j]
        return M

def blend(M, sj, sw): w = sw / np.maximum(sw.sum(1, keepdims=True), 1e-9); return np.einsum('ni,nijk->njk', w, M[sj])
def skin(M, p, sj, sw): B = blend(M, sj, sw); return np.einsum('nij,nj->ni', B[:, :3, :3], p) + B[:, :3, 3]
def unskin(M, p, sj, sw): B = blend(M, sj, sw); return np.einsum('nij,nj->ni', np.linalg.inv(B[:, :3, :3]), p - B[:, :3, 3])
def cross2(a, b): return a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0]
def vnormals(p, t):
    f = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]); n = np.zeros_like(p)
    for k in range(3): np.add.at(n, t[:, k], f)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
def samples(p, t, n, step=0.007, k=None):
    """points spread over the triangles, with smooth normals"""
    k = k or max(1, int(np.ceil(np.median(np.linalg.norm(p[t[:, 1]] - p[t[:, 0]], axis=1)) / step))); W = np.array([[i, j, k - i - j] for i in range(k + 1) for j in range(k + 1 - i)]) / k
    P = np.einsum('wk,tkc->twc', W, p[t]).reshape(-1, 3); N = np.einsum('wk,tkc->twc', W, n[t]).reshape(-1, 3); return P, N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)

# ---- flat pieces ----
def bez(*p, n=60):
    p = np.array(p, float); t = np.linspace(0, 1, n)[:, None]
    return p[0] * (1 - t) + p[1] * t if len(p) == 2 else (p[0] * (1 - t) ** 2 + 2 * p[1] * t * (1 - t) + p[2] * t * t if len(p) == 3 else p[0] * (1 - t) ** 3 + 3 * p[1] * t * (1 - t) ** 2 + 3 * p[2] * t * t * (1 - t) + p[3] * t ** 3)
def length(c): return np.linalg.norm(np.diff(c, axis=0), axis=1).sum()
def resample(c, n):
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]; u = np.linspace(0, s[-1], n + 1); return np.stack([np.interp(u, s, c[:, k]) for k in range(2)], 1)
def inside(poly, q):
    x, y = q[:, 0], q[:, 1]; r = np.zeros(len(q), bool); j = len(poly) - 1
    for i in range(len(poly)):
        a, b = poly[i], poly[j]; c = (a[1] > y) != (b[1] > y); r ^= c & (x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1] + 1e-15) + a[0]); j = i
    return r
def piece(curves, h, counts):
    """curves: ordered [(name, points)] round the piece; counts: name -> segments. Returns points, triangles, name -> vertex numbers"""
    B = []; edge = {}
    for name, c in curves: n = counts.get(name) or max(1, round(length(c) / h)); r = resample(c, n); edge[name] = (len(B), n); B += list(r[:-1])
    nb = len(B); B = np.array(B); edge = {k: np.array([(a + i) % nb for i in range(n + 1)]) for k, (a, n) in edge.items()}
    lo, hi = B.min(0), B.max(0); g = []; y = lo[1]; row = 0
    while y < hi[1]: x = np.arange(lo[0] + (row % 2) * h / 2, hi[0], h); g.append(np.c_[x, np.full(len(x), y)]); y += h * 0.866; row += 1
    g = np.concatenate(g); g += np.random.default_rng(1).normal(0, h * 0.03, g.shape); g = g[inside(B, g)]; d = np.min(np.linalg.norm(g[:, None] - np.concatenate([B, (B + np.roll(B, 1, 0)) / 2])[None], axis=2), axis=1); g = g[d > h * 0.6]
    P = np.concatenate([B, g]); T = Delaunay(P).simplices; T = T[inside(B, P[T].mean(1))]
    a = cross2(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); T = T[abs(a) > h * h * 0.02]; a = a[abs(a) > h * h * 0.02]; T[a < 0] = T[a < 0][:, ::-1]; return P, T, edge

def draw(ax, parts, view, lim, light=(0.45, 0.55, 0.7)):
    """flat-shaded picture: parts [(points, triangles, colour)]"""
    from matplotlib.collections import PolyCollection
    a = np.radians(view); R = np.array([[np.cos(a), 0, -np.sin(a)], [0, 1, 0], [np.sin(a), 0, np.cos(a)]]); L = np.array(light) / np.linalg.norm(light); V = []; C = []; Z = []
    for p, t, c in parts:
        q = p @ R.T; n = vnormals(q, t); f = np.cross(q[t[:, 1]] - q[t[:, 0]], q[t[:, 2]] - q[t[:, 0]]); nn = n[t].mean(1); s = f[:, 2] < 0; nn[s] *= -1; sh = np.clip(0.25 + 0.75 * (nn @ L), 0.05, 1) * np.where(s, 0.6, 1); V.append(q[t][:, :, :2]); C.append(np.clip(sh[:, None] * np.array(c), 0, 1)); Z.append(q[t].mean(1)[:, 2])
    V, C, Z = map(np.concatenate, (V, C, Z)); o = np.argsort(Z); ax.add_collection(PolyCollection(V[o], facecolors=C[o], edgecolors=C[o], linewidths=0.2)); ax.set_xlim(*lim[0]); ax.set_ylim(*lim[1]); ax.set_aspect('equal'); ax.axis('off')
