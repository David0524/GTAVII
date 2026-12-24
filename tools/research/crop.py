"""Enlarged view of single 1980s photographs, side by side (stays in data/raw/research, never committed).
  python3 tools/research/crop.py 859 69 73 75"""
import sys, os
from PIL import Image
root = os.path.join(os.path.dirname(__file__), '../../data/raw/research/photos', sys.argv[1])
ims = [Image.open(f'{root}/{l}_1980s.jpg').convert('RGB') for l in sys.argv[2:]]
ims = [i.crop((0, 0, i.width, 390)).resize((i.width * 5 // 2, 975), Image.LANCZOS) for i in ims]
im = Image.new('RGB', (sum(i.width + 8 for i in ims), 975), 'white'); x = 0
for i in ims: im.paste(i, (x, 0)); x += i.width + 8
out = f'{root}/crop_{"_".join(sys.argv[2:])}.png'; im.save(out); print(out, im.size)
