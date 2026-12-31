"""One labelled board from tools/weather/shots.ts output. The pictures are only scaled, never retouched.
   python3 tools/weather/board.py <out.jpg> <columns> <dir/name=label> ...   (draws and passes come from each picture's .json)"""
import json, os, sys
from PIL import Image, ImageDraw, ImageFont
out, cols, items = sys.argv[1], int(sys.argv[2]), [a.split('=', 1) for a in sys.argv[3:]]
W, H, B = 960, 540, 44
try: font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 20)
except OSError: font = ImageFont.load_default(20)
rows = (len(items) + cols - 1) // cols
im = Image.new('RGB', (W * cols, (H + B) * rows), (18, 18, 18)); d = ImageDraw.Draw(im)
for k, (p, label) in enumerate(items):
    x, y = (k % cols) * W, (k // cols) * (H + B)
    f = next((p + e for e in ('.jpg', '.png') if os.path.exists(p + e)), None)
    j = json.load(open(p + '.json')) if os.path.exists(p + '.json') else {}
    if f: im.paste(Image.open(f).convert('RGB').resize((W, H), Image.LANCZOS), (x, y + B))
    d.text((x + 10, y + 10), f"{label}   ·   {j.get('draws', '?')} draws, {j.get('passes', '?')} passes", font=font, fill=(235, 235, 235))
os.makedirs(os.path.dirname(out) or '.', exist_ok=True); im.save(out, quality=90); print(out, im.size)
