"""The stand's piled fruit seen square on from above, crate by crate: what its heaps look like from ten meters on (tools/streets/heapBake.ts writes the piles).
  python3 -I tools/streets/heapBake.py <folder with heap_*.json> <folder with fruit_color.png>   ->  produce_color.png, produce_normal.png (2048 x 1024) and produce_heights.json there, for standArt.py, as produceArt.py made them"""
import json, sys
import numpy as np
from PIL import Image
D, F = sys.argv[1:3]; W, H = 512, 341; T = np.asarray(Image.open(F + '/fruit_color.png').convert('RGB'), float) / 255; T = np.where(T <= .04045, T / 12.92, ((T + .055) / 1.055) ** 2.4); COL, NOR, HGT = np.zeros((1024, 2048, 3)), np.zeros((1024, 2048, 3)), []; NOR[..., 2] = 1
for k in range(12):
    q = json.load(open(f'{D}/heap_{k}.json')); P, N, U, C = (np.array(q[a], float).reshape(-1, b) for a, b in (('p', 3), ('n', 3), ('uv', 2), ('c', 3))); I = np.array(q['idx']).reshape(-1, 3); w, h = W * 2, H * 2
    X = (P[:, 0] / q['w'] * .5 + .5) * w; Y = (P[:, 2] / q['d'] * .5 + .5) * h; Z = np.full((h, w), -1.); c = np.full((h, w, 3), .008); n = np.zeros((h, w, 3)); n[..., 2] = 1
    for a, b, d in I:
        x0, x1, y0, y1 = max(0, int(min(X[a], X[b], X[d]))), min(w - 1, int(max(X[a], X[b], X[d])) + 1), max(0, int(min(Y[a], Y[b], Y[d]))), min(h - 1, int(max(Y[a], Y[b], Y[d])) + 1); ar = (X[b] - X[a]) * (Y[d] - Y[a]) - (X[d] - X[a]) * (Y[b] - Y[a])
        if x1 <= x0 or y1 <= y0 or abs(ar) < 1e-9: continue
        yy, xx = np.mgrid[y0:y1, x0:x1] + .5; e1 = ((xx - X[a]) * (Y[d] - Y[a]) - (X[d] - X[a]) * (yy - Y[a])) / ar; e2 = ((X[b] - X[a]) * (yy - Y[a]) - (xx - X[a]) * (Y[b] - Y[a])) / ar; e0 = 1 - e1 - e2; z = P[a, 1] * e0 + P[b, 1] * e1 + P[d, 1] * e2; m = (e0 >= -1e-6) & (e1 >= -1e-6) & (e2 >= -1e-6) & (z > Z[y0:y1, x0:x1])
        if not m.any(): continue
        mix = lambda A: A[a] * e0[m][:, None] + A[b] * e1[m][:, None] + A[d] * e2[m][:, None]; u = mix(U); t = T[np.clip(((1 - u[:, 1]) * 2048).astype(int), 0, 2047), np.clip((u[:, 0] * 2048).astype(int), 0, 2047)]
        Z[y0:y1, x0:x1][m] = z[m]; c[y0:y1, x0:x1][m] = t * mix(C); g = mix(N); n[y0:y1, x0:x1][m] = np.stack([g[:, 0], -g[:, 2], g[:, 1]], -1)
    half = lambda A: A.reshape(H, 2, W, 2, -1).mean((1, 3)); c, n = half(c), half(n); n /= np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-6); n[..., 2] = np.maximum(n[..., 2], .25); n /= np.linalg.norm(n, axis=-1, keepdims=True); r, s = k // 4, k % 4; COL[r * H:(r + 1) * H, s * W:(s + 1) * W] = c; NOR[r * H:(r + 1) * H, s * W:(s + 1) * W] = n
    z = half(np.maximum(Z, 0)[..., None])[..., 0]; g = []
    for j in range(27): # rows from the front
        for i in range(40): y, x = H - 1 - j / 26 * (H - 1), i / 39 * (W - 1); b = z[max(0, int(y) - 6):int(y) + 7, max(0, int(x) - 6):int(x) + 7]; g.append(int(np.clip(np.percentile(b, 70) * 1000, 0, 255)))
    HGT.append(g); print(k, len(I), 'triangles, mean', (c.mean((0, 1)) * 100).round(1), 'to', max(g), 'mm', flush=True)
COL[3 * H:] = COL[3 * H - 1]; enc = np.where(COL <= .0031308, COL * 12.92, 1.055 * np.maximum(COL, 1e-6) ** (1 / 2.4) - .055)
Image.fromarray((np.clip(enc, 0, 1) * 255 + .5).astype(np.uint8)).save(D + '/produce_color.png'); Image.fromarray(((NOR * .5 + .5) * 255 + .5).astype(np.uint8)).save(D + '/produce_normal.png'); json.dump(HGT, open(D + '/produce_heights.json', 'w'), separators=(',', ':'))
