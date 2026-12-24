# Board 166: the ICT neck seam: neck shaded as eyeball, and the notched outline. DIR=<shots> python3 board_166.py out.jpg
import os, sys, textwrap
from PIL import Image, ImageDraw, ImageFont
D = os.environ['DIR']; P = '/usr/share/fonts/truetype/dejavu/DejaVuSans'
F, FB = ImageFont.truetype(P + '.ttf', 26), ImageFont.truetype(P + '-Bold.ttf', 36)
PW, PH = 900, 1200; W = PW * 5
head = ['166  NECK SEAM: THE STRIP WAS SHADED AS AN EYEBALL. Before (top) / after (bottom). Rig: vite dev, headless WebGL2 (no character shadows), High, claude/characters-74',
        'Cause of the dark strip: the lowest rows of an ICT neck fall outside the painted maps, where roughness reads 0. The head material takes roughness below 0.1 for an eyeball: it capped the brightness and switched the skin lighting off, up to a saw-tooth line of map edge (?ictdbg=eye paints it magenta). Eyes are now excluded from the neck band (?eyeneck: before). All ICT heads share this material.',
        'The notches in the outline (Delphine) were geometry: the head\'s last 8 mm were pulled down abruptly over the body; now eased over 14 mm (?dropstep: before). Seam test: 0 open edges on six heads. STILL OPEN: small teeth where Delphine\'s neck meets the shoulders; Mayhew\'s nape, where our body\'s skin stands in front of the head\'s (right). vs GTA V/VI/RDR2: no side-by-side done.']
cols = [('a', 'Delphine, back'), ('b', 'Nora, 50 mm 3/4'), ('c', 'Ruth, 50 mm 3/4'), ('d', 'Mayhew, 50 mm 3/4'), ('e', 'Mayhew, back')]
hd = Image.new('RGB', (W, 300), (24, 24, 26)); d = ImageDraw.Draw(hd); y = 12
for i, t in enumerate(head):
    for l in textwrap.wrap(t, 200 if i == 0 else 300): d.text((20, y), l, font=FB if i == 0 else F, fill=(255, 190, 110) if i == 0 else (210, 210, 210)); y += 46 if i == 0 else 33
    y += 8
out = Image.new('RGB', (W, 300 + PH * 2)); out.paste(hd, (0, 0)); dd = ImageDraw.Draw(out)
for k, (f, lab) in enumerate(cols):
    # the neck, enlarged: 2x (backs), 3.3x (50 mm)
    for r in (0, 1):
        im = Image.open(f'{D}/{f}{r}.jpg'); box = (225, 480, 675, 1080) if f in 'ae' else (270, 390, 540, 750)
        yy = 300 + r * PH; out.paste(im.crop(box).resize((PW, PH), Image.LANCZOS), (k * PW, yy)); dd.rectangle((k * PW, yy, k * PW + 420, yy + 40), fill=(0, 0, 0)); dd.text((k * PW + 8, yy + 5), lab + (', after' if r else ', before'), font=F, fill=(255, 220, 140))
out.save(sys.argv[1], quality=86); print(out.size)
