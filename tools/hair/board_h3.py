"""Board H3: the front edge at 0.5 m beside photographs, same crop. python3 -I tools/hair/board_h3.py <folder with sun0_*, sun35_*, noon0_*> <out.jpg>"""
import sys
from PIL import Image, ImageDraw, ImageFont
S, O = sys.argv[1:3]; F = lambda n, b='': ImageFont.truetype(f'/usr/share/fonts/truetype/dejavu/DejaVuSans{b}.ttf', n)
# name, photograph, the photograph's head width and the top of its head (px): scaled so its head is as wide as ours (590 px)
C = [('nick_varelas', 'Nick', 'irongrey_studio', 655, 50), ('delphine_moore', 'Delphine', 'coils_daylight', 680, 90), ('teddy_arce', 'Teddy', 'black_daylight', 571, 0)]
R = [('sun0', 'GAME, sun in the face'), ('sun35', 'GAME, turned 35°'), ('noon0', 'GAME, sun overhead behind'), (None, 'PHOTOGRAPH')]
W, H, HD = 720, 520, 110; o = Image.new('RGB', (W * 4, HD + (H + 6) * 3), '#15130f'); d = ImageDraw.Draw(o)
d.text((14, 8), 'H3  The front edge at 0.5 m', font=F(38, '-Bold'), fill='#e8e0cc')
d.text((14, 60), 'The real game, High, WebGL2, look=hdr&gi=1 (a trial merge with the integration light), nothing retouched, 1:1 pixels. Skin, eyes and brows: the faces chat. Photographs: NASA portraits, public domain (docs/refs/hair.md), scaled to the same head width.', font=F(20), fill='#cfc7b4')
for r, (c, n, ref, hw, top) in enumerate(C):
    y = HD + r * (H + 6)
    for k, (f, t) in enumerate(R):
        if f: m = Image.open(f'{S}/{f}_{c}.png').convert('RGB').crop((0, 170, 720, 170 + H))
        else: m = Image.open(f'references/hair/{ref}.jpg').convert('RGB'); s = 590 / hw if hw else W / m.width; m = m.resize((int(m.width * s), int(m.height * s)), Image.LANCZOS); x = max(0, (m.width - W) // 2); m = m.crop((x, 0, x + min(W, m.width), min(H, m.height)))
        o.paste(m, (k * W + (0 if f else (W - m.width) // 2), y)); d.text((k * W + 12, y + 8), f'{n}  {t}' if f else t, font=F(20, '-Bold'), fill='#fff' if f else '#e8b070', stroke_width=2, stroke_fill='#000')
o.save(O, quality=90); print(O, o.size)
