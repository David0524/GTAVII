"""Before/after board for subAudit.ts frames:  SHOTS=<dir with before/ and after/> python3 tools/ui/board/sub_board.py"""
import os
from PIL import Image, ImageDraw, ImageFont
F = '/usr/share/fonts/truetype/liberation/LiberationSans-'; fh, fb, fr = (ImageFont.truetype(F + w, s) for w, s in (('Bold.ttf', 38), ('Bold.ttf', 30), ('Regular.ttf', 24)))
D = os.environ.get('SHOTS', 'shots/ui/subaudit')
rows = [('win_844_wanted', 'Desktop window 844x390 (the reported case)', 'The minimap covered the start of the line, and the police radio ran into it.'),
  ('iphone_se_wanted', 'iPhone SE, on foot, wanted', 'The line ran under the Weapon button, and the police radio under the action button.'),
  ('iphone_16promax_drive', 'iPhone 16 Pro Max, driving', 'The line ran under the Brake pedal.'),
  ('win_640_wanted', 'Desktop window 640x480', 'The tightest case: the prompt moves up and the street name waits while someone talks.')]
cw, H, P = 960, 340, []
for n, t, d in rows:
    a, b = [Image.open(f'{D}/{k}/{n}.png').convert('RGB') for k in ('before', 'after')]; h = a.height * cw // a.width; P.append((t, d, a.resize((cw, h)), b.resize((cw, h)), h)); H += h + 110
B = Image.new('RGB', (2000, H), (18, 18, 18)); g = ImageDraw.Draw(B)
g.text((30, 24), 'Subtitles keep clear of the minimap, prompts and touch buttons', font=fh, fill=(245, 245, 245))
g.text((30, 84), 'Left: before. Right: after. UI lab over a real game frame, 2x, iPhone safe areas on.', font=fr, fill=(190, 190, 190)); y = 140
for t, n, a, b, h in P:
    g.text((30, y), t, font=fb, fill=(240, 194, 58)); g.text((30, y + 38), n, font=fr, fill=(215, 215, 215)); B.paste(a, (30, y + 74)); B.paste(b, (1010, y + 74)); y += h + 110
g.text((30, y + 6), 'vs GTA', font=fb, fill=(240, 194, 58))
for k, l in enumerate(('GTA V centers its subtitle between the corner map and the prompts, on screens that never get this small.', 'Ours stays centered on both Pro Max phones and from 1024 px up. It shifts left 24-30 px on an iPhone 13 and 66-72 px on an SE,', 'and further (83-164 px) only while the Photo button is up.')):
    g.text((30, y + 46 + 34 * k), l, font=fr, fill=(215, 215, 215))
B.save('docs/ui/subtitles_clear.jpg', quality=84)
