# Board 117: layered strand cards over the MakeHuman hair shell (?shellcards), work in progress. SHOTS=<dir> python3 board_117.py out.jpg
import os, sys, textwrap
from PIL import Image, ImageDraw, ImageFont
S = os.environ.get('SHOTS', 'scratch/')
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 24)
FB = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 32)
W, CAP = 1800, 300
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
P = [
 panel('117a  Albertine: layered strand cards over the shell (?shellcards, off by default)', [
   'Ribbons traced along the MakeHuman shell\'s own strand flow (uv gradient), in three layers (inner wide, outer narrow and lifted toward the tip), strand texture through alpha-to-coverage, tips tapering and fading, stopping at the shell\'s open edge. The shell stays under as coverage. On the crown under a hat the cards lie flat (the pillbox no longer clips).',
   'Better in 3/4: strands and a broken silhouette instead of a painted grey helmet. Open: the front still shows a bare grey band at the hairline and a disordered crown; the brief says "set in neat waves, pinned at the sides", which this does not yet read as.',
   'vs GTA V/VI/RDR2: their hair is authored card layers per cut with a coherent flow and a soft hairline; this is the first procedural step toward that, not there yet.'],
   [(im('h0_albertine_cho_0.png').crop(C), 'before (shell), front', 0, 0, 900, 1200), (im('h4_albertine_cho_0.png').crop(C), 'shell cards, front', 900, 0, 900, 1200),
    (im('h0_albertine_cho_1.png').crop(C), 'before (shell), 3/4', 0, 1200, 900, 1200), (im('h4_albertine_cho_1.png').crop(C), 'shell cards, 3/4', 900, 1200, 900, 1200)], 2400),
 panel('117b  Mei-lin: the same, on the MakeHuman bob', [
   'Strands at the silhouette and along the sides read as hair rather than a moulded shell, and the fringe edge breaks up.',
   'Worse in one respect: blocky grey sheen patches across the top. The lifted outer cards catch the sky at scattered angles, so the highlight breaks into rectangles instead of one coherent band. That is why it stays behind the flag. Next: lift and highlight follow the shell\'s normal and flow (a single anisotropic band), finer cards on top, and the bare band at the front hairline.',
   'vs GTA V/VI/RDR2: black hair there has a continuous sheen band and dense fine cards; ours does not yet.'],
   [(im('h0_mei_lin_chow_0.png').crop(C), 'before (shell), front', 0, 0, 900, 1200), (im('h4_mei_lin_chow_0.png').crop(C), 'shell cards, front', 900, 0, 900, 1200),
    (im('h0_mei_lin_chow_1.png').crop(C), 'before (shell), 3/4', 0, 1200, 900, 1200), (im('h4_mei_lin_chow_1.png').crop(C), 'shell cards, 3/4', 900, 1200, 900, 1200)], 2400),
]
H = sum(p.height for p in P); B = Image.new('RGB', (W, H), (16, 16, 18)); y = 0
for p in P: B.paste(p, (0, y)); y += p.height
B.save(sys.argv[1] if len(sys.argv) > 1 else 'board_117.jpg', quality=88)
