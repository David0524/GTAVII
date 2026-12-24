# Board 142/143: the ICT neck stitch, before / after, front and 3/4 at 85 mm, all 29. BEFORE=<dir> AFTER=<dir> python3 board_142.py out.jpg
import os, sys, json, textwrap
from PIL import Image, ImageDraw, ImageFont
BEF, AFT = os.environ['BEFORE'], os.environ['AFTER']
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 24)
FB = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 30)
W, CW, CH = 1800, 450, 600
ROOT = os.path.dirname(os.path.abspath(__file__))
spec = json.load(open(os.path.join(ROOT, 'ict_leads.json')))
IDS = [k[5:] for k, v in spec.items() if k.startswith('cast_') and ('board 137' in v.get('status', '') or k == 'cast_carl_mayhew')]
NOTES = json.load(open(os.path.join(ROOT, os.environ.get('NOTES', 'board_142_notes.json')))) if os.path.exists(os.path.join(ROOT, os.environ.get('NOTES', 'board_142_notes.json'))) else {}
def crop(p): return Image.open(p).convert('RGB').crop((150, 400, 750, 1200)).resize((CW, CH), Image.LANCZOS)
def wrap(d, x, y, txt, width, fill=(210, 210, 210)):
    for i, l in enumerate(textwrap.wrap(txt, width)): d.text((x, y + i * 30), l, font=F, fill=fill)
    return y + 30 * len(textwrap.wrap(txt, width))
head = Image.new('RGB', (W, 1220), (24, 24, 26)); d = ImageDraw.Draw(head)
d.text((20, 12), os.environ.get('TITLE', '142  ICT neck stitch, all 29 at 85 mm: before (board 141) | after, front and 3/4'), font=FB, fill=(240, 240, 240))
y = 60
for t in NOTES.get('_header', []): y = wrap(d, 20, y, t, 125) + 8
panels = [head]
GROUPS = [IDS[k:k + 2] for k in range(0, len(IDS), 2)]
if len(GROUPS[-1]) == 1: GROUPS[-2] += GROUPS.pop()
for grp in GROUPS:
    p = Image.new('RGB', (W, (CH + 60) * len(grp)), (24, 24, 26)); d = ImageDraw.Draw(p); y = 0
    for id in grp:
        d.text((20, y + 12), id.replace('_', ' ').title() + ('  — ' + NOTES[id] if id in NOTES else ''), font=F, fill=(255, 220, 120)); y += 60
        for i, (src, suf, lab) in enumerate([(BEF, 'f', 'before, front'), (AFT, 'f', 'after, front'), (BEF, 'q', 'before, 3/4'), (AFT, 'q', 'after, 3/4')]):
            p.paste(crop(f'{src}/{id}_{suf}.png'), (i * CW, y))
            d.rectangle((i * CW + 3, y + CH - 36, i * CW + CW - 3, y + CH - 3), fill=(0, 0, 0)); d.text((i * CW + 10, y + CH - 33), lab, font=F, fill=(255, 220, 120))
        y += CH
    panels.append(p)
H = sum(p.height for p in panels); B = Image.new('RGB', (W, H), (16, 16, 18)); y = 0
for p in panels: B.paste(p, (0, y)); y += p.height
B.save(sys.argv[1] if len(sys.argv) > 1 else 'board_142.jpg', quality=82)
print(B.size)
