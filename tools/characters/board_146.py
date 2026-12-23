# Board 146: re-pick candidates for Claudette Bijou (33) and Lonnie Gage (38), oversight on board 145. SHOTS=<dir> python3 board_146.py out.jpg
import os, sys, textwrap
from PIL import Image, ImageDraw, ImageFont
S = os.environ['SHOTS']
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 23)
FB = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 30)
W = 2000
PEOPLE = [
 ('cast_claudette_bijou', 'Claudette Bijou, 33', ['current', 'A: age +1.5, midface (m4) +2, m6 +1.5', 'C: face length (m1) -1.5, age +1.5, midface +1.5, cheekbones (m5) +1.5', 'D: age +2, midface +2.5, cheekbones +1.5, jaw (m8) +1.5']),
 ('cast_lonnie_gage', 'Lonnie Gage, 38', ['current', 'A: age +1.5, midface (m4) +2, m6 +1.5', 'B: age +1.2, cheekbones (m5) +2, jaw (m8) +2', 'C: face length (m1) -1.5, age +1.5, midface +1.5, cheekbones +1.5']),
]
LINES = ['ICT-FaceKit identity coefficients (synthesised, never fitted to a photograph), each candidate the current identity moved along the modes that read adult on the mode grid: m2 (age), m4 (midface length), m5 (cheekbones, narrower face), m6, m8 (jaw), m1 (face length). Untextured ICT scene (?characters=1&scene=ict), skin tone from the sheet, front and 35\u00b0. Grid order per view: current, then the three candidates (left to right, top to bottom).',
 'My picks: Claudette D (defined jaw and cheekbones, longer midface: reads mid-30s), or C. Lonnie C (defined, reads 35-40), A reads 40s. The pick goes into the one combined rebake with the neck projection.',
 'vs GTA V/VI/RDR2: cast faces are scanned actors cast for their age; ours are synthesised identities, so age is a choice of coefficients.']
head = Image.new('RGB', (W, 300), (24, 24, 26)); d = ImageDraw.Draw(head)
d.text((20, 12), '146  Re-pick candidates: Claudette Bijou and Lonnie Gage (adult read)', font=FB, fill=(240, 240, 240))
y = 56
for t in LINES:
    for l in textwrap.wrap(t, 150): d.text((20, y), l, font=F, fill=(210, 210, 210)); y += 28
    y += 6
panels = [head]
for id, name, labs in PEOPLE:
    p = Image.new('RGB', (W, 1300 + 60 + 4 * 30), (24, 24, 26)); d = ImageDraw.Draw(p)
    d.text((20, 10), name + '  (front | 35\u00b0)', font=FB, fill=(255, 220, 120))
    for i, l in enumerate(labs): d.text((20, 52 + i * 30), ('top-left' if i == 0 else 'top-right' if i == 1 else 'bottom-left' if i == 2 else 'bottom-right') + ': ' + l, font=F, fill=(210, 210, 210))
    for i, y0 in enumerate([0, 35]): p.paste(Image.open(f'{S}/cand_{id}_{y0}.png').convert('RGB'), (i * 1000, 180))
    panels.append(p)
H = sum(p.height for p in panels); B = Image.new('RGB', (W, H), (16, 16, 18)); y = 0
for p in panels: B.paste(p, (0, y)); y += p.height
B.save(sys.argv[1] if len(sys.argv) > 1 else 'board_146.jpg', quality=85)
print(B.size)
