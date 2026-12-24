"""Hand-lettered shop-window cards (1024x1024 RGBA, 4x4 tiles of 256): fluorescent poster board and white card,
marker and poster-paint lettering, tape at the corners. Generic trades only (no brands). Taped inside the plate glass
at eye level (facade.ts), one or two per bay.
  python3 -I tools/exteriors/winsigns.py -> public/textures/exteriors/signs/winsigns.png"""
import os, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter
F = '/usr/share/fonts/truetype/dejavu/'
rnd = random.Random(1974)
CARDS = [('SALE', '', (255, 120, 30)), ('OPEN', '', (250, 240, 60)), ('WE CASH', 'CHECKS', (255, 255, 255)), ('HOT COFFEE', '15¢', (255, 230, 80)),
         ('PIZZA', '35¢ A SLICE', (255, 255, 255)), ('CLOSING', 'OUT!', (255, 90, 140)), ('COLD BEER', 'SODA', (120, 255, 120)), ('KEYS', 'MADE', (255, 255, 255)),
         ('SHOE SHINE', '50¢', (250, 240, 60)), ('WE', 'DELIVER', (255, 255, 255)), ('NO CHECKS', 'CASHED', (255, 255, 255)), ('HELP', 'WANTED', (255, 255, 255)),
         ('50% OFF', 'EVERYTHING', (255, 120, 30)), ('ICE', '', (180, 220, 255)), ('LOTTERY', 'TICKETS', (255, 90, 140)), ('COPIES', '10¢', (250, 240, 60))]
INK = [(20, 20, 20), (190, 20, 20), (20, 40, 160)]
def fit(text, n, w, s):
    while s > 10 and ImageFont.truetype(F + n, s).getbbox(text)[2] > w: s -= 2
    return ImageFont.truetype(F + n, s)
img = Image.new('RGBA', (1024, 1024), (0, 0, 0, 0))
for i, (a, b, bg) in enumerate(CARDS):
    t = Image.new('RGBA', (256, 256), (0, 0, 0, 0)); d = ImageDraw.Draw(t)
    m = 10; d.rectangle([m, m + 20, 256 - m, 256 - m - 20], fill=bg + (255,))
    ink = INK[i % 3] if bg != (255, 255, 255) else INK[(i + 1) % 3]
    for text, y, s in ([(a, 70, 70), (b, 150, 46)] if b else [(a, 92, 84)]):
        f = fit(text, 'DejaVuSans-Bold.ttf', 210, s); w = f.getbbox(text)[2]
        d.text(((256 - w) / 2 + rnd.randint(-4, 4), y + rnd.randint(-4, 4)), text, font=f, fill=ink + (255,))
    for (x, y) in [(m, m + 20), (256 - m - 30, m + 20), (m, 256 - m - 40), (256 - m - 30, 256 - m - 40)]:  # tape
        d.rectangle([x, y, x + 30, y + 18], fill=(235, 225, 190, 200))
    t = t.rotate(rnd.uniform(-4, 4), resample=Image.BICUBIC).filter(ImageFilter.GaussianBlur(0.6))
    img.alpha_composite(t, ((i % 4) * 256, (i // 4) * 256))
out = os.path.join(os.path.dirname(__file__), '../../public/textures/exteriors/signs/winsigns.png'); img.save(out); print(out)
