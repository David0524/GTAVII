"""Shop-window cards (1024x1024 RGBA, 4x4 tiles of 256), taped inside the plate glass at eye level (facade.ts), keyed to
the bay's interiors shop kind (facade.ts CARDS_BY_KIND). v2 (oversight, live boards: "too clean and digital, perfect
sans-serif on white"): hand-lettered in marker and poster paint (each glyph jittered in size, slant, baseline and
weight, ragged ink edges, uneven paint), a few printed stock cards; sun-faded stock (fluorescent board bleached toward
pastel, white card yellowed), yellowed tape with a lifted corner, a crease, edge grime. No brands, no phone numbers.
  python3 -I tools/exteriors/winsigns.py -> public/textures/exteriors/signs/winsigns.png
Cells:  0 OPEN  1 SALE  2 HELP WANTED  3 CLOSING OUT!  4 PERMANENT WAVES $12.50  5 WALK-INS WELCOME  6 WE BUY GOLD
        7 LOANS ON ANYTHING  8 COLD BEER · SODA  9 LOTTERY TICKETS  10 HOT COFFEE 15¢  11 BREAKFAST SPECIAL 99¢
        12 SHOE SHINE 50¢  13 KEYS MADE  14 WASH 25¢ DRY 10¢  15 ALTERATIONS"""
import os, random, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops

F = '/usr/share/fonts/truetype/dejavu/'
L = '/usr/share/fonts/truetype/liberation/'
rnd = random.Random(1974)
# (lines, stock, ink, style)  style: 'marker' | 'paint' | 'print'
PINK, ORANGE, YELLOW, GREEN, WHITE, BUFF = (250, 120, 160), (250, 140, 60), (245, 232, 90), (150, 235, 130), (246, 244, 236), (232, 214, 170)
BLACK, RED, BLUE, GREENI = (28, 26, 24), (176, 30, 28), (30, 46, 140), (30, 90, 40)
CARDS = [
    (['OPEN'], WHITE, RED, 'print'),
    (['SALE'], ORANGE, BLACK, 'paint'),
    (['HELP', 'WANTED'], WHITE, BLACK, 'marker'),
    (['CLOSING', 'OUT!'], PINK, BLUE, 'paint'),
    (['PERMANENT', 'WAVES', '$12.50'], WHITE, RED, 'marker'),
    (['WALK-INS', 'WELCOME'], PINK, BLACK, 'marker'),
    (['WE BUY', 'GOLD'], YELLOW, BLACK, 'paint'),
    (['LOANS ON', 'ANYTHING'], WHITE, BLUE, 'marker'),
    (['COLD BEER', 'SODA'], GREEN, BLACK, 'paint'),
    (['LOTTERY', 'TICKETS'], YELLOW, RED, 'print'),
    (['HOT', 'COFFEE', '15¢'], WHITE, BLACK, 'marker'),
    (['BREAKFAST', 'SPECIAL', '99¢'], BUFF, RED, 'marker'),
    (['SHOE SHINE', '50¢'], YELLOW, BLACK, 'paint'),
    (['KEYS', 'MADE'], WHITE, BLUE, 'print'),
    (['WASH 25¢', 'DRY 10¢'], WHITE, BLUE, 'marker'),
    (['ALTERATIONS'], BUFF, BLACK, 'marker'),
]

def fade(c, k):
    """sun-bleach: toward a warm pale grey, more for the saturated colours"""
    sat = (max(c) - min(c)) / 255.0
    w = (238, 232, 214); t = k * (0.45 + 0.55 * sat)
    return tuple(int(a * (1 - t) + b * t) for a, b in zip(c, w))

def hand_line(text, font_path, size, ink, style, width):
    """one line of hand lettering on its own transparent strip: glyph by glyph, each jittered"""
    S = 3; H = int(size * 1.6) * S
    strip = Image.new('L', (int(len(text) * size * 1.1 + 40) * S, H), 0)
    x = 6 * S
    for ch in text:
        if ch == ' ':
            x += int(size * 0.32 * S); continue
        sz = int(size * S * rnd.uniform(0.92, 1.08))
        f = ImageFont.truetype(font_path, sz)
        bb = f.getbbox(ch); gw, gh = bb[2] - bb[0] + 8 * S, int(sz * 1.35)
        g = Image.new('L', (gw + 4 * S, gh + 4 * S), 0); ImageDraw.Draw(g).text((2 * S - bb[0], 2 * S), ch, font=f, fill=255)
        # weight wobble (marker pressure), slant and a little rotation per glyph
        if style != 'print':
            k = rnd.choice([0, 0, 1, 1, 2]) if style == 'paint' else rnd.choice([0, 1, 1])
            for _ in range(k): g = g.filter(ImageFilter.MaxFilter(3))
            g = g.transform(g.size, Image.AFFINE, (1, rnd.uniform(-0.12, 0.05), 0, 0, 1, 0), resample=Image.BICUBIC)
            g = g.rotate(rnd.uniform(-5, 5), resample=Image.BICUBIC, expand=False)
        y = (H - g.size[1]) // 2 + (int(rnd.uniform(-0.06, 0.06) * size * S) if style != 'print' else 0)
        strip.paste(255, (x, y), g)
        x += bb[2] - bb[0] + int(size * S * (0.06 if style == 'print' else rnd.uniform(0.02, 0.1)))
    strip = strip.crop((0, 0, min(strip.size[0], x + 6 * S), H)).resize((max(1, (x + 6 * S) // S), H // S), Image.LANCZOS)
    return strip

def ragged(mask, amt):
    """ink edge: noise-eroded border and thin spots (poster paint streaks, dry marker)"""
    n = Image.effect_noise(mask.size, 90).filter(ImageFilter.GaussianBlur(0.8))
    m = ImageChops.multiply(mask, n.point(lambda v: 255 if v > 128 - amt else int(v * 1.6)))
    return m.filter(ImageFilter.GaussianBlur(0.5))

img = Image.new('RGBA', (1024, 1024), (0, 0, 0, 0))
for i, (lines, stock, ink, style) in enumerate(CARDS):
    T = 256; t = Image.new('RGBA', (T, T), (0, 0, 0, 0)); d = ImageDraw.Draw(t)
    m = 12; top, bot = m + 14, T - m - 14
    age = rnd.uniform(0.25, 0.55)
    bg = fade(stock, age)
    d.rectangle([m, top, T - m, bot], fill=bg + (255,))
    # stock texture: faint fibre noise, a darker sun line where the card overlapped the glass edge, edge grime
    fib = Image.effect_noise((T, T), 22).point(lambda v: v - 128 + 128)
    tex = Image.new('RGBA', (T, T), (0, 0, 0, 0)); tex.putalpha(fib.point(lambda v: int(abs(v - 128) * 0.35)))
    t.alpha_composite(Image.composite(tex, Image.new('RGBA', (T, T), (0, 0, 0, 0)), t.getchannel('A')))
    g = Image.new('L', (T, T), 0); gd = ImageDraw.Draw(g)
    for k in range(6): gd.rectangle([m + k, top + k, T - m - k, bot - k], outline=int(70 - k * 11))
    t.alpha_composite(Image.composite(Image.new('RGBA', (T, T), (70, 58, 40, 255)), Image.new('RGBA', (T, T), (0, 0, 0, 0)), g.point(lambda v: int(v * 0.6))))
    if rnd.random() < 0.6:  # a crease
        cx = rnd.randint(60, 190); d.line([(cx, top), (cx + rnd.randint(-20, 20), bot)], fill=tuple(int(c * 0.9) for c in bg) + (255,), width=2)
    # lettering
    n = len(lines); avail = bot - top - 24; lh = avail / n
    inkc = fade(ink, age * 0.7)
    y = top + 12
    for j, text in enumerate(lines):
        big = j == 0 or n == 1
        size = int(min(lh * (0.86 if big else 0.7), 70 if style != 'print' else 64))
        fp = (L + 'LiberationSans-Bold.ttf') if style == 'print' else (F + ('DejaVuSans-Bold.ttf'))
        strip = hand_line(text, fp, size, inkc, style, 230)
        sw = strip.size[0]
        if sw > T - 2 * m - 16: strip = strip.resize((T - 2 * m - 16, strip.size[1]), Image.LANCZOS); sw = strip.size[0]
        if style != 'print': strip = ragged(strip, 40 if style == 'marker' else 60)
        layer = Image.new('RGBA', strip.size, inkc + (0,)); layer.putalpha(strip.point(lambda v: int(v * 0.93)))
        x0 = (T - sw) // 2 + (rnd.randint(-6, 6) if style != 'print' else 0)
        t.alpha_composite(layer, (max(0, x0), int(y + (lh - strip.size[1]) / 2)))
        y += lh
    if style == 'print':  # printed stock: a ruled border
        d.rectangle([m + 7, top + 7, T - m - 7, bot - 7], outline=inkc + (230,), width=3)
    # tape: yellowed, translucent, one corner lifted (a darker, more opaque fold)
    for (x, yy, lift) in [(m - 4, top - 6, rnd.random() < 0.3), (T - m - 34, top - 6, rnd.random() < 0.3), (m - 4, bot - 12, False), (T - m - 34, bot - 12, rnd.random() < 0.2)]:
        if rnd.random() < 0.12: continue  # a missing piece
        tp = Image.new('RGBA', (40, 20), (226, 206, 150, 150)); tp = tp.rotate(rnd.uniform(-12, 12), expand=True, resample=Image.BICUBIC)
        if lift: ImageDraw.Draw(tp).polygon([(0, 0), (14, 0), (0, 10)], fill=(190, 168, 112, 220))
        t.alpha_composite(tp, (x, yy))
    t = t.rotate(rnd.uniform(-3.5, 3.5), resample=Image.BICUBIC).filter(ImageFilter.GaussianBlur(0.45))
    img.alpha_composite(t, ((i % 4) * 256, (i // 4) * 256))

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/textures/exteriors/signs/winsigns.png'); img.save(out); print(out)
