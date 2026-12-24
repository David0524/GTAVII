"""Drawn (not photographed) flowers for W 28th Street's market: a sheet of 4 x 2 squares.
  python3 -I tools/streets/flowerArt.py <out.png>
0 to 5: a loose bunch seen from the side, cut out, stems at the bottom center: red carnations, pink and white carnations, yellow mums, daisies, red roses (each 0.5 m),
gladioli (0.85 m)   6: sixteen single heads from the front, 4 x 4   7: left half a leaf spray, right half a newspaper page (no real paper, no readable words)"""
import sys
import numpy as np
from PIL import Image
N = 512; rng = np.random.default_rng(28); yy, xx = np.mgrid[0:N, 0:N] + 0.5
fx = np.fft.fftfreq(N) * N; F = np.hypot(*np.meshgrid(fx, fx, indexing='ij'))
def field(lo, slope): a = np.fft.ifft2(np.fft.fft2(rng.normal(size=(N, N))) * np.where(F >= lo, np.maximum(F, 1) ** -slope, 0)).real; return a / a.std()
fine, soft = field(20, 0.8), field(3, 1.4)
class Tile:
    def __init__(s, base): s.c = np.ones((N, N, 3)) * base; s.z = np.zeros((N, N)); s.a = np.zeros((N, N))
    def put(s, x, y, r, fn):
        """fn(u, v, rho, th) -> mask, color, height; drawn wrapped round the edges, tested against what lies higher"""
        R = int(r * 1.5) + 2; ix = np.arange(int(x) - R, int(x) + R + 1); iy = np.arange(int(y) - R, int(y) + R + 1); u, v = np.meshgrid((ix + 0.5 - x) / r, (iy + 0.5 - y) / r); m, c, h = fn(u, v, np.hypot(u, v), np.arctan2(v, u)); I, J = np.meshgrid(iy % N, ix % N, indexing='ij')
        ok = m & (h > s.z[I, J]); I, J = I[ok], J[ok]; s.c[I, J] = c[ok]; s.z[I, J] = h[ok]; s.a[I, J] = 1
    def done(s, depth=26.0):
        gx = (np.roll(s.z, -1, 1) - np.roll(s.z, 1, 1)) * depth; gy = (np.roll(s.z, -1, 0) - np.roll(s.z, 1, 0)) * depth; n = 1 / np.sqrt(gx * gx + gy * gy + 1); lit = 0.72 + 0.28 * n - 0.10 * gy * n
        k = np.fft.fft2(s.z); blur = np.fft.ifft2(k * np.exp(-2 * (np.pi * 7 * F / N) ** 2)).real; ao = np.clip(1 + (s.z - blur) * 2.6, 0.12, 1.12) # deep between the heads
        return np.clip(s.c * (lit * ao)[..., None] * (1 + 0.05 * fine[..., None]), 0, 1)
def jitter(c, d): return np.clip(np.array(c) * (1 + rng.normal(size=3) * d) * (1 + rng.normal() * d * 1.5), 0, 1)
def carnation(c, lvl):
    c = jitter(c, 0.05); p = rng.random(6) * 6.28; pale = np.clip(c * 1.25 + 0.06, 0, 1)
    def f(u, v, q, th):
        ruff = 0.90 + 0.05 * np.sin(th * 11 + p[0]) + 0.04 * np.sin(th * 23 + p[1]) + 0.03 * np.sin(th * 41 + p[2]); w = q + 0.05 * np.sin(th * 7 + p[3]) + 0.03 * np.sin(th * 17 + p[4]); layer = (w * 5.2) % 1 # petals in rings, each ring frilled
        col = c * (0.62 + 0.38 * layer)[..., None] + (pale - c) * ((layer > 0.86) * 0.7)[..., None]; return q < ruff, col, lvl + 0.55 * np.sqrt(np.clip(1 - q * q, 0, 1)) + 0.10 * layer + 0.02 * np.sin(th * 29 + p[5])
    return f
def mum(c, lvl, petals=30, eye=None, rings=4, width=0.42, tip=0.75):
    c = jitter(c, 0.05); p = rng.random(rings) * 6.28
    def f(u, v, q, th):
        m, h, col = np.zeros_like(q, bool), np.zeros_like(q), np.ones(q.shape + (3,)) * c
        for k in range(rings): # outer ring lowest
            r1 = 1 - k * (0.8 / rings); n = max(8, int(petals * r1)); t = ((th + p[k]) / 6.2832 * n) % 1 - 0.5; half = width * np.clip((r1 - q) / (r1 * (1 - tip)), 0, 1) ** 0.5; on = (np.abs(t) < half) & (q < r1); hh = lvl + 0.25 + 0.14 * k + 0.08 * (1 - (2 * t) ** 2) - 0.10 * q
            m |= on; col[on] = (c * (0.72 + 0.28 * (1 - (2 * np.abs(t[on])) ** 2))[:, None]); h = np.where(on, hh, h)
        if eye is not None: e = q < 0.27; m |= e; col[e] = np.array(eye) * (0.8 + 0.3 * np.sin(u[e] * 60) * np.sin(v[e] * 60))[:, None]; h = np.where(e, lvl + 0.62 - q * 0.4, h)
        return m, col, h
    return f
def rose(c, lvl):
    c = jitter(c, 0.06); p = rng.random() * 6.28
    def f(u, v, q, th): s_ = (q * 3.3 + th / 6.2832 + 0.10 * np.sin(th * 5 + p)) % 1; return q < 0.88 + 0.08 * np.sin(th * 5 + p), c * (0.45 + 0.6 * s_)[..., None], lvl + 0.6 * np.sqrt(np.clip(1 - q * q, 0, 1)) + 0.14 * s_ # a spiral of petals
    return f
def leaf(c, lvl, slim=0.32):
    c = jitter(c, 0.10); t = rng.random() * 6.28; cs, sn = np.cos(t), np.sin(t)
    def f(u, v, q, th): a, b = u * cs + v * sn, -u * sn + v * cs; w = slim * (1 - a * a) * (1 + 0.15 * a); vein = np.abs(((a * 7 - np.abs(b) * 9) % 1) - 0.5); return (np.abs(a) < 1) & (np.abs(b) < w), c * (0.78 + 0.22 * (np.abs(b) / np.maximum(w, 1e-3)) + 0.25 * (np.abs(b) < 0.03) - 0.10 * (vein < 0.08))[..., None], lvl + 0.16 * (1 - (b / np.maximum(w, 1e-3)) ** 2) - 0.05 * a * a
    return f
GREEN, DEEP = (0.17, 0.27, 0.10), (0.09, 0.17, 0.075)
def bed(tile, kinds, r, step, leaves=70, lr=26):
    for _ in range(leaves): tile.put(rng.random() * N, rng.random() * N, lr * (0.7 + 0.6 * rng.random()), leaf(GREEN if rng.random() < 0.6 else DEEP, 0.02 + 0.25 * rng.random()))
    n = int(round(N / step)); pts = [((i + 0.5 * (j % 2) + 0.5 + 0.28 * rng.normal()) * N / n, (j + 0.5 + 0.28 * rng.normal()) * N / n) for i in range(n) for j in range(n)]; rng.shuffle(pts)
    for x, y in pts: tile.put(x, y, r * (0.82 + 0.36 * rng.random()), kinds[rng.integers(len(kinds))](0.15 + 0.5 * rng.random()))
    return tile

def tilted(fn, squash, ang):
    """the same head seen aslant: pressed together along `ang`"""
    c, s_ = np.cos(ang), np.sin(ang)
    def f(u, v, q, th): a, b = u * c + v * s_, (-u * s_ + v * c) / squash; U, V = a * c - b * s_, a * s_ + b * c; return fn(U, V, np.hypot(U, V), np.arctan2(V, U))
    return f
def bud(c, lvl):
    c = jitter(c, 0.06)
    def f(u, v, q, th): w = 0.42 * np.sqrt(np.clip(1 - v * v, 0, 1)) * (1 + 0.25 * v); m = np.abs(u) < w; g = v > -0.15 + 0.12 * np.sin(u * 22); return m, np.where(g[..., None], np.array((0.15, 0.24, 0.09)), c) * (0.75 + 0.3 * (1 - (u / np.maximum(w, 1e-3)) ** 2))[..., None], lvl + 0.3 * (1 - (u / np.maximum(w, 1e-3)) ** 2)
    return f
def floret(c, lvl, throat=(0.86, 0.80, 0.50)):
    c = jitter(c, 0.05); p = rng.random() * 6.28
    def f(u, v, q, th): t = ((th + p) / 6.2832 * 6) % 1 - 0.5; edge = 0.98 - 0.9 * np.abs(t) ** 2.2 + 0.04 * np.sin(th * 19 + p); k = np.clip(1 - q * 2.6, 0, 1)[..., None]; return q < edge, (c * (0.72 + 0.34 * q * (1 - np.abs(t)))[..., None]) * (1 - k) + np.array(throat) * 0.85 * k, lvl + 0.35 * q + 0.12 * (1 - (2 * t) ** 2)
    return f
def stroke(tile, x0, y0, x1, y1, w, c, lvl, bow=0.0):
    """a stem from (x0, y0) to (x1, y1), bowed sideways"""
    n = int(np.hypot(x1 - x0, y1 - y0) / 1.5) + 2; c = jitter(c, 0.08)
    for t in np.linspace(0, 1, n):
        x, y = x0 + (x1 - x0) * t + bow * np.sin(np.pi * t), y0 + (y1 - y0) * t
        tile.put(x, y, w, lambda u, v, q, th: (q < 1, np.ones(q.shape + (3,)) * c * (0.7 + 0.4 * (1 - np.abs(u)))[..., None], lvl + 0.03 * (1 - q)))
STEM = (0.20, 0.29, 0.11)
def side(tile, kinds, r, buds, n=26, top=0.05, low=0.52, leaves=34, leafr=34, slim=0.18):
    """stems fanning out of the pail, no two heads at one height, leaves and a few buds between them, gaps left open"""
    for i in range(n):
        f = (i + 0.5) / n * 2 - 1 + rng.normal() * 0.10; x1 = N * (0.5 + 0.39 * f); y1 = N * (top + (low - top) * (0.55 * f * f + 0.75 * rng.random() ** 1.3)); x0 = N * (0.5 + 0.13 * f + 0.02 * rng.normal()); lv = 0.10 + 0.5 * rng.random(); x1, y1 = np.clip(x1, r * 1.3, N - r * 1.3), max(y1, r * 1.3)
        stroke(tile, x0, N - 3, x1, y1, 2.6, STEM, lv, rng.normal() * 10)
        for _ in range(2): t = 0.25 + 0.6 * rng.random(); g = GREEN if rng.random() < 0.6 else DEEP; lx, ly = x0 + (x1 - x0) * t + rng.normal() * 14, N + (y1 - N) * t; R = leafr * (0.6 + 0.5 * rng.random()); tile.put(np.clip(lx, R * 1.6, N - R * 1.6), min(ly, N - R * 1.6), R, leaf(g, lv - 0.05 + 0.2 * rng.random(), slim))
        if rng.random() < buds: tile.put(x1, y1, r * 0.6, bud(kinds[0][1], lv + 0.3)); continue
        k = kinds[rng.integers(len(kinds))]; tile.put(x1, y1, r * (0.85 + 0.3 * rng.random()), tilted(k[0](k[1], lv + 0.25), 0.55 + 0.4 * rng.random(), f * 0.7 + rng.normal() * 0.2))
def gladioli(tile):
    C = [(0.82, 0.34, 0.22), (0.84, 0.46, 0.50), (0.86, 0.80, 0.70), (0.70, 0.10, 0.12)]
    for i in range(9): # sword leaves
        x = N * (0.5 + 0.3 * (rng.random() - 0.5)); L = N * (0.4 + 0.25 * rng.random()); f = rng.normal() * 0.12
        for t in np.linspace(0, 1, 120): tile.put(np.clip(x + f * L * t, 12, N - 12), N - 8 - L * t, 7.5 * (1 - t) ** 0.6 + 0.8, lambda u, v, q, th: (q < 1, np.ones(q.shape + (3,)) * np.array((0.12, 0.21, 0.085)) * (0.75 + 0.35 * np.abs(u))[..., None], 0.05 + 0.02 * i + 0.01 * (1 - q)))
    for i in range(8):
        f = (i + 0.5) / 8 * 2 - 1; x0, x1 = N * (0.5 + 0.12 * f), N * (0.5 + 0.36 * f + 0.02 * rng.normal()); y1 = N * (0.04 + 0.20 * rng.random()); c = C[rng.integers(4)]; lv = 0.2 + 0.09 * ((i * 5) % 8); stroke(tile, x0, N - 3, x1, y1, 3.2, STEM, lv, 6 * f); m = 15
        for j in range(m): # open below, tight green tips above
            t = 0.46 + 0.53 * j / m; x, y = x0 + (x1 - x0) * t + 6 * f * np.sin(np.pi * t) + (6 if j % 2 else -6) * (1 - j / m), N + (y1 - N) * t; r = 25 * (1 - 0.72 * j / m) * (0.9 + 0.2 * rng.random()); x = np.clip(x, r * 1.3, N - r * 1.3); y = max(y, r * 1.3)
            tile.put(x, y, r, tilted(floret(c, lv + 0.2 - 0.01 * j), 0.75, rng.random() * 3) if j < m * 0.62 else bud(c if j < m * 0.8 else (0.2, 0.3, 0.12), lv + 0.2))
RED, WINE, PINK, WHITE, ROSE = (0.56, 0.035, 0.05), (0.44, 0.02, 0.045), (0.80, 0.36, 0.45), (0.86, 0.82, 0.76), (0.72, 0.22, 0.34)
GOLD, AMBER, CREAM = (0.86, 0.60, 0.06), (0.80, 0.46, 0.05), (0.88, 0.76, 0.30)
daisy = lambda c, l: mum(c, l, 20, (0.78, 0.55, 0.06), 2, 0.40, 0.6)
T = [Tile((0.05, 0.08, 0.03)) for _ in range(8)]
side(T[0], [(carnation, RED), (carnation, WINE)], 34, 0.12)
side(T[1], [(carnation, PINK), (carnation, WHITE), (carnation, ROSE)], 34, 0.10)
side(T[2], [(mum, GOLD), (mum, AMBER), (mum, CREAM)], 36, 0.08, 24, leafr=40, slim=0.34)
side(T[3], [(daisy, (0.88, 0.87, 0.82))], 27, 0.14, 34, leafr=30, slim=0.22)
side(T[4], [(rose, (0.50, 0.02, 0.04)), (rose, (0.62, 0.05, 0.07))], 25, 0.30, 22, leafr=44, slim=0.42)
gladioli(T[5])
heads = [carnation(RED, 0.2), carnation(WINE, 0.2), carnation(PINK, 0.2), carnation(WHITE, 0.2), carnation(ROSE, 0.2), mum(GOLD, 0.2), mum(AMBER, 0.2), mum(CREAM, 0.2), daisy((0.88, 0.87, 0.82), 0.2), daisy((0.86, 0.84, 0.78), 0.2), rose((0.50, 0.02, 0.04), 0.2), rose((0.62, 0.05, 0.07), 0.2), floret((0.84, 0.46, 0.50), 0.2), floret((0.82, 0.34, 0.22), 0.2), bud(RED, 0.2)]
for i, h in enumerate(heads): T[6].put((i % 4 + 0.5) * N / 4, (i // 4 + 0.5) * N / 4, 58, h)
for _ in range(9): T[6].put(N * 0.875 + rng.normal() * 14, N * 0.875 + rng.normal() * 14, 30, leaf(GREEN if rng.random() < 0.5 else DEEP, rng.random() * 0.4, 0.34)) # 15: a tuft of leaves
# 7, left: one spray, its stem up the middle from the bottom, leaflets in pairs
LEAFY = (0.075, 0.135, 0.045); s = T[7]
for k in range(15):
    y = N * (0.97 - 0.063 * k); L = N * 0.13 * np.sin(np.pi * (0.16 + 0.8 * k / 15)) + 12
    for sd in (-1, 1):
        t = -np.pi / 2 + sd * (0.85 - 0.03 * k); cx, cy = N / 4 + np.cos(t) * L * 0.9, y + np.sin(t) * L * 0.9
        def fr(u, v, q, th, t=t, c=jitter(LEAFY, 0.12)): a, b = u * np.cos(t) + v * np.sin(t), -u * np.sin(t) + v * np.cos(t); w = 0.27 * (1 - a * a) * (1 - 0.25 * a); return (np.abs(a) < 1) & (np.abs(b) < w), c * (0.8 + 0.25 * np.abs(b) / np.maximum(w, 1e-3) + 0.3 * (np.abs(b) < 0.025))[..., None], 0.4 + 0.1 * (b < 0) + 0.02 * k - 0.03 * a
        s.put(cx, cy, L * 1.02, fr)
stem = (np.abs(xx - N / 4 - 3 * np.sin(yy / 60)) < 3.2) & (yy > N * 0.05); s.a[stem] = 1; s.c[stem] = (0.20, 0.24, 0.10); s.z[stem] = 0.7
def flat(t): # the lit drawing, its colors carried out past the cut edge so that small pictures of it keep no dark rim
    d = t.done() * t.a[..., None]; w = t.a.copy(); out, ow = d.copy(), w.copy()
    for sg in (3, 9, 27, 80): g = np.exp(-2 * (np.pi * sg * F / N) ** 2); bl = lambda a: np.fft.ifft2(np.fft.fft2(a) * g).real; W = np.clip(bl(w), 0, None); fill = np.dstack([bl(d[..., c]) for c in range(3)]) / np.maximum(W, 1e-5)[..., None]; m = (ow < 0.5) & (W > 0.004); out[m] = fill[m]; ow[m] = 1
    return np.clip(out, 0, 1)
page = np.ones((N, N // 2, 3)) * np.array((0.50, 0.475, 0.41)) # newsprint: columns of gray lines, headlines, a picture
def ink(y0, y1, x0, x1, v): page[y0:y1, x0:x1] = page[y0:y1, x0:x1] * (1 - v) + 0.06 * v
for c in range(4):
    x0 = 8 + c * 61; y = 60
    while y < N - 8:
        if rng.random() < 0.05: h = int(rng.integers(34, 70)); g = 0.35 + 0.5 * (soft[y:y + h, x0:x0 + 55] > 0)[:N - y]; page[y:y + g.shape[0], x0:x0 + 55] *= (1 - 0.7 * g)[..., None]; y += h + 5; continue
        if rng.random() < 0.07:
            for _ in range(2): ink(y, y + 7, x0, x0 + int(rng.integers(34, 55)), 0.75); y += 10
            continue
        x = x0
        while x < x0 + 52: w = int(rng.integers(3, 11)); ink(y, y + 2, x, min(x + w, x0 + 55), 0.42); x += w + 2
        y += 4
x = 14
while x < 236: w = int(rng.integers(10, 30)); ink(14, 40, x, min(x + w, 242), 0.8); x += w + 6
ink(48, 50, 6, 250, 0.6); page *= (1 + 0.05 * fine[:, :N // 2, None] + 0.05 * soft[:, :N // 2, None])
sheet = np.zeros((2 * N, 4 * N, 4))
for i, t in enumerate(T): sheet[(i // 4) * N:(i // 4 + 1) * N, (i % 4) * N:(i % 4 + 1) * N] = np.dstack([flat(t), t.a])
sheet[N:, 3 * N + N // 2:, :3] = np.clip(page, 0, 1); sheet[N:, 3 * N + N // 2:, 3] = 1
rgb = sheet[..., :3]; srgb = np.where(rgb <= 0.0031308, rgb * 12.92, 1.055 * np.maximum(rgb, 1e-6) ** (1 / 2.4) - 0.055); Image.fromarray((np.dstack([srgb, sheet[..., 3]]) * 255 + 0.5).astype(np.uint8), 'RGBA').save(sys.argv[1])
for i, t in enumerate(T): q = sheet[(i // 4) * N:(i // 4 + 1) * N, (i % 4) * N:(i % 4 + 1) * N]; m = q[..., 3] > 0.5; print(i, 'mean reflectance', (q[m][:, :3].mean(0) * 100).round(1), 'covered', m.mean().round(2))
