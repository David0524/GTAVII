# Board 119: the patrol uniform kit (mh_uniform_patrol) vs the procedural uniform. SHOTS=<dir> python3 board_119.py out.jpg
import os, sys, textwrap
from PIL import Image, ImageDraw, ImageFont
S = os.environ.get('SHOTS', 'scratch/')
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 24)
FB = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 32)
W, CAP = 1800, 420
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
C = (150, 0, 750, 1300)
cells = []
for k, (q, nm) in enumerate([(0, 'front'), (1, '3/4'), (3, 'back')]):
    cells.append((im('b119_p_%d&nouniformkit.png' % q).crop(C), 'procedural, ' + nm, k * 600, 0, 600, 1300))
    cells.append((im('b119_p_%d.png' % q).crop(C), 'patrol kit, ' + nm, k * 600, 1300, 600, 1300))
P = [
 panel('119a  Patrol uniform: procedural (top) vs the modelled kit (bottom)', [
   'Kit mh_uniform_patrol (7,030 tris; High/Ultra, LOD 0-1 and crowd templates; Low keeps the procedural uniform): Elvaerwyn\'s shirt with tie (CC BY, allowlisted by hash per your ruling; credited in-game) and Toigo\'s suit trousers (CC0), tinted per slot: light-blue shirt, navy trousers and tie; guards grey. Duty belt laid on the kit\'s own waistband (build/dutyBelt.ts): brass buckle, keepers, closed holster at the right hip (the revolver rides there when armed), cuff case. Cap and badge plate stay ours.',
   'Open: women keep the procedural uniform (no collared blouse kit yet); the kit\'s light blue reads greyer than the procedural one; the guard\'s tie renders lighter than its fabric; grey trousers show dark seam stripes (normal map); long sleeves only. Housing and transit variants are the same kit (patches not modelled).',
   'vs GTA V/VI/RDR2: their uniforms carry patches, badges, name plates and pleats; ours now has the right cut, collar, pockets and belt, but no shoulder patch or shirt badge yet.'], cells, 2600),
 panel('119b  At 20 m: procedural (left) vs kit (right)', [
   'Six officers and guards at 20 m (26° lens; full characters, the near ring; crowd templates use the same kit vertex-coloured). The kit reads as a fitted shirt with collar and tie; the procedural one as a boxy shell with flared trousers. The second figure is a woman, still procedural.',
   'vs GTA V/VI/RDR2: at this distance theirs read as cops by silhouette and colour; ours now do too, the blue a touch grey.'],
   [(im('b119_20m&nouniformkit.png').crop((400, 400, 1200, 1000)), 'procedural', 0, 0, 900, 1200), (im('b119_20m.png').crop((400, 400, 1200, 1000)), 'patrol kit', 900, 0, 900, 1200)], 1200),
]
H = sum(p.height for p in P); B = Image.new('RGB', (W, H), (16, 16, 18)); y = 0
for p in P: B.paste(p, (0, y)); y += p.height
B.save(sys.argv[1] if len(sys.argv) > 1 else 'board_119.jpg', quality=88)
