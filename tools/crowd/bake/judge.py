#!/usr/bin/env python3
"""Measures for choosing the crowd pool, and contact sheets to judge people by eye.
  judge.py <bake out dir> <pool dir> <work dir> [ids,comma,separated]   -> judge.json, sheet_*.jpg
hem: width of a trouser leg at the ankle and its ratio to the knee; band: a light stripe at the waist; h/s/v: colour of the
legs; hair: how far down the hair reaches (share of height); ratio: brightness against the full-detail person (the bake's own)."""
import colorsys, glob, json, re, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
O, P, W = [d.rstrip('/') + '/' for d in sys.argv[1:4]]; only = {int(x) for x in sys.argv[4].split(',')} if len(sys.argv) > 4 else None
R = {int(re.search(r'/(\d+)\.json', f).group(1)): json.load(open(f)) for f in glob.glob(O + '*.json') if 'idx' not in f}
AW, AH = 512, 384
def mesh(i, n):
    b = open(P + f'{i}.bin', 'rb').read(); v = np.frombuffer(b[:n * 28], np.uint8).reshape(n, 28)
    return np.frombuffer(v[:, 0:12].tobytes(), '<f4').reshape(n, 3), v[:, 15], np.frombuffer(b[n * 28:], '<u2').reshape(-1, 3), np.frombuffer(v[:, 16:20].tobytes(), '<u2').reshape(n, 2) / 65535
def cutout(im, pos, cut, idx, H):
    """front and side silhouettes: the picture where the mesh covers it (the atlas itself is filled past the outline)"""
    m = Image.new('L', (AW, AH), 0); d = ImageDraw.Draw(m); cy = H / 2 + .03
    for x0, w, ax, sg in ((0, 152, 0, 1), (152, 88, 2, -1)):
        s = pos[:, ax] * sg if ax == 0 else pos[:, 2] * sg
        X, Y = x0 + (s / (1.07 * w / 256) * .5 + .5) * w, (cy + 1.07 - pos[:, 1]) / 2.14 * 256
        for t in idx: d.polygon([(float(X[k]), float(Y[k])) for k in t], fill=255)
    o = Image.new('RGB', (240, 256), (128, 133, 138)); o.paste(im.crop((0, 0, 240, 256)), (0, 0), m.crop((0, 0, 240, 256))); return o
out, cards = {}, {}
for i, r in sorted(R.items()):
    if only and i not in only: continue
    pos, cut, idx, uv = mesh(i, r['low']['verts']); pic = Image.open(O + f'{i}.png').convert('RGB'); im = np.asarray(pic).astype(float); H = r['stature']
    def leg(y0, y1):
        m = (pos[:, 1] > y0) & (pos[:, 1] < y1) & (pos[:, 0] > .01) & (cut == 0); return float(max(np.ptp(pos[m, 0]), np.ptp(pos[m, 2]) * .7)) if m.sum() > 4 else 0.
    hem, knee = leg(.06, .2), leg(.24 * H, .3 * H); py = lambda y: int((H / 2 + .03 + 1.07 - y) / 2.14 * 256)
    w = im.mean(2)[py(.66 * H):py(.52 * H), 66:86].mean(1); band = max([min(w[k] - w[max(0, k - 9):max(1, k - 4)].mean(), w[k] - w[k + 4:k + 10].mean()) for k in range(5, len(w) - 5)] or [0])
    h, s, v = colorsys.rgb_to_hsv(*(im[py(.42 * H):py(.3 * H), 58:94].reshape(-1, 3).mean(0) / 255)); hair = pos[(cut & 1) > 0]
    out[i] = dict(seed=r['seed'], sex='F' if r['sex'] < .5 else 'M', age=r['age'], H=round(H, 2), hem=round(hem, 3), flare=round(hem / knee, 2) if knee else 0, band=round(float(band)), h=round(h * 360), s=round(float(s), 2), v=round(float(v), 2), hair=round(float(hair[:, 1].min() / H), 2) if len(hair) else 1, style=r['hair'], head=r['headId'], ratio=r['ratio'])
    c = Image.new('RGB', (300, 380), (90, 94, 98)); c.paste(cutout(pic, pos, cut, idx, H).resize((234, 250), Image.LANCZOS), (0, 130)); c.paste(pic.crop((14, 256, 114, 384)).resize((102, 128), Image.LANCZOS), (4, 20)); c.paste(pic.crop((142, 256, 242, 384)).resize((102, 128), Image.LANCZOS), (110, 20)); cards[i] = c
json.dump(out, open(W + 'judge.json', 'w'), default=float)
f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 13); ids = sorted(cards); N = 32
for p in range(0, len(ids), N):
    o = Image.new('RGB', (8 * 240, 4 * 385), (20, 20, 20)); g = ImageDraw.Draw(o)
    for n, i in enumerate(ids[p:p + N]):
        x, y = (n % 8) * 240, (n // 8) * 385; o.paste(cards[i].crop((0, 0, 237, 380)), (x, y)); q = out[i]; g.text((x + 3, y + 2), f"{i} {q['sex']}{q['age']} {q['H']} {q['style']}", font=f, fill=(255, 255, 0))
    o.save(W + f'sheet_{p // N}.jpg', quality=88)
v = list(out.values()); hs = sorted(o['hem'] for o in v)
print(len(v), 'people. hem width median', hs[len(hs) // 2], 'p90', hs[int(len(hs) * .9)], 'max', hs[-1])
print('waist band > 45:', sum(o['band'] > 45 for o in v), ' loud legs:', sum(o['s'] > .55 and o['v'] > .3 and not 190 < o['h'] < 260 for o in v), ' hair below 0.78 H:', sum(o['hair'] < .78 for o in v))
print('brightness off by > 10%:', [i for i, o in out.items() if any(o['ratio'][k] is not None and abs(o['ratio'][k] - 1) > .1 for k in ('top', 'legs', 'face'))])
