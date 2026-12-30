"""Painted wall ads for the lot-line walls (1024x1024 RGBA, 2 x 4 tiles of 2:1): old sign-painters' boards worn back to the brick. Brands are
the game's parodies (content/brands.json); no slogan is a real one. Alpha carries the wear, so the wall's own brick shows through.
  python3 -I tools/exteriors/wallads.py -> public/textures/exteriors/signs/wallads.png (then atlasKtx2.ts)"""
import os, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'); F = '/usr/share/fonts/truetype/dejavu/'
SB, SS, S = 'DejaVuSerif-Bold.ttf', 'DejaVuSans-Bold.ttf', 'DejaVuSerif.ttf'
W, H = 512, 256; Q = 2  # drawn at twice the size
# (background or None, ground alpha, wear 0..1, lines: (text, font, height share, color))
CREAM, WHITE, OCHRE, RED, BLACK = (222, 210, 180), (214, 210, 200), (205, 160, 60), (150, 40, 30), (28, 27, 29)
ADS = [
  (BLACK, 215, 0.35, [('SHUFFLER', SB, 0.36, CREAM), ('BEER', SS, 0.2, OCHRE), ('ONE MORE WON’T HURT', SS, 0.1, CREAM)]),
  ((40, 62, 92), 190, 0.45, [('ZISSIS', SB, 0.3, WHITE), ('COLD STORAGE', SS, 0.17, WHITE), ('FURS STORED · KLondike 5-0158', SS, 0.095, OCHRE)]),
  (None, 0, 0.5, [('FUMBELS', SB, 0.34, WHITE), ('DRY GOODS · NOTIONS', SS, 0.13, WHITE), ('SEVEN FLOORS', S, 0.13, WHITE)]),
  ((62, 34, 24), 200, 0.4, [('CHOCK FULL O’ NERVES', SB, 0.2, OCHRE), ('COFFEE', SB, 0.32, CREAM), ('SLEEP LATER', SS, 0.11, CREAM)]),
  (None, 0, 0.45, [('HALPERN', SS, 0.28, WHITE), ('PLEATING & STITCHING', SS, 0.13, WHITE), ('TUCKING · BINDING · HEMMING', SS, 0.1, WHITE)]),
  (RED, 185, 0.5, [('MORIBUND', SB, 0.3, CREAM), ('OIL', SB, 0.26, CREAM), ('GOES A LITTLE FARTHER', SS, 0.1, CREAM)]),
  (BLACK, 170, 0.55, [('SILVERGLASS', SB, 0.27, WHITE), ('LUGGAGE', SS, 0.24, WHITE), ('WHOLESALE ONLY', SS, 0.11, OCHRE)]),
  (WHITE, 150, 0.5, [('LOFTS TO LET', SS, 0.25, BLACK), ('STEAM HEAT · FREIGHT ELEVATOR', SS, 0.105, BLACK), ('INQUIRE ON PREMISES', S, 0.11, RED)]),
]
rnd = random.Random(1911); out = Image.new('RGBA', (W * 2, H * 4), (0, 0, 0, 0))
def noise(cell):  # smooth noise tile at (W Q, H Q)
    n = Image.new('L', (max(2, W * Q // cell), max(2, H * Q // cell))); n.putdata([rnd.randrange(256) for _ in range(n.width * n.height)]); return n.resize((W * Q, H * Q), Image.BICUBIC)
for i, (bg, ga, wear, lines) in enumerate(ADS):
    wear *= 0.6  # (noon sun and haze flatten them: at 100 m the name still has to read)
    t = Image.new('RGBA', (W * Q, H * Q), (*(bg or WHITE), 0)); d = ImageDraw.Draw(t)
    if bg: d.rectangle([12, 12, W * Q - 13, H * Q - 13], fill=(*bg, ga)); d.rectangle([26, 26, W * Q - 27, H * Q - 27], outline=(*lines[0][3], 200), width=5)
    tot = sum(l[2] for l in lines); gap = (1 - 0.16 - tot) / (len(lines) + 1); y = 0.08 + gap
    for text, fn, hs, col in lines:
        f = ImageFont.truetype(F + fn, 200); x0, y0, x1, y1 = d.textbbox((0, 0), text, font=f)
        g = Image.new('L', (x1 - x0, y1 - y0), 0); ImageDraw.Draw(g).text((-x0, -y0), text, font=f, fill=255)
        h = int(hs * H * Q); w = min(int(W * Q * 0.88), max(int(g.width * h / g.height), int(W * Q * 0.5))); g = g.resize((w, h), Image.LANCZOS)  # sign painters stretched a line to fill its band
        t.paste(Image.new('RGBA', g.size, (*col, 235)), ((W * Q - w) // 2, int(y * H * Q)), g); y += hs + gap
    # wear: patches washed out by weather, brick courses where the mortar lost its paint, flecks, runs from the top
    a = t.getchannel('A'); big, mid, fine = noise(90), noise(22), noise(3)
    m = Image.new('L', a.size); m.putdata([max(0, min(255, int(255 * (1 - wear) + (b - 128) * 0.7 + (c - 128) * 0.5 + (e - 128) * 0.9 + 60))) for b, c, e in zip(big.getdata(), mid.getdata(), fine.getdata())])
    md = ImageDraw.Draw(m); step = H * Q / 34
    for r in range(35): md.line([(0, r * step), (W * Q, r * step)], fill=70, width=2)
    t.putalpha(ImageChops.multiply(a, m)); t = t.resize((W, H), Image.LANCZOS); out.paste(t, ((i % 2) * W, (i // 2) * H))
out.save(os.path.join(ROOT, 'public/textures/exteriors/signs/wallads.png'), optimize=True)
