"""Before/after board from two six.ts folders: python3 tools/integration/board.py <before> <after> <out.jpg> <name,name,...>
Left column before, right column after, one row per picture, counts under each."""
import json, sys
from PIL import Image, ImageDraw, ImageFont
a, b, out, names = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4].split(',')
W, H, T = 960, 540, 30
board = Image.new('RGB', (W * 2, (H + T) * len(names)), (16, 16, 16)); d = ImageDraw.Draw(board)
font = ImageFont.load_default(18)
for i, n in enumerate(names):
    for j, f in enumerate((a, b)):
        try: im = Image.open(f'{f}/{n}.png').convert('RGB').resize((W, H)); m = json.load(open(f'{f}/{n}.json'))
        except FileNotFoundError: d.text((j * W + 8, i * (H + T) + 8), f'{n}: missing', fill=(255, 80, 80), font=font); continue
        board.paste(im, (j * W, i * (H + T)))
        d.text((j * W + 8, i * (H + T) + H + 4), f"{'before' if j == 0 else 'after'} {n}  {m['draws']} draws  {m['tris']/1e6:.2f}M tris  {m['passes']} passes  heap {m['heapMB']} MB" + ('' if m['settled'] else '  NOT SETTLED'), fill=(230, 230, 230), font=font)
board.save(out, quality=88)
