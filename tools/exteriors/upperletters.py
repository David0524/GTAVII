"""Upper-floor window lettering atlas (1024x1024 RGBA: 4 columns x 8 rows of 256x128, 32 firms so no name comes back within a view), gold leaf with a dark
outline, the loft trades of the garment and novelty blocks. Names are the game's ORIGINAL firms (content/brands.json and
narrative's content/signs_walls.json): no real businesses. Font: DejaVu Serif/Sans Bold (free to embed).
  python3 -I tools/exteriors/upperletters.py -> public/textures/exteriors/signs/upperletters.png"""
import os, random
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
           ('PHOTO AUGENBLICK', 'PORTRAITS'), ('CHROMOGLOSS CO.', 'LITHOGRAPHERS'), ('SAUMWEBER BROS.', 'HEMSTITCHING'), ('MARDER & ILTIS', 'FURS & SKINS')]
assert len(ENTRIES) == 32
rnd = random.Random(1974)
img = Image.new('RGBA', (1024, 1024), (0, 0, 0, 0))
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
    img.alpha_composite(t.resize((256, 128), Image.LANCZOS), ((i % 4) * 256, (i // 4) * 128))
out = os.path.join(os.path.dirname(__file__), '../../public/textures/exteriors/signs/upperletters.png'); img.save(out); print(out)
