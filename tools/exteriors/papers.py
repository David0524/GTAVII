"""Newsstand print atlas (1024x1024, 4x4 tiles of 256): folded front pages and magazine covers for the 1974 kiosk.
Mastheads are the game's own parodies (content/brands.json, content/businesses.json); headlines come from
content/newspapers.json. Magazine titles are invented generics. Fonts: DejaVu (free to embed).
  python3 -I tools/exteriors/papers.py  ->  public/textures/exteriors/signs/papers.png"""
import json, os, random
from PIL import Image, ImageDraw, ImageFont
ROOT = os.path.join(os.path.dirname(__file__), '../..')
news = json.load(open(os.path.join(ROOT, 'content/newspapers.json')))['pages']
heads = [p['headline'] for p in news][:8]
F = '/usr/share/fonts/truetype/dejavu/'
def font(name, size): return ImageFont.truetype(F + name, size)
rnd = random.Random(74)
img = Image.new('RGB', (1024, 1024), (40, 38, 34)); d = ImageDraw.Draw(img)
def fit(text, name, w, size):
    while size > 8 and font(name, size).getbbox(text)[2] > w: size -= 1
    return font(name, size)
def tabloid(x, y, head):
    d.rectangle([x, y, x + 255, y + 255], fill=(226, 220, 204))
    d.rectangle([x + 6, y + 6, x + 249, y + 40], fill=(170, 30, 28))
    f = fit('THE DAILY TICKER', 'DejaVuSerif-Bold.ttf', 236, 26); d.text((x + 10, y + 9), 'THE DAILY TICKER', font=f, fill=(250, 245, 235))
    words = head.split(); lines = []; cur = ''
    for w in words:
        t = (cur + ' ' + w).strip()
        if font('DejaVuSans-Bold.ttf', 30).getbbox(t)[2] > 236 and cur: lines.append(cur); cur = w
        else: cur = t
    lines.append(cur)
    yy = y + 50
    for ln in lines[:4]: f = fit(ln, 'DejaVuSans-Bold.ttf', 236, 30); d.text((x + 10, yy), ln, font=f, fill=(15, 15, 15)); yy += 33
    d.rectangle([x + 10, yy + 6, x + 245, y + 245], fill=(120, 116, 108))  # photo
    for k in range(6): d.line([x + 14, yy + 14 + k * 12, x + 140, yy + 14 + k * 12], fill=(90, 86, 80), width=3)
def broadsheet(x, y, name, head):
    d.rectangle([x, y, x + 255, y + 255], fill=(222, 218, 206))
    f = fit(name, 'DejaVuSerif-Bold.ttf', 236, 24); d.text((x + 10, y + 8), name, font=f, fill=(20, 20, 20))
    d.line([x + 8, y + 40, x + 247, y + 40], fill=(30, 30, 30), width=2)
    f = fit(head, 'DejaVuSerif-Bold.ttf', 236, 18); d.text((x + 10, y + 46), head, font=f, fill=(20, 20, 20))
    for c in range(4):
        for r in range(18): d.line([x + 10 + c * 60, y + 76 + r * 9, x + 62 + c * 60, y + 76 + r * 9], fill=(110, 108, 100), width=2)
def magazine(x, y, title, col):
    d.rectangle([x, y, x + 255, y + 255], fill=col)
    f = fit(title, 'DejaVuSans-Bold.ttf', 236, 46); d.text((x + 10, y + 8), title, font=f, fill=(250, 248, 240))
    d.ellipse([x + 60, y + 80, x + 200, y + 240], fill=tuple(int(c * 0.55) for c in col))
    d.rectangle([x + 10, y + 214, x + 120, y + 246], fill=(240, 220, 60)); d.text((x + 16, y + 220), '35¢', font=font('DejaVuSans-Bold.ttf', 20), fill=(20, 20, 20))
tiles = []
for i, h in enumerate(heads[:4]): tiles.append(('tab', h))
tiles += [('broad', 'The Manhattan Tomes', heads[4] if len(heads) > 4 else 'CITY BUDGET TALKS'), ('broad', 'Manhattan Evening Dispatch', heads[5] if len(heads) > 5 else 'HEAT WAVE'),
          ('broad', 'The Manhattan Tomes', heads[6] if len(heads) > 6 else 'MAYOR'), ('broad', 'Manhattan Evening Dispatch', heads[7] if len(heads) > 7 else 'TRANSIT')]
mags = [('SNAPSHOT WEEKLY', (150, 40, 36)), ('SCREEN GOSSIP', (40, 70, 140)), ('BALLPARK & RING', (30, 110, 60)), ('HOME & HEARTH', (170, 120, 40)),
        ('CAR & ROAD', (60, 60, 64)), ('TV GLUED', (190, 60, 110)), ('TRUE PRECINCT', (110, 30, 30)), ('POPULAR GADGETS', (30, 120, 140))]
for m in mags: tiles.append(('mag',) + m)
for k, t in enumerate(tiles[:16]):
    x, y = (k % 4) * 256, (k // 4) * 256
    if t[0] == 'tab': tabloid(x, y, t[1])
    elif t[0] == 'broad': broadsheet(x, y, t[1], t[2])
    else: magazine(x, y, t[1], t[2])
out = os.path.join(ROOT, 'public/textures/exteriors/signs/papers.png'); img.save(out); print('papers atlas', out)
