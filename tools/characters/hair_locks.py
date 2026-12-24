"""Hair-card lock texture from the MakeHuman CC0 system hair bob01 (its narrow strand-lock cards, root at the top):
the same layout as hair_strands.py (4 variants side by side, 128x512 each, root at row 0; R brightness, G root-to-tip,
A coverage), so our procedural cards draw authored, clumped strand locks instead of thin synthetic strands (oversight
boards 101-104: cut paper, straw). Licence: bob01 .mhclo/.mhmat "explicitly released as CC0 in september 2020".
    python3 -I tools/characters/hair_locks.py data/raw/characters/mh_hair/hair/bob01/bob01_diffuse.png public/characters/hair_locks.png
"""
import sys
import numpy as np
from PIL import Image

src = Image.open(sys.argv[1]).convert('RGBA')
# the locks: connected components of the alpha (scipy-free flood fill on a 4x-downsampled mask), the tallest narrow
# ones (height > 2.5x width), each cropped to its own bbox with the other components masked out
A = np.asarray(src.split()[3]); S = 4; m = A[::S, ::S] > 40
lab = np.zeros(m.shape, np.int32); comps = []
for y0 in range(m.shape[0]):
    for x0 in range(m.shape[1]):
        if not m[y0, x0] or lab[y0, x0]: continue
        k = len(comps) + 1; st = [(y0, x0)]; lab[y0, x0] = k; pts = []
        while st:
            y, x = st.pop(); pts.append((y, x))
            for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                Y, X = y + dy, x + dx
                if 0 <= Y < m.shape[0] and 0 <= X < m.shape[1] and m[Y, X] and not lab[Y, X]: lab[Y, X] = k; st.append((Y, X))
        ys = [p[0] for p in pts]; xs = [p[1] for p in pts]
        comps.append((k, min(ys), max(ys), min(xs), max(xs), len(pts)))
locks = [c for c in comps if (c[2] - c[1]) > 2.5 * (c[4] - c[3]) and (c[2] - c[1]) * S > 500]
locks.sort(key=lambda c: -(c[2] - c[1]))
print('locks', [(c[3] * S, c[1] * S, c[4] * S, c[2] * S) for c in locks[:8]])
out = np.zeros((512, 512, 4), np.uint8)
full = np.asarray(src).astype(np.float32) / 255
for i, (k, y0, y1, x0, x1, _) in enumerate(locks[:4]):
    keep = np.kron((lab[y0:y1 + 1, x0:x1 + 1] == k).astype(np.uint8), np.ones((S, S), np.uint8)).astype(bool)
    c = full[y0 * S:(y1 + 1) * S, x0 * S:(x1 + 1) * S].copy(); c[..., 3] *= keep[:c.shape[0], :c.shape[1]]
    c = np.asarray(Image.fromarray((c * 255).astype(np.uint8), 'RGBA').resize((128, 512), Image.LANCZOS)).astype(np.float32) / 255
    lum = c[..., 0] * 0.2126 + c[..., 1] * 0.7152 + c[..., 2] * 0.0722
    a = c[..., 3]
    mm = (lum * a).sum() / max(1e-3, a.sum())
    bri = np.clip(lum / max(1e-3, mm) * 0.55, 0, 1)
    g = np.tile(np.linspace(0, 1, 512)[:, None], (1, 128))
    out[:, i * 128:(i + 1) * 128, 0] = (bri * 255).astype(np.uint8)
    out[:, i * 128:(i + 1) * 128, 1] = (g * 255).astype(np.uint8)
    out[:, i * 128:(i + 1) * 128, 2] = (bri * 255).astype(np.uint8)
    out[:, i * 128:(i + 1) * 128, 3] = (np.clip(a, 0, 1) * 255).astype(np.uint8)
Image.fromarray(out, 'RGBA').save(sys.argv[2])
print('wrote', sys.argv[2])
