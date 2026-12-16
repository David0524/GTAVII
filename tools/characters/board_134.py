# Board 134: the catch-light (board-130 item 2). SHOTS=<dir> python3 board_134.py out.jpg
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
 panel('134a  Catch-light, close up: before (?oldcatch) / after (seed 12, 0.9 m, 24 deg lens)', [
   'The fixed hard disc becomes a soft window, wider than tall: a rounded rectangle round the mirror direction of the dominant light, its edge fading over half its size. Each frame (updateCatchLight) the window points at the brightest directional light when it is on the viewer’s side of the face, pulled at most 60% from the sky above the camera (a full pull put the glint off the visible cornea on half the faces), and is kept inside the lids’ opening. A sun window is smaller and a little brighter; a sky window broader and softer.',
   'Brightness: the glint’s light (linear luminance above the iris, summed over the eye band) is 50% of before (91 against 182); its peak 227 against 241 on screen, and 7 pixels over 200 against a 64-pixel saturated disc. Strength from the sky’s irradiance as before, so it dims at night.',
   'vs GTA V/VI/RDR2: their corneas reflect a real environment (probes, screen-space) with refraction under it; ours is a placed window that follows the key light, with no refraction. Honest gap: no reflection of nearby objects or lamps at night.'],
   [(im('h12oldcatch.png').crop((380, 470, 820, 610)), 'before', 0, 0, 1800, 600), (im('h12.png').crop((380, 470, 820, 610)), 'after', 0, 600, 1800, 600)], 1200),
 panel('134b  At 1 m (85 mm portrait): before / after, seeds 12, 9 and 4', [
   'At conversational distance the glint reads as a small soft highlight on the cornea, not a white dot; on deep-set or heavily lidded eyes (seed 4) it is faint, as the lid shadows the cornea.',
   'vs GTA V/VI/RDR2: their NPC eyes at 1 m show a soft environment highlight too; ours is now in that register rather than a sticker.'],
   [(im('p%s%s.png' % (k, o)).crop((300, 250, 900, 550)), ('before' if o else 'after') + ' seed ' + k, i * 600, (1 if not o else 0) * 600, 600, 600) for i, k in enumerate(['12', '9', '4']) for o in ['oldcatch', '']], 1200),
]
H = sum(p.height for p in P); B = Image.new('RGB', (W, H), (16, 16, 18)); y = 0
for p in P: B.paste(p, (0, y)); y += p.height
B.save(sys.argv[1] if len(sys.argv) > 1 else 'board_134.jpg', quality=88)
