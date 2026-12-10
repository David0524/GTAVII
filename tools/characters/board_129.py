# Board 129: silhouettes at 20 m, shoulder ranges (oversight on board 125). SHOTS=<dir> python3 board_129.py out.jpg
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
 panel('129a  At 20 m: before (?oldbuild) / after, seed 12', [
   'Measured (silhouette width at the shoulders / figure height, arms included; 3 seeds x 6): before 0.231-0.297, after 0.228-0.294. The shoulder-distance and V-shape targets are now drawn re-centred narrower (men -0.08, women -0.18) with 0.72x the spread, and muscle is capped (men 0.8, women 0.72). The kit itself adds ~4% width (kit vs ?nouniformkit, same bodies).',
   'Honest result: 1-3% narrower; the two widest figures barely move, because they are heavy builds (the weight tail, 0.42 +/- 0.13 up to 0.95), not wide shoulders. The square read comes from the shirt\'s shoulder line over a heavy upper arm. I kept the weight range (1974 NYC had heavy cops); say if uniformed roles should draw from a narrower one.',
   'vs GTA V/VI/RDR2: their crowds keep a narrow build range per role and soft shoulder lines; ours is wider on purpose and still squarer at the shoulder.'],
   [(im('b20_12&oldbuild.png'), 'before', 0, 0, 1800, 600), (im('b20_12.png'), 'after', 0, 600, 1800, 600)], 1200),
 panel('129b  At 20 m: before / after, seed 15', [
   'Same change, another line-up.',
   'Perf note (for PERF): 36 hatless buzz-cut officers at ~20 m in software rendering (SwiftShader; frames 2-3, 2 runs): with hair shadows off, the new buzz look matches the old (4.5 vs 4.5-4.8 ms): the stubble noise is not measurable there. Hair receiving shadows (the cap\'s brim, and buildings\' shade on hair) is +~3 ms in software, most likely its per-vertex shadow coordinates; a GPU number at portrait size is needed.'],
   [(im('b20_15&oldbuild.png'), 'before', 0, 0, 1800, 600), (im('b20_15.png'), 'after', 0, 600, 1800, 600)], 1200),
]
H = sum(p.height for p in P); B = Image.new('RGB', (W, H), (16, 16, 18)); y = 0
for p in P: B.paste(p, (0, y)); y += p.height
B.save(sys.argv[1] if len(sys.argv) > 1 else 'board_129.jpg', quality=88)
