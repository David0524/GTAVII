# Board 136: Ultra strand hair for the leads, measured (board-132 decision, item 4). SHOTS=<dir> python3 board_134.py out.jpg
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
 panel('136a  Strand hair on the leads, Ultra: cards (?nostrands) / strands, Nick at 0.9 m', [
   'Measured with the three leads spawned through the worker path (spawnAsync), Ultra, GC before the reading, precise heap: 104.3 MB with strands off, 555.8 MB with them on: +452 MB, against your 150 MB bar. All of it is Nick: his slicked style builds 950k strand triangles (1,260 MB of vertex attributes before upload counting every material attribute); Teddy (side part) and Delphine (short afro, authored hair) get no strand LOD. His build: 2.98 s against 0.58 s; the strands themselves are generated in the worker, the 2.4 s extra is main-thread meshing, sliced (worst slice 40 ms), so it can sit under the veil.',
   'So it does not pass as built. Strands are now Ultra-only (they were on for heroes at Medium and High too, inside the High heap). To get under 150 MB: a compact strand vertex (position, skin, strand coordinate: ~60 B against ~160 B), CPU arrays released after the upload (perf\u2019s ask for the crowd templates too), and ~60% of the strand density on the slick style; estimate 80-120 MB for Nick. Not done: waiting on your call.',
   'vs GTA V/VI/RDR2: their cut-scene heroes carry groomed strand or high-density card hair with authored clumping; ours at 0.9 m now reads closer to that than the cards. Also found: the cards on Nick show his Rocketbox head\u2019s dark painted hair through the gaps (left), which High now shows; fixing it next.'],
   [(im('n_qualityultranostrands.png').crop((200, 0, 1000, 800)), 'cards (High and below; Ultra with ?nostrands)', 0, 0, 900, 900), (im('n_qualityultra.png').crop((200, 0, 1000, 800)), 'strands (Ultra)', 900, 0, 900, 900),
    (im('l_qualityultranostrands.png'), 'the three leads, cards', 0, 900, 900, 300), (im('l_qualityultra.png'), 'the three leads, Nick on strands', 900, 900, 900, 300)], 1200),
]
H = sum(p.height for p in P); B = Image.new('RGB', (W, H), (16, 16, 18)); y = 0
for p in P: B.paste(p, (0, y)); y += p.height
B.save(sys.argv[1] if len(sys.argv) > 1 else 'board_136.jpg', quality=88)
