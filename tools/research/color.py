"""Wall color as a ratio to a known surface in the same picture: linear light, median of each patch. Never raw pixel values.
  python3 tools/research/color.py grid <picture>                                     the picture with a grid of tenths, to read positions from
  python3 tools/research/color.py ratio <picture> <wall x0,y0,x1,y1> <reference x0,y0,x1,y1>     positions as fractions 0..1
Wall and reference must stand in the same light (both sun or both shade) and face the same way as far as possible."""
import os, sys
import numpy as np
from PIL import Image, ImageDraw
im = Image.open(sys.argv[2]).convert('RGB'); W, H = im.size
if sys.argv[1] == 'grid':
    d = ImageDraw.Draw(im)
    for k in range(1, 10):
        d.line([(W * k / 10, 0), (W * k / 10, H)], fill=(255, 0, 0)); d.line([(0, H * k / 10), (W, H * k / 10)], fill=(255, 0, 0)); d.text((W * k / 10 + 2, 2), f'.{k}', fill='yellow'); d.text((2, H * k / 10 + 2), f'.{k}', fill='yellow')
    f = os.path.splitext(sys.argv[2])[0] + '_grid.png'; im.save(f); print(f, im.size); sys.exit()
a = np.asarray(im) / 255.0; lin = np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
def patch(s):
    x0, y0, x1, y1 = map(float, s.split(',')); p = lin[int(y0 * H):int(y1 * H), int(x0 * W):int(x1 * W)].reshape(-1, 3); r = np.asarray(im)[int(y0 * H):int(y1 * H), int(x0 * W):int(x1 * W)]
    if (r >= 250).any(axis=2).mean() > .05: print('  careful: patch', s, 'is partly blown out')
    if (r.max(axis=2) < 25).mean() > .3: print('  careful: patch', s, 'is nearly black')
    return np.median(p, axis=0), p.std(axis=0).mean() / max(1e-6, p.mean())
w, ws = patch(sys.argv[3]); r, rs = patch(sys.argv[4])
print('wall / reference (linear R G B):', ' '.join(f'{v:.2f}' for v in w / r), f'  unevenness wall {ws:.2f} reference {rs:.2f}')
