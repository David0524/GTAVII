"""The period HUD in the real game, re-filmed (oversight's period_real notes): 1080p | iPhone.
  npx tsx tools/ui/periodReal.ts --out shots/period --tag real;  UI_SHA=<sha> python3 tools/ui/board/period_real_board.py
Writes docs/research/ui_audit/period_real.jpg."""
import os, textwrap
from PIL import Image, ImageDraw, ImageFont
root = os.environ.get('ROOT') or os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..'))  # ROOT: the checkout the shots were filmed in
out_root = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..'))
F = '/usr/share/fonts/truetype/liberation/LiberationSans-'
f_h, f_s = ImageFont.truetype(F + 'Bold.ttf', 30), ImageFont.truetype(F + 'Regular.ttf', 17)
f_n = ImageFont.truetype(F + 'Regular.ttf', 21); f_l = ImageFont.truetype(F + 'Bold.ttf', 22)
W = 2720; pad = 32; cw = (W - pad * 3) // 2; hh = int(cw * 9 / 16); c3 = (W - pad * 4) // 3
def wrap(d, x, y, text, font, width, fill):
    for line in textwrap.wrap(text, width=width):
        d.text((x, y), line, font=font, fill=fill); y += font.size + 7
    return y

# ---- page 18: the period HUD in the real game, 1080p | iPhone (tools/ui/periodReal.ts --tag real), with oversight's
# period_real notes answered (wheel on iPhone, caption under the wheel, rounds wording, custody focus and sizes, plate size)
P18 = [('1_street', 'The street before anything: minimap in printed-map keyline, the caption, the place card'),
       ('2_readout', 'A gun drawn: the readout plate (rounds, the gun, "In plain sight" a size up in red)'),
       ('3_wheel', 'The wheel held: the ring fits the screen and ends above the caption on iPhone; the hub one line on a phone; the render inside its box with the name under it'),
       ('4_police', 'A report filed, the police on the lead: the meter and the dispatch caption (no stars)'),
       ('5_searching', 'Searching: the cooling bars; dispatch in the radio caption style. At 1080p the world is black under a live HUD (see Found on the way)'),
       ('6_failed', 'A job failed: Retry / Carry on, the title in the house voice'),
       ('7_passed', 'A job passed: the card. At 1080p the world under it is still black, on WebGL with no context loss recorded'),
       ('8_hospital', 'The hospital card: the bill, what was paid, what was taken ("24 rounds of .38")'),
       ('9_custody', 'Custody: the first way out you can afford is lit; what you can\'t cover is muted; the clerk\'s list under the facts on iPhone; small-caps property tags; one-line title at 1080p')]
rowh = hh + 52
page = Image.new('RGB', (W, 140 + len(P18) * rowh + 520), (18, 18, 18)); d = ImageDraw.Draw(page)
d.text((pad, 30), 'The period HUD in the real game, re-filmed: 1080p | iPhone', font=f_h, fill=(240, 240, 240))
d.text((pad, 74), f'WebGL (?webgl=1), dev server, engine 8cee19a2 + UI {os.environ.get("UI_SHA", "")}. __T74.contextLost null and the frame guard empty at the police and passed frames, both sizes.', font=f_s, fill=(160, 160, 160))
d.text((pad, 104), '1080p', font=f_l, fill=(240, 194, 58)); d.text((pad * 2 + cw, 104), 'iPhone landscape', font=f_l, fill=(240, 194, 58))
for k, (n, label) in enumerate(P18):
    y = 140 + k * rowh
    for j, sz in enumerate(('hd', 'phone')):
        f = os.path.join(root, 'shots/period', f'real_{sz}_{n}.png')
        if not os.path.exists(f): continue
        im = Image.open(f).convert('RGB'); im = im.resize((cw, int(im.height * cw / im.width)))
        page.paste(im.crop((0, 0, cw, min(hh, im.height))), (pad + j * (cw + pad), y))
    d.text((pad, y + hh + 10), label, font=f_l, fill=(240, 194, 58))
y1 = 140 + len(P18) * rowh + 10
for k, (hd, txt) in enumerate([
    ('Oversight\'s notes, answered', '1 Wheel: radius capped to the screen, set from the top on short screens, the hub one line on a phone, the engine\'s render pinned in its box above the name, the ammo tags inside the wedge. 2 It ends above the caption, so Teddy\'s line stays clear. 3 "24 rounds of .38", in the ledger and the clerk\'s list. 4 Custody opens on the first way out you can afford; the rest muted, not lit; the clerk\'s list under the facts on iPhone; property tags in small caps at label size; "In custody" on one line. 5 "In plain sight" a size up.'),
    ('vs GTA VI (primary), GTA V, RDR2', 'GTA VI and V: a radial wheel by class, the weapon as a picture, slow motion while held; the busted/wasted beats are a word over a grey world. RDR2: a wheel with a period object\'s heft, and jail as a fade. Ours keeps the mechanic (hold, aim, release; the gun as a picture; the world kept under every card) in our own 1974 identity: cream plates on black, a printed keyline, Franklin, no stars, no single word stamped on the screen, and custody as choices with prices, which is our mechanic.'),
    ('Found on the way', 'Lab frames hid two things the real game showed: the engine\'s 512 px item render spilled over the selected wedge\'s name (the lab has no renders; now ?thumbs=1 gives it real-size ones), and on a slow frame the custody focus showed dark type on no plate (a .14 s background fade caught at its start; the plate and its type now switch together). The black world is not only WebGPU: on ?webgl=1 at 1080p the world goes black under a live HUD from searching on (iPhone is fine), with contextLost null and no frame-guard errors at the police and passed frames. Sent to engine. Real devices that do lose the GPU get "The picture went out." (9.3).')]):
    x = pad + k * (c3 + pad); d.text((x, y1), hd, font=f_l, fill=(240, 194, 58)); wrap(d, x, y1 + 34, txt, f_n, 72, (215, 215, 215))
out = os.path.join(out_root, 'docs/research/ui_audit', 'period_real.jpg'); page.save(out, quality=82); print(out)
