# Board 118: plain MakeHuman shell vs shell cards (?shellcards), front / 3/4 / profile. SHOTS=<dir> python3 board_118.py out.jpg
import os, sys, textwrap
from PIL import Image, ImageDraw, ImageFont
S = os.environ.get('SHOTS', 'scratch/')
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 24)
FB = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 32)
W, CAP = 1800, 330
def im(n): return Image.open(S + n).convert('RGB')
def fit(img, w, h): r = min(w / img.width, h / img.height); return img.resize((int(img.width * r), int(img.height * r)))
def panel(title, lines, cells, h):
    p = Image.new('RGB', (W, CAP + h), (24, 24, 26)); d = ImageDraw.Draw(p)
    d.text((20, 12), title, font=FB, fill=(240, 240, 240))
    for i, l in enumerate([w for l in lines for w in textwrap.wrap(l, 125)]): d.text((20, 58 + i * 30), l, font=F, fill=(210, 210, 210))
    for img, lab, x, y, w, hh in cells:
        t = fit(img, w - 6, hh - 6); p.paste(t, (x + (w - t.width) // 2, CAP + y + (hh - t.height) // 2))
        d.rectangle((x + 3, CAP + y + hh - 38, x + w - 3, CAP + y + hh - 3), fill=(0, 0, 0)); d.text((x + 10, CAP + y + hh - 34), lab, font=F, fill=(255, 220, 120))
    return p
C = (150, 0, 750, 800)
def cells(id):
    out = []
    for k, (q, nm) in enumerate([(0, 'front'), (1, '3/4'), (4, 'profile')]):
        out.append((im('h9_%s_%d.png' % (id, q)).crop(C), 'shell, ' + nm, k * 600, 0, 600, 1200))
        out.append((im('h8_%s_%d.png' % (id, q)).crop(C), 'shell cards, ' + nm, k * 600, 1200, 600, 1200))
    return out
P = [
 panel('118a  Albertine: plain shell (top) vs shell cards (bottom)', [
   'This iteration: the highlight tangent follows the shell\'s flow (one band, not per card); per-card tone ±4% (was ±12%); finer, flat cards on the top (lift only on the sides); strips that end on the front edge, traced up from it. Coarse cards since b9500f23 (~12 strands each, so they no longer mip into solid quads).',
   'Verdict: NOT better from every angle. 3/4 and profile read as hair where the shell reads as a painted helmet, but the front is worse: tufts stand up off the crown, and the grey band over the forehead (the hairline region, not the cards) is still there.',
   'vs GTA V/VI/RDR2: their short set hair is authored cards with a groomed flow and a soft hairline; we have neither the flow nor the hairline yet.'], cells('albertine_cho'), 2400),
 panel('118b  Mei-lin: plain shell (top) vs shell cards (bottom)', [
   'The sides and back read as strands with a broken silhouette, and the sheen is more coherent than on board 117. But the fringe edge shows horizontal shards (the new edge strips turn sideways along the fringe), and grey patches remain on the crown in 3/4 and profile.',
   'Verdict: NOT better from every angle (the front fringe is worse). Per your rule, shell cards stay off (?shellcards) and hair is parked; police and guard kits are next. Open for the return: crown off-surface tufts, fringe-edge strip direction, the forehead band, the waved set flow (d).',
   'vs GTA V/VI/RDR2: black hair there has a dense, continuous sheen band and fine cards along the fringe edge; ours breaks into patches.'], cells('mei_lin_chow'), 2400),
]
H = sum(p.height for p in P); B = Image.new('RGB', (W, H), (16, 16, 18)); y = 0
for p in P: B.paste(p, (0, y)); y += p.height
B.save(sys.argv[1] if len(sys.argv) > 1 else 'board_118.jpg', quality=88)
