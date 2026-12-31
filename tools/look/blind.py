"""Mixes our pictures among photographs for a blind test (docs/look/BLIND_TEST.md). List: one line each, `name | file | x0,y0,x1,y1` (fractions of the picture; empty: all of it).
   python3 -I tools/look/blind.py <list.txt> <out folder> <seed> [width height]     writes 1.jpg .. n.jpg; the key goes BESIDE the folder, never into it"""
import json, random, sys
from pathlib import Path
from PIL import Image, ImageOps
lst, out, seed = Path(sys.argv[1]), Path(sys.argv[2]), int(sys.argv[3]); W, H = (int(sys.argv[4]), int(sys.argv[5])) if len(sys.argv) > 5 else (1280, 720)
rows = [[c.strip() for c in r.split('|')] for r in lst.read_text().splitlines() if r.strip() and not r.startswith('#')]
random.Random(seed).shuffle(rows); out.mkdir(parents=True, exist_ok=True); key = {}
for i, (name, file, box) in enumerate(rows, 1):
    im = ImageOps.exif_transpose(Image.open(file)).convert('RGB'); w, h = im.size
    if box: x0, y0, x1, y1 = (float(v) for v in box.split(',')); im = im.crop((int(x0 * w), int(y0 * h), int(x1 * w), int(y1 * h))); w, h = im.size
    t = W / H
    if w / h > t: n = int(h * t); im = im.crop(((w - n) // 2, 0, (w + n) // 2, h))
    else: n = int(w / t); y = int((h - n) * .5); im = im.crop((0, y, w, y + n))
    im.resize((W, H), Image.LANCZOS).save(out / f'{i}.jpg', quality=88); key[i] = name  # (no metadata is written)
Path(str(out) + '_key.json').write_text(json.dumps(key, indent=1)); print(len(rows), 'pictures')
