# Board 165: legs through skirts, and the marching walk behind them. DIR=<shots> python3 board_165.py out.jpg
import os, sys, textwrap
from PIL import Image, ImageDraw, ImageFont
D = os.environ['DIR']; P = '/usr/share/fonts/truetype/dejavu/DejaVuSans'
F, FB = ImageFont.truetype(P + '.ttf', 28), ImageFont.truetype(P + '-Bold.ttf', 40)
PW, PH = 1800, 1200; W = PW * 3
head = ['165  LEGS THROUGH SKIRTS, AND THE MARCHING WALK. Four crowd women (seeds 5, 20, 41, 44) at 1.3 m/s, before (top) / after (bottom). Rig: vite dev, headless WebGL2 (no character shadows), claude/characters-74',
        'Count (tools/characters/skirt-poke.ts, 40 crowd women in skirts, one stride, 1.3 m/s): legs came through on 40 of 40 near the camera and 39 of 40 in the mid ring. After: 0 of 40 near; mid ring 0 of 22 in dresses and jacket-skirts, still 17 of 18 in the ankle-length skirt (ankles at the hem line, 13 m and further): in fewer frames than before (4.4 of 12, was 7.9), but more on the worst one (15% of points, was 6%).',
        'Two causes. (1) The walk itself: thighs swung up to 58-64 deg forward and knees bent ~100; now 35-36 and ~67 (people: roughly 25-30 and 60). This changes how EVERY character walks and jogs (?oldgait). (2) Crowd skirts hung on the leg weights; they now have cloth bones that clear the legs, in joint slots the mesh can spare, so no longer skeleton and no more atlas memory (?oldskirt).',
        'Still open: a seated ankle-length skirt in the mid ring is a plain flat lap, cruder than before; skin through the T-shirt at the bust and waist (seen before too). vs GTA V/VI/RDR2: no side-by-side done.']
hd = Image.new('RGB', (W, 420), (24, 24, 26)); d = ImageDraw.Draw(hd); y = 14
for i, t in enumerate(head):
    for l in textwrap.wrap(t, 210 if i == 0 else 330): d.text((20, y), l, font=FB if i == 0 else F, fill=(255, 190, 110) if i == 0 else (210, 210, 210)); y += 50 if i == 0 else 36
    y += 10
out = Image.new('RGB', (W, 420 + PH * 2)); out.paste(hd, (0, 0)); dd = ImageDraw.Draw(out)
for k, (f, lab) in enumerate((('s', 'near ring, side'), ('f', 'near ring, 3/4'), ('m', 'mid ring template, side'))):
    for r, v in enumerate(('old', 'new')):
        y = 420 + r * PH; out.paste(Image.open(f'{D}/{f}_{v}.jpg'), (k * PW, y)); dd.rectangle((k * PW, y, k * PW + 520, y + 42), fill=(0, 0, 0)); dd.text((k * PW + 8, y + 5), lab + (', after' if r else ', before'), font=F, fill=(255, 220, 140))
out.save(sys.argv[1], quality=85); print(out.size)
