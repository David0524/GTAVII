"""Street-furniture plate atlas (1024x1024 RGBA, a 4x4 grid of 256 px tiles) for the prop kit (src/world/exteriors/props.ts).
No brands: the payphone header is the generic word. Period notes: 1970s Manhattan transit signs are white on dark green
enamel; ERS alarm boxes (FDNY, rolled out from the early 1970s) carry FIRE and POLICE buttons; NYC bus-stop plates
of the period are red on white. Fonts: DejaVu (free to embed).
  0 SUBWAY (entrance plate)   1 BMT 23 STREET            2 TELEPHONE header      3 BUS STOP / NO STANDING
  4 alarm door FIRE · POLICE  5 meter dial (time left)   6 meter dial (VIOLATION) 7 lamp globe (warm)
  newsstand tin and fascia (parodies from content/brands.json):
  8 NEWS fascia               9 The Daily Ticker tin     10 Cola-Coma disc tin   11 Marlbrawl tin
  12 TV Glued tin             13 Ghoul Menthols tin      14 CANDY CIGARS GUM band 15 ICE COLD SODA band
  python3 -I tools/exteriors/propsigns.py -> public/textures/exteriors/signs/propsigns.png"""
import os, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter
ROOT = os.path.join(os.path.dirname(__file__), '../..')
F = '/usr/share/fonts/truetype/dejavu/'
def font(n, s): return ImageFont.truetype(F + n, s)
def fit(d, text, n, w, s):
    while s > 8 and d.textbbox((0, 0), text, font=font(n, s))[2] > w: s -= 1
    return font(n, s)
rnd = random.Random(1974)
img = Image.new('RGBA', (1024, 1024), (0, 0, 0, 0))

def tile(k, bg):
    t = Image.new('RGBA', (256, 256), bg); return t, ImageDraw.Draw(t)
def centre(d, y, text, n, w, s, fill):
    f = fit(d, text, n, w, s); bb = d.textbbox((0, 0), text, font=f); d.text(((256 - (bb[2] - bb[0])) / 2 - bb[0], y), text, font=f, fill=fill)
def wear(t, amount=0.18):
    """enamel chips and grime: dark speckles, a dirty lower edge"""
    o = Image.new('RGBA', (256, 256), (0, 0, 0, 0)); d = ImageDraw.Draw(o)
    for _ in range(int(160 * amount)):
        x, y, r = rnd.randrange(256), rnd.randrange(256), rnd.choice([1, 1, 2, 3])
        d.ellipse([x - r, y - r, x + r, y + r], fill=(30, 26, 22, rnd.randrange(90, 200)))
    t = Image.alpha_composite(t, o)
    g = Image.new('RGBA', (256, 256), (0, 0, 0, 0)); gd = ImageDraw.Draw(g)
    for y in range(256): gd.line([(0, y), (255, y)], fill=(20, 16, 12, int(70 * (y / 255) ** 3)))
    return Image.alpha_composite(t, g).filter(ImageFilter.GaussianBlur(0.6))
def put(k, t): img.paste(t, ((k % 4) * 256, (k // 4) * 256))

GREEN, WHITE = (24, 64, 44, 255), (236, 234, 224, 255)
t, d = tile(0, GREEN); d.rectangle([8, 8, 247, 247], outline=WHITE, width=5); centre(d, 88, 'SUBWAY', 'DejaVuSans-Bold.ttf', 220, 64, WHITE); put(0, wear(t))
t, d = tile(1, GREEN); d.rectangle([8, 8, 247, 247], outline=WHITE, width=5); centre(d, 50, 'BMT', 'DejaVuSans-Bold.ttf', 200, 60, WHITE); centre(d, 140, '23 STREET', 'DejaVuSans-Bold.ttf', 220, 44, WHITE); put(1, wear(t))
t, d = tile(2, (22, 52, 110, 255)); centre(d, 96, 'TELEPHONE', 'DejaVuSans-Bold.ttf', 230, 48, WHITE); put(2, wear(t, 0.1))
t, d = tile(3, (238, 236, 228, 255)); d.rectangle([6, 6, 249, 249], outline=(170, 30, 30, 255), width=8)
centre(d, 34, 'BUS', 'DejaVuSans-Bold.ttf', 200, 70, (170, 30, 30, 255)); centre(d, 112, 'STOP', 'DejaVuSans-Bold.ttf', 200, 64, (170, 30, 30, 255))
centre(d, 196, 'NO STANDING', 'DejaVuSans-Bold.ttf', 210, 26, (30, 30, 30, 255)); put(3, wear(t, 0.12))
RED = (150, 22, 16, 255)
t, d = tile(4, RED); d.rectangle([20, 20, 235, 235], outline=(90, 12, 10, 255), width=6)
centre(d, 40, 'EMERGENCY', 'DejaVuSans-Bold.ttf', 200, 30, WHITE)
for i, (lab, col) in enumerate([('FIRE', (210, 40, 30, 255)), ('POLICE', (40, 70, 150, 255))]):
    x0 = 36 + i * 100; d.rounded_rectangle([x0, 96, x0 + 84, 180], 10, fill=(230, 226, 214, 255)); d.ellipse([x0 + 22, 110, x0 + 62, 150], fill=col)
    f = fit(d, lab, 'DejaVuSans-Bold.ttf', 76, 18); bb = d.textbbox((0, 0), lab, font=f); d.text((x0 + 42 - (bb[2] - bb[0]) / 2, 156), lab, font=f, fill=(30, 30, 30, 255))
centre(d, 196, 'PUSH BUTTON', 'DejaVuSans.ttf', 180, 20, WHITE); put(4, wear(t, 0.3))
for k, flag in [(5, False), (6, True)]:
    t, d = tile(k, (200, 196, 182, 255)); d.ellipse([28, 28, 228, 228], fill=(232, 228, 214, 255), outline=(60, 60, 60, 255), width=4)
    for a in range(0, 181, 15):
        import math
        r0, r1, cx, cy = 80, 96, 128, 150; ang = math.radians(180 + a)
        d.line([(cx + math.cos(ang) * r0, cy + math.sin(ang) * r0), (cx + math.cos(ang) * r1, cy + math.sin(ang) * r1)], fill=(40, 40, 40, 255), width=3)
    centre(d, 160, '60 MIN', 'DejaVuSans-Bold.ttf', 120, 22, (40, 40, 40, 255))
    if flag: d.polygon([(70, 150), (186, 150), (186, 106), (70, 106)], fill=(200, 30, 24, 255)); centre(d, 114, 'VIOLATION', 'DejaVuSans-Bold.ttf', 108, 22, WHITE)
    else: d.line([(128, 150), (100, 78)], fill=(20, 20, 20, 255), width=5)
    put(k, wear(t, 0.1))
t = Image.new('RGBA', (256, 256), (0, 0, 0, 0)); d = ImageDraw.Draw(t)
for r in range(120, 0, -2): c = int(255 * (1 - r / 120) ** 0.5); d.ellipse([128 - r, 128 - r, 128 + r, 128 + r], fill=(255, 200 + c // 5, 130 + c // 2, 255))
put(7, t)
CREAM = (236, 230, 212, 255)
t, d = tile(8, (22, 56, 36, 255)); centre(d, 70, 'NEWS', 'DejaVuSerif-Bold.ttf', 230, 110, CREAM); put(8, wear(t, 0.25))
t, d = tile(9, (236, 196, 40, 255)); d.rectangle([6, 6, 249, 249], outline=(20, 20, 20, 255), width=6)
centre(d, 40, 'The', 'DejaVuSerif-Bold.ttf', 120, 34, (20, 20, 20, 255)); centre(d, 84, 'DAILY', 'DejaVuSerif-Bold.ttf', 220, 58, (20, 20, 20, 255))
centre(d, 150, 'TICKER', 'DejaVuSerif-Bold.ttf', 220, 52, (190, 24, 20, 255)); centre(d, 214, 'ON SALE HERE', 'DejaVuSans-Bold.ttf', 200, 20, (20, 20, 20, 255)); put(9, wear(t, 0.35))
t, d = tile(10, (226, 220, 204, 255)); d.ellipse([6, 6, 250, 250], fill=(196, 26, 28, 255), outline=(240, 236, 226, 255), width=8)
centre(d, 92, 'Cola-Coma', 'DejaVuSerif-Bold.ttf', 210, 48, (248, 244, 236, 255)); centre(d, 160, 'ICE COLD', 'DejaVuSans-Bold.ttf', 130, 22, (248, 244, 236, 255)); put(10, wear(t, 0.3))
t, d = tile(11, (240, 238, 230, 255)); d.polygon([(0, 0), (256, 0), (256, 70), (128, 110), (0, 70)], fill=(196, 28, 32, 255))
centre(d, 128, 'Marlbrawl', 'DejaVuSerif-Bold.ttf', 230, 48, (25, 22, 20, 255)); centre(d, 196, 'CIGARETTES', 'DejaVuSans.ttf', 160, 22, (60, 50, 40, 255)); put(11, wear(t, 0.3))
t, d = tile(12, (30, 60, 150, 255)); d.rounded_rectangle([20, 40, 236, 216], 24, fill=(240, 236, 226, 255))
centre(d, 66, 'TV', 'DejaVuSans-Bold.ttf', 120, 64, (200, 30, 30, 255)); centre(d, 140, 'GLUED', 'DejaVuSans-Bold.ttf', 200, 46, (30, 60, 150, 255)); put(12, wear(t, 0.25))
t, d = tile(13, (40, 120, 90, 255)); centre(d, 70, 'Ghoul', 'DejaVuSerif-Bold.ttf', 220, 66, (236, 242, 236, 255)); centre(d, 154, 'MENTHOLS', 'DejaVuSans-Bold.ttf', 200, 32, (236, 242, 236, 255)); put(13, wear(t, 0.3))
t, d = tile(14, (22, 56, 36, 255)); centre(d, 100, 'CANDY · CIGARS · GUM', 'DejaVuSans-Bold.ttf', 236, 40, CREAM); put(14, wear(t, 0.25))
t, d = tile(15, (22, 56, 36, 255)); centre(d, 100, 'ICE COLD SODA', 'DejaVuSans-Bold.ttf', 236, 40, CREAM); put(15, wear(t, 0.25))
out = os.path.join(ROOT, 'public/textures/exteriors/signs/propsigns.png'); img.save(out); print(out)
