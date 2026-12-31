"""Newsstand print atlas (2048x2048; places in it are given in 1024ths): front pages, wall posters, magazine covers for the 1974 newsstand.
  row 0        four folded front pages (256 each): the game's parody mastheads
  row 1        six wall bills (144 x 224 each, left to right, from x 0), then x 864: the city's permit plate (160 x 80), under it candy lids, a cigar box, wrappers, a bulb (64 x 64 at 960, 448)
  from y 512   24 magazine covers, 128 x 170 each, eight across and three down
Titles are invented generics. The photographs are the game's own pictures of its streets, cars and horses (shots/), printed in dots; no portraits. Fonts: DejaVu, FreeFont, Liberation.
The covers' half of the picture is lit by the seller's lamp after dusk (nodes.ts, `standLamp`).
  python3 -I tools/exteriors/papers.py  ->  public/textures/exteriors/signs/papers.png, then npx tsx tools/exteriors/atlasKtx2.ts"""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageEnhance, ImageFilter
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'); rng = np.random.default_rng(74)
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
    im = Image.new('RGB', (512, 512), NEWS); d = ImageDraw.Draw(im); d.rectangle([10, 10, 501, 84], fill=(150, 32, 28)); word(im, 'THE DAILY TICKER', 'slant', 24, 22, 464, 50, (238, 232, 214)); d.text((14, 88), 'NEW YORK, 1974', font=font('sans', 15), fill=INK); d.text((398, 88), 'FINAL  15 CENTS', font=font('sans', 13), fill=INK)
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
    W, H = 512, 680; im = Image.new('RGB', (W, H), paper); art(im); d = ImageDraw.Draw(im)
    if strip: d.rectangle([0, 0, W, 138], fill=strip)
    for i, l in enumerate(title.split('/')): word(im, l, k, 16, 18 + i * 66, W - 32 if not i else 216, 100 if '/' not in title else 60 if not i else 46, ink, (20, 18, 18) if not strip else None)
    d.text((W - 92, 138 if strip else 122), price.replace('c', '\u00a2'), font=font('sans', 38), fill=ink if strip != ink else WHITE)
    for x, y, t, z, col in says:
        for i, l in enumerate(t.split('/')): d.text((x + 3, y + i * z * 1.05 + 3), l, font=font('sans', z), fill=(20, 18, 18)); d.text((x, y + i * z * 1.05), l, font=font('sans', z), fill=col)
    a = np.asarray(im, float); y, x = np.mgrid[0:H, 0:W]; a *= (1 - 0.2 * np.exp(-x / 9.0) - 0.10 * (np.abs(x - 26) < 2))[..., None]; return Image.fromarray(np.clip(a * 0.9 + 10, 0, 255).astype('uint8')).resize((256, 340), Image.LANCZOS)
def pic(path, box, **o): return lambda im: im.paste(photo(path, box, *im.size, **o), (0, 0))
WHITE, YEL, RED = (240, 235, 220), (240, 205, 70), (196, 44, 34)
def tv(im):
    d = ImageDraw.Draw(im); d.rounded_rectangle([50, 230, 470, 560], 24, fill=(92, 58, 34)); d.rounded_rectangle([72, 252, 372, 538], 40, fill=(20, 20, 22)); [d.rectangle([92 + i * 37, 272, 128 + i * 37, 518], fill=c) for i, c in enumerate([(200, 200, 196), (190, 180, 40), (50, 170, 180), (50, 150, 60), (170, 50, 150), (180, 44, 40), (40, 50, 150)])]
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
def ball(im): d = ImageDraw.Draw(im); d.ellipse([80, 190, 432, 542], fill=(226, 220, 204)); [d.arc([80 + x, 170, 432 + x, 562], a, b, fill=RED, width=7) for x, a, b in ((-230, -48, 48), (230, 132, 228))]; [d.line([238 - 40 * abs(np.cos(t)) - 24, 366 + 150 * np.sin(t), 238 - 40 * abs(np.cos(t)) + 0, 366 + 150 * np.sin(t) + 8], fill=RED, width=4) for t in np.linspace(-1.2, 1.2, 0)]
def curtain(im): v = np.asarray(im, float); x = np.arange(512); f = (0.62 + 0.38 * np.sin(x * 0.16 + 0.9 * np.sin(x * 0.02)))[None, :, None]; im.paste(Image.fromarray((v * f).astype('uint8'))); d = ImageDraw.Draw(im); d.polygon([(256, 200), (140, 690), (372, 690)], fill=(236, 214, 150)); star(d, 256, 330, 84, YEL)
def star(d, x, y, r, c, n=5): d.polygon([(x + np.sin(i * np.pi / n) * (r if i % 2 == 0 else r * 0.42), y - np.cos(i * np.pi / n) * (r if i % 2 == 0 else r * 0.42)) for i in range(2 * n)], fill=c)
def key(im): d = ImageDraw.Draw(im); d.polygon([(256, 150), (20, 690), (492, 690)], fill=(150, 40, 34)); d.ellipse([176, 240, 316, 380], outline=(222, 190, 90), width=30); d.line([246, 376, 246, 600], fill=(222, 190, 90), width=28); [d.line([246, y, 316, y], fill=(222, 190, 90), width=24) for y in (536, 588)]
def grid(im): d = ImageDraw.Draw(im); [d.rectangle([40 + i * 54, 160 + j * 54, 92 + i * 54, 212 + j * 54], fill=(24, 24, 24) if (i * 7 + j * 3 + i * j) % 5 == 0 else (236, 232, 220)) for i in range(8) for j in range(8)]
def saturn(im): d = ImageDraw.Draw(im); [d.point((int(x), int(y)), fill=WHITE) or d.ellipse([x, y, x + 5, y + 5], fill=WHITE) for x, y in rng.integers(0, 680, (60, 2)) if x < 500]; d.ellipse([146, 250, 366, 470], fill=(216, 160, 84)); d.arc([50, 300, 462, 420], -28, 208, fill=(236, 206, 150), width=16)
def fish(im): d = ImageDraw.Draw(im); d.polygon([(400, 380), (480, 300), (480, 460)], fill=(150, 160, 120)); d.ellipse([50, 280, 430, 480], fill=(176, 184, 140)); d.ellipse([50, 380, 430, 480], fill=(214, 206, 176)); d.ellipse([96, 340, 126, 370], fill=(24, 24, 24)); [d.ellipse([x, y, x + 14, y + 14], fill=(170, 70, 60)) for x, y in zip(range(160, 400, 24), [330, 350, 320, 345, 360, 325, 350, 335, 360, 340])]
def knit(im): d = ImageDraw.Draw(im); cs = [(196, 90, 44), (226, 200, 150), (110, 60, 40), (90, 130, 110)]; [d.line([(x, 170 + j * 34 + (22 if (x // 32) % 2 else 0)) for x in range(-16, 560, 32)], fill=cs[j % 4], width=24) for j in range(16)]
def chess(im): d = ImageDraw.Draw(im); [d.rectangle([i * 64, 170 + j * 64, i * 64 + 64, 234 + j * 64], fill=(210, 196, 160) if (i + j) % 2 else (70, 46, 34)) for i in range(8) for j in range(8)]; d.ellipse([196, 270, 316, 390], fill=(20, 20, 20)); d.polygon([(256, 340), (170, 610), (342, 610)], fill=(20, 20, 20)); d.rectangle([150, 590, 362, 640], fill=(20, 20, 20))
def record(im): d = ImageDraw.Draw(im); [d.ellipse([256 - r, 390 - r, 256 + r, 390 + r], fill=c) for r, c in ((220, (18, 18, 20)), (200, (30, 30, 32)), (180, (18, 18, 20)), (150, (32, 32, 34)), (120, (18, 18, 20)), (78, (214, 120, 40)), (10, (18, 18, 20)))]
def coins(im): d = ImageDraw.Draw(im); [(d.ellipse([x, y, x + 130, y + 44], fill=(196, 156, 60)), d.ellipse([x + 5, y - 6, x + 125, y + 34], fill=(226, 190, 90))) for x, n in ((60, 3), (200, 6), (340, 10)) for y in range(560, 560 - n * 30, -30)]
def sail(im): d = ImageDraw.Draw(im); d.rectangle([0, 470, 512, 680], fill=(30, 80, 110)); d.polygon([(250, 170), (250, 480), (90, 480)], fill=WHITE); d.polygon([(266, 220), (266, 480), (400, 480)], fill=(206, 80, 50)); d.polygon([(80, 492), (430, 492), (380, 550), (130, 550)], fill=(90, 50, 30))
def atom(im):
    d = ImageDraw.Draw(im)
    for a in (0, 1.05, 2.1): t = np.linspace(0, 6.3, 80); x, y = 200 * np.cos(t), 70 * np.sin(t); d.line([(256 + p * np.cos(a) - q * np.sin(a), 390 + p * np.sin(a) + q * np.cos(a)) for p, q in zip(x, y)], fill=(236, 214, 120), width=9)
    d.ellipse([222, 356, 290, 424], fill=RED)
def flower(im): d = ImageDraw.Draw(im); d.line([256, 400, 256, 690], fill=(60, 110, 50), width=20); [d.ellipse([256 + 130 * np.cos(t) - 40, 360 + 130 * np.sin(t) - 40, 256 + 130 * np.cos(t) + 40, 360 + 130 * np.sin(t) + 40], fill=(232, 180, 40)) for t in np.linspace(0, 6.283, 17)]; d.ellipse([166, 270, 346, 450], fill=(80, 48, 26))
def truck(im): d = ImageDraw.Draw(im); d.rectangle([0, 520, 512, 680], fill=(120, 84, 50)); d.rectangle([30, 250, 330, 500], fill=(214, 208, 192)); [d.line([x, 256, x, 496], fill=(150, 146, 134), width=5) for x in range(60, 330, 34)]; d.polygon([(340, 330), (430, 330), (484, 410), (484, 500), (340, 500)], fill=(40, 84, 60)); d.polygon([(366, 346), (420, 346), (456, 404), (366, 404)], fill=(40, 48, 56)); [(d.ellipse([x, 460, x + 88, 548], fill=(22, 22, 22)), d.ellipse([x + 26, 486, x + 62, 522], fill=(170, 168, 160))) for x in (70, 190, 380)]
def shoe(im): d = ImageDraw.Draw(im); d.arc([116, 180, 396, 560], 140, 400, fill=(196, 190, 176), width=58); [d.ellipse([256 + 112 * np.cos(t) - 8, 370 + 162 * np.sin(t) - 8, 256 + 112 * np.cos(t) + 8, 370 + 162 * np.sin(t) + 8], fill=(40, 28, 20)) for t in (2.75, 3.3, 3.9, 5.5, 6.1, 6.7)]
N = (22, 40, 74); T = lambda s, c=WHITE, y=560, z=52: [(24, y, s, z, c)]
covers = [
    cover('SAY CHEDDAR', 'sans', (120, 30, 28), WHITE, pic(*STREETS[2], bright=1.5, sat=1.4), T('HOT TOWN'), '40c', (170, 34, 30)),
    cover('SCREEN GOSSIP', 'black', (130, 26, 54), YEL, curtain, T('WHO LEFT EARLY?', WHITE, 590, 44)),
    cover('BALLPARK/FIGURE', 'slant', (30, 100, 56), WHITE, ball, T('LONG SEASON', YEL, 580), '60c'),
    cover('HOME & HEARTH', 'serif', (222, 212, 186), (150, 40, 34), pie, T('PIE FOR THE 4TH', WHITE, 596, 48), '35c', (226, 216, 190)),
    cover('CAR & ROAD', 'slant', (54, 54, 58), YEL, pic('vehicles/turntable_bancroft.jpg', (930, 470, 1470, 880), bright=1.35), T('9 MILES/A GALLON'), '75c'),
    cover('TV GLUED', 'black', (176, 56, 100), WHITE, tv, T('RERUNS!', YEL, 590, 60), '15c'),
    cover('TRUE PRECINCT', 'serif', (52, 16, 18), YEL, key, T('ROOM 9', WHITE, 610)),
    cover('GADGETS', 'sans', (32, 112, 130), WHITE, radio, T('BUILD IT', YEL, 606), '60c'),
    cover('TRUCK & HAUL', 'slant', (206, 170, 96), (40, 60, 44), truck, T('55 IS SLOW', (40, 60, 44), 590), '75c'),
    cover('KICKSTAND/WEEKLY', 'slant', (190, 80, 30), WHITE, pic('vehicles/bikes.jpg', (20, 0, 440, 290), bright=1.25, sat=1.3), T('RIDE EAST', YEL), '50c', (150, 58, 26)),
    cover('PADDOCK', 'serif', (90, 60, 36), WHITE, shoe, T('SURE THINGS', YEL, 600), '75c'),
    cover('BELLS & LADDERS', 'sans', (150, 30, 24), WHITE, pic('vehicles/turntable_ladder.jpg', (0, 0, 800, 450), bright=1.3, sat=1.3), T('LADDER 200', YEL), '50c', (128, 24, 20)),
    cover('CROSSWORDS', 'sans', (224, 180, 60), (30, 30, 34), grid, T('100 NEW', (30, 30, 34), 604), '25c'),
    cover('SATURN DID IT', 'serif', (52, 30, 84), YEL, saturn, T('THIS MONTH TOO', WHITE, 580, 48)),
    cover('ROD & CREEL', 'serif', (44, 98, 96), WHITE, fish, T('THIS BIG', YEL, 560, 64), '60c'),
    cover('THIMBLE/MONTHLY', 'black', (232, 222, 200), (120, 50, 34), knit, [], '35c', (232, 222, 200)),
    cover('CITY LIVING', 'sans', N, WHITE, pic(*STREETS[3], bright=1.7, sat=1.5), T('LOFTS: $90', YEL), '75c'),
    cover('QUEEN TAKES/PAWN', 'serif', (60, 80, 60), WHITE, chess, [], '75c', (44, 66, 50)),
    cover('FOURTH SET', 'slant', (26, 74, 120), YEL, record, [], '$1'),
    cover('MONEY TALK', 'serif', (40, 82, 60), WHITE, coins, T('IT SHRANK', YEL, 190, 60), '75c'),
    cover('SAILS', 'slant', (140, 184, 200), N, sail, T('JULY WIND', WHITE, 590), '$1'),
    cover('ATOMS & YOU', 'sans', (24, 28, 52), WHITE, atom, T('HOW HOT?', YEL, 590), '75c'),
    cover('MOSTLY WEEDS', 'serif', (150, 184, 150), (70, 40, 26), flower, [], '35c'),
    cover('CAB DRIVER', 'black', (30, 30, 32), YEL, pic('vehicles/turntable_bancroft.jpg', (0, 0, 800, 450), bright=1.3, sat=1.3), T('MEN, METERS', WHITE, 590, 46), '40c'),
]
# headlines that fit any week of the story (narrative): those of newspapers.json give it away from the first day
# ---- the owner's own pictures (release Images002, 25 December): twelve covers and four front pages, tools/exteriors/owner/. Drawn for a screen, so:
OWN = os.path.join(ROOT, 'tools/exteriors/owner')
def inks(im, paper=(226, 219, 200), black=(27, 25, 25), keep=0.74):
    """A screen picture as offset printing of 1974 gives it back: strong yellow, cyan and red drawn in to what the inks reach, white the paper's, black not quite black."""
    a = np.asarray(im.convert('RGB'), float) / 255; g = (a @ np.array([0.3, 0.55, 0.15]))[..., None]; c = a - g; sat = np.abs(c).max(-1, keepdims=True)
    cyan = np.clip(np.minimum(a[..., 1:2], a[..., 2:3]) - a[..., 0:1], 0, 1); k = keep * (1 - 0.38 * cyan) / (1 + 0.55 * np.clip(sat - 0.35, 0, 1)); g = g * (1 - 0.16 * np.clip(sat - 0.2, 0, 1)) * (1 - 0.18 * cyan)
    a = np.clip(g + c * k, 0, 1); p, b = np.array(paper) / 255, np.array(black) / 255
    return Image.fromarray(np.clip((b + a * (p - b)) * 255, 0, 255).astype('uint8'))
# where gray bars stand for text on the four pages, 1254 wide: x0, x1, y0, y1
COLS = {'front_ticker_egg': [(15, 181, 695, 1184), (1072, 1241, 697, 1176), (14, 397, 1194, 1254), (435, 816, 1194, 1254), (857, 1241, 1194, 1254)], 'front_tomes_debt': [(22, 382, 655, 1224), (853, 1233, 655, 1224), (414, 822, 1085, 1230)],
        'front_ticker_pigeon': [(750, 984, 748, 1220), (1010, 1246, 748, 1220)], 'front_dispatch_heat': [(8, 290, 583, 1234), (962, 1246, 583, 1234)]}
def front(name):
    """bars out, eight-point type in: nonsense in lower case, a paragraph now and then; wide measures in two columns"""
    im = Image.open(os.path.join(OWN, name + '.jpg')).convert('RGB'); d = ImageDraw.Draw(im)
    if name == 'front_tomes_debt': d.rectangle([20, 60, 1234, 240], fill=im.getpixel((640, 70))); word(im, 'The Gotham Tomes', 'serif', 34, 84, 1188, 130, (14, 12, 12)) # renamed by narrative, 30 December; the owner's picture says Manhattan
    white = tuple(int(v) for v in np.percentile(np.asarray(im).reshape(-1, 3), 92, axis=0)); r2 = np.random.default_rng(len(name)); F = font('text', 11)
    syl = 'an er on re he in ed nd ha at en es of or nt ea ti to it st io le is ou ar as de rt ve ro me co al la ma se ing ion ent'.split()
    for X0, X1, y0, y1 in COLS[name]:
        d.rectangle([X0, y0, X1, y1], fill=white); two = X1 - X0 > 260
        for x0, x1 in ([(X0 + 3, (X0 + X1) // 2 - 7), ((X0 + X1) // 2 + 7, X1 - 3)] if two else [(X0 + 2, X1 - 2)]):
            y, indent = y0 + 1.0, 0
            while y + 11 <= y1:
                x = x0 + indent; indent = 0; last = r2.random() < 0.09
                while True:
                    w = ''.join(r2.choice(syl) for _ in range(int(r2.integers(1, 4)))); wl = d.textlength(w, font=F)
                    if x + wl > x1: break
                    d.text((x, y), w, font=F, fill=(46, 44, 44)); x += wl + 3.6
                    if last and x > x0 + (x1 - x0) * 0.55: indent = 10; break
                y += 10.6
    return inks(im.resize((512, 512), Image.LANCZOS), paper=(213, 203, 178), black=(48, 46, 44), keep=0.8)
def renamed(name, im): # titles changed by narrative on 30 December: the old lettering covered in the picture's own ground, the new set in ours
    d = ImageDraw.Draw(im)
    if name == 'stargazer': g = im.getpixel((6, 300)); d.rectangle([0, 0, 640, 234], fill=g); word(im, 'SATURN DID IT', 'black', 14, 14, 612, 142, (252, 243, 190)); word(im, 'THIS MONTH TOO', 'sans', 14, 176, 612, 46, (255, 205, 0))
    if name == 'ballpark': d.rectangle([0, 0, 640, 156], fill=(254, 254, 254)); word(im, 'BALLPARK', 'black', 10, 10, 620, 88, (0, 80, 28)); word(im, 'FIGURE', 'black', 170, 106, 300, 44, (0, 80, 28))
    return im
def own(name):
    im = inks(renamed(name, Image.open(os.path.join(OWN, f'cover_{name}.jpg')).convert('RGB'))).resize((512, 680), Image.LANCZOS); a = np.asarray(im, float); y, x = np.mgrid[0:680, 0:512]; a *= (1 - 0.2 * np.exp(-x / 9.0) - 0.10 * (np.abs(x - 26) < 2))[..., None]
    return Image.fromarray(np.clip(a, 0, 255).astype('uint8')).resize((256, 340), Image.LANCZOS)
for i, n in {0: 'gotham_nights', 8: 'counter_stool', 9: 'screen_whispers', 11: 'cornice', 1: 'manhattan_now', 2: 'ballpark', 3: 'good_hearth', 4: 'speed_spark', 5: 'tele_week', 6: 'casebook_detective', 7: 'shop_bench', 13: 'stargazer', 14: 'rod_creel', 16: 'prize_fight', 19: 'nest_egg', 21: 'gloss'}.items(): covers[i] = own(n)
pages = [front('front_ticker_egg'), front('front_tomes_debt'), front('front_ticker_pigeon'), front('front_dispatch_heat')]
for i, p in enumerate(pages): img.paste(p, (i * 512, 0))
for i, p in enumerate(covers): img.paste(p, ((i % 8) * 256, 1024 + (i // 8) * 340))
# bills: 288 x 448, two inks on cheap stock, creased, rained on, one corner lost to the next man's paste
def bill(paper, rows, art=None):
    im = Image.new('RGB', (288, 448), paper); d = ImageDraw.Draw(im)
    if art: art(im, d)
    for t, k, y, h, col in rows: word(im, t, k, 16, y, min(256, 40 * len(t) + 30), h, col)
    a = np.asarray(im, float); y, x = np.mgrid[0:448, 0:288]; n = np.asarray(Image.fromarray(rng.integers(0, 255, (18, 12), dtype='uint8')).resize((288, 448), Image.BICUBIC), float) / 255
    a *= (0.80 + 0.26 * n)[..., None]; a = a * 0.86 + np.array([150, 138, 112]) * 0.14
    for c in (rng.integers(60, 220), rng.integers(230, 400)): a *= (1 - 0.22 * np.exp(-np.abs((y - c) + 0.05 * (x - 144)) / 2.0))[..., None]
    run = np.exp(-((x - rng.integers(40, 250)) / 14.0) ** 2) * np.clip((y - 120) / 330, 0, 1); a *= (1 - 0.35 * run)[..., None]; return Image.fromarray(np.clip(a, 0, 255).astype('uint8'))
def two(im, d): # a pair of gloves on their laces
    for x, f in ((44, 1), (156, -1)): d.ellipse([x, 170, x + 88, 268], fill=(160, 34, 28)); d.ellipse([x + (58 if f > 0 else -10), 206, x + (98 if f > 0 else 30), 262], fill=(130, 26, 22)); d.rectangle([x + 14, 254, x + 74, 298], fill=(190, 60, 44)); d.line([x + 44, 172, 144, 146], fill=(40, 34, 30), width=5)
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
# candy on the counter: box lids (160 x 96), a cigar box's (192 x 64), wrappers (96 x 32). Names and colors: content/brands.json (narrative, 25 December)
SWEETS = [('JAW DUTY', '10c', (214, 172, 44), (30, 28, 26), 'slant'), ('LIFE SENTENCE', '10c', (214, 210, 198), (34, 44, 84), 'sans'), ('REMORSE', '15c', (30, 62, 44), (222, 210, 176), 'serif'), ('SNORTERS', '15c', (200, 92, 36), (226, 220, 204), 'black')]
def used(im): a = np.asarray(im, float); y, x = np.mgrid[0:im.size[1], 0:im.size[0]]; return Image.fromarray(np.clip(a * (0.9 + 0.1 * np.sin(x * 0.11 + y * 0.05))[..., None] * 0.93 + 8, 0, 255).astype('uint8'))
for i, (name, cost, paper, ink, face) in enumerate(SWEETS):
    im = Image.new('RGB', (320, 192), paper); d = ImageDraw.Draw(im)
    if i == 1: [d.rectangle([x, 0, x + 5, 191], fill=ink) for x in list(range(4, 44, 14)) + list(range(276, 316, 14))]
    else: d.rectangle([8, 8, 311, 183], outline=ink, width=5)
    if i == 1: word(im, 'LIFE', face, 60, 26, 200, 56, ink); word(im, 'SENTENCE', face, 60, 92, 200, 44, ink)
    else: word(im, name, face, 26, 44, 268, 66, ink)
    word(im, {0: 'CHEWING GUM', 1: 'MINTS', 2: 'MILK CHOCOLATE', 3: 'CARAMEL & PEANUTS'}[i], 'sans', 60, 148, 150, 20, ink); word(im, cost.replace('c', '\u00a2'), 'sans', 236, 142, 50, 30, ink)
    img.paste(used(im.resize((160, 96), Image.LANCZOS)), (1728 + (i % 2) * 160, 704 + (i // 2) * 96))
    w = Image.new('RGB', (192, 64), paper); d = ImageDraw.Draw(w)
    if i == 1: [d.rectangle([x, 0, x + 3, 63], fill=ink) for x in (4, 12, 20, 168, 176, 184)]
    word(w, name, face, 28, 16, 136, 32, ink); d.rectangle([0, 0, 5, 63], fill=tuple(int(v * 0.8) for v in paper)); d.rectangle([186, 0, 191, 63], fill=tuple(int(v * 0.8) for v in paper)); img.paste(used(w.resize((96, 32), Image.LANCZOS)), (1728 + (i % 2) * 96, 960 + (i // 2) * 32))
c = Image.new('RGB', (384, 128), (92, 26, 24)); d = ImageDraw.Draw(c); d.rectangle([7, 7, 376, 120], outline=(196, 158, 84), width=4); d.rectangle([13, 13, 370, 114], outline=(196, 158, 84), width=1); word(c, 'UNANIMOUS', 'serif', 44, 26, 296, 46, (204, 166, 92)); word(c, 'CIGARS  3 FOR 25\u00a2', 'sans', 98, 86, 190, 18, (204, 166, 92)); img.paste(used(c.resize((192, 64), Image.LANCZOS)), (1728, 896))
out = os.path.join(ROOT, 'public/textures/exteriors/signs/papers.png'); img.save(out, optimize=True); print('papers atlas', out)
