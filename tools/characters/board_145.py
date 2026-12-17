# Board 145: age folds on ICT heads (oversight step 2, adult read), off (?noagefold) / on at 85 mm. SHOTS=<dir> python3 board_145.py out.jpg
import os, sys, textwrap
from PIL import Image, ImageDraw, ImageFont
S = os.environ['SHOTS']
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 23)
FB = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 30)
W, CW, CH = 1800, 450, 600
HEADS = [('carl_mayhew', 46), ('bernard_ostrow', 69), ('ezekiel_barber', 72), ('lonnie_gage', 38), ('claudette_bijou', 33)]
LINES = [
 'Board 144 showed skin detail alone does not read age. Now: valleys laid into each ICT face\u2019s shading from its own landmarks: nasolabial folds (nose wing to just outside the mouth corner), tear troughs under the eyes, marionette lines (mouth corner down). Vertex normals tilt into each crease and a crease shade darkens it (at most 45%). Strength: smoothstep(20, 70, age) x 2.2: a light touch at 33, full past 60. Runtime only (no rebake); ?noagefold to compare, ?agefold=k to scale.',
 'Reads: Bernard Ostrow (69) and Carl Mayhew (46) read older and natural; Ezekiel Barber (72) slightly (darkening barely shows on deep skin; the normals carry it). Flags left: Claudette Bijou (33) still reads young: on her deep skin at 33 the light touch is invisible, and the young read is her face shape (round, smooth, small features), a casting choice: re-pick her ICT identity among the candidates (ict_cast29.py) for a more mature structure. Lonnie Gage (38): light folds, reads late 20s-30s.',
 'vs GTA V/VI/RDR2: their faces carry scanned per-actor wrinkle and cavity maps (and wrinkle maps driven by expression); ours are synthesised identities with folds generated from landmarks.']
def crop(p, y0=200): return Image.open(p).convert('RGB').crop((175, y0, 725, y0 + 733)).resize((CW, CH), Image.LANCZOS)
head = Image.new('RGB', (W, 400), (24, 24, 26)); d = ImageDraw.Draw(head)
d.text((20, 12), '145  Age folds on the ICT heads at 85 mm: off | on (step 2, adult read)', font=FB, fill=(240, 240, 240))
y = 56
for t in LINES:
    for l in textwrap.wrap(t, 135): d.text((20, y), l, font=F, fill=(210, 210, 210)); y += 28
    y += 6
rows = [HEADS[i:i + 2] for i in range(0, len(HEADS), 2)]
p = Image.new('RGB', (W, len(rows) * (CH + 50)), (24, 24, 26)); d = ImageDraw.Draw(p)
for r, row in enumerate(rows):
    for c, (id, age) in enumerate(row):
        x0, y0 = c * 2 * CW, r * (CH + 50)
        d.text((x0 + 10, y0 + 12), f"{id.replace('_', ' ').title()}, {age}", font=F, fill=(255, 220, 120))
        for i, suf in enumerate(['off', 'on']):
            p.paste(crop(f'{S}/{id}_{suf}.png', 50 if id == 'claudette_bijou' else 200), (x0 + i * CW, y0 + 50))
            d.rectangle((x0 + i * CW + 3, y0 + 50 + CH - 34, x0 + i * CW + 90, y0 + 50 + CH - 3), fill=(0, 0, 0)); d.text((x0 + i * CW + 10, y0 + 50 + CH - 31), suf, font=F, fill=(255, 220, 120))
B = Image.new('RGB', (W, head.height + p.height), (16, 16, 18)); B.paste(head, (0, 0)); B.paste(p, (0, head.height))
B.save(sys.argv[1] if len(sys.argv) > 1 else 'board_145.jpg', quality=85)
print(B.size)
