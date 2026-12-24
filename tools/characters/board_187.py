"""Board 187: Teddy and Nick in the game street at noon, before and with the draped clothes; the same in motion. python board_187.py <folder with the shots>"""
import sys; from PIL import Image, ImageDraw, ImageFont
S = sys.argv[1]; F = lambda n: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', n); crop = dict(front=(110, 330, 660, 1530), side=(400, 330, 850, 1530), back=(690, 330, 1190, 1530)); name = dict(front='back', side='side', back='front'); rows = []
def row(items):
    h = max(i.height for i, _ in items); o = Image.new('RGB', (sum(i.width + 8 for i, _ in items), h + 44), '#15130f'); x = 0; d = ImageDraw.Draw(o)
    for i, t in items: o.paste(i, (x, 44)); d.text((x + 8, 8), t, font=F(24), fill='#e8e0cc'); x += i.width + 8
    return o
for l in ('teddy', 'nick'): rows.append(row([(Image.open(f'{S}/L_{k}_{l}_{v}.png').convert('RGB').crop(crop[v]), f'{l.title()}, {w}, {name[v]}') for k, w in (('old', 'before'), ('new', 'now')) for v in ('back', 'side', 'front')]))
rows.append(row([(Image.open(f'{S}/{q}_{i}.png').convert('RGB').crop((90, 0, 470, 1200)), t) for q in ('qa', 'qb') for i, t in enumerate(('walk', 'jog', 'at a wheel', 'aiming'))]))
W = max(r.width for r in rows); text = ['187  Teddy and Nick: shirt and coat cut flat, sewn and hung as cloth on their own bodies; shoulders let down, necks a little longer; no folds behind the knees',
 'Rows 1 and 2: the game, High, WebGL2, seed 1974, 12:00, standing. "Before" is the same build with the old look switched on. Row 3: test page, same code, extra face light. The walk in the street is not filmed.', 'No side-by-side with GTA V, GTA VI or RDR2 done. Not checked on a real GPU or on WebGPU.']
o = Image.new('RGB', (W, 130 + sum(r.height for r in rows)), '#15130f'); d = ImageDraw.Draw(o)
for i, t in enumerate(text): d.text((10, 8 + i * 38), t, font=F(27 if i == 0 else 23), fill='#e8e0cc')
y = 126
for r in rows: o.paste(r, (0, y)); y += r.height
o.save('shots/characters/board_187_drape.jpg', quality=88); print(o.size)
