# Board 161: Delphine's hair: crown, nape, sheen. Top: board 159. Bottom: now.
# DIR=<shots> python3 board_158.py out.jpg   (q0..q3: before, z0..z3: after; 85 mm, front / 3/4 / back 3/4 / back)
import os, sys, textwrap
from PIL import Image, ImageDraw, ImageFont
D = os.environ['DIR']
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 24)
FB = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 32)
PW, PH = 900, 1200; W = PW * 4
head = ['161  DELPHINE\'S HAIR: crown, nape, sheen. 85 mm, day; front, 3/4, back 3/4, back. Top: board 159. Bottom: now. Rig: vite dev, claude/characters-74',
        'Crown eased ~12% (from behind it read tall and narrow; ?oldcrown). Nape: over the lowest 2.5 cm of the haired back the coily shells thin to 35% height and 25% density, at a height that varies along the nape, and coily edges fade over a wider band of the baked hair weight (?oldnape). Sheen: coily hair keeps a faint broad highlight (roughness 0.6, specular 0.95; ?oldsheen).',
        'Honest read: the crown and the nape are better but not transformed. The edge is finer and less level, but the hair still ends where the baked weight ends. The sheen shows from the front; the back views are in the key light\'s shade, so they stay dark there, as they physically should. Still open: a vertical UV-seam stripe down the back of the shells, and the neck seam band (with engine).',
        'vs GTA V/VI/RDR2: their short coily hair has a scalp-shadowed, wispy nape and per-coil highlights; ours is now closer in shape and edge, short of their nape detail.']
hd = Image.new('RGB', (W, 330), (24, 24, 26)); d = ImageDraw.Draw(hd); y = 12
for i, t in enumerate(head):
    for l in textwrap.wrap(t, 210 if i == 0 else 290): d.text((20, y), l, font=FB if i == 0 else F, fill=(255, 190, 110) if i == 0 else (210, 210, 210)); y += 40 if i == 0 else 30
    y += 8
out = Image.new('RGB', (W, hd.height + PH * 2)); out.paste(hd, (0, 0)); dd = ImageDraw.Draw(out)
for r, (pre, lab) in enumerate((('z', 'board 159'), ('u', 'now'))):
    for k in range(4):
        out.paste(Image.open(f'{D}/{pre}{k}.png').convert('RGB'), (k * PW, hd.height + r * PH))
        dd.rectangle((k * PW, hd.height + r * PH, k * PW + 220, hd.height + r * PH + 36), fill=(0, 0, 0)); dd.text((k * PW + 8, hd.height + r * PH + 5), lab, font=F, fill=(255, 220, 140))
out.save(sys.argv[1], quality=86); print(out.size)
