"""A mission's pictures on one sheet, numbered, for looking at one by one.  python3 contactSheet.py <run dir> <mission number> <out.jpg>"""
import json, sys, os
from PIL import Image, ImageDraw
run, num, out = sys.argv[1], sys.argv[2], sys.argv[3]
files = sorted(f for f in os.listdir(run) if f.endswith('.jpg') and f.split('_')[1] == f'M{num}')
cols, w, h = 3, 640, 360
sheet = Image.new('RGB', (cols * w, ((len(files) + cols - 1) // cols) * (h + 22)), 'white')
d = ImageDraw.Draw(sheet)
for i, f in enumerate(files):
    x, y = (i % cols) * w, (i // cols) * (h + 22)
    sheet.paste(Image.open(os.path.join(run, f)).resize((w, h)), (x, y + 22)); d.text((x + 4, y + 5), f[:-4][:95], fill='black')
sheet.save(out, quality=80); print(len(files), 'pictures', sheet.size)
