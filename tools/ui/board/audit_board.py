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

# ---- page 5: HUD pass 2, the weapon readout and the weapon wheel (before 1080p / after 1080p, the wheel at 1080p and on a phone)
P5 = [('audit/now/audit_hud_hd.png', 'BEFORE · readout: a text label and pips'), ('hud2/after/hud2_readout_hd.png', 'AFTER · readout: the gun and its rounds'),
      ('hud2/after/hud2_wheel_hd.png', 'AFTER · the wheel, 1080p'), ('hud2/after/hud2_wheel_touch_phone.png', 'AFTER · the wheel, iPhone landscape, touch')]
col = (W - pad * 3) // 2; h = int(col * 9 / 16)
page = Image.new('RGB', (W, 100 + 2 * (h + 60) + 360), (18, 18, 18)); d = ImageDraw.Draw(page)
d.text((pad, 30), 'The weapon wheel and the weapon readout (HUD pass 2)', font=f_h, fill=(240, 240, 240))
d.text((W - pad - 640, 40), 'our 1974 object in GTA VI\'s grammar', font=f_s, fill=(160, 160, 160))
for k, (p, label) in enumerate(P5):
    im = Image.open(os.path.join(root, 'shots', p)).convert('RGB'); im = im.resize((col, int(im.height * col / im.width)))
    x = pad + (k % 2) * (col + pad); y = 100 + (k // 2) * (h + 60)
    page.paste(im.crop((0, 0, col, min(h, im.height))), (x, y))
    d.text((x, y + min(h, im.height) + 12), label, font=f_l, fill=(240, 194, 58) if k else (200, 90, 80))
y0 = 100 + 2 * (h + 60) + 10; c3 = (W - pad * 4) // 3
for k, (hd, txt) in enumerate([
    ('Before', 'The equipped gun was a text label with pips for rounds and "12 spare". The selector was a list on a hairline ellipse: names and notes, no picture of the gun, no direction to aim, no slow-down.'),
    ('After', 'Top right: the gun itself (engine itemThumb, the drawn icon until the render lands; the lab has no engine, so these frames show the icon), rounds in it over rounds on you, the name and what shows. The wheel: a ring of black enamel segments with a chrome rim, the lit slot in cream enamel, the gun in each slot with its total rounds, a gold dot on the one drawn; the hub gives name, rounds, whether it prints, and what your coat hides. Hold the selector, aim with the mouse, either stick or the finger still down from the long-press, let go to draw; a tap works too. The world runs at a quarter speed while it\'s open (gameplay 7142b3db).'),
    ('vs GTA VI (primary), GTA V, RDR2', 'GTA VI and V: a radial wheel by class with slow motion while it is held, and the weapon as a picture with its ammo top right. RDR2: a wheel too, with a period object\'s heft. Ours keeps the genre\'s mechanic (hold, aim, release; slow-mo; the gun as a picture) but not their geometry, colours or icons: enamel and chrome, our own type, and concealment in the hub, our mechanic.')]):
    x = pad + k * (c3 + pad); d.text((x, y0), hd, font=f_l, fill=(240, 194, 58)); wrap(d, x, y0 + 34, txt, f_n, 72, (215, 215, 215))
out = os.path.join(root, 'docs/research/ui_audit', 'gta_audit_05.jpg'); page.save(out, quality=82); print(out)

# ---- page 6: HUD pass 2, items 3-5: the outcome cards, the minimap, dispatch on the air
P6 = [('hud2/after/hud2_done_hd.png', 'AFTER · a mission done, 1080p'), ('hud2/after/hud2_hospital_hd.png', 'AFTER · the hospital, 1080p'),
      ('hud2/after/hud2_route_hd.png', 'AFTER · minimap 28vh, the route, dispatch as a caption'), ('hud2/after/hud2_hospital_phone.png', 'AFTER · the hospital, iPhone landscape')]
page = Image.new('RGB', (W, 100 + 2 * (h + 60) + 380), (18, 18, 18)); d = ImageDraw.Draw(page)
d.text((pad, 30), 'Outcome cards, minimap, dispatch (HUD pass 2, items 3-5)', font=f_h, fill=(240, 240, 240))
d.text((W - pad - 640, 40), 'our words and grade in GTA VI\'s grammar', font=f_s, fill=(160, 160, 160))
for k, (p, label) in enumerate(P6):
    im = Image.open(os.path.join(root, 'shots', p)).convert('RGB'); im = im.resize((col, int(im.height * col / im.width)))
    x = pad + (k % 2) * (col + pad); y = 100 + (k // 2) * (h + 60)
    page.paste(im.crop((0, 0, col, min(h, im.height))), (x, y))
    d.text((x, y + min(h, im.height) + 12), label, font=f_l, fill=(240, 194, 58))
y0 = 100 + 2 * (h + 60) + 10
for k, (hd, txt) in enumerate([
    ('Before', 'Mission end: a black band wiped across the frame with an amber rule, "DONE" in tracked amber caps over the mission name. Hospital and release: a black screen with a cream panel and amber Retry. The minimap at 25vh with a thin route. Dispatch: a log line in a box at mid-left, cut off with an ellipsis, up for 6 s whether or not it was still being said.'),
    ('After', 'The street freezes behind the card, graded down (greyer for a failure) and the HUD and touch controls step aside; the head in narrative\'s film-reel words, large and white ("That\'s a wrap", "Back to one", "Lights out", "Sprung"), the mission, the reason or the hospital and the bill under it; the facts in sentence case; a white Retry. The minimap at 28vh with a heavier route and north on a rim tab. Dispatch prints as a caption on the air, the whole line, for as long as it is spoken (the no-audio-only rule), then goes.'),
    ('vs GTA VI (primary), GTA V, RDR2', 'GTA VI and V hold their big moments as large type over the frozen, graded frame and clear the HUD; ours does the same with our grade, our type and our words (never "Mission passed", "Wasted", "Busted"). GTA VI\'s minimap is the rounded square at a size that reads at a glance; ours now matches the scale. GTA voices police radio without printing it; our rule is that nothing is audio-only, so it reads like a caption and leaves with the voice.')]):
    x = pad + k * (c3 + pad); d.text((x, y0), hd, font=f_l, fill=(240, 194, 58)); wrap(d, x, y0 + 34, txt, f_n, 72, (215, 215, 215))
out = os.path.join(root, 'docs/research/ui_audit', 'gta_audit_06.jpg'); page.save(out, quality=82); print(out)

# ---- page 7: the touch controls pass (iPhone 13 landscape): before, then on foot, combat, driving, idle
P7 = [('hud2/after/hud2_phone_phone.png', 'BEFORE · outlined circles, words, ghost labels'), ('hud2/touch/touch_foot_phone.png', 'AFTER · on foot, the context verb the big one'),
      ('hud2/touch/touch_combat_phone.png', 'AFTER · combat: fire, reload, cover, the context'), ('hud2/touch/touch_drive_phone.png', 'AFTER · driving: pedals, hand brake, drive-by, get out'),
      ('hud2/touch/touch_idle_phone.png', 'AFTER · idle 3.5 s: the buttons drop back'), ('hud2/touch/hud2_hospital_phone.png', 'AFTER · a card on the phone: thumb-height buttons')]
rows = (len(P7) + 1) // 2
page = Image.new('RGB', (W, 100 + rows * (h + 60) + 380), (18, 18, 18)); d = ImageDraw.Draw(page)
d.text((pad, 30), 'Touch controls (HUD pass 2)', font=f_h, fill=(240, 240, 240))
d.text((W - pad - 640, 40), 'iPhone 13 landscape, judged against GTA and RDR2 on phones', font=f_s, fill=(160, 160, 160))
for k, (p, label) in enumerate(P7):
    im = Image.open(os.path.join(root, 'shots', p)).convert('RGB'); im = im.resize((col, int(im.height * col / im.width)))
    x = pad + (k % 2) * (col + pad); y = 100 + (k // 2) * (h + 60)
    page.paste(im.crop((0, 0, col, min(h, im.height))), (x, y))
    d.text((x, y + min(h, im.height) + 12), label, font=f_l, fill=(240, 194, 58) if k else (200, 90, 80))
y0 = 100 + rows * (h + 60) + 10
for k, (hd, txt) in enumerate([
    ('Before', 'Generic outlined circles with words ("Jump", "Weapon", "Steal car"); under any menu every button showed at a fifth, hidden ones too, so "Brake" sat over "Weapon" and "Gas" over "Jump"; the pressed state in amber; Jump the biggest thing on the right.'),
    ('After', 'Glyphs, not words (jump, fire, gas, brake, hand brake, weapon, reload, cover, crouch, photo, menu); the word returns small under a glyph only when it changes (Climb, Jammed, Stand, Leave, Auto). The context verb is the big button and the only one that speaks ("Pick up .38", "Steal car", "Get out"), right above the primary in the right thumb\'s arc. Buttons not in play are gone, not ghosted. White is the only accent. After 3.5 s without a thumb on the glass everything drops back so the street shows; any touch lifts it.'),
    ('vs GTA / RDR2 on phones', 'GTA\'s and RDR2\'s phone and remote-play layouts: few buttons, glyphs, the action you can take now as the big contextual one, controls that fade when unused. Ours keeps that grammar with our own glyphs and type and our contextual verbs; the movement stick still appears where the thumb lands.')]):
    x = pad + k * (c3 + pad); d.text((x, y0), hd, font=f_l, fill=(240, 194, 58)); wrap(d, x, y0 + 34, txt, f_n, 72, (215, 215, 215))
out = os.path.join(root, 'docs/research/ui_audit', 'gta_audit_07.jpg'); page.save(out, quality=82); print(out)

# ---- page 8: HUD pass 3, items 1-4: the pause tabs, the saves, the lead switcher, the standalone screens at 1080p (before | after)
P8 = [('pause_map_phone', 'The pause tabs, iPhone'), ('saves_hd', 'Saves, 1080p'), ('leads_hd', 'The lead switcher, 1080p'), ('clothes_hd', 'The tailor, 1080p')]
page = Image.new('RGB', (W, 100 + len(P8) * (h + 56) + 330), (18, 18, 18)); d = ImageDraw.Draw(page)
d.text((pad, 30), 'Full screens (HUD pass 3, items 1-4)', font=f_h, fill=(240, 240, 240))
d.text((W - pad - 520, 40), 'before (left) / after (right)', font=f_s, fill=(160, 160, 160))
for r, (name, label) in enumerate(P8):
    for k, sub in enumerate(('before', 'after')):
        nm = 'saves_open_hd' if (name == 'saves_hd' and sub == 'after') else name
        im = Image.open(os.path.join(root, 'shots/hud3', sub, f'{nm}.png')).convert('RGB'); im = im.resize((col, int(im.height * col / im.width)))
        x = pad + k * (col + pad); y = 100 + r * (h + 56); page.paste(im.crop((0, 0, col, min(h, im.height))), (x, y))
        d.text((x, y + min(h, im.height) + 10), f"{'BEFORE' if k == 0 else 'AFTER'} · {label}", font=f_l, fill=(240, 194, 58) if k else (200, 90, 80))
y0 = 100 + len(P8) * (h + 56) + 10
for k, (hd, txt) in enumerate([
    ('Before', 'Pause tabs as tiny grey icon-and-word tabs (on a phone, icons only, a few px apart). Each save slot a row of four 8 px buttons (Save, Load, Export, Import). The lead switcher in Design A: amber and red rules, tracked caps, an amber button. The tailor, the super\'s estimate and the switcher drawn at phone size on a 1080p screen.'),
    ('After', 'Tabs as words in sentence case, the current one white with a white rule; on a phone a strip of thumb-sized tabs under the title and a sideways swipe on the page turns tabs (not on the map, which pans). One big row per save slot (where, when, how long played); its actions open under it as full-size buttons. The switcher as three tall cards, white the accent, each lead\'s caption colour as a thin rule; portraits when characters can render them. The standalone screens take the menus\' viewport zoom.'),
    ('vs GTA VI (primary), GTA V, RDR2', 'GTA VI and V: named pause tabs across the top, bumpers or a swipe between them; a save list of big rows that open a confirm; a character switch that shows who and where each one is. Ours keeps that grammar in our type and 1974 tone: no icons in the tab bar, no colour but white for state, the lead\'s own colour only as a rule.')]):
    x = pad + k * (c3 + pad); d.text((x, y0), hd, font=f_l, fill=(240, 194, 58)); wrap(d, x, y0 + 34, txt, f_n, 72, (215, 215, 215))
out = os.path.join(root, 'docs/research/ui_audit', 'gta_audit_08.jpg'); page.save(out, quality=82); print(out)

# ---- page 9: the Pocketbook (narrative 2eac1cd6): our phone, RDR2's journal in 1974
P9 = [('pb/pocketbook_people_hd', 'Teddy\'s memo book, 1080p'), ('pb/pocketbook_people_phone', 'Teddy\'s book, iPhone: name and tabs on one row, short fade'), ('pb/pocketbook_delphine_hd', 'Delphine\'s steno pad, 1080p (centre line faint)'), ('pb/pocketbook_nick_phone', 'Nick\'s diary, iPhone'), ('pb/clothes_hd', 'Tailor, 1080p: the cloth with the garment drawn on it, Order bar in view'), ('pb/clothes_phone', 'Tailor, iPhone: mirror, read-offs and price fit')]
page = Image.new('RGB', (W, 100 + 3 * (h + 60) + 330), (18, 18, 18)); d = ImageDraw.Draw(page)
d.text((pad, 30), 'The Pocketbook (HUD pass 3)', font=f_h, fill=(240, 240, 240))
d.text((W - pad - 640, 40), 'GTA VI\'s phone, as a 1974 lead would carry it', font=f_s, fill=(160, 160, 160))
for k, (p, label) in enumerate(P9):
    im = Image.open(os.path.join(root, 'shots/hud3', p + '.png')).convert('RGB'); im = im.resize((col, int(im.height * col / im.width)))
    x = pad + (k % 2) * (col + pad); y = 100 + (k // 2) * (h + 60)
    page.paste(im.crop((0, 0, col, min(h, im.height))), (x, y)); d.text((x, y + min(h, im.height) + 12), label, font=f_l, fill=(240, 194, 58))
y0 = 100 + 3 * (h + 60) + 10
for k, (hd, txt) in enumerate([
    ('What it is', 'A sub-tab of Pockets: the current lead\'s own book. People (who you\'ve met, where to find them, one note in the lead\'s voice, a KLondike number), Jobs (story and side work; struck through with the result when it\'s done), Addresses (tap one to set the waypoint). Narrative writes every line (75 people, 113 jobs, 40 addresses); a line shows only once its trigger has happened.'),
    ('The hands', 'One book per lead, no webfonts: Teddy\'s black spiral memo book in block capitals, ballpoint, blue rules; Delphine\'s green steno pad in a looped blue hand with the red centre line; Nick\'s burgundy diary in slanted fountain-pen brown on cream with a gilt edge. Silent: the only signal is a small tick on the Pockets tab while a line is unread (user rule).'),
    ('vs GTA VI (primary), GTA V, RDR2', 'GTA VI and V put contacts, jobs and the map on a phone; RDR2 has Arthur\'s journal. A 1974 lead has neither a phone nor a sketchbook: a pocket notebook carries the same jobs (who, what work, where) in the lead\'s own hand, and its addresses drive the same waypoint.')]):
    x = pad + k * (c3 + pad); d.text((x, y0), hd, font=f_l, fill=(240, 194, 58)); wrap(d, x, y0 + 34, txt, f_n, 72, (215, 215, 215))
out = os.path.join(root, 'docs/research/ui_audit', 'gta_audit_09.jpg'); page.save(out, quality=82); print(out)

# ---- page 10: HUD pass 3 items 5-6: the map drawer and waypoint, settings with a live preview (and the taller phone mirror)
P10 = [('map/map_wp_phone', 'Map, iPhone: legend shut, the waypoint said plainly, Remove waypoint'), ('map/map_drawer_phone', 'Map, iPhone: the legend pulled out'),
       ('map/map_place_phone', 'A place: Set waypoint'), ('map/map_place_set_hd', 'The same place once set: Remove waypoint (1080p)'),
       ('set/settings_subs_hd', 'Settings 1080p: slider bars, preview line with a live caption'), ('set/settings_subs_phone', 'Settings iPhone: 50px rows, the preview opens under the row'),
       ('set/settings_display_phone', 'Brightness: the six-step card at the value'), ('set/clothes_phone', 'Tailor iPhone: mirror swatch ~40% taller')]
page = Image.new('RGB', (W, 100 + 4 * (h + 60) + 330), (18, 18, 18)); d = ImageDraw.Draw(page)
d.text((pad, 30), 'Map and settings (HUD pass 3, items 5-6)', font=f_h, fill=(240, 240, 240))
for k, (p, label) in enumerate(P10):
    im = Image.open(os.path.join(root, 'shots/hud3', p + '.png')).convert('RGB'); im = im.resize((col, int(im.height * col / im.width)))
    x = pad + (k % 2) * (col + pad); y = 100 + (k // 2) * (h + 60)
    page.paste(im.crop((0, 0, col, min(h, im.height))), (x, y)); d.text((x, y + min(h, im.height) + 12), label, font=f_l, fill=(240, 194, 58))
y0 = 100 + 4 * (h + 60) + 10
for k, (hd, txt) in enumerate([
    ('Map', 'On the phone the legend is a drawer: shut, it is one line (Legend · 6 known · 3 new ›) plus the waypoint and Me / Remove waypoint. A place card takes the whole panel while it is open, so its actions are never pushed off; it says Set waypoint, or Remove waypoint when the waypoint is already on it. The card was zoomed twice at 1080p (2.25x); fixed.'),
    ('Settings', 'Ranges carry a bar. Under the rows sits one preview line for the focused option: what it does, "Applies when ..." for options not live yet, and a live sample where you can see the result: a caption with your size, background, name and colour; the brightness steps; the touch buttons at your size and opacity. On the phone rows are 50px with one line each, and the preview opens under the row.'),
    ('vs GTA VI (primary), GTA V, RDR2', 'GTA V and RDR2 keep a description box under the settings list and draw ranges as bars; GTA VI keeps the same shape, quieter. Their maps keep the legend to the side and toggle the waypoint on the same button. Ours follows that grammar in our own type and colours, no Rockstar assets; the phone drawer is ours, for a 390px-tall screen.')]):
    x = pad + k * (c3 + pad); d.text((x, y0), hd, font=f_l, fill=(240, 194, 58)); wrap(d, x, y0 + 34, txt, f_n, 72, (215, 215, 215))
out = os.path.join(root, 'docs/research/ui_audit', 'gta_audit_10.jpg'); page.save(out, quality=82); print(out)

# ---- page 11: HUD pass 3 item 7, title to play in the real game (WebGL2, local), and oversight's two notes on board 10
P11 = [('title2/hd_01_title', '1080p: the title over the live city'), ('title2/hd_f00', 'New game: down to black in 0.45 s, the game set up under it'),
       ('title2/hd_f01', 'Up from black on the opening\'s first playing shot (no bare gameplay frame)'), ('title2/hd_f03', 'M1\'s opening, the title card'),
       ('title2/phone_01_title', 'iPhone: the title'), ('title2/phone_f01', 'iPhone: the opening mid-fade (veil 0.17)'),
       ('set/clothes_hd', 'Tailor: no chalk outline; the cloth with its tag until characters\' render lands'), ('set/settings_display_phone', 'Settings: "Takes effect in a later update"')]
page = Image.new('RGB', (W, 100 + 4 * (h + 60) + 330), (18, 18, 18)); d = ImageDraw.Draw(page)
d.text((pad, 30), 'Title to play (HUD pass 3, item 7)', font=f_h, fill=(240, 240, 240))
for k, (p, label) in enumerate(P11):
    im = Image.open(os.path.join(root, 'shots/hud3', p + '.png')).convert('RGB'); im = im.resize((col, int(im.height * col / im.width)))
    x = pad + (k % 2) * (col + pad); y = 100 + (k // 2) * (h + 60)
    page.paste(im.crop((0, 0, col, min(h, im.height))), (x, y)); d.text((x, y + min(h, im.height) + 12), label, font=f_l, fill=(240, 194, 58))
y0 = 100 + 4 * (h + 60) + 10
for k, (hd, txt) in enumerate([
    ('What was wrong', 'Filmed in the real game: after New game the title vanished and a bare gameplay frame (the lead in the street, no HUD, no bars) sat on screen while M1\'s opening loaded, then the letterbox cut in. That frame was the pop.'),
    ('The hand-off', 'One black veil: down in 0.45 s on New game or Continue; the game is set up and the title closed under it; it lifts in 0.8 s only once the opening is really playing (or two frames into play for Continue). A failed load lifts it and says so. Filmed at 1080p and iPhone on WebGL2, built locally.'),
    ('vs GTA VI (primary), GTA V, RDR2', 'GTA V and RDR2 go from the menu to black and up into the first cinematic, never through a raw gameplay frame; GTA VI\'s trailers keep the same hard-black grammar. Ours does the same, with our own title and type.')]):
    x = pad + k * (c3 + pad); d.text((x, y0), hd, font=f_l, fill=(240, 194, 58)); wrap(d, x, y0 + 34, txt, f_n, 72, (215, 215, 215))
out = os.path.join(root, 'docs/research/ui_audit', 'gta_audit_11.jpg'); page.save(out, quality=82); print(out)

# ---- page 12: the user's P0 (d) "UI felt AI", filmed in the real game (WebGL2, local, tools/ui/p0Real.ts), 1080p | iPhone
P12 = [('1_roam', '1_roam', 'Free roam: minimap, area name, the line being said, nothing else'),
       ('2_armed', '2_armed', 'Armed: the gun as the street draws it and its rounds (phone: a chip, tap for the wheel)'),
       ('3_wheel', '3_wheel', 'The wheel: six slots, the gun lit, rounds and concealment in the hub'),
       ('4_heat', '4_heat', 'Heat from the police system: Searching, five bars, one dispatch caption'),
       ('5_outcome', '5_outcome', 'Outcome: narrative\'s words, the takings counted up, the world graded down'),
       ('6_pocketbook', '6b_pocketbook_later', 'Pause → Pocketbook: Teddy\'s book after the walk with Mayhew')]
cw = (W - pad * 3) // 2; hh = int(cw * 9 / 16); ph = int(cw * 390 / 844)
rowh = max(hh, ph) + 52
page = Image.new('RGB', (W, 120 + len(P12) * rowh + 560), (18, 18, 18)); d = ImageDraw.Draw(page)
d.text((pad, 30), 'UI felt AI: the real game, filmed (1080p | iPhone)', font=f_h, fill=(240, 240, 240))
d.text((pad, 74), 'WebGL2, built locally, engine 6a94ec9b + UI e6fc5556 and after. Every frame is the game running, nothing staged in the lab.', font=f_s, fill=(160, 160, 160))
for k, (a, b, label) in enumerate(P12):
    y = 120 + k * rowh
    for j, (sz, n) in enumerate((('hd', a), ('phone', b))):
        im = Image.open(os.path.join(root, 'shots/p0', f'{sz}_{n}.png')).convert('RGB'); im = im.resize((cw, int(im.height * cw / im.width)))
        page.paste(im, (pad + j * (cw + pad), y))
    d.text((pad, y + max(hh, ph) + 10), label, font=f_l, fill=(240, 194, 58))
y0 = 120 + len(P12) * rowh + 10
for k, (hd, txt) in enumerate([
    ('What still read generic, and what changed', 'Filmed four times; each pass found what the lab never showed. UI: the end card sat over the pause menu; the help box kept coming back; bare hands was one cream disc (now six slots); the dispatch meter was a sliver (now GTA\'s weight); two police captions at once (now one); the book blanked on a sparse line; phones never showed the held gun (now a chip, tap for the wheel). Engine: no equipped gun or rounds reached the HUD. Gameplay: guns were named by maker only.'),
    ('Density, type, motion', 'Density: free roam carries the minimap, the area and the line being said; the gun, rounds and heat appear only while they matter, like GTA VI. Type: one family, sentence case, no labels in caps, the dispatch tier in words. Motion: the takings count up, the world grades down under the card, the wheel slows time to a quarter.'),
    ('vs GTA VI (primary), GTA V, RDR2', 'Same grammar, our own things: GTA\'s stars become a five-bar dispatch meter with the tier in words; its phone is the lead\'s own pocket book; its weapon wheel is ours (six slots, concealment under the rounds); its mission-passed banner is narrative\'s line over a graded frame. No Rockstar art, type, colours or icons.')]):
    x = pad + k * (c3 + pad); d.text((x, y0), hd, font=f_l, fill=(240, 194, 58)); wrap(d, x, y0 + 34, txt, f_n, 72, (215, 215, 215))
out = os.path.join(root, 'docs/research/ui_audit', 'gta_audit_12.jpg'); page.save(out, quality=82); print(out)

# ---- page 13: the phone touch controls, before | after, filmed in the real game (tools/ui/touchReal.ts --tag before/after;
# the long press in the lab, where a person stands in reach), with the feel curves from src/ui/touch/feel.ts
# (shots/touch/curves.json, written by: npx tsx <scratch>/curves.mts > shots/touch/curves.json)
import json
P13 = [('before_1_idle', 'after_1_idle', 'Idle on foot: the stick only under the thumb, Jump and Menu fade to a third'),
       ('before_2_stick', 'after_2_stick', 'The stick under the thumb: same drag gives 0.43/0.49 before, 0.35/0.40 after (a walk you can steer)'),
       ('lp_hold_phone', 'lp_hold_mid_phone', 'The long press (lab): before, a solid white button; after, a white ring fills and "Mouth off" comes forward'),
       ('before_4_dialogue', 'after_4_dialogue', 'Walk-and-talk: the controls stay faded under the line, out of the way'),
       ('before_5_armed', 'after_5_armed', 'Armed: the gun chip moved under the minimap, clear of the cash and clock'),
       ('before_0_cutscene', 'after_0_cutscene', 'Cutscene: the controls are gone; pause and Hold to skip only')]
cw = (W - pad * 3) // 2; ph = int(cw * 390 / 844); rowh = ph + 52
chart_h = 520
page = Image.new('RGB', (W, 140 + len(P13) * rowh + chart_h + 420), (18, 18, 18)); d = ImageDraw.Draw(page)
d.text((pad, 30), 'Phone touch controls: before | after (iPhone landscape, the real game)', font=f_h, fill=(240, 240, 240))
d.text((pad, 74), 'WebGL2, built locally. Before = UI c9615510, after = f269e31c. The long-press row is the lab (a person in reach); every other row is the game running.', font=f_s, fill=(160, 160, 160))
d.text((pad, 104), 'Before', font=f_l, fill=(160, 160, 160)); d.text((pad * 2 + cw, 104), 'After', font=f_l, fill=(240, 194, 58))
for k, (a, b, label) in enumerate(P13):
    y = 140 + k * rowh
    for j, n in enumerate((a, b)):
        p = os.path.join(root, 'shots/touch', n + ('' if n.startswith(('before', 'after')) else '') + '.png')
        im = Image.open(p).convert('RGB'); im = im.resize((cw, int(im.height * cw / im.width)))
        page.paste(im.crop((0, 0, cw, min(ph, im.height))), (pad + j * (cw + pad), y))
    d.text((pad, y + ph + 10), label, font=f_l, fill=(240, 194, 58))
# the charts
cv = json.load(open(os.path.join(root, 'shots/touch/curves.json')))
y0 = 140 + len(P13) * rowh + 20
def chart(x0, title, xs_label, ys_label, series, xmax, ymax):
    gw, gh = cw - 120, chart_h - 130; ox, oy = x0 + 90, y0 + 60 + gh
    d.text((x0, y0), title, font=f_l, fill=(240, 240, 240))
    d.line([(ox, oy - gh), (ox, oy), (ox + gw, oy)], fill=(120, 120, 120), width=2)
    for i in range(5):
        gy = oy - gh * i / 4; d.line([(ox, gy), (ox + gw, gy)], fill=(40, 40, 40)); d.text((ox - 80, gy - 10), f'{ymax * i / 4:.3g}', font=f_s, fill=(150, 150, 150))
        gx = ox + gw * i / 4; d.text((gx - 10, oy + 8), f'{xmax * i / 4:.3g}', font=f_s, fill=(150, 150, 150))
    d.text((ox + gw - 260, oy + 40), xs_label, font=f_s, fill=(150, 150, 150)); d.text((x0, y0 + 30), ys_label, font=f_s, fill=(150, 150, 150))
    for pts, col, name, ly in series:
        P = [(ox + gw * p[0] / xmax, oy - gh * min(1, p[1] / ymax)) for p in pts]
        d.line(P, fill=col, width=4); d.text((ox + 20, oy - gh + ly), name, font=f_s, fill=col)
chart(pad, 'Stick: output vs thumb travel', 'thumb travel (px)', 'output', [([(p[0], p[1]) for p in cv['stick']], (150, 150, 150), 'before: 5 px square dead zone, linear', 10), ([(p[0], p[2]) for p in cv['stick']], (240, 194, 58), 'after: round 12% dead zone, curve 1.35', 40)], 70, 1)
chart(pad * 2 + cw, 'Look: turn per pixel vs drag speed', 'drag speed (px/ms)', 'radians per px', [([(p[0], p[1]) for p in cv['look']], (150, 150, 150), 'before: flat 0.006', 10), ([(p[0], p[2]) for p in cv['look']], (240, 194, 58), 'after: 0.7x slow (aim) to 1.65x fast (turn)', 40)], 3, 0.011)
y1 = y0 + chart_h + 10
for k, (hd, txt) in enumerate([
    ('What the audit found', 'Already right: the controls vanish in cutscenes, fade to a third when idle and under dialogue, the stick appears only under the thumb, the armed layout is three buttons. Wrong: a square 5 px dead zone and a linear stick (a nudge jogged), a flat look gain (no fine aim, no quick turn), a long press that just went white, and the gun chip colliding with the cash and clock.'),
    ('What changed', 'src/ui/touch/feel.ts (tested): a round 12% dead zone and a 1.35 curve on a 56 px stick, direction exact; look gain by drag speed, 0.7x slow to 1.65x fast, smooth between. The long press: the button stays dark, a thick white ring fills over 0.45 s and the hold verb comes forward. The gun chip sits under the minimap, with health and stamina.'),
    ('vs GTA VI (primary), GTA V mobile ports, RDR2', 'GTA\'s mobile ports and every good touch shooter accelerate the look and round the dead zone; RDR2 keeps its HUD minimal and gets out of the way in scenes. Ours does both in our own drawing: no Rockstar button art, our fill ring, our chip.')]):
    x = pad + k * (c3 + pad); d.text((x, y1), hd, font=f_l, fill=(240, 194, 58)); wrap(d, x, y1 + 34, txt, f_n, 72, (215, 215, 215))
out = os.path.join(root, 'docs/research/ui_audit', 'gta_audit_13.jpg'); page.save(out, quality=82); print(out)

# ---- page 14: the pause hub, before | after, filmed in the real game (tools/ui/pauseReal.ts --tag before/after)
P14 = [('hd_1_map', 'Map at 1080p: before, a flat grey slab (tiles not loaded) with a void east and south; after, the city to every edge'),
       ('phone_1_map', 'Map on iPhone: before, the sheet in half the panel; after, full bleed, fog over the unexplored blocks'),
       ('hd_3_map_place', 'A place card over the map (1080p): the card, the sheet behind it filling the view'),
       ('hd_7_business', 'Business at 1080p: before, a giant $0; after, a sentence that says where businesses turn up'),
       ('phone_7_business', 'Business on iPhone'),
       ('hd_9_record', 'Record: before, "0 of 0 achievements"; after, that line only when there are achievements'),
       ('phone_5_pocketbook', 'Pocketbook on iPhone: unchanged (Teddy\'s hand, the walk with Mayhew already written in)'),
       ('hd_11_saves', 'Saves (1080p): unchanged')]
cw = (W - pad * 3) // 2; hh = int(cw * 9 / 16); rowh = hh + 52
page = Image.new('RGB', (W, 140 + len(P14) * rowh + 420), (18, 18, 18)); d = ImageDraw.Draw(page)
d.text((pad, 30), 'The pause hub: before | after (the real game, 1080p and iPhone)', font=f_h, fill=(240, 240, 240))
d.text((pad, 74), 'WebGL2, built locally, through New game into M1. Before = UI 28d4ca88, after = dbc69c40.', font=f_s, fill=(160, 160, 160))
d.text((pad, 104), 'Before', font=f_l, fill=(160, 160, 160)); d.text((pad * 2 + cw, 104), 'After', font=f_l, fill=(240, 194, 58))
for k, (n, label) in enumerate(P14):
    y = 140 + k * rowh
    for j, tag in enumerate(('before', 'after')):
        im = Image.open(os.path.join(root, 'shots/pause', f'{tag}_{n}.png')).convert('RGB'); im = im.resize((cw, int(im.height * cw / im.width)))
        page.paste(im.crop((0, 0, cw, min(hh, im.height))), (pad + j * (cw + pad), y))
    d.text((pad, y + hh + 10), label, font=f_l, fill=(240, 194, 58))
y1 = 140 + len(P14) * rowh + 10
for k, (hd, txt) in enumerate([
    ('What the audit found', 'Every tab filmed after New game. Right already: Pockets, the Pocketbook, Paper ("No paper today", true at 8 PM on day one), Cars, Settings, Saves. Wrong: the map opened as a sheet floating in a void, a grey slab on the first pause; Business was a giant $0 over nothing; Record said "0 of 0 achievements".'),
    ('What changed', 'The map: the open zoom and the pan limit now use what the aerial bake covers (the core sheet; the Grand Central annex came after the bake), hugging the picture, so the city fills the view; the coarse tile levels load a few seconds into the session. Business with nothing known says where places go up for sale. Record hides the achievements count when there are none.'),
    ('vs GTA VI (primary), GTA V, RDR2', 'GTA\'s pause map is the city, edge to edge, the moment you open it; RDR2 keeps unexplored land dim, as our fog does. Their empty states are sentences, not zeros. Still open (ours): the annex needs a re-bake of the aerial (tools/ui/mapAerial.ts on the engine renderer).')]):
    x = pad + k * (c3 + pad); d.text((x, y1), hd, font=f_l, fill=(240, 194, 58)); wrap(d, x, y1 + 34, txt, f_n, 72, (215, 215, 215))
out = os.path.join(root, 'docs/research/ui_audit', 'gta_audit_14.jpg'); page.save(out, quality=82); print(out)

# ---- page 15: the moments around a mission, before | after, the real game (tools/ui/beatsReal.ts --tag before/after)
P15 = [('hd_0_loading', 'First launch, 1080p: the loading screen (unchanged: the skyline from the river, the week\'s paper). The second before it is new (the wordmark splash), too quick to film here'),
       ('phone_1_title', 'Title on iPhone: unchanged (the wordmark over the live city, New game first)'),
       ('hd_2_handoff', 'Out of the M1 opening (1080p): after, the job\'s title card, "Act One · No. 1 / Dusk on Broadway", above Mayhew\'s first line'),
       ('phone_2_handoff', 'Out of the opening on iPhone: the title card above the caption; it clears after 3.6 s and the objective takes the line'),
       ('hd_4_failed', 'Failed (1080p): before, "Back to one / Spotted" and gone; after, the job\'s name, why in a sentence, Retry or Carry on'),
       ('phone_4_failed', 'Failed on iPhone: Retry and Carry on as thumb buttons'),
       ('hd_6_passed', 'Passed (1080p): unchanged (narrative\'s head, the job, the stats)'),
       ('hd_7_death_fade', 'A death inside the job: after, the street fades to black first (the reel change), then the card comes up'),
       ('hd_7b_hospital', 'The hospital card: after, the job failed in red, the ambulance crew\'s cut, the loose rounds gone, Retry'),
       ('phone_7b_hospital', 'The hospital card on iPhone'),
       ('hd_8_custody', 'Custody (1080p): after, what the property clerk holds by name, not "2 items"'),
       ('phone_9_released', 'Out of the precinct on iPhone: unchanged')]
rowh = hh + 52
page = Image.new('RGB', (W, 140 + len(P15) * rowh + 460), (18, 18, 18)); d = ImageDraw.Draw(page)
d.text((pad, 30), 'The moments around a mission: before | after (the real game, 1080p and iPhone)', font=f_h, fill=(240, 240, 240))
d.text((pad, 74), 'WebGL2, built locally, New game into M1; failed, passed, a death and an arrest driven through the runtime and gameplay. Before = UI 671dd335, after = b5f48946.', font=f_s, fill=(160, 160, 160))
d.text((pad, 104), 'Before', font=f_l, fill=(160, 160, 160)); d.text((pad * 2 + cw, 104), 'After', font=f_l, fill=(240, 194, 58))
for k, (n, label) in enumerate(P15):
    y = 140 + k * rowh
    for j, tag in enumerate(('before', 'after')):
        im = Image.open(os.path.join(root, 'shots/beats', f'{tag}_{n}.png')).convert('RGB'); im = im.resize((cw, int(im.height * cw / im.width)))
        page.paste(im.crop((0, 0, cw, min(hh, im.height))), (pad + j * (cw + pad), y))
    d.text((pad, y + hh + 10), label, font=f_l, fill=(240, 194, 58))
y1 = 140 + len(P15) * rowh + 10
for k, (hd, txt) in enumerate([
    ('What the audit found', 'A job started with no name on screen, straight into dialogue. A fail showed narrative\'s head and the runtime\'s code ("Spotted", and "Wasted" when you died) for five seconds with no way back in. A death or an arrest inside a job put two cards up at once. The hospital card left out what the ambulance crew kept and the ammo lost; custody said "2 items". The first second of a launch was a line of monospace.'),
    ('What changed', 'A title card: Act and number over the job\'s name, centred low like a 1974 picture\'s main title, a short yellow rule; the first objective waits under it; a Retry skips it. Failed: the job in red over the head, the reason as a sentence, Retry / Carry on (pad, keys or tap; Esc stays with the card). A death or arrest inside a job: one card, the hospital or custody one, with the job\'s name and Retry, after a fade to black. The losses by name. The boot splash is the wordmark.'),
    ('vs GTA VI (primary), GTA V, RDR2', 'GTA puts the mission name up as the job starts and the objective after it; we do too, in our own type, no coloured title. GTA\'s fail screen says why and offers Retry / Skip; ours says why in a sentence, with Retry / Carry on. GTA and RDR2 fade out on a death and respawn at the hospital or doctor, money taken; ours does the reel change and lists the bill, the cut and the rounds. No "WASTED", no "BUSTED", no stars: narrative\'s heads ("Lights out", "Collared") on a graded street.')]):
    x = pad + k * (c3 + pad); d.text((x, y1), hd, font=f_l, fill=(240, 194, 58)); wrap(d, x, y1 + 34, txt, f_n, 72, (215, 215, 215))
out = os.path.join(root, 'docs/research/ui_audit', 'gta_audit_15.jpg'); page.save(out, quality=82); print(out)

# ---- page 16: the shop and purchase flow, before | after, the real game (tools/ui/shopReal.ts --tag before/after)
P16 = [('hd_2_cart_menu', 'A street cart, 1080p: the context says Buy; before, the press did nothing; after, the cart\'s menu, top left where GTA\'s help box lives'),
       ('phone_2_cart_menu', 'The cart on iPhone: before, the tap did nothing; after, the menu at the thumbs, the touch buttons away while it\'s up'),
       ('hd_3_cart_bought', 'Bought a carnation: 25¢ off the cash (63.75), "Next." and the card goes; the carnation is in the pockets (row 12)'),
       ('hd_4_gun_door', 'The gun shop\'s corner (W 38th & 8th), 1080p: before, nothing; after, "[E] Go in · Wexler Sporting Arms" bottom right'),
       ('phone_4_gun_door', 'The same on iPhone: after, the context button appears (filmed with the long label; it now says just "Go in")'),
       ('hd_5_gun_counter', 'The press at the corner: before, nothing happens; after, Wexler\'s counter opens'),
       ('hd_6_short', 'Short of cash at the counter: "Short $106.60" on each card, the price struck grey, the permit strip and the way to get one'),
       ('hd_7_diner', 'The Royal Cafeteria: "Pie", not "Pie (Royal Cafeteria)"; the rows at GTA weight on a 1080p screen'),
       ('phone_8_drugstore', 'The drugstore on iPhone: "First-aid kit", not "First-aid kit (drugstore)"; the thing\'s picture fits the pane'),
       ('phone_9_bought', 'Bought on iPhone: before, the register tape over the pharmacist\'s line; after, low in the corner'),
       ('hd_10_clothes', 'The clothing outlet (gameplay\'s tailoring): unchanged'),
       ('hd_11_pockets', 'Pockets after: the carnation and the first-aid kit, $61')]
rowh = hh + 52
page = Image.new('RGB', (W, 140 + len(P16) * rowh + 460), (18, 18, 18)); d = ImageDraw.Draw(page)
d.text((pad, 30), 'Shops and purchases: before | after (the real game, 1080p and iPhone)', font=f_h, fill=(240, 240, 240))
d.text((pad, 74), 'WebGL2, built locally, New game, M1 ended, a street cart, the gun shop\'s corner, the counters. Before = UI 54c68919 (no way in), after = 7c3cb488.', font=f_s, fill=(160, 160, 160))
d.text((pad, 104), 'Before', font=f_l, fill=(160, 160, 160)); d.text((pad * 2 + cw, 104), 'After', font=f_l, fill=(240, 194, 58))
for k, (n, label) in enumerate(P16):
    y = 140 + k * rowh
    for j, tag in enumerate(('before', 'after')):
        im = Image.open(os.path.join(root, 'shots/shop', f'{tag}_{n}.png')).convert('RGB'); im = im.resize((cw, int(im.height * cw / im.width)))
        page.paste(im.crop((0, 0, cw, min(hh, im.height))), (pad + j * (cw + pad), y))
    d.text((pad, y + hh + 10), label, font=f_l, fill=(240, 194, 58))
y1 = 140 + len(P16) * rowh + 10
for k, (hd, txt) in enumerate([
    ('What the audit found', 'No shop could be reached in the live game. A cart\'s Buy went to gameplay and stopped there (its menu was never passed to UI); none of the 11 shops in shops.json had a way in (nothing opened the counter). Worse, any prompt the engine held itself (an elevator, a bed, a wait spot) was never drawn: UI drew gameplay\'s nearest interactable only, and the touch button asked gameplay only. At the counters: item names carried the shop in brackets, rows were small at 1080p, the phone\'s tape covered the keeper.'),
    ('What changed', 'The cart\'s menu: a small black card (what he sells, the price, your cash, his line), buy on the spot. Every shop has a door from its address (its own corner or its business\'s place), "Go in · <shop>" on foot within reach and not in a job; the press opens its counter. The engine\'s use-slot prompts now reach the screen and the touch button (doors, elevators, beds). Names without the shop\'s bracket, rows that scale, the tape clear of the keeper. All of this is UI\'s branch, for engine\'s batch 9.'),
    ('vs GTA VI (primary), GTA V, RDR2', 'GTA marks a shop on the map and puts its prompt at the door; inside, a list with the thing big beside it and the price. RDR2\'s catalogue and counter menus name the keeper and say what you can\'t afford. Ours: the prompt at the door, the keeper\'s line, the thing, the price, "Short $46". A street cart is GTA\'s hot-dog stand, but with a menu. Open: the door is the street corner (14 m reach) until interiors place real shop doors; M1 restarts near its giver and leaves Mayhew walking after a fail (gameplay).')]):
    x = pad + k * (c3 + pad); d.text((x, y1), hd, font=f_l, fill=(240, 194, 58)); wrap(d, x, y1 + 34, txt, f_n, 72, (215, 215, 215))
out = os.path.join(root, 'docs/research/ui_audit', 'gta_audit_16.jpg'); page.save(out, quality=82); print(out)

# ---- page 17: the 1974 phone in the real game, 1080p | iPhone (tools/ui/phoneReal.ts --tag real)
P17 = [('0_hud', 'The HUD over the street as M1 hands over: the minimap, the caption, the place card (the period-graphic check below)'),
       ('1_booth_prompt', 'A real payphone (one of gameplay\'s 177 booths): "Phone 10¢" on the key prompt; on iPhone the context button'),
       ('2_dial', 'The press: the dial. Call in on Teddy\'s channel first (Corwin desk, 2 waiting), then the three numbers in his book'),
       ('4_slip_desk', 'Calling in: the dime, ringing, then Manny\'s pink pad read back, MR. ARCE, 1 of 2'),
       ('5_contact', 'A name in the book: what a call does (gameplay\'s directory, narrative\'s phone.json)'),
       ('6_call', 'The call: answered, or "It rings out. Nobody\'s home. The dime drops back." (the dime refunded, gameplay 84416267)'),
       ('7_wanted', 'With the police on the lead: "Not now." and only Hang up (on iPhone the dial met the police meter; narrowed after this capture)'),
       ('8_under_door', 'The note under Teddy\'s door (gameplay pickUpSlips): the torn scrap, no form, no name')]
rowh = hh + 52
page = Image.new('RGB', (W, 140 + len(P17) * rowh + 520), (18, 18, 18)); d = ImageDraw.Draw(page)
d.text((pad, 30), 'The 1974 phone in the real game: 1080p | iPhone', font=f_h, fill=(240, 240, 240))
d.text((pad, 74), 'WebGL2, built locally, engine 1e689fcb (narrative\'s phone.json) + UI 835bba7e. M1 ended, two of Manny\'s slips through gameplay\'s slip box, a real booth.', font=f_s, fill=(160, 160, 160))
d.text((pad, 104), '1080p', font=f_l, fill=(240, 194, 58)); d.text((pad * 2 + cw, 104), 'iPhone landscape', font=f_l, fill=(240, 194, 58))
for k, (n, label) in enumerate(P17):
    y = 140 + k * rowh
    for j, sz in enumerate(('hd', 'phone')):
        f = os.path.join(root, 'shots/phone', f'real_{sz}_{n}.png')
        if not os.path.exists(f): continue
        im = Image.open(f).convert('RGB'); im = im.resize((cw, int(im.height * cw / im.width)))
        page.paste(im.crop((0, 0, cw, min(hh, im.height))), (pad + j * (cw + pad), y))
    d.text((pad, y + hh + 10), label, font=f_l, fill=(240, 194, 58))
y1 = 140 + len(P17) * rowh + 10
for k, (hd, txt) in enumerate([
    ('What the real game showed', 'Gameplay\'s phone on narrative\'s phone.json works through the booth: the prompt, the dial, calling in, the slips read back, a call, wanted, the note under the door. Found on the way: phone.json wasn\'t in engine\'s head (merged, 1e689fcb); a raw id for Carl ("char.carl_mayhew"; gameplay 0eb92dfd, pending a merge); the slip said MR. TEDDY (now MR. ARCE); on iPhone the touch context button was gone for every gameplay verb since d28276d5 (a recursion in the engine-first context; fixed ca3ca883), and before that a parked car beat the phone to the one button (7bafbf3b).'),
    ('vs GTA VI (primary), GTA V, RDR2', 'GTA\'s phone is a handset in the corner with contacts and texts; RDR2 has none, and sends telegrams and letters you pick up in town. 1974 New York sits between them, so ours is RDR2\'s logic with GTA\'s speed: a booth on most corners, the book you\'ve written in, a dime, and the paper waiting for you at the lead\'s channel. Same restraint as the HUD: a small black card at the booth, the world live, subtitles clear; the slips are the only full-screen moment, and they are paper.'),
    ('The HUD over a near-photographic street', 'The caption (white with an outline, the speaker in his color) and the place card ("Madison Square / E 23rd St & 5th Ave", heavy Franklin over a light street line) read as designed: Franklin Gothic was New York\'s 1970s tabloid and signage face, and the hierarchy is a newspaper\'s, not a web page\'s. The minimap reads least period: a rounded rectangle with saturated green and blue bars is generic game UI over this image. Next pass: square corners and a thin printed-map keyline, the bars in muted ink tones (a faded green and slate), and the north tag as a map compass. Kept small and quiet, so the picture stays the subject.')]):
    x = pad + k * (c3 + pad); d.text((x, y1), hd, font=f_l, fill=(240, 194, 58)); wrap(d, x, y1 + 34, txt, f_n, 72, (215, 215, 215))
out = os.path.join(root, 'docs/research/ui_audit', 'gta_audit_17.jpg'); page.save(out, quality=82); print(out)
