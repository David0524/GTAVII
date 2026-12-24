"""Salon photographs for the slice's beauty parlor: the game's own pool heads (Rocketbox adults, as rendered by
?characters=1&scene=rocketbox&pool=1&n=24&zoom=head&focus=<i>), re-backed and printed as faded 1974 studio portraits.
python3 -I tools/interiors/salon_prints.py <dir with h<i>.png> -> public/textures/interiors/salon/portraits.webp (4 x 2)"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
src, W, H = sys.argv[1], 192, 250
sheet = Image.new('RGB', (W * 4, H * 2)); rng = np.random.default_rng(1974)
BG = [((206, 170, 128), (120, 74, 48)), ((190, 196, 184), (92, 104, 100)), ((214, 178, 160), (132, 80, 70)), ((198, 198, 190), (104, 100, 94))]
for n, i in enumerate([7, 8, 9, 2, 13, 4, 10, 16]):
    im = Image.open(f'{src}/h{i}.png').convert('RGB'); m = im.copy(); key = (255, 0, 255)
    for p in [(4, 4), (635, 4), (4, 330), (635, 330), (4, 420), (635, 420)]: ImageDraw.floodfill(m, p, key, thresh=9 if i == 9 else 26)
    a = np.asarray(m).astype(int); mask = Image.fromarray(((a[..., 0] == 255) & (a[..., 1] == 0) & (a[..., 2] == 255)).astype('uint8') * 255).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.GaussianBlur(2.2))
    y, x = np.mgrid[0:720, 0:640]; d = np.clip(np.hypot(x - 250, y - 230) / 520, 0, 1)[..., None]; c0, c1 = BG[n % 4]
    back = np.array(c0) * (1 - d) + np.array(c1) * d; mk = np.asarray(mask)[..., None] / 255.0; f = np.clip(np.asarray(im) * 1.28 + 8, 0, 255)
    out = Image.fromarray((f * (1 - mk) + back * mk).astype('uint8')); top = 0 if i in (7, 13, 4) else 40
    out = out.crop((85, top, 555, top + 612)).resize((W, H), Image.LANCZOS)
    g = np.asarray(Image.blend(out, out.filter(ImageFilter.GaussianBlur(3)), 0.38)).astype(float) / 255   # studio soft focus
    if n % 3 == 1: l = g @ [0.3, 0.59, 0.11]; g = np.stack([l * 1.0, l * 0.95, l * 0.86], -1)              # a black-and-white print, yellowed
    else: g = g ** np.array([0.86, 1.0, 1.1]) * np.array([0.93, 0.86, 0.74]) + np.array([0.06, 0.045, 0.05])  # a colour print gone warm, blacks lifted
    yy, xx = np.mgrid[0:H, 0:W]; g *= (1 - 0.28 * np.hypot((xx - W / 2) / W, (yy - H / 2) / H) ** 1.5 * 1.8)[..., None]; g += rng.normal(0, 0.014, (H, W, 1))
    sheet.paste(Image.fromarray((np.clip(g, 0, 1) * 255).astype('uint8')), ((n % 4) * W, (n // 4) * H))
os.makedirs('public/textures/interiors/salon', exist_ok=True); sheet.save('public/textures/interiors/salon/portraits.webp', quality=88)
