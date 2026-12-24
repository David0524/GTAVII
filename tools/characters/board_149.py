# Board 149: stitch gate after the level neck top and cap: all 29 at 50 mm 3/4, 1800x2400 downsampled 2x (supersampled,
# no TAA), labelled with tools/characters/neck-backfaces.ts counts. DIR=<shots> python3 board_149.py out.jpg
import os, sys, json, textwrap
from PIL import Image, ImageDraw, ImageFont
D = os.environ['DIR']
ROOT = os.path.dirname(os.path.abspath(__file__))
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 22)
FB = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 30)
cnt = json.load(open(os.path.join(ROOT, '../../shots/characters/neck_backfaces.json')))['heads']
ids = list(cnt.keys())
W, CW, CH = 2000, 400, 350
fails = sum(1 for v in cnt.values() if v > 0)
head = [f'149  STITCH GATE: automated count still FAILS ({fails} of 29 above 0, max {max(cnt.values())} px at 900x1200); by eye the dark ring is gone, 3 heads show a pale slab.',
        'Since 148: our neck top is a level edge under the head\'s dissolve (vertices snapped, not whole triangles dropped; head-part triangles kept under the band; no chin-flap cull all round), radius-clamped so a chin underside never stands out, band 10 mm, plus a two-sided skin cap inside the top. Frames: 1800x2400 downsampled 2x (supersampled, no TAA). Labels: yellow px (our skin\'s back faces) within 20 px of the head at 900x1200.',
        'What is left is 1-px silhouette slivers: our neck\'s rim behind the nape where the head is narrower, and the neck/collar contour (a collar off the neck: garment fit). By eye: the dark ring is gone, BUT a pale slab under the jaw remains on Gordon (18), Janos (24) and Gus (9): our level neck top still stands out of the head\'s narrower neck under the chin; faint light grain on several others. vs GTA V/VI/RDR2: one skin mesh, no seam at all.']
hd = Image.new('RGB', (W, 330), (24, 24, 26)); d = ImageDraw.Draw(hd); y = 12
for i, t in enumerate(head):
    for l in textwrap.wrap(t, 112 if i == 0 else 150): d.text((20, y), l, font=FB if i == 0 else F, fill=(255, 190, 110) if i == 0 else (210, 210, 210)); y += 36 if i == 0 else 27
    y += 10
panels = [hd]
for part in range((len(ids) + 9) // 10):
    sub = ids[part * 10:(part + 1) * 10]
    p = Image.new('RGB', (W, 2 * CH), (20, 20, 20)); d = ImageDraw.Draw(p)
    for k, id in enumerate(sub):
        box = (440, 700, 1240, 1400) if id != 'claudette_bijou' else (440, 500, 1240, 1200)
        x, y = (k % 5) * CW, (k // 5) * CH; p.paste(Image.open(f'{D}/{id}.png').convert('RGB').crop(box).resize((CW, CH), Image.LANCZOS), (x, y))
        n = cnt[id]; d.rectangle((x, y, x + CW - 1, y + 28), fill=(0, 0, 0))
        d.text((x + 6, y + 3), f'{part * 10 + k + 1} {id}: {n} px', font=F, fill=(120, 230, 120) if n == 0 else (255, 200, 90) if n < 10 else (255, 110, 100))
    panels.append(p)
out = Image.new('RGB', (W, sum(p.height for p in panels)), (24, 24, 26)); y = 0
for p in panels: out.paste(p, (0, y)); y += p.height
out.save(sys.argv[1], quality=86); print(out.size)
