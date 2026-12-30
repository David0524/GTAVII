"""The fruit stand's boards, crate labels and price cards, drawn under the heaps of produceArt.py: its 2048 x 1024 sheets become 2048 x 2048.
  python3 -I tools/streets/standArt.py <folder with produce_color.png and produce_normal.png>   ->  stand_color.png, stand_normal.png
Rows below 1024 (produceKit.ts ART): 16 crate boards of 512 x 80 at 1024; 14 labels of 292 x 200 at 1344; 20 cards of 204 x 140 at 1744. 1101 px a meter.
Labels: pictures and plain words of the trade; growers' names only from content/brands.json. Every card is lettered stroke by stroke, each in its own hand."""
import sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
D = sys.argv[1]; rng = np.random.default_rng(547); OUT = Image.new('RGB', (2048, 2048)); OUT.paste(Image.open(f'{D}/produce_color.png').convert('RGB'), (0, 0)); NRM = np.zeros((2048, 2048, 3)); NRM[..., 2] = 1; NRM[:1024] = np.asarray(Image.open(f'{D}/produce_normal.png').convert('RGB'), float) / 127.5 - 1
def noise(h, w, sy, sx):
    g = rng.normal(size=(h // sy + 3, w // sx + 3)); a = np.asarray(Image.fromarray(g).resize((w + 2 * sx, h + 2 * sy), Image.BICUBIC)); return a[sy:sy + h, sx:sx + w]
smooth = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
def put(rgb, x, y, height=None, depth=1.0):
    h, w = rgb.shape[:2]; enc = np.where(rgb <= .0031308, rgb * 12.92, 1.055 * np.maximum(rgb, 1e-6) ** (1 / 2.4) - .055); OUT.paste(Image.fromarray((np.clip(enc, 0, 1) * 255 + .5).astype(np.uint8)), (x, y))
    if height is not None: gx, gy = np.gradient(height, axis=1) * depth, -np.gradient(height, axis=0) * depth; n = np.stack([-gx, -gy, np.ones((h, w))], -1); NRM[y:y + h, x:x + w] = n / np.linalg.norm(n, axis=-1, keepdims=True)
# ---- boards: peeled or band-sawn pine and poplar, a quarter inch thick: fuzz, saw marks, a knot, splits from the ends, two wire staples at each end with their rust, dirt from the truck
for i in range(16):
    h, w = 80, 512; yy, xx = np.mgrid[0:h, 0:w]; bend = 7 * np.sin(xx / w * rng.uniform(2, 5) + rng.uniform(0, 6)) + 4 * noise(h, w, 80, 90); ring = np.sin((yy + bend) * rng.uniform(.35, .75) + 2.2 * noise(h, w, 14, 160)); fuzz = noise(h, w, 2, 26); fine = rng.normal(size=(h, w))
    saw = np.sin((xx + yy * rng.uniform(-.25, .25)) * rng.uniform(.5, .8) + noise(h, w, 80, 30) * 2) * smooth(-.6, .8, noise(h, w, 30, 120)); H = .5 * fuzz + .3 * ring + .5 * saw + .18 * fine
    tone = rng.choice(3, p=[.5, .3, .2]); base = np.array([(.40, .285, .165), (.34, .25, .155), (.30, .25, .185)][tone]) * rng.uniform(.82, 1.12); c = base * (1 + .11 * fuzz + .10 * ring + .06 * saw + .05 * fine)[..., None]
    if rng.random() < .55: # a knot
        kx, ky, r = rng.uniform(60, 450), rng.uniform(14, 66), rng.uniform(5, 10); d = np.hypot((xx - kx) / 1.7, yy - ky); c *= (1 - .62 * smooth(r, r * .55, d) - .22 * smooth(r * 2.4, r, d))[..., None]; H += 1.2 * np.sin(d * .9) * np.exp(-d / (r * 1.6))
    for side in (0, 1): # splits from the ends, staples
        for _ in range(rng.integers(0, 3)):
            y0, l = rng.uniform(8, 72), rng.uniform(30, 130); t = (xx if not side else w - 1 - xx) / l; m = np.exp(-((yy - y0 - 3 * np.sin(t * 3) - bend * .4 + bend[int(y0), 0 if not side else -1] * .4) / (1.25 * np.clip(1 - t, .05, 1))) ** 2) * (t < 1); c *= (1 - .85 * m)[..., None]; H -= 4 * m
        for y0 in (20 + rng.uniform(-5, 5), 60 + rng.uniform(-5, 5)):
            x0 = 11 + rng.uniform(-3, 3); x0 = x0 if not side else w - x0; m = smooth(1.5, .7, np.abs(xx - x0 - (yy - y0) * rng.uniform(-.15, .15))) * (np.abs(yy - y0) < 6.5); run = np.exp(-((xx - x0) / 3.2) ** 2) * smooth(-7, 0, yy - y0) * np.exp(-np.maximum(0, yy - y0) / 15); c = c * (1 - .45 * run)[..., None] + np.array([.10, .035, .012]) * (.45 * run)[..., None]; c = c * (1 - m)[..., None] + np.array([.2, .185, .17]) * m[..., None]; H += 2.5 * m
    dirt = smooth(.2, 1.7, noise(h, w, 26, 70)) * .45 + .3 * smooth(62, 80, yy) * (.6 + .4 * noise(h, w, 10, 40)); c *= (1 - np.clip(dirt, 0, .8))[..., None]
    if rng.random() < .3: wet = smooth(.5, 1.1, noise(h, w, 40, 60)); c *= (1 - .3 * wet)[..., None] # juice, soaked in
    chew = 2.2 + 1.8 * noise(h, w, 80, 9); c *= (1 - .8 * np.maximum(smooth(chew, chew - 1.6, yy), smooth(h - 1 - chew, h - chew + .6, yy)))[..., None]; put(np.clip(c, .004, .8), (i % 4) * 512, 1024 + (i // 4) * 80, H, .34)
# ---- labels: stone lithographs in four or five flat inks, varnish gone yellow, scuffed, one corner torn away to the wood
FONT = {k: next(p for p in ps if os.path.exists(p)) for k, ps in {'serif': ['/usr/share/fonts/truetype/crosextra/Caladea-BoldItalic.ttf', '/usr/share/fonts/truetype/freefont/FreeSerifBoldItalic.ttf'], 'block': ['/usr/share/fonts/truetype/crosextra/Carlito-Bold.ttf', '/usr/share/fonts/truetype/freefont/FreeSansBold.ttf'], 'round': ['/usr/share/fonts/truetype/crosextra/Caladea-Bold.ttf', '/usr/share/fonts/truetype/freefont/FreeSerifBold.ttf']}.items()}
def arched(im, text, k, x0, x1, y, h, ink, edge, rise): # packing-house lettering on a curve, outlined and dropped
    f = ImageFont.truetype(FONT[k], 200); b = f.getbbox(text); m = Image.new('L', (b[2] - b[0] + 24, b[3] - b[1] + 24)); ImageDraw.Draw(m).text((12 - b[0], 12 - b[1]), text, font=f, fill=255); m = m.resize((int(x1 - x0), int(h)), Image.LANCZOS); a = np.asarray(m, float) / 255; W, H = im.size; L = np.zeros((H, W))
    for i in range(a.shape[1]):
        t = i / a.shape[1] * 2 - 1; o = int(y + rise * t * t); L[o:o + a.shape[0], int(x0) + i] = a[:, i][:max(0, H - o)]
    M = Image.fromarray((L * 255).astype('uint8')); fat = M.filter(ImageFilter.MaxFilter(7)); sh = Image.new('L', im.size); sh.paste(fat, (5, 5)); im.paste(edge, (0, 0), sh); im.paste(edge, (0, 0), fat); im.paste(ink, (0, 0), M)
def ball(d, x, y, r, c, leaf=True):
    d.ellipse([x - r, y - r, x + r, y + r], fill=tuple(int(v * .62) for v in c)); d.ellipse([x - r * .95, y - r * .97, x + r * .82, y + r * .8], fill=c); d.ellipse([x - r * .55, y - r * .62, x - r * .1, y - r * .2], fill=tuple(min(255, int(v * 1.0 + 60)) for v in c))
    if leaf: d.polygon([(x, y - r * .9), (x + r * .5, y - r * 1.55), (x + r * 1.15, y - r * 1.25), (x + r * .55, y - r * .85)], fill=(44, 92, 44))
def rows(d, y0, c, dark, W=584): # a valley of orchard rows under hills
    d.polygon([(0, y0), (110, y0 - 60), (210, y0 - 20), (330, y0 - 84), (460, y0 - 24), (W, y0 - 66), (W, 400), (0, 400)], fill=dark); d.rectangle([0, y0 + 14, W, 400], fill=c)
    for i in range(-9, 10): d.line([(W / 2 + i * 22, y0 + 14), (W / 2 + i * 150, 400)], fill=dark, width=9)
BL, NV, CR, RD, GR, OR, YE, BK = (44, 98, 150), (24, 40, 84), (238, 226, 194), (176, 38, 30), (34, 82, 48), (226, 120, 26), (236, 190, 60), (24, 22, 24)
def lab_orange(d): d.rectangle([0, 0, 584, 400], fill=BL); rows(d, 210, (90, 140, 60), (40, 70, 92)); [ball(d, x, y, r, OR) for x, y, r in ((292, 292, 84), (160, 322, 66), (426, 322, 66))]
def lab_lemon(d): d.rectangle([0, 0, 584, 400], fill=NV); d.ellipse([92, 70, 492, 470], fill=YE); d.ellipse([112, 90, 472, 450], fill=NV); [d.ellipse([x - 78, y - 50, x + 78, y + 50], fill=YE) or d.polygon([(x + 66, y - 18), (x + 102, y), (x + 66, y + 18)], fill=YE) or d.ellipse([x - 48, y - 36, x - 4, y - 12], fill=(250, 226, 140)) for x, y in ((220, 262), (360, 296))]
def lab_peach(d): d.rectangle([0, 0, 584, 400], fill=(142, 178, 178)); [d.pieslice([-200, -40, 784, 800], a, a + 9, fill=(206, 206, 176)) for a in range(180, 360, 18)]; [ball(d, x, y, r, (222, 128, 76)) for x, y, r in ((214, 284, 82), (376, 294, 88))]
def lab_apple(d): d.rectangle([0, 0, 584, 400], fill=BK); d.ellipse([142, 90, 442, 390], fill=(74, 24, 24)); [ball(d, x, y, r, RD) for x, y, r in ((256, 262, 92), (344, 262, 92), (300, 280, 80))]
def lab_lettuce(d): d.rectangle([0, 0, 584, 400], fill=RD); d.rectangle([0, 230, 584, 400], fill=(120, 24, 22)); [d.ellipse([292 + 105 * np.cos(a) - 70, 262 + 70 * np.sin(a) - 60, 292 + 105 * np.cos(a) + 70, 262 + 70 * np.sin(a) + 60], fill=(60 + int(24 * (i % 2)), 120 + 18 * (i % 3), 50)) for i, a in enumerate(np.linspace(0, 6.28, 12))]; d.ellipse([212, 192, 372, 342], fill=(150, 184, 92)); d.arc([232, 202, 352, 382], 190, 350, fill=(196, 214, 140), width=8)
def lab_tomato(d): d.rectangle([0, 0, 584, 400], fill=YE); d.rectangle([24, 24, 560, 376], fill=GR); [ball(d, x, y, r, (206, 44, 28)) for x, y, r in ((190, 290, 62), (292, 262, 74), (398, 290, 62))]
def lab_potato(d): d.rectangle([0, 0, 584, 400], fill=CR); rows(d, 240, (150, 108, 60), (92, 62, 40)); [d.ellipse([x - 74, y - 46, x + 74, y + 46], fill=(172, 126, 74)) or d.ellipse([x - 50, y - 34, x + 8, y - 6], fill=(204, 162, 106)) for x, y in ((206, 306), (376, 300), (292, 334))]
L = [(lab_orange, 'ORANGES', 'serif', YE, NV, 'CALIFORNIA VALENCIAS'), (lab_lemon, 'LEMONS', 'round', CR, BK, '300 COUNT'), (lab_peach, 'PEACHES', 'serif', RD, CR, 'TREE RIPE'), (lab_apple, 'APPLES', 'round', YE, BK, 'NEW YORK STATE'), (lab_lettuce, 'LETTUCE', 'block', CR, BK, 'ICED AND PACKED'), (lab_tomato, 'TOMATOES', 'block', CR, BK, 'JERSEY'), (lab_potato, 'POTATOES', 'round', NV, CR, 'U.S. NO. 1')]
for i in range(14):
    fn, title, face, ink, edge, small = L[i % 7]; im = Image.new('RGB', (584, 400)); d = ImageDraw.Draw(im); fn(d); arched(im, title, face, 40, 544, 22 if i % 7 != 6 else 30, 104, ink, edge, 26 if face != 'block' else 0); d = ImageDraw.Draw(im); f = ImageFont.truetype(FONT['block'], 34); w = d.textlength(small, font=f); d.rectangle([292 - w / 2 - 14, 352, 292 + w / 2 + 14, 394], fill=edge); d.text((292 - w / 2, 355), small, font=f, fill=ink if ink != edge else CR)
    d.rectangle([0, 0, 583, 399], outline=edge, width=7); a = np.asarray(im.resize((292, 200), Image.LANCZOS), float) / 255; a = np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4); h, w = 200, 292; yy, xx = np.mgrid[0:h, 0:w]
    g = a.mean(-1, keepdims=True); a = (g + (a - g) * rng.uniform(.62, .86)) * np.array([.86, .80, .66]) + .012; fade = 1 + .10 * noise(h, w, 50, 60); crease = np.exp(-np.abs(yy - rng.uniform(40, 160) - .1 * (xx - 146) - 3 * noise(h, w, 200, 40)) / 1.1); scuff = smooth(1.35, 2.1, noise(h, w, 5, 9)) * smooth(-.4, 1, noise(h, w, 50, 70))
    a *= fade[..., None]; a += (np.array([.45, .41, .33]) - a) * np.clip(.55 * crease + .8 * scuff, 0, 1)[..., None]; bare = OUT.crop((0, 1024 + (i % 4) * 80, 292, 1104 + (i % 4) * 80)).resize((292, 200)); b = np.asarray(bare, float) / 255; b = np.where(b <= .04045, b / 12.92, ((b + .055) / 1.055) ** 2.4)
    cx, cy = (0, w)[int(rng.integers(2))], (0, h)[int(rng.integers(2))]; r = rng.uniform(26, 92) if i % 7 % 3 or i > 6 else 0; e = np.hypot(xx - cx, (yy - cy) * 1.25) - r - 9 * noise(h, w, 9, 9) - 5 * noise(h, w, 4, 4); torn = smooth(1.5, -1.5, e)[..., None] if r else np.zeros((h, w, 1)); rim = (np.exp(-((e - 3) / 2.2) ** 2) * (r > 0))[..., None]
    a = a * (1 - .8 * rim) + .52 * np.array([1, .94, .8]) * .8 * rim; a = a * (1 - torn) + b * torn; dirt = np.clip(.22 * smooth(.3, 1.6, noise(h, w, 30, 40)) + .25 * smooth(h - 40, h, yy), 0, 1)[..., None]; put(np.clip(a * (1 - dirt), .003, .75), (i % 7) * 292, 1344 + (i // 7) * 200, .4 * noise(h, w, 18, 24) + 1.6 * crease - 1.2 * torn[..., 0], .22)
# ---- price cards. Letters as strokes on a 1 x 2 field; curves are drawn through their points
G = {'D': [[(0, 0), (0, 2)], [(0, 2), (.7, 1.8), (.95, 1.0), (.7, .15), (0, 0)]], 'A': [[(0, 0), (.5, 2), (1, 0)], [(.2, .75), (.8, .75)]], 'B': [[(0, 0), (0, 2)], [(0, 2), (.8, 1.85), (.75, 1.15), (0, 1.05), (.95, .85), (.9, .1), (0, 0)]], 'C': [[(.95, 1.7), (.5, 2), (.05, 1.4), (.05, .5), (.5, 0), (.95, .3)]], 'E': [[(.9, 2), (0, 2), (0, 0), (.95, 0)], [(0, 1.05), (.7, 1.05)]], 'F': [[(.9, 2), (0, 2), (0, 0)], [(0, 1.05), (.7, 1.05)]], 'G': [[(.95, 1.7), (.5, 2), (.05, 1.4), (.05, .5), (.5, 0), (.95, .3), (.95, .9), (.55, .9)]], 'H': [[(0, 0), (0, 2)], [(1, 0), (1, 2)], [(0, 1), (1, 1)]], 'I': [[(.5, 0), (.5, 2)]], 'J': [[(.8, 2), (.8, .5), (.45, 0), (.05, .4)]], 'L': [[(.05, 2), (.05, 0), (.9, 0)]], 'M': [[(0, 0), (.1, 2), (.5, .8), (.9, 2), (1, 0)]], 'N': [[(0, 0), (0, 2), (1, 0), (1, 2)]], 'O': [[(.5, 2), (.05, 1.45), (.05, .5), (.5, 0), (.95, .5), (.95, 1.45), (.5, 2)]], 'P': [[(0, 0), (0, 2)], [(0, 2), (.9, 1.85), (.85, 1.1), (0, .95)]], 'R': [[(0, 0), (0, 2)], [(0, 2), (.9, 1.85), (.85, 1.1), (0, .95), (1, 0)]], 'S': [[(.9, 1.7), (.5, 2), (.08, 1.6), (.5, 1.05), (.92, .5), (.5, 0), (.05, .3)]], 'T': [[(0, 2), (1, 2)], [(.5, 2), (.5, 0)]], 'U': [[(0, 2), (.05, .4), (.5, 0), (.95, .4), (1, 2)]], 'W': [[(0, 2), (.25, 0), (.5, 1.3), (.75, 0), (1, 2)]], 'Y': [[(0, 2), (.5, 1), (1, 2)], [(.5, 1), (.45, 0)]],
     '1': [[(.25, 1.6), (.55, 2), (.5, 0)]], '2': [[(.05, 1.55), (.5, 2), (.92, 1.5), (.5, .7), (0, 0), (1, .05)]], '3': [[(.05, 1.8), (.55, 2), (.85, 1.55), (.35, 1.1), (.95, .6), (.5, 0), (0, .25)]], '4': [[(.65, 2), (0, .7), (1, .72)], [(.72, 1.25), (.7, 0)]], '5': [[(.9, 2), (.15, 1.95), (.1, 1.15), (.6, 1.25), (.95, .6), (.5, 0), (0, .2)]], '6': [[(.8, 1.95), (.25, 1.4), (.03, .5), (.5, 0), (.95, .5), (.5, 1), (.08, .6)]], '8': [[(.5, 1.08), (.1, 1.55), (.5, 2), (.88, 1.55), (.5, 1.08), (.03, .5), (.5, 0), (.97, .5), (.5, 1.08)]], '9': [[(.92, 1.45), (.45, 1.05), (.05, 1.5), (.5, 2), (.92, 1.45), (.75, .6), (.4, 0)]], 'c': [[(.95, 1.35), (.5, 1.55), (.08, .95), (.5, .4), (.95, .6)], [(.62, 1.95), (.4, 0)]], ' ': []}
SHARP = set('AEFHILMNTWY14')
def curve(p, sharp):
    p = np.array(p, float)
    if sharp or len(p) < 3: return np.concatenate([np.linspace(a, b, 14) for a, b in zip(p[:-1], p[1:])])
    q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); t = np.linspace(0, 1, 14)[:, None]; return np.concatenate([.5 * (2 * q[i] + (q[i + 1] - q[i - 1]) * t + (2 * q[i - 1] - 5 * q[i] + 4 * q[i + 1] - q[i + 2]) * t ** 2 + (3 * q[i] - q[i - 1] - 3 * q[i + 1] + q[i + 2]) * t ** 3) for i in range(1, len(q) - 2)])
def write(d, text, x, y, w, h, ink, hand): # y is the foot of the line
    slant, wide, shake, pen, climb = hand; n = len(text); s = w / max(1, n); cw = min(s * .74, h * .62) * wide
    for i, ch in enumerate(text):
        k = 1 + rng.normal(0, .06); dx, dy = rng.normal(0, .035 * h), rng.normal(0, .035 * h) + climb * i * s
        for st in G[ch]:
            p = curve([(a + rng.normal(0, shake), b + rng.normal(0, shake * 1.5)) for a, b in st], ch in SHARP); last = None; press = rng.uniform(.85, 1.15)
            for j, (a, b) in enumerate(p):
                X, Y = x + i * s + dx + a * cw * k + b * h * .5 * slant, y - dy - b * h * .5 * k; r = pen * press * (1.12 - .3 * j / len(p)) * (1 + .1 * np.sin(j * .8)); d.ellipse([X - r, Y - r, X + r, Y + r], fill=ink)
                if last: d.line([last, (X, Y)], fill=ink, width=max(1, int(2 * r)))
                last = (X, Y)
RED, BLUE, BLACK, GREEN = (168, 28, 24), (30, 44, 110), (26, 24, 26), (22, 84, 48)
CARDS = [('ORANGES', '29c', 'LB'), ('APPLES', '39c', 'LB'), ('JERSEY', '35c', 'LB'), ('CORN', '3 FOR 25c', ''), ('', '15c', 'LB'), ('RIPE', '45c', 'LB'), ('', '25c', 'HEAD'), ('LEMONS', '6 FOR 49c', ''), ('ONIONS', '19c', ''), ('PLUMS', '55c', 'LB'), ('CABBAGE', '15c', 'LB'), ('', '29c', 'LB'),
         ('SWEET', '29c', ''), ('', '39c', 'LB'), ('TOMATOES', '35c', ''), ('FRESH', '3 FOR 25c', ''), ('POTATOES', '15c', 'LB'), ('SWEET', '45c', ''), ('LETTUCE', '25c', ''), ('', '49c', '')]
for i, (top, cost, unit) in enumerate(CARDS):
    W, H = 612, 420; tone = [(196, 170, 122), (214, 206, 186), (186, 158, 108), (222, 214, 160)][int(rng.choice(4, p=[.42, .3, .18, .1]))]; im = Image.new('RGB', (W, H), tone); d = ImageDraw.Draw(im); a, b = [(RED, BLACK), (BLACK, BLACK), (BLUE, RED), (RED, RED), (GREEN, RED), (BLACK, RED)][int(rng.integers(6))]
    hand = (rng.uniform(-.06, .34), rng.uniform(.85, 1.25), rng.uniform(.02, .055), rng.uniform(7, 14), rng.uniform(-.02, .05)); y = 392 - rng.uniform(0, 14); big = 250 if top else 300; uw = 120 if unit else 0
    if top: write(d, top, 34 + rng.uniform(0, 20), 122, min(540, 78 * len(top)), 84, b, (hand[0], hand[1], hand[2], hand[3] * .62, hand[4] * .5)); y -= 6
    write(d, cost, 30 + rng.uniform(0, 16), y, W - 70 - uw, big if len(cost) < 5 else 150, a, (hand[0], hand[1], hand[2], hand[3] * (1.35 if len(cost) < 5 else .85), hand[4]))
    if unit: write(d, unit, W - uw - 26, y - 4, uw, 84, b, (hand[0], 1, hand[2], hand[3] * .6, 0))
    if rng.random() < .3: d.line([(40, 398), (rng.uniform(420, 580), 398 + rng.uniform(-10, 6))], fill=a, width=9)
    a = np.asarray(im.resize((204, 140), Image.LANCZOS), float) / 255; a = np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4); h, w = 140, 204; yy, xx = np.mgrid[0:h, 0:w]; flute = np.sin(xx * 1.15) if tone[2] < 125 else 0 * xx; nib = 1 + .06 * noise(h, w, 2, 2) + .07 * noise(h, w, 30, 40) + .035 * flute
    edge = smooth(5 + 2 * noise(h, w, 7, 7), 0, np.minimum(np.minimum(xx, w - 1 - xx), np.minimum(yy, h - 1 - yy))); wet = smooth(1.0, 1.7, noise(h, w, 30, 40)); put(np.clip(a * .84 * nib[..., None] * (1 - .35 * edge - .2 * wet)[..., None] * np.array([1, .97, .92]), .004, .7), (i % 10) * 204, 1744 + (i // 10) * 140, .25 * flute + .5 * noise(h, w, 24, 30), .16)
OUT.save(f'{D}/stand_color.png'); Image.fromarray(((NRM * .5 + .5) * 255 + .5).astype(np.uint8)).save(f'{D}/stand_normal.png')
