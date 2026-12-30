"""Lays survey pictures out as a board with captions: python3 -I tools/exteriors/tenderloin_board.py out.jpg "title" columns file=caption [file=caption …]"""
import sys
from PIL import Image, ImageDraw, ImageFont
out, title, cols, items = sys.argv[1], sys.argv[2], int(sys.argv[3]), [a.split('=', 1) for a in sys.argv[4:]]
W, H, C = 960, 540, 34
def font(n):
    for p in ('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf'):
        try: return ImageFont.truetype(p, n)
        except OSError: pass
    return ImageFont.load_default(n)
rows = -(-len(items) // cols); im = Image.new('RGB', (cols * W, 50 + rows * (H + C)), (18, 18, 18)); d = ImageDraw.Draw(im); d.text((14, 12), title, fill=(240, 240, 240), font=font(24))
for i, (f, cap) in enumerate(items):
    x, y = (i % cols) * W, 50 + (i // cols) * (H + C); im.paste(Image.open(f).convert('RGB').resize((W - 6, H), Image.LANCZOS), (x + 3, y)); d.text((x + 12, y + H + 6), cap, fill=(215, 215, 215), font=font(18))
im.save(out, quality=88); print(out, im.size)
