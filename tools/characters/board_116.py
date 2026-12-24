# Board 116: occupants at LOD 0, ties and lapels on the built garment, scalp-cap fixes, the pillbox. SHOTS=<dir> python3 board_116.py out.jpg
import os, sys, textwrap
from PIL import Image, ImageDraw, ImageFont
S = os.environ.get('SHOTS', 'scratch/')
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 24)
FB = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 32)
W, CAP = 1800, 300
def im(n): return Image.open(S + n).convert('RGB')
def fit(img, w, h): r = min(w / img.width, h / img.height); return img.resize((int(img.width * r), int(img.height * r)))
def panel(title, lines, cells, h):
    p = Image.new('RGB', (W, CAP + h), (24, 24, 26)); d = ImageDraw.Draw(p)
    d.text((20, 12), title, font=FB, fill=(240, 240, 240))
    for i, l in enumerate([w for l in lines for w in textwrap.wrap(l, 125)]): d.text((20, 58 + i * 30), l, font=F, fill=(210, 210, 210))
    for img, lab, x, y, w, hh in cells:
        t = fit(img, w - 6, hh - 6); p.paste(t, (x + (w - t.width) // 2, CAP + y + (hh - t.height) // 2))
        d.rectangle((x + 3, CAP + y + hh - 38, x + w - 3, CAP + y + hh - 3), fill=(0, 0, 0)); d.text((x + 10, CAP + y + hh - 34), lab, font=F, fill=(255, 220, 120))
    return p
P = [
 panel('116a  Interior occupants within 8 m at LOD 0 (nurse, doctor, guard, bellhop)', [
   'LOD 0 garments are now cut from the 7k body: on the 15k body the chest relief (nipples, pectoral edges) printed through every shirt. Occupants within 8 m of the camera build at LOD 0, at most 6 at once (?occlod0r=, ?occlod0max=).',
   'Cost per occupant: 24-31k triangles and 3 draws at LOD 0, against 11-13k and 2 at LOD 1; 535-745 ms build in the crowd worker (headless). Numbers sent to perf.',
   'vs GTA V/VI/RDR2: interior NPCs there are full-detail at conversation distance; ours now keep a smooth silhouette, crisp trim and clean lapels at LOD 0. Still procedural cloth: the CC0 uniform kits (docs/plans/characters_uniform_kits.md) are the next step.'],
   [(im('occ_lod1.png').crop((0, 200, 1600, 800)), 'LOD 1 (before)', 0, 0, 1800, 700), (im('b116_occ0.png').crop((0, 200, 1600, 800)), 'LOD 0 (after, 7k garment body)', 0, 700, 1800, 700)], 1400),
 panel('116b  Ties and lapels on the built garment', [
   'Long ties lie on the built shirt (raycast, 4-7 mm proud): the guard\'s tie floated in front of a faceted shirt front. Lapels lie on the coat\'s built surface: the doctor\'s were cut through by the faceted coat front and read as torn; the usher\'s and teller\'s are whole now too.',
   'Open: the guard\'s collar is still a standing band without points; the teller\'s tie is cut where the lapels close.',
   'vs GTA V/VI/RDR2: their collars and lapels are modelled with thickness; ours are now continuous strips on the cloth, not cut by it.'],
   [(im('b115_after_four.png').crop((440, 230, 1150, 720)), 'before (board 115): guard, doctor', 0, 0, 900, 1200), (im('tie2.png').crop((100, 150, 1450, 800)), 'after: guard, doctor, desk sergeant', 900, 0, 900, 600), (im('lap1.png').crop((100, 150, 1450, 800)), 'after: doctor, usher, teller lapels', 900, 600, 900, 600)], 1200),
 panel('116c  Hair: the scalp cap under the MakeHuman shell', [
   'Mei-lin\'s black blotches were the opaque scalp cap, matte in the hair\'s shadow colour, showing through gaps between the hair cards (with the cap off they vanish and skin shows instead). The cap now takes the hair\'s apparent colour (x11 for near-black hair): gaps read as darker hair (5th percentile 4 to 7 sRGB, hair median 32). Two small black shapes remain.',
   'Odessa\'s blunt white nape strip was the cap reaching below the shell at the back: it now fades out above the nape and the hair ends in the soft hairline wisps.',
   'vs GTA V/VI/RDR2: layered cards with real coverage and soft ends; ours still lean on a cap under a shell. The layered-card rebuild is still to do.'],
   [(im('b114_mei_lin_chow_bq.png').crop((150, 0, 850, 700)), 'Mei-lin before', 0, 0, 900, 600), (im('hb_fix2.png').crop((150, 0, 850, 700)), 'Mei-lin after', 900, 0, 900, 600),
    (im('b114_odessa_pruitt_bq.png').crop((250, 150, 850, 750)), 'Odessa before', 0, 600, 900, 600), (im('hb_fix3.png').crop((250, 150, 850, 750)), 'Odessa after', 900, 600, 900, 600)], 1200),
 panel('116d  Albertine\'s pillbox', [
   'Blocked felt (a fine mottled nap, matte with a soft sheen), the crown tapering ~5% to the top, a 6 mm grosgrain band at the base (tone on tone on the black felt), tipped back so its back edge sits on the crown (level, a gap showed under it in 3/4).',
   'Before = a6f3ad54 (board 112).',
   'vs GTA V/VI/RDR2: hats there carry stitched seams and a visible inner band; ours reads as felt now, without seams.'],
   [(im('b116_pbB0.png').crop((150, 0, 750, 600)), 'before, front', 0, 0, 900, 600), (im('b116_pb0.png').crop((150, 0, 750, 600)), 'after, front', 900, 0, 900, 600),
    (im('b116_pbB40.png').crop((150, 0, 750, 600)), 'before, 3/4', 0, 600, 900, 600), (im('b116_pb40.png').crop((150, 0, 750, 600)), 'after, 3/4', 900, 600, 900, 600)], 1200),
]
out = Image.new('RGB', (W, sum(p.height for p in P)))
y = 0
for p in P: out.paste(p, (0, y)); y += p.height
out.save(sys.argv[1], quality=86); print(out.size)
