"""Board 190: the three leads and six ordinary passers-by in the game's street, draped clothes. python board_190.py <folder with the P_ shots of passers_street.ts>"""
import sys; from PIL import Image, ImageDraw, ImageFont
S = sys.argv[1]; F = lambda n: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', n)
P = [('char.teddy_arce', 'Teddy'), ('char.delphine_moore', 'Delphine'), ('char.nick_varelas', 'Nick'), ('443779575', 'Passer-by, 60'), ('2253819084', 'Passer-by, 31'), ('1422762592', 'Passer-by, 43'), ('2415085369', 'Passer-by, 54'), ('3929271828', 'Passer-by, 30'), ('535203442', 'Passer-by, 55')]
V = [('front', (110, 60, 590, 1260)), ('side', (110, 60, 590, 1260)), ('back', (110, 60, 590, 1260)), ('close', (50, 100, 650, 1300))]
W = 480; H = 1200; text = ['190  Three leads and six ordinary passers-by (from seeds) in the game\'s street: all in clothes cut and draped here',
 'The game, High, WebGL2, HDR look, seed 1974, 12:00. Standing on the captured idles. The passers-by were placed for the picture; near people in play are built the same way.',
 'The newsstand blocks one front view. One light and one distance only: four lights, three distances and film are still to do. No side-by-side with GTA V, GTA VI or RDR2 done. Not checked on a real GPU.']
o = Image.new('RGB', (len(P) * (W + 8), 130 + len(V) * (H + 44)), '#15130f'); d = ImageDraw.Draw(o)
for i, t in enumerate(text): d.text((10, 8 + i * 38), t, font=F(28 if i == 0 else 23), fill='#e8e0cc')
for j, (v, box) in enumerate(V):
    for i, (k, n) in enumerate(P):
        im = Image.open(f'{S}/P_{k}_{v}.png').convert('RGB').crop(box); im = im.resize((W, H), Image.LANCZOS) if im.size != (W, H) else im
        x, y = i * (W + 8), 130 + j * (H + 44); o.paste(im, (x, y + 44)); d.text((x + 8, y + 8), f'{n}, {v}', font=F(24), fill='#e8e0cc')
o.save('shots/characters/board_190_street.jpg', quality=86); print(o.size)
