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
   'After: plain white with a thin black outline at the bottom centre, "Mayhew:" in his own colour (Teddy gold, Delphine coral, Nick blue; others stable by name). Nothing else stays: map, cash and bars fade as in GTA VI.',
   'GTA VI (primary): restrained white captions at the bottom, no plate; speaker names and a background are options, not the default. GTA V colour-codes its leads; RDR2 names the speaker. Ours: the GTA VI restraint, the V/RDR2 name in colour, our own type.'),
  ('audit_prompt', 'A context prompt on an item',
   'Before: a dropped gun had only a small diamond; the prompt strip appeared after 3 s of standing still, and never on touch. The player had no way to know the key.',
   'After: the key and the verb beside the gun, "[F] Pick up .38", with a white marker on it, as soon as it is the nearest thing you can act on. The key follows your bindings. Touch: the marker, and the context button says the verb.',
   'GTA VI (primary): "there when you need it, not distracting" (Rockstar, Stuart Petri); prompts stay small and contextual. RDR2 puts key + verb by the object; GTA V uses the top-left help box. Ours: key + verb on the object, bottom right when its position is unknown.'),
  ('audit_hud', 'The full HUD (wanted, armed, a hint up)',
   'Before: the objective card, a clock, cash in small type, a weapon label, a red-bordered radio panel with an icon and a header, a route box with a header, a district title card. No health bar, no police level.',
   'After: wanted stars, cash and (while armed) the gun top right; health and stamina bars on the minimap; the hint in a square black help box top left; the radio one line ("Dispatch: ...") and the route as plain black-box lines with no header labels; the area name as plain type bottom right. Sizes in vh with a px floor (captions ~2.45% of height). On a phone, one transient up top at a time: help, then radio, then route.',
   'GTA VI (primary): the default HUD fades; a D-pad tap brings back the rounded-square minimap, cash and status bars; a route keeps the map up; a chase turns the map into a red search area. Ours does the same (hold the HUD key; Settings On = Classic). GTA keeps its stars; we don\'t copy them (the gameplay brief has witness-based police, no stars): a five-step dispatch meter with the tier in words.'),
]
W = 2720; pad = 32; col = (W - pad * 3) // 2
def wrap(d, x, y, text, font, width, fill):
    for line in textwrap.wrap(text, width=width):
        d.text((x, y), line, font=font, fill=fill); y += font.size + 7
    return y
f_n = ImageFont.truetype(F + 'Regular.ttf', 21); f_l = ImageFont.truetype(F + 'Bold.ttf', 22)
for i, (name, title, before, after, gta) in enumerate(ROWS, 1):
    imgs = [Image.open(os.path.join(root, 'shots/audit', p)).convert('RGB') for p in (f'before/{name}_desktop.png', f'after/{name}_hd.png', f'after/{name}_qhd.png', f'after/{name}_phone.png')]
    h = int(col * 9 / 16)
    page = Image.new('RGB', (W, 110 + 2 * (h + 60) + 330), (18, 18, 18)); d = ImageDraw.Draw(page)
    d.text((pad, 30), title, font=f_h, fill=(240, 240, 240))
    d.text((W - pad - 780, 40), 'HUD in GTA VI\'s language: before, after at 1080p / 1440p / iPhone landscape', font=f_s, fill=(160, 160, 160))
    labels = ['BEFORE (1600x900)', 'AFTER 1080p (1920x1080)', 'AFTER 1440p (2560x1440)', 'AFTER iPhone 13 landscape']
    for k, im in enumerate(imgs):
        im = im.resize((col, int(im.height * col / im.width)))
        x = pad + (k % 2) * (col + pad); y = 100 + (k // 2) * (h + 60)
        page.paste(im.crop((0, 0, col, min(h, im.height))), (x, y))
        d.text((x, y + min(h, im.height) + 12), labels[k], font=f_l, fill=(240, 194, 58) if k else (200, 90, 80))
    y0 = 100 + 2 * (h + 60) + 10; c3 = (W - pad * 4) // 3
    for k, (hd, txt) in enumerate([('Before', before), ('After', after), ('vs GTA VI (primary), GTA V, RDR2', gta)]):
        x = pad + k * (c3 + pad); d.text((x, y0), hd, font=f_l, fill=(240, 194, 58)); wrap(d, x, y0 + 34, txt, f_n, 72, (215, 215, 215))
    out = os.path.join(root, 'docs/research/ui_audit', f'gta_audit_0{i}.jpg'); page.save(out, quality=82); print(out)

# ---- page 4: the menus pass (before / after at 1080p): pockets, settings, a shop, the car lot
MENUS = [('pockets', 'Pockets (pause hub)'), ('settings', 'Settings'), ('shop_fence', 'A shop (the fence)'), ('carlot', 'The car lot')]
col = (W - pad * 3) // 2; h = int(col * 9 / 16)
page = Image.new('RGB', (W, 100 + len(MENUS) * (h + 56) + 300), (18, 18, 18)); d = ImageDraw.Draw(page)
d.text((pad, 30), 'Menus: the same restraint', font=f_h, fill=(240, 240, 240))
d.text((W - pad - 520, 40), 'before (left) / after (right), 1080p', font=f_s, fill=(160, 160, 160))
for r, (name, label) in enumerate(MENUS):
    for k, sub in enumerate(('menus_before', 'menus_after')):
        im = Image.open(os.path.join(root, 'shots/audit', sub, f'{name}_hd.png')).convert('RGB').resize((col, h))
        x = pad + k * (col + pad); y = 100 + r * (h + 56); page.paste(im, (x, y))
        d.text((x, y + h + 10), f"{'BEFORE' if k == 0 else 'AFTER'} · {label}", font=f_l, fill=(240, 194, 58) if k else (200, 90, 80))
y0 = 100 + len(MENUS) * (h + 56) + 10
wrap(d, pad, y0, 'Before: Design A\'s tells everywhere: tiny tracked capitals for every label (CASH ON HAND, HE\'S SELLING · 5, CARRY · POCKET), amber bars and amber-tinted selections, an amber Buy button; the tab keys printed as "BRACKET".', f_n, 120, (215, 215, 215))
wrap(d, pad + col + pad, y0, 'After: sentence case with no tracking (the period newspaper keeps its caps), white as the only accent (a white-tinted selection, a white Buy button with a black label); shops show the focused item big (drawing, facts, price, how short you are) and the car lot opens on its first car as the hero, rows at Pockets size; the real key names ([ and ]), and the menus scaled up on taller screens (x1.2 at 1080p, x1.55 at 1440p). GTA VI and V menus: white on dark, plain labels, one accent; ours now the same, in our own type.', f_n, 120, (215, 215, 215))
out = os.path.join(root, 'docs/research/ui_audit', 'gta_audit_04.jpg'); page.save(out, quality=82); print(out)
