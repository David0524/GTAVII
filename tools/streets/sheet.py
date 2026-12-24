"""A contact sheet: python3 -I sheet.py out.jpg columns tile_width picture[=label] ..."""
import sys
from PIL import Image, ImageDraw, ImageFont
out, cols, tw, items = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4:]
ims = [(Image.open(i.split('=')[0]).convert('RGB'), i.split('=')[1] if '=' in i else '') for i in items]
th = round(tw * ims[0][0].height / ims[0][0].width); rows = -(-len(ims) // cols); W = Image.new('RGB', (cols * tw + (cols - 1) * 6, rows * (th + 28)), (18, 18, 18)); d = ImageDraw.Draw(W); f = ImageFont.load_default(17)
for k, (im, l) in enumerate(ims):
    x, y = k % cols * (tw + 6), k // cols * (th + 28); W.paste(im.resize((tw, th), Image.LANCZOS), (x, y + 24)); d.text((x + 6, y + 2), l, fill=(230, 230, 230), font=f)
W.save(out, quality=88)
