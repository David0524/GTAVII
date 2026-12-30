"""Before/after board: python3 tools/exteriors/herald_board.py <out.jpg> <title> <caption> <name:label> ...   (names in shots/exteriors/herald/before|after)"""
import sys
from PIL import Image, ImageDraw, ImageFont
out, title, cap, *rows = sys.argv[1:]; D = 'shots/exteriors/herald/'; W, H, P, T = 960, 540, 10, 34
f = lambda s, b=False: ImageFont.truetype(f"/usr/share/fonts/truetype/liberation/LiberationSans-{'Bold' if b else 'Regular'}.ttf", s)
im = Image.new('RGB', (2 * W + 3 * P, 96 + len(rows) * (H + T + P)), (22, 22, 22)); d = ImageDraw.Draw(im)
d.text((P, 10), title, (240, 240, 240), f(30, True)); d.text((P, 54), cap, (190, 190, 190), f(19))
for i, r in enumerate(rows):
    name, label = r.split(':', 1); y = 92 + i * (H + T + P)
    for j, k in enumerate(('before', 'after')):
        x = P + j * (W + P); d.text((x, y + 6), f"{'Today' if j == 0 else 'New'}: {label}", (225, 225, 225), f(20))
        try: im.paste(Image.open(f'{D}{k}/{name}.jpg').convert('RGB').resize((W, H), Image.LANCZOS), (x, y + T))
        except FileNotFoundError: d.text((x + 20, y + T + 20), 'not shot', (200, 90, 90), f(24))
im.save(out, quality=88); print(out, im.size)
