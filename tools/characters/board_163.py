# Board 163: foot IK alignToNormal aliasing fix + lever 3a allocations. DIR=<shots> python3 board_163.py out.jpg
import os, sys, textwrap
from PIL import Image, ImageDraw, ImageFont
D = os.environ['DIR']
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 24)
FB = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 32)
PW, PH = 900, 1200; W = PW * 4
head = ['163  FOOT IK: alignToNormal FIX (and lever 3a, zero-alloc per-frame path). Course slope and curb, t=3, before (?oldalign) / after. Rig: vite dev, claude/characters-74',
        'IK.rotateWorld used _q2 as its parent-quaternion scratch and alignToNormal passed that same _q2 in as the rotation, so every footIK frame turned the foot by the calf\'s world rotation instead of to the ground: the lifted foot hung toes-down near vertical (sole showing, panels 1 and 3). A level foot fed to it moved 1.14 rad; now 0. Same aliasing on the look-at eyes, fixed with it.',
        'Planted feet, flat ground (scratch/footalign.mts): heel->ball pitch max 53.0 -> 14.8 deg walking, 30.4 -> 20.7 standing; ball height walking 0.238 -> 0.179 m. Unit tests 42/0. vs GTA V/VI/RDR2: their feet keep the sole to the ground through the swing; ours now do, the old swing foot read as a dangling ankle.']
hd = Image.new('RGB', (W, 300), (24, 24, 26)); d = ImageDraw.Draw(hd); y = 12
for i, t in enumerate(head):
    for l in textwrap.wrap(t, 200 if i == 0 else 290): d.text((20, y), l, font=FB if i == 0 else F, fill=(255, 190, 110) if i == 0 else (210, 210, 210)); y += 40 if i == 0 else 30
    y += 8
out = Image.new('RGB', (W, hd.height + PH)); out.paste(hd, (0, 0)); dd = ImageDraw.Draw(out)
for k, (f, lab) in enumerate((('slope_old', 'slope, before'), ('slope_new', 'slope, after'), ('curb_old', 'curb, before'), ('curb_new', 'curb, after'))):
    out.paste(Image.open(f'{D}/{f}.png').convert('RGB'), (k * PW, hd.height))
    dd.rectangle((k * PW, hd.height, k * PW + 300, hd.height + 36), fill=(0, 0, 0)); dd.text((k * PW + 8, hd.height + 5), lab, font=F, fill=(255, 220, 140))
out.save(sys.argv[1], quality=86); print(out.size)
