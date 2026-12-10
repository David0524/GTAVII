"""The phone's lab board (oversight, before the real-game board 17): the booth's dial in its states and the four slips,
1080p and iPhone, from tools/ui/phoneLab.ts frames (shots/phone/lab). Writes docs/research/ui_audit/phone_lab.jpg.
  python3 tools/ui/board/phone_lab_board.py"""
import os
from PIL import Image, ImageDraw, ImageFont
root = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..')); L = os.path.join(root, 'shots/phone/lab')
F = '/usr/share/fonts/truetype/liberation/LiberationSans-'
f_h, f_l, f_s = ImageFont.truetype(F + 'Bold.ttf', 30), ImageFont.truetype(F + 'Bold.ttf', 20), ImageFont.truetype(F + 'Regular.ttf', 18)
W, pad = 2720, 28
def img(n): return Image.open(os.path.join(L, n + '.png')).convert('RGB')
def crop_dial(im):  # the dial's corner of a 1080p frame
    return im.crop((0, 0, 900, 620))
def crop_center(im, w, h):
    cx, cy = im.width // 2, im.height // 2; return im.crop((cx - w // 2, cy - h // 2, cx + w // 2, cy + h // 2))
sections = [
  ('The booth\'s dial at 1080p (top left, the world live, subtitles clear)', [(crop_dial(img(f'{n}_hd')), t) for n, t in [('1_booth', 'At the booth: call in first, then the book'), ('2_contact', 'Ma: what a call does, or why not ("Tomorrow")'), ('3_ringing', 'The dime drops: "Ringing KLondike 5-0114..."'), ('4_answered', 'She answers (10c gone: $43.05)'), ('4b_rangout', 'Delroy: "It rings out. Nobody\'s home."'), ('6_wanted', 'Wanted: "Not now." and only Hang up')]], 3),
  ('The slips at 1080p (the paper itself: the pad, the stamp, the typewriter, the scrap)', [(crop_center(img(f'7_slip_{n}_hd'), 760, 420), t) for n, t in [('desk', 'Manny\'s pink WHILE YOU WERE OUT pad (carbon), signed - M.'), ('service', 'Ruby\'s yellow service slip, the time rubber-stamped'), ('office', 'Eleni\'s typed memo, initialed - E.'), ('underDoor', 'Under Teddy\'s door: no form, no name')]], 4),
  ('iPhone (landscape): the dial at the top, clear of the subtitle band; the slips at the thumbs', [(img(f'{n}_phone'), t) for n, t in [('2_contact', 'The dial'), ('4b_rangout', 'Rang out'), ('6_wanted', 'Wanted'), ('7_slip_desk', 'Desk pad (1 of 2, Next)'), ('7_slip_service', 'Service slip'), ('7_slip_office', 'Office memo'), ('7_slip_underDoor', 'Under the door')]], 4),
]
rows = []
for title, ims, cols in sections:
    cw = (W - pad * (cols + 1)) // cols
    ims = [(im.resize((cw, int(im.height * cw / im.width))), t) for im, t in ims]
    rh = max(i.height for i, _ in ims) + 40
    rows.append((title, ims, cols, cw, rh, (len(ims) + cols - 1) // cols))
H = 110 + sum(50 + r[4] * r[5] for r in rows) + 30
page = Image.new('RGB', (W, H), (18, 18, 18)); d = ImageDraw.Draw(page)
d.text((pad, 26), 'The 1974 phone: booth dial and slips (UI lab, 1080p and iPhone)', font=f_h, fill=(240, 240, 240))
d.text((pad, 68), 'Narrative\'s content/ui/phone.json (3c46cd7a): no cell phone, car phone or pager. UI 96c7e3e7 + paper pass. Lab data; the real-game board 17 follows gameplay\'s wiring.', font=f_s, fill=(160, 160, 160))
y = 110
for title, ims, cols, cw, rh, nr in rows:
    d.text((pad, y), title, font=f_l, fill=(240, 194, 58)); y += 40
    for k, (im, t) in enumerate(ims):
        x = pad + (k % cols) * (cw + pad); yy = y + (k // cols) * rh
        page.paste(im, (x, yy)); d.text((x, yy + im.height + 8), t, font=f_s, fill=(215, 215, 215))
    y += rh * nr + 10
out = os.path.join(root, 'docs/research/ui_audit', 'phone_lab.jpg'); page.save(out, quality=84); print(out, page.size)
