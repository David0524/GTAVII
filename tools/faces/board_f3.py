"""Board F3: Teddy and Nick, today's heads beside the cast's common head, same mark and camera. python board_f3.py <folder>"""
import sys
from PIL import Image, ImageDraw, ImageFont
S = sys.argv[1]; F = lambda n, b='': ImageFont.truetype(f'/usr/share/fonts/truetype/dejavu/DejaVuSans{b}.ttf', n)
R = [('now', 'teddy_arce', 'Teddy, today', 'Photo head. Natural surface, but no broken nose or brow scar, and it cannot speak, blink or change expression.'), ('ict', 'teddy_arce', 'Teddy, common head', 'His written nose, scar and heavy brows; it can speak. To fix: the jaw runs into the neck with a hard line, parting and stiff hair, no pores yet.'),
     ('now', 'nick_varelas', 'Nick, today', 'Photo head, lipstick mouth, pale brows. Ashen here: my colour correction went too far; eased since, not reshot. Cannot speak.'), ('ict', 'nick_varelas', 'Nick, common head', 'Heavy, past fifty, dark brows as written; it can speak. To fix: hair laid like a cap, no pores yet.')]
W, H = 480, 576; o = Image.new('RGB', (W * 4, 150 + 3 * (H + 4) + 120), '#15130f'); d = ImageDraw.Draw(o)
d.text((12, 8), "F3  Teddy and Nick: today's heads, and the head type the rest of the cast has", font=F(34, '-Bold'), fill='#e8e0cc')
d.text((12, 56), 'The real game, High, WebGL2, 1 m, same mark, camera and light in each row; both use the corrected skin colour. Not checked on WebGPU or Low.', font=F(20), fill='#cfc7b4')
d.text((12, 84), 'Moving faces have been seen on this head type for Mayhew and Delphine, not yet for these two men.', font=F(20), fill='#cfc7b4')
for i, (k, c, n, t) in enumerate(R):
    d.text((i * W + 8, 116), n, font=F(24, '-Bold'), fill='#e8b070')
    for r, p in enumerate(('noon', 'lobby', 'night')): o.paste(Image.open(f'{S}/{k}_{p}_{c}.png').convert('RGB').crop((90, 80, 630, 728)).resize((W - 4, H), Image.LANCZOS), (i * W, 150 + r * (H + 4)))
    l, y = '', 154 + 3 * (H + 4)
    for w in t.split() + ['']:
        if not w or d.textlength(l + ' ' + w, font=F(17)) > W - 20: d.text((i * W + 8, y), l, font=F(17), fill='#cfc7b4'); y += 22; l = w
        else: l = (l + ' ' + w).strip()
o.save('shots/faces/board_F3_teddy_nick.jpg', quality=88); print(o.size)
