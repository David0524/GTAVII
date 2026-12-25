# Board 114: neck join after the 8 mm dissolve and neck-bone skinning. SHOTS=<dir with b114_<id>_<f|q|bq|n>.png> python3 board_114.py out.jpg
import os, sys, textwrap
from PIL import Image, ImageDraw, ImageFont, ImageEnhance
S = os.environ.get('SHOTS', 'scratch/')
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 24)
FB = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 32)
CAP = 330
ROWS = [
 ('odessa_pruitt', 'Odessa Pruitt', [
  'Front: the neck join no longer shows a speckled necklace (8 mm dissolve, was 4) and the head\'s neck follows our neck bone; the throat stays dark: measured, it matches our own neck there.',
  'Open: back 3/4 the white hair shell ends in a hard flap at the nape, with dark marks near the strap; the strap edge is still the cloth\'s grey inner face (board 113).',
  'vs GTA V/VI/RDR2: their deep skin keeps visible form in shadow (SSS, warm-neutral fill); ours is still dark and flat in the shade. Deep-skin shading is next after the flaps.']),
 ('mei_lin_chow', 'Mei-lin Chow', [
  'Front and 3/4: collar and neck read clean. Seam tone test ΔE 8.96 (open, not enforced; 12 mm dissolve took it to 10.2, so 8 mm was chosen).',
  'Open: back 3/4 a blue collar piece floats on the back of her sweater (a garment layering defect), and the back of her hair has a dark blob; night x3: the light face goes orange from the night rim.',
  'vs GTA V/VI/RDR2: hair there is layered cards with a soft silhouette; ours is a shell with hard edges. Collar layering there never shows through.']),
 ('marjorie_kell', 'Marjorie Kell', [
  'Front and 3/4: glasses sit on the temples, arms to the ears; neck join clean in the collar.',
  'Open: back 3/4 one glasses arm stands out past the back of her head (the arm\'s end isn\'t bent in behind the ear); night x3: the face goes orange from the night rim.',
  'vs GTA V/VI/RDR2: glasses arms there hook behind the ear and vanish from the back; ours shows one.']),
]
TILES = [('f', 'front, 85 mm, day'), ('q', '3/4 (yaw 40)'), ('bq', 'back 3/4 (yaw 145)'), ('n', '22:30 (brightness x3)')]
panels = []
for id_, name, lines in ROWS:
    p = Image.new('RGB', (1800, CAP + 2400), (24, 24, 26)); d = ImageDraw.Draw(p)
    d.text((20, 12), f'114  {name}', font=FB, fill=(240, 240, 240))
    wl = [w for l in lines for w in textwrap.wrap(l, 125)]
    for i, l in enumerate(wl): d.text((20, 58 + i * 30), l, font=F, fill=(210, 210, 210))
    for k, (n, lab) in enumerate(TILES):
        im = Image.open(f'{S}b114_{id_}_{n}.png').convert('RGB')
        if n == 'n': im = ImageEnhance.Brightness(im).enhance(3)
        x, y = (k % 2) * 900, CAP + (k // 2) * 1200
        p.paste(im, (x, y)); d.rectangle((x, y + 1164, x + 900, y + 1200), fill=(0, 0, 0)); d.text((x + 10, y + 1167), lab, font=F, fill=(255, 220, 120))
    panels.append(p)
out = Image.new('RGB', (1800, sum(p.height for p in panels)))
y = 0
for p in panels: out.paste(p, (0, y)); y += p.height
out.save(sys.argv[1], quality=86); print(out.size)
