# Board 125: the grey buzz as salt-and-pepper stubble (oversight on board 121). SHOTS=<dir> python3 board_125.py out.jpg
import os, sys, textwrap
from PIL import Image, ImageDraw, ImageFont
S = os.environ.get('SHOTS', 'scratch/')
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 24)
FB = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 32)
W, CAP = 1800, 420
def im(n): return Image.open(S + n).convert('RGB')
def fit(img, w, h): r = min(w / img.width, h / img.height); return img.resize((int(img.width * r), int(img.height * r)), Image.LANCZOS)
def panel(title, lines, cells, h):
    p = Image.new('RGB', (W, CAP + h), (24, 24, 26)); d = ImageDraw.Draw(p)
    d.text((20, 12), title, font=FB, fill=(240, 240, 240))
    for i, l in enumerate([w for l in lines for w in textwrap.wrap(l, 125)]): d.text((20, 58 + i * 30), l, font=F, fill=(210, 210, 210))
    for img, lab, x, y, w, hh in cells:
        t = fit(img, w - 6, hh - 6); p.paste(t, (x + (w - t.width) // 2, CAP + y + (hh - t.height) // 2))
        d.rectangle((x + 3, CAP + y + hh - 38, x + w - 3, CAP + y + hh - 3), fill=(0, 0, 0)); d.text((x + 10, CAP + y + hh - 34), lab, font=F, fill=(255, 220, 120))
    return p
V = [(0, 'front'), (1, '3/4'), (3, 'back')]
P = [
 panel('125a  Grey buzz as stubble over the scalp: hatless (top), capped (bottom)', [
   'Stubble dots with the skin between them, not a painted cap. Each dot takes its own tone (about 20% the base colour, 50% mid grey, 30% near-white; mid grey overall). The dots are placed in rest-pose 3D, never under ~1.4 px a dot, so the skin shows through at every distance. Outer layers are sparse (~45% of the dots). Density fades over the last 12.5 mm inside the hairline, with a natural temple recession. The hair shells now receive shadows (the cap\'s brim). ?oldbuzzlook compares.',
   'Found on the way: the root layer, at 15% of the shell\'s thickness on the skin\'s own triangles, sat 0.4 mm off the skin and lost the depth test (it never drew); at LOD 1 a buzz had no root layer at all. Open: no CC reference photo to put beside it; this sergeant\'s top is thin (his age\'s thinning).',
   'vs GTA V/VI/RDR2: their short grey cuts are a scalp texture with fine hair cards; ours reads as stubble over skin at portrait range, coarser up close.'],
   [(im('b125_%d%s.png' % (q, h)), ('hatless ' if h else 'capped ') + lab, k * 600, r * 600, 600, 600) for r, h in enumerate(['&nohat', '']) for k, (q, lab) in enumerate(V)], 1200),
 panel('125b  Before, other buzz cuts (forced), and at 20 m', [
   'The same look on a grey buzz on lighter skin and a dark buzz (both forced, for the check), and six forced buzz cuts at 20 m (5° lens, hatless): short hair at street distance, not caps.',
   'vs GTA V/VI/RDR2: at street distance their buzz cuts read as a darker scalp tone with a soft edge; ours now do.'],
   [(im('bz121_front.png'), 'before (board 121)', 0, 0, 450, 700), (im('hb15_0.png'), 'grey, lighter skin', 450, 0, 650, 700), (im('hb15_3.png'), 'dark', 1100, 0, 700, 700),
    (im('h20_15.png'), '20 m, forced buzz (seed 15)', 0, 700, 1800, 520)], 1220),
]
H = sum(p.height for p in P); B = Image.new('RGB', (W, H), (16, 16, 18)); y = 0
for p in P: B.paste(p, (0, y)); y += p.height
B.save(sys.argv[1] if len(sys.argv) > 1 else 'board_125.jpg', quality=88)
