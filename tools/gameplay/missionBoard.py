#!/usr/bin/env python3
"""A mission run's pictures on one sheet. missionBoard.py <run folder> <out.jpg> <headline>"""
import sys, glob, os
from PIL import Image, ImageDraw, ImageFont
src, out, head = sys.argv[1:4]
fs = [f for f in sorted(glob.glob(os.path.join(src, '[0-9]*.jpg'))) if max(Image.open(f).convert('L').resize((32, 18)).getdata()) > 20]  # black frames (a fade) left out
W, H, B, C = 640, 360, 22, 3
f = ImageFont.load_default(13)
im = Image.new('RGB', (W * C, 34 + (H + B) * ((len(fs) + C - 1) // C)), (18, 18, 18)); d = ImageDraw.Draw(im)
d.text((8, 9), head, fill=(255, 210, 90), font=ImageFont.load_default(16))
for i, p in enumerate(fs):
    x, y = i % C * W, 34 + i // C * (H + B)
    im.paste(Image.open(p).convert('RGB').resize((W, H)), (x, y + B)); d.text((x + 5, y + 4), os.path.basename(p)[:-4], fill='white', font=f)
os.makedirs(os.path.dirname(out) or '.', exist_ok=True); im.save(out, quality=80); print(out, len(fs), 'pictures', os.path.getsize(out) // 1024, 'KB')
