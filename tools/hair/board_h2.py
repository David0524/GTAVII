"""Board H2: grown hair by the photoreal standard. python3 -I tools/hair/board_h2.py <scratch folder with h2/ and after/> <out.jpg>"""
import os, sys
from PIL import Image, ImageDraw, ImageFont
S, O = sys.argv[1:3]; F = lambda n, b='': ImageFont.truetype(f'/usr/share/fonts/truetype/dejavu/DejaVuSans{b}.ttf', n)
C = [('teddy_arce', 'Teddy, parted cut'), ('mi_sook_baek', 'Mi-sook, permanent'), ('delphine_moore', 'Delphine, cropped'), ('nick_varelas', 'Nick, combed back'), ('bernard_ostrow', 'Ostrow, fringe'), ('carl_mayhew', 'Mayhew, comb-over')]
R = [('NOON, sun behind', 'h2/sunback', 1), ('NOON, sun in face', 'h2/sunface', 1), ('RAIN, noon', 'h2/rain', 1), ('SHADE, 18:00', 'h2/shade', 1), ('NIGHT, 22:30', 'night', 1), ('4 m, 35° lens, cropped', 'h2/m4', 4), ('20 m, 35° lens, cropped', 'h2/m20', 20)]
W, H = 420, 500; X0 = 0; HD = 120
P = Image.open('references/img/documerica_556823.jpg').convert('RGB'); REF = {'mi_sook_baek': (520, 372, 620, 452), 'nick_varelas': (346, 368, 446, 428), 'bernard_ostrow': (400, 455, 550, 600), 'delphine_moore': (742, 236, 802, 290), 'teddy_arce': (0, 312, 90, 392)}
o = Image.new('RGB', (W * 6, HD + (H + 4) * len(R) + 420), '#15130f'); d = ImageDraw.Draw(o)
d.text((12, 8), 'H2  Grown hair by the photoreal standard', font=F(36, '-Bold'), fill='#e8e0cc'); d.text((12, 56), 'The real game, High, WebGL2, look=hdr, nothing retouched. 1 m unless marked. Skin and brows: the faces chat.', font=F(20), fill='#cfc7b4')
for i, (_, n) in enumerate(C): d.text((i * W + 12, 88), n, font=F(22, '-Bold'), fill='#a8d088')
miss = []
for r, (t, f, dist) in enumerate(R):
    y = HD + r * (H + 4)
    for i, (c, _) in enumerate(C):
        p = f'{S}/h2/night_{c}.png' if f == 'night' and os.path.exists(f'{S}/h2/night_{c}.png') else f'{S}/after/night_side_{c}.png' if f == 'night' else f'{S}/{f}_{c}.png'
        if not os.path.exists(p): miss.append(p); d.text((i * W + 20, y + 60), 'not shot', font=F(20), fill='#77705f'); continue
        m = Image.open(p).convert('RGB'); k = 1 if dist == 1 else 0.36 if dist == 4 else 0.085; w, h = 720 * k * .84, 720 * k; cx, cy = 360, 450 - (30 if dist == 1 else 0)
        o.paste(m.crop((int(cx - w / 2), int(cy - h / 2), int(cx + w / 2), int(cy + h / 2))).resize((W - 4, H), Image.LANCZOS if dist == 1 else Image.BICUBIC), (i * W, y))
    d.text((10, y + 8), t, font=F(20, '-Bold'), fill='#fff', stroke_width=2, stroke_fill='#000')
y = HD + len(R) * (H + 4)
for i, (c, _) in enumerate(C):
    if c in REF: m = P.crop(REF[c]); m.thumbnail((40, 40)) if False else None; m = m.convert('L').convert('RGB'); s = min((W - 4) / m.width, 380 / m.height); o.paste(m.resize((int(m.width * s), int(m.height * s)), Image.LANCZOS), (i * W, y + 34))
d.text((10, y + 4), 'PHOTOGRAPHS: New York subway, July 1974 (Jim Pickerell, EPA DOCUMERICA 556823, public domain), for shape, outline and tone; colour removed (faded film)', font=F(19), fill='#e8b070')
o.save(O, quality=88); print(O, o.size, 'missing', len(miss))
