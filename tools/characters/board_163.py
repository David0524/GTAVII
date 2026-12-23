# Board 163: foot IK alignToNormal aliasing fix + lever 3a allocations. DIR=<shots> python3 board_163.py out.jpg
import os, sys, textwrap
from PIL import Image, ImageDraw, ImageFont
D = os.environ['DIR']
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 24)
FB = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 32)
PW, PH = 900, 1200; W = PW * 4
head = ['163 (v2)  FOOT IK: THE FOOT KEEPS THE CLIP, PLUS THE SLOPE. Course slope and curb, t=3, before (?oldalign) / after. Rig: vite dev, headless WebGL2 (no character shadows), claude/characters-74',
        'Before: alignToNormal passed rotateWorld its own scratch quaternion, so the foot was turned by the calf\'s world rotation (parent commit: 25 deg mean, 58 max off the clip walking on the flat). v1 of this board (08c8d5b63) removed the aliasing but flattened every foot to the ground: heel strike and toe-off were lost (26.5 mean, 81 max). It was not an improvement.',
        'After: the foot\'s animated world orientation is saved before the leg IK and restored after it, tilted by the ground slope only: 0.0 deg off the clip on the flat, 6.8 on a 15% (8.5 deg) slope (blend 0.8). Test: tests/foot-orientation.test.ts. vs GTA V/VI/RDR2: no side-by-side done. Still open here: planted toes bend up (the clip), knee through the skirt.']
hd = Image.new('RGB', (W, 300), (24, 24, 26)); d = ImageDraw.Draw(hd); y = 12
for i, t in enumerate(head):
    for l in textwrap.wrap(t, 200 if i == 0 else 290): d.text((20, y), l, font=FB if i == 0 else F, fill=(255, 190, 110) if i == 0 else (210, 210, 210)); y += 40 if i == 0 else 30
    y += 8
out = Image.new('RGB', (W, hd.height + PH)); out.paste(hd, (0, 0)); dd = ImageDraw.Draw(out)
for k, (f, lab) in enumerate((('slope_old', 'slope, before'), ('slope_new', 'slope, after'), ('curb_old', 'curb, before'), ('curb_new', 'curb, after'))):
    out.paste(Image.open(f'{D}/{f}.png').convert('RGB'), (k * PW, hd.height))
    dd.rectangle((k * PW, hd.height, k * PW + 300, hd.height + 36), fill=(0, 0, 0)); dd.text((k * PW + 8, hd.height + 5), lab, font=F, fill=(255, 220, 140))
out.save(sys.argv[1], quality=86); print(out.size)
