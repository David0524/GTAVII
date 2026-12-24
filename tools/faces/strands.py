"""Strand sheet for the grooms (tools/faces/build-grooms.ts): 8 locks side by side, root at the top, all drawn here strand by strand.
R tone of the strand, G how deep in the lock (0 back, 1 front), B along the strand, A coverage. python strands.py <out.png>
Columns: 0-2 dense straight, 3 dense wavy, 4 sparse straight, 5 wisps (hairline, flyaways), 6 curl ribbon, 7 grizzled curl."""
import sys, numpy as np
from PIL import Image
W, H, SS = 1024, 1024, 2; rng = np.random.default_rng(74); CW = W // 8
out = np.zeros((H, W, 4), np.float32)
def lock(col, n, wave, taper, short, width, edge):
    w, h = CW * SS, H // 1; A = np.zeros((h, w), np.float32); T = np.full_like(A, 0.5); D = np.zeros_like(A); xs = np.arange(w)
    ys = np.arange(h) / h
    for k in range(n):
        z = k / n; r = rng.normal(0, 0.24) if edge else rng.uniform(-0.44, 0.44); r = np.clip(r, -0.45, 0.45)
        L = 1 - short * rng.random() ** 1.5 - 0.10 * abs(r) * 2 * taper; end = r * (1 - taper) + rng.normal(0, 0.03)
        ph, fr, am = rng.random() * 6.28, rng.uniform(0.7, 1.4), wave * rng.uniform(0.5, 1)
        x = r + (end - r) * ys ** 1.6 + am * np.sin(ph * 0.25 + ys * 6.28 * 2.2 * fr) * ys ** 0.5 + 0.012 * np.sin(ph + ys * 9) + 0.05 * rng.normal() * ys ** 3
        px = (x + 0.5) * w; hw = width * SS * rng.uniform(0.7, 1.25); tone = np.clip(0.5 + rng.normal(0, 0.16) + 0.12 * (z - 0.5), 0.05, 1)
        for y in range(int(L * h)):
            f = min(1, (L - ys[y]) / 0.12); ww = hw * (0.35 + 0.65 * f); a, b = int(px[y] - ww - 1), int(px[y] + ww + 2); a, b = max(a, 0), min(b, w)
            if a >= b: continue
            c = np.clip(ww + 0.5 - np.abs(xs[a:b] + 0.5 - px[y]), 0, 1) * (0.55 + 0.45 * f)
            sh = 1 - 0.35 * ((xs[a:b] + 0.5 - px[y]) / (ww + 0.5)) ** 2
            T[y, a:b] = T[y, a:b] * (1 - c) + tone * sh * c; D[y, a:b] = D[y, a:b] * (1 - c) + z * c; A[y, a:b] = np.maximum(A[y, a:b], c)
    f = lambda q: q.reshape(h, CW, SS).mean(2)
    out[:, col * CW:(col + 1) * CW] = np.stack([f(T), f(D), np.repeat(ys[:, None], CW, 1), f(A)], -1)
lock(0, 230, 0.0, 0.35, 0.25, 1.15, 0); lock(1, 210, 0.0, 0.5, 0.35, 1.15, 0); lock(2, 190, 0.01, 0.2, 0.3, 1.2, 0); lock(3, 200, 0.05, 0.35, 0.3, 1.15, 0)
lock(4, 70, 0.01, 0.3, 0.5, 1.0, 0); lock(5, 26, 0.03, 0.2, 0.7, 0.9, 0); lock(6, 120, 0.02, 0.1, 0.12, 1.1, 1); lock(7, 80, 0.09, 0.0, 0.3, 1.0, 0)
Image.fromarray((np.clip(out, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGBA').save(sys.argv[1], optimize=True)
import os; print(sys.argv[1], os.path.getsize(sys.argv[1]) // 1024, 'KB', 'cover', [round(float(out[:, c * CW:(c + 1) * CW, 3].mean()), 2) for c in range(8)])
