# Board 123: women police and guards on the patrol kit (oversight queue item 5). SHOTS=<dir> python3 board_123.py out.jpg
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
C = (150, 0, 750, 1300)
P = [
 panel('123a  A woman guard: our procedural uniform (before) and the patrol kit (front / 3/4 / back)', [
   'No new asset: the CC0/CC-BY MakeHuman packs already fetched (shirts 01-03, dresses 01) hold no collared blouse (their women\'s tops are peasant, lace-up, tank and crop tops). MakeHuman clothes follow the body\'s shape targets, so the men\'s patrol kit (Elvaerwyn\'s shirt with tie, CC-BY, already logged; Toigo\'s trousers, CC0) fits women too, with the front drape so the shirt hangs from the bust instead of shrink-wrapping it. ?nouniformkitw compares.',
   'Duty belt: on women the draped shirt stood past the band\'s radius cap and the shirt\'s coarse rows crossed the band unsampled; both showed as gaps in the belt. The cap now applies only at the sides (the sleeves), and shirt vertices are sampled 3 cm past the band.',
   'vs GTA V/VI/RDR2: their women officers wear a cut of their own (darts, a shorter tail); ours is the men\'s cut on a woman\'s body, which reads right at street distance and as a fitted shirt up close.'],
   [(im('wk_before.png').crop(C), 'before (procedural)', 0, 0, 450, 1300)] + [(im('wk_%d.png' % q).crop(C), lab, 450 + k * 450, 0, 450, 1300) for k, (q, lab) in enumerate([(0, 'front'), (1, '3/4'), (3, 'back')])], 1300),
 panel('123b  At 20 m (9° lens): three seeds of six officers and guards, men and women on the same kit', [
   'Every uniformed figure now reads as the same 1974 uniform: collared shirt, tie, belt, straight trousers. Before, the women stood out in a boxy shell with flared trousers (board 122c, second figure).',
   'Open: the men\'s shirt sliver below the buckle (seed 12, third figure); collar points a shade dark.',
   'vs GTA V/VI/RDR2: their patrol groups read as one uniform at street distance; ours now do.'],
   [(im('w20_%d.png' % sd), 'seed %d' % sd, 0, i * 600, 1800, 600) for i, sd in enumerate([9, 12, 15])], 1800),
]
H = sum(p.height for p in P); B = Image.new('RGB', (W, H), (16, 16, 18)); y = 0
for p in P: B.paste(p, (0, y)); y += p.height
B.save(sys.argv[1] if len(sys.argv) > 1 else 'board_123.jpg', quality=88)
