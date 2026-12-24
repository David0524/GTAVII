"""Second source for building heights: compares the game's roof heights with the laser grid of lidar_heights.py.
  python3 tools/exteriors/lidar_check.py dsm.npz buildings.json id,id…   (buildings.json: [{id, h, mh, w: [x, z, …]}])
Ground = the 10th percentile of the lowest returns 1 to 5 m outside the walls. Roof = quantiles of the highest return, 1.5 m inside the walls."""
import sys, json, numpy as np
from PIL import Image, ImageDraw, ImageFilter
d = np.load(sys.argv[1]); top, low, X0, Z0 = d['top'], d['low'], float(d['X0']), float(d['Z0']); H, W = top.shape
B = {}
for b in json.load(open(sys.argv[2])):
    if b['mh'] < 3: B.setdefault(b['id'], b)
def mask(w, grow):
    im = Image.new('L', (W, H)); ImageDraw.Draw(im).polygon([(w[i] - X0, w[i + 1] - Z0) for i in range(0, len(w), 2)], fill=255)
    if grow: im = im.filter(ImageFilter.MaxFilter(2 * grow + 1) if grow > 0 else ImageFilter.MinFilter(-2 * grow + 1))
    return np.asarray(im) > 0
allb = np.zeros((H, W), bool)
for b in B.values():
    if any(X0 < b['w'][i] < X0 + W and Z0 < b['w'][i + 1] < Z0 + H for i in range(0, len(b['w']), 2)): allb |= mask(b['w'], 1)
for i in map(int, sys.argv[3].split(',')):
    b = B[i]; m = mask(b['w'], -1) & (top > -1e8); r = mask(b['w'], 9) & ~allb & (low < 1e8)
    if m.sum() < 8 or r.sum() < 8: print(i, 'no data'); continue
    g = np.percentile(low[r], 10); t = np.percentile(top[m] - g, [25, 50, 75, 95]); lv = np.round((top[m] - g) / 3).astype(int); v, c = np.unique(lv, return_counts=True)
    big = ' '.join(f'{x * 3}m:{n / len(lv) * 100:.0f}%' for x, n in sorted(zip(v, c), key=lambda q: -q[1])[:5])
    flag = '' if abs(t[1] - b['h']) < 4 or abs(t[2] - b['h']) < 4 else '  <<<'
    print(f"{i} {b.get('y')} game {b['h']:.0f} | median {t[1]:.0f} p25 {t[0]:.0f} p75 {t[2]:.0f} p95 {t[3]:.0f} | {big}{flag}")
