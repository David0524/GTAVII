"""Upper-floor window lettering atlas (1024x1024 RGBA: 2 columns x 4 rows of 512x256), gold leaf with a dark
outline, the loft trades of the garment and novelty blocks. Names are the game's ORIGINAL firms (content/brands.json,
similarity none): no real businesses. Font: DejaVu Serif/Sans Bold (free to embed).
  python3 -I tools/exteriors/upperletters.py -> public/textures/exteriors/signs/upperletters.png"""
import os, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter
F = '/usr/share/fonts/truetype/dejavu/'
ENTRIES = [('FELD FROCKS', 'DRESSES · 9TH FLOOR'), ('RIVKIN', 'BUTTONS & TRIMS'), ('HALPERN', 'PLEATING · STITCHING'),
           ('PINSKY BROS.', 'NOTIONS · WHOLESALE'), ('KAPLOWITZ', 'HANGERS'), ('SILVERGLASS', 'LUGGAGE'),
           ('ARDITO NOVELTY CO.', 'JOBBERS'), ('LUDWICK', 'OPTICIANS')]
rnd = random.Random(1974)
img = Image.new('RGBA', (1024, 1024), (0, 0, 0, 0))
def fit(text, n, w, s):
    while s > 10 and ImageFont.truetype(F + n, s).getbbox(text)[2] > w: s -= 2
    return ImageFont.truetype(F + n, s)
for i, (name, trade) in enumerate(ENTRIES):
    t = Image.new('RGBA', (512, 256), (0, 0, 0, 0)); d = ImageDraw.Draw(t)
    for text, n, y, s in [(name, 'DejaVuSerif-Bold.ttf', 40, 96), (trade, 'DejaVuSans-Bold.ttf', 160, 44)]:
        f = fit(text, n, 470, s); w = f.getbbox(text)[2]
        d.text(((512 - w) / 2, y + rnd.randint(-3, 3)), text, font=f, fill=(214, 168, 70, 255), stroke_width=3, stroke_fill=(30, 18, 8, 255))
    px = t.load()
    for _ in range(3500):  # worn leaf
        a, b = rnd.randrange(512), rnd.randrange(256); r, g, bb, al = px[a, b]
        if al: px[a, b] = (r, g, bb, int(al * 0.3))
    img.alpha_composite(t.filter(ImageFilter.GaussianBlur(0.7)), ((i % 2) * 512, (i // 2) * 256))
out = os.path.join(os.path.dirname(__file__), '../../public/textures/exteriors/signs/upperletters.png'); img.save(out); print(out)
