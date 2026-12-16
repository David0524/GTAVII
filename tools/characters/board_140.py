# Board 140: occupants on High, moustache cards, afro holes (oversight order 16:36). SHOTS=<dir> python3 board_140.py out.jpg
import os, sys, textwrap
from PIL import Image, ImageDraw, ImageFont
S = os.environ.get('SHOTS', 'scratch/')
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 24)
FB = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 32)
W, CAP = 1800, 330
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
MOUTH = (240, 540, 660, 860)
P = [
 panel('140a  Occupants, cigar store: Low / High (local merge of all branches)', [
   'Cause: not a High-only gate. On SwiftShader High the character factory is created ~96 s after whenIdle() (crowd first template at idle+100 s, load mark ‘characters’ at 150.7 s vs idle 47 s); a capture at idle+6 s has no crowd at all. Low’s smaller downloads make it in time.',
   'Once the crowd is up, all 7 occupants draw on High (right, after crowdWhenReady(‘pool’)). Fix on our side: an occupant’s class template jumps the bake queue: all 7 on their own work dress at 10 templates ready, was ~76 of 80 (?oldoccorder). Rigs: wait for crowdWhenReady.',
   'vs GTA V/VI/RDR2: their interiors stream occupants with the room; ours depend on the shared crowd pool, now prioritised for occupants.'],
   [(im('occ_low.png'), 'Low, idle + 6 s', 0, 0, 900, 900), (im('occ_high.png'), 'High, crowd pool ready', 900, 0, 900, 900)], 900),
 panel('140b  Moustache (occupants seed 15, focus 1): shells (?mousshell) / cards LOD 1 / cards LOD 0', [
   'Shells read as a dark smudge on the lip. Now strand cards in the scalp hair’s colour and card texture (soft card alpha, tips fade), roots scattered over the mask, combed down and out, kept above the lip seam. 520 cards at LOD 0, 300 at LOD 1.',
   'Honest gaps: at LOD 1 the philtrum stays bare (a parted moustache) and the edge is blocky headless (no MSAA: alpha-to-coverage is a hard cut here). Beard, goatee and horseshoe stay shells.',
   'vs GTA V/VI/RDR2: their facial hair is authored card sets per style; ours is generated per face from the mask.'],
   [(im(n), lab, i * 600, 0, 600, 700) for i, (n, lab) in enumerate([('m_old.png', 'shells (before)'), ('m_new1.png', 'cards, LOD 1'), ('m_new.png', 'cards, LOD 0')])]
   + [(im(n).crop(MOUTH), lab, i * 600, 700, 600, 520) for i, (n, lab) in enumerate([('m_old.png', 'shells, mouth'), ('m_new1.png', 'LOD 1, mouth'), ('m_new.png', 'LOD 0, mouth')])], 1220),
 panel('140c  Afro: holes through the mass, before (?oldcoily) / after', [
   'Not texture fringing: the strand textures are data maps (tone and alpha), so nothing bleeds. The white patches were the sky through the shell stack: 10 shells over ~10 cm, its sides seen edge-on, where the graze fade and the outer thinning both removed coverage.',
   'Coily shells now keep more coverage outward (threshold 0.55 h, was 0.75 h) and fade only when nearly edge-on (|n·v| 0.02-0.14, was 0.12-0.45). The silhouette still breaks into tufts.',
   'vs GTA V/VI/RDR2: their afros are dense authored card volumes; ours is a procedural shell volume.'],
   [(im('a_old.png'), 'before', 0, 0, 900, 1200), (im('a_new.png'), 'after', 900, 0, 900, 1200)], 1200),
]
H = sum(p.height for p in P); B = Image.new('RGB', (W, H), (16, 16, 18)); y = 0
for p in P: B.paste(p, (0, y)); y += p.height
B.save(sys.argv[1] if len(sys.argv) > 1 else 'board_140.jpg', quality=88)
