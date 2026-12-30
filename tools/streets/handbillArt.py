"""Drawn (not photographed) paper for the dirtiest blocks: decal picture 22, 1.2 m square, sixteen squares of 0.3 m.
  python3 -I tools/streets/handbillArt.py <out dir>      then tools/textures/ktx2.ts --tiers 256,512
rows 0-1  left: a newspaper sheet opened and trodden flat (2 x 2)   right: a torn page and a folded one (2 x 2)
row 2     a handbill, a handbill with a shoe's print, four dropped together, a paper cup flattened with its lid
row 3     a cigarette pack with butts, a candy wrapper and stubs, a paper bag, two napkins
Same four channels as coverArt.py. No readable words, no real paper or brand."""
import os
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'coverArt.py')).read().split('wear, rust, grit')[0].replace('default_rng(74)', 'default_rng(22)'))
W = 1.2; U, V = X * W, Y * W; H, L, A = np.zeros((M, M)), np.full((M, M), 0.3), np.zeros((M, M)); fine, edge = field(60, 0.3, 400), field(14, 0.7, 160); r_ = lambda a, b: a + (b - a) * rng.random()
ridge = lambda f, w: np.clip(1 - np.abs(f) / w, 0, 1) # fold lines: where a smooth field crosses zero
folds = np.maximum(ridge(field(5, 1.4, 40), 0.10), 0.7 * ridge(field(9, 1.2, 60), 0.10)); dirt = np.clip(0.5 + 0.35 * field(4, 1.2, 80), 0, 1)
def lay(x, y, t, w, d, tone, art=None, ragged=0.004, lift=0.4, crush=1.0, soil=0.25, cut=None):
    a, b = (U - x) * np.cos(t) + (V - y) * np.sin(t), -(U - x) * np.sin(t) + (V - y) * np.cos(t); e = np.minimum(w / 2 - np.abs(a), d / 2 - np.abs(b)) + ragged * edge
    if cut is not None: e = np.minimum(e, cut(a, b))
    m = e > 0; ink = art(a / w + 0.5, b / d + 0.5) if art else 1.0
    L[m] = (tone * ink * (1 - 0.22 * crush * folds) * (1 - soil * dirt) * (1 + 0.03 * fine) * (0.72 + 0.28 * st(0, 0.004, e)))[m]; H[m] = (lift + 0.45 * crush * folds)[m]; A[m] = 1
def column(u, v, n=5, seed=0, pic=((0.0, 0.42, 0.30, 0.62),), head=0.16): # columns of gray lines, a headline, gray pictures
    out = np.ones_like(u); c = (u * n) % 1; k = np.floor(u * n); inside = (c > 0.07) & (c < 0.93) & (v > head + 0.03) & (v < 0.97); line = ((v * 74) % 1 < 0.45) & (((k * 7 + np.floor(v * 74) * 5 + seed) % 11) > 0); out = np.where(inside & line, 0.60, out)
    for a0, a1, b0, b1 in pic: out = np.where((u > a0 + 0.02) & (u < a1) & (v > b0) & (v < b1), 0.42 + 0.22 * (field_pic > 0), out)
    w = np.floor(u * 9.5 + seed); return np.where((v > 0.045) & (v < head - 0.03) & ((u * 9.5 + seed) % 1 > 0.14) & (w % 4 != 3), 0.22, np.where((v > head) & (v < head + 0.012), 0.4, out))
field_pic = field(7, 1.0, 60)
sheet = lambda a, b: np.where(np.abs(a - 0.5) < 0.004, 0.7, np.where(a < 0.5, column(a * 2, b, 4, 1, ((0.0, 0.5, 0.45, 0.72),)), column(a * 2 - 1, b, 4, 3, ((0.5, 1.0, 0.24, 0.5), (0.0, 0.5, 0.7, 0.9)))))
lay(0.30, 0.30, 0.10, 0.53, 0.38, 0.52, sheet, 0.005, crush=1.25)
lay(0.77, 0.21, -0.42, 0.28, 0.35, 0.50, lambda a, b: column(a, b, 4, 2, ((0.25, 1.0, 0.24, 0.55),)), 0.006, cut=lambda a, b: 0.06 - (a * 0.7 + b * 0.7) + 0.02 * edge + 0.05)
lay(1.02, 0.43, 0.7, 0.19, 0.29, 0.50, lambda a, b: column(a, b, 3, 5, ((0.0, 0.66, 0.5, 0.8),), 0.2), 0.003, lift=0.7, crush=0.8)
def bill(kind): # a border, two lines of heavy type, a dark block, small type
    def f(a, b):
        o = np.where((np.minimum(np.minimum(a, 1 - a) * 1.0, np.minimum(b, 1 - b) * 1.5) > 0.04) & (np.minimum(np.minimum(a, 1 - a), np.minimum(b, 1 - b) * 1.5) < 0.06), 0.3, 1.0)
        for b0, b1, n_, s in ((0.10, 0.20, 6, 1), (0.23, 0.31, 8, 4)): o = np.where((b > b0) & (b < b1) & (a > 0.1) & (a < 0.9) & ((a * n_ + s) % 1 > 0.18) & (np.floor(a * n_ + s) % 5 != 2), 0.18, o)
        o = np.where((np.hypot((a - 0.5) / 0.30, (b - 0.55) / 0.17) < 1) if kind else ((np.abs(a - 0.5) < 0.32) & (np.abs(b - 0.54) < 0.17)), 0.26 + 0.12 * (field_pic > 0.3), o); return np.where((b > 0.76) & (b < 0.93) & (a > 0.12) & (a < 0.88) & ((b * 34) % 1 < 0.5), 0.45, o)
    return f
lay(0.15, 0.75, 0.25, 0.14, 0.215, 0.56, bill(0), 0.0012, crush=0.6)
lay(0.45, 0.75, -0.35, 0.14, 0.215, 0.54, lambda a, b: bill(1)(a, b) * np.where((np.abs(a - 0.45 - 0.2 * (b - 0.5)) < 0.26 * np.sqrt(np.clip(1 - ((b - 0.5) / 0.46) ** 2, 0, 1))) & ((b * 17) % 1 < 0.55), 0.62, 1.0), 0.002, crush=1.0, soil=0.35)
for x, y, t in ((0.70, 0.71, 0.5), (0.80, 0.79, -0.7), (0.70, 0.82, 1.4), (0.81, 0.68, 0.1)): lay(x, y, t, 0.085, 0.13, r_(0.5, 0.58), bill(int(rng.integers(2))), 0.001, crush=0.5)
lay(1.04, 0.77, 0.6, 0.085, 0.15, 0.55, lambda a, b: np.where((b > 0.3) & (b < 0.62), 0.45 + 0.4 * (((a * 5 + b * 3) % 1) < 0.5), 1.0), 0.002, lift=0.7, crush=1.2, cut=lambda a, b: 0.032 + 0.10 * (0.075 - b) - np.abs(a))
q = np.hypot(U - 1.12, V - 0.70); m = q < 0.044; L[m] = (0.5 * (0.8 + 0.2 * np.cos(q * 900)) * (1 - 0.3 * dirt))[m]; H[m] = 0.7; A[m] = 1
butt = lambda x, y, t: lay(x, y, t, 0.036, 0.008, 0.52, lambda a, b: np.where(a > 0.68, 0.5, 1.0), 0.0004, 0.6, 0.0)
lay(0.12, 1.04, 0.4, 0.058, 0.09, 0.5, lambda a, b: np.where(b < 0.3, 0.95, np.where(np.abs(a - 0.5) < 0.22, 0.75, 0.38)), 0.0015, 0.8, 1.3); [butt(r_(0.06, 0.25), r_(0.94, 1.15), r_(0, 3.1)) for _ in range(6)]
lay(0.43, 1.02, 1.1, 0.12, 0.05, 0.45, lambda a, b: np.where(np.abs(b - 0.5) < 0.2, 0.4, 1.0) * np.where(np.abs(a - 0.5) > 0.42, 1.25, 1.0), 0.002, 0.8, 1.4)
for x, y, t in ((0.50, 1.10, 0.3), (0.38, 1.12, 1.9)): lay(x, y, t, 0.055, 0.026, 0.56, lambda a, b: np.where(np.abs(a - 0.72) < 0.02, 0.5, np.where((a > 0.1) & (a < 0.6) & ((b * 4) % 1 < 0.4), 0.5, 1.0)), 0.0008, 0.5, 0.3)
butt(0.44, 1.13, 2.2)
lay(0.75, 1.05, -0.3, 0.16, 0.24, 0.36, lambda a, b: np.where((np.abs(a - 0.2) < 0.01) | (np.abs(a - 0.8) < 0.01), 0.7, 1.0), 0.004, 0.7, 1.7)
lay(1.00, 1.02, 0.5, 0.11, 0.11, 0.58, None, 0.006, 0.6, 1.8); lay(1.10, 1.11, -0.2, 0.10, 0.075, 0.55, None, 0.006, 0.6, 1.8); butt(0.97, 1.13, 0.2)
save('22_handbills', H * (A > 0.9), np.clip(L, 0.03, 0.66), A * 0.98, W, 0.006, 0.6)
