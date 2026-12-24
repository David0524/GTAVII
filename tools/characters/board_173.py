# Board 173: clothing on the first street view. python3 tools/characters/board_173.py <dir with c_engine, c_new, o0-2, n0-2 .png> out.jpg
import sys, textwrap
from PIL import Image, ImageDraw, ImageFont, ImageEnhance
D = sys.argv[1]; P = '/usr/share/fonts/truetype/dejavu/DejaVuSans'
F, FB = ImageFont.truetype(P + '.ttf', 28), ImageFont.truetype(P + '-Bold.ttf', 40); W = 3600
head = ['173  CLOTHING ON THE FIRST STREET VIEW. Before (left, top) / after (right, bottom)',
 'Street: the game at the first street view, High, WebGL2 software renderer, ?look=hdr, 1600 x 900, 30 s after the street drew. Left: engine 66a9ef85e as it is. Right: the same engine tree with the characters of the commit that adds this board\'s fixes. The sim places people differently each run, so compare the clothes, not the people. Near people have generated or pool heads as the game picks them.',
 'Test scene: near-ring pedestrians, standing, claude/characters-74 before (e9da5e2d6) and after; brightness x1.5 in both; vite dev, headless WebGL2, no character shadows.',
 'Fixed: the denim swirl; trousers and skin through shirts (earlier commits); tops hang loose, with turned-in cuffs and a soft 1974 bust line; jeans fall straight from the knee; weight on the belly, not the thighs and arms; the newspaper is held in the hand; holes under the elbow; feet crossing while a person is pushed sideways (up to 16% of frames before, 0 after). ',
 'Still wrong: hair (white helmets, hard edges), a stiff collar flap at the back of one neck, slightly pointed bust on some older women, skin still through the mid ring\'s tops (11 of 40, 17 before). No side-by-side with GTA V, GTA VI or RDR2 done. Not checked on a real GPU.']
hd = Image.new('RGB', (W, 380), (24, 24, 26)); d = ImageDraw.Draw(hd); y = 14
for i, t in enumerate(head):
    for l in textwrap.wrap(t, 140 if i == 0 else 215): d.text((20, y), l, font=FB if i == 0 else F, fill=(255, 190, 110) if i == 0 else (210, 210, 210)); y += 50 if i == 0 else 36
    y += 8
SH, PH = 1012, 1200; out = Image.new('RGB', (W, 380 + SH + PH * 2), (24, 24, 26)); out.paste(hd, (0, 0)); dd = ImageDraw.Draw(out)
def lab(x, y, t): dd.rectangle((x, y, x + 22 + int(dd.textlength(t, font=F)), y + 42), fill=(0, 0, 0)); dd.text((x + 10, y + 5), t, font=F, fill=(255, 255, 255))
for k, (f, t) in enumerate((('c_engine', 'before: engine 66a9ef85e'), ('c_new', 'after'))):
    out.paste(Image.open(f'{D}/{f}.png').convert('RGB').resize((1800, SH), Image.LANCZOS), (k * 1800, 380)); lab(k * 1800, 380, t)
for r, p in enumerate('on'):
    for k in range(3):
        im = ImageEnhance.Brightness(Image.open(f'{D}/{p}{k}.png').convert('RGB')).enhance(1.5); h = im.height
        im = im.crop((150, 90, 1350, 1290)); y = 380 + SH + r * PH
        out.paste(im, (k * 1200, y)); lab(k * 1200, y, ('before' if p == 'o' else 'after'))
out.save(sys.argv[2], quality=86); print(out.size)
