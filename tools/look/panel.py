"""One round of the blind test for several helpers (docs/look/BLIND_TEST.md): every helper gets the same pictures in another order, drawn by lot.
   python3 -I tools/look/panel.py <singles.txt> <pairs.txt> <out folder> <seed> [helpers=3]
singles: `name | file | x0,y0,x1,y1` (fractions; empty: all). pairs: `name | old file | box | new file | box`. Writes <out>/h1/single_1.jpg .. pair_1.jpg .., h2/ ...;
the keys go to <out>_keys.json, outside the folders. Show no helper another one's folder."""
import json, random, sys
from pathlib import Path
from PIL import Image, ImageOps
sing, pair, out, seed = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3]), int(sys.argv[4]); K = int(sys.argv[5]) if len(sys.argv) > 5 else 3
rows = lambda p: [[c.strip() for c in r.split('|')] for r in p.read_text().split('\n') if r.strip() and not r.startswith('#')]
def cut(file, box):
    im = ImageOps.exif_transpose(Image.open(file)).convert('RGB'); w, h = im.size
    if box: x0, y0, x1, y1 = (float(v) for v in box.split(',')); im = im.crop((int(x0 * w), int(y0 * h), int(x1 * w), int(y1 * h)))
    return im
def fit(im, W, H): s = min(W / im.width, H / im.height); return im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
S = [(r[0], fit(cut(r[1], r[2] if len(r) > 2 else ''), 800, 600)) for r in rows(sing)]; P = [(r[0], fit(cut(r[1], r[2]), 800, 600), fit(cut(r[3], r[4]), 800, 600)) for r in rows(pair)]
keys = {}; rnd = random.Random(seed)
for k in range(1, K + 1):
    d = out / f'h{k}'; d.mkdir(parents=True, exist_ok=True); key = keys[f'h{k}'] = {}
    for i, (n, im) in enumerate(rnd.sample(S, len(S)), 1): im.save(d / f'single_{i}.jpg', quality=90); key[f'single_{i}'] = n
    for i, (n, old, new) in enumerate(rnd.sample(P, len(P)), 1):
        left = rnd.random() < .5; o = Image.new('RGB', (1640, 620), 'white')
        for j, x in enumerate((new, old) if left else (old, new)): o.paste(x, (10 + j * 820, 10))
        o.save(d / f'pair_{i}.jpg', quality=92); key[f'pair_{i}'] = f'{n}: new {"LEFT" if left else "RIGHT"}'
Path(str(out) + '_keys.json').write_text(json.dumps(keys, indent=1)); print(len(S), 'singles', len(P), 'pairs', K, 'helpers')
