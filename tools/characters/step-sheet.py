"""Twelve pictures of one full stride for each walker of the side film, the pavement held still: python3 step-sheet.py <frames dir> <phases.json> <out.jpg> <title:speed,...>
The camera goes along with the walker, so the pavement slides by: the red mark is one spot of it, 0.3 m ahead of the hips as the stride begins. A foot that holds stays on it.
phases.json: [[walk, lap, phase], ...], 90 frames a person, 30 a second; the camera 4 m to the side, 34 degrees high, as in the side film."""
import json, sys
from PIL import Image, ImageDraw
D, P = sys.argv[1], json.load(open(sys.argv[2])); T = [t.rsplit(':', 1) for t in sys.argv[4].split(',')]; PX = 540 / (2 * 4.05 * 0.3057); W, H = 230, 420; rows = len(P) // 90; S = Image.new('RGB', (W * 12, (H + 24) * rows), '#fff'); d = ImageDraw.Draw(S)
for r in range(rows):
    q = P[r * 90:r * 90 + 90]; t = [i for i in range(1, 90) if q[i][2] < q[i - 1][2]]; a, b = (t[0], t[1]) if len(t) > 1 else (0, 40)
    d.text((6, r * (H + 24) + 3), T[r][0] + f': {q[0][0]}, {T[r][1]} m/s' + f'   one stride, {(b - a) / 30:.2f} s', fill='#222', font_size=16)
    for k in range(12):
        i = a + round((b - a) * k / 12); im = Image.open(f'{D}/{r * 90 + i:04d}.jpg').convert('RGB').crop((365, 100, 365 + W, 100 + H)); e = ImageDraw.Draw(im); x = 480 - 0.3 * PX + float(T[r][1]) * (i - a) / 30 * PX - 365; e.line([(x, 388), (x, 412)], fill='#e00000', width=3); S.paste(im, (k * W, r * (H + 24) + 24))
S.save(sys.argv[3], quality=88)
