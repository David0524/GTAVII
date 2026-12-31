"""Shop-window cards (2048x2048 RGBA, 16 x 16 cells), taped inside the plate glass at eye level (facade.ts), keyed to
the bay's interiors shop kind (windowCards.ts). v2 (oversight, live boards: "too clean and digital, perfect
sans-serif on white"): hand-lettered in marker and poster paint (each glyph jittered in size, slant, baseline and
weight, ragged ink edges, uneven paint), a few printed stock cards; sun-faded stock (fluorescent board bleached toward
pastel, white card yellowed), yellowed tape with a lifted corner, a crease, edge grime. No brands, no phone numbers.
  python3 -I tools/exteriors/winsigns.py -> public/textures/exteriors/signs/winsigns.png
Words and trades: content/window_cards.json and content/window_prices.json (narrative). The small price cards stand two to a cell, 2:1, from the
end of the sheet back; the big cards fill the rest. The cells by trade go to
src/world/exteriors/windowCards.ts."""
import json, os, random, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops

F = '/usr/share/fonts/truetype/dejavu/'
L = '/usr/share/fonts/truetype/liberation/'
rnd = random.Random(1974)
N, CELL, WORK = 16, 128, 256  # cells a side, their size on the sheet, the size they are drawn at
# (lines, stock, ink, style)  style: 'marker' | 'paint' | 'print'
PINK, ORANGE, YELLOW, GREEN, WHITE, BUFF = (250, 120, 160), (250, 140, 60), (245, 232, 90), (150, 235, 130), (246, 244, 236), (232, 214, 170)
BLACK, RED, BLUE, GREENI = (28, 26, 24), (176, 30, 28), (30, 46, 140), (30, 90, 40)
STOCK = dict(pink=PINK, orange=ORANGE, yellow=YELLOW, green=GREEN, white=WHITE, buff=BUFF)
INK = dict(black=BLACK, red=RED, blue=BLUE, green=GREENI)
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..')
trades = json.load(open(os.path.join(ROOT, 'content/window_cards.json')))['trades']
known = [t for t in trades if t.get('kindId') is not None]
prices = [(t['kindId'], c) for t in json.load(open(os.path.join(ROOT, 'content/window_prices.json')))['trades'] if t.get('kindId') is not None and not t.get('inside') for c in t['cards']]
BIG = N * N - (len(prices) + 1) // 2
# the first cards of every trade that shop fronts know, in turn, until the sheet is full
picked = []
for n in range(40):
    for t in known:
        if n < len(t['cards']) and len(picked) < BIG: picked.append((t['kindId'], t['cards'][n]))
picked.sort(key=lambda q: q[0])
CARDS = [([l for l in c['lines']], STOCK[c['stock']], INK[c['ink']], c['style']) for _, c in picked]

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

img = Image.new('RGBA', (2048, 2048), (0, 0, 0, 0))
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
        if sw > T - 2 * m - 16: strip = strip.resize((T - 2 * m - 16, max(8, int(strip.size[1] * ((T - 2 * m - 16) / sw) ** 0.65))), Image.LANCZOS); sw = strip.size[0]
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
    x0, x1 = round((i % N) * 2048 / N), round((i % N + 1) * 2048 / N); y0, y1 = round((i // N) * 2048 / N), round((i // N + 1) * 2048 / N)
    img.alpha_composite(t.resize((x1 - x0, y1 - y0), Image.LANCZOS), (x0, y0))

# the price cards: marker or brush, the thing in black, its price larger and red, a word under it; white or yellowed stock
halves = []
for i, (kind, c) in enumerate(prices):
    W, H = 256, 128; t = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(t); kraft = kind == 21; bg = (176, 142, 98) if kraft else fade(rnd.choice([WHITE, WHITE, BUFF, YELLOW]), rnd.uniform(0.2, 0.5))
    d.rectangle([7, 7, W - 7, H - 7], fill=bg + (255,)); [d.rectangle([7 + k, 7 + k, W - 7 - k, H - 7 - k], outline=tuple(int(v * (0.84 + k * 0.05)) for v in bg) + (255,)) for k in range(3)]
    small = c.get('small'); rows = [(c['item'], 34 if small else 42, BLACK, 10 if small else 14), (c['price'], 44 if small else 56, BLACK if kraft else RED, 42 if small else 58)] + ([(small, 21, BLACK, 90)] if small else [])
    for j, (text, size, ink, y) in enumerate(rows):
        strip = hand_line(text, F + 'DejaVuSans-Bold.ttf', size, ink, 'marker', 230); box = strip.getbbox(); strip = strip.crop(box); w = min(strip.size[0], W - 34); h = round(size * (0.86 if j else 0.8)); strip = strip.resize((w, h), Image.LANCZOS); strip = ragged(strip, 30)
        layer = Image.new('RGBA', strip.size, ink + (0,)); layer.putalpha(strip); x = (W - w) // 2; t.alpha_composite(layer, (x, y))
        if j == 0 and not small and rnd.random() < 0.5: d.line([(x, y + h + 3), (x + w, y + h + 1)], fill=ink + (220,), width=3)
    t = t.rotate(rnd.uniform(-2.5, 2.5), resample=Image.BICUBIC); q = N * N * 2 - 1 - i; cell = q // 2
    x0, y0 = (cell % N) * CELL, (cell // N) * CELL + (q % 2) * (CELL // 2); img.alpha_composite(t.resize((CELL, CELL // 2), Image.LANCZOS), (x0, y0)); halves.append((kind, q, bool(c.get('wide'))))

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/textures/exteriors/signs/winsigns.png'); img.save(out); print(out)
by = {}
for i, (kind, _) in enumerate(picked): by.setdefault(kind, []).append(i)
with open(os.path.join(ROOT, 'src/world/exteriors/windowCards.ts'), 'w') as f:
    f.write('/** GENERATED by tools/exteriors/winsigns.py from content/window_cards.json (narrative): cells of the winsigns sheet by SHOP_KIND_ID, in order of use. */\n')
    f.write(f'export const CARD_GRID = {N};\nexport const CARD_CELLS: Record<number, number[]> = {json.dumps(by)};\n'.replace('"', ''))
    pr = {}
    for kind, q, wide in halves: pr.setdefault(kind, []).append(q)
    f.write(f'/** the small price cards (content/window_prices.json) by SHOP_KIND_ID: half cells, 2 x the cell + 1 for its lower half; the first of a trade is its larger one */\nexport const PRICE_HALVES: Record<number, number[]> = {json.dumps(pr)};\n'.replace('"', ''))
print(len(picked), 'cards of', sum(len(t['cards']) for t in trades), 'in', len(by), 'trades')
