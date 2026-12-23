"""Renders a rows module (rows_cine.py) straight to JPEG pages: four rows a page, the frame large on the left, the group,
title, note and the vs GTA V / VI / RDR2 note on the right.
  SHOTS=/path/to/shots python3 tools/ui/board/cine_board.py [rows_cine] [docs/research/cine/board_cine]
Rows name a shot under shots/ (<name>_desktop.png; lab shots without a slash live in shots/ui/)."""
import importlib, os, re, sys, textwrap, glob
from PIL import Image, ImageDraw, ImageFont
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.abspath(os.path.join(here, '../../..'))
sys.path.insert(0, here)
mod = importlib.import_module(sys.argv[1] if len(sys.argv) > 1 else 'rows_cine')
out = os.path.join(root, sys.argv[2] if len(sys.argv) > 2 else 'docs/research/cine/board_cine')
shots = os.environ.get('SHOTS', os.path.join(root, 'shots'))
F = '/usr/share/fonts/truetype/liberation/LiberationSans-'
f_t, f_g, f_h, f_n = (ImageFont.truetype(F + w, s) for w, s in (('Bold.ttf', 34), ('Bold.ttf', 17), ('Bold.ttf', 25), ('Regular.ttf', 19)))
plain = lambda h: re.sub(r'<[^>]+>', '', h).replace('&amp;', '&')
W, pad, img_w = 2400, 32, 1440; img_h = img_w * 9 // 16; per = 4
rows = mod.ROWS
for old in glob.glob(out + '_*.jpg'): os.remove(old)
for pg in range(0, len(rows), per):
    chunk = rows[pg:pg + per]
    page = Image.new('RGB', (W, 110 + len(chunk) * (img_h + pad)), (18, 18, 18)); d = ImageDraw.Draw(page)
    d.text((pad, 34), f"{getattr(mod, 'TITLE', 'Board')}  ·  {pg // per + 1}/{(len(rows) + per - 1) // per}", font=f_t, fill=(240, 240, 240))
    for i, (name, group, title, note, ref) in enumerate(chunk):
        y = 100 + i * (img_h + pad)
        src = os.path.join(shots, f'{name}_desktop.png') if '/' in name else os.path.join(shots, 'ui', f'{name}_desktop.png')
        if not os.path.exists(src): src = src.replace('_desktop.png', '_phone.png')
        if os.path.exists(src):
            im = Image.open(src).convert('RGB'); im = im.resize((img_w, int(im.height * img_w / im.width)))
            page.paste(im.crop((0, 0, img_w, min(img_h, im.height))), (pad, y))
        else: d.text((pad, y + 20), f'missing {name}', font=f_n, fill=(200, 90, 80))
        x = pad * 2 + img_w; d.text((x, y), group.upper(), font=f_g, fill=(240, 194, 58)); d.text((x, y + 28), title, font=f_h, fill=(245, 245, 245))
        yy = y + 70
        for line in textwrap.wrap(plain(note), 70): d.text((x, yy), line, font=f_n, fill=(215, 215, 215)); yy += 26
        if ref:
            yy += 12; d.text((x, yy), 'vs GTA V / VI / RDR2', font=f_g, fill=(240, 194, 58)); yy += 26
            for line in textwrap.wrap(plain(ref), 70): d.text((x, yy), line, font=f_n, fill=(190, 190, 190)); yy += 26
    page.save(f'{out}_{pg // per + 1:02d}.jpg', quality=80)
print((len(rows) + per - 1) // per, 'pages')
