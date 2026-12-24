# Board 120: patrol kit fix list (grey hair, collar, knot, tie, blue, teeth, badge, patch). SHOTS=<dir> python3 board_120.py out.jpg
import os, sys, textwrap
from PIL import Image, ImageDraw, ImageFont
S = os.environ.get('SHOTS', 'scratch/')
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 24)
FB = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 32)
W, CAP = 1800, 420
def im(n): return Image.open(S + n).convert('RGB')
def fit(img, w, h): r = min(w / img.width, h / img.height); return img.resize((int(img.width * r), int(img.height * r)))
def panel(title, lines, cells, h):
    p = Image.new('RGB', (W, CAP + h), (24, 24, 26)); d = ImageDraw.Draw(p)
    d.text((20, 12), title, font=FB, fill=(240, 240, 240))
    for i, l in enumerate([w for l in lines for w in textwrap.wrap(l, 125)]): d.text((20, 58 + i * 30), l, font=F, fill=(210, 210, 210))
    for img, lab, x, y, w, hh in cells:
        t = fit(img, w - 6, hh - 6); p.paste(t, (x + (w - t.width) // 2, CAP + y + (hh - t.height) // 2))
        d.rectangle((x + 3, CAP + y + hh - 38, x + w - 3, CAP + y + hh - 3), fill=(0, 0, 0)); d.text((x + 10, CAP + y + hh - 34), lab, font=F, fill=(255, 220, 120))
    return p
C = (150, 0, 750, 1300)
P = [
 panel('120a  Patrol kit after the board-119 fix list (police, front / 3/4 / back)', [
   'Collar points either side of a four-in-hand knot (the kit collar read as a mandarin band); the tie ends at the belt (pulled up behind the band); the 1974 light blue (#8fb2e2, more saturated); the shirt badge above the left pocket and the shoulder patch on the left upper arm (generic, no crest). Mouth: the teeth showed between resting lips as a white line on every generated face; they now sit in the mouth\'s shadow.',
   'Open: the sleeve/shoulder stripes (not the normal map, our folds or the vertex shading: the kit\'s own geometry or self-shadow; next); collar points a shade darker than the textured shirt; a sliver of shirt below the buckle; long sleeves only; women still procedural.',
   'vs GTA V/VI/RDR2: their patrol uniforms carry real patches and shields, pleated pockets and button plackets; ours now has the period read (collar, tie, badge, patch, belt) at street distance, the detail is still simple at close range.'],
   [(im('b120_p_%d.png' % q).crop(C), lab, k * 600, 0, 600, 1300) for k, (q, lab) in enumerate([(0, 'front'), (1, '3/4'), (3, 'back')])], 1300),
 panel('120b  Close-up, the guard, and the grey hair under the cap (P1)', [
   'P1, the "static": the buzz cut\'s shell noise left centimetre gaps on a dark scalp and switched each cell fully grey or dark; it is now fine grey stubble (about 3x finer, fuller cover, soft grey variation). Not the hat: the same pattern showed without it.',
   'Open: thin dark UV-seam lines on that shell, and the shell\'s flap below the cap at the back (visible in the 3/4 close-up). The guard\'s tie still renders lighter than its fabric; grey trousers keep dark seam stripes.',
   'vs GTA V/VI/RDR2: short grey hair under a cap reads there as fine stubble with a clean nape line; ours now reads as stubble, the nape line still needs the flap fixed.'],
   [(im('b120_close.png'), 'close-up 3/4: badge, patch, collar, knot', 0, 0, 900, 1200), (im('b120_g.png').crop(C), 'guard (grey)', 900, 0, 450, 1200),
    (im('gh0.png').crop((150, 0, 750, 600)), 'grey buzz under the cap: before', 1350, 0, 450, 600), (im('gh5.png').crop((150, 0, 750, 600)), 'after', 1350, 600, 450, 600)], 1200),
]
H = sum(p.height for p in P); B = Image.new('RGB', (W, H), (16, 16, 18)); y = 0
for p in P: B.paste(p, (0, y)); y += p.height
B.save(sys.argv[1] if len(sys.argv) > 1 else 'board_120.jpg', quality=88)
