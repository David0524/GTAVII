# Board 154: the long-skirt balloon (exteriors board 5d, Ultra): mh_women_top_skirt walking, the skirt bones' old angle
# limits vs the hem-travel caps, two walk phases. DIR=<shots> python3 board_154.py out.jpg
import os, sys, textwrap
from PIL import Image, ImageDraw, ImageFont
D = os.environ['DIR']
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 26)
FB = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 34)
CW, CH = 890, 1300; W = CW * 4
head = ['154  LONG SKIRTS: NO BALLOON CONE (exteriors board 5d, Ultra 15:00: a cream long skirt ballooning into a cone)',
        'Cause: each skirt bone is one rigid segment from hip to hem. The angle that clears a striding knee (up to 0.55 rad) plus the hips\' inertia (0.35 rad) swung a 0.9 m hem out by up to ~0.75 m, and the neighbour-raise and smoothing spread it round the front. Fix (1aa470f92): the caps are by hem travel, collision atan(0.26 m / hem depth) and inertia atan(0.12 m / hem depth). Knee-length skirts keep about their old limits; floor-length ones get 0.28 / 0.13 rad. ?oldskirtcap restores the old limits.',
        'mh_women_top_skirt with the game\'s style {skirt: 1, drape: 0.7}, walking 1.4 m/s, two walk phases. vs GTA V/VI/RDR2: long skirts there are cloth-simulated or have several bone rings, so the hem hangs while the knee pushes the cloth. Ours is one ring of rigid bones; a second ring at the knee is the real fix. This walk repro is milder than exteriors\' Ultra cone, which needs a larger kick (e.g. a position jump when a near-ring ped is upgraded, at the clamped acceleration); the caps bound the worst case to 0.26 m + 0.12 m of hem travel whatever the kick. Still open: the jagged edge where the top meets the skirt at the waist (the kit\'s own seam), and the top reads sheer over the bust (the feminine-read item in the queue).']
hd = Image.new('RGB', (W, 330), (24, 24, 26)); d = ImageDraw.Draw(hd); y = 14
for i, t in enumerate(head):
    for l in textwrap.wrap(t, 160 if i == 0 else 235): d.text((24, y), l, font=FB if i == 0 else F, fill=(255, 190, 110) if i == 0 else (210, 210, 210)); y += 42 if i == 0 else 32
    y += 8
p = Image.new('RGB', (W, CH), (20, 20, 20)); d = ImageDraw.Draw(p)
for k, (f, lab) in enumerate((('sk3_a', 'before (angle limits), phase 1'), ('sk3_b', 'after (hem-travel caps), phase 1'), ('sk3_c', 'before, phase 2'), ('sk3_d', 'after, phase 2'))):
    im = Image.open(f'{D}/{f}.png').convert('RGB').crop((1170, 0, 1170 + CW, CH)); p.paste(im, (k * CW, 0))
    d.rectangle((k * CW, 0, k * CW + CW - 1, 40), fill=(0, 0, 0)); d.text((k * CW + 10, 6), lab, font=F, fill=(255, 220, 140) if 'after' in lab else (255, 140, 120))
out = Image.new('RGB', (W, hd.height + CH)); out.paste(hd, (0, 0)); out.paste(p, (0, hd.height))
out.save(sys.argv[1], quality=88); print(out.size)
