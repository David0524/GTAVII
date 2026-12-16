"""Window-bay variant layers for engine's procedural FacadeMaterial (background variation), no baked lighting.
16 layers of 256x256 RGBA stacked vertically into public/textures/exteriors/window_variants/variants.png (256x4096):
R/G/B albedo, A = opacity / inset mask (1 = the layer covers the glass; 0 = clear glass shows). Plus palette.json.
Layer list in layers.json. All generated (no third-party art).  python3 -I tools/exteriors/windowVariants.py"""
import os, json, random
from PIL import Image, ImageDraw
ROOT = os.path.join(os.path.dirname(__file__), '../..'); OUT = os.path.join(ROOT, 'public/textures/exteriors/window_variants'); os.makedirs(OUT, exist_ok=True)
S = 256; rnd = random.Random(1974)
PAL = {
  'glassDay': [[18, 20, 24], [26, 28, 30], [34, 33, 30], [22, 26, 30]],
  'glassNight': [[255, 196, 120], [255, 214, 150], [236, 244, 255], [120, 150, 255]],
  'blind': [[214, 200, 168], [226, 214, 186], [190, 178, 150], [236, 230, 214], [168, 150, 120]],
  'curtain': [[120, 34, 26], [140, 110, 52], [60, 80, 60], [176, 150, 112], [90, 60, 90]],
  'frame': [[30, 26, 22], [44, 40, 34], [210, 204, 190], [72, 30, 22], [40, 50, 44]],
}
def layer(): return Image.new('RGBA', (S, S), (0, 0, 0, 0))
layers, names = [], []
def add(name, im): layers.append(im); names.append(name)
# 0-3 holland blinds at four heights
for k, frac in enumerate([0.25, 0.45, 0.7, 0.95]):
    im = layer(); d = ImageDraw.Draw(im); c = tuple(PAL['blind'][k % 5])
    h = int(S * frac); d.rectangle([0, 0, S, h], fill=c + (255,)); d.rectangle([0, h - 6, S, h], fill=tuple(int(v * 0.7) for v in c) + (255,))
    d.ellipse([S // 2 - 8, h - 2, S // 2 + 8, h + 12], fill=(60, 50, 40, 255)); add(f'blind_{int(frac*100)}', im)
# 4-5 venetian blinds (slatted), half and full
for k, frac in enumerate([0.55, 1.0]):
    im = layer(); d = ImageDraw.Draw(im); c = (220, 214, 200)
    for y in range(0, int(S * frac), 10): d.rectangle([0, y, S, y + 7], fill=c + (255,)); d.rectangle([0, y + 7, S, y + 9], fill=(150, 144, 130, 255))
    add(f'venetian_{int(frac*100)}', im)
# 6-8 curtains: open drapes, half-drawn, closed sheers
for k, kind in enumerate(['open', 'half', 'sheer']):
    im = layer(); d = ImageDraw.Draw(im); c = tuple(PAL['curtain'][k])
    if kind == 'sheer':
        d.rectangle([0, 0, S, S], fill=(236, 230, 214, 150))
    else:
        w = 60 if kind == 'open' else 110
        for x0, x1 in [(0, w), (S - w, S)]:
            d.rectangle([x0, 0, x1, S], fill=c + (255,))
            for x in range(x0, x1, 14): d.line([x, 0, x, S], fill=tuple(int(v * 0.72) for v in c) + (255,), width=4)
    add(f'curtain_{kind}', im)
# 9 boarded (plywood, nailed)
im = layer(); d = ImageDraw.Draw(im)
for y in range(0, S, 64):
    t = rnd.randint(150, 185); d.rectangle([0, y, S, y + 62], fill=(t, t - 28, t - 70, 255))
    for x in range(0, S, 7): d.line([x, y, x + rnd.randint(-3, 3), y + 62], fill=(t - 20, t - 46, t - 86, 255), width=1)
    for x in (12, S - 12): d.ellipse([x - 3, y + 8, x + 3, y + 14], fill=(50, 40, 30, 255))
add('boarded', im)
# 10 window AC unit in the lower sash (beige box, grille), curtain behind it
im = layer(); d = ImageDraw.Draw(im)
d.rectangle([28, 150, 228, 256], fill=(190, 180, 156, 255)); d.rectangle([40, 166, 216, 244], fill=(120, 114, 100, 255))
for y in range(170, 240, 7): d.line([44, y, 212, y], fill=(80, 76, 66, 255), width=3)
d.rectangle([0, 150, 28, 256], fill=(60, 56, 50, 255)); d.rectangle([228, 150, 256, 256], fill=(60, 56, 50, 255))
add('ac_unit', im)
# 11 broken pane (cracks, a missing corner showing dark room), mask partial
im = layer(); d = ImageDraw.Draw(im)
d.polygon([(150, 0), (256, 0), (256, 110), (200, 60)], fill=(8, 8, 8, 255))
for _ in range(9):
    x, y = 170 + rnd.randint(-20, 20), 50 + rnd.randint(-20, 20); a = rnd.uniform(0, 6.28)
    import math; d.line([x, y, x + math.cos(a) * 160, y + math.sin(a) * 160], fill=(200, 210, 215, 200), width=2)
add('broken', im)
# 12 newspaper-covered pane (vacant)
im = layer(); d = ImageDraw.Draw(im)
for y in range(0, S, 85):
    for x in range(0, S, 128):
        t = rnd.randint(200, 230); d.rectangle([x, y, x + 126, y + 83], fill=(t, t - 6, t - 22, 255))
        for r in range(6): d.line([x + 8, y + 10 + r * 12, x + 118, y + 10 + r * 12], fill=(120, 116, 104, 255), width=3)
add('newspaper', im)
# 13 raised lower sash (open window: dark gap across the bottom third, meeting rail high)
im = layer(); d = ImageDraw.Draw(im); d.rectangle([0, 170, S, S], fill=(6, 6, 6, 255)); d.rectangle([0, 160, S, 172], fill=(40, 36, 30, 255)); add('sash_open', im)
# 14 grime film (dirty glass: alpha only partial), 15 plants on the sill
im = layer(); d = ImageDraw.Draw(im)
for _ in range(400):
    x, y, r = rnd.randrange(S), rnd.randrange(S), rnd.randint(4, 18); a = int(40 + 60 * y / S); d.ellipse([x - r, y - r, x + r, y + r], fill=(70, 66, 58, a))
add('grime', im)
im = layer(); d = ImageDraw.Draw(im)
for x in (40, 120, 200):
    d.rectangle([x - 22, 214, x + 22, 256], fill=(150, 70, 40, 255))
    for _ in range(14): r = rnd.randint(8, 16); cx, cy = x + rnd.randint(-26, 26), 214 - rnd.randint(0, 50); d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(40 + rnd.randint(0, 30), 90 + rnd.randint(0, 40), 40, 255))
add('plants', im)
strip = Image.new('RGBA', (S, S * len(layers)))
for i, im in enumerate(layers): strip.paste(im, (0, i * S))
strip.save(os.path.join(OUT, 'variants.png'))
json.dump({'size': S, 'layers': names, 'note': 'stacked top to bottom; A = opacity/inset mask over the glass; no lighting baked'}, open(os.path.join(OUT, 'layers.json'), 'w'), indent=1)
json.dump(PAL, open(os.path.join(OUT, 'palette.json'), 'w'), indent=1)
print(len(layers), 'layers ->', OUT)
