# Board 130: eyes (oversight on board 127, item 1). SHOTS=<dir> python3 board_130.py out.jpg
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
 panel('130a  Eyes close up (0.4 m) and at ~1 m: before (?oldeye) / after', [
   'Iris: brighter, with radial fibres at two scales, a lighter warm collarette round the pupil, small dark crypts and a dark limbal ring (colour from the face\'s eye colour: brown, hazel, blue, green, grey by background). Sclera: off-white, pinker and veined toward the corners, the caruncle\'s redness at the inner corner. Lid contact shadow across the top of the eye and lightly under the lower lid. Catch-light: the sky\'s reflection in the cornea (a soft window in the mirror direction, scaled by the scene\'s irradiance, so it dims with the sky at night); with no environment map the clearcoat cornea reflected nothing.',
   'On every tier that draws our eyes (they are part of every generated face, LOD 0-2). Honest gaps: no refraction or parallax under the cornea; the lids\' openings are the base mesh\'s and stay angular up close; the catch-light is a fixed window, not the actual light layout.',
   'vs GTA V/VI/RDR2: their NPC eyes have a refractive cornea and a captured iris texture; ours now read as eyes with irises and a wet highlight, not black dots.'],
   [(im('b130_c&oldeye.png'), 'before, 0.4 m', 0, 0, 900, 600), (im('b130_c.png'), 'after, 0.4 m', 900, 0, 900, 600),
    (im('b130_p0&oldeye.png'), 'before 1 m', 0, 600, 300, 300), (im('b130_p1&oldeye.png'), 'before', 300, 600, 300, 300), (im('b130_p9&oldeye.png'), 'before', 600, 600, 300, 300),
    (im('b130_p0.png'), 'after 1 m', 900, 600, 300, 300), (im('b130_p1.png'), 'after', 1200, 600, 300, 300), (im('b130_p9.png'), 'after', 1500, 600, 300, 300),
    (im('b130_4m&oldeye.png'), 'before, 4 m', 0, 900, 900, 300), (im('b130_4m.png'), 'after, 4 m', 900, 900, 900, 300)], 1200),
]
H = sum(p.height for p in P); B = Image.new('RGB', (W, H), (16, 16, 18)); y = 0
for p in P: B.paste(p, (0, y)); y += p.height
B.save(sys.argv[1] if len(sys.argv) > 1 else 'board_130.jpg', quality=88)
