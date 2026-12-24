# Board 152 (interim): the neck rebake, crack-free (c6008a61, parked), on the heads still over 20 px of our skin in the
# head's band, plus Mi-sook (seam tone test). Each head: the rebake (top) and the rebake with ?underhead (below), 50 mm 3/4
# at 900x1200, the gate's crop at 2x, labelled with tools/characters/neck-backfaces.ts counts from both runs.
# DIR=<shots> python3 board_152.py out.jpg
import os, sys, re, textwrap
from PIL import Image, ImageDraw, ImageFont
D = os.environ['DIR']
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 24)
FB = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 34)
def gate(f):
    rows = {}
    for l in open(f'{D}/{f}'):
        m = re.match(r'\w+\s+(\S+)\s+(\d+) yellow.*?(\d+) px of our skin.*?dE (\S+)', l)
        if m: rows[m.group(1)] = (int(m.group(2)), int(m.group(3)), m.group(4))
    return rows
A, B = gate('nb_gate.log'), gate('nb_gate_uh.log')
ids = ['jimmy_brannock', 'myrna_pelletier', 'ruth_calloway', 'nora_finch', 'jung_ho_baek', 'howard_lisle', 'eleni_varelas', 'walter_feeney', 'gordon_whitlock', 'mi_sook_baek']
CW, CH = 800, 700; W = CW * 5
sa = lambda r: sum(v[1] for v in r.values())
head = ['152 (interim)  NECK REBAKE, CRACK-FREE (c6008a61, parked) and the under-head clamp (?underhead): NOT YET PASSING',
        f'The two-level band subdivision now splits edges on welded positions: ICT\'s UV-seam duplicates left T-junction cracks. Seam test open edges: Marjorie 10 -> 0, Albertine 5 -> 0; all five seam-test heads pass. Tone test: Mi-sook fails, median dE 20.4 over 11 probes. The old bake "passed" only because her collar left 2 probes (under the 4-probe minimum); its median was 18.0. The dark under-jaw band is in both bakes, a little wider and darker on the rebake.',
        f'Stitch gate on all 29 (rebake | rebake + ?underhead): back faces on {sum(v[0] > 0 for v in A.values())} | {sum(v[0] > 0 for v in B.values())} heads; our skin in the head\'s band {sa(A)} | {sa(B)} px in all, heads over 20 px {sum(v[1] > 20 for v in A.values())} | {sum(v[1] > 20 for v in B.values())}; tone steps dE >= 4: Gordon 4.15 | Gordon 4.24, Nora 4.03. ?underhead (our skin pulled 1 mm inside the head where it pokes through, above the head\'s edge) clears Jimmy, Howard and Gordon; Myrna, Ruth, Nora, Jung-ho, Eleni and Walter F don\'t move: their show-through is where the clamp doesn\'t reach (next: per-head ?neckdbg to find where).',
        'vs GTA V/VI/RDR2: one continuous skin mesh, no seam at all. Ours reads as skin at conversation distance on most heads, but the light line under the jaw is still visible on these at 50 mm. 9c52fcf1 stays held; the rebake stays parked.']
hd = Image.new('RGB', (W, 420), (24, 24, 26)); d = ImageDraw.Draw(hd); y = 12
for i, t in enumerate(head):
    for l in textwrap.wrap(t, 170 if i == 0 else 290): d.text((20, y), l, font=FB if i == 0 else F, fill=(255, 190, 110) if i == 0 else (210, 210, 210)); y += 42 if i == 0 else 30
    y += 8
panels = [hd]
for part in range(2):
    p = Image.new('RGB', (W, 2 * CH), (20, 20, 20)); d = ImageDraw.Draw(p)
    for k, id in enumerate(ids[part * 5:(part + 1) * 5]):
        for r, (v, G) in enumerate((('rb', A), ('uh', B))):
            x, y = k * CW, r * CH
            p.paste(Image.open(f'{D}/n152_{id}_{v}.png').convert('RGB').crop((220, 350, 620, 700)).resize((CW, CH), Image.LANCZOS), (x, y))
            g = G.get(id); d.rectangle((x, y, x + CW - 1, y + 32), fill=(0, 0, 0))
            lab = f'{id[:15]} {"rebake" if v == "rb" else "+underhead"}: ' + (f'band {g[1]} px, back {g[0]}, dE {g[2]}' if g else 'not in the gate set (seam tone test: dE 20.4)')
            bad = (not g) or g[1] > 20 or (g[2] != 'n/a' and float(g[2]) >= 4)
            d.text((x + 6, y + 4), lab, font=F, fill=(255, 110, 100) if bad else (120, 230, 120))
    panels.append(p)
out = Image.new('RGB', (W, sum(q.height for q in panels)), (24, 24, 26)); y = 0
for q in panels: out.paste(q, (0, y)); y += q.height
out.save(sys.argv[1], quality=86); print(out.size)
