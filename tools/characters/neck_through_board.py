# Board 157 panels: the stitch gate's "our skin in the head's band" pixels located per head (tools/characters/neck-backfaces.ts --keep <dir>).
# python3 neck_through_board.py <keep dir> <id,id,...> <out.png>
# per head: full head+neck crop (plain frame), the gate's "through" pixels circled; classified by where the column's lowest head
# pixel sits against the head mask's height (neck band = lowest 22%)
import sys, json, numpy as np
from PIL import Image, ImageDraw, ImageFont
K, ids, out = sys.argv[1], sys.argv[2].split(','), sys.argv[3]
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 22)
FB = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 26)
PW, PH = 600, 1200; panels = []; summary = {}
for hid in ids:
    a = np.asarray(Image.open(f'{K}/{hid}.png').convert('RGB')).astype(int); h, w, _ = a.shape
    r, g, b = a[..., 0], a[..., 1], a[..., 2]; m = np.maximum(r, b)
    head = (m > 45) & (g < 0.3 * m) & (b > 0.55 * r)
    span2 = round(12 * w / 900); pts = []
    rows = np.nonzero(head.any(1))[0]; ht, hb = rows.min(), rows.max(); cols = np.nonzero(head.any(0))[0]
    for x in range(w):
        c = np.nonzero(head[:, x])[0]
        if not len(c): continue
        yb = c.max()
        if yb < span2 + 2: continue
        for y in range(yb - 1, yb - span2, -1):
            if head[y, x]: continue
            if head[max(0, yb - span2 - 4):y, x].any(): pts.append((x, y, yb))
    neck = [p for p in pts if p[2] >= hb - 0.22 * (hb - ht)]
    summary[hid] = {'gate': len(pts), 'neckBand': len(neck), 'elsewhere': len(pts) - len(neck)}
    pl = Image.open(f'{K}/{hid}_p.png').convert('RGB'); d = ImageDraw.Draw(pl)
    for (x, y, yb) in pts:
        col = (255, 0, 255) if (x, y, yb) in neck else (0, 220, 255)
        d.ellipse((x - 6, y - 6, x + 6, y + 6), outline=col, width=2)
    x0, x1 = max(0, cols.min() - 60), min(w, cols.max() + 60); y0 = max(0, ht - 20); y1 = min(h, hb + 160)
    cr = pl.crop((x0, y0, x1, y1)); s = min(PW / cr.width, (PH - 80) / cr.height); cr = cr.resize((int(cr.width * s), int(cr.height * s)))
    p = Image.new('RGB', (PW, PH), (20, 20, 20)); p.paste(cr, ((PW - cr.width) // 2, 80)); dd = ImageDraw.Draw(p)
    dd.text((10, 8), hid.replace('_', ' '), font=FB, fill=(255, 220, 140))
    dd.text((10, 44), f"gate {len(pts)} px: neck band {len(neck)} (magenta), elsewhere {len(pts) - len(neck)} (cyan)", font=F, fill=(220, 220, 220))
    panels.append(p)
B = Image.new('RGB', (PW * len(panels), PH)); [B.paste(p, (i * PW, 0)) for i, p in enumerate(panels)]
B.save(out); print(json.dumps(summary))
