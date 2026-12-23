# Board 127: generated faces at conversation range, LOD 1 vs LOD 0 (oversight: faceted faces). SHOTS=<dir> python3 board_127.py out.jpg
import os, sys, textwrap
from PIL import Image, ImageDraw, ImageFont
S = os.environ.get('SHOTS', 'scratch/')
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 24)
FB = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 32)
W, CAP = 1800, 420
def im(n): return Image.open(S + n).convert('RGB')
p = Image.new('RGB', (W, CAP + 1200), (24, 24, 26)); d = ImageDraw.Draw(p)
d.text((20, 12), '127  Faces at ~1 m: LOD 1 (top, before) / LOD 0 (bottom, now within 4 m)', font=FB, fill=(240, 240, 240))
lines = ['Not split normals or smoothing groups: the skin\'s normals are the seam-welded LOD 0 normals at every LOD, and the facets stay with flat colour, without bump and without the skin lighting. It was the near ring\'s LOD 1 (7k-triangle body) at portrait range: its face has about half the triangles. Street peds of the near ring now come up to LOD 0 within 4 m of the camera (rebuilt in the worker and swapped in place), under the existing LOD 0 cap (6 on High/Ultra, none on Low/Medium).',
         'Crowd bench (n=400, High): 5 upgrades, 4 peds at LOD 0 at the end; 366.6k vs 329.3k tris (+11%); setAgents CPU median 0.3 vs 0.4 ms, p95 0.9 vs 0.7 ms (single runs). ?nearlod0r=0 turns it off.',
         'Open: the MakeHuman base face is still coarse at 1 m (the age wrinkle bump draws lines on it); near peds get a Rocketbox or ICT head when one matches. Ears stay blocky.',
         'vs GTA V/VI/RDR2: their NPC faces at 1 m are 10-30k-triangle scanned heads; our generated LOD 0 face is smoother than before, still well short of that.']
for i, l in enumerate([w for l in lines for w in textwrap.wrap(l, 125)]): d.text((20, 58 + i * 30), l, font=F, fill=(210, 210, 210))
for r, v in enumerate(['', '&lod=0']):
    for c, n in enumerate(['fc_0', 'fc_1', 'fw']):
        p.paste(im(f'{n}{v}.png'), (c * 600, CAP + r * 600))
p.save(sys.argv[1] if len(sys.argv) > 1 else 'board_127.jpg', quality=88)
