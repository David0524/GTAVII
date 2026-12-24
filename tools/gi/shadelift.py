"""Mock-up of a shadow lift before the tone curve, on a finished picture (no engine change): scene value x -> x * (1 + a / (1 + (x / x0)^2)).
The display curve (AgX's sigmoid, then the look's power) is inverted per pixel on luminance, so this is close, not exact.
  python3 tools/gi/shadelift.py in.png out.png [a] [x0] [pow]"""
import sys
import numpy as np
from PIL import Image
src, out = sys.argv[1:3]
a, x0, pw = [float(v) for v in (sys.argv[3:] + ['1', '0.03', '1.1'][len(sys.argv) - 3:])]
lin = lambda v: np.where(v <= .04045, v / 12.92, ((v + .055) / 1.055) ** 2.4)
srgb = lambda v: np.where(v <= .0031308, v * 12.92, 1.055 * np.maximum(v, 1e-9) ** (1 / 2.4) - .055)
xs = np.geomspace(1e-5, 16, 4000)
def curve(x):
    t = np.clip((np.log2(np.maximum(x, 1e-10)) + 12.47393) / (4.026069 + 12.47393), 0, 1)
    return np.clip(15.5 * t**6 - 40.14 * t**5 + 31.96 * t**4 - 6.868 * t**3 + .4298 * t**2 + .1191 * t - .00232, 0, 1) ** 2.2
disp = lambda x: lin(srgb(curve(x)) ** pw)
ys = np.maximum.accumulate(disp(xs))
im = lin(np.asarray(Image.open(src).convert('RGB')) / 255.); Y = im @ [.2126, .7152, .0722]
x = np.interp(Y, ys, xs); g = np.interp(x * (1 + a / (1 + (x / x0) ** 2)), xs, ys) / np.maximum(Y, 1e-6)
Image.fromarray((np.clip(srgb(np.clip(im * np.clip(g, 1, 6)[..., None], 0, 1)), 0, 1) * 255).round().astype('uint8')).save(out)
