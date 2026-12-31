"""Shared finishing: sewn mesh, triangle reduction, skin weights, folds baked into a normal map, the kit's files."""
import json, os, subprocess, numpy as np
from numba import njit
from PIL import Image
from scipy.spatial import cKDTree
from scipy import ndimage
from common import *
ROOT = os.path.abspath(__file__.rsplit('/', 1)[0] + '/../../..')

def sew_ids(n, S):
    p = np.arange(n)
    def f(a):
        while p[a] != a: p[a] = p[p[a]]; a = p[a]
        return a
    for a, b in S: p[f(a)] = f(b)
    return np.array([f(i) for i in range(n)])
def together(x, ids):
    """the mean of all points sewn into one"""
    u, inv = np.unique(ids, return_inverse=True); s = np.zeros((len(u),) + x.shape[1:]); np.add.at(s, inv, x); return (s / np.bincount(inv).reshape((-1,) + (1,) * (x.ndim - 1)))[inv]
def seam_normals(x, tri, ids): n = together(vnormals_raw(x, tri), ids); return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
def vnormals_raw(p, t):
    f = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]); n = np.zeros_like(p); [np.add.at(n, t[:, k], f) for k in range(3)]; return n
def smooth(v, tri, ids, it):
    from scipy.sparse import coo_matrix
    e = np.concatenate([tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]]); A = coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(len(v),) * 2).tocsr(); d = np.asarray(A.sum(1)).ravel()[:, None] + 1e-9
    for _ in range(it): v = together(0.5 * v + 0.5 * (A @ v) / d, ids)
    return v
def reduce(tmp, x, nrm, tri, target, weight=0.02, lock=None):
    f = f'{tmp}/dec.json'; json.dump(dict(pos=np.round(x, 6).ravel().tolist(), attr=np.round(nrm, 4).ravel().tolist(), idx=tri.ravel().tolist(), target=target, weight=weight, **(dict(lock=np.asarray(lock).astype(int).tolist()) if lock is not None else {})), open(f, 'w'))
    print(subprocess.check_output(['npx', 'tsx', f'{ROOT}/tools/characters/drape/decimate.ts', f], cwd=ROOT).decode().strip()); return np.array(json.load(open(f + '.out.json'))['idx']).reshape(-1, 3)
def closest(P, tri, q, k=24):
    """nearest triangle and barycentric place of each q"""
    c = cKDTree(P[tri].mean(1)); _, cand = c.query(q, k=k); best = np.full(len(q), 9.); T = np.zeros(len(q), int); W = np.zeros((len(q), 3))
    for j in range(k):
        t = tri[cand[:, j]]; a, b, d = P[t[:, 0]], P[t[:, 1]], P[t[:, 2]]; e0, e1, v = b - a, d - a, q - a; d00 = (e0 * e0).sum(1); d01 = (e0 * e1).sum(1); d11 = (e1 * e1).sum(1); d20 = (v * e0).sum(1); d21 = (v * e1).sum(1); den = d00 * d11 - d01 * d01 + 1e-18
        y = (d11 * d20 - d01 * d21) / den; z = (d00 * d21 - d01 * d20) / den; w = np.clip(np.stack([1 - y - z, y, z], 1), 0, None); w /= w.sum(1, keepdims=True); r = np.linalg.norm((w[:, :, None] * P[t]).sum(1) - q, axis=1); m = r < best; best[m] = r[m]; T[m] = cand[m, j]; W[m] = w[m]
    return T, W, best
def weights_at(o, T, W):
    """full joint weights from body triangles"""
    t = o.tri[T]; out = np.zeros((len(T), len(o.J)))
    for c in range(3):
        for b in range(4): np.add.at(out, (np.arange(len(T)), o.sj[t[:, c], b]), W[:, c] * o.sw[t[:, c], b])
    return out
def top4(w):
    j = np.argsort(-w, 1)[:, :4]; v = np.take_along_axis(w, j, 1); v /= v.sum(1, keepdims=True); q = np.floor(v * 255).astype(int); q[:, 0] += 255 - q.sum(1); return j.astype(np.uint8), q.astype(np.uint8)
@njit(cache=True)
def raster(uv, tri, W, H):
    ti = np.full((H, W), -1, np.int64); bc = np.zeros((H, W, 3), np.float32)
    for k in range(len(tri)):
        a, b, c = uv[tri[k, 0]], uv[tri[k, 1]], uv[tri[k, 2]]; den = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if den == 0: continue
        for y in range(max(0, int(min(a[1], b[1], c[1]) - 1)), min(H, int(max(a[1], b[1], c[1]) + 2))):
            for x in range(max(0, int(min(a[0], b[0], c[0]) - 1)), min(W, int(max(a[0], b[0], c[0]) + 2))):
                px, py = x + 0.5, y + 0.5; v = ((px - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (py - a[1])) / den; w = ((b[0] - a[0]) * (py - a[1]) - (px - a[0]) * (b[1] - a[1])) / den; u = 1 - v - w; m = min(u, v, w)
                if m > -0.02 and (m >= 0 or ti[y, x] < 0): ti[y, x] = k; bc[y, x, 0] = u; bc[y, x, 1] = v; bc[y, x, 2] = w
    return ti, bc
def tangents(x, uv, tri, nrm):
    e1, e2 = x[tri[:, 1]] - x[tri[:, 0]], x[tri[:, 2]] - x[tri[:, 0]]; u1, u2 = uv[tri[:, 1]] - uv[tri[:, 0]], uv[tri[:, 2]] - uv[tri[:, 0]]; r = u1[:, 0] * u2[:, 1] - u2[:, 0] * u1[:, 1]; r = np.where(abs(r) < 1e-12, 1e-12, r)[:, None]
    tu = (e1 * u2[:, 1:] - e2 * u1[:, 1:]) / r; tv = (e2 * u1[:, :1] - e1 * u2[:, :1]) / r; T, B = np.zeros_like(x), np.zeros_like(x); [(np.add.at(T, tri[:, k], tu), np.add.at(B, tri[:, k], tv)) for k in range(3)]
    T -= (T * nrm).sum(1, keepdims=True) * nrm; T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-12; s = np.where((np.cross(nrm, T) * B).sum(1) < 0, -1., 1.); return T, np.cross(nrm, T) * s[:, None]
def lerp(a, tri, ti, bc): m = ti >= 0; r = np.zeros(ti.shape + (a.shape[1],)); r[m] = (a[tri[ti[m]]] * bc[m][:, :, None]).sum(1); return r
def fill(img, m): i = ndimage.distance_transform_edt(~m, return_indices=True, return_distances=False); return img[i[0], i[1]]
def bake(uvpx, W, H, hi, lo):
    """hi, lo: (points, normals, triangles) over the same uv (pixels, v up): tangent-space normals H x W x 3 and the mask"""
    ti, bc = raster(uvpx, hi[2], W, H); N = lerp(hi[1], hi[2], ti, bc); m = ti >= 0; N = fill(N, m); T, B = tangents(lo[0], uvpx, lo[2], lo[1]); t2, b2 = raster(uvpx, lo[2], W, H); m2 = t2 >= 0
    n, t, b = (lerp(a, lo[2], t2, b2) for a in (lo[1], T, B)); n, t, b = (a / (np.linalg.norm(a, axis=2, keepdims=True) + 1e-12) for a in (n, t, b)); N /= np.linalg.norm(N, axis=2, keepdims=True) + 1e-12
    r = np.stack([(N * t).sum(2), (N * b).sum(2), (N * n).sum(2)], 2); r[~m2] = 0; r[..., 2] = np.maximum(r[..., 2], 0.15); return r, m2
def with_height(nm, h, pxm):
    """adds a height map (metres) to a tangent-space normal map; pxm: pixels per metre"""
    gy, gx = np.gradient(h); r = nm / np.maximum(nm[..., 2:], 0.15); r = np.stack([r[..., 0] - gx * pxm, r[..., 1] - gy * pxm, np.ones_like(h)], 2); return r / np.linalg.norm(r, axis=2, keepdims=True)
def shade(x, nrm, tri, blockers, rays=40, far=0.09):
    """how open each point is to the light, 0..1"""
    import bpy; from mathutils.bvhtree import BVHTree; V = np.concatenate([x] + [b[0] for b in blockers]); F = [tri]; k = len(x)
    for p, t in blockers: F.append(t + k); k += len(p)
    T = BVHTree.FromPolygons(V.tolist(), np.concatenate(F).tolist()); g = np.random.default_rng(3).normal(size=(rays, 3)); g /= np.linalg.norm(g, axis=1, keepdims=True); out = np.zeros(len(x))
    for i in range(len(x)):
        n = nrm[i]; o = (x[i] + n * 0.0025).tolist(); s = tot = 0.
        for d in g:
            c = d @ n; d = d if c > 0 else -d; c = abs(c); tot += c; h = T.ray_cast(o, d.tolist(), far)
            s += c * (1 if h[0] is None else h[3] / far)
        out[i] = s / tot if tot > 0 else 1
    return out
def polyline(d, c): """distance of texel places d (n x 2) to a curve"""; return cKDTree(resample(c, max(2, int(length(c) / 0.0008)))).query(d, workers=-1)[0]
def save_maps(id, col, nrm, rough, size=None):
    """size: the maps' width (a lead's kit 2048; KITTEX=1024 for the kits everybody shares)"""
    size = size or int(os.environ.get('KITTEX', 2048)); box = lambda a: a if a.shape[0] <= size else a.reshape(size, a.shape[0] // size, size, a.shape[1] // size, *a.shape[2:]).mean((1, 3))
    col, rough = box(col), box(rough); nrm = box(nrm); nrm = nrm / np.linalg.norm(nrm, axis=2, keepdims=True)
    P = f'{ROOT}/public/characters/rbg/{id}'; f = lambda a: Image.fromarray(np.clip(np.round(a[::-1] * 255), 0, 255).astype(np.uint8)) # (v up)
    f(col).save(P + '_c.webp', quality=92, method=6); f(nrm * 0.5 + 0.5).save(P + '_n.webp', quality=96, method=6); f(np.repeat(rough[..., None], 3, 2)).save(P + '_r.webp', quality=88, method=6)
def write_kit(tmp, o, meta, parts, uv, hide, bind=None):
    """parts: dicts with rest (lifted), sj, sw, tri, slot, fab, piece, role, hung, vcol; uv 0..1 per vertex, concatenated"""
    os.makedirs(tmp, exist_ok=True); cat = lambda k: np.concatenate([np.broadcast_to(p[k], (len(p['rest']),) + np.shape(p[k])[1:]) if np.ndim(p[k]) else np.full(len(p['rest']), p[k]) for p in parts]); rest = cat('rest') - [0, o.meta['lift'], 0]
    B = o.pos - [0, o.meta['lift'], 0]; T, W, _ = closest(B, o.tri, rest); ref = o.tri[T]
    if bind: m, r_, w_ = bind(rest, B); ref[m] = r_; W[m] = w_ # (points bound to other body vertices than the nearest triangle's)
    off = rest - (W[:, :, None] * B[ref]).sum(1); b = 0; I = []
    for p in parts: I.append(p['tri'] + b); b += len(p['rest'])
    s = [[int(a), int(c)] for a, c in meta.pop('pairs')]; meta['scales'] = [[[a, c, float(abs(B[a][k] - B[c][k]))] for k, (a, c) in enumerate(s)]] * (int(max(p['piece'] for p in parts)) + 1)
    F = lambda n, a, t: np.ascontiguousarray(a).astype(t).tofile(f'{tmp}/{n}')
    F('rest.f32', rest, 'f4'); F('ref.u16', ref, 'u2'); F('w.f32', W, 'f4'); F('off.f32', off, 'f4'); F('idx.u32', np.concatenate(I), 'u4'); F('uv.u16', np.clip(uv, 0, 1) * 65535, 'u2'); F('hide.u16', np.unique(hide), 'u2')
    for k in ('piece', 'role', 'fab', 'slot', 'hung', 'vcol', 'sj', 'sw'): F(k + '.u8', cat(k), 'u1')
    json.dump(dict(meta=meta), open(f'{tmp}/kit.json', 'w')); print(subprocess.check_output(['npx', 'tsx', f'{ROOT}/tools/characters/drape/pack.ts', os.path.abspath(tmp)], cwd=ROOT).decode().strip())
def collar_leaf(F0, O, outw, Ps, Ns, kd, over=0., thk=0.0026):
    """a collar's leaf from its fold F0 to its edge O (points along the neck x 3): stiff cloth of two layers that bridges the folds under it, with an
    edge as thick as it is and an underside (as in shirt_kit.py). Returns the rows (without the stand), their places down the leaf 0..1, how open to
    light each is, the leaf's outer grid and its normals, and the leaf's length at each point"""
    from scipy import ndimage as nd
    unit = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12); TL = np.array([0.12, 0.3, 0.5, 0.7, 0.88, 1.0]); NS = len(F0); cl = np.array([0.0042, 0.0046, 0.0048, 0.0050, 0.0054, 0.0060]) + over
    S = np.stack([F0 * (1 - t) + O * t + outw * 0.003 * np.sin(np.pi * t) for t in TL], 1)
    for _ in range(4):
        fl = S.reshape(-1, 3); dq, iq = kd.query(fl, k=12); hh = ((fl[:, None] - Ps[iq]) * Ns[iq]).sum(2); hh[dq > 0.012] = 9; lie = np.minimum(hh.min(1), ((fl - Ps[iq[:, 0]]) * Ns[iq[:, 0]]).sum(1)).reshape(NS, len(TL)); need = np.maximum(cl - lie, 0)
        need = np.maximum(nd.gaussian_filter(nd.maximum_filter(need, (5, 3), mode='nearest'), (2.0, 0.8), mode='nearest'), 0); nS = unit(nd.gaussian_filter(Ns[iq[:, 0]].reshape(NS, len(TL), 3), (4, 1, 0), mode='nearest')); S = S + nS * need[..., None]
    ed = unit(S[:, -1] - S[:, -2]); rows = [S[:, k] for k in range(6)] + [S[:, -1] + ed * 0.0009 - nS[:, -1] * thk * 0.5] + [S[:, k] - nS[:, k] * thk for k in (5, 4, 3, 2, 1, 0)]
    return rows, [*(0.28 + 0.64 * TL), 0.94, 0.95, 0.96, 0.97, 0.98, 0.99, 1], [1, 1, 1, 1, 1, 1, 0.8, 0.45, 0.4, 0.35, 0.3, 0.25, 0.2], S, nS, np.linalg.norm(np.diff(np.concatenate([F0[:, None], S], 1), axis=1), axis=2).sum(1)
