# Board 158: Delphine's hair, the "helmet" read (oversight queue). Top: before. Bottom: cropped-natural volume + puffs.
# DIR=<shots> python3 board_158.py out.jpg   (q0..q3: before, v0..v3: after; 85 mm, front / 3/4 / back 3/4 / back)
import os, sys, textwrap
from PIL import Image, ImageDraw, ImageFont
D = os.environ['DIR']
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 24)
FB = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 32)
PW, PH = 900, 1200; W = PW * 4
head = ['158  DELPHINE\'S HAIR: the helmet read. 85 mm, day; front, 3/4, back 3/4, back. Top: before. Bottom: after',
        'Before: her afroShort had volume 0, so it skipped the crop grid and lay as a ~6 mm cap of coils over the skull. Every clump passed at the same height, so the outline was a smooth dome with a hard edge: a helmet. Her brief: "cropped natural hair".',
        'After: volume 0.4 puts her on the rounded-crop grid (1-1.7 cm, fuller on top, tapered at the hairline), and a low-frequency puff noise lets the outer shells survive in irregular clusters (?oldpuff turns it off), so tufts break the outline at the sides. Still open: a few dark shell shards stand off near the ears, the back keeps a fairly even bowl edge and a hard nape line, and the coils have no sheen.',
        'vs GTA V/VI/RDR2: short coily hair there is cards plus a shaded scalp with a soft, broken hairline and a slight sheen on the coils; ours is shells, closer now in shape but not yet in the hairline or the light. Also visible: the neck seam\'s jagged band at the back (under investigation, board 157).']
hd = Image.new('RGB', (W, 330), (24, 24, 26)); d = ImageDraw.Draw(hd); y = 12
for i, t in enumerate(head):
    for l in textwrap.wrap(t, 210 if i == 0 else 290): d.text((20, y), l, font=FB if i == 0 else F, fill=(255, 190, 110) if i == 0 else (210, 210, 210)); y += 40 if i == 0 else 30
    y += 8
out = Image.new('RGB', (W, hd.height + PH * 2)); out.paste(hd, (0, 0)); dd = ImageDraw.Draw(out)
for r, (pre, lab) in enumerate((('q', 'before'), ('v', 'after'))):
    for k in range(4):
        out.paste(Image.open(f'{D}/{pre}{k}.png').convert('RGB'), (k * PW, hd.height + r * PH))
        dd.rectangle((k * PW, hd.height + r * PH, k * PW + 220, hd.height + r * PH + 36), fill=(0, 0, 0)); dd.text((k * PW + 8, hd.height + r * PH + 5), lab, font=F, fill=(255, 220, 140))
out.save(sys.argv[1], quality=86); print(out.size)
