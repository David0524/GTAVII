"""Hand-painted shop-window lettering atlas (gold leaf with a dark outline, slightly uneven), 4 rows of 1024x128.
Invented generic trades only: no brands. Font: DejaVu Serif Bold (Bitstream Vera licence, free to embed in images).
  python3 -I tools/exteriors/signs.py  ->  public/textures/exteriors/signs/lettering.png"""
import random, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
ROWS = ['LUNCHEONETTE', 'SHOE REPAIR · HATS CLEANED', 'CUT RATE DRUGS', 'TAILOR · ALTERATIONS']
W, H = 1024, 128
out = os.path.join(os.path.dirname(__file__), '../../public/textures/exteriors/signs/lettering.png')
img = Image.new('RGBA', (W, H * len(ROWS)), (0, 0, 0, 0))
rnd = random.Random(1974)
for i, text in enumerate(ROWS):
    size = 84
    while True:
        f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf', size)
        w = sum(f.getbbox(ch)[2] + (2 if ch != ' ' else 6) for ch in text)
        if w < W - 60 or size < 30: break
        size -= 4
    row = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(row)
    x = (W - w) // 2
    for ch in text:  # a hand-painted wobble per letter
        y = (H - size) // 2 - 6 + rnd.randint(-2, 2)
        d.text((x, y), ch, font=f, fill=(214, 168, 70, 255), stroke_width=3, stroke_fill=(30, 18, 8, 255))
        x += f.getbbox(ch)[2] + (2 if ch != ' ' else 6)
    # worn: knock out flecks of the leaf
    px = row.load()
    for _ in range(2500):
        a, b = rnd.randrange(W), rnd.randrange(H)
        r, g, bb, al = px[a, b]
        if al: px[a, b] = (r, g, bb, int(al * 0.35))
    img.alpha_composite(row.filter(ImageFilter.GaussianBlur(0.6)), (0, i * H))
img.save(out); print('lettering atlas', out, img.size)
