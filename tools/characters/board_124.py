# Board 124: the shirt tucked under the duty belt (the sliver below the buckle). SHOTS=<dir> python3 board_124.py out.jpg
import os, sys, textwrap
from PIL import Image, ImageDraw, ImageFont
S = os.environ.get('SHOTS', 'scratch/')
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 24)
FB = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 32)
W, CAP = 1800, 420
def im(n): return Image.open(S + n).convert('RGB')
def fit(img, w, h): r = min(w / img.width, h / img.height); return img.resize((int(img.width * r), int(img.height * r)), Image.LANCZOS)
def panel(title, lines, cells, h):
    p = Image.new('RGB', (W, CAP + h), (24, 24, 26)); d = ImageDraw.Draw(p)
    d.text((20, 12), title, font=FB, fill=(240, 240, 240))
    for i, l in enumerate([w for l in lines for w in textwrap.wrap(l, 125)]): d.text((20, 58 + i * 30), l, font=F, fill=(210, 210, 210))
    for img, lab, x, y, w, hh in cells:
        t = fit(img, w - 6, hh - 6); p.paste(t, (x + (w - t.width) // 2, CAP + y + (hh - t.height) // 2))
        d.rectangle((x + 3, CAP + y + hh - 38, x + w - 3, CAP + y + hh - 3), fill=(0, 0, 0)); d.text((x + 10, CAP + y + hh - 34), lab, font=F, fill=(255, 220, 120))
    return p
B0 = (200, 300, 700, 900)
P = [
 panel('124  The shirt tucked under the duty belt: before (board 122) / after, three builds', [
   'Below the band the shirt\'s torso vertices now sit 6 mm inside the trousers: the trousers\' radius per angle and per centimetre of height, the narrowest from there up to the band, front and back sectors only (the sleeves hang at the sides). The band height now comes from the trousers\' front and back too: the suit\'s kept sleeve fragment at the sides had lifted it about 3 cm above a heavier man\'s waistband. ?notuck compares.',
   'Open: a small chip of shirt at the band\'s top edge on the heavier man; collar points a shade dark.',
   'vs GTA V/VI/RDR2: a clean tuck line under the belt, as theirs.'],
   [(im('b122_p_0.png').crop(B0), 'before (seed 9)', 0, 0, 450, 1200), (im('tk.png').crop(B0), 'after (seed 9)', 450, 0, 450, 1200),
    (im('tk12_2.png').crop(B0), 'after (seed 12, heavier)', 900, 0, 450, 1200), (im('tk12_3.png').crop(B0), 'after (guard)', 1350, 0, 450, 1200)], 1200),
]
H = sum(p.height for p in P); Bd = Image.new('RGB', (W, H), (16, 16, 18)); y = 0
for p in P: Bd.paste(p, (0, y)); y += p.height
Bd.save(sys.argv[1] if len(sys.argv) > 1 else 'board_124.jpg', quality=88)
