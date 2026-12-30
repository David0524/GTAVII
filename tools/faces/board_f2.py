"""Board F2: skin colour, before and after, a neutral gray ball and a ball of the sheet's colour beside the face. python board_f2.py <folder>"""
import sys, os
from PIL import Image, ImageDraw, ImageFont
S = sys.argv[1]; F = lambda n, b='': ImageFont.truetype(f'/usr/share/fonts/truetype/dejavu/DejaVuSans{b}.ttf', n)
C = [('bernard_ostrow', 'Ostrow  #ebcdb8 -> #d0ab97'), ('carl_mayhew', 'Mayhew  #e2b59a -> #c89d85, a little red'), ('teddy_arce', 'Teddy  #b98a67 -> #ad8166'), ('odessa_pruitt', 'Odessa  #4e3022 -> #674535')]
P = [('noon', 'NOON'), ('lobby', 'LOBBY'), ('night', 'NIGHT')]; W, H = 400, 417
o = Image.new('RGB', (W * 8 + 30, 170 + 3 * (H + 6)), '#15130f'); d = ImageDraw.Draw(o)
d.text((12, 8), 'F2  Skin colour: fair skin no longer gray, deep skin no longer black, in the same light', font=F(36, '-Bold'), fill='#e8e0cc')
for i, t in enumerate(('Cause: the sheets give skin as it looks in a bright picture, and we used that as what skin reflects. The fairest was brighter than skin gets (plaster), the deepest darker. Light and display are not at fault: the gray ball',
                       'is neutral before and after, and the ball in the sheet colour matches the old face. Fix: each sheet colour is converted once. No tint, light or display change. Game, High, WebGL2, 1 m. Odessa\'s "before" at noon and night has no balls.')): d.text((12, 58 + i * 28), t, font=F(21), fill='#cfc7b4')
for k, b in enumerate(('before_', 'after_')):
    X = k * (W * 4 + 30); d.text((X + 8, 118), ('BEFORE', 'NOW')[k], font=F(26, '-Bold'), fill='#e8b070')
    for i, (c, n) in enumerate(C):
        d.text((X + i * W + 6, 148), n, font=F(15), fill='#cfc7b4')
        for r, (p, t) in enumerate(P):
            f = f'{S}/{b}{p}_{c}.png'
            if os.path.exists(f): o.paste(Image.open(f).convert('RGB').crop((40, 80, 680, 747)).resize((W - 4, H), Image.LANCZOS), (X + i * W, 170 + r * (H + 6)))
            if i == 0: d.text((X + 8, 176 + r * (H + 6)), t, font=F(20, '-Bold'), fill='#fff', stroke_width=3, stroke_fill='#000')
o.save('shots/faces/board_F2_skin_colour.jpg', quality=88); print(o.size)
