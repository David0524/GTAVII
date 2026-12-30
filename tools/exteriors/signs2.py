"""Street-signage atlas (1024x1024 RGBA) for the slice: rooftop billboard, painted wall ad, projecting blade signs,
window paper signs. Brands are the game's parodies (content/brands.json): Marlbrawl, Shuffler Beer. Everything else is
a generic trade. Fonts: DejaVu (free to embed).
  rows (256 px): 0 billboard | 1 painted wall ad (faded, alpha) | 2 blade signs x8 | 3 paper signs x4
  python3 -I tools/exteriors/signs2.py -> public/textures/exteriors/signs/signs2.png"""
import os, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter
ROOT = os.path.join(os.path.dirname(__file__), '../..')
F = '/usr/share/fonts/truetype/dejavu/'
def font(n, s): return ImageFont.truetype(F + n, s)
def fit(d, text, n, w, s):
    while s > 8 and d.textbbox((0, 0), text, font=font(n, s))[2] > w: s -= 1
    return font(n, s)
rnd = random.Random(1974)
img = Image.new('RGBA', (1024, 1024), (0, 0, 0, 0))
# row 0: billboard (Marlbrawl, 1974 cigarette board: red chevron roof, a cowboy-ish silhouette, slogan)
b = Image.new('RGBA', (1024, 256), (236, 230, 214, 255)); d = ImageDraw.Draw(b)
d.polygon([(0, 0), (1024, 0), (1024, 70), (512, 120), (0, 70)], fill=(196, 28, 32, 255))
d.text((40, 140), 'Marlbrawl', font=font('DejaVuSerif-Bold.ttf', 86), fill=(25, 22, 20, 255))
d.text((560, 175), 'Come to where the brawl is.', font=fit(d, 'Come to where the brawl is.', 'DejaVuSerif.ttf', 440, 34), fill=(60, 50, 40, 255))
d.rectangle([860, 18, 990, 62], fill=(250, 248, 240, 255)); d.text((872, 22), 'KINGS', font=font('DejaVuSans-Bold.ttf', 30), fill=(196, 28, 32, 255))
img.paste(b, (0, 0))
# row 1: painted wall ad on brick, faded (alpha carries the fade so the brick shows through)
w = Image.new('RGBA', (1024, 256), (0, 0, 0, 0)); d = ImageDraw.Draw(w)
d.rectangle([10, 10, 1014, 246], fill=(30, 30, 34, 190))
d.text((40, 24), 'SHUFFLER', font=font('DejaVuSerif-Bold.ttf', 96), fill=(236, 226, 200, 210))
d.text((40, 140), 'BEER  ·  The One Beer to Have When You’re Having One More', font=fit(d, 'BEER  ·  The One Beer to Have When You’re Having One More', 'DejaVuSans-Bold.ttf', 940, 40), fill=(236, 200, 80, 200))
d.text((40, 196), 'FIREPROOF STORAGE · MOVING · PACKING · ASK WITHIN', font=fit(d, 'FIREPROOF STORAGE · MOVING · PACKING · ASK WITHIN', 'DejaVuSans.ttf', 940, 30), fill=(220, 210, 190, 150))
px = w.load()
for _ in range(60000):  # weathering: knock the paint back in flecks
    x, y = rnd.randrange(1024), rnd.randrange(256); r, g, bb, a = px[x, y]
    if a: px[x, y] = (r, g, bb, int(a * rnd.uniform(0.15, 0.7)))
img.paste(w.filter(ImageFilter.GaussianBlur(0.8)), (0, 256))
# row 2: blade signs, text stacked vertically (each 128x256 tile = one face of a 0.6 x 2.4 m blade); src/world/exteriors/facade.ts BLADE_BY_KIND
blades = [('BAR', (150, 20, 20), (250, 235, 200)), ('HOTEL', (20, 40, 90), (240, 230, 200)), ('LOANS', (190, 150, 30), (20, 20, 20)), ('SHOES', (20, 90, 50), (240, 240, 230)),
          ('DRUGS', (232, 226, 208), (176, 26, 24)), ('LUNCH', (176, 60, 24), (248, 236, 200)), ('CLEANERS', (36, 84, 120), (238, 238, 228)), ('DELI', (30, 30, 32), (236, 190, 60))]
for i, (t, bg, fg) in enumerate(blades):
    x0 = i * 128; d = ImageDraw.Draw(img)
    d.rectangle([x0, 512, x0 + 127, 767], fill=bg + (255,)); d.rectangle([x0 + 5, 517, x0 + 122, 762], outline=fg + (255,), width=4)
    n = len(t); fs = min(62, int(250 / n)); f = font('DejaVuSans-Bold.ttf', fs)
    for j, ch in enumerate(t):
        cw = d.textbbox((0, 0), ch, font=f)[2]; d.text((x0 + 64 - cw // 2, 522 + j * (236 // n) + (236 // n - fs) // 2 - fs // 8), ch, font=f, fill=fg + (255,))
# row 3: window paper signs
papers = [('FOR RENT', 'INQUIRE SUPT.'), ('OFFICE SPACE', 'AVAILABLE'), ('STORE FOR RENT', 'SEE AGENT'), ('186', '')]
for i, (a, b2) in enumerate(papers):
    x0 = i * 256; d = ImageDraw.Draw(img)
    d.rectangle([x0 + 8, 776, x0 + 247, 1015], fill=(236, 232, 214, 255) if i < 3 else (20, 20, 20, 255))
    col = (180, 20, 20, 255) if i < 3 else (220, 190, 90, 255)
    f = fit(d, a, 'DejaVuSans-Bold.ttf', 220, 60 if i < 3 else 120); d.text((x0 + 18, 800 if i < 3 else 830), a, font=f, fill=col)
    if b2: f = fit(d, b2, 'DejaVuSans.ttf', 220, 30); d.text((x0 + 18, 900), b2, font=f, fill=(40, 40, 40, 255))
out = os.path.join(ROOT, 'public/textures/exteriors/signs/signs2.png'); img.save(out); print('signs atlas', out)
