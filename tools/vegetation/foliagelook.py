"""Mean display CIELAB of the leaf pixels: those that change when the leaves are blacked out (foliagelook.ts)."""
import os, sys
import numpy as np
from PIL import Image
a, b = [np.asarray(Image.open(f).convert('RGB')).astype(float) for f in sys.argv[1:3]]
m = np.abs(a - b).sum(-1) > float(sys.argv[3])
if m.sum() < 5000 or m.mean() > 0.6 or a.mean() < 4: print(os.path.basename(sys.argv[1]), 'NOT READY', m.sum(), a.mean()); sys.exit()
c = a[m] / 255
c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
x = c @ np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]]).T / [0.95047, 1, 1.08883]
f = np.where(x > 0.008856, np.cbrt(x), 7.787 * x + 16 / 116)
L, A, B = 116 * f[:, 1] - 16, 500 * (f[:, 0] - f[:, 1]), 200 * (f[:, 1] - f[:, 2])
print(f'{os.path.basename(sys.argv[1])[:-4]:24s} px {m.sum():6d}  L {L.mean():5.1f} (p10 {np.percentile(L, 10):3.0f} p90 {np.percentile(L, 90):3.0f})  a {A.mean():6.1f} b {B.mean():5.1f}'
      f'  chroma {np.hypot(A.mean(), B.mean()):5.1f}  hue {np.degrees(np.arctan2(B.mean(), A.mean())):4.0f}')
