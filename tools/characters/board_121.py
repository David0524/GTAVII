# Board 121: the buzz cut on the body's own scalp (oversight queue item 1). SHOTS=<dir> python3 board_121.py out.jpg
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
crop = lambda n: im(n).crop((945, 130, 1045, 230))
P = [
 panel('121a  Buzz cut on the body\'s own scalp: hatless (top), capped (bottom)', [
   'The buzz shell now comes from the body\'s own head triangles and normals, cut at the hairline and flattened under the hat band, instead of MakeHuman\'s hair helper (a bowl that stood off the skull and hung below the cap at the back as a flap, board 120). Its strand coordinates run around the head\'s x axis, so the wrap points into the neck: the back no longer shows UV-seam lines.',
   'Open: from the front the top reads as flat grey (the solid root layer plus the outer layers fading at grazing angles; the old helper shell did the same); the patrol-kit sleeve stripes are next.',
   'vs GTA V/VI/RDR2: their buzz cuts are a scalp texture plus a thin shell that follows the head exactly; ours now follows the head the same way, the strand breakup at the front is still weaker.'],
   [(im('bz_%d%s.png' % (q, h)), ('hatless ' if h else 'capped ') + lab, k * 600, r * 600, 600, 600) for r, h in enumerate(['&nohat', '']) for k, (q, lab) in enumerate(V)], 1200),
 panel('121b  At 20 m (9° lens): front, and the sergeant from behind (new / hatless / old helper shell)', [
   'Six officers and guards at 20 m. Under the cap the grey nape now sits inside the head\'s silhouette; the old helper shell showed a wider band with dark vertical seam lines.',
   'Cost: Low is flat (crowd bench n=400, quality=low: the same 94,220 / 93,922 tris in paired runs, CPU median 0.3–0.4 ms either way); High\'s mid ring is +3.0k tris (+0.9% of the frame).',
   'vs GTA V/VI/RDR2: at street distance their caps sit on a clean nape line; ours now does too.'],
   [(im('bz20_20.png'), 'front, capped', 0, 0, 1800, 600),
    (crop('bz20_-20.png'), 'back: new', 0, 600, 600, 600), (crop('bz20_-20&nohat.png'), 'back: hatless', 600, 600, 600, 600), (crop('bz20_-20&oldbuzz.png'), 'back: old helper shell', 1200, 600, 600, 600)], 1200),
]
H = sum(p.height for p in P); B = Image.new('RGB', (W, H), (16, 16, 18)); y = 0
for p in P: B.paste(p, (0, y)); y += p.height
B.save(sys.argv[1] if len(sys.argv) > 1 else 'board_121.jpg', quality=88)
