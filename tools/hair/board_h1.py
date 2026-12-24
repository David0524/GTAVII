"""Board H1: a pilot's hair before and after in the real game. python3 -I tools/hair/board_h1.py <folder with before/ and after/> <out folder>"""
import sys, os
from PIL import Image, ImageDraw, ImageFont
S, O = sys.argv[1:3]; F = lambda n, b='': ImageFont.truetype(f'/usr/share/fonts/truetype/dejavu/DejaVuSans{b}.ttf', n)
C = [('mi_sook_baek', 'Mi-sook Baek, 38', 'Sheet: "Black hair in a short permanent, neat and practical"', 18906), ('delphine_moore', 'Delphine Moore, 29', 'Sheet: "Short natural afro, cropped close"', 15354),
     ('nick_varelas', 'Nick Varelas, 51', 'Sheet: "Thick iron-grey hair combed straight back with tonic"', 18906), ('bernard_ostrow', 'Bernard Ostrow, 69', 'Sheet: "Bald on top with a white fringe"', 7320)]
W, H, G = 480, 600, 24; os.makedirs(O, exist_ok=True)
for id, name, sheet, tris in C:
    o = Image.new('RGB', (W * 6 + G, 130 + (H + 6) * 3), '#15130f'); d = ImageDraw.Draw(o)
    d.text((14, 8), f'{name}: hair', font=F(36, '-Bold'), fill='#e8e0cc'); d.text((14, 56), sheet + '. The real game, High, WebGL2, 1 m, look=hdr, nothing retouched. AFTER also has the faces chat\'s new skin and brows.', font=F(22), fill='#e8e0cc')
    d.text((14, 92), 'BEFORE', font=F(24, '-Bold'), fill='#e8b070'); d.text((W * 3 + G + 14, 92), f'AFTER: about {tris:,} triangles, 1 draw', font=F(24, '-Bold'), fill='#a8d088')
    for r, p in enumerate(('noon', 'lobby', 'night')):
        for k, side in enumerate(('before', 'after')):
            for c, v in enumerate(('front', 'side', 'back')):
                f = f'{S}/{side}/{p}_{v}_{id}.png'; x, y = k * (W * 3 + G) + c * W, 130 + r * (H + 6)
                if os.path.exists(f): o.paste(Image.open(f).convert('RGB').crop((40, 60, 680, 860)).resize((W - 4, H), Image.LANCZOS), (x, y))
                else: d.text((x + 20, y + 20), 'missing', font=F(22), fill='#a05040')
        d.text((10, 136 + r * (H + 6)), {'noon': 'NOON, street', 'lobby': 'LOBBY, 14:00', 'night': 'NIGHT, 22:30'}[p], font=F(20, '-Bold'), fill='#ffffff', stroke_width=2, stroke_fill='#000000')
    o.save(f'{O}/board_H1_{id}.jpg', quality=88); print(f'{O}/board_H1_{id}.jpg', o.size)
