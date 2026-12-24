# Board 122: patrol-kit stripes, guard tie and trouser seams (oversight queue items 2-3). SHOTS=<dir> python3 board_122.py out.jpg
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
C = (150, 0, 750, 1300); G = (250, 100, 850, 1300)
P = [
 panel('122a  Sleeve and seam stripes, the guard\'s tie: before / after', [
   'Stripes: not geometry, shadows or the kit\'s maps. The pattern anti-aliasing faded every id below 4.5 to 0.5, solid cloth (id 1) included, so wherever the side switch (x <-> z by normal.x) made the pattern coordinates jump across a pixel, a solid shirt or trouser took half the pattern\'s second colour (black for a solid): dark streaks along every sleeve and side seam, on every kit garment in the game. A solid now fades to nothing.',
   'Guard\'s tie: the kit\'s low-frequency shading divided by the tie slot\'s mean, but that UV box is mostly atlas background, which lifted the charcoal tie up to 1.8x (pale against the darker shirt). The tie now takes no kit shading, and polyester sheen takes the cloth\'s colour (an untinted 0.3 outweighed a dark tie ten to one).',
   'vs GTA V/VI/RDR2: their uniform shirts are clean solid cloth with folds; ours now reads the same way at close range.'],
   [(im('b122_sl_before.png'), 'sleeve: before', 0, 0, 450, 1200), (im('b122_sl.png'), 'after', 450, 0, 450, 1200),
    (im('b120_g.png').crop(G), 'guard: before', 900, 0, 450, 1200), (im('b122_g.png').crop(G), 'after', 1350, 0, 450, 1200)], 1200),
 panel('122b  Police kit after the fix (front / 3/4 / back)', [
   'Solid light-blue shirt, plain dark trousers: no lengthwise streaks on sleeves, sides or trouser legs.',
   'Still open: a sliver of shirt below the buckle; collar points a shade darker than the shirt; women\'s collared blouse kit (search next).',
   'vs GTA V/VI/RDR2: they carry real insignia and stitched plackets; ours has the period read, simpler at close range.'],
   [(im('b122_p_%d.png' % q).crop(C), lab, k * 600, 0, 600, 1300) for k, (q, lab) in enumerate([(0, 'front'), (1, '3/4'), (3, 'back')])], 1300),
 panel('122c  At 20 m (9° lens), front and back', [
   'Six officers and guards at 20 m. Grey guard trousers no longer carry the dark side stripes; the guards\' ties read charcoal.',
   'vs GTA V/VI/RDR2: at street distance their uniforms read as solid colour blocks with a clear tie and belt; ours now do too.'],
   [(im('b122_20_20.png'), 'front', 0, 0, 1800, 600), (im('b122_20_-20.png'), 'back', 0, 600, 1800, 600)], 1200),
]
H = sum(p.height for p in P); B = Image.new('RGB', (W, H), (16, 16, 18)); y = 0
for p in P: B.paste(p, (0, y)); y += p.height
B.save(sys.argv[1] if len(sys.argv) > 1 else 'board_122.jpg', quality=88)
