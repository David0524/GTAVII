"""Shared by the carved figures (lion.py, statues.py): solids as distance fields, blended and cut, and the way from a field to a light mesh.
P is a triple of coordinate arrays; every function returns the distance to its solid (negative inside)."""
import base64, numpy as np
from skimage.measure import marching_cubes
from scipy.ndimage import gaussian_filter, label
import fast_simplification as fs
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def smin(a, b, k): h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def cone(P, a, b, ra, rb):  # a limb: a line with a radius at each end
    a, b = np.float32(a), np.float32(b); ab = b - a; t = np.clip(sum((P[i] - a[i]) * ab[i] for i in range(3)) / float(ab @ ab), 0, 1)
    return np.sqrt(sum((P[i] - a[i] - ab[i] * t) ** 2 for i in range(3))) - (ra + (rb - ra) * t)
def path(P, pts, k=0.04):
    f = None
    for (p, r), (q, u) in zip(pts, pts[1:]): g = cone(P, p, q, r, u); f = g if f is None else smin(f, g, k)
    return f
def egg(P, c, r, pitch=0.0):  # an ellipsoid tipped in the profile plane
    d, y, s = P[0] - c[0], P[1] - c[1], P[2] - c[2]; C, S = np.cos(pitch), np.sin(pitch); u, v = d * C + y * S, -d * S + y * C
    k0 = np.sqrt((u / r[0]) ** 2 + (v / r[1]) ** 2 + (s / r[2]) ** 2); k1 = np.sqrt((u / r[0] ** 2) ** 2 + (v / r[1] ** 2) ** 2 + (s / r[2] ** 2) ** 2) + 1e-6
    return k0 * (k0 - 1) / k1
def carve(shape, lo, hi, step, blur=0.7):
    """the field on a grid, one connected stone, as a dense mesh without its underside"""
    ax = [np.arange(lo[i], hi[i], step, dtype=np.float32) for i in range(3)]; out = np.empty([len(a) for a in ax], np.float32)
    for i in range(0, len(ax[0]), 40): out[i:i + 40] = shape(np.meshgrid(ax[0][i:i + 40], ax[1], ax[2], indexing='ij'))
    out = gaussian_filter(out, blur); L, _ = label(out < 0); big = np.bincount(L[L > 0]).argmax(); out = np.where((L > 0) & (L != big), 0.01, out)
    v, t, _, _ = marching_cubes(out, 0.0, spacing=(step,) * 3); v = v + np.array(lo); return v, t[v[t].mean(1)[:, 1] > 0.004]
def light(shape, V, T, n, scale=8000, warp=None, reach=(0.03, 0.07, 0.15, 0.3)):
    """n triangles, normals from the field, how open each point lies to the sky"""
    at = lambda p: shape(tuple(p[:, i].astype(np.float32) for i in range(3))); v, t = fs.simplify((warp[0](V) if warp else V).astype(np.float32), T.astype(np.uint32), target_reduction=1 - n / len(T), agg=6); v = warp[1](v) if warp else v; e = 0.005
    N = np.stack([at(v + e * np.eye(3)[i]) - at(v - e * np.eye(3)[i]) for i in range(3)], 1); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9
    w = np.round(v * scale); face = lambda: np.cross(w[t[:, 1]] - w[t[:, 0]], w[t[:, 2]] - w[t[:, 0]]); fn = face()
    if ((fn * N[t].sum(1)).sum(1) < 0).mean() > 0.5: t = t[:, ::-1]; fn = face()
    for _ in range(6):
        bad = (fn * N[t].sum(1)).sum(1) <= 0.15 * np.linalg.norm(fn, axis=1)
        if not bad.any(): break
        M = np.zeros_like(N); [np.add.at(M, t[:, i], fn) for i in range(3)]; q = np.unique(t[bad]); N[q] = M[q] / (np.linalg.norm(M[q], axis=1, keepdims=True) + 1e-12)
    bad = (fn * np.round(N * 127)[t].sum(1)).sum(1) <= 0.03 * 381 * np.linalg.norm(fn, axis=1); t = t[~bad]; ao = np.ones(len(v))
    for q, k in zip(reach, (0.9, 0.6, 0.4, 0.25)): ao -= k * np.clip(q - at(v + N * q), 0, q) / q * 0.55
    return v, N, np.clip(ao, 0.16, 1), t
def ts(name, v, N, a, t, scale=8000):
    b = lambda x, ty: base64.b64encode(x.astype(ty).tobytes()).decode(); return f"export const {name} = {{ p: '{b(np.round(v * scale), '<i2')}', n: '{b(np.round(N * 127), 'i1')}', a: '{b(np.round(a * 255), 'u1')}', t: '{b(t, '<u2')}' }};"
