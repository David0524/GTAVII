# Board 159: Delphine's hair, tapered crop. Top: before board 158. Bottom: volume + puffs + taper.
# DIR=<shots> python3 board_158.py out.jpg   (q0..q3: before, z0..z3: after; 85 mm, front / 3/4 / back 3/4 / back)
import os, sys, textwrap
from PIL import Image, ImageDraw, ImageFont
D = os.environ['DIR']
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 24)
FB = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 32)
PW, PH = 900, 1200; W = PW * 4
head = ['159  DELPHINE\'S HAIR, TAPERED CROP. 85 mm, day; front, 3/4, back 3/4, back. Top: before board 158. Bottom: now',
        'Her hair is the ICT head\'s own scalp shells (heads/scalpHair.ts), not our helper hair. Board 158 gave her volume 0.4 (it was 0: a ~6 mm cap) and coily puffs. That volume went half-strength onto the sides and nape too, so the crop flared over her ears into a mushroom and ended in a bowl line.',
        'Now an afroShort tapers: its volume is 10% at and below eye level, full by ~11 cm above (?oldtaper for the old spread). Close over the ears and at the nape, the volume on top, the ears read. Still open: the nape ends in an even line (the baked hair-weight edge), and the coils have no sheen.',
        'vs GTA V/VI/RDR2: a cropped natural there is tapered the same way, with a broken nape and hairline and a little sheen on the coils. Shape now comparable; edge and light not yet.']
hd = Image.new('RGB', (W, 330), (24, 24, 26)); d = ImageDraw.Draw(hd); y = 12
for i, t in enumerate(head):
    for l in textwrap.wrap(t, 210 if i == 0 else 290): d.text((20, y), l, font=FB if i == 0 else F, fill=(255, 190, 110) if i == 0 else (210, 210, 210)); y += 40 if i == 0 else 30
    y += 8
out = Image.new('RGB', (W, hd.height + PH * 2)); out.paste(hd, (0, 0)); dd = ImageDraw.Draw(out)
for r, (pre, lab) in enumerate((('q', 'before'), ('z', 'after'))):
    for k in range(4):
        out.paste(Image.open(f'{D}/{pre}{k}.png').convert('RGB'), (k * PW, hd.height + r * PH))
        dd.rectangle((k * PW, hd.height + r * PH, k * PW + 220, hd.height + r * PH + 36), fill=(0, 0, 0)); dd.text((k * PW + 8, hd.height + r * PH + 5), lab, font=F, fill=(255, 220, 140))
out.save(sys.argv[1], quality=86); print(out.size)
