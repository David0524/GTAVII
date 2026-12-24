# Board 162: skin specular at F0 ~2.8% and a worn strap leather (oversight on board 158). DIR=<shots> python3 board_162.py out.jpg
import os, sys, textwrap
from PIL import Image, ImageDraw, ImageFont
D = os.environ['DIR']
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 24)
FB = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 32)
PW, PH = 900, 1200; W = PW * 4
head = ['162  SKIN SPECULAR AND STRAP LEATHER. Delphine, 85 mm, day; back 3/4 and front, before (?oldskinspec&oldstrap) / after. Rig: vite dev, claude/characters-74',
        'Skin reflects ~2.8% at normal incidence (IOR ~1.4), but both the body and the head material used the 4% default (IOR 1.5): her shoulders and back read wet and plastic. Specular intensity 0.7 on skin, on both draws so the head and body still match. The strap: matte worn leather (roughness 0.64, was the bag 0.45 semi-gloss), a little chalky and grimy.',
        'Back 3/4: mean pixel diff 0.65 (the shoulder sheen down). Front: 2.6 (the forehead and nose highlights softer). Edge wear on the strap is not in: its edges share vertices with its faces. vs GTA V/VI/RDR2: their skin sits at the same ~2.8% F0 with a soft sheen; ours now agrees.']
hd = Image.new('RGB', (W, 300), (24, 24, 26)); d = ImageDraw.Draw(hd); y = 12
for i, t in enumerate(head):
    for l in textwrap.wrap(t, 200 if i == 0 else 290): d.text((20, y), l, font=FB if i == 0 else F, fill=(255, 190, 110) if i == 0 else (210, 210, 210)); y += 40 if i == 0 else 30
    y += 8
out = Image.new('RGB', (W, hd.height + PH)); out.paste(hd, (0, 0)); dd = ImageDraw.Draw(out)
for k, (f, lab) in enumerate((('sp_old2', 'back 3/4, before'), ('sp_new2', 'back 3/4, after'), ('sp_old0', 'front, before'), ('sp_new0', 'front, after'))):
    out.paste(Image.open(f'{D}/{f}.png').convert('RGB'), (k * PW, hd.height))
    dd.rectangle((k * PW, hd.height, k * PW + 300, hd.height + 36), fill=(0, 0, 0)); dd.text((k * PW + 8, hd.height + 5), lab, font=F, fill=(255, 220, 140))
out.save(sys.argv[1], quality=86); print(out.size)
