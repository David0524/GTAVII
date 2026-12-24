# Board 144: adult read (oversight step 2), the 29 ICT cast before / after at 85 mm. BEFORE=<dir> AFTER=<dir> python3 board_144.py out.jpg
import os, sys, json, glob, textwrap
from PIL import Image, ImageDraw, ImageFont
BEF, AFT = os.environ['BEFORE'], os.environ['AFTER']
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 22)
FB = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 30)
W, CW, CH = 1800, 450, 600
ROOT = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.dirname(os.path.dirname(ROOT))
spec = json.load(open(os.path.join(ROOT, 'ict_leads.json')))
IDS = [k[5:] for k, v in spec.items() if k.startswith('cast_') and ('board 137' in v.get('status', '') or k == 'cast_carl_mayhew')]
ages = {}
for f in glob.glob(os.path.join(REPO, 'src/characters/test/fixtures/cast_*.json')):
    d = json.load(open(f)); arr = d if isinstance(d, list) else next((v for v in d.values() if isinstance(v, list)), [])
    for e in arr:
        if isinstance(e, dict) and 'id' in e: ages[e['id'].replace('char.', '')] = e.get('age')
SWAP = {'claudette_bijou': 'young \u2192 middle-age skin', 'jimmy_brannock': 'young \u2192 middle-age skin', 'lonnie_gage': 'young \u2192 middle-age skin'}
def crop(p): return Image.open(p).convert('RGB').crop((150, 150, 750, 950)).resize((CW, CH), Image.LANCZOS)
def wrap(d, x, y, txt, width):
    for i, l in enumerate(textwrap.wrap(txt, width)): d.text((x, y + i * 28), l, font=F, fill=(210, 210, 210))
    return y + 28 * len(textwrap.wrap(txt, width))
head = Image.new('RGB', (W, 1210), (24, 24, 26)); d = ImageDraw.Draw(head)
d.text((20, 12), '144  NEGATIVE: adult read by skin detail, the 29 ICT cast at 85 mm, before | after (not shipped)', font=FB, fill=(240, 240, 240))
y = 60
for t in json.load(open(os.path.join(ROOT, 'board_144_notes.json')))['_header'] if os.path.exists(os.path.join(ROOT, 'board_144_notes.json')) else []:
    y = wrap(d, 20, y, t, 130) + 8
panels = [head]
GROUPS = [IDS[k:k + 4] for k in range(0, len(IDS), 4)]
if len(GROUPS[-1]) <= 2: GROUPS[-2] += GROUPS.pop()
for grp in GROUPS:
    rows = (len(grp) + 1) // 2
    p = Image.new('RGB', (W, rows * (CH + 60)), (24, 24, 26)); d = ImageDraw.Draw(p)
    for n, id in enumerate(grp):
        r, c = divmod(n, 2); x0, y0 = c * 2 * CW, r * (CH + 60)
        a = ages.get(id); st = (0.85 if a < 30 else 0.95 if a < 45 else 1.1 if a < 60 else 1.3) if a is not None else '?'
        d.text((x0 + 10, y0 + 14), f"{id.replace('_', ' ').title()}, {a}: detail {st}" + (f", {SWAP[id]}" if id in SWAP else ''), font=F, fill=(255, 220, 120))
        for i, (src, lab) in enumerate([(BEF, 'before'), (AFT, 'after')]):
            p.paste(crop(f'{src}/{id}_f.png'), (x0 + i * CW, y0 + 60))
            d.rectangle((x0 + i * CW + 3, y0 + 60 + CH - 34, x0 + i * CW + 120, y0 + 60 + CH - 3), fill=(0, 0, 0)); d.text((x0 + i * CW + 10, y0 + 60 + CH - 31), lab, font=F, fill=(255, 220, 120))
    panels.append(p)
H = sum(p.height for p in panels); B = Image.new('RGB', (W, H), (16, 16, 18)); y = 0
for p in panels: B.paste(p, (0, y)); y += p.height
B.save(sys.argv[1] if len(sys.argv) > 1 else 'board_144.jpg', quality=82)
print(B.size)
