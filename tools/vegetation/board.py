"""
Compose a labelled board (vegetation stream): rows of images with captions, written as one JPG.

  python3 -I tools/vegetation/board.py <out.jpg> --title "..." --row "label|img1|caption1|img2|caption2..." [--row ...]
     [--w 640]   (cell width; height follows each image's aspect, rows align to the tallest)
"""
import sys

from PIL import Image, ImageDraw, ImageFont

args = sys.argv[1:]
out = args.pop(0)
title, rows, W = '', [], 640
while args:
    a = args.pop(0)
    if a == '--title':
        title = args.pop(0)
    elif a == '--row':
        rows.append(args.pop(0).split('|'))
    elif a == '--w':
        W = int(args.pop(0))


def font(size):
    for f in ('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', '/usr/share/fonts/dejavu/DejaVuSans.ttf'):
        try:
            return ImageFont.truetype(f, size)
        except OSError:
            pass
    return ImageFont.load_default()


F, FT = font(15), font(22)
LABEL_W, CAP_H, PAD = 150, 24, 6
built = []
for r in rows:
    label, items = r[0], r[1:]
    cells = []
    for k in range(0, len(items), 2):
        im = Image.open(items[k]).convert('RGB')
        im = im.resize((W, round(im.height * W / im.width)), Image.LANCZOS)
        cells.append((im, items[k + 1] if k + 1 < len(items) else ''))
    built.append((label, cells, max(c[0].height for c in cells)))
cols = max(len(b[1]) for b in built)
TW = LABEL_W + cols * (W + PAD) + PAD
TH = 44 + sum(h + CAP_H + PAD for _, _, h in built) + PAD
board = Image.new('RGB', (TW, TH), (24, 22, 20))
d = ImageDraw.Draw(board)
d.text((PAD * 2, 10), title, fill=(235, 230, 220), font=FT)
y = 44
for label, cells, h in built:
    d.text((PAD * 2, y + h // 2 - 8), label, fill=(220, 215, 200), font=F)
    for i, (im, cap) in enumerate(cells):
        x = LABEL_W + i * (W + PAD)
        board.paste(im, (x, y))
        d.text((x + 4, y + h + 3), cap, fill=(200, 195, 185), font=F)
    y += h + CAP_H + PAD
board.save(out, quality=86)
print(out, board.size)
