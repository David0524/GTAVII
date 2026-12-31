"""Board 189: Teddy and Nick after oversight's notes on 187: draped trousers, one suit, stance, shoes; walking in the street. python board_189.py <folder with the shots>"""
import sys; from PIL import Image, ImageDraw, ImageFont
S = sys.argv[1]; F = lambda n: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', n); crop = dict(front=(110, 330, 660, 1530), side=(400, 330, 850, 1530), back=(690, 330, 1190, 1530)); name = dict(front='back', side='side', back='front'); rows = []
def row(items):
    h = max(i.height for i, _ in items); o = Image.new('RGB', (sum(i.width + 8 for i, _ in items), h + 44), '#15130f'); x = 0; d = ImageDraw.Draw(o)
    for i, t in items: o.paste(i, (x, 44)); d.text((x + 8, 8), t, font=F(24), fill='#e8e0cc'); x += i.width + 8
    return o
rows.append(row([(Image.open(f'{S}/L_new_{l}_{v}.png').convert('RGB').crop(crop[v]), f'{l.title()}, {name[v]}') for l in ('teddy', 'nick') for v in ('back', 'side', 'front')]))
boxes = {'teddy_walk_front0': (400, 520, 660, 920), 'teddy_walk_side0': (380, 520, 640, 920), 'teddy_walk_away0': (400, 520, 660, 920), 'nick_walk_front0': (400, 540, 660, 940), 'nick_walk_side0': (430, 540, 690, 940), 'nick_walk_away0': (400, 540, 660, 940)}
rows.append(row([(Image.open(f'{S}/W_{k}.png').convert('RGB').crop(b).resize((520, 800), Image.LANCZOS), f"{k.split('_')[0].title()} walking, {k.split('_')[2][:-1]} (enlarged 2x)") for k, b in boxes.items()]))
g = [(Image.open(f'{S}/G_teddy_{v}.png').convert('RGB').crop(b), t) for v, b, t in (('side', (160, 80, 420, 800), 'WebGPU, back'), ('back', (390, 120, 620, 800), 'WebGPU, side'), ('close', (480, 40, 860, 800), 'WebGPU, front'))]
if len(sys.argv) > 2: rows.append(row(g))
W = max(r.width for r in rows); text = ['189  Teddy and Nick after the notes on board 187: draped trousers, one cloth for the suit, weight on one leg, worn oxblood shoes, matte cloth',
 'The game, High, WebGL2, seed 1974, 12:00. Top: standing. Bottom: walking on the player\'s own keys under the game\'s camera; filmed just before the cloth was made matte.', 'WebGPU was run on High with a software adapter: no errors, no failed pipelines. No side-by-side with GTA V, GTA VI or RDR2 done. Not checked on a real GPU.']
o = Image.new('RGB', (W, 130 + sum(r.height for r in rows)), '#15130f'); d = ImageDraw.Draw(o)
for i, t in enumerate(text): d.text((10, 8 + i * 38), t, font=F(27 if i == 0 else 23), fill='#e8e0cc')
y = 126
for r in rows: o.paste(r, (0, y)); y += r.height
o.save('shots/characters/board_189_leads.jpg', quality=88); print(o.size)
