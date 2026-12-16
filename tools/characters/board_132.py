# Board 132: card-sheet hair options and scanned-head coverage (oversight on board 127, items 3-4). SHOTS=<dir> python3 board_132.py out.jpg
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
 panel('132a  A shag at ~1 m, LOD 0: our cards (now) / shells only (?nocards) / strands (?npcstrands)', [
   'Cards read as sheets. Shells only (retiring the cards) read as a streaked wig: worse. Strands read as hair, but over six characters the scene heap went 242 -> 497 MB (~+40 MB each) and the build 1.1 -> 2.1 s: no fit for NPCs under the High budget (<= 60 MB for characters). Not shipped; the two flags stay for comparison.',
   'Proposal: put the authored MakeHuman CC0 hair meshes (the cast\'s, below) on near NPCs at LOD 0-1 in place of our cards: one textured mesh per style (bob01/02, long01, ponytail01, braid01, short01-04, afro01), fitted to the body like a garment. Needs the worker build and preloading; your call before I start.',
   'vs GTA V/VI/RDR2: their NPC hair is authored card hair with good alpha and anisotropic shading; MakeHuman\'s is the closest asset we have under the licence gate.'],
   [(im('hm_1.png'), 'cards (now)', 0, 0, 600, 600), (im('hm_1&nocards.png'), 'shells only', 600, 0, 600, 600), (im('hm_1&npcstrands.png'), 'strands', 1200, 0, 600, 600),
    (im('cast_0.png'), 'cast: ICT head + MakeHuman hair', 0, 600, 600, 600), (im('cast_1.png'), 'cast', 600, 600, 600, 600), (im('cast_2.png'), 'cast', 1200, 600, 600, 600)], 1200),
 panel('132b  Scanned-quality heads: who gets one', [
   'Pool: 54 heads (44 Rocketbox, MIT; 10 synthesised ICT-FaceKit identities, MIT). Supporting cast (52; the three leads have their own heads): 23 get a scanned-quality head (5 baked identities of their own, 18 matched Rocketbox pool faces); 29 fall back to our generated head, mostly fair-skinned men 33-74 and several women and older Black and Asian characters (Mayhew, Lisle, Calloway, Hollis, Baek, Varelas, Haines, Bijou, Finch, Cho, Pelletier, Krause...): the pool\'s ancestry / age / skin-tone gates (CIELAB dE <= 12 on the loose pass) reject every face. Near ring (crowd bench, n=400): High 5 of 8 scanned (2 ICT, 3 Rocketbox), Ultra 6 of 10.',
   'Next for the 29: bake synthesised ICT identities for them as for Odessa, Mei-lin and Marjorie (tools/characters/ict_leads.json; synthesised shapes only, never fitted to photographs), older fair men first.',
   'vs GTA V/VI/RDR2: every named character there has a scanned head; ours: 23 of 52 today.'],
   [(im('b131_p0.png'), 'a generated head (what the 29 get)', 0, 0, 600, 600), (im('cast_0.png'), 'a baked ICT identity (Marjorie)', 600, 0, 600, 600), (im('cast_2.png'), 'a baked ICT identity (Albertine)', 1200, 0, 600, 600),
    (im('ch_high.png'), 'crowd bench, High', 0, 600, 900, 600), (im('ch_ultra.png'), 'crowd bench, Ultra', 900, 600, 900, 600)], 1200),
]
H = sum(p.height for p in P); B = Image.new('RGB', (W, H), (16, 16, 18)); y = 0
for p in P: B.paste(p, (0, y)); y += p.height
B.save(sys.argv[1] if len(sys.argv) > 1 else 'board_132.jpg', quality=88)
