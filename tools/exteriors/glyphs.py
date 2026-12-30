"""Block letters as triangles for standing sign letters (src/world/exteriors/glyphs.ts): Liberation Sans Bold capitals (SIL OFL 1.1),
curves flattened. Units: cap height = 1000.  python3 tools/exteriors/glyphs.py | npx tsx tools/exteriors/glyphs.ts
Another face: glyphs.py <font.ttf> <characters> | npx tsx tools/exteriors/glyphs.ts <out.ts> <EXPORT_NAME> <font credit>"""
import json, sys
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
A = sys.argv[1:]; f = TTFont(A[0] if A else '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'); gs = f.getGlyphSet(); cm = f.getBestCmap()
cap = getattr(f['OS/2'], 'sCapHeight', 0) or (1493 if A else 1409); K = 1000 / cap; out = {}
for ch in (A[1] if A else "ABCDEFGHIJKLMNOPQRSTUVWXYZ·&'"):
    pen = DecomposingRecordingPen(gs); gs[cm[ord(ch)]].draw(pen); cs, c, p = [], [], (0, 0)
    for op, a in pen.value:
        if op == 'moveTo': c = [a[0]]; p = a[0]
        elif op == 'lineTo': c.append(a[0]); p = a[0]
        elif op == 'qCurveTo':
            pts = list(a); on = []
            for i, q in enumerate(pts[:-1]):
                e = pts[-1] if i == len(pts) - 2 else ((q[0] + pts[i + 1][0]) / 2, (q[1] + pts[i + 1][1]) / 2); on.append((q, e))
            if len(pts) == 1: c.append(pts[0]); p = pts[0]
            for q, e in on:
                for t in (0.5, 1): c.append(tuple((1 - t) ** 2 * p[j] + 2 * t * (1 - t) * q[j] + t * t * e[j] for j in (0, 1)))
                p = e
        elif op in ('closePath', 'endPath'):
            c = [(round(x * K), round(y * K)) for x, y in c]; c = [q for i, q in enumerate(c) if q != c[i - 1]]; cs.append(c)
    out[ch] = {'w': round(gs[cm[ord(ch)]].width * K), 'c': cs}
json.dump(out, sys.stdout)
