# Board 135: MakeHuman CC0 hair on near NPCs, anisotropic shading, hats (board-132 decision). SHOTS=<dir> python3 board_134.py out.jpg
import os, sys, textwrap
from PIL import Image, ImageDraw, ImageFont
S = os.environ.get('SHOTS', 'scratch/')
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 24)
FB = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 32)
W, CAP = 1800, 420
def im(n): return Image.open(S + n).convert('RGB')
def fit(img, w, h): r = min(w / img.width, h / img.height); return img.resize((int(img.width * r), int(img.height * r)), Image.LANCZOS)
def panel(title, lines, cells, h):
    p = Image.new('RGB', (W, CAP + h), (24, 24, 26)); d = ImageDraw.Draw(p)
    d.text((20, 12), title, font=FB, fill=(240, 240, 240))
    for i, l in enumerate([w for l in lines for w in textwrap.wrap(l, 125)]): d.text((20, 58 + i * 30), l, font=F, fill=(210, 210, 210))
    for img, lab, x, y, w, hh in cells:
        t = fit(img, w - 6, hh - 6); p.paste(t, (x + (w - t.width) // 2, CAP + y + (hh - t.height) // 2))
        d.rectangle((x + 3, CAP + y + hh - 38, x + w - 3, CAP + y + hh - 3), fill=(0, 0, 0)); d.text((x + 10, CAP + y + hh - 34), lab, font=F, fill=(255, 220, 120))
    return p
K = ['12', '9', '4', '15']
P = [
 panel('135a  Near NPCs with our generated heads at about 1 m: before (?oldnpchair) / after', [
   'At LOD 0-1 a generated head whose style has an authored MakeHuman CC0 hair now draws it: fitted to the body like the garment kits (our head is MakeHuman\u2019s, so it sits on the scalp without a conform); ours keeps only facial hair, brows and lashes. Loaded on first need (the first near ped with that style; until then ours), as KTX2: ETC1S with alpha, ~2.7 MB GPU at 2048 against ~21 MB for the RGBA WebP masters. The near ring\u2019s worker drops our scalp hair only when the main thread has that hair loaded. The full afro keeps our volume shells (afro01 is a close crop).',
   'Shading: Kajiya-Kay with two shifted lobes (R white and sharp, TRT tinted and broad) from the scene\u2019s key light in view space, along the card\u2019s strand direction, with a shift texture that jitters each strand\u2019s highlight; colour relative to each texture\u2019s own mean (the masters run from 0.004 to 0.35: a blonde read brown); root to tip from a depth-off-the-scalp attribute (roots darker, ends lighter); per-strand tone; the silhouette\u2019s alpha breaks into strands where cards turn edge-on.',
   'vs GTA V/VI/RDR2: their NPC hair is authored card hair per style with a Marschner-style shader and per-pixel depth sorting; ours now uses the same kind of asset at near range. Honest gaps: ten styles only (several of ours map to the nearest, e.g. a feathered cut to a bob), no hair self-shadow map.'],
   [(im('p%s%s.png' % (k, o)).crop((112, 0, 787, 900)), ('before ' if o else 'after ') + 'seed ' + k, i * 450, (0 if o else 600), 450, 600) for i, k in enumerate(K) for o in ['oldnpchair', '']], 1200),
 panel('135b  The same at about 4 m', [
   'Silhouettes read as haircuts rather than heaped cards. Build: the 10-person occupants scene takes 1.89 s against 1.72 s (synchronous, SwiftShader; in the engine the assemble runs in the worker, the fit is sliced on the main thread); its triangles fall from 124k to 100k (the authored hairs are 2-8k triangles against our shells and cards).',
   'Hats: the authored hair is pressed under a hat\u2019s crown (found in the body mesh as the cloth skinned wholly to the head), and a small hat placed for our fuller hair (pillbox, bellhop\u2019s cap) comes down onto the hair\u2019s top (seed 4). vs GTA V/VI/RDR2: hats there swap in a hat-specific hair mesh; ours is deformed under the hat.'],
   [(im('f%s%s.png' % (k, o)).crop((225, 0, 675, 600)), ('before ' if o else 'after ') + 'seed ' + k, i * 450, (0 if o else 600), 450, 600) for i, k in enumerate(K) for o in ['oldnpchair', '']], 1200),
 panel('135c  Cast on baked heads: before (?oldmh&nohatpress) / after', [
   'The same shading on the cast\u2019s authored hair. Albertine\u2019s black shape on board 132 was her pillbox hat (not a bun): the hair\u2019s full volume had swallowed it; it is now pressed under the hat\u2019s crown and the hat shows. Marjorie\u2019s grey keeps a darker root and lighter ends instead of one flat tone.',
   'vs GTA V/VI/RDR2: cut-scene heads there carry groomed strands; for our three leads and close-ups that is item 4 (Ultra strands, measured next).'],
   [(im('c%dold.png' % f), 'before', f * 600, 0, 600, 600) for f in range(3)] + [(im('c%d.png' % f), 'after', f * 600, 600, 600, 600) for f in range(3)], 1200),
]
H = sum(p.height for p in P); B = Image.new('RGB', (W, H), (16, 16, 18)); y = 0
for p in P: B.paste(p, (0, y)); y += p.height
B.save(sys.argv[1] if len(sys.argv) > 1 else 'board_135.jpg', quality=88)
