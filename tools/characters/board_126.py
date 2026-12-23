# Board 126: patrol collar and knot (oversight: "collar tone"). SHOTS=<dir> python3 board_126.py out.jpg
import os, sys, textwrap
from PIL import Image, ImageDraw, ImageFont
S = os.environ.get('SHOTS', 'scratch/')
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 24)
FB = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 32)
W, CAP = 1800, 330
def im(n): return Image.open(S + n).convert('RGB')
def fit(img, w, h): r = min(w / img.width, h / img.height); return img.resize((int(img.width * r), int(img.height * r)), Image.LANCZOS)
p = Image.new('RGB', (W, CAP + 1200), (24, 24, 26)); d = ImageDraw.Draw(p)
d.text((20, 12), '126  Patrol collar and knot: before / after (close-up, 30° lens at 0.7 m)', font=FB, fill=(240, 240, 240))
lines = ['Our four-in-hand knot was centred on the single highest tie vertex, which sat to one side: it landed beside the kit\'s own knot as a dark block, and the left collar point overlapped it. It is now centred on the tie\'s top 2 cm, between two symmetric points. The points take the outfit colour x1.1 (the kit shirt beside them carries its texture\'s shading lift), so they no longer read a shade darker.',
         'The leaves also sit 5.5 mm off the shirt (the highest of their corner and mid-edge samples): at 3.5 mm the shirt poked through each as a faint V.',
         'vs GTA V/VI/RDR2: their collars are modelled with the shirt; ours are added leaves, now matching in tone and placement at conversation distance.']
for i, l in enumerate([w for l in lines for w in textwrap.wrap(l, 125)]): d.text((20, 58 + i * 30), l, font=F, fill=(210, 210, 210))
for k, (n, lab) in enumerate([('col.png', 'before'), ('col2.png', 'after')]):
    t = fit(im(n).crop((125, 60, 575, 600)), 894, 1194); p.paste(t, (k * 900 + (900 - t.width) // 2, CAP + (1200 - t.height) // 2))
    d.rectangle((k * 900 + 3, CAP + 1162, k * 900 + 897, CAP + 1197), fill=(0, 0, 0)); d.text((k * 900 + 10, CAP + 1166), lab, font=F, fill=(255, 220, 120))
p.save(sys.argv[1] if len(sys.argv) > 1 else 'board_126.jpg', quality=88)
