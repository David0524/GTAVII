"""The Library's marble lions (E. C. Potter, 1911), sculpted as one smooth solid from proportions read off photographs (docs/refs/exteriors.md) and
turned into light meshes: python3 tools/exteriors/lion.py -> src/world/exteriors/midtown42/lionMesh.ts   (needs numpy scikit-image fast-simplification)
Metres: d forward, y up, s to the side; 3.5 m from paw to rump, 1.87 m high, lying on y = 0."""
import base64, sys, numpy as np
from skimage.measure import marching_cubes
import fast_simplification as fs
H = float(sys.argv[2]) if len(sys.argv) > 2 else 0.010
LO, HI = np.array([-2.12, -0.03, -0.72]), np.array([1.86, 2.0, 0.72])
ax = [np.arange(LO[i], HI[i], H, dtype=np.float32) for i in range(3)]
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
rng = np.random.default_rng(1911); PH = rng.uniform(0, 6.28, 40)
def lion(P):
    d, y, s = P; a = np.abs(s); Q = (d, y, a)  # both sides at once; what differs is added at the end
    # body: a long low barrel, hollow in the flank, the loin sinking before the haunch
    f = smin(egg(Q, (-0.28, 0.50, 0), (0.80, 0.41, 0.37)), egg(Q, (0.28, 0.58, 0), (0.50, 0.50, 0.39)), 0.16)
    f = smin(f, egg(Q, (-1.18, 0.48, 0), (0.52, 0.42, 0.34)), 0.12); f = smin(f, cone(Q, (-0.9, 0.79, 0), (0.0, 0.82, 0), 0.07, 0.08), 0.10)
    f = smax(f, -egg(Q, (-0.72, 0.50, 0.50), (0.24, 0.26, 0.13)), 0.14)
    for i in range(4): f = smax(f, -path(Q, [((-0.10 - i * 0.13, 0.72, 0.40), 0.010), ((-0.20 - i * 0.13, 0.42, 0.44), 0.014), ((-0.17 - i * 0.12, 0.2, 0.42), 0.008)]), 0.05)
    # haunch: the thigh folded, knee forward and up; the hind foot out in front of it
    h = smin(egg(Q, (-1.24, 0.50, 0.31), (0.41, 0.43, 0.20), 0.25), cone(Q, (-1.05, 0.74, 0.33), (-0.86, 0.30, 0.42), 0.17, 0.12), 0.12)
    f = smin(f, h, 0.05); f = smax(f, -path(Q, [((-0.80, 0.80, 0.36), 0.012), ((-0.80, 0.55, 0.45), 0.02), ((-0.70, 0.22, 0.46), 0.012)]), 0.05)
    f = smax(f, -path(Q, [((-1.18, 0.62, 0.53), 0.01), ((-1.30, 0.36, 0.53), 0.018), ((-1.15, 0.16, 0.52), 0.01)]), 0.07)
    foot = smin(cone(Q, (-1.42, 0.10, 0.40), (-0.92, 0.10, 0.47), 0.11, 0.085), egg(Q, (-0.86, 0.085, 0.47), (0.14, 0.085, 0.105)), 0.05); f = smin(f, foot, 0.03)
    # shoulder, upper arm, the forelegs stretched forward with their paws over the plinth's edge
    f = smin(f, egg(Q, (0.10, 0.60, 0.27), (0.27, 0.36, 0.16), -0.25), 0.09); f = smin(f, cone(Q, (0.12, 0.45, 0.36), (-0.02, 0.18, 0.40), 0.17, 0.13), 0.08)
    leg = path(Q, [((-0.02, 0.17, 0.40), 0.13), ((0.45, 0.17, 0.36), 0.135), ((0.95, 0.13, 0.31), 0.105), ((1.36, 0.115, 0.29), 0.092)]); f = smin(f, leg, 0.05)
    f = smin(f, egg(Q, (-0.10, 0.12, 0.45), (0.13, 0.10, 0.07)), 0.03)  # the tuft at the elbow
    paw = egg(Q, (1.50, 0.105, 0.29), (0.23, 0.105, 0.135))
    for j, o in enumerate((-0.088, -0.03, 0.03, 0.088)): paw = smin(paw, cone(Q, (1.48, 0.13, 0.29 + o), (1.655 - abs(o) * 0.35, 0.075, 0.29 + o * 1.12), 0.046, 0.043), 0.014)
    for o in (-0.06, 0.0, 0.06): paw = smax(paw, -cone(Q, (1.52, 0.205, 0.29 + o), (1.75, 0.06, 0.29 + o * 1.15), 0.007, 0.012), 0.016)
    f = smin(f, paw, 0.035)
    for o in (-0.05, 0.0, 0.05): f = smax(f, -cone(Q, (-0.86, 0.17, 0.47 + o), (-0.70, 0.05, 0.47 + o * 1.2), 0.006, 0.010), 0.014)
    # the mane: neck and chest under one heavy drape, narrow at the crown, its back edge falling from the nape to the shoulder
    m = smin(egg(Q, (0.28, 1.38, 0), (0.35, 0.45, 0.285), 0.25), egg(Q, (0.42, 0.98, 0), (0.46, 0.48, 0.33), 0.1), 0.12)
    m = smin(m, egg(Q, (0.62, 0.62, 0), (0.36, 0.46, 0.27)), 0.12); m = smin(m, egg(Q, (0.28, 0.98, 0.12), (0.37, 0.42, 0.31), 0.5), 0.10); m = smin(m, egg(Q, (0.44, 0.66, 0.14), (0.27, 0.34, 0.27), 0.5), 0.10)
    m = smin(m, egg(Q, (0.78, 0.92, 0), (0.17, 0.28, 0.15)), 0.10); m = smin(m, egg(Q, (0.72, 0.42, 0.06), (0.21, 0.32, 0.15)), 0.08)
    ph = np.arctan2(a, d - 0.30); th = y * 3.0  # locks fall round the neck like cloth, swept back below the ear, forward again over the chest
    u = ph / np.pi + 0.085 * np.sin((y - 0.35) * 3.6) * np.sin(ph) + 0.018 * np.sin(y * 8.5 + PH[0] + ph * 3) + 0.008 * np.sin(y * 17 + PH[1] + ph * 7)
    def locks(w, sharp): v = u / w + 0.5; n = np.floor(v); t = v - n; return (np.abs(2 * t - 1)) ** sharp, n
    g1, n1 = locks(1 / 8.5, 1.8); g2, n2 = locks(1 / 21.0, 1.5); calm = smooth(0.10, 0.24, np.hypot(a, d - 0.30)); swing = 0.75 + 0.25 * np.sin(n1 * 2.4 + th * 1.3)
    over = 0.030 * np.sin(n1 * 2.7 + th * 1.1 + PH[2])  # one lock lies over the next
    m = m + calm * (0.056 * g1 * swing + 0.020 * g2 * (0.6 + 0.4 * np.sin(n2 * 3.3)) - over * (1 - g1) ** 0.5)
    tips = 0.07 * np.sin(n1 * 2.1 + PH[3]) - 0.10 * g1; m = smax(m, (0.24 - tips) - y + 0.42 * smooth(0.60, 0.05, d), 0.03)  # its hem in tongues, higher over the shoulder
    f = smin(f, m, 0.022)
    # the sideburn: from the ear down round the cheek to the beard, combed under the jaw
    for k, (dr, ro) in enumerate(((0.0, 0.062), (-0.085, 0.056), (-0.165, 0.05))):
        f = smin(f, path(Q, [((0.34 + dr, 1.72 + dr * 0.1, 0.165), 0.03), ((0.33 + dr, 1.55, 0.245 + dr * 0.02), ro), ((0.37 + dr, 1.36 + dr * 0.3, 0.27 - dr * 0.05), ro * 1.05), ((0.50 + dr * 0.8, 1.17 + dr * 0.7, 0.235 - dr * 0.2), ro), ((0.62 + dr * 0.7, 1.05 + dr * 1.1, 0.17 - dr * 0.4), 0.022)], 0.05), 0.02)
    rs = np.sqrt((d - 0.66) ** 2 + (y - 1.46) ** 2); v = (rs + 0.012 * np.sin(np.arctan2(y - 1.46, 0.66 - d) * 5)) / 0.044; g = np.abs(2 * (v - np.floor(v)) - 1) ** 1.6; f = f + 0.013 * g * smooth(0.27, 0.32, rs) * smooth(0.58, 0.50, rs) * smooth(1.0, 1.1, y) * smooth(0.10, 0.18, a)
    f = smin(f, path(Q, [((0.60, 1.16, 0.10), 0.05), ((0.71, 1.08, 0.085), 0.052), ((0.78, 0.98, 0.065), 0.034), ((0.80, 0.86, 0.06), 0.012)]), 0.02)
    for j in range(3): f = smin(f, path(Q, [((0.545 - j * 0.04, 1.725 + j * 0.012, 0.022 + j * 0.04), 0.014), ((0.41 - j * 0.03, 1.815 - j * 0.015, 0.03 + j * 0.05), 0.040), ((0.22 - j * 0.02, 1.80 - j * 0.03, 0.04 + j * 0.065), 0.046), ((0.04, 1.60 - j * 0.04, 0.05 + j * 0.08), 0.018)]), 0.010)  # the crown, swept back
    # head: a long calm face, the muzzle deep and square, heavy brows
    e = egg(Q, (0.44, 1.56, 0), (0.24, 0.215, 0.195), -0.15); e = smin(e, egg(Q, (0.70, 1.40, 0), (0.190, 0.130, 0.122), -0.22), 0.09)
    e = smin(e, path(Q, [((0.54, 1.645, 0.045), 0.050), ((0.70, 1.56, 0.040), 0.046), ((0.845, 1.475, 0.034), 0.040)]), 0.055)
    e = smin(e, egg(Q, (0.775, 1.36, 0.062), (0.108, 0.075, 0.066), -0.25), 0.03); e = smin(e, egg(Q, (0.755, 1.225, 0), (0.090, 0.060, 0.080)), 0.03)
    e = smin(e, cone(Q, (0.40, 1.33, 0.11), (0.68, 1.25, 0.045), 0.10, 0.06), 0.06); e = smin(e, egg(Q, (0.52, 1.45, 0.125), (0.13, 0.12, 0.075), -0.4), 0.05)
    e = smin(e, cone(Q, (0.655, 1.645, 0.052), (0.545, 1.64, 0.150), 0.030, 0.026), 0.028)  # brow
    e = smax(e, -egg(Q, (0.660, 1.588, 0.135), (0.050, 0.026, 0.040), 0.2), 0.035)  # socket
    e = smin(e, egg(Q, (0.606, 1.583, 0.118), (0.042, 0.026, 0.042)), 0.010); e = smin(e, cone(Q, (0.655, 1.606, 0.080), (0.598, 1.616, 0.162), 0.013, 0.012), 0.012)
    e = smin(e, egg(Q, (0.874, 1.458, 0), (0.036, 0.040, 0.068), -0.3), 0.014); e = smax(e, -egg(Q, (0.905, 1.447, 0.034), (0.020, 0.013, 0.014)), 0.012)
    e = smax(e, -cone(Q, (0.905, 1.42, 0), (0.885, 1.318, 0), 0.006, 0.008), 0.014)
    e = smax(e, -path(Q, [((0.90, 1.298, 0.0), 0.016), ((0.86, 1.278, 0.075), 0.016), ((0.755, 1.268, 0.128), 0.016), ((0.640, 1.290, 0.155), 0.010)], 0.01), 0.012)
    f = smin(f, e, 0.02)
    ear = smax(egg(Q, (0.345, 1.728, 0.200), (0.050, 0.080, 0.066), -0.35), -egg(Q, (0.395, 1.735, 0.212), (0.050, 0.052, 0.038), -0.35), 0.016); f = smin(f, ear, 0.022)
    # the tail, round the rump and forward along the right side, its tassel over the edge
    f = smin(f, path(P, [((-1.62, 0.16, 0.0), 0.09), ((-1.93, 0.10, 0.12), 0.07), ((-1.98, 0.075, 0.36), 0.058), ((-1.75, 0.065, 0.54), 0.052), ((-1.38, 0.062, 0.60), 0.050)]), 0.04)
    f = smin(f, path(P, [((-1.40, 0.065, 0.60), 0.05), ((-1.27, 0.085, 0.615), 0.082), ((-1.15, 0.045, 0.63), 0.03)]), 0.03)
    return smax(f, -y - 0.0, 0.004)
def field():
    out = np.empty([len(a) for a in ax], np.float32); n = 40
    for i in range(0, len(ax[0]), n): P = np.meshgrid(ax[0][i:i + n], ax[1], ax[2], indexing='ij'); out[i:i + n] = lion(P)
    return out
def at(p): return lion((p[:, 0].astype(np.float32), p[:, 1].astype(np.float32), p[:, 2].astype(np.float32)))
from scipy.ndimage import gaussian_filter, label
F = gaussian_filter(field(), 0.8); L, _ = label(F < 0); big = np.bincount(L[L > 0]).argmax(); F = np.where((L > 0) & (L != big), 0.01, F);  # one stone, no crumbs
V, T, _, _ = marching_cubes(F, 0.0, spacing=(H, H, H)); V = V + LO; print('solid', len(T))
keep = V[T].mean(1)[:, 1] > 0.004; T = T[keep]  # nothing underneath
def lod(n):
    # the head is what people look at: it is blown up while triangles are taken away, so it keeps twice its share
    c = np.array([0.60, 1.48, 0.0]); G = np.linspace(0, 3.5, 4000); W = np.concatenate([[0], np.cumsum(1 + 1.1 * (1 - smooth(0.30, 0.75, G[1:]))) * (G[1] - G[0])])
    q = V - c; l = np.linalg.norm(q, axis=1, keepdims=True); v, t = fs.simplify((c + q * np.interp(l, G, W) / (l + 1e-9)).astype(np.float32), T.astype(np.uint32), target_reduction=1 - n / len(T), agg=6)
    q = v - c; l = np.linalg.norm(q, axis=1, keepdims=True); v = c + q * np.interp(l, W, G) / (l + 1e-9); e = 0.006
    N = np.stack([at(v + e * np.eye(3)[i]) - at(v - e * np.eye(3)[i]) for i in range(3)], 1); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9
    fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); flip = (fn * N[t].sum(1)).sum(1) < 0
    if flip.mean() > 0.5: t = t[:, ::-1]; fn = -fn
    for _ in range(6):  # where a fold is finer than a triangle, the points take their normal from the triangles round them
        bad = (fn * N[t].sum(1)).sum(1) <= 0.15 * np.linalg.norm(fn, axis=1)
        if not bad.any(): break
        M = np.zeros_like(N); [np.add.at(M, t[:, i], fn) for i in range(3)]; q = np.unique(t[bad]); N[q] = M[q] / (np.linalg.norm(M[q], axis=1, keepdims=True) + 1e-12)
    w = np.round(v * 8000); fn = np.cross(w[t[:, 1]] - w[t[:, 0]], w[t[:, 2]] - w[t[:, 0]]); bad = (fn * np.round(N * 127)[t].sum(1)).sum(1) <= 0.03 * 381 * np.linalg.norm(fn, axis=1); t = t[~bad]; print(n, 'tris', len(t), 'verts', len(v), 'against their normal', int(bad.sum()))
    ao = np.ones(len(v)); 
    for q, w in ((0.03, 0.9), (0.07, 0.6), (0.15, 0.4), (0.3, 0.25)): ao -= w * np.clip(q - at(v + N * q), 0, q) / q * 0.55
    return v, N, np.clip(ao, 0.16, 1), t
if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else 'src/world/exteriors/midtown42/lionMesh.ts'; o = ["/** Generated by tools/exteriors/lion.py: one marble lion at two distances. Positions in 1/8000 m, normals, how open each point lies to the sky, triangles. */"]
    for name, n in (('LION_NEAR', 11000), ('LION', 5000)):
        v, N, a, t = lod(n); b = lambda x, ty: base64.b64encode(x.astype(ty).tobytes()).decode()
        o.append(f"export const {name} = {{ p: '{b(np.round(v * 8000), '<i2')}', n: '{b(np.round(N * 127), 'i1')}', a: '{b(np.round(a * 255), 'u1')}', t: '{b(t, '<u2')}' }};"); np.savez(f'/tmp/{name}.npz', v=v, N=N, a=a, t=t)
    open(out, 'w').write('\n'.join(o) + '\n'); print(out, sum(map(len, o)) // 1024, 'KB')
