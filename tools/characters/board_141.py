# Board 141: the 29 ICT cast identities at 85 mm (oversight order 16:36, item 4). SHOTS=<dir> python3 board_141.py out.jpg
# per head: our generated head (?genhead) | ICT bake front | ICT bake 3/4; flags from review of each face
import os, sys, json, textwrap
from PIL import Image, ImageDraw, ImageFont
S = os.environ.get('SHOTS', 'scratch/')
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 24)
FB = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 30)
W, CW, CH = 1800, 600, 800
ROOT = os.path.dirname(os.path.abspath(__file__))
spec = json.load(open(os.path.join(ROOT, 'ict_leads.json')))
IDS = [k[5:] for k, v in spec.items() if k.startswith('cast_') and ('board 137' in v.get('status', '') or k == 'cast_carl_mayhew')]
FLAGS = json.load(open(os.path.join(ROOT, 'board_141_flags.json'))) if os.path.exists(os.path.join(ROOT, 'board_141_flags.json')) else {}
def crop(n): im = Image.open(S + n).convert('RGB'); return im.crop((60, 0, 840, 1040)).resize((CW, int(CW * 1040 / 780)), Image.LANCZOS).crop((0, 0, CW, CH))
def wrap(d, x, y, txt, width, font=F, fill=(210, 210, 210)):
    for i, l in enumerate(textwrap.wrap(txt, width)): d.text((x, y + i * 30), l, font=font, fill=fill)
    return y + 30 * len(textwrap.wrap(txt, width))
head = Image.new('RGB', (W, 1250), (24, 24, 26)); d = ImageDraw.Draw(head)
d.text((20, 12), '141  The 29 ICT cast identities at 85 mm: generated head (?genhead) | ICT front | ICT 3/4', font=FB, fill=(240, 240, 240))
y = 60
for t in [
  'Carl and the 28 from board 137 (ICT-FaceKit Light identity, synthesised only, never fitted to a photograph; MakeHuman CC0 skin detail). Baked into public/characters/rb/lead_cast_*: ~1 MB each, ~29 MB in all, already in git (d1b2e132).',
  'Neck-stitch fragments: the ICT neck ends in a ring that is stitched to our body’s neck. The flag on each head names where its fragments show (jaw line, under the chin, side of the neck). Tally: fragments on 27 of 29 (clean in these views: Jung-ho Baek and Marty Fence; near clean: Rita Haines); worst: Gus Wilkie, Gordon Whitlock. They show at 3/4 most: jagged skin flaps along the stitch, lighter or darker than the neck. That is the next fix for these heads, ahead of any hair work: blend the stitch band’s colour, and push the ICT ring under our collar line.',
  'Hair: our card hair on ICT scalps shows dark blotches (the scalp layer through gaps in the cards) on grey and light hair, flagged per head.',
  'Eyes: ICT eyes already have a parallax iris (parallaxUV, 11 mm depth), a wet cornea (packed roughness under 0.1, out of the skin lobes) and a film eye light (catch-light plus a fill; ?noeyelight to compare). They show in the 3/4 column. Not done: cornea refraction as such, or a separate wet tear line on the lower lid.',
  'Pore/cavity map: none found that passes the gate and downloads without an account. ambientCG and Poly Haven have no skin set; the CC0 “Human Materials 1” set on Sketchfab needs a login; the ICT-FaceKit Light scans carry no displacement. Skin micro-detail stays the MakeHuman CC0 skin strip. Option: a procedural pore normal of our own, which is licence-free.',
  'vs GTA V/VI/RDR2: their cast heads are scanned actors with per-head pore, cavity and wrinkle maps and authored hair. Ours are synthesised identities with shared skin detail and card hair. The faces now read as distinct people; skin detail and the neck stitch are where we trail.']:
    y = wrap(d, 20, y, t, 125) + 8
panels = [head]
GROUPS = [IDS[k:k + 2] for k in range(0, len(IDS), 2)]
if len(GROUPS) > 1 and len(GROUPS[-1]) == 1: GROUPS[-2] += GROUPS.pop()  # every panel at least 1200 px tall
for grp in GROUPS:
    p = Image.new('RGB', (W, 120 * len(grp) + CH * len(grp)), (24, 24, 26)); d = ImageDraw.Draw(p); y = 0
    for id in grp:
        name = id.replace('_', ' ').title()
        d.text((20, y + 8), name, font=FB, fill=(255, 220, 120))
        wrap(d, 20, y + 46, FLAGS.get(id, ''), 125)
        y += 120
        for i, (suf, lab) in enumerate([('g', 'generated head'), ('f', 'ICT, front'), ('q', 'ICT, 3/4')]):
            p.paste(crop(f'{id}_{suf}.png'), (i * CW, y))
            d.rectangle((i * CW + 3, y + CH - 38, i * CW + CW - 3, y + CH - 3), fill=(0, 0, 0)); d.text((i * CW + 10, y + CH - 34), lab, font=F, fill=(255, 220, 120))
        y += CH
    panels.append(p)
H = sum(p.height for p in panels); B = Image.new('RGB', (W, H), (16, 16, 18)); y = 0
for p in panels: B.paste(p, (0, y)); y += p.height
B.save(sys.argv[1] if len(sys.argv) > 1 else 'board_141.jpg', quality=82)
print(B.size, len(IDS))
