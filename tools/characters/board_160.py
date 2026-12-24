# Board 160: 9.4 Low texture gate (f2be66e32 on fe5e9c27): Low A/B at the cast scene's default camera; 85 mm Medium A/B.
# DIR=<shots> python3 board_160.py out.jpg
import os, sys, textwrap
from PIL import Image, ImageDraw, ImageFont
D = os.environ['DIR']
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 24)
FB = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 32)
PW, PH = 900, 1200; W = PW * 4
head = ['160  9.4 LOW TEXTURE GATE: lead_teddy KTX2 tiers + the Low cine pipeline at 512 (f2be66e32 on fe5e9c27). Rig: vite dev on that tree, 2026-12-17',
        'Low, cast scene, Teddy + Mayhew, cutscene preload, lazy heads (the game path). GPU uploads: uncompressed 23.6 -> 11.6 MB (Teddy\'s head maps had no tiers and uploaded as 1024 RGBA8 WebP, 5.3 MB each), compressed 8 -> 2.8 MB (the cine heads, kits and hair at 512, not 1024).',
        'Low at the default camera: mean pixel diff 0.041, max 45 in 82 px, indistinguishable. 85 mm on Medium (shown) and High: pixel-identical (max diff 1). vs GTA V/VI/RDR2: the low tier there drops to 512 character maps too, streamed by distance; at gameplay distance no loss is visible, as here.']
hd = Image.new('RGB', (W, 300), (24, 24, 26)); d = ImageDraw.Draw(hd); y = 12
for i, t in enumerate(head):
    for l in textwrap.wrap(t, 200 if i == 0 else 290): d.text((20, y), l, font=FB if i == 0 else F, fill=(255, 190, 110) if i == 0 else (210, 210, 210)); y += 40 if i == 0 else 30
    y += 8
out = Image.new('RGB', (W, hd.height + PH), (20, 20, 20)); out.paste(hd, (0, 0)); dd = ImageDraw.Draw(out)
for k, (f, lab) in enumerate((('before.png', 'Low, before'), ('after.png', 'Low, after'), ('before_medium.png', 'Medium 85 mm, before'), ('after_medium.png', 'Medium 85 mm, after'))):
    im = Image.open(f'{D}/{f}').convert('RGB'); out.paste(im, (k * PW, hd.height + (PH - im.height) // 2))
    dd.rectangle((k * PW, hd.height, k * PW + 360, hd.height + 36), fill=(0, 0, 0)); dd.text((k * PW + 8, hd.height + 5), lab, font=F, fill=(255, 220, 140))
out.save(sys.argv[1], quality=86); print(out.size)
