"""One sheet from game pictures: python3 tools/exteriors/fifth_board.py out.jpg "title" columns picture.jpg="caption" ...  (pictures as shot, only scaled)"""
import sys
from PIL import Image, ImageDraw, ImageFont
out, title, cols = sys.argv[1], sys.argv[2], int(sys.argv[3]); cells = [a.split('=', 1) for a in sys.argv[4:]]
W, H, G, C = 1280, 720, 16, 44; rows = -(-len(cells) // cols); im = Image.new('RGB', (cols * W + (cols + 1) * G, 80 + rows * (H + C + G) + G), (24, 24, 26)); d = ImageDraw.Draw(im); f = lambda s: ImageFont.load_default(size=s)
d.text((G, 20), title, fill=(240, 238, 230), font=f(38))
for i, (p, c) in enumerate(cells):
    x, y = G + (i % cols) * (W + G), 80 + (i // cols) * (H + C + G); im.paste(Image.open(p).convert('RGB').resize((W, H), Image.LANCZOS), (x, y)); d.text((x + 4, y + H + 8), c, fill=(215, 213, 205), font=f(24))
im.save(out, quality=86); print(out, im.size)
