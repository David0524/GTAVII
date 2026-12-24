# Board 167: skin through crowd tops, and skirts that hang at rest. python3 tools/characters/board_167.py out.jpg
import sys, textwrap
from PIL import Image, ImageDraw, ImageFont
D = 'shots/characters/b167'; P = '/usr/share/fonts/truetype/dejavu/DejaVuSans'
F, FB = ImageFont.truetype(P + '.ttf', 28), ImageFont.truetype(P + '-Bold.ttf', 40)
PW, PH = 1800, 1200; W = PW * 3
head = ['167  SKIN THROUGH CROWD TOPS. Before (top) / after (bottom). Rig: vite dev, headless WebGL2 (no character shadows), claude/characters-74',
        'Count (tools/characters/top-poke.ts, 80 random crowd men and women, all tops): skin showed through on 17 of 80 near the camera and 75 of 80 in the mid ring. After: 4 of 80 near (3 or fewer points on tops, up to 9 on an open jacket edge); 30 of 80 mid, now small: worst 63 points, was 463, and on dresses it includes bare armholes. Skin under cloth is removed; nothing is loosened (?oldskinhide). About 6 ms more per build in the worker, 8% fewer triangles per near ped.',
        'Skirts (right; both rows have this change, compare board 165): they now hang straight at rest and swing out only by what the leg adds; legs through cloth still 0 of 40 near. STILL OPEN: slivers at the armpits in the mid ring; the ankle-length skirt in the mid ring (18 of 18); hems do not lag yet. vs GTA V/VI/RDR2: no side-by-side done.']
hd = Image.new('RGB', (W, 420), (24, 24, 26)); d = ImageDraw.Draw(hd); y = 14
for i, t in enumerate(head):
    for l in textwrap.wrap(t, 210 if i == 0 else 330): d.text((20, y), l, font=FB if i == 0 else F, fill=(255, 190, 110) if i == 0 else (210, 210, 210)); y += 50 if i == 0 else 36
    y += 10
out = Image.new('RGB', (W, 420 + PH * 2)); out.paste(hd, (0, 0)); dd = ImageDraw.Draw(out)
for k, (f, lab) in enumerate((('n', 'near ring'), ('m', 'mid ring template'), ('w', 'mid ring, walking'))):
    for r in (0, 1):
        y = 420 + r * PH; out.paste(Image.open(f'{D}/{f}{r}.jpg'), (k * PW, y)); dd.rectangle((k * PW, y, k * PW + 520, y + 42), fill=(0, 0, 0)); dd.text((k * PW + 8, y + 5), lab + (', after' if r else ', before'), font=F, fill=(255, 220, 140))
out.save(sys.argv[1], quality=85); print(out.size)
