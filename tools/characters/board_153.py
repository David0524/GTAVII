# Board 153: cine LOD on Low. Teddy and Delphine at 85 mm, phone landscape (2600x1200 = 844x390 at about 3x), Low today
# vs Low with { cine: true } after factory.preloadCine. Centre 1300 px of each frame. DIR=<shots> python3 board_153.py out.jpg
import os, sys, textwrap
from PIL import Image, ImageDraw, ImageFont
D = os.environ['DIR']
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 26)
FB = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 34)
W = 2600
head = ['153  CINE LOD ON LOW: the cast in a cutscene shot at hero detail (left: Low today; right: Low, cine)',
        'Low cine = the full body at LOD 1 (body_low renumbers its vertices; the kits, authored hair and ICT neck stitch all key on the full body), the head with 1024 KTX2 maps (LOD1 where indexed: Delphine), the kit at 1K KTX2, card hair allowed. Preloaded by factory.preloadCine(ids) during the card: 320-890 ms on SwiftShader for one to three heroes.',
        'Measured (three leads, Low, compressed sizes): +16.7 MB textures, +7.2 MB geometry (23.8 MB GPU), +10.6 MB JS heap for the full body model, which releaseCine() can drop after the scene. Fixed on the way: Basis drops the RGB of alpha-0 texels, so the ICT heads\' packed _o maps (roughness / cavity / SSS in RGB) are written with alpha 255 outside the card triangles (tools/characters/cine-omaps.ts); Delphine rendered black without it.',
        'vs GTA V/VI/RDR2: cutscene heads are hero assets on every platform; ours now are too on Low. Still open: Delphine\'s hair is her ICT shell, which reads as a helmet (strand silhouette and hairline breakup next); Teddy\'s painted Rocketbox hair; Low has no SSS/AO post, so the skin reads flatter than on High.']
hd = Image.new('RGB', (W, 400), (24, 24, 26)); d = ImageDraw.Draw(hd); y = 14
for i, t in enumerate(head):
    for l in textwrap.wrap(t, 120 if i == 0 else 170): d.text((24, y), l, font=FB if i == 0 else F, fill=(255, 190, 110) if i == 0 else (210, 210, 210)); y += 42 if i == 0 else 32
    y += 10
panels = [hd]
for who, a, b in (('Teddy', 'b_teddy_lo', 'b_teddy_cine'), ('Delphine', 'b_del_lo', 'b_del_cine')):
    p = Image.new('RGB', (W, 1200), (20, 20, 20)); d = ImageDraw.Draw(p)
    for k, (f, lab) in enumerate(((a, f'{who}: Low today (lod 2, our generated head, our pieces)'), (b, f'{who}: Low cine (lod 1, head + kit at 1024 KTX2)'))):
        im = Image.open(f'{D}/{f}.png').convert('RGB').crop((650, 0, 1950, 1200)); p.paste(im, (k * 1300, 0))
        d.rectangle((k * 1300, 0, k * 1300 + 1299, 40), fill=(0, 0, 0)); d.text((k * 1300 + 10, 6), lab, font=F, fill=(255, 220, 140))
    panels.append(p)
out = Image.new('RGB', (W, sum(p.height for p in panels)), (24, 24, 26)); y = 0
for p in panels: out.paste(p, (0, y)); y += p.height
out.save(sys.argv[1], quality=88); print(out.size)
