"""The tall lofts' steps from the laser grid, as nested boxes: docs/exteriors/garment_massing.json (herald_massing.json's part format).
  python3 tools/exteriors/garment_setbacks.py <folder: lid/dsm.npz, joined.json, rank.txt> [min height 60]
For every level the largest box of roof at least that high is found by trimming the footprint's box side by side; levels whose box does not change
are one tier. Each tier's ring is that box clipped to the building's real outline."""
import json, re, sys, numpy as np
from PIL import Image, ImageDraw
S = sys.argv[1].rstrip('/') + '/'; HMIN = float(sys.argv[2]) if len(sys.argv) > 2 else 60; ST = 3.7
d = np.load(S + 'lid/dsm.npz'); top, low, X0, Z0 = d['top'], d['low'], int(d['X0']), int(d['Z0']); H, W = top.shape
B = {}; [B.setdefault(b['id'], b) for b in json.load(open(S + 'joined.json')) if b['mh'] < 3]
def mask(w):
    im = Image.new('L', (W, H)); ImageDraw.Draw(im).polygon([(w[i] - X0, w[i + 1] - Z0) for i in range(0, len(w), 2)], fill=255); return np.asarray(im) > 0
allb = np.zeros((H, W), bool)
for b in B.values(): allb |= mask(b['w'])
def clip(p, box):
    """a ring clipped to x0, x1, z0, z1"""
    for ax, v, keep in ((0, box[0], 1), (0, box[1], -1), (1, box[2], 1), (1, box[3], -1)):
        q = []
        for k in range(len(p)):
            a, b = p[k - 1], p[k]; ia, ib = (a[ax] - v) * keep >= -1e-6, (b[ax] - v) * keep >= -1e-6
            if ia != ib: t = (v - a[ax]) / (b[ax] - a[ax]); q.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
            if ib: q.append(b)
        p = q
    out = []
    for v in p:
        v = (round(float(v[0]), 2), round(float(v[1]), 2))
        if not out or abs(v[0] - out[-1][0]) + abs(v[1] - out[-1][1]) > 0.05: out.append(v)
    return out
def trim(m, ins, need=0.6):
    """the box of m whose four edge rows are each mostly roof; None when it vanishes"""
    a, b, c, e = 0, m.shape[1], 0, m.shape[0]
    while b - a > 3 and e - c > 3:
        q = [(m[s] & ins[s]).sum() / ins[s].sum() if ins[s].sum() > 2 else 0 for s in (np.s_[c:e, a], np.s_[c:e, b - 1], np.s_[c, a:b], np.s_[e - 1, a:b])]; i = int(np.argmin(q))
        if q[i] >= need: return a, b, c, e
        if i == 0: a += 1
        elif i == 1: b -= 1
        elif i == 2: c += 1
        else: e -= 1
    return None
ids = [int(l.split()[0]) for l in open(S + 'rank.txt') if re.match(r'^\d+ [0-9.]+%', l)]; out, skip, before, after = [], [], [], []
for i in ids:
    b = B[i]; w = b['w']
    if b['h'] < HMIN or not (-1386 < (b['box'][2] + b['box'][3]) / 2 < -993): continue
    xs, zs = w[::2], w[1::2]; x0, x1, z0, z1 = min(xs), max(xs), min(zs), max(zs)
    c0, c1, r0, r1 = round(x0) - X0, round(x1) - X0, round(z0) - Z0, round(z1) - Z0
    ring = np.zeros((H, W), bool); ring[max(0, r0 - 9):r1 + 9, max(0, c0 - 9):c1 + 9] = 1; ring &= ~allb & (low < 1e8)
    if ring.sum() < 8: skip.append((i, 'no ground')); continue
    if min(c0, r0) < 0 or c1 > W or r1 > H or min(c1 - c0, r1 - r0) < 5: skip.append((i, 'thin')); continue
    ins = mask(w)[r0:r1, c0:c1]; h = top[r0:r1, c0:c1] - np.percentile(low[ring], 10); ok = (h > -100) & ins
    if ok.sum() < 0.8 * ins.sum(): skip.append((i, 'no data')); continue
    h = np.where(ok, h, np.median(h[ok])); full = (0, h.shape[1], 0, h.shape[0]); tiers = []; hi = float(np.percentile(h[ins], 99))
    for t in np.arange(8, hi + 1, 1.0):
        q = trim(h >= t, ins)
        if q is None: break
        q = tuple(f if abs(f - v) < 2 else v for f, v in zip(full, q)) # an edge cell half outside the wall is no setback
        if tiers and max(abs(p - v) for p, v in zip(tiers[-1][0], q)) < 2: tiers[-1][1] = float(t)
        elif tiers and t - tiers[-1][1] < 2.5: tiers[-1][0] = q if t - tiers[-1][2] < 6 else tiers[-1][0]; tiers.append([q, float(t), float(t)]) if t - tiers[-1][2] >= 6 else None
        else: tiers.append([q, float(t), float(t)])
    while len(tiers) > 6: # the two most alike become one
        k = min(range(len(tiers) - 1), key=lambda n: sum(abs(p - v) for p, v in zip(tiers[n][0], tiers[n + 1][0])) * (tiers[n + 1][1] - tiers[n][1])); tiers[k] = [tiers[k][0], tiers[k + 1][1], tiers[k][2]]; tiers.pop(k + 1)
    # the first box is the footprint itself; what a low rear yard leaves out stays low
    parts, bot = [], 0.0; m2 = np.zeros_like(h)
    if not tiers: skip.append((i, 'no box')); continue
    if tiers[0][0] != full: # a low yard or wing outside the first box
        o = ins.copy(); q = tiers[0][0]; o[q[2]:q[3], q[0]:q[1]] = 0; tiers.insert(0, [full, max(4.5, float(np.percentile(h[o], 50))) if o.sum() else 4.5, 0.0])
    for q, t, _ in tiers:
        if t - bot < 2: continue
        inner = np.zeros_like(h, bool); inner[q[2]:q[3], q[0]:q[1]] = 1
        X = [x0 if q[0] == 0 else x0 + q[0], x1 if q[1] == full[1] else x0 + q[1], z0 if q[2] == 0 else z0 + q[2], z1 if q[3] == full[3] else z0 + q[3]]
        ring2 = clip(list(zip(xs, zs)), X)
        if len(ring2) < 3: continue
        parts.append(dict(bottom=round(bot, 1), top=round(float(t), 1), ring=[list(v) for v in ring2] + [list(ring2[0])])); m2[inner] = t; bot = t
    e0, e1 = np.abs(h - b['h'])[ins], np.abs(h - m2)[ins]; before.append(np.median(e0)); after.append(np.median(e1))
    if after[-1] >= before[-1]: before.pop(); after.pop(); skip.append((i, 'no better than one block')); continue
    out.append(dict(building=i, address=(b['p'] or {}).get('a', ''), was=b['h'], now=f"one block, {b['h']} m", certainty='measured', medianErrorBefore=round(float(before[-1]), 1), medianErrorAfter=round(float(after[-1]), 1), parts=parts))
# not measured: the invented stand-in behind the Hotel Arden becomes its five-floor rear wing, 2 m short of the low roof next door (M8's chase; narrative, Dec 24)
W522 = [[-933.0, -1297.78], [-927.06, -1297.78], [-926.8, -1283.11], [-910.11, -1283.11], [-910.06, -1267.51], [-923.82, -1267.51], [-923.82, -1264.38], [-933.0, -1264.38], [-933.0, -1297.78]]
out.append(dict(building=522, address="the Arden's rear wing, W 39th", was=B[522]['h'], now='one block, 25.7 m, up against the building to the west', certainty='invented', built='garment/arden.ts', medianErrorBefore=0, medianErrorAfter=0, parts=[dict(bottom=0.0, top=19.0, ring=W522)]))
json.dump(dict(note="The Garment District's stepped lofts, which the game draws as one block each. Fields as in herald_massing.json: 'top' and 'bottom' in metres over the street, rings closed, world x, z. Each part starts on the roof below it; the first one keeps the building's id. Rebuild with tools/exteriors/garment_setbacks.py.", source='USGS laser survey NY_NewYorkCity, highest return per 1 m cell; a recent survey, not 1974', buildings=out), open('docs/exteriors/garment_massing.json', 'w'), indent=None, separators=(',', ':'))
print(len(out), 'buildings; median error before', round(float(np.mean(before)), 1), 'after', round(float(np.mean(after)), 1), '; worst after', sorted(((round(float(a), 1), o['building']) for a, o in zip(after, out)), reverse=True)[:8]); print('left out', skip)
for o in out[:12]: print(o['building'], o['address'], o['was'], '|', '  '.join(f"{p['bottom']:.0f}-{p['top']:.0f}: {max(v[0] for v in p['ring'])-min(v[0] for v in p['ring']):.0f}x{max(v[1] for v in p['ring'])-min(v[1] for v in p['ring']):.0f}" for p in o['parts']))
