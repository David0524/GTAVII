"""Board F5: Teddy (old head and new), Nick and Delphine at 1 m beside sharp colour portraits (NASA, public domain; study of skin and eyes only).
   python -I board_f5.py <old dir> <new dir> <refs dir> <out.jpg>"""
import sys, os
from PIL import Image, ImageDraw, ImageFont
O, N, R, OUT = sys.argv[1:5]; PL = [('shade', 'Noon, open shade'), ('gold', 'Golden hour, 18:30'), ('lamp', 'Night, street lamp'), ('lobby', 'Corwin lobby, 14:00')]
f = lambda s, b=False: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf' % ('-Bold' if b else ''), s); w, h, g, X0, Y0 = 480, 600, 10, 170, 96
rows = [('Teddy\nold head', O, 'teddy_arce', None), ('Teddy\nnew head', N, 'teddy_arce', 'ref_jsc2025e068207_alt.jpg'), ('Nick', N, 'nick_varelas', 'ref_jsc2003e41874.jpg'), ('Delphine', N, 'delphine_moore', 'ref_jsc2026e035015_alt.jpg')]
W = Image.new('RGB', (X0 + 5 * (w + g), Y0 + len(rows) * (h + g) + 50), (24, 24, 26)); d = ImageDraw.Draw(W); d.text((20, 18), 'F5  Eyes and skin, tuned on three people', fill='white', font=f(30, True))
for i, (p, t) in enumerate(PL): d.text((X0 + i * (w + g), 66), t, fill=(200, 200, 205), font=f(20))
d.text((X0 + 4 * (w + g), 66), 'Real people (NASA, public domain)', fill=(200, 200, 205), font=f(20))
for j, (t, D, n, ref) in enumerate(rows):
    y = Y0 + j * (h + g); d.multiline_text((16, y + 20), t, fill='white', font=f(22, True))
    for i, (p, _) in enumerate(PL):
        q = f'{D}/{p}_1_{n}.png'
        if os.path.exists(q) and os.path.getsize(q) > 20000: W.paste(Image.open(q).convert('RGB').resize((w, h), Image.LANCZOS), (X0 + i * (w + g), y))
        else: d.text((X0 + i * (w + g) + 20, y + 20), 'no picture', fill=(200, 90, 90), font=f(20))
    if ref: W.paste(Image.open(f'{R}/{ref}').convert('RGB').resize((w, h), Image.LANCZOS), (X0 + 4 * (w + g), y))
d.text((X0, W.height - 38), 'Real game, High, WebGL2, ?look=hdr&gi=1 on light step b19252a1, 720x900, lens 1 m from the face. Haircuts, clothes and the light are other chats\' work.', fill=(170, 170, 175), font=f(18)); W.save(OUT, quality=88)
