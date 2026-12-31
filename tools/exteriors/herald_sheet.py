"""A sheet of new pictures, two across: python3 tools/exteriors/herald_sheet.py <out.jpg> <title> <caption> <name:label> ...   (names in shots/exteriors/herald/after)"""
import sys
from PIL import Image, ImageDraw, ImageFont
out, title, cap, *cells = sys.argv[1:]; D = 'shots/exteriors/herald/after/'; W, H, P, T = 960, 540, 10, 34
f = lambda s, b=False: ImageFont.truetype(f"/usr/share/fonts/truetype/liberation/LiberationSans-{'Bold' if b else 'Regular'}.ttf", s)
im = Image.new('RGB', (2 * W + 3 * P, 96 + ((len(cells) + 1) // 2) * (H + T + P)), (22, 22, 22)); d = ImageDraw.Draw(im)
d.text((P, 10), title, (240, 240, 240), f(30, True)); d.text((P, 54), cap, (190, 190, 190), f(19))
for i, c in enumerate(cells):
    name, label = c.split(':', 1); x, y = P + (i % 2) * (W + P), 92 + (i // 2) * (H + T + P); d.text((x, y + 6), label, (225, 225, 225), f(20))
    im.paste(Image.open(f'{D}{name}').convert('RGB').resize((W, H), Image.LANCZOS), (x, y + T))
im.save(out, quality=88); print(out, im.size)
