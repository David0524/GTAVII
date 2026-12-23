# Board 138: crowd faces, oversight items a-g (boards 133/135). SHOTS=<dir> python3 board_134.py out.jpg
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
K = ['12', '9', '4', '15']
C = (150, 100, 750, 700)
P = [
 panel('138a  Near-ring faces at 85 mm, front: before (?oldheadlod&oldmouthrest&oldspeckle&oldmoustache) / after', [
   '(a) Facets: a near pedestrian at LOD 1 drew its body from the index LOD 2, so the face was decimated (low-poly jaw, cheek and nose, and most of the mouth wedge). Generated heads now take the head and neck one index LOD finer (majority part per triangle; seam at the neck base, under collars): +2.1k triangles per near ped (7.8k to 9.9k). Substituted heads keep theirs (the mixed seam opened edges at the ICT stitch: the neck-seam test caught it). (b) Mouth: the base mesh rests with the corners down; corners lifted to level (less with age), lips a little fuller, as offsets on the drawn values (every other feature unchanged per seed).',
   '(c) Speckle: the CC0 skin strip\u2019s tiles carry pixel noise, read at 1.8x contrast; now two mips softer at 1.4x, and freckles, stubble and age spots fade to their mean coverage as the pixel footprint grows. Honest gap: no CC0 scanned pore normal or cavity map in the repo yet; the fine relief is the regional procedural pores. (d) Moustache (seed 15): three sparser layers of finer vertical strands (density 0.8 at 2,400 per metre, edge feathered over half the region), skin showing between. Still shell strands, not textured cards.',
   'vs GTA V/VI/RDR2: their crowd faces are authored scans with baked normal detail and a neutral rest; ours are now smooth at 85 mm with a level mouth, but carry no scanned micro-normal.'],
   [(im('p%s%s.png' % (k, o)).crop(C), ('before ' if o else 'after ') + 'seed ' + k, i * 450, (0 if o else 600), 450, 600) for i, k in enumerate(K) for o in ['old', '']], 1200),
 panel('138b  The same at 3/4', [
   'Silhouettes: the jaw and cheek outline is now a curve rather than three planes. (g) Seed 12\u2019s authored cut: the grey brim under its front was our scalp tint, shaped for our own hairline; under authored hair it now stays 3 cm inside it, and the authored hairline\u2019s alpha breaks into strands over its first 15 mm (a front feather per 1 cm column).',
   'vs GTA V/VI/RDR2: ours still lack their per-head authored hairline cards; the brim is gone.'],
   [(im('q%s%s.png' % (k, o)).crop(C), ('before ' if o else 'after ') + 'seed ' + k, i * 450, (0 if o else 600), 450, 600) for i, k in enumerate(K) for o in ['old', '']], 1200),
 panel('138c  Seed 9 at about 4 m: the grey disc (f) and the glasses rims (e)', [
   '(f) The grey disc was seed 9\u2019s glasses rim lying over the side-swept fringe of the authored bob01, which hangs over one eye: the lens area read as a flat grey plane. Both authored bobs and short03 hang a fringe over one eye: with spectacles those now take long01 (women) or short02, which keep the eyes clear. (e) Rims: 40 segments at LOD 0, 32 at LOD 1, 16 further (12 at LOD 1 read as 12-sided); the rim vertices are shared between segments, so the normals are smooth.',
   'vs GTA V/VI/RDR2: glasses there are modelled props with round rims; ours are now round at near range.'],
   [(Image.open(os.environ.get('B135', S) + 'f9.png').convert('RGB').crop((225, 0, 675, 600)), 'before (board 135b)', 0, 0, 900, 1200), (im('f9.png').crop((225, 0, 675, 600)), 'after', 900, 0, 900, 1200)], 1200),
]
H = sum(p.height for p in P); B = Image.new('RGB', (W, H), (16, 16, 18)); y = 0
for p in P: B.paste(p, (0, y)); y += p.height
B.save(sys.argv[1] if len(sys.argv) > 1 else 'board_138.jpg', quality=88)
