"""Drawn (not photographed) art for what lies in the street: iron covers, gratings, cellar plate, vault lights, patches, tar, stains.
  python3 -I tools/streets/coverArt.py <out dir>
One 512 px RGBA picture a layer: R square root of brightness, G/B normal x/y from a drawn height, A coverage.
No lettering: a real cover carries a maker's or a utility's name, and those are other people's."""
import sys, os
import numpy as np
from PIL import Image
out = sys.argv[1]; os.makedirs(out, exist_ok=True); N = 512; K = 2; M = N * K; rng = np.random.default_rng(74)
Y, X = np.meshgrid((np.arange(M) + 0.5) / M, (np.arange(M) + 0.5) / M, indexing='ij'); cx, cy = X - 0.5, Y - 0.5; r = np.hypot(cx, cy); th = np.arctan2(cy, cx)
fy, fx = np.meshgrid(np.fft.fftfreq(M) * M, np.fft.fftfreq(M) * M, indexing='ij'); F = np.hypot(fx, fy)
def field(lo, slope, hi=300):
    a = np.fft.ifft2(np.fft.fft2(rng.normal(size=(M, M))) * np.where((F >= lo) & (F < hi), np.maximum(F, 1) ** -slope, 0)).real; return a / a.std()
def blur(a, s): return np.fft.ifft2(np.fft.fft2(a) * np.exp(-2 * (np.pi * s * K * F / M) ** 2)).real
st = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
def save(name, h, lum, alpha, size, depth, soft=0.8):
    """h 0..1 drawn height, `depth` its real range and `size` the picture's width, both in meters"""
    h = blur(h, soft); g = depth / (size / M); gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2 * g; gy = (np.roll(h, 1, 0) - np.roll(h, -1, 0)) / 2 * g; n = np.sqrt(gx * gx + gy * gy + 1)
    ch = np.stack([np.sqrt(np.clip(lum, 0, 1)), 0.5 - 0.5 * gx / n, 0.5 - 0.5 * gy / n, np.clip(alpha, 0, 1)], -1).reshape(N, K, N, K, 4).mean((1, 3))
    Image.fromarray((ch * 255 + 0.5).astype(np.uint8), 'RGBA').save(f'{out}/{name}.png')
wear, rust, grit = field(3, 1.3), field(6, 1.0), field(40, 0.3)
def iron(h, dirtlow=0.62):  # tops rubbed bright by tires and shoes, dirt packed in the low places
    return np.clip(0.085 + 0.075 * h * (0.8 + 0.25 * wear) + 0.012 * rust + 0.01 * grit, 0.02, 1) * (dirtlow + (1 - dirtlow) * h)
ring = lambda a, b, s=0.004: st(a - s, a, r) * (1 - st(b, b + s, r))
# 0 waffle cover: raised squares inside two rims, a pick hole at each side
p = 1 / 15; sq = st(0.16, 0.24, np.minimum(1 - np.abs((X / p) % 1 * 2 - 1), 1 - np.abs((Y / p) % 1 * 2 - 1))); inner = 1 - st(0.405, 0.41, r)
h = sq * inner * 0.8 + ring(0.415, 0.44) * 0.85 + ring(0.458, 0.495) * 1.0
for s in (-1, 1): h *= st(0.014, 0.02, np.hypot(cx - s * 0.36, cy * 0.6))
save('0_cover_waffle', h, iron(h), 1 - st(0.494, 0.499, r), 0.84, 0.007)
# 1 vented cover: rings of round holes between raised rings, spokes
h = 0.55 * np.ones_like(r)
for a, b in ((0.05, 0.075), (0.155, 0.175), (0.265, 0.285), (0.375, 0.395)): h = np.maximum(h, ring(a, b))
h = np.maximum(h, ((np.abs(((th / (2 * np.pi) * 12) % 1) - 0.5) * 2 * np.pi / 12 * r < 0.006) & (r > 0.075) & (r < 0.375)) * 1.0); dark = np.ones_like(r)
for R, n in ((0.115, 6), (0.22, 12), (0.33, 24)):
    t = ((th / (2 * np.pi) * n + 0.5) % 1 - 0.5) * 2 * np.pi / n * R; hole = 1 - st(0.018, 0.022, np.hypot(r - R, t)); h *= 1 - hole; dark *= 1 - 0.93 * hole
h = np.where(r > 0.405, ring(0.42, 0.445) * 0.8 + ring(0.46, 0.495), h); save('1_cover_vented', h, iron(h) * dark, 1 - st(0.494, 0.499, r), 0.84, 0.008)
# 2 subway grating, repeats every 0.5 m: bearing bars on edge, round ties across; dark below
bar = 1 - st(0.17, 0.24, np.abs((X * 16) % 1 - 0.5)); tie = 1 - st(0.05, 0.08, np.abs((Y * 5) % 1 - 0.5)); h = np.maximum(bar, tie * 0.75)
save('2_grating', h, np.clip(0.012 + h * (0.12 + 0.02 * wear + 0.02 * rust), 0, 1), np.ones_like(r), 0.5, 0.012, 0.6)
# 3 diamond plate, repeats every 0.4 m
def lug(u, v, s): a, b = u + s * v, v - s * u; return np.clip(1 - (a / 0.62) ** 2 - (b / 0.17) ** 2, 0, 1) ** 0.5
G = 10; u, v = (X * G) % 1 * 2 - 1, (Y * G) % 1 * 2 - 1; par = ((np.floor(X * G) + np.floor(Y * G)) % 2) * 2 - 1; h = lug(u / 1.42, v / 1.42, par) ; h = np.clip(h, 0, 1)
save('3_plate', h, np.clip(0.105 + 0.07 * h * (1 + 0.3 * wear) + 0.018 * rust + 0.01 * grit, 0.03, 1), np.ones_like(r), 0.4, 0.0025)
# 4 vault lights, repeats every 0.6 m: glass discs in an iron-ribbed slab, some gone and filled with cement
G = 8; ci = (np.floor(X * G) + np.floor(Y * G) * G).astype(int); q = rng.random(G * G)[ci]; d = np.hypot((X * G) % 1 - 0.5, (Y * G) % 1 - 0.5); glass = 1 - st(0.33, 0.36, d); rim = st(0.33, 0.36, d) * (1 - st(0.41, 0.44, d))
h = 0.55 + 0.3 * rim - 0.15 * glass; tone = np.where(q < 0.16, 0.26, 0.035 + 0.06 * q); save('4_vault_light', h, (0.2 + 0.015 * grit + 0.02 * wear) * (1 - glass) * (1 - 0.45 * rim) + glass * tone, np.ones_like(r), 0.6, 0.005)
# 5 catch basin: a heavy slotted grate in its frame
fr = np.maximum(np.abs(cx), np.abs(cy)); slot = st(0.10, 0.16, np.abs((X * 9) % 1 - 0.5) * -1 + 0.34) * st(0.05, 0.09, 0.44 - np.abs(cy)) * (st(0.03, 0.05, np.abs(cy))) * (np.abs(cx) < 0.43)
h = 1 - slot; h *= 1 - 0.7 * ((fr > 0.452) & (fr < 0.462)); save('5_basin', h, iron(h) * (1 - 0.94 * slot), 1 - st(0.488, 0.498, fr), 0.8, 0.02)
# 6 small valve cap
h = ring(0.33, 0.47, 0.02) * 1.0 + (1 - st(0.27, 0.29, r)) * 0.8; h *= 1 - 0.8 * (1 - st(0.03, 0.05, np.hypot(cx, cy * 0.35))); save('6_cap', h, iron(h), 1 - st(0.48, 0.495, r), 0.24, 0.006)
# 7 patch edge, 8 tar seam (runs along x), 9 pothole, 10 stain, 11 coal chute
wob = 0.008 * field(3, 1.6, 40) + 0.0012 * field(20, 0.8); e = 0.5 - np.maximum(np.abs(cx), np.abs(cy)) + wob; body = st(0.022, 0.034, e); tar = st(0.012, 0.024, e) * (1 - st(0.045, 0.07, e + 0.4 * wob))
save('7_patch', body * 0.5 + tar * 0.45, np.clip(0.30 + 0.03 * wear + 0.02 * grit - 0.19 * tar, 0.05, 1), np.maximum(body * 0.94, tar), 1.6, 0.012, 1.5)
wave = lambda lo, hi, sl: (lambda q: q / q.std())(np.fft.ifft(np.fft.fft(rng.normal(size=M)) * np.where((np.abs(np.fft.fftfreq(M) * M) >= lo) & (np.abs(np.fft.fftfreq(M) * M) < hi), np.maximum(np.abs(np.fft.fftfreq(M) * M), 1) ** -sl, 0)).real)[None, :]
c = 0.10 * wave(1, 14, 1.6); w = 0.12 + 0.03 * wave(2, 40, 1.0); s = 1 - st(0.8, 1, np.abs(cy - c) / np.maximum(w, 0.03)); save('8_tar', s, 0.10 + 0.02 * wear * s, s, 0.3, 0.003, 1.5)
e = 0.33 + 0.05 * field(2, 1.8, 24) + 0.004 * field(20, 0.7) - r; pit = st(0, 0.05, e); stones = field(30, 0.2, 120); save('9_pothole', 1 - pit + 0.10 * stones * pit, np.clip(0.20 - 0.09 * st(0.0, 0.03, e) * (1 - st(0.05, 0.1, e)) + 0.05 * stones * pit, 0.03, 1), st(-0.03, 0.0, e), 0.7, 0.045, 1.2)
e = 0.30 + 0.08 * field(2, 1.9, 60) - r * 0.95; run = field(5, 1.0); save('10_stain', np.zeros_like(r), 0.12 + 0.03 * run, st(-0.02, 0.24, e) * (0.62 + 0.08 * run) * st(0.5, 0.42, r), 1.2, 0)
h = ring(0.42, 0.49, 0.01) + (1 - st(0.40, 0.41, r)) * (0.35 + 0.5 * (st(0.3, 0.5, np.cos(th * 8)) * (r > 0.12) * (r < 0.36)) + 0.5 * (1 - st(0.08, 0.09, r))); save('11_chute', h, iron(h), 1 - st(0.488, 0.497, r), 0.42, 0.006)
