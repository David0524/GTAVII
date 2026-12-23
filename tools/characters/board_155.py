# Board 155: head maps as KTX2 quality tiers (9.4 texture blocker, f2154cbe6) vs the 2048 WebP masters, High, 85 mm.
# DIR=<shots> python3 board_155.py out.jpg
import os, sys, textwrap
from PIL import Image, ImageDraw, ImageFont
D = os.environ['DIR']
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 24)
FB = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 32)
W = 3600
head = ['155  HEAD MAPS AS KTX2 QUALITY TIERS (9.4 texture blocker): High, 85 mm, WebP masters vs KTX2 2048 tier',
        'The 2048 WebP head maps uploaded as RGBA8, 21.3 MB each with mips. As KTX2 tiers (ETC1S colour, UASTC normal and packed data) they stay compressed on the GPU, and Low / Medium load the 512 / 1024 tiers. Cast normal and data maps stop at 1024; the leads keep 2048. Mayhew: max pixel diff 36, mean 0.41, 52 px over 16. Delphine: max 15, mean 0.13, none over 16.',
        'With heads loaded on demand (34 cast heads were loaded and uploaded up front): High, Mayhew alone, 89.1 MB uncompressed + 112 MB compressed uploads -> 25.1 + 96. vs GTA V/VI/RDR2: block-compressed textures everywhere, streamed by what is on screen; ours now are for heads. The garment kits (~95 MB compressed on High, all preloaded) are next.']
hd = Image.new('RGB', (W, 300), (24, 24, 26)); d = ImageDraw.Draw(hd); y = 12
for i, t in enumerate(head):
    for l in textwrap.wrap(t, 190 if i == 0 else 270): d.text((20, y), l, font=FB if i == 0 else F, fill=(255, 190, 110) if i == 0 else (210, 210, 210)); y += 40 if i == 0 else 30
    y += 8
p = Image.new('RGB', (W, 1200), (20, 20, 20)); d = ImageDraw.Draw(p)
for k, (f, lab) in enumerate((('fa_carl_mayhew_webp', 'Mayhew: WebP 2048 masters'), ('fa_carl_mayhew_ktx', 'Mayhew: KTX2 tiers (c 2048, n/o 1024)'), ('fa_delphine_moore_webp', 'Delphine: WebP 2048 masters'), ('fa_delphine_moore_ktx', 'Delphine: KTX2 tiers (2048)'))):
    p.paste(Image.open(f'{D}/{f}.png').convert('RGB'), (k * 900, 0))
    d.rectangle((k * 900, 0, k * 900 + 899, 36), fill=(0, 0, 0)); d.text((k * 900 + 8, 5), lab, font=F, fill=(255, 220, 140))
out = Image.new('RGB', (W, hd.height + 1200)); out.paste(hd, (0, 0)); out.paste(p, (0, hd.height)); out.save(sys.argv[1], quality=88); print(out.size)
