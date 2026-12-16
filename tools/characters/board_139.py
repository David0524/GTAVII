# Board 139: near-ring cloth, oversight item h (board 135). SHOTS=<dir> python3 board_134.py out.jpg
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
K = ['12', '4', '15', '7']
P = [
 panel('139a  Near-ring garments at about 4 m: before (?oldclothlod) / after', [
   'Cause: our procedural garments at the near ring\u2019s LOD 1 were cut from the body\u2019s LOD 3 (lod + 2), a very coarse base: jackets and coats broke into shredded flaps (the doctor\u2019s coat, seed 15), lapels and ties into shards (seed 7), shirts into faceted shells. LOD 1 now cuts them from the body\u2019s LOD 2, as LOD 0 does, and drapes as LOD 0 does (120 Taubin passes, shoulder caps, chest shave); the rest of each sleeve is now draped too, to just above a pinned wrist (up to 6 mm of muscle shaved under the sleeve). Cost: +3k triangles per near pedestrian (the 10-person scene 124.6k to 154.6k); crowd templates (LOD 2+) are unchanged.',
   'Honest gaps: LOD 1 now matches LOD 0, and both still print muscle where the drape may not shave: a woman\u2019s jacket over a muscular build (no shave on a bust: seed 4\u2019s bellhop shows abdominals), and trousers (legs are not draped: thighs show). Next for cloth: a bust-safe shave below the bust line and a leg drape for trousers, then crease normals at near range.',
   'vs GTA V/VI/RDR2: their crowd clothing is authored meshes with baked folds over a separate body; ours is cut from the body, now without the shredding.'],
   [(im('f%s%s.png' % (k, o)).crop((200, 150, 700, 1150)), ('before ' if o else 'after ') + 'seed ' + k, i * 450, (0 if o else 600), 450, 600) for i, k in enumerate(K) for o in ['oldclothlod', '']], 1200),
]
H = sum(p.height for p in P); B = Image.new('RGB', (W, H), (16, 16, 18)); y = 0
for p in P: B.paste(p, (0, y)); y += p.height
B.save(sys.argv[1] if len(sys.argv) > 1 else 'board_139.jpg', quality=88)
