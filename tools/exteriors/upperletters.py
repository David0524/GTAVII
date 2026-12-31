"""Gold leaf on upstairs windows (2048x1024 RGBA). Upper half: 32 firms, 8 a row, 256x128 (names: content/brands.json and narrative's content/signs_walls.json; font
DejaVu, free to embed). Lower half: the user's own artwork of release Images002, 4 a row, 512x256, its green keyed out. Leaf is laid behind the glass: flakes are lost, the
dark outline stays. No real businesses.
  python3 -I tools/exteriors/upperletters.py <folder with gold_*.png> -> public/textures/exteriors/signs/upperletters.png (then atlasKtx2.ts)"""
import os, random, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
F = '/usr/share/fonts/truetype/dejavu/'
ENTRIES = [('FELD FROCKS', 'DRESSES · 9TH FLOOR'), ('RIVKIN', 'BUTTONS & TRIMS'), ('HALPERN', 'PLEATING · STITCHING'),
           ('PINSKY BROS.', 'NOTIONS · WHOLESALE'), ('KAPLOWITZ', 'HANGERS'), ('SILVERGLASS', 'LUGGAGE'),
           ('ARDITO NOVELTY CO.', 'JOBBERS'), ('LUDWICK', 'OPTICIANS'),
           ('SABLEMAN & ERMINSKY', 'FURRIERS'), ('N. TANZHAUS', 'MFG. FURRIER'), ('NUSSKERN & HERBST', 'FURS'), ('WINTERFELDT & BRO.', 'CLOAKS & SUITS'),
           ('PERFECTLY FINE PLEATING', 'ALL FLOORS'), ('S. GUTMACHER & CO.', 'WAISTS · DRESSES'), ('THE WIDE MARGIN PRESS', 'JOB PRINTING'), ('KONRAD OBERHAUPT', 'PRINTERS'),
           ('TULIP & LACE CO.', "LADIES' UNDERWEAR"), ('BIBERKOPF & NERTZ', 'FURRIERS'), ('HALFPENCE & TUPPENCE', 'BUTTONS · BUCKLES'), ('HIGHER GROUND', 'SUSPENDERS · BELTS'),
           ('TWEEDY & FLAHERTY', 'WOOLENS'), ('C. ANISETTE', 'MFG. FUR'), ('OTTO HUNDERTMARK', "LADIES' DRESSES"), ('SILBERFADEN & NAHT', 'SUITS & COATS'),
           ('FOUR RIVERS TRADING', 'COMMISSION MERCHANTS'), ('STRAIGHT EDGE', 'STITCHING & PLEATING'), ('A. GLASAUGE', 'GLASS EYES'), ('H. M. ROCKABILT', 'SILVERSMITH'),
           ('PHOTO AUGENBLICK', 'PORTRAITS'), ('SHEENOCHROME CO.', 'LITHOGRAPHERS'), ('SAUMWEBER BROS.', 'HEMSTITCHING'), ('MARDER & ILTIS', 'FURS & SKINS')]
assert len(ENTRIES) == 32
rnd = random.Random(1974)
img = Image.new('RGBA', (2048, 1024), (0, 0, 0, 0))
def fit(text, n, w, s):
    while s > 10 and ImageFont.truetype(F + n, s).getbbox(text)[2] > w: s -= 2
    return ImageFont.truetype(F + n, s)
for i, (name, trade) in enumerate(ENTRIES):
    t = Image.new('RGBA', (512, 256), (0, 0, 0, 0)); d = ImageDraw.Draw(t)
    for text, n, y, s in [(name, 'DejaVuSerif-Bold.ttf', 40, 96), (trade, 'DejaVuSans-Bold.ttf', 160, 44)]:
        f = fit(text, n, 470, s); w = f.getbbox(text)[2]
        d.text(((512 - w) / 2, y + rnd.randint(-3, 3)), text, font=f, fill=(214, 168, 70, 255), stroke_width=4, stroke_fill=(30, 18, 8, 255))
    px = t.load()
    for _ in range(3500):  # worn leaf
        a, b = rnd.randrange(512), rnd.randrange(256); r, g, bb, al = px[a, b]
        if al: px[a, b] = (r, g, bb, int(al * 0.3))
    img.alpha_composite(t.resize((256, 128), Image.LANCZOS), ((i % 8) * 256, (i // 8) * 128))
GOLD = ['furs_remodeled', 'buttons', 'patterns', 'furriers_supplies', 'artificial_flowers', 'dentist', 'novelties', 'dance_studio']  # the kit's order (wallArt.ts): 32 to 39
rng = np.random.default_rng(1974)
def noise(cx, cy): return np.asarray(Image.fromarray((rng.random((256 // cy + 2, 512 // cx + 2)) * 255).astype('uint8')).resize((512, 256), Image.BICUBIC), float) / 255
for i, name in enumerate(GOLD):
    a = np.asarray(Image.open(os.path.join(sys.argv[1], f'gold_{name}.png')).convert('RGB').resize((1024, 512), Image.LANCZOS), float) / 255
    # gold has more red than green has; the black edge has neither: what is neither gold nor black is the key
    r, g, b = a[..., 0], a[..., 1], a[..., 2]; leaf = np.clip((r - .55) / .25, 0, 1); dark = np.clip((.30 - np.max(a, 2)) / .12, 0, 1); al = np.maximum(leaf, dark)
    grow = np.asarray(Image.fromarray((leaf * 255).astype('uint8')).filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(.8)), float) / 255; al = np.maximum(al * (grow > .02), grow)
    v = .82 + .3 * (g / np.maximum(r, .3)); rgb = np.array([.78, .57, .22]) * v[..., None] * leaf[..., None] + np.array([.075, .05, .03]) * (1 - leaf)[..., None]
    t = np.asarray(Image.fromarray((np.dstack([rgb, al]).clip(0, 1) * 255).astype('uint8'), 'RGBA').resize((512, 256), Image.LANCZOS), float) / 255
    n = noise(9, 9) * .6 + noise(2, 2) * .4; big = noise(110, 80); lost = np.clip((n - (.80 - .14 * big)) / .05, 0, 1); t[..., 3] *= 1 - .8 * lost; t[..., :3] *= (.9 + .2 * noise(40, 14))[..., None]
    img.paste(Image.fromarray((t.clip(0, 1) * 255).astype('uint8'), 'RGBA'), ((i % 4) * 512, 512 + (i // 4) * 256))
out = os.path.join(os.path.dirname(__file__), '../../public/textures/exteriors/signs/upperletters.png'); img.save(out); print(out)
