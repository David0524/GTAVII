"""Board F1: the ten most-seen characters at 1 m as they are today. python board_f1.py <folder with noon_/lobby_/night_/gpu_noon_ shots>"""
import sys, os
from PIL import Image, ImageDraw, ImageFont
S = sys.argv[1]; F = lambda n, b='': ImageFont.truetype(f'/usr/share/fonts/truetype/dejavu/DejaVuSans{b}.ttf', n)
C = [('teddy_arce', 'Teddy, 34', 'Orange, waxy skin; soft photo, no pores; no lashes, no stubble; none of the broken nose, brow scar or heavy brows his sheet asks for.'),
 ('delphine_moore', 'Delphine, 29', 'Hair is a cap of scales; eyes held wide, no lid weight; brows are two black strips; one flat brown with no highlight structure.'),
 ('nick_varelas', 'Nick, 51', 'Hair is a wig laid on the head with a cut-out edge; lipstick-red mouth; brows pale, not heavy and dark as written.'),
 ('odessa_pruitt', 'Odessa, 67', 'A gray cap band between hairline and hair; no bun; grey brow slabs; face so dark and even that its lines vanish.'),
 ('carl_mayhew', 'Mayhew, 46', 'Skin gray-white, not flushed; gray cap band where a sandy comb-over should be; dark brows (pale as written); doll-blue eyes.'),
 ('bernard_ostrow', 'Ostrow, 69', 'Skin like plaster; a gray skullcap instead of a bald crown and white fringe; dark brows; smears for wrinkles.'),
 ('rita_haines', 'Rita, 44', 'Wrong hair: gray cap, not her glossy black bob wig; reads as a man; specks for skin detail.'),
 ('mi_sook_baek', 'Mi-sook, 38', 'Cap band again, no permanent wave; same skull and mouth as Ostrow and Rita; skin a flat cream.'),
 ('eleni_varelas', 'Eleni, 48', 'Gray cap band, no dark chignon; reads as a man; skin flat khaki.'),
 ('ruth_calloway', 'Ruth, 38', 'Hair bursts into spikes (a fitting fault); same round glasses as three others; brows stuck on.')]
W, H = 400, 500; rows = [('noon', 'NOON, street'), ('lobby', 'LOBBY, Corwin, 14:00'), ('night', 'NIGHT, street, 22:30')]; T = 178; HD = 150
o = Image.new('RGB', (W * 10, HD + (H + 6) * 3 + T + 560), '#15130f'); d = ImageDraw.Draw(o)
d.text((14, 10), 'F1  The ten most-seen characters at 1 m, as they are today', font=F(40, '-Bold'), fill='#e8e0cc')
d.text((14, 66), 'The real game (engine batch 95 + characters 732a2b8b), High, WebGL2, cutscene bodies, one mark and one camera per row, lens 24 degrees, look=hdr, crowd and traffic off. Nothing added or retouched.', font=F(24), fill='#e8e0cc')
d.text((14, 100), 'Found in the code: the skin light-scatter pass exists but is never switched on in the game; speech, expression and blink data reach the actors and are dropped (charactersActors.ts), so no face talks or blinks.', font=F(24), fill='#e8b070')
for r, (k, t) in enumerate(rows):
    y = HD + r * (H + 6)
    for i, (c, _, _) in enumerate(C):
        f = f'{S}/{k}_{c}.png'
        if os.path.exists(f): o.paste(Image.open(f).convert('RGB').crop((90, 60, 630, 735)).resize((W - 4, H), Image.LANCZOS), (i * W, y))
    d.rectangle((0, y, 330, y + 32), fill='#15130f'); d.text((8, y + 3), t, font=F(22), fill='#e8e0cc')
def wrap(s, w, f):
    out, l = [], ''
    for a in s.split():
        if d.textlength(l + ' ' + a, font=f) > w: out.append(l); l = a
        else: l = (l + ' ' + a).strip()
    return out + [l]
y = HD + 3 * (H + 6)
for i, (_, n, s) in enumerate(C):
    d.text((i * W + 6, y + 4), n, font=F(23, '-Bold'), fill='#e8e0cc')
    for j, l in enumerate(wrap(s, W - 14, F(18))): d.text((i * W + 6, y + 34 + j * 23), l, font=F(18), fill='#cfc7b4')
y += T; x = 0
for c in C:
    f = f'{S}/gpu_noon_{c[0]}.png'
    if os.path.exists(f): o.paste(Image.open(f).convert('RGB').crop((60, 40, 420, 490)).resize((W - 4, H), Image.LANCZOS), (x, y + 40)); x += W
d.text((8, y + 6), 'The same on WebGPU, noon (480 x 600; software GPU, minutes a face): checked on the faces shown: same faults as WebGL2', font=F(22), fill='#e8e0cc')
os.makedirs('shots/faces', exist_ok=True); o.save('shots/faces/board_F1_today.jpg', quality=88); print(o.size, os.path.getsize('shots/faces/board_F1_today.jpg') // 1024, 'KB')
