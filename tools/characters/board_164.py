# Board 164: Delphine hair seam, Teddy hem/knees, Mayhew and Nora hair patches. DIR=<shots> python3 board_164.py out.jpg
import os, sys, textwrap
from PIL import Image, ImageDraw, ImageFont
D = os.environ['DIR']; P = '/usr/share/fonts/truetype/dejavu/DejaVuSans'
F, FB = ImageFont.truetype(P + '.ttf', 24), ImageFont.truetype(P + '-Bold.ttf', 32)
PW, PH = 900, 1200; W = PW * 5
head = ['164  HAIR SEAM, SHIRT HEM, KNEE FOLDS, HAIR PATCHES. Before (top) / after (bottom). Rig: vite dev, headless WebGL2 (no character shadows), High, claude/characters-74',
        'Delphine: hair U ran round the head by angle and wrapped at the back, so triangles there squeezed a whole turn of strands into one stripe; U now carries on past the wrap (?olduvseam). Teddy: the dark notch was the trouser seat coming through the shirt, not an alpha hole. Which piece is inner is now decided by majority over their shared area (?oldlayer). The worm marks at knees and hem were generated folds leaking to the front of the knee and onto the loose hem; removed there (?oldfolds).',
        'Mayhew, Nora: hair sheets cut chords through the skull, so the smooth inner cap or scalp showed; the hair now lifts clear, 6 mm at most (?oldhairlift). STILL OPEN: Mayhew\'s front has a smooth 3 cm band where the hair sheet stops short of his hairline; pale smudges on the back of Teddy\'s shirt; collar-line neck seams (engine). vs GTA V/VI/RDR2: no side-by-side done.']
cols = [('del', 'del_new', 'Delphine, back'), ('tb_old', 'tb_new', 'Teddy, back'), ('tf_old', 'tf_new', 'Teddy, front'), ('m2', 'm2n', 'Mayhew, back 3/4'), ('noo', 'no', 'Nora, back 3/4')]
hd = Image.new('RGB', (W, 290), (24, 24, 26)); d = ImageDraw.Draw(hd); y = 12
for i, t in enumerate(head):
    for l in textwrap.wrap(t, 220 if i == 0 else 330): d.text((20, y), l, font=FB if i == 0 else F, fill=(255, 190, 110) if i == 0 else (210, 210, 210)); y += 40 if i == 0 else 30
    y += 8
out = Image.new('RGB', (W, 290 + PH * 2)); out.paste(hd, (0, 0)); dd = ImageDraw.Draw(out)
for k, (a, b, lab) in enumerate(cols):
    for r, f in enumerate((a, b)):
        y = 290 + r * PH; out.paste(Image.open(f'{D}/{f}.png').convert('RGB'), (k * PW, y))
        dd.rectangle((k * PW, y, k * PW + 360, y + 36), fill=(0, 0, 0)); dd.text((k * PW + 8, y + 5), lab + (', after' if r else ', before'), font=F, fill=(255, 220, 140))
out.save(sys.argv[1], quality=86); print(out.size)
