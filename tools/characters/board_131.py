# Board 131: skin shading (oversight on board 127, item 2). SHOTS=<dir> python3 board_131.py out.jpg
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
P = [
 panel('131a  Skin: forehead close-up (0.5 m), ~1 m and 4 m: before (?oldskin) / after', [
   'Pores: small pits (cellular noise) over a fine grain, larger and deeper on the T-zone, instead of noise bumps (orange peel up close). Forehead lines: a few uneven grooves, phase-warped and broken along their length, at 60% strength, instead of an even sine (painted stripes). T-zone (forehead centre, nose): oilier, roughness down to 0.44 there only. Eyelids: slightly pinker and darker, less pink on deep skin. Lips keep their tint. Pre-integrated diffuse (curvature wrap) and the dual-lobe specular were already in the skin lighting.',
   'New per-vertex masks: T-zone (the skin-detail coordinate\'s fraction, continuous so it interpolates) and eyelids (skin\'s free 4th m0). Honest gaps: no wrinkle normal map (the grooves are procedural, still fairly regular up close); the photographic skin detail shows soft blotches at the temples (as before); at 1 m the change is subtle.',
   'vs GTA V/VI/RDR2: their faces use scanned albedo/normal/roughness maps per head; ours is procedural detail on a base mesh, closer to theirs at 1 m than at 0.5 m.'],
   [(im('b131_c&oldskin.png'), 'before, 0.5 m', 0, 0, 900, 600), (im('b131_c.png'), 'after, 0.5 m', 900, 0, 900, 600),
    (im('b131_p0&oldskin.png'), 'before 1 m', 0, 600, 300, 300), (im('b131_p1&oldskin.png'), 'before', 300, 600, 300, 300), (im('b131_p9&oldskin.png'), 'before', 600, 600, 300, 300),
    (im('b131_p0.png'), 'after 1 m', 900, 600, 300, 300), (im('b131_p1.png'), 'after', 1200, 600, 300, 300), (im('b131_p9.png'), 'after', 1500, 600, 300, 300),
    (im('b131_4m&oldskin.png'), 'before, 4 m', 0, 900, 900, 300), (im('b131_4m.png'), 'after, 4 m', 900, 900, 900, 300)], 1200),
]
H = sum(p.height for p in P); B = Image.new('RGB', (W, H), (16, 16, 18)); y = 0
for p in P: B.paste(p, (0, y)); y += p.height
B.save(sys.argv[1] if len(sys.argv) > 1 else 'board_131.jpg', quality=88)
