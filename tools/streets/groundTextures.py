"""Ground detail layers: one RGBA texture per layer, stacked into one array by the ground material.
  python3 -I tools/streets/groundTextures.py <dir with unzipped ambientCG sets and Poly Haven 2K files> <out dir>
Surface layers (photographs, CC0): R brightness relative to the neighborhood (0.5 = same), G/B normal x/y (OpenGL), A height.
Everything slower than about 10 cm is taken out, so no blotch can repeat on the tile grid; slow variation comes from the noise layer.
  0 asphalt, worn open: light stones in dark binder   1 asphalt, newer, tight   2 concrete   3 Belgian block   6 asphalt polished to the stone by tires (--asphalt: only 0, 1 and 6)
  4 features: R crack network, G long wandering cracks, B spots (gum, drips), A the cracks' walls
  5 noise: four independent tiling fields"""
import sys, os, glob
import numpy as np
from PIL import Image
src, out = sys.argv[1], sys.argv[2]; N = 1024; os.makedirs(out, exist_ok=True)
rng = np.random.default_rng(1974)
fy, fx = np.meshgrid(np.fft.fftfreq(N) * N, np.fft.fftfreq(N) * N, indexing='ij'); F = np.hypot(fx, fy)
def blur(a, s): return np.fft.ifft2(np.fft.fft2(a) * np.exp(-2 * (np.pi * s * F / N) ** 2)).real
def field(lo, slope, hi=400):
    s = np.where((F >= lo) & (F < hi), np.maximum(F, 1) ** -slope, 0); a = np.fft.ifft2(np.fft.fft2(rng.normal(size=(N, N))) * s).real
    return (a - a.mean()) / a.std()
def load(set_, tag, mode):
    f = glob.glob(f'{src}/{set_}/*_{tag}.*'); return np.asarray(Image.open(f[0]).convert(mode).resize((N, N), Image.LANCZOS), dtype=np.float64) / 255
def lin(c): return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
def save(n, ch): Image.fromarray((np.clip(np.stack(ch, -1), 0, 1) * 255 + 0.5).astype(np.uint8), 'RGBA').save(f'{out}/{n}.png')
def ratio(set_, s):
    c = lin(load(set_, 'Color', 'RGB')) @ np.array([0.2126, 0.7152, 0.0722]); return c / np.maximum(blur(c, s), 1e-3)
def surface(name, set_, s, gain=1.0, ngain=1.0):
    n = load(set_, 'NormalGL', 'RGB'); nx, ny = [n[..., k] * 2 - 1 for k in (0, 1)]; nx -= blur(nx, s); ny -= blur(ny, s)
    h = load(set_, 'Displacement', 'L'); h = h - blur(h, s); h = 0.5 + h / (6 * h.std() + 1e-6)
    r = ratio(set_, s); print(name, 'brightness spread', r.std().round(3), 'normal spread', nx.std().round(3))
    save(name, [0.5 * (1 + (r - 1) * gain), 0.5 + 0.5 * nx * ngain, 0.5 + 0.5 * ny * ngain, h])
def scan(name, set_, s, gain=1.0, ngain=1.0):
    """the same from a Poly Haven set, 2K files as downloaded; what is slower than a hand's width goes."""
    rd = lambda tag, mode: np.asarray(Image.open(f'{src}/{set_}_{tag}_2k.jpg').convert(mode).resize((N, N), Image.LANCZOS), dtype=np.float64) / 255
    c = lin(rd('Diffuse', 'RGB')) @ np.array([0.2126, 0.7152, 0.0722]); r = c / np.maximum(blur(c, s), 1e-3); r = r / r.mean()
    n = rd('nor_gl', 'RGB'); nx, ny = [n[..., k] * 2 - 1 for k in (0, 1)]; nx -= blur(nx, s); ny -= blur(ny, s); h = rd('Displacement', 'L'); h = h - blur(h, s); h = 0.5 + h / (6 * h.std() + 1e-6)
    print(name, 'brightness spread', r.std().round(3), 'normal spread', nx.std().round(3)); save(name, [0.5 * (1 + (r - 1) * gain), 0.5 + 0.5 * nx * ngain, 0.5 + 0.5 * ny * ngain, h])
scan('0_asphalt_open', 'asphalt_pit_lane', 56); scan('1_asphalt_tight', 'asphalt_05', 56, 1.2); scan('6_asphalt_polished', 'asphalt_floor', 56)
if '--asphalt' in sys.argv: sys.exit()
# concrete: the tight stone's fine grain at a third, a float finish's faint sweeps, small air holes
g = ratio('Asphalt031', 12); sweep = field(20, 0.6); hole = blur((rng.random((N, N)) > 0.9994).astype(float), 1.3); hole = np.clip(hole / hole.max() * 1.6, 0, 1)
h = 0.02 * sweep + 0.05 * (g - 1) - 0.35 * hole; gx = (np.roll(h, 1, 1) - np.roll(h, -1, 1)) * 0.9; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * 0.9
save('2_concrete', [0.5 * (1 + (g - 1) * 0.34 + 0.018 * sweep - 0.5 * hole), 0.5 + 0.5 * gx, 0.5 + 0.5 * gy, 0.5 + 0.08 * sweep - 0.4 * hole])
surface('3_belgian_block', 'PavingStones070', 160, 0.8)
# cracks: cell borders, bent by noise, broken up along their length
def cells(k, warp):
    p = rng.random((k, 2)) * N; Y, X = np.meshgrid(np.arange(N), np.arange(N), indexing='ij'); X = X + field(3, 2.3, 120) * warp; Y = Y + field(3, 2.3, 120) * warp
    a = np.full((N, N), 1e9); b = a.copy()
    for px, py in p:  # wrapped distance
        dx = np.abs(X - px) % N; dy = np.abs(Y - py) % N; d = np.hypot(np.minimum(dx, N - dx), np.minimum(dy, N - dy)); b = np.where(d < a, a, np.minimum(b, d)); a = np.minimum(a, d)
    return b - a
net = np.clip(1 - cells(150, 9) / 3.2, 0, 1) * np.clip(0.75 + 0.5 * field(6, 1.2), 0.15, 1)
long_ = np.clip(1 - cells(9, 34) / 3.4, 0, 1) * np.clip(0.7 + 0.6 * field(5, 1.2), 0, 1)
spots = np.zeros((N, N)); Y, X = np.meshgrid(np.arange(N), np.arange(N), indexing='ij')
for _ in range(150):
    cx, cy, r, e, t = rng.random() * N, rng.random() * N, 3.2 + 4.5 * rng.random() ** 2, 0.7 + 0.5 * rng.random(), rng.random() * np.pi
    dx = (X - cx + N / 2) % N - N / 2; dy = (Y - cy + N / 2) % N - N / 2; m = (np.abs(dx) < 14) & (np.abs(dy) < 14)
    u = dx[m] * np.cos(t) + dy[m] * np.sin(t); v = -dx[m] * np.sin(t) + dy[m] * np.cos(t); spots[m] = np.maximum(spots[m], np.clip((r - np.hypot(u * e, v / e)) / 1.3, 0, 1) * (0.45 + 0.55 * rng.random()))
field(8, 0.9) # (its dice, for the noise after it)
# the walls of the cracks: how steeply the ground falls toward one and rises after it, going south-southwest, where the city's sun stands; > 0.5 looks at the sun
both = blur(np.maximum(net, long_), 0.8); slope = -(0.87 * (np.roll(both, -1, 0) - np.roll(both, 1, 0)) - 0.5 * (np.roll(both, -1, 1) - np.roll(both, 1, 1))) / 2
save('4_features', [net, long_, spots, 0.5 + 0.9 * slope])
save('5_noise', [0.5 + 0.15 * field(2, 1.45) for _ in range(4)])
