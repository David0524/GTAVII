"""Contact sheet of a block's fetched 1980s photographs, for looking at only (stays in data/raw/research, never committed).
  python3 tools/research/sheet.py 859 [lot...]"""
import sys, glob, os
from PIL import Image, ImageDraw
root = os.path.join(os.path.dirname(__file__), '../../data/raw/research/photos', sys.argv[1])
want = set(sys.argv[2:])
fs = sorted((int(os.path.basename(f).split('_')[0]), f) for f in glob.glob(root + '/*_1980s.jpg'))
fs = [(l, f) for l, f in fs if not want or str(l) in want]
W, H, N = 480, 360, 4 if len(fs) > 6 else 3
for part in range(0, len(fs), 12):
    fp = fs[part:part + 12]; im = Image.new('RGB', (W * N, (H + 18) * ((len(fp) + N - 1) // N)), 'white'); d = ImageDraw.Draw(im)
    for k, (l, f) in enumerate(fp):
        a = Image.open(f).convert('RGB'); a.thumbnail((W, H)); x, y = k % N * W, k // N * (H + 18)
        im.paste(a, (x, y + 16)); d.text((x + 4, y + 2), f'lot {l}  {Image.open(f).size}', fill='black')
    out = f'{root}/sheet_{part // 12}.png'; im.save(out); print(out)
