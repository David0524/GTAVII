"""Drawn (not photographed) flowers for W 28th Street's market: eight squares of 0.5 m, each seamless, in one sheet 4 x 2.
  python3 -I tools/streets/flowerArt.py <out.png>
0 red carnations 1 pink and white carnations 2 yellow mums 3 daisies 4 red roses in leaf 5 mauve and violet stock 6 fern and leaf 7 leaf sprays, cut out (alpha)"""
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
T = [Tile((0.03, 0.05, 0.02)) for _ in range(8)]
bed(T[0], [lambda l: carnation((0.56, 0.035, 0.05), l), lambda l: carnation((0.44, 0.02, 0.045), l)], 37, 60)
bed(T[1], [lambda l: carnation((0.80, 0.36, 0.45), l), lambda l: carnation((0.86, 0.82, 0.76), l), lambda l: carnation((0.72, 0.22, 0.34), l)], 37, 60)
bed(T[2], [lambda l: mum((0.86, 0.60, 0.06), l), lambda l: mum((0.80, 0.46, 0.05), l), lambda l: mum((0.88, 0.76, 0.30), l)], 40, 64)
bed(T[3], [lambda l: mum((0.88, 0.87, 0.82), l, 20, (0.78, 0.55, 0.06), 2, 0.40, 0.6)], 31, 58, 120)
bed(T[4], [lambda l: rose((0.50, 0.02, 0.04), l), lambda l: rose((0.62, 0.05, 0.07), l)], 27, 66, 150)
bed(T[5], [lambda l: carnation((0.40, 0.20, 0.52), l), lambda l: carnation((0.62, 0.40, 0.66), l), lambda l: carnation((0.28, 0.13, 0.44), l)], 19, 34, 90, 22)
for _ in range(900): T[6].put(rng.random() * N, rng.random() * N, 22 + 26 * rng.random(), leaf((GREEN, DEEP, (0.22, 0.32, 0.12))[rng.integers(3)], 0.9 * rng.random(), 0.22 + 0.2 * rng.random()))
# 7: one spray that fills the square, stem up the middle from the bottom: leaflets in pairs
GREEN = (0.075, 0.135, 0.045); s = T[7]; s.c[:] = GREEN # full leaves: darker than the young ones between flowers
for k in range(15):
    y = N * (0.97 - 0.063 * k); L = N * 0.21 * np.sin(np.pi * (0.16 + 0.8 * k / 15)) + 16
    for sd in (-1, 1):
        t = -np.pi / 2 + sd * (1.05 - 0.035 * k); cx, cy = N / 2 + np.cos(t) * L, y + np.sin(t) * L * 0.9
        def fr(u, v, q, th, t=t, c=jitter(GREEN, 0.12)): a, b = u * np.cos(t) + v * np.sin(t), -u * np.sin(t) + v * np.cos(t); w = 0.27 * (1 - a * a) * (1 - 0.25 * a); return (np.abs(a) < 1) & (np.abs(b) < w), c * (0.8 + 0.25 * np.abs(b) / np.maximum(w, 1e-3) + 0.3 * (np.abs(b) < 0.025))[..., None], 0.4 + 0.1 * (b < 0) + 0.02 * k - 0.03 * a
        s.put(cx, cy, L * 1.02, fr)
stem = (np.abs(xx - N / 2 - 3 * np.sin(yy / 60)) < 3.2) & (yy > N * 0.05); s.a[stem] = 1; s.c[stem] = (0.20, 0.24, 0.10); s.z[stem] = 0.7
sheet = np.zeros((2 * N, 4 * N, 4))
for i, t in enumerate(T): sheet[(i // 4) * N:(i // 4 + 1) * N, (i % 4) * N:(i % 4 + 1) * N] = np.dstack([t.done(), t.a if i == 7 else np.ones((N, N))])
rgb = sheet[..., :3]; srgb = np.where(rgb <= 0.0031308, rgb * 12.92, 1.055 * np.maximum(rgb, 1e-6) ** (1 / 2.4) - 0.055); Image.fromarray((np.dstack([srgb, sheet[..., 3]]) * 255 + 0.5).astype(np.uint8), 'RGBA').save(sys.argv[1])
for i, t in enumerate(T): q = sheet[(i // 4) * N:(i // 4 + 1) * N, (i % 4) * N:(i % 4 + 1) * N, :3]; print(i, 'mean reflectance', (q.reshape(-1, 3).mean(0) * 100).round(1))
