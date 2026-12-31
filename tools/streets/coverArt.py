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
g2 = np.random.default_rng(23) # dice of its own, so that no other picture moves
def field2(lo, slope, hi=300): a = np.fft.ifft2(np.fft.fft2(g2.normal(size=(M, M))) * np.where((F >= lo) & (F < hi), np.maximum(F, 1) ** -slope, 0)).real; return a / a.std()
wear, rust, grit = field(3, 1.3), field(6, 1.0), field(40, 0.3)
def iron(h, dirtlow=0.62):  # tops rubbed bright by tires and shoes, dirt packed in the low places
    return np.clip(0.085 + 0.075 * h * (0.8 + 0.25 * wear) + 0.012 * rust + 0.01 * grit, 0.02, 1) * (dirtlow + (1 - dirtlow) * h)
ring = lambda a, b, s=0.004: st(a - s, a, r) * (1 - st(b, b + s, r))
# 0 waffle cover: raised squares inside two rims, a pick hole at each side
p = 1 / 15; sq = st(0.16, 0.24, np.minimum(1 - np.abs((X / p) % 1 * 2 - 1), 1 - np.abs((Y / p) % 1 * 2 - 1))); inner = 1 - st(0.405, 0.41, r)
h = sq * inner * 0.8 + ring(0.418, 0.436) * 0.6 + ring(0.464, 0.495) * 0.75
for s in (-1, 1): h *= st(0.014, 0.02, np.hypot(cx - s * 0.36, cy * 0.6))
# tires strike the rim and the squares' tops: bare bright metal there, most on the outer rim, not all the way round
shine = lambda: (ring(0.47, 0.488) * 0.24 * st(-0.3, 0.9, field2(2, 1.0, 12)) + ring(0.42, 0.434) * 0.05) * np.clip(0.75 + 0.35 * np.sin(th + 0.8) + 0.12 * wear, 0.15, 1.3)
def used(h, lum): # forty years in the road: the low places packed with street dirt, more on one side; the joint between lid and frame full of it, open and black in places; tops worn bright only where the wheels go
    side_, crumbs = field2(1, 1.7, 14), field2(40, 0.2); pack = st(-0.7, 0.9, side_) * (1 - np.clip(h, 0, 1)); joint_ = ring(0.443, 0.456); open_ = st(0.1, 0.9, field2(3, 1.2, 40))
    lum = lum * (0.82 + 0.16 * field2(2, 1.5, 30)) + 0.10 * np.clip(h, 0, 1) * st(0.2, 1.3, side_ * -1) * st(-0.4, 0.8, field2(8, 0.9))
    lum = lum * (1 - 0.8 * pack) + 0.8 * pack * (0.088 + 0.018 * crumbs); return np.clip(np.where(joint_ > 0.3, 0.02 + (1 - open_) * (0.075 + 0.015 * crumbs), lum), 0.012, 0.5)
save('0_cover_waffle', h, used(h, iron(h) + shine() + 0.03 * sq * inner), 1 - st(0.494, 0.499, r), 0.84, 0.007)
# 1 vented cover: rings of round holes between raised rings, spokes
h = 0.55 * np.ones_like(r)
for a, b in ((0.05, 0.075), (0.155, 0.175), (0.265, 0.285), (0.375, 0.395)): h = np.maximum(h, ring(a, b))
h = np.maximum(h, ((np.abs(((th / (2 * np.pi) * 12) % 1) - 0.5) * 2 * np.pi / 12 * r < 0.006) & (r > 0.075) & (r < 0.375)) * 1.0); dark = np.ones_like(r)
for R, n in ((0.115, 6), (0.22, 12), (0.33, 24)):
    t = ((th / (2 * np.pi) * n + 0.5) % 1 - 0.5) * 2 * np.pi / n * R; hole = 1 - st(0.018, 0.022, np.hypot(r - R, t)); h *= 1 - hole; dark *= 1 - 0.93 * hole
h = np.where(r > 0.405, ring(0.424, 0.44) * 0.55 + ring(0.466, 0.495) * 0.75, h); save('1_cover_vented', h, used(h, iron(h) + shine()) * dark, 1 - st(0.494, 0.499, r), 0.84, 0.008)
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
# a thin crack that forks, with tar run into only some of it: broad and glossy where filled, a dark hairline where not
fill = st(-0.1, 0.5, field(2, 1.7, 14)); a = np.zeros_like(r); lum = np.full_like(r, 0.05)
def crack_(g, on, w0): # where the smooth field g crosses zero: a line of even width however it turns
    global a, lum
    gx, gy = (np.roll(g, -1, 1) - np.roll(g, 1, 1)) * M / 2, (np.roll(g, -1, 0) - np.roll(g, 1, 0)) * M / 2; d = np.abs(g) / np.maximum(np.hypot(gx, gy), 0.35)
    hair = (1 - st(0.002, 0.0065, d)) * on * 0.85; w = (0.006 + 0.017 * fill * (1 + 0.25 * field(6, 1.0, 40))) * w0; tarred = (1 - st(np.maximum(w - 0.004, 0), w + 0.003, d)) * st(0.15, 0.4, fill) * on
    a = np.maximum(a, np.maximum(hair, tarred)); lum = np.where(tarred > 0.3, 0.085 + 0.02 * wear, lum)
bend = cy + 0.05 * field(1, 2.6, 9) + 0.0036 * field(8, 1.4, 44); crack_(bend, np.ones_like(r), 1.0)
for x0, dr, ln in ((0.2, 1, 0.34), (0.5, -1, 0.3), (0.74, 1, 0.22)): # forks leave it at a slant and die out
    q = np.clip((X - x0) / ln, 0, 1); crack_(bend - dr * (X - x0) * 0.9 + 0.0036 * field(7, 1.4, 44), ((X > x0) & (q < 1)) * st(1.0, 0.55, q), 0.55)
a *= np.abs(cy) < 0.47; save('8_tar', a, np.clip(lum, 0.02, 1), a, 0.9, 0.003, 0.8)
e = 0.33 + 0.05 * field(2, 1.8, 24) + 0.004 * field(20, 0.7) - r; pit = st(0, 0.05, e); stones = field(30, 0.2, 120); save('9_pothole', 1 - pit + 0.10 * stones * pit, np.clip(0.20 - 0.09 * st(0.0, 0.03, e) * (1 - st(0.05, 0.1, e)) + 0.05 * stones * pit, 0.03, 1), st(-0.03, 0.0, e), 0.7, 0.045, 1.2)
run = field(5, 1.0)
h = ring(0.42, 0.49, 0.01) + (1 - st(0.40, 0.41, r)) * (0.35 + 0.5 * (st(0.3, 0.5, np.cos(th * 8)) * (r > 0.12) * (r < 0.36)) + 0.5 * (1 - st(0.08, 0.09, r))); save('11_chute', h, iron(h), 1 - st(0.488, 0.497, r), 0.42, 0.006)

# 12 soot at the foot of a wall: repeats every 2 m along x, the wall at the picture's top (v 1), ragged where it thins out
v1 = 1 - Y; reach = 0.45 + 0.13 * wave(1, 12, 1.0) + 0.06 * field(5, 1.0); save('12_soot', np.zeros_like(r), 0.10 + 0.02 * run, np.clip(st(1 - reach - 0.4, 0.93, v1) * (0.74 + 0.14 * field(4, 0.9)), 0, 0.92) * st(0, 0.06, v1), 2, 0)
def blobs(n, rad, spread, lo=0.4, power=1.0): # scattered soft-edged spots, denser in the middle
    o = np.zeros((M, M))
    for _ in range(n):
        q = spread * rng.random() ** power; t = rng.random() * 2 * np.pi; px, py = (0.5 + q * np.cos(t)) * M, (0.5 + q * np.sin(t)) * M; R0 = rad * M * (0.55 + 0.9 * rng.random() ** 2); b = int(R0 * 1.8) + 2; xa, xb, ya, yb = int(max(0, px - b)), int(min(M, px + b)), int(max(0, py - b)), int(min(M, py + b)); yy, xx = np.mgrid[ya:yb, xa:xb]
        th_ = np.arctan2(yy - py, xx - px); R1 = R0 * (1 + 0.16 * np.sin(2 * th_ + t) + 0.1 * np.sin(3 * th_ + 5 * t)); o[ya:yb, xa:xb] = np.maximum(o[ya:yb, xa:xb], np.clip((R1 - np.hypot(xx - px, yy - py)) / (R0 * 0.35 + 1), 0, 1) * (lo + (1 - lo) * rng.random()))
    return o
# 13 drips: a dark core of rust and lime under an air conditioner, splashes round it. 14 trodden gum, black, 1.2 m of it
core = st(0.0, 0.2, 0.16 + 0.04 * field(2, 1.6, 30) - r); dr = np.maximum(blobs(90, 0.013, 0.36, 0.3, 0.8), core * 0.75); halo = st(0.14, 0.17, r + 0.02 * field(3, 1.4, 30)) * (1 - st(0.17, 0.22, r + 0.02 * field(3, 1.4, 30)))
save('13_drips', np.zeros_like(r), np.where(halo * 0.5 > dr, 0.5, 0.11 + 0.02 * run), np.maximum(dr * 0.8, halo * 0.3), 0.8, 0)
gm = blobs(46, 0.0125, 0.46, 0.55, 0.75); save('14_gum', gm * 0.4, np.clip(0.075 + 0.05 * rng.random() + 0.01 * run, 0.03, 1), gm * 0.85, 1.2, 0.001)
# 15 worn patch: no outline, edges feathered into the old road, sagging in the middle. 16 sawn patch: straight edges, a hairline joint, one side lipped with tar
wob = 0.030 * field(2, 1.7, 30) + 0.006 * field(12, 0.9); e = 0.5 - np.maximum(np.abs(cx), np.abs(cy)) + wob - 0.02; body = st(0.0, 0.075, e); save('15_patch_worn', 1 - 0.8 * st(0.0, 0.28, e), np.clip(0.30 + 0.014 * wear + 0.01 * grit + 0.05 * st(0.1, 0.0, e), 0.05, 1), body * (0.80 + 0.08 * field(4, 1.0)), 1.6, 0.014, 3)
e = 0.5 - np.maximum(np.abs(cx), np.abs(cy)) - 0.010 + 0.0035 * field(8, 1.0); joint = st(0, 0.003, e) * (1 - st(0.005, 0.009, e)); side = st(0.012, 0.0, np.abs(0.5 + cx + 0.0 - 0.012 - 0.007 * wave(2, 40, 0.9).T)) ; save('16_patch_sawn', 1 - joint - 0.5 * st(0.0, 0.22, e), np.clip(0.30 + 0.009 * wear + 0.01 * grit - 0.24 * np.maximum(joint, side), 0.04, 1), np.maximum(st(0, 0.004, e) * 0.95, side * 0.9), 1.6, 0.010, 1.0)
def gutter_trash():
    """17: four separate groups side by side, each 0.275 x 0.55 m (dressing.ts deals them out), real sizes: a torn newspaper sheet, a flattened cup, cigarette packs, crumpled wrappers, caps, butts, crumbs.
    No lettering. Its own dice, so that the other pictures stay as they are."""
    g = np.random.default_rng(1974); W_, D_ = 1.1, 0.55; U, V = X * W_, Y * D_
    def noise(lo, slope, hi=300): a = np.fft.ifft2(np.fft.fft2(g.normal(size=(M, M))) * np.where((F >= lo) & (F < hi), np.maximum(F, 1) ** -slope, 0)).real; return a / a.std()
    edge, fold, crush = noise(7, 1.7, 90), np.abs(noise(5, 1.4, 60)), np.abs(noise(16, 1.0, 160)); H, L, A = np.zeros((M, M)), np.full((M, M), 0.2), np.zeros((M, M))
    def lay(x, y, t, w, d, tone, height, ragged=0.004, taper=0.0, tex=None, round_=False):
        a, b = (U - x) * np.cos(t) + (V - y) * np.sin(t), -(U - x) * np.sin(t) + (V - y) * np.cos(t); hw = w / 2 * (1 + taper * b / d)
        e = (1 - np.hypot(a / (w / 2), b / (d / 2))) * min(w, d) / 2 if round_ else np.minimum(hw - np.abs(a), d / 2 - np.abs(b)); m = e + ragged * edge > 0
        L[m] = (tone * (1 + 0 * a) if tex is None else tone * tex(a, b))[m] * 1.0; H[m] = height[m] if isinstance(height, np.ndarray) else height; A[m] = 1
    r_ = lambda a, b: a + (b - a) * g.random()
    # crumbs, sand and shredded paper under everything, thickest along the middle
    dust = noise(3, 0.9, 200) + 1.2 * noise(60, 0.1) - 0.5 - np.abs(V - 0.27) * 7; A = np.maximum(A, 0.55 * st(0.7, 1.7, dust)); L = np.where(A > 0, 0.15, L)
    for _ in range(30): lay(r_(0.03, 0.245) + 0.275 * g.integers(4), r_(0.12, 0.43), r_(0, 3.1), r_(0.006, 0.02), r_(0.005, 0.013), r_(0.16, 0.5), 0.3, 0.003)
    sheet = lambda a, b: (0.86 + 0.14 * (fold < 0.75)) * np.where((np.abs(((b + 0.5) / 0.0052) % 1 - 0.5) < 0.23) & (np.abs(((a + 0.5) / 0.047) % 1 - 0.5) < 0.43) & (edge > -1.4), 0.74, 1.0) # gray columns, no letters
    lay(0.4125, 0.27, 0.35, 0.19, 0.15, 0.4, 0.25 + 0.3 * np.clip(fold, 0, 2), 0.007, 0, sheet)
    lay(0.665, 0.32, 0.9, 0.082, 0.10, 0.5, 0.45 + 0.25 * np.clip(crush, 0, 2), 0.0015, 0.28, lambda a, b: np.where(np.abs(b - 0.008) < 0.012, 0.42, 1.0) * (0.85 + 0.12 * np.clip(crush, 0, 1.5))) # cup trodden flat, a band round it
    for x, y, t, tone in ((0.14, 0.24, 0.3, 0.47), (0.94, 0.40, 2.2, 0.2)): lay(x, y, t, 0.056, 0.086, tone, 0.4 + 0.2 * np.clip(crush, 0, 2), 0.0012, 0, lambda a, b: np.where(b > 0.018, 0.62, 1.0) * (0.85 + 0.15 * np.clip(crush, 0, 1.4))) # cigarette packs
    for x, y, w, tone in ((0.75, 0.17, 0.06, 0.48), (0.99, 0.23, 0.065, 0.44), (0.21, 0.36, 0.045, 0.3), (0.07, 0.38, 0.05, 0.52)): lay(x, y, r_(0, 3), w, w * r_(0.65, 0.95), tone, 0.6 + 0.4 * np.clip(crush, 0, 2), 0.005, 0, lambda a, b: 0.62 + 0.38 * np.clip(crush, 0, 1.6), True) # crumpled
    for x, y in ((0.45, 0.42), (0.61, 0.20), (0.11, 0.14)): lay(x, y, 0, 0.028, 0.028, 0.28, 0.5, 0.0006, 0, lambda a, b: 0.6 + 0.4 * (np.hypot(a, b) < 0.0105), True) # bottle caps
    for _ in range(24): lay(r_(0, 1) * 0.205 + 0.035 + 0.275 * g.integers(4), np.clip(0.28 + 0.07 * g.normal(), 0.05, 0.5), r_(0, 3.1), r_(0.026, 0.048), 0.0078, 0.5, 0.35, 0.0007, 0, lambda a, b: np.where(a > 0.006, 0.55, 1.0)) # butts, the filter end tan
    q_ = (X * 4) % 1; fade = st(0, 0.05, np.minimum(q_, 1 - q_)) * st(0, 0.03, np.minimum(Y, 1 - Y)); save('17_scraps', H * (A > 0.9), np.clip(L * (0.95 + 0.04 * rust), 0.03, 0.62), A * 0.97 * fade, 1.1, 0.004, 0.7)
    # 20: what drifts against the curb, 2.2 x 0.55 m, the curb at the top edge (V = 0): sand and street dirt thinning out into the road, then butts, crumbs, splinters, bits of leaf
    W_ = 2.2; U = X * W_; H, L, A = np.zeros((M, M)), np.full((M, M), 0.13), np.zeros((M, M)); reach = 0.2 + 0.07 * noise(2, 1.2, 20)
    sand = st(0.9, 0.0, V / np.clip(reach, 0.06, 1)); grain_ = noise(90, 0.0, 400); A = np.clip(sand * (0.78 + 0.2 * noise(10, 0.8)) + 0.22 * sand * grain_, 0, 0.85); L = 0.088 + 0.028 * noise(6, 0.8) + 0.045 * np.clip(grain_, -1, 2)
    down = lambda: min(0.5, 0.012 + abs(g.normal()) * 0.13)
    for _ in range(190): lay(r_(0.03, 2.17), down(), r_(0, 3.1), r_(0.006, 0.022), r_(0.004, 0.012), (0.12, 0.17, 0.3, 0.5)[g.integers(4)], 0.3, 0.003)
    for _ in range(26): lay(r_(0.05, 2.15), down(), r_(0, 3.1), r_(0.03, 0.07), r_(0.018, 0.035), r_(0.1, 0.2), 0.3 + 0.3 * np.clip(crush, 0, 1.5), 0.005, 0, lambda a, b: 0.75 + 0.25 * (np.abs(b) > 0.0015), True) # dead leaves
    for _ in range(46): lay(r_(0.04, 2.16), down(), g.normal() * 0.6, r_(0.026, 0.048), 0.0078, 0.5, 0.35, 0.0007, 0, lambda a, b: np.where(a > 0.006, 0.55, 1.0))
    for _ in range(12): lay(r_(0.05, 2.15), down(), r_(0, 3), r_(0.03, 0.065), r_(0.02, 0.04), r_(0.26, 0.5), 0.5 + 0.4 * np.clip(crush, 0, 2), 0.004, 0, lambda a, b: 0.65 + 0.35 * np.clip(crush, 0, 1.6))
    for _ in range(4): lay(r_(0.05, 2.15), down(), r_(-0.3, 0.3), r_(0.08, 0.13), 0.0035, 0.33, 0.4, 0.0005) # ice cream sticks
    L = np.where(L > 0.14, 0.14 + (L - 0.14) * 0.42, L) * (0.86 + 0.1 * field2(8, 0.6)) # a day in the gutter: nothing there stays white
    save('20_drift', H * (A > 0.9), np.clip(L, 0.03, 0.4), A * 0.97 * st(0, 0.05, np.minimum(X, 1 - X)) * st(1, 0.95, Y), 2.2, 0.004, 0.7)
    # 21: the garment trade's sweepings, four groups side by side like 17: snippets of cloth with pinked edges, tangled thread, pattern paper with its dashed line, a broken hanger
    W_ = 1.1; U = X * W_; H, L, A = np.zeros((M, M)), np.full((M, M), 0.3), np.zeros((M, M)); weave = 0.93 + 0.07 * np.sign(np.sin(U * 5200) * np.sin(V * 5200)); drape = np.clip(np.abs(noise(9, 1.5, 70)), 0, 2)
    pink = lambda a, b: np.ones_like(a)
    def snip(x, y, w, d, tone, kind): # cloth lies in soft folds; its cut edge is a fine zigzag
        t = r_(0, 3.1); a, b = (U - x) * np.cos(t) + (V - y) * np.sin(t), -(U - x) * np.sin(t) + (V - y) * np.cos(t); sk = r_(-0.6, 0.6); e = np.minimum(w / 2 - np.abs(a + sk * b), d / 2 - np.abs(b)) + 0.0012 * np.sign(np.sin((a + b) * 900)) + 0.006 * edge; m = e > 0
        pat = 1.0 if kind == 0 else np.where(np.abs((a / 0.012) % 1 - 0.5) < 0.22, 0.55, 1.0) if kind == 1 else np.where((np.abs((a / 0.02) % 1 - 0.5) < 0.2) ^ (np.abs((b / 0.02) % 1 - 0.5) < 0.2), 0.6, 1.0)
        L[m] = (tone * weave * (0.7 + 0.22 * drape) * pat)[m]; H[m] = (0.3 + 0.3 * drape)[m]; A[m] = 1
    for q in range(4):
        cx_ = 0.1375 + 0.275 * q
        for _ in range((5, 3, 7, 4)[q]): snip(cx_ + r_(-0.085, 0.085), r_(0.10, 0.44), r_(0.025, 0.11), r_(0.018, 0.055), r_(0.24, 0.5), int(g.integers(3)))
        for _ in range((2, 1, 3, 2)[q]): # a hank of thread: a loose walk, a millimeter thick
            px, py, th_ = cx_ + r_(-0.06, 0.06), r_(0.15, 0.40), r_(0, 6.28); tone = r_(0.25, 0.55)
            for _ in range(130):
                th_ += g.normal() * 0.55; px = np.clip(px + np.cos(th_) * 0.0035, cx_ - 0.115, cx_ + 0.115); py = np.clip(py + np.sin(th_) * 0.0035, 0.04, 0.51); I0, J0 = int(py / D_ * M), int(px / W_ * M); A[I0 - 2:I0 + 2, J0 - 1:J0 + 2] = 1; L[I0 - 2:I0 + 2, J0 - 1:J0 + 2] = tone; H[I0 - 2:I0 + 2, J0 - 1:J0 + 2] = 0.8
    lay(0.4125, 0.29, 0.5, 0.19, 0.15, 0.4, 0.2 + 0.25 * np.clip(fold, 0, 2), 0.006, 0.5, lambda a, b: (0.86 + 0.14 * (fold < 0.75)) * np.where((np.abs(np.hypot(a + 0.16, b) - 0.17) < 0.0012) & ((np.arctan2(b, a + 0.16) * 24) % 1 < 0.6), 0.35, 1.0)) # tissue pattern: one dashed curve
    for a_, b_, t_, l_ in ((0.90, 0.30, 0.42, 0.16), (0.985, 0.36, 2.45, 0.13)): lay(a_, b_, t_, l_, 0.012, 0.3, 0.9, 0.0008) # a wooden hanger in two pieces, its hook gone
    q_ = (X * 4) % 1; fade = st(0, 0.05, np.minimum(q_, 1 - q_)) * st(0, 0.03, np.minimum(Y, 1 - Y)); save('21_cloth', H * (A > 0.9), np.clip(L, 0.03, 0.62), A * 0.97 * fade, 1.1, 0.005, 0.6)
# 17 trodden paper, matchbooks and butts   18 leaves gone flat and brown
def scraps(n, w, h_, tones):
    a_, l_ = np.zeros((M, M)), np.full((M, M), 0.3)
    for _ in range(n):
        px, py, t, ww, hh, tone = rng.random() * M, (0.5 + 0.4 * (rng.random() - 0.5) * 2) * M, rng.random() * np.pi, w * M * (0.5 + rng.random()), h_ * M * (0.5 + rng.random()), rng.choice(tones); u_, v_ = (X * M - px) * np.cos(t) + (Y * M - py) * np.sin(t), -(X * M - px) * np.sin(t) + (Y * M - py) * np.cos(t)
        near_ = (np.abs(u_) < ww) & (np.abs(v_) < hh); m_ = near_ & (np.maximum(np.abs(u_) / ww, np.abs(v_) / hh) < 0.86 + 0.09 * tear); a_[m_] = 1; l_[m_] = tone * (0.82 + 0.1 * run[m_] + 0.12 * np.sign(u_[m_] - ww * (rng.random() - 0.5)))
    return a_, l_
tear = field(18, 0.6, 160); a1, l1 = scraps(9, 0.045, 0.032, [0.42, 0.34, 0.5, 0.26]); a2, l2 = scraps(34, 0.014, 0.0035, [0.5, 0.36, 0.3]); gutter_trash()
a_, l_ = np.zeros((M, M)), np.full((M, M), 0.2)
for _ in range(34): # an ellipse nipped to a point at both ends, with a midrib
    px, py, t, L_ = rng.random() * M, (0.5 + 0.38 * (rng.random() - 0.5) * 2) * M, rng.random() * np.pi, M * (0.022 + 0.022 * rng.random()); u_, v_ = ((X * M - px) * np.cos(t) + (Y * M - py) * np.sin(t)) / L_, (-(X * M - px) * np.sin(t) + (Y * M - py) * np.cos(t)) / L_; m_ = (np.abs(u_) < 1) & (np.abs(v_) < 0.55 * (1 - u_ ** 2) * (1 + 0.12 * np.sin(u_ * 9 + t))); a_[m_] = 1; l_[m_] = (0.12 + 0.16 * rng.random()) * np.where(np.abs(v_[m_]) < 0.04, 1.35, 1)
save('18_leaves', a_, np.clip(l_ * (1 + 0.1 * run), 0.03, 1), a_ * 0.95, 1.2, 0.002)

# 10 spilled and tracked: a few overlapping spills with a hard rim that dried darker, drops thrown outward, a trail
def spill(px, py, R0, k): # signed distance-like height of one spill, ragged by noise that grows outward
    th_ = np.arctan2(cy - py, cx - px); d_ = np.hypot(cx - px, cy - py); return R0 * (1 + 0.20 * np.sin(3 * th_ + k) + 0.12 * np.sin(7 * th_ + 2 * k)) + 0.012 * field(6, 1.2, 60) - d_
al = np.zeros_like(r)
for px, py, R0, k, w in ((-0.05, 0.03, 0.17, 1.1, 0.62), (0.13, -0.09, 0.10, 2.7, 0.5), (-0.20, -0.14, 0.075, 4.2, 0.55), (0.20, 0.17, 0.06, 0.4, 0.5)):
    e = spill(px, py, R0, k); al = np.maximum(al, w * (0.55 * st(0, 0.006, e) + 0.45 * st(0, 0.004, e) * (1 - st(0.008, 0.02, e))) * (0.8 + 0.14 * field(30, 0.5)))
drop_ = blobs(120, 0.008, 0.47, 0.35, 0.7); # (the drawn spills above had one flat tone and an outline like a map: the critic's helpers named it 3 of 3.) Old spills instead: soaked in, soft at the edge, darkest where it stood last, a rim only here and there
al = np.zeros_like(r)
for px, py, R0, k, w in ((-0.05, 0.03, 0.17, 1.1, 0.5), (0.13, -0.09, 0.10, 2.7, 0.42), (-0.20, -0.14, 0.075, 4.2, 0.46), (0.20, 0.17, 0.06, 0.4, 0.4)):
    th_ = np.arctan2(cy - py, cx - px); e = R0 * (1 + 0.14 * np.sin(2 * th_ + k) + 0.07 * np.sin(5 * th_ + 2 * k)) + 0.026 * field2(3, 1.5, 40) - np.hypot(cx - px, cy - py); pool = st(-0.5, 1.4, field2(2, 1.6, 16))
    al = 1 - (1 - al) * (1 - w * (st(-0.02, 0.09, e) * (0.35 + 0.65 * pool) + 0.3 * st(-0.004, 0.006, e) * (1 - st(0.01, 0.03, e)) * st(0.2, 1.0, field2(2, 1.0, 9))))
al = al * np.clip(0.9 + 0.16 * field2(30, 0.4), 0.4, 1.3)
save('10_stain', np.zeros_like(r), 0.12 + 0.02 * run, np.clip(np.maximum(al, drop_ * 0.7), 0, 0.9) * st(0.5, 0.46, np.maximum(np.abs(cx), np.abs(cy))), 1.2, 0)
# 19 rubber left by a turning tire: the whole mark along x, ribbed, scuffed, fading at both ends
rib = 0.6 + 0.4 * st(0.12, 0.3, np.abs((Y * 6) % 1 - 0.5)); al = st(0.02, 0.10, Y) * st(0.98, 0.9, Y) * rib * st(0, 0.3, X) * st(1.0, 0.6, X) * np.clip(0.42 + 0.30 * field(3, 0.8) + 0.2 * field(40, 0.3), 0, 0.85); save('19_tire', np.zeros_like(r), 0.06 + 0.01 * run, al, 1, 0)
# 23, 24 one lane's traffic, laid once over a whole crossing (u along the lane, 15 to 35 m; v across): stretched on purpose, wheels draw everything out. Both fade raggedly at their ends
def drawn(kx, ky, slope): # noise pulled out along the lane
    F2 = np.hypot(fx * kx, fy / ky); a = np.fft.ifft2(np.fft.fft2(rng.normal(size=(M, M))) * np.where((F2 >= 2) & (F2 < 90), np.maximum(F2, 1) ** -slope, 0)).real; return a / a.std()
ends = lambda w, n: st(0.0, w, X + 0.03 * n) * st(0.0, w, 1 - X + 0.03 * n)
long_, fine_, slow = drawn(3, 1, 1.1), drawn(1.2, 4, 0.7), drawn(1, 0.6, 1.5)
# 23 the oil dropped between the wheels, 1.3 m wide: one dark band with a clear side, unbroken where they wait and thinner where they roll, drops beside it
half_ = 0.27 + 0.018 * long_ + 0.02 * slow; al = st(-0.03, 0.06, half_ - np.abs(cy + 0.012 * slow)); al *= np.clip(0.51 + 0.05 * fine_ + 0.17 * slow, 0.1, 0.8)
dr = np.zeros_like(r)
for _ in range(420):
    px, py, R0 = rng.random(), 0.5 + rng.normal() * 0.17, 0.008 + 0.022 * rng.random() ** 2; x0, x1, y0, y1 = [int(np.clip(q, 0, 1) * M) for q in (px - 0.004, px + 0.004, py - R0, py + R0)]; dr[y0:y1, x0:x1] = np.maximum(dr[y0:y1, x0:x1], st(1, 0.55, np.hypot((X[y0:y1, x0:x1] - px) * 22 / 1.3, Y[y0:y1, x0:x1] - py) / R0) * (0.35 + 0.4 * rng.random()))
save('23_lane_oil', np.zeros_like(r), 0.043 + 0.006 * fine_, np.maximum(al, dr) * ends(0.1, slow) * st(0.5, 0.45, np.abs(cy)), 1.3, 0)
# 24 one wheel's path, 0.75 m wide: tar worn off the tops of the stones, so paler and smoother, in thin streaks
half_ = 0.34 + 0.02 * long_ + 0.02 * slow; al = st(-0.04, 0.16, half_ - np.abs(cy)) * np.clip(0.57 + 0.05 * fine_ + 0.12 * slow, 0.1, 0.8)
save('24_lane_wheel', np.zeros_like(r), np.clip(0.134 + 0.005 * fine_ + 0.004 * long_, 0.08, 0.2), al * ends(0.12, slow) * st(0.5, 0.45, np.abs(cy)), 0.75, 0)
# 25 a bead of tar poured along a crack (runs along x, 1.2 m of it; the bead is the middle half): domed, its edges run out unevenly, thin places where the road shows, grit trodden in
u25 = lambda lo, hi, s: (lambda q: q / q.std())(np.fft.ifft(np.fft.fft(rng.normal(size=M)) * np.where((np.abs(np.fft.fftfreq(M) * M) >= lo) & (np.abs(np.fft.fftfreq(M) * M) < hi), np.maximum(np.abs(np.fft.fftfreq(M) * M), 1) ** -s, 0)).real)[None, :]
up_, dn_ = 0.25 + 0.03 * u25(2, 40, .6), 0.25 + 0.03 * u25(2, 40, .6); q25 = np.where(cy > 0, cy / up_, -cy / dn_); dome = np.sqrt(np.clip(1 - q25 ** 2, 0, 1)); thin_ = np.clip(0.8 + 0.25 * u25(1, 9, .4), 0.35, 1)
save('25_tar_bead', dome * thin_ + 0.05 * field(60, 0.3) * dome, np.clip(0.075 + 0.02 * dome + 0.012 * field(40, 0.4), 0.03, 0.14), st(1.06, 0.9, q25) * np.clip(thin_ + 0.25, 0, 1), 0.16, 0.0045, 0.8)

# 26 the ring of newer asphalt round a cover, 1.75 times as wide as the cover: cut out by hand, so ragged outside, sunk toward the iron, tar where the two meet
out_ = 0.425 + 0.024 * field2(2, 1.3, 14) + 0.008 * field2(12, 1.0); ins = st(0.0, 0.010, out_ - r)
save('26_collar', st(0.28, 0.40, r), np.clip(0.30 + 0.01 * wear + 0.01 * grit - 0.16 * st(0.306, 0.288, r + 0.005 * field2(6, 1.0)) - 0.06 * st(0.0, 0.012, out_ - r) * st(0.02, 0.008, out_ - r), 0.04, 1), ins * 0.94, 1.47, 0.022, 1.0)
