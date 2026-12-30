"""How open each point of the common head is to the light round it (1 open, 0 shut in): nostrils, eye corners, mouth corners, ear folds, under the jaw.
Counted from 240 directions on ICT's neutral head and kept by its face map (cavity.webp, 1024), as every head shares that map.
   python -I cavity.py"""
import os, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
SRC = os.environ.get('ICT', '/home/user/ict-vgl/ict-facekit/FaceXModel'); V, T, F, FT = [], [], [], []
for l in open(f'{SRC}/generic_neutral_mesh.obj'):
    if l.startswith('v '): V.append([float(x) for x in l.split()[1:4]])
    elif l.startswith('vt '): T.append([float(x) for x in l.split()[1:3]])
    elif l.startswith('f '):
        q = [t.split('/') for t in l.split()[1:]]; a = [int(t[0]) - 1 for t in q]; b = [int(t[1]) - 1 for t in q]
        if max(a) < 24591 and not (14062 < min(a) < 21451): [(F.append([a[0], a[k], a[k + 1]]), FT.append([b[0], b[k], b[k + 1]])) for k in range(1, len(a) - 1)]
V, T, F, FT = np.array(V), np.array(T), np.array(F), np.array(FT); n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); N = np.zeros_like(V); [np.add.at(N, F[:, k], n) for k in range(3)]; N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9
K = 9409; P = V[:K] + N[:K] * .03; M = 240; i = np.arange(M) + .5; ph = np.arccos(1 - 2 * i / M); th = np.pi * (1 + 5 ** .5) * i; D = np.stack([np.cos(th) * np.sin(ph), np.cos(ph), np.sin(th) * np.sin(ph)], 1)
R = 900; num, den = np.zeros(K), np.zeros(K)
for d in D:   # a depth picture from each side; a point is seen if nothing stands before it
    a = np.cross(d, [0, 1, 0] if abs(d[1]) < .9 else [1, 0, 0]); a /= np.linalg.norm(a); b = np.cross(d, a); S = np.stack([V @ a, V @ b], 1); lo = S.min(0); s = (R - 2) / (S.max(0) - lo).max(); z = V @ d; Z = np.full((R, R), -1e9)
    X = (S - lo) * s; t = X[F]; tz = z[F]; mn = np.floor(t.min(1)).astype(int); w = np.ceil(t.max(1)).astype(int) - mn + 1; sz = w.max(1); order = np.argsort(sz); A, B, C = t[:, 0], t[:, 1], t[:, 2]; det = (B[:, 1] - C[:, 1]) * (A[:, 0] - C[:, 0]) + (C[:, 0] - B[:, 0]) * (A[:, 1] - C[:, 1]); order = order[np.abs(det[order]) > 1e-9]; k = 0
    while k < len(order):
        lim = max(int(sz[order[k]]), int(sz[order[k]] * 1.3)); e = k + int(np.searchsorted(sz[order[k:]], lim, 'right')); e = min(e, k + max(1, 2000000 // (lim * lim))); q = order[k:e]; k = e; g = np.arange(lim); yy, xx = np.meshgrid(g, g, indexing='ij'); x = mn[q, 0][:, None] + xx.ravel(); y = mn[q, 1][:, None] + yy.ravel(); dq = det[q][:, None]
        l0 = ((B[q, 1] - C[q, 1])[:, None] * (x - C[q, 0][:, None]) + (C[q, 0] - B[q, 0])[:, None] * (y - C[q, 1][:, None])) / dq; l1 = ((C[q, 1] - A[q, 1])[:, None] * (x - C[q, 0][:, None]) + (A[q, 0] - C[q, 0])[:, None] * (y - C[q, 1][:, None])) / dq; l2 = 1 - l0 - l1; m = (l0 >= -.01) & (l1 >= -.01) & (l2 >= -.01) & (x < R) & (y < R)
        zz = l0 * tz[q, 0][:, None] + l1 * tz[q, 1][:, None] + l2 * tz[q, 2][:, None]; np.maximum.at(Z, (y[m], x[m]), zz[m])
    c = N[:K] @ d; on = c > 0; pp = np.stack([P @ a, P @ b], 1); pp = np.clip(np.round((pp - lo) * s).astype(int), 0, R - 1); vis = Z[pp[:, 1], pp[:, 0]] < P @ d + .035; num += np.where(on, c * vis, 0); den += np.where(on, c, 0)
ao = num / np.maximum(den, 1e-6); print('open: median %.2f, 5%% %.2f, least %.2f' % (np.median(ao), np.percentile(ao, 5), ao.min()))
# onto the face map
W = 1024; img = np.full((W, W), np.nan); f = F.max(1) < K
for tri, tt in zip(F[f], FT[f]):
    p = np.stack([T[tt, 0] * W - .5, (1 - T[tt, 1]) * W - .5], 1); l, h = np.maximum(np.floor(p.min(0)).astype(int), 0), np.minimum(np.ceil(p.max(0)).astype(int), W - 1)
    if (h < l).any(): continue
    y, x = np.mgrid[l[1]:h[1] + 1, l[0]:h[0] + 1]; dd = (p[1, 1] - p[2, 1]) * (p[0, 0] - p[2, 0]) + (p[2, 0] - p[1, 0]) * (p[0, 1] - p[2, 1])
    if abs(dd) < 1e-9: continue
    l0 = ((p[1, 1] - p[2, 1]) * (x - p[2, 0]) + (p[2, 0] - p[1, 0]) * (y - p[2, 1])) / dd; l1 = ((p[2, 1] - p[0, 1]) * (x - p[2, 0]) + (p[0, 0] - p[2, 0]) * (y - p[2, 1])) / dd; l2 = 1 - l0 - l1; m = (l0 >= -.05) & (l1 >= -.05) & (l2 >= -.05); img[y[m], x[m]] = (l0 * ao[tri[0]] + l1 * ao[tri[1]] + l2 * ao[tri[2]])[m]
ok = np.isfinite(img); g = np.where(ok, img, 0); g = gaussian_filter(g, 1.5) / np.maximum(gaussian_filter(ok.astype(float), 1.5), 1e-3)
Image.fromarray(np.clip(np.where(ok, g, 1) * 255, 0, 255).astype(np.uint8)).save(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cavity.webp'), lossless=True)
