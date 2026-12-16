# Board 133: board-130 item 1, moustache/mouth landmark and the afro hairline notch. SHOTS=<dir> python3 board_133.py out.jpg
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
O = 'oldmoutholdafroedge'
P = [
 panel('133a  Seed 15 (afro, moustache): before (?oldmouth&oldafroedge) / after, 85 mm front and 3/4', [
   'Mouth: the seam is now found from the lips\' own surfaces (just inside closed lips the upper lip\'s underside faces down, the lower lip\'s top faces up; the most forward such pair on the midline, from 0.28 eye-distances under the nose tip). The nose base is the lowest down-facing midline point 6 mm or more above the seam. The old window (0.62 eye-distances under the tip) sat low on most faces and on the nose on others; the moustache is now the region from just over the seam up to the nose base, its inner shell layers from h 0.35 (the near-solid root layer read as a black slab).',
   'Afro hairline: two causes. The front cut switched on a (1 - fr) * 2 cm term at fr 0.35, and a forehead crosses fr 0.35 right at the hairline, so the middle got a 13 mm tongue with square sides (now blended over fr 0.25-0.45, none for natural hair, whose temple arc is in fringeY). And the grid drew whole cells or none: the edge stepped a cell (~1 cm) at a time at the temples; the triangles are now clipped at the zero crossing.',
   'vs GTA V/VI/RDR2: their facial hair is authored per head on cards with alpha; ours is a procedural shell region, now on the right part of the face. Honest gap: the shell moustache is dense and dark, no individual hairs at this distance.'],
   [(im('g_f%s.png' % O), 'before, front', 0, 0, 900, 900), (im('g_f.png'), 'after, front', 900, 0, 900, 900),
    (im('g_q%s.png' % O), 'before, 3/4 (temple steps)', 0, 900, 900, 900), (im('g_q.png'), 'after, 3/4', 900, 900, 900, 900)], 1800),
 panel('133b  The mouth on other faces: seeds 9 and 12, before / after', [
   '1,000 generated faces: the seam is found on every one (0 fallbacks); the nose base on 99.5%. Eye-to-seam (at 64 mm between the eyes) is now p10 61 / median 72 / p90 83 mm, inside the adult range; the old window gave median 79, p99 106 mm (on the chin for the long-faced). 70% of faces moved by over 5 mm (71% of the 193 with a moustache or beard). Nose base to seam p10 13.8 / median 15.2 / p90 17.5 mm.',
   'Afro: all 106 natural-hair heads in 1,000 (curlyMid, afro, afroShort) had foreheads crossing fr 0.35 at the hairline, so every one had the notch; the clip fixes the temple steps on all grid styles.',
   'Side effect: hair cards cut their side lengths at the mouth height, now ~8 mm higher on average. vs GTA V/VI/RDR2: their heads carry authored landmarks; ours are measured from each generated mesh.'],
   [(im('s9%s.png' % O).crop((150, 100, 750, 700)), 'seed 9 before', 0, 0, 450, 450), (im('s9.png').crop((150, 100, 750, 700)), 'seed 9 after', 450, 0, 450, 450),
    (im('s12%s.png' % O).crop((150, 100, 750, 700)), 'seed 12 before', 900, 0, 450, 450), (im('s12.png').crop((150, 100, 750, 700)), 'seed 12 after', 1350, 0, 450, 450),
    (im('s12%s.png' % O).crop((300, 380, 600, 630)), 'seed 12 before: dark lip band on the philtrum', 0, 450, 900, 750), (im('s12.png').crop((300, 380, 600, 630)), 'seed 12 after: the tint on the lips', 900, 450, 900, 750)], 1200),
]
H = sum(p.height for p in P); B = Image.new('RGB', (W, H), (16, 16, 18)); y = 0
for p in P: B.paste(p, (0, y)); y += p.height
B.save(sys.argv[1] if len(sys.argv) > 1 else 'board_133.jpg', quality=88)
