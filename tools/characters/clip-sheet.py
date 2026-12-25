"""Draws clip-sheet.ts's figures: a row per clip and view (from its left side, from the front). Left limbs red, right limbs blue."""
import json, sys
from PIL import Image, ImageDraw
d = json.load(open(sys.argv[1])); S = 105; W, H = 190, 210; rows = [(c, v) for c in d['sheet'] for v in ('side', 'front')]
n = len(d['sheet'][0]['frames']); im = Image.new('RGB', (n * W, len(rows) * H), '#f4f1ea'); g = ImageDraw.Draw(im); nj = len(d['parents'])
for r, (c, v) in enumerate(rows):
    for k, P in enumerate(c['frames']):
        ox, oy = k * W + W // 2, (r + 1) * H - 14
        pt = (lambda p: (ox + p[2] * S, oy - p[1] * S)) if v == 'side' else (lambda p: (ox + p[0] * S, oy - p[1] * S))
        g.line([(k * W + 6, oy), ((k + 1) * W - 6, oy)], fill='#999')
        for j in range(nj):
            a = d['parents'][j]; nm = d['names'][j]
            if a <= 0 or nm in ('jaw', 'eye_l', 'eye_r'): continue
            g.line([pt(P[a]), pt(P[j])], fill='#c0392b' if nm.endswith('_l') else '#2456a6' if nm.endswith('_r') else '#222', width=1 if any(f in nm for f in ('thumb', 'index', 'middle', 'ring', 'pinky')) else 4)
        h, t, nose = P[d['names'].index('Head')], P[nj], P[nj + 1]; g.line([pt(h), pt(t)], fill='#222', width=9); g.line([pt([(h[i] + t[i]) / 2 for i in range(3)]), pt(nose)], fill='#222', width=3)
        g.text((k * W + 6, r * H + 4), f"{c['name']} {v}" if k == 0 else f"{c['duration'] * k / max(1, n - 1):.2f}s", fill='#444')
im.save(sys.argv[2])
