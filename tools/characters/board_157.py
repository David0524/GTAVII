# Board 157: where the neck stitch gate's failures are, per head (oversight queue: per-head ?neckdbg location).
# python3 board_157.py <panels.png> out.jpg
import sys, textwrap
from PIL import Image, ImageDraw, ImageFont
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 24)
FB = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 32)
P = Image.open(sys.argv[1]).convert('RGB'); W = P.width
head = ['157  NECK STITCH GATE, LOCATED: the six heads it fails, plus Mi-sook. Cast close-up, 50 mm 3/4, day, current bakes',
        'None of the seven shows our skin\'s back faces at the stitch (0 yellow px each). They fail on "our skin in the head\'s band" (non-head pixels between head pixels in the 12 px above each column\'s lowest head pixel). Circled here: magenta where that column ends at the neck band (lowest 22% of the head), cyan where it ends higher up.',
        'Most of the count is not the neck. The cyan flags are ear lobes, glasses frames and hair edges, where the head\'s mask ends above the neck. At the neck band: Ruth 82 px (a real jagged band across the throat under the collar), Eleni 25, Nora 20, Jung-ho 18, Myrna 12, Walter F 9, Mi-sook 5. ?underhead changes Ruth 82 -> 72, Nora 20 -> 17, Mi-sook 5 -> 1, and nothing else. Nora\'s seam tone step is dE 19.8: our neck below the seam is lighter than her head above it (dL +19.7).',
        'Next: fix Ruth\'s band and Nora\'s tone step at the bake, and have the gate count the neck band only (it reports both now; its pass rule is unchanged until oversight agrees). vs GTA V/VI/RDR2: head and body are one continuous skin there; a visible stitch at 50 mm would not ship.']
hd = Image.new('RGB', (W, 330), (24, 24, 26)); d = ImageDraw.Draw(hd); y = 12
for i, t in enumerate(head):
    for l in textwrap.wrap(t, 220 if i == 0 else 315): d.text((20, y), l, font=FB if i == 0 else F, fill=(255, 190, 110) if i == 0 else (210, 210, 210)); y += 40 if i == 0 else 30
    y += 8
out = Image.new('RGB', (W, hd.height + P.height)); out.paste(hd, (0, 0)); out.paste(P, (0, hd.height)); out.save(sys.argv[2], quality=86); print(out.size)
