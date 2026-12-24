"""Newsstand print atlas (1024x1024, painted at twice that): front pages, wall posters, magazine covers for the 1974 newsstand.
  row 0        four folded front pages (256 each): the game's parody mastheads, headlines from content/newspapers.json
  row 1        six wall bills (144 x 224 each, left to right, from x 0), then x 864: the city's permit plate (160 x 80), a bulb (64 x 64 at 960, 448)
  rows 2, 3    eight magazine covers (256 each; hung 0.26 x 0.34 m, so drawn tall and squeezed)
Titles are invented generics. The photographs are the game's own pictures (shots/), printed in dots. Fonts: DejaVu, FreeFont, Liberation.
The covers' half of the picture is lit by the seller's lamp after dusk (nodes.ts, `standLamp`).
  python3 -I tools/exteriors/papers.py  ->  public/textures/exteriors/signs/papers.png, then npx tsx tools/exteriors/atlasKtx2.ts"""
import json, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageEnhance, ImageFilter
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'); rng = np.random.default_rng(74)
heads = [p['headline'] for p in json.load(open(os.path.join(ROOT, 'content/newspapers.json')))['pages']][:8]
F = {'black': 'truetype/dejavu/DejaVuSans-Bold.ttf', 'serif': 'truetype/freefont/FreeSerifBold.ttf', 'ital': 'truetype/freefont/FreeSerifBoldItalic.ttf', 'sans': 'truetype/liberation/LiberationSans-Bold.ttf', 'text': 'truetype/liberation/LiberationSerif-Regular.ttf', 'slant': 'truetype/liberation/LiberationSans-BoldItalic.ttf'}
font = lambda k, s: ImageFont.truetype('/usr/share/fonts/' + F[k], s)
img = Image.new('RGB', (2048, 2048), (60, 57, 50))
def word(im, text, k, x, y, w, h, col, shade=None):
    """text squeezed or stretched to fill w x h, as a compositor's condensed and expanded faces would"""
    f = font(k, 160); b = f.getbbox(text); m = Image.new('L', (b[2] - b[0] + 8, b[3] - b[1] + 8), 0); ImageDraw.Draw(m).text((4 - b[0], 4 - b[1]), text, font=f, fill=255); m = m.resize((max(1, int(w)), max(1, int(h))), Image.LANCZOS)
    if shade: im.paste(Image.new('RGB', m.size, shade), (int(x) + 4, int(y) + 4), m)
    im.paste(Image.new('RGB', m.size, col), (int(x), int(y)), m)
def photo(path, box, w, h, bright=1.0, sat=1.15, con=1.15, mono=None, dots=0.10):
    p = Image.open(os.path.join(ROOT, 'shots', path)).convert('RGB').crop(box); r = w / h; a, b = p.size
    if a / b > r: q = int(b * r); p = p.crop(((a - q) // 2, 0, (a + q) // 2, b))
    else: q = int(a / r); p = p.crop((0, 0, a, q))
    p = p.resize((w, h), Image.LANCZOS); p = ImageEnhance.Contrast(ImageEnhance.Color(ImageEnhance.Brightness(p).enhance(bright)).enhance(sat)).enhance(con); v = np.asarray(p, float) / 255
    if mono: g = v.mean(2, keepdims=True); v = g * np.array(mono[1]) / 255 + (1 - g) * np.array(mono[0]) / 255
    y, x = np.mgrid[0:h, 0:w]; v = v * (1 - dots) + dots * (v > (0.5 + 0.35 * np.sin((x + y) * 1.05) * np.sin((x - y) * 1.05))[..., None]); return Image.fromarray((np.clip(v, 0, 1) * 255).astype('uint8'))
def lines(d, x, y, w, n, step, col, h=3):
    for r in range(n): d.rectangle([x, y + r * step, x + w * (1 if r % 6 != 5 else 0.55) - rng.integers(0, 5), y + r * step + h - 1], fill=col)
def wrap(text, n):
    out, cur = [], ''
    for w in text.split():
        if cur and len(cur + ' ' + w) > n: out.append(cur); cur = w
        else: cur = (cur + ' ' + w).strip()
    return out + [cur]
INK = (32, 31, 30); NEWS = (206, 199, 178)
STREETS = [('phase3/A_42nd_west_of_7th_1230.jpg', (100, 100, 900, 600)), ('phase3/D_herald_square_1230.jpg', (100, 100, 900, 600)), ('phase3/E_flatiron_from_madison_sq_1230.jpg', (200, 0, 1000, 600)), ('phase3/G_user_report_looking_up_1230.jpg', (0, 0, 800, 600))]
def tabloid(k, head):
    im = Image.new('RGB', (512, 512), NEWS); d = ImageDraw.Draw(im); d.rectangle([10, 10, 501, 84], fill=(150, 32, 28)); word(im, 'THE DAILY TICKER', 'slant', 24, 22, 464, 50, (238, 232, 214)); d.text((14, 88), 'NEW YORK, 1974', font=font('sans', 15), fill=INK); d.text((398, 88), 'FINAL  10 CENTS', font=font('sans', 13), fill=INK)
    ls = wrap(head, 13)[:3]; h = 200 // len(ls); y = 112
    for l in ls: word(im, l, 'sans', 16, y, min(480, 52 * len(l)), h - 12, INK); y += h
    im.paste(photo(*STREETS[k], 300, 176, 1.9, 0, 1.3, ((40, 38, 36), NEWS), 0.2), (14, 324)); lines(d, 328, 326, 168, 19, 9, (112, 107, 96)); return im
def broadsheet(k, name, head):
    im = Image.new('RGB', (512, 512), NEWS); d = ImageDraw.Draw(im); word(im, name, 'serif', 40, 14, 432, 46, INK); d.line([12, 72, 500, 72], fill=INK, width=2); d.line([12, 90, 500, 90], fill=INK, width=2); d.text((16, 74), 'VOL. CXXIII', font=font('text', 13), fill=INK); d.text((420, 74), '15 CENTS', font=font('text', 13), fill=INK)
    y = 100
    for l in wrap(head, 22)[:2]: word(im, l, 'serif', 16, y, min(480, 25 * len(l)), 34, INK); y += 44
    im.paste(photo(*STREETS[k], 236, 150, 1.9, 0, 1.3, ((40, 38, 36), NEWS), 0.2), (138, y + 8))
    for c in range(4): t = y + (166 if c in (1, 2) else 8); lines(d, 16 + c * 122, t, 112, (505 - t) // 8, 8, (112, 107, 96), 3)
    return im
def cover(title, k, paper, ink, art, says, price='50c', strip=None):
    W, H = 520, 680; im = Image.new('RGB', (W, H), paper); art(im); d = ImageDraw.Draw(im)
    if strip: d.rectangle([0, 0, W, 132], fill=strip)
    word(im, title, k, 18, 24, W - 36, 92, ink, (20, 18, 18) if not strip else None)
    d.text((22, 122 if not strip else 136), 'JULY 1974', font=font('sans', 17), fill=ink); d.text((W - 66, 122 if not strip else 136), price.replace('c', '\u00a2'), font=font('sans', 24), fill=ink)
    for x, y, s, z, col in says:
        for i, l in enumerate(s.split('/')): d.text((x + 2, y + i * z * 1.05 + 2), l, font=font('sans', z), fill=(20, 18, 18)); d.text((x, y + i * z * 1.05), l, font=font('sans', z), fill=col)
    a = np.asarray(im, float); y, x = np.mgrid[0:H, 0:W]; a *= (1 - 0.18 * np.exp(-x / 9.0) - 0.10 * (np.abs(x - 26) < 2))[..., None]; return Image.fromarray(np.clip(a * 0.9 + 10, 0, 255).astype('uint8')).resize((512, 512), Image.LANCZOS)
def pic(path, box, **o): return lambda im: im.paste(photo(path, box, *im.size, **o), (0, 0))
WHITE, YEL, RED = (240, 235, 220), (240, 205, 70), (196, 44, 34)
def tv(im):
    d = ImageDraw.Draw(im); d.rounded_rectangle([50, 230, 470, 560], 24, fill=(92, 58, 34)); d.rounded_rectangle([72, 252, 372, 538], 40, fill=(20, 20, 22)); im.paste(photo('characters/47_ict_pool.jpg', (1440, 0, 1680, 250), 270, 256, 1.5, 0.2, 1.1, ((24, 34, 50), (190, 215, 235))), (87, 267))
    for y in (290, 370): d.ellipse([392, y, 450, y + 58], fill=(196, 188, 168)); d.line([421, y + 29, 421, y + 5], fill=(40, 38, 36), width=5)
    for i in range(7): d.line([394, 452 + i * 12, 450, 452 + i * 12], fill=(40, 28, 20), width=4)
    d.line([240, 230, 160, 160], fill=(170, 168, 160), width=5); d.line([270, 230, 370, 165], fill=(170, 168, 160), width=5)
def radio(im):
    d = ImageDraw.Draw(im); d.rounded_rectangle([90, 210, 430, 590], 26, fill=(205, 198, 180)); d.rectangle([112, 232, 408, 300], fill=(32, 32, 34)); d.line([300, 236, 300, 296], fill=RED, width=5)
    for i in range(10): d.line([126 + i * 29, 280, 126 + i * 29, 294 - (i % 2) * 8], fill=(220, 214, 196), width=3)
    for i in range(14):
        for j in range(12): d.ellipse([124 + i * 20, 326 + j * 20, 134 + i * 20, 336 + j * 20], fill=(70, 66, 60))
    d.line([400, 210, 470, 60], fill=(180, 180, 176), width=7)
def pie(im):
    d = ImageDraw.Draw(im)
    for i in range(0, 700, 52):
        for j in range(0, 700, 52):
            if (i // 52 + j // 52) % 2: d.rectangle([i, j, i + 52, j + 52], fill=(176, 60, 48))
    d.ellipse([60, 200, 470, 580], fill=(196, 196, 190)); d.ellipse([78, 214, 452, 562], fill=(150, 88, 34)); d.ellipse([106, 240, 424, 536], fill=(110, 26, 30)); c = Image.new('L', im.size, 0); e = ImageDraw.Draw(c); e.ellipse([98, 232, 432, 544], fill=255); g = Image.new('L', im.size, 0); h = ImageDraw.Draw(g)
    for i in range(-3, 4): h.line([265 + i * 54 - 160, 230, 265 + i * 54 + 160, 550], fill=255, width=22); h.line([265 + i * 54 + 160, 230, 265 + i * 54 - 160, 550], fill=255, width=22)
    im.paste(Image.new('RGB', im.size, (206, 150, 72)), (0, 0), Image.fromarray(np.minimum(np.asarray(c), np.asarray(g))))
covers = [
    cover('SNAPSHOT', 'sans', (120, 30, 28), WHITE, pic('characters/47_ict_pool.jpg', (1365, 0, 1695, 355), bright=1.35), [(24, 520, 'THE MAN WHO/SAID NO', 40, WHITE), (24, 620, 'Pictures of a hot summer', 24, YEL)], '40c', (170, 34, 30)),
    cover('SCREEN GOSSIP', 'black', (40, 70, 140), YEL, pic('characters/23_hair_women.jpg', (440, 165, 610, 390), bright=1.25, sat=1.3), [(24, 500, '"I NEVER/LEFT HIM"', 42, WHITE), (24, 610, 'Who wept at the pier', 25, YEL)]),
    cover('BALLPARK & RING', 'slant', (30, 100, 56), WHITE, pic('characters/47_ict_pool.jpg', (690, 440, 1010, 760), bright=1.15), [(24, 540, 'TEN ROUNDS,/NO QUARTER', 42, YEL)], '60c'),
    cover('HOME & HEARTH', 'serif', (222, 212, 186), (150, 40, 34), pie, [(24, 596, 'A PIE FOR THE FOURTH', 34, WHITE)], '35c', (226, 216, 190)),
    cover('CAR & ROAD', 'slant', (54, 54, 58), YEL, pic('vehicles/turntable_bancroft.jpg', (930, 470, 1470, 880), bright=1.35), [(24, 520, '18 FEET OF CAR,/9 MILES A GALLON', 38, WHITE), (24, 616, 'We drive it anyway', 25, YEL)], '75c'),
    cover('TV GLUED', 'black', (176, 56, 100), WHITE, tv, [(60, 590, 'WHAT TO WATCH/WHEN IT IS TOO HOT', 34, YEL)], '15c'),
    cover('TRUE PRECINCT', 'serif', (90, 22, 22), YEL, pic('characters/board_148_stitch_gate.jpg', (0, 1092, 398, 1408), mono=((18, 14, 16), (226, 196, 150)), bright=0.95, con=1.4), [(24, 500, 'THE BODY/IN ROOM 9', 46, WHITE), (24, 612, 'He kept the key', 26, YEL)], '50c'),
    cover('POPULAR GADGETS', 'sans', (32, 112, 130), WHITE, radio, [(24, 606, 'BUILD IT IN A WEEKEND', 34, YEL)], '60c'),
]
pages = [tabloid(0, heads[0]), broadsheet(1, 'The Manhattan Tomes', heads[4]), tabloid(3, heads[2]), broadsheet(2, 'Manhattan Evening Dispatch', heads[5])]
for i, p in enumerate(pages): img.paste(p, (i * 512, 0))
for i, p in enumerate(covers): img.paste(p, ((i % 4) * 512, 1024 + (i // 4) * 512))
# bills: 288 x 448, two inks on cheap stock, creased, rained on, one corner lost to the next man's paste
def bill(paper, rows, art=None):
    im = Image.new('RGB', (288, 448), paper); d = ImageDraw.Draw(im)
    if art: art(im, d)
    for t, k, y, h, col in rows: word(im, t, k, 16, y, min(256, 40 * len(t) + 30), h, col)
    a = np.asarray(im, float); y, x = np.mgrid[0:448, 0:288]; n = np.asarray(Image.fromarray(rng.integers(0, 255, (18, 12), dtype='uint8')).resize((288, 448), Image.BICUBIC), float) / 255
    a *= (0.80 + 0.26 * n)[..., None]; a = a * 0.86 + np.array([150, 138, 112]) * 0.14
    for c in (rng.integers(60, 220), rng.integers(230, 400)): a *= (1 - 0.22 * np.exp(-np.abs((y - c) + 0.05 * (x - 144)) / 2.0))[..., None]
    run = np.exp(-((x - rng.integers(40, 250)) / 14.0) ** 2) * np.clip((y - 120) / 330, 0, 1); a *= (1 - 0.35 * run)[..., None]; return Image.fromarray(np.clip(a, 0, 255).astype('uint8'))
def two(im, d): im.paste(photo('characters/47_ict_pool.jpg', (690, 440, 1010, 760), 124, 150, 1.0, 0, 1.4, ((30, 26, 26), (226, 206, 150)), 0.25), (14, 150)); im.paste(photo('characters/47_ict_pool.jpg', (690, 0, 1010, 350), 124, 150, 1.6, 0, 1.4, ((30, 26, 26), (226, 206, 150)), 0.25), (150, 150))
def disc(im, d): [d.ellipse([144 - r, 200 - r, 144 + r, 200 + r], outline=(236, 214, 70), width=5) for r in range(14, 92, 14)]
def house(im, d): im.paste(photo(*STREETS[1], 256, 130, 1.8, 0, 1.4, ((26, 40, 34), (206, 214, 180)), 0.2), (16, 178))
DK = (34, 30, 30); bills = [
    bill((206, 176, 70), [('FIGHTS', 'sans', 16, 74, (160, 34, 28)), ('10 ROUNDS', 'sans', 102, 38, DK), ('FRI. 8:30', 'sans', 318, 50, DK), ('RINGSIDE $5', 'sans', 384, 38, (160, 34, 28))], two),
    bill((150, 36, 84), [('DISCO', 'black', 18, 78, (236, 214, 70)), ('DANCE CONTEST', 'sans', 312, 40, WHITE), ('SAT. MIDNIGHT', 'sans', 370, 40, (236, 214, 70))], disc),
    bill((206, 200, 180), [('NO MORE', 'sans', 18, 60, DK), ('EVICTIONS', 'sans', 90, 66, (170, 34, 30)), ('TENANTS MEET', 'sans', 322, 36, DK), ('THURSDAY 7 PM', 'sans', 372, 36, DK)], house),
    bill((54, 110, 128), [('LATIN', 'slant', 20, 76, WHITE), ('BIG BAND', 'slant', 108, 60, YEL), ('20 PIECES', 'sans', 200, 44, WHITE), ('LADIES FREE', 'sans', 268, 44, YEL), ('BEFORE 10', 'sans', 332, 44, WHITE)]),
    bill((210, 118, 48), [('GOING', 'black', 18, 62, DK), ('OUT OF', 'black', 94, 62, DK), ('BUSINESS', 'black', 170, 66, DK), ('EVERYTHING', 'sans', 280, 44, WHITE), ('MUST GO', 'sans', 340, 70, WHITE)]),
    bill((198, 196, 186), [('LOST', 'sans', 20, 90, DK), ('GRAY CAT', 'sans', 132, 54, DK), ('ONE EAR', 'sans', 204, 44, DK), ('REWARD', 'sans', 280, 70, (170, 34, 30)), ('ASK UPSTAIRS', 'sans', 372, 34, DK)])]
for i, b in enumerate(bills): img.paste(b, (i * 288, 544))
p = Image.new('RGB', (320, 160), (168, 166, 156)); d = ImageDraw.Draw(p); d.rectangle([8, 8, 311, 151], outline=(60, 60, 58), width=4); word(p, 'CITY OF NEW YORK', 'sans', 30, 22, 260, 24, (52, 52, 50)); word(p, 'NEWSSTAND PERMIT', 'sans', 30, 54, 260, 24, (52, 52, 50)); word(p, 'No. 1762', 'sans', 60, 92, 200, 44, (52, 52, 50)); [d.ellipse([x, y, x + 10, y + 10], fill=(80, 60, 44)) for x in (16, 294) for y in (16, 134)]; img.paste(p, (1728, 544))
img.paste(Image.new('RGB', (128, 128), (255, 236, 190)), (1920, 896))
out = os.path.join(ROOT, 'public/textures/exteriors/signs/papers.png'); img.resize((1024, 1024), Image.LANCZOS).save(out, optimize=True); print('papers atlas', out)
