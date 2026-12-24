"""Board F4: one person, before and after, four lights, 1 m and 3 m, beside freely licensed portraits (study only, no likeness taken).
   python -I board_f4.py <before dir> <after dir> <refs dir> <id> <title> <out.jpg>"""
import sys, os
from PIL import Image, ImageDraw, ImageFont
B, A, R, ID, TITLE, OUT = sys.argv[1:7]; PL = [('shade', 'Noon, open shade'), ('gold', 'Golden hour, 18:30'), ('lamp', 'Night, street lamp'), ('lobby', 'Corwin lobby, 14:00')]
f = lambda s, b=False: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf' % ('-Bold' if b else ''), s)
w, h, g, X0, Y0 = 440, 550, 10, 150, 96; W = Image.new('RGB', (X0 + 5 * (w + g), Y0 + 4 * (h + g) + 60), (24, 24, 26)); d = ImageDraw.Draw(W); d.text((20, 18), TITLE, fill='white', font=f(30, True))
for i, (p, t) in enumerate(PL):
    d.text((X0 + i * (w + g), 66), t, fill=(200, 200, 205), font=f(20))
    for j, (dr, dist) in enumerate([(B, 1), (A, 1), (B, 3), (A, 3)]):
        q = f'{dr}/{p}_{dist}_{ID}.png'; x, y = X0 + i * (w + g), Y0 + j * (h + g)
        if os.path.exists(q) and os.path.getsize(q) > 20000: W.paste(Image.open(q).convert('RGB').resize((w, h), Image.LANCZOS), (x, y))
        else: d.text((x + 20, y + 20), 'not shot', fill=(200, 90, 90), font=f(20))
for j, t in enumerate(['1 m\nbefore', '1 m\nnow', '3 m\nbefore', '3 m\nnow']): d.multiline_text((16, Y0 + j * (h + g) + 20), t, fill='white', font=f(22, True))
x = X0 + 4 * (w + g); d.text((x, 66), 'Real portraits (other people)', fill=(200, 200, 205), font=f(20)); y = Y0
for n, c, box in [('r1.jpg', 'Fishmonger, Maracaibo\nWilfredo Rodriguez, CC0', None), ('r2.jpg', 'Man with pipe, Pixabay\nThuyHaBich, CC0', None), ('r4.jpg', 'Harajuku at night\nDick Thomas Johnson, CC BY 2.0', None)]:
    q = f'{R}/{n}'
    if not os.path.exists(q): continue
    im = Image.open(q).convert('RGB'); s = max(w / im.width, h / im.height); im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS); l = (im.width - w) // 2; W.paste(im.crop((l, 0, l + w, h)), (x, y)); d.multiline_text((x + 8, y + h - 44), c, fill='white', font=f(15), stroke_width=2, stroke_fill='black'); y += h + g
d.text((X0, W.height - 46), 'Real game, High, WebGL2, ?look=hdr, 720x900 (lens 1 m or 3 m from the face). Hair, clothes and room light are other chats\' work.', fill=(170, 170, 175), font=f(18)); W.save(OUT, quality=88)
