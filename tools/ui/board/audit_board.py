"""Before/after board for the GTA-language HUD audit (playtest 2026-12-03).
  python3 tools/ui/board/audit_board.py   (reads shots/audit/{before,after}/audit_*_{desktop,phone}.png)
Writes docs/research/ui_audit/gta_audit_0N.jpg, one row per page: before (desktop) | after (desktop) | after (phone)."""
import os, textwrap
from PIL import Image, ImageDraw, ImageFont
root = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..'))
F = '/usr/share/fonts/truetype/liberation/LiberationSans-'
f_h, f_b, f_s = ImageFont.truetype(F + 'Bold.ttf', 30), ImageFont.truetype(F + 'Bold.ttf', 17), ImageFont.truetype(F + 'Regular.ttf', 17)
ROWS = [
  ('audit_caption', 'Captions mid-dialogue',
   'Before: the speaker in small amber caps, letter-spaced, the same colour for everyone; a permanent OBJECTIVE card, a permanent clock, a large district title with an amber rule.',
   'After: plain white with a thin black outline at the bottom centre, "Mayhew:" in his own colour (Teddy gold, Delphine coral, Nick blue; others stable by name). Nothing permanent except the minimap with its bars, the stars and the cash.',
   'GTA V: white subtitles with a dark outline, bottom centre, no plate; each protagonist has a colour. RDR2 the same, with the speaker named. Ours now matches that grammar in our own type.'),
  ('audit_prompt', 'A context prompt on an item',
   'Before: a dropped gun had only a small diamond; the prompt strip appeared after 3 s of standing still, and never on touch. The player had no way to know the key.',
   'After: the key and the verb beside the gun, "[F] Pick up .38", with a white marker on it, as soon as it is the nearest thing you can act on. The key follows your bindings. Touch: the marker, and the context button says the verb.',
   'GTA V puts "Press [E] to ..." in its top-left help box; RDR2 puts key + verb bottom right and marks the object. We do both: on the object when we know where it is, bottom right when we don\'t.'),
  ('audit_hud', 'The full HUD (wanted, armed, a hint up)',
   'Before: the objective card, a clock, cash in small type, a weapon label, a red-bordered radio panel with an icon, a district title card. No health bar, no wanted level.',
   'After: wanted stars, cash and (while armed) the gun top right; health and stamina bars on the minimap; the hint in a square black help box top left; radio and the route as plain black-box lines above the minimap; the area name as plain type bottom right.',
   'GTA V permanent HUD: the radar with health/armour bars, and (when relevant) stars and cash top right. Everything else is transient. Same here; stamina takes the armour slot.'),
]
W = 2400; pad = 28; col = (W - pad * 4) // 3
def wrap(d, x, y, text, font, width, fill):
    for line in textwrap.wrap(text, width=width):
        d.text((x, y), line, font=font, fill=fill); y += font.size + 6
    return y
for i, (name, title, before, after, gta) in enumerate(ROWS, 1):
    imgs = [Image.open(os.path.join(root, 'shots/audit', p)).convert('RGB') for p in (f'before/{name}_desktop.png', f'after/{name}_desktop.png', f'after/{name}_phone.png')]
    h = int(col * 900 / 1600)
    page = Image.new('RGB', (W, 120 + h + 300), (18, 18, 18)); d = ImageDraw.Draw(page)
    d.text((pad, 30), f'{title}', font=f_h, fill=(240, 240, 240))
    d.text((W - pad - 640, 38), 'HUD in GTA\'s language: before / after (desktop) / after (phone)', font=f_s, fill=(160, 160, 160))
    for k, im in enumerate(imgs):
        im = im.resize((col, int(im.height * col / im.width))); x = pad + k * (col + pad)
        page.paste(im.crop((0, 0, col, min(h, im.height))), (x, 90))
        d.text((x, 90 + h + 10), ['BEFORE', 'AFTER', 'AFTER (PHONE)'][k], font=f_b, fill=(240, 194, 58) if k else (200, 90, 80))
    y0 = 90 + h + 44
    wrap(d, pad, y0, before, f_s, 64, (200, 200, 200)); wrap(d, pad + col + pad, y0, after, f_s, 64, (235, 235, 235))
    d.text((pad + 2 * (col + pad), y0), 'vs GTA V / RDR2', font=f_b, fill=(240, 194, 58)); wrap(d, pad + 2 * (col + pad), y0 + 26, gta, f_s, 64, (200, 200, 200))
    if name == 'audit_prompt':  # the prompt itself at 2x, beside the AFTER notes
        z = Image.open(os.path.join(root, 'shots/audit/after/audit_prompt_desktop.png')).convert('RGB').crop((885, 545, 1145, 625)).resize((520, 160))
        page.paste(z, (pad + col + pad + col - 520, y0 + 100)); d.text((pad + col + pad + col - 520, y0 + 266), 'the prompt at 2x', font=f_s, fill=(160, 160, 160))
    out = os.path.join(root, 'docs/research/ui_audit', f'gta_audit_0{i}.jpg'); page.save(out, quality=84); print(out)
