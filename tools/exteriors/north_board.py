"""Before/after board: python3 -I tools/exteriors/north_board.py out.jpg "caption=path" ...   two pictures a row, captions burnt in"""
import sys
from PIL import Image, ImageDraw, ImageFont
W, H, B = 960, 540, 30; items = [a.split('=', 1) for a in sys.argv[2:]]; f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 17)
out = Image.new('RGB', (W * 2, (H + B) * ((len(items) + 1) // 2)), (18, 18, 18)); d = ImageDraw.Draw(out)
for i, (c, p) in enumerate(items): x, y = (i % 2) * W, (i // 2) * (H + B); out.paste(Image.open(p).resize((W, H), Image.LANCZOS), (x, y + B)); d.text((x + 8, y + 5), c, font=f, fill=(235, 235, 235))
out.save(sys.argv[1], quality=86)
