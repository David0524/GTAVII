# Board 148: stitch gate after the combined rebake: all 29 at 50 mm 3/4 (zoom=p50&q=1), 1800x2400 downsampled 2x
# (supersampled; headless has no TAA), plus the Jimmy diagnosis strip. DIR=<gate dir> python3 board_148.py out.jpg
import os, sys, textwrap
from PIL import Image, ImageDraw, ImageFont
D = os.environ['DIR']
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 22)
FB = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 30)
ids = [l[5:] for l in open(os.path.join(D, '..', 'ids.txt')).read().split()]
FLAG = {'carl_mayhew': 'faint', 'howard_lisle': 'ring', 'ruth_calloway': 'faint', 'augie_lomax': 'ring', 'eleni_varelas': 'faint', 'jung_ho_baek': 'faint', 'bernard_ostrow': 'ring', 'gus_wilkie': 'ring',
        'jimmy_brannock': 'RING', 'sam_feld': 'ring', 'lonnie_gage': 'ring', 'nora_finch': 'faint', 'ricky_vail': 'ring', 'gordon_whitlock': 'ring', 'janos_tibor': 'RING', 'augustus_kitt': 'ring',
        'otto_krause': 'ring', 'ignatz_hallisey': 'faint', 'walter_feeney': 'faint'}
W, CW, CH = 2000, 400, 350
head = ['148  STITCH GATE: FAIL. 19 of 29 show the seam at 50 mm 3/4 in-game (7 faint), 10 clean (collar covers or seam reads clean). Judged on supersampled frames (1800x2400 -> 2x down), no TAA.',
        'Root cause (Jimmy strip, bottom; ?nrmview with body back faces yellow): the dark fringe is NOT the head shading. Through the edge dissolve we see the INSIDE of our neck (back faces): (1) our head-part triangles are culled under ICT heads even below the ring (front wedges); (2) the head\'s jagged lower edge dissolves above the top of our kept neck (ring + 22 mm, tucked). With the dissolve off (?noedgefade) the edge also shows our neck\'s stepped top poking through and the ICT texture\'s stretched, dark bottom.',
        'Plan: keep our neck under the whole dissolve (head-part triangles below the ring stay, radial normals already tame their shards), cut the ICT head\'s bottom edge smooth at bake (one height above the ring, no teeth) so the dissolve lies over our skin everywhere, and clamp the ICT texture\'s bottom rows. That needs one more rebake of the 29. vs GTA V/VI/RDR2: no seam on a shared skin mesh; ours reads as a ring at conversation distance today.']
hd = Image.new('RGB', (W, 360), (24, 24, 26)); d = ImageDraw.Draw(hd); y = 12
for i, t in enumerate(head):
    for l in textwrap.wrap(t, 150 if i else 110): d.text((20, y), l, font=FB if i == 0 else F, fill=(255, 120, 110) if i == 0 else (210, 210, 210)); y += 36 if i == 0 else 27
    y += 10
panels = [hd]
for part in range((len(ids) + 9) // 10):
    sub = ids[part * 10:(part + 1) * 10]
    p = Image.new('RGB', (W, 2 * CH), (20, 20, 20)); d = ImageDraw.Draw(p)
    for k, id in enumerate(sub):
        im = Image.open(f'{D}/{id}.png').convert('RGB')
        box = (440, 700, 1240, 1400) if id != 'claudette_bijou' else (440, 500, 1240, 1200)
        x, y = (k % 5) * CW, (k // 5) * CH; p.paste(im.crop(box).resize((CW, CH), Image.LANCZOS), (x, y))
        f = FLAG.get(id, 'clean'); d.rectangle((x, y, x + CW - 1, y + 28), fill=(0, 0, 0))
        d.text((x + 6, y + 3), f'{part * 10 + k + 1} {id}: {f}', font=F, fill=(120, 230, 120) if f == 'clean' else (255, 200, 90) if f == 'faint' else (255, 110, 100))
    panels.append(p)
strip = Image.new('RGB', (W, 340), (20, 20, 20)); d = ImageDraw.Draw(strip)
for k, (f, lab) in enumerate([('jimmy_brannock.png', 'Jimmy, shaded'), ('j_nrm2.png', 'normals, body back faces yellow'), ('j_ne.png', 'dissolve off (?noedgefade)')]):
    strip.paste(Image.open(f'{D}/{f}').convert('RGB').crop((500, 1050, 1100, 1350)).resize((660, 330), Image.LANCZOS), (k * 667, 10)); d.text((k * 667 + 8, 14), lab, font=F, fill=(255, 220, 120))
panels.append(strip)
out = Image.new('RGB', (W, sum(p.height for p in panels)), (24, 24, 26)); y = 0
for p in panels: out.paste(p, (0, y)); y += p.height
out.save(sys.argv[1], quality=86); print(out.size)
