"""Low's sky keyframes: public/textures/sky/<id>.jpg (2048x512) -> public/textures/sky/low/<id>.jpg (1024x256).
A 2x2 box in linear light (the files are gamma 2.2), so each keyframe's mean and horizon colour in index.json still hold.
usage: python3 tools/textures/sky_low.py   (after hdri.py)
"""
import glob, os
import numpy as np
from PIL import Image

SRC = os.path.join(os.path.dirname(__file__), '../../public/textures/sky')
os.makedirs(os.path.join(SRC, 'low'), exist_ok=True)
for f in sorted(glob.glob(os.path.join(SRC, '*.jpg'))):
    a = (np.asarray(Image.open(f).convert('RGB')).astype(np.float64) / 255) ** 2.2
    h, w, _ = a.shape
    b = a.reshape(h // 2, 2, w // 2, 2, 3).mean((1, 3))
    out = os.path.join(SRC, 'low', os.path.basename(f))
    Image.fromarray((b ** (1 / 2.2) * 255 + 0.5).astype(np.uint8)).save(out, quality=94, subsampling=0, optimize=True)
    c = (np.asarray(Image.open(out)).astype(np.float64) / 255) ** 2.2
    print(os.path.basename(f), 'mean ratio %.4f' % (c.mean() / a.mean()), 'horizon row ratio %.4f' % (c[-1].mean() / a[-2:].mean()), os.path.getsize(out) // 1024, 'KB')
