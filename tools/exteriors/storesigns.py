"""Storefront signage atlases for the slice's shop floors (lived-in block, item 4).
  fascia.png  1024x1024: 8 painted fascia boards (1024x128 each, 8:1), sign-writer's enamel on sheet steel, weathered.
              Generic trades plus the game's parodies and originals (content/brands.json): Nadine's Infamous,
              Chock Full o' Nerves, Hoarder & Hart Automat, Mr. Lucky's Lunch, Krause Hardware.
  neon.png    1024x1024: 8 window neons (2 x 4 tiles of 512x256): white tube strokes with a soft halo in ALPHA; the
              colour comes from the vertex colour so one atlas serves red, blue, pink, green and amber tubes.
              BAR, BEER, OPEN, LIQUORS, COFFEE SHOP, Rhinegilt, Shuffler, PIZZA (parodies: brands.json).
  python3 -I tools/exteriors/storesigns.py"""
import os, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter
F = '/usr/share/fonts/truetype/dejavu/'
OUT = os.path.join(os.path.dirname(__file__), '../../public/textures/exteriors/signs/')
rnd = random.Random(1974)
def fit(text, n, w, s):
    while s > 10 and ImageFont.truetype(F + n, s).getbbox(text)[2] > w: s -= 2
    return ImageFont.truetype(F + n, s)

BOARDS = [  # text, sub, bg, fg, font
    ("Nadine's Infamous", 'FRANKFURTERS · ORANGE DRINK', (28, 92, 40), (246, 214, 58), 'DejaVuSerif-Bold.ttf'),
    ("Chock Full o' Nerves", 'COFFEE · DONUTS', (24, 22, 20), (240, 196, 40), 'DejaVuSerif-Bold.ttf'),
    ('Hoarder & Hart', 'AUTOMAT', (196, 192, 180), (30, 30, 34), 'DejaVuSans-Bold.ttf'),
    ("Mr. Lucky's Lunch", 'BREAKFAST · LUNCH · SANDWICHES', (176, 30, 26), (244, 238, 222), 'DejaVuSerif-Bold.ttf'),
    ('Krause Hardware', 'PAINTS · KEYS MADE · LOCKSMITH', (30, 48, 96), (240, 236, 222), 'DejaVuSans-Bold.ttf'),
    ('CUT RATE DRUGS', 'PRESCRIPTIONS · COSMETICS', (240, 236, 222), (170, 30, 26), 'DejaVuSans-Bold.ttf'),
    ('LIQUORS', 'WINES · CORDIALS', (20, 20, 22), (226, 228, 230), 'DejaVuSans-Bold.ttf'),
    ('CAMERAS · RADIOS · TV', 'DISCOUNT · WE BUY & SELL', (232, 196, 40), (24, 22, 20), 'DejaVuSans-Bold.ttf'),
]
img = Image.new('RGBA', (1024, 1024), (0, 0, 0, 255))
for i, (t, sub, bg, fg, fn) in enumerate(BOARDS):
    b = Image.new('RGBA', (1024, 128), bg + (255,)); d = ImageDraw.Draw(b)
    d.rectangle([4, 4, 1019, 123], outline=tuple(int(c * 0.6) for c in fg) + (255,), width=4)
    f = fit(t, fn, 900, 72); w = f.getbbox(t)[2]; d.text(((1024 - w) / 2, 6), t, font=f, fill=fg + (255,))
    f2 = fit(sub, 'DejaVuSans-Bold.ttf', 700, 24); w2 = f2.getbbox(sub)[2]; d.text(((1024 - w2) / 2, 92), sub, font=f2, fill=fg + (255,))
    o = Image.new('RGBA', (1024, 128), (0, 0, 0, 0)); od = ImageDraw.Draw(o)
    for _ in range(260):  # enamel chips, rust spots, a dirty lower edge
        x, y, r = rnd.randrange(1024), rnd.randrange(128), rnd.choice([1, 1, 2, 3, 4])
        od.ellipse([x - r, y - r, x + r, y + r], fill=rnd.choice([(40, 30, 22), (110, 60, 30)]) + (rnd.randrange(80, 200),))
    for y in range(128): od.line([(0, y), (1023, y)], fill=(18, 14, 10, int(90 * (y / 127) ** 3)))
    for _ in range(6):  # rust runs from the fixings
        x = rnd.randrange(30, 1000); od.line([(x, 8), (x + rnd.randint(-3, 3), 8 + rnd.randint(20, 90))], fill=(100, 50, 24, 120), width=rnd.choice([2, 3]))
    img.paste(Image.alpha_composite(b, o).filter(ImageFilter.GaussianBlur(0.5)), (0, i * 128))
img.save(OUT + 'fascia.png'); print(OUT + 'fascia.png')

NEON = [('BAR', 'DejaVuSans-Bold.ttf'), ('BEER', 'DejaVuSans-Bold.ttf'), ('OPEN', 'DejaVuSans-Bold.ttf'), ('LIQUORS', 'DejaVuSans.ttf'),
        ('COFFEE SHOP', 'DejaVuSans.ttf'), ('Rhinegilt', 'DejaVuSerif.ttf'), ('Shuffler', 'DejaVuSerif-Bold.ttf'), ('PIZZA', 'DejaVuSans-Bold.ttf')]
img = Image.new('RGBA', (1024, 1024), (255, 255, 255, 0))
for i, (t, fn) in enumerate(NEON):
    m = Image.new('L', (512, 256), 0); d = ImageDraw.Draw(m)
    f = fit(t, fn, 440, 150); bb = d.textbbox((0, 0), t, font=f)
    x, y = (512 - (bb[2] - bb[0])) / 2 - bb[0], (256 - (bb[3] - bb[1])) / 2 - bb[1]
    # tubes: the glyph outline traced as a stroke (glass tube), not the filled glyph
    d.text((x, y), t, font=f, fill=0, stroke_width=5, stroke_fill=255); d.text((x, y), t, font=f, fill=0)
    if i in (1, 5, 6): d.rounded_rectangle([18, 18, 494, 238], 30, outline=255, width=5)  # a border tube on the beer signs
    halo = m.filter(ImageFilter.GaussianBlur(14)).point(lambda v: int(v * 0.55))
    core = m.filter(ImageFilter.GaussianBlur(1.2))
    a = Image.fromarray(__import__('numpy').maximum(__import__('numpy').array(core), __import__('numpy').array(halo)))
    tile = Image.new('RGBA', (512, 256), (255, 255, 255, 0)); tile.putalpha(a)
    img.paste(tile, ((i % 2) * 512, (i // 2) * 256))
img.save(OUT + 'neon.png'); print(OUT + 'neon.png')
