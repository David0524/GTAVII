# Board 150: stitch gate with the edge dissolve off and the chin-underside clamp; back-face and tone-step counts: all 29 at 50 mm 3/4, 1800x2400 downsampled 2x (supersampled,
# no TAA), labelled with tools/characters/neck-backfaces.ts counts. DIR=<shots> python3 board_149.py out.jpg
import os, sys, json, textwrap
from PIL import Image, ImageDraw, ImageFont
D = os.environ['DIR']
ROOT = os.path.dirname(os.path.abspath(__file__))
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 22)
FB = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 30)
J = json.load(open(os.path.join(ROOT, '../../shots/characters/neck_backfaces.json'))); cnt = J['heads']; tone = {k: {'dE': (float('nan') if v['dE'] is None else v['dE'])} for k, v in J['tone'].items()}
ids = list(cnt.keys())
W, CW, CH = 2000, 400, 350
fails = sum(1 for v in cnt.values() if v > 0)
tf = sum(1 for v in tone.values() if v['dE'] == v['dE'] and v['dE'] >= 4)
head = [f'150  STITCH GATE: FAILS ({fails} of 29 show back faces, max {max(cnt.values())} px; {tf} of 29 with a tone step dE >= 4)',
        'Since 149: pale slab fixed (our chin underside pulled in to the neck column, front half; Gordon, Janos, Gus); the edge dissolve is OFF (its stipple was the pale grainy line under the jaw: Carl, Augie, Bernard, Sam, Ricky, Gordon, Otto). The gate now also measures the tone step across the seam on our skin only (?neckdbg: head magenta, garments and hair cyan), head side extrapolated over the jaw shading gradient, dE of per-column medians, gate < 4, n/a under 40 seam columns (collar covers). Frames 1800x2400 downsampled 2x, no TAA.',
        'Left: 1-px back-face slivers at the nape rim and collar contour (Janos, Claudette, Ricky, Sam, Otto), tone steps on Gordon (our neck lighter, dL +5.7), Myrna (+6.6) and Janos (+2.5). vs GTA V/VI/RDR2: no seam on one skin mesh; ours reads as skin at conversation distance on most of the 29 now.']
hd = Image.new('RGB', (W, 330), (24, 24, 26)); d = ImageDraw.Draw(hd); y = 12
for i, t in enumerate(head):
    for l in textwrap.wrap(t, 112 if i == 0 else 150): d.text((20, y), l, font=FB if i == 0 else F, fill=(255, 190, 110) if i == 0 else (210, 210, 210)); y += 36 if i == 0 else 27
    y += 10
panels = [hd]
for part in range((len(ids) + 9) // 10):
    sub = ids[part * 10:(part + 1) * 10]
    p = Image.new('RGB', (W, 2 * CH), (20, 20, 20)); d = ImageDraw.Draw(p)
    for k, id in enumerate(sub):
        box = (440, 700, 1240, 1400) if id != 'claudette_bijou' else (440, 500, 1240, 1200)
        x, y = (k % 5) * CW, (k // 5) * CH; p.paste(Image.open(f'{D}/{id}.png').convert('RGB').crop(box).resize((CW, CH), Image.LANCZOS), (x, y))
        n = cnt[id]; t = tone[id]['dE']; ts = 'n/a' if t != t else f'{t:.1f}'; d.rectangle((x, y, x + CW - 1, y + 28), fill=(0, 0, 0))
        bad = n >= 10 or (t == t and t >= 4)
        d.text((x + 6, y + 3), f'{part * 10 + k + 1} {id[:14]}: {n}px dE {ts}', font=F, fill=(120, 230, 120) if n == 0 and not bad else (255, 110, 100) if bad else (255, 200, 90))
    panels.append(p)
out = Image.new('RGB', (W, sum(p.height for p in panels)), (24, 24, 26)); y = 0
for p in panels: out.paste(p, (0, y)); y += p.height
out.save(sys.argv[1], quality=86); print(out.size)
