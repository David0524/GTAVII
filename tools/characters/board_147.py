# Board 147: the ICT neck seam, runtime side of (a): before | after, 3/4 at 85 mm, rendered 1800x2400 and
# downsampled 2x (supersampled). DIR=<dir with <id>_old.png / <id>_v3.png> python3 board_147.py out.jpg
import os, sys, textwrap
from PIL import Image, ImageDraw, ImageFont
D = os.environ['DIR']
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 24)
FB = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 30)
ROWS = {'carl_mayhew': (1300, 2300, 350, 1550), 'howard_lisle': (1400, 2400, 300, 1500), 'augie_lomax': (1200, 2200, 350, 1550)}
HEAD = ['147  ICT neck seam, runtime half of (a), 3/4 at 85 mm (1800x2400 downsampled 2x)',
        'Found: base colours already matched (skin tone = head neck colour), so the band was shading. (1) our neck skin under the stitch kept its photo-strip speckle and tone noise against the head\'s flattened seam colour: now flat over the 12 cm band, pores halved. (2) the head band took our neck\'s triangle face normals (faceted, tilted up) while our skin draws with smoothed, radial-at-the-ring vertex normals: it lit lighter. Now it takes the vertex normals at the hit. (3) seam roughness eased to ours (0.64).',
        'Left: before (HEAD). Right: after. Residual: a faint darker dissolve fringe under the jaw (Carl front, Howard). vs GTA V/VI/RDR2: their heads and bodies share one skin mesh, so there is no seam at all; ours is still visible at 85 mm as a soft fringe, no longer as a light band.']
W, CW, CH = 1800, 900, 750
rows = []
for id, (y0, y1, x0, x1) in ROWS.items():
    r = Image.new('RGB', (W, CH + 50), (24, 24, 26)); d = ImageDraw.Draw(r)
    d.text((20, 10), id.replace('_', ' ').title(), font=F, fill=(255, 220, 120))
    for i, k in enumerate(('old', 'v3')):
        im = Image.open(f'{D}/{id}_{k}.png').convert('RGB').crop((x0, y0, x1, y1)).resize((CW, CH), Image.LANCZOS)
        r.paste(im, (i * CW, 50))
    rows.append(r)
hd = Image.new('RGB', (W, 330), (24, 24, 26)); d = ImageDraw.Draw(hd); d.text((20, 12), HEAD[0][:110], font=FB, fill=(240, 240, 240)); y = 60
for t in HEAD[1:]:
    for l in textwrap.wrap(t, 130): d.text((20, y), l, font=F, fill=(210, 210, 210)); y += 28
    y += 8
out = Image.new('RGB', (W, hd.height + sum(r.height for r in rows)), (24, 24, 26)); y = 0
for p in [hd] + rows: out.paste(p, (0, y)); y += p.height
out.save(sys.argv[1], quality=88); print(out.size)
