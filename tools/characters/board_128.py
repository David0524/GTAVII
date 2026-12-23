# Board 128: the patrol cap (oversight on board 125). SHOTS=<dir> python3 board_128.py out.jpg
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
V = [(0, 'front'), (1, '3/4'), (3, 'back')]
P = [
 panel('128a  Patrol cap: before (top) / after (bottom)', [
   'A 1970s bell-crown cap: worn low (band 1.4 cm lower, the visor over the eyes); a 4.4 cm black ribbed mohair band; a navy wool crown (fine twill, a little sheen, the outfit navy lifted 18%) that flares early to ~1.2x into a shallow flat top, its front lifted over the visor (the old crown flared 20% into a 9 cm dome); a patent-leather visor and chin strap (roughness 0.1) with two nickel buttons; a nickel cap shield with a raised centre on the band (generic, no crest). The crown is tipped with the band: the untipped crown left a gap at the front that showed its lit inside as a copper arc. ?oldcap compares.',
   'Open: the patent visor highlight needs a brighter environment than this scene has; the cap is still a lathe, without the stitched quarters of a real crown.',
   'vs GTA V/VI/RDR2: their caps are modelled assets with stitched crowns and real badges; ours now reads as a navy peaked cap with a shield, not a black block.'],
   [(im('cap_%d%s.png' % (q, v)), ('before ' if v else 'after ') + lab, k * 600, r * 600, 600, 600) for r, v in enumerate(['&oldcap', '']) for k, (q, lab) in enumerate(V)], 1200),
 panel('128b  At 20 m (9° lens): before / after', [
   'Five officers and guards (guards share the cap). Before: flat black blocks. After: a navy crown over a black band, the shield catching the light.',
   'vs GTA V/VI/RDR2: at street distance their caps read as navy with a bright badge; ours now do.'],
   [(im('cap20&oldcap.png'), 'before', 0, 0, 1800, 600), (im('cap20.png'), 'after', 0, 600, 1800, 600)], 1200),
]
H = sum(p.height for p in P); B = Image.new('RGB', (W, H), (16, 16, 18)); y = 0
for p in P: B.paste(p, (0, y)); y += p.height
B.save(sys.argv[1] if len(sys.argv) > 1 else 'board_128.jpg', quality=88)
