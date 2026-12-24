# Board 156: standing turns step (turn stepper, 6ce8c49bb + 6960c0272) vs the old foot locks (?oldturn). Teddy, 180° at
# 4 rad/s (sim's rate-limited heading), frames at t = 1.0 .. 2.4 s (the turn starts at 1.0 s). DIR=<shots> python3 board_156.py out.jpg
import os, sys, textwrap
from PIL import Image, ImageDraw, ImageFont
D = os.environ['DIR']
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 24)
FB = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 32)
T = ['1.0', '1.15', '1.3', '1.45', '1.6', '1.75', '2.4']
PW, PH = 600, 1300
W = PW * len(T)
head = ['156  STANDING TURNS STEP: Teddy turned 180° at 4 rad/s (sim\'s rate-limited heading). Top: before (?oldturn). Bottom: the turn stepper',
        'Before: the idle\'s foot locks never let go while standing, so the feet stayed where they were and the legs wrung round (2.4 s: the body faces away, the feet still point at the camera). Measured over ±90°/±180° at 2/4/7 rad/s: legs twisted 95-180°, planted feet spun 157-177°, feet 93-180° off the new heading until the ped walked off.',
        'After (worst of four idle phases, 12 turns, tools/characters/turn-feet.ts, tests/turn-feet.test.ts): 2-5 steps per turn, the turn side\'s foot first; planted feet slide <= 3.5 cm; leg twist <= 54° (a fast turn swivels the planted foot on its ball); feet within 12.7° of the new heading; ankles never cross; no steps standing still.',
        'vs GTA V/VI/RDR2: their peds turn on the spot with authored turn-in-place clips and foot planting (RDR2 most convincingly, with weight and anticipation). Ours is procedural stepping in the foot IK, with no authored upper-body anticipation yet (head and shoulders lead, a hip dip per step). That and a dedicated quick about-turn are the next steps.']
hd = Image.new('RGB', (W, 360), (24, 24, 26)); d = ImageDraw.Draw(hd); y = 12
for i, t in enumerate(head):
    for l in textwrap.wrap(t, 230 if i == 0 else 330): d.text((20, y), l, font=FB if i == 0 else F, fill=(255, 190, 110) if i == 0 else (210, 210, 210)); y += 40 if i == 0 else 30
    y += 8
rows = []
for mode, lab in (('old', 'before'), ('new', 'stepper')):
    p = Image.new('RGB', (W, PH), (20, 20, 20)); d = ImageDraw.Draw(p)
    for k, t in enumerate(T):
        p.paste(Image.open(f'{D}/{mode}_{t}.png').convert('RGB'), (k * PW, 0))
        d.rectangle((k * PW, 0, k * PW + PW - 1, 36), fill=(0, 0, 0)); d.text((k * PW + 8, 5), f'{lab}  t = {t} s', font=F, fill=(255, 220, 140))
    rows.append(p)
out = Image.new('RGB', (W, hd.height + PH * 2)); out.paste(hd, (0, 0)); out.paste(rows[0], (0, hd.height)); out.paste(rows[1], (0, hd.height + PH))
out.save(sys.argv[1], quality=86); print(out.size)
