# Board 115: wardrobe-shape pass on interior occupants. SHOTS=<dir> python3 board_115.py out.jpg
import os, sys, textwrap
from PIL import Image, ImageDraw, ImageFont
S = os.environ.get('SHOTS', 'scratch/')
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 24)
FB = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 32)
W, CAP = 1800, 300
def im(n): return Image.open(S + n).convert('RGB')
def panel(title, lines, tiles, h):
    p = Image.new('RGB', (W, CAP + h), (24, 24, 26)); d = ImageDraw.Draw(p)
    d.text((20, 12), title, font=FB, fill=(240, 240, 240))
    for i, l in enumerate([w for l in lines for w in textwrap.wrap(l, 125)]): d.text((20, 58 + i * 30), l, font=F, fill=(210, 210, 210))
    for img, lab, x, y in tiles:
        p.paste(img, (x, CAP + y)); d.rectangle((x, CAP + y + img.height - 36, x + img.width, CAP + y + img.height), fill=(0, 0, 0)); d.text((x + 10, CAP + y + img.height - 33), lab, font=F, fill=(255, 220, 120))
    return p
lineup = lambda n: im(n).crop((150, 330, 2310, 870)).resize((1800, 450))
P = [
 panel('115a  Interior occupants: wardrobe-shape pass (board 112 notes)', [
   'Left to right: nurse, doctor, orderly, teller, usher, desk clerk, bellhop, desk sergeant, guard, ward patient. Before = a6f3ad54 (board 112), after = fe2f3cad.',
   'Uniform and work trousers are straight-legged (flare capped at 3 mm); the remaining width at the hem is the break over the shoe. The teller in office dress keeps civilian flares.',
   'vs GTA V/VI/RDR2: their uniform NPCs read by silhouette at 30 m (cap, jacket length, trouser line); ours now do for bellhop vs usher and the patient, not yet for the nurse\'s faceted bodice.'],
   [(lineup('occ_before.png'), 'before', 0, 0), (lineup('occ_after.png'), 'after', 0, 460)], 910 + 300),
 panel('115b  Bellhop vs usher', [
   'Bellhop: waist-length jacket, double row of brass buttons, gold piping at the hem, his own box cap with a gold band on top of the head (the pillbox placement sank into a pool head\'s curls).',
   'Usher: a longer jacket, dark satin lapels open over the shirt, a larger bow tie. Fix under both: outer-garment buttons and piping now raycast the jacket\'s own surface; on the draped torso profile they lay 4-6 cm inside its front and never showed (every jacket\'s buttons).',
   'vs GTA V/VI/RDR2: hotel staff there carry crisp trim and piping at close range; ours reads now but the jacket body is still a smooth shell without seams.'],
   [(im('b115_before_bu.png').crop((50, 0, 950, 1200)), 'before', 0, 0), (im('b115_after_bu.png').crop((50, 0, 950, 1200)), 'after', 900, 0)], 1200),
 panel('115c  Nurse, doctor, guard, ward patient', [
   'Doctor: the coat is buttoned (it hung open in two flat panels with a gap down the chest); the lapels\' V shows shirt and tie. Patient: the gown\'s lower half follows the thighs (a skirt stood up off a lying patient as a flat sheet with a jagged edge). Guard: belt on the waist.',
   'Open: the nurse\'s bodice and the doctor\'s coat still facet at the bust (these occupants build at LOD 1, a coarse garment mesh); a self-fabric waistband covers the nurse\'s bodice/skirt join but the waist still reads as a seam; the doctor\'s lapel edge is jagged.',
   'vs GTA V/VI/RDR2: their nurse and doctor uniforms are modelled garments with soft folds; ours are procedural shells. The CC0 kit path (as for the cast) is the route there.'],
   [(im('b115_before_four.png'), 'before', 100, 0), (im('b115_after_four.png'), 'after', 100, 1210)], 2410),
]
out = Image.new('RGB', (W, sum(p.height for p in P)))
y = 0
for p in P: out.paste(p, (0, y)); y += p.height
out.save(sys.argv[1], quality=86); print(out.size)
