"""Compose a board: rows = times, columns = HIGH | ULTRA, with a caption bar per tile; optional reference row. argv: out title tiles_json [ref_path ref_caption]"""
import sys, json
from PIL import Image, ImageDraw, ImageFont
out, title, tiles = sys.argv[1], sys.argv[2], json.loads(sys.argv[3])
ims = [Image.open(t['file']).convert('RGB') for t in tiles]
w, h = ims[0].size; cap = 26; head = 34; cols = int(__import__('os').environ.get('BOARD_COLS', '2')); rows = (len(ims) + cols - 1) // cols
ref = None
if len(sys.argv) > 5:
    r = Image.open(sys.argv[4]).convert('RGB'); k = min(w / r.width, h / r.height); ref = (r.resize((int(r.width * k), int(r.height * k)), Image.LANCZOS), sys.argv[5])
    tiles = tiles + [{'file': None, 'label': ref[1]}]; ims = ims + [ref[0]]; rows = (len(ims) + cols - 1) // cols
S = Image.new('RGB', (cols * w + (cols - 1) * 6, head + rows * (h + cap) + (rows - 1) * 6), (18, 18, 18))
d = ImageDraw.Draw(S)
try: f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 16); fb = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 18)
except OSError: f = fb = ImageFont.load_default()
d.text((10, 8), title, fill=(240, 220, 160), font=fb)
for k, (im, t) in enumerate(zip(ims, tiles)):
    x, y = (k % cols) * (w + 6), head + (k // cols) * (h + cap + 6)
    S.paste(im, (x, y)); d.text((x + 8, y + h + 4), t['label'], fill=(230, 230, 230), font=f)
S.save(out, quality=88)
print('composed', out, S.size)
