"""Subway stair graffiti and signs (1024x1024 RGBA, 4x4 cells of 256) for a 1974 BMT 23rd St (Broadway) stair, drawn as decals on
glazed white tile. Cells (index = row*4 + col):
  0 big red spray piece  1 black marker tag  2 blue paint-marker tag  3 silver-outline bubble letters   (all drawn as jittered STROKES)
  4 torn poster in a metal frame  5 green enamel "BMT / TO TRAINS" sign  6 red enamel no-smoking/no-spitting sign  7 scuffed EXIT arrow
  8-11 and 12-15: two 1024x256 horizontal "tag wall" bands (row 2 and row 3), each spanning its whole row, seamless left/right.
Tags are built from rough hand-written letter skeletons (polylines -> Catmull-Rom), with pressure-varied width, round ends, wandering
baseline, overspray halos, drips and blobs. Invented names only (no real writers, brands, profanity or phone numbers).
Cells 0-7 keep a 6 px empty margin (mip bleed); the bands keep 6 px empty at top and bottom and wrap in x.
  python3 -I tools/exteriors/subwaygraf.py -> public/textures/exteriors/signs/subwaygraf.png"""
import os, math, random, base64, zlib, struct
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
FD = '/usr/share/fonts/truetype/dejavu/'; FL = '/usr/share/fonts/truetype/liberation/'; FF = '/usr/share/fonts/truetype/freefont/'
rnd = random.Random(1974)   # used only by the unchanged sign cells 4-7 (state restored below so they stay byte-identical)
M = 6
def font(p, s): return ImageFont.truetype(p, s)
def fit(text, p, w, s):
    while s > 10 and font(p, s).getbbox(text)[2] > w: s -= 2
    return font(p, s)
def glyphs(text, f, x, y, jit, rotj, track=0.0):
    out = []
    for ch in text:
        out.append((ch, x + rnd.uniform(-jit, jit), y + rnd.uniform(-jit, jit), rnd.uniform(-rotj, rotj)))
        x += f.getlength(ch) * (1 + track)
    return out
def render(items, f, skew, col, sw=0, scol=None):
    """letters one at a time, sheared and turned individually so the hand shows"""
    lay = Image.new('RGBA', (256, 256), (0, 0, 0, 0)); S = int(f.size * 2.2); o = S // 4
    for ch, x, y, r in items:
        t = Image.new('RGBA', (S, S), (0, 0, 0, 0))
        ImageDraw.Draw(t).text((o, o), ch, font=f, fill=col, stroke_width=sw, stroke_fill=scol or col)
        t = t.transform((S, S), Image.AFFINE, (1, skew, -skew * S / 2, 0, 1, 0), Image.BICUBIC).rotate(r, resample=Image.BICUBIC)
        lay.alpha_composite(t, (int(x - o), int(y - o))) if 0 <= x - o and 0 <= y - o and x - o + S <= 256 and y - o + S <= 256 else paste(lay, t, int(x - o), int(y - o))
    return lay
def paste(lay, t, x, y):
    big = Image.new('RGBA', (512, 512), (0, 0, 0, 0)); big.alpha_composite(t, (x + 128, y + 128)); lay.alpha_composite(big.crop((128, 128, 384, 384)))
def finish(lay, ang, blur, name):
    lay = lay.rotate(ang, resample=Image.BICUBIC).filter(ImageFilter.GaussianBlur(blur))
    a = lay.getchannel('A')
    m = Image.new('L', (256, 256), 0); ImageDraw.Draw(m).rectangle([M, M, 255 - M, 255 - M], fill=255)
    lay.putalpha(ImageChops.multiply(a, m))
    return lay
def drips(lay, col, n, lo, hi):
    a = lay.getchannel('A'); d = ImageDraw.Draw(lay); bb = a.getbbox()
    for x in range(bb[0] + 6, bb[2] - 6, 5):
        if rnd.random() < n:
            b = a.crop((x, 0, x + 1, 256)).getbbox()
            if not b: continue
            y0 = b[3] - 3; L = rnd.randint(lo, hi); w = rnd.choice([2, 3, 3])
            if y0 + L > 256 - M - 4: L = 256 - M - 4 - y0
            if L < 4: continue
            d.line([x, y0, x + rnd.choice([0, 0, 1]), y0 + L], fill=col, width=w); d.ellipse([x - w, y0 + L - w, x + w, y0 + L + w], fill=col)
def coverage(lay, thr=40): return sum(lay.getchannel('A').point(lambda v: 255 * (v > thr)).histogram()[255:]) / float(lay.size[0] * lay.size[1])

# ---------------------------------------------------------------- stroke engine for hand-made tags
SS = 2  # supersampling of every tag tile
def cr(pts):
    """Catmull-Rom spline through pts, sampled roughly every 3 px"""
    if len(pts) == 1: return list(pts)
    P = [pts[0]] + list(pts) + [pts[-1]]; out = []
    for i in range(1, len(P) - 2):
        a, b, c, e = P[i - 1], P[i], P[i + 1], P[i + 2]
        n = max(3, int(math.hypot(c[0] - b[0], c[1] - b[1]) / 3))
        for k in range(n):
            t = k / n
            out.append(tuple(0.5 * (2 * b[j] + (-a[j] + c[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - e[j]) * t * t + (-a[j] + 3 * b[j] - 3 * c[j] + e[j]) * t ** 3) for j in (0, 1)))
    out.append(tuple(pts[-1])); return out
def resample(line, step):
    out = [line[0]]; acc = 0.0
    for a, b in zip(line, line[1:]):
        d = math.hypot(b[0] - a[0], b[1] - a[1])
        if d == 0: continue
        pos = step - acc
        while pos <= d:
            out.append((a[0] + (b[0] - a[0]) * pos / d, a[1] + (b[1] - a[1]) * pos / d)); pos += step
        acc = d - (pos - step)
    if math.hypot(out[-1][0] - line[-1][0], out[-1][1] - line[-1][1]) > step * .3: out.append(line[-1])
    return out
class Wob:
    """smooth 1-D noise in [-1,1]: a few sines with random phase, t in 0..1"""
    def __init__(s, rng, k=3, lo=1.0, hi=6.0): s.p = [(rng.uniform(lo, hi) * 6.283, rng.uniform(0, 6.283), rng.uniform(.4, 1)) for _ in range(k)]; s.n = sum(p[2] for p in s.p)
    def __call__(s, t): return sum(a * math.sin(f * t + ph) for f, ph, a in s.p) / s.n
# rough skeletons, x 0..1 (left->right), y 0..1 (top->bottom); deliberately blocky and sloppy
SK = {
 'A': [[(0, 1), (.5, 0), (1, 1)], [(.2, .66), (.8, .62)]],
 'B': [[(0, 1), (0, 0), (.75, .08), (.78, .38), (0, .5)], [(0, .5), (.88, .6), (.9, .92), (0, 1)]],
 'C': [[(1, .15), (.6, 0), (.1, .2), (0, .6), (.2, .95), (.7, 1), (1, .85)]],
 'D': [[(0, 0), (0, 1)], [(0, 0), (.8, .1), (1, .5), (.8, .9), (0, 1)]],
 'E': [[(1, 0), (0, 0), (0, 1), (1, 1)], [(0, .5), (.7, .5)]],
 'F': [[(1, 0), (0, 0), (0, 1)], [(0, .5), (.7, .5)]],
 'G': [[(1, .15), (.6, 0), (.1, .2), (0, .6), (.2, .95), (.8, 1), (1, .6), (.55, .6)]],
 'H': [[(0, 0), (0, 1)], [(1, 0), (1, 1)], [(0, .5), (1, .5)]],
 'I': [[(.5, 0), (.5, 1)], [(.15, 0), (.85, 0)], [(.15, 1), (.85, 1)]],
 'J': [[(1, 0), (1, .8), (.7, 1), (.2, .9), (0, .7)]],
 'K': [[(0, 0), (0, 1)], [(1, 0), (0, .6)], [(.3, .5), (1, 1)]],
 'L': [[(0, 0), (0, 1), (.9, 1)]],
 'M': [[(0, 1), (0, 0), (.5, .6), (1, 0), (1, 1)]],
 'N': [[(0, 1), (0, 0), (1, 1), (1, 0)]],
 'O': [[(.5, 0), (.1, .2), (0, .6), (.3, 1), (.8, .95), (1, .5), (.85, .1), (.5, 0)]],
 'P': [[(0, 1), (0, 0), (.8, .05), (.9, .3), (0, .55)]],
 'Q': [[(.5, 0), (.1, .2), (0, .6), (.3, 1), (.8, .95), (1, .5), (.85, .1), (.5, 0)], [(.6, .7), (1, 1.12)]],
 'R': [[(0, 1), (0, 0), (.8, .05), (.9, .3), (0, .55)], [(.4, .55), (1, 1)]],
 'S': [[(1, .15), (.6, 0), (.1, .15), (.2, .45), (.8, .55), (.95, .85), (.5, 1), (0, .85)]],
 'T': [[(0, 0), (1, 0)], [(.5, 0), (.5, 1)]],
 'U': [[(0, 0), (.05, .7), (.4, 1), (.9, .8), (1, 0)]],
 'V': [[(0, 0), (.5, 1), (1, 0)]],
 'W': [[(0, 0), (.25, 1), (.5, .3), (.75, 1), (1, 0)]],
 'X': [[(0, 0), (1, 1)], [(1, 0), (0, 1)]],
 'Y': [[(0, 0), (.5, .5), (1, 0)], [(.5, .5), (.4, 1)]],
 'Z': [[(0, 0), (1, 0), (0, 1), (1, 1)]],
 '0': [[(.5, 0), (.1, .25), (.05, .7), (.4, 1), (.85, .75), (.9, .25), (.5, 0)]],
 '1': [[(.1, .25), (.6, 0), (.6, 1)]],
 '2': [[(0, .2), (.4, 0), (.9, .2), (.7, .55), (0, 1), (1, 1)]],
 '3': [[(0, .1), (.7, 0), (.8, .3), (.3, .5), (.9, .65), (.8, .95), (0, .95)]],
 '4': [[(.7, 1), (.7, 0), (0, .65), (1, .65)]],
 '5': [[(.9, 0), (.1, 0), (.05, .45), (.7, .4), (.95, .7), (.7, 1), (0, .9)]],
 '6': [[(.9, .05), (.3, .3), (0, .7), (.3, 1), (.9, .85), (.7, .5), (.1, .6)]],
 '7': [[(0, 0), (1, 0), (.4, 1)]],
 '8': [[(.5, .5), (.1, .3), (.5, 0), (.9, .3), (.5, .5), (0, .75), (.5, 1), (1, .75), (.5, .5)]],
 '9': [[(.9, .4), (.5, .5), (.1, .3), (.5, 0), (.9, .2), (.9, .5), (.6, 1), (.1, .95)]],
}
WF = {'I': .3, 'M': 1.0, 'W': 1.05, '1': .4, 'T': .75, 'L': .6, 'J': .6, 'F': .6, 'E': .62, 'X': .8, 'V': .78, 'A': .8}
def layout(text, H, rng, sloppy=.035, slant=.2, track=0., rotj=5., wander=.07, sj=.1):
    """letters as rough skeleton strokes: each letter gets its own size, turn, baseline offset and point jitter"""
    global GROUP_SIZES
    strokes = []; x = 0.0; ph = rng.uniform(0, 6.283); walk = 0.0; GROUP_SIZES = []
    for i, ch in enumerate(text):
        if ch == ' ': x += H * .4; continue
        sk = SK.get(ch)
        if not sk: continue
        w = H * WF.get(ch, .68) * rng.uniform(.85, 1.18); h = H * rng.uniform(1 - sj, 1 + sj)
        walk += rng.gauss(0, H * .03); by = H * wander * math.sin(i * .8 + ph) + walk
        rot = math.radians(rng.gauss(0, rotj)); c, s = math.cos(rot), math.sin(rot); GROUP_SIZES.append(len(sk))
        for st in sk:
            pts = []
            for px, py in st:
                X = (px - .5) * w + rng.gauss(0, sloppy * H); Y = (py - .5) * h + rng.gauss(0, sloppy * H)
                X, Y = X * c - Y * s, X * s + Y * c; X += -slant * Y
                pts.append((x + w / 2 + X, by + Y))
            if len(pts) > 1:  # overshoot / shortfall at the ends, like a quick hand
                for a, b, idx in ((pts[1], pts[0], 0), (pts[-2], pts[-1], -1)):
                    dx, dy = b[0] - a[0], b[1] - a[1]; d = math.hypot(dx, dy) or 1; e = rng.uniform(-.06, .14) * H
                    pts[idx] = (b[0] + dx / d * e, b[1] + dy / d * e)
            if rng.random() < .45: pts.reverse()
            strokes.append(pts)
        x += w * (1 + track) + H * .07
    return strokes
def bbox(strokes):
    xs = [p[0] for s in strokes for p in s]; ys = [p[1] for s in strokes for p in s]; return min(xs), min(ys), max(xs), max(ys)
def xform(strokes, sc=1.0, rot=0.0, tx=0.0, ty=0.0, about=(0, 0)):
    c, s = math.cos(math.radians(rot)), math.sin(math.radians(rot)); ax, ay = about
    return [[(((x - ax) * c - (y - ay) * s) * sc + ax + tx, ((x - ax) * s + (y - ay) * c) * sc + ay + ty) for x, y in st] for st in strokes]
def fitbox(strokes, box, rot=0.0):
    """rotate about centre, then scale (uniformly) to fill box"""
    b = bbox(strokes); st = xform(strokes, 1, rot, 0, 0, ((b[0] + b[2]) / 2, (b[1] + b[3]) / 2)); b = bbox(st)
    sc = min((box[2] - box[0]) / max(1, b[2] - b[0]), (box[3] - box[1]) / max(1, b[3] - b[1]))
    return xform(st, sc, 0, (box[0] + box[2]) / 2 - (b[0] + b[2]) / 2 * sc, (box[1] + box[3]) / 2 - (b[1] + b[3]) / 2 * sc)
def swoosh(x0, x1, y, rng, amp=6):
    n = 5; return [[(x0 + (x1 - x0) * i / (n - 1) + rng.gauss(0, 2), y + amp * math.sin(i * 1.1 + rng.uniform(0, 1.5)) * (1 - i / n) + rng.gauss(0, 1.5) + i * rng.uniform(-1.5, 1)) for i in range(n)]]
def crown(cx, cy, w, h, rng):
    j = lambda v: v + rng.gauss(0, w * .03)
    return [[(j(cx - w / 2), j(cy + h / 2)), (j(cx - w / 2 + w * .05), j(cy - h * .2)), (j(cx - w * .22), j(cy + h * .1)), (j(cx), j(cy - h / 2)), (j(cx + w * .22), j(cy + h * .1)), (j(cx + w / 2 - w * .05), j(cy - h * .2)), (j(cx + w / 2), j(cy + h / 2))], [(cx - w / 2, cy + h / 2 + 2), (cx, cy + h / 2 + 3), (cx + w / 2, cy + h / 2)]]
def starsk(cx, cy, r, rng):
    pts = [(cx + r * math.sin(k * 4 * math.pi / 5) + rng.gauss(0, r * .06), cy - r * math.cos(k * 4 * math.pi / 5) + rng.gauss(0, r * .06)) for k in range(6)]
    return [pts]
def scribble_ring(cx, cy, rx, ry, rng, turns=1.3):
    n = int(18 * turns); a0 = rng.uniform(0, 6.28)
    return [[(cx + (rx + rng.gauss(0, rx * .05) + i * .3) * math.cos(a0 + i / 18 * 6.283), cy + (ry + rng.gauss(0, ry * .05) + i * .3) * math.sin(a0 + i / 18 * 6.283)) for i in range(n)]]

def paint(strokes, size, style, col, w, rng, drip=0.0, drip_len=(10, 40), halo=0.0, blob=0.0, press=.3, ymax=None, spk=0.0):
    """strokes (1x px, canvas coords) -> RGBA tile. style 'marker' (thin, wet edge), 'paint' (fat marker, wet edge) or 'spray' (soft overspray)."""
    W, H = size; core = Image.new('L', (W * SS, H * SS), 0); d = ImageDraw.Draw(core); cand = []; allp = []
    for st in strokes:
        path = resample([(x * SS, y * SS) for x, y in cr(st)], max(.6, w * SS * .16)); n = len(path)
        if n < 2: path = path * 2; n = 2
        wob = Wob(rng); lim = .45
        for i, (x, y) in enumerate(path):
            t = i / (n - 1)
            if style == 'spray': tap = .62 + .5 * math.sin(math.pi * t) ** .6
            elif style == 'paint': tap = 1 - .15 * t
            else: tap = .85 + .3 * math.sin(math.pi * t) ** .5
            r = max(lim, w * SS / 2 * (1 + press * wob(t)) * tap)
            d.ellipse([x - r, y - r, x + r, y + r], fill=255); allp.append((x, y, r))
            if i > 4 and i < n - 4 and y > path[i - 4][1] and y > path[i + 4][1] and y >= path[i - 1][1] and y >= path[i + 1][1]: cand.append((x, y, r))
        for k in (0, n - 1):
            x, y = path[k]; r = w * SS / 2
            if style != 'spray' and k == 0: d.ellipse([x - r * 1.18, y - r * 1.18, x + r * 1.18, y + r * 1.18], fill=255)  # pen pause at the start
            if rng.random() < blob: rr = r * rng.uniform(1.35, 1.9); d.ellipse([x - rr, y - rr, x + rr, y + rr], fill=255); cand.append((x, y, rr))
            elif k == n - 1: cand.append((x, y, r))
    for x, y, r in cand:  # drips: thin line downward ending in a dot
        if rng.random() > drip: continue
        L = rng.uniform(*drip_len) * SS
        if ymax: L = min(L, (ymax - 3) * SS - y - r)
        if L < 6 * SS: continue
        if core.getpixel((min(W * SS - 1, max(0, int(x))), min(H * SS - 1, int(y + r + 2 * SS)))) > 40: continue
        dw = rng.uniform(1.0, 1.9) * SS * (1.0 if style != 'marker' else .8); xx = x + rng.uniform(-.3, .3) * r; yy = y; dr = rng.uniform(.4, 1.2)
        steps = max(2, int(L / (.6 * SS)))
        for k in range(steps + 1):
            u = k / steps; yy = y + r * .3 + L * u; xx += rng.gauss(0, .12 * SS) + (.05 * SS if k % 9 == 0 else 0)
            rr = dw / 2 * (1 - .35 * u); d.ellipse([xx - rr, yy - rr, xx + rr, yy + rr], fill=255)
        rr = dw * rng.uniform(.8, 1.5); d.ellipse([xx - rr, yy - rr, xx + rr, yy + rr], fill=255)
    A = lambda m: m.resize((W, H), Image.LANCZOS)
    if style == 'spray':
        hm = A(core.filter(ImageFilter.GaussianBlur(max(1, halo) * SS))).point(lambda v: int(v * .34))
        hm2 = A(core.filter(ImageFilter.GaussianBlur(max(1, halo) * SS * 2.4))).point(lambda v: int(v * .16))
        sp = Image.new('L', (W * SS, H * SS), 0); sd = ImageDraw.Draw(sp)
        for _ in range(int(len(allp) * spk)):
            x, y, r = rng.choice(allp); a = rng.uniform(0, 6.283); dist = abs(rng.gauss(0, halo * 1.6 + r)) + r; rr = rng.uniform(.25, .8) * SS
            x += math.cos(a) * dist; y += math.sin(a) * dist; sd.ellipse([x - rr, y - rr, x + rr, y + rr], fill=rng.randint(70, 190))
        body = A(core).point(lambda v: int(v * .93)); alpha = ImageChops.lighter(ImageChops.lighter(body, hm), ImageChops.lighter(hm2, A(sp)))
        tile = Image.new('RGBA', (W, H), col + (0,)); tile.putalpha(alpha); return tile
    body = A(core).point(lambda v: int(v * .82)); edge = A(ImageChops.subtract(core, core.filter(ImageFilter.MinFilter(2 * SS + 1)))).point(lambda v: min(255, int(v * .9)))
    soft = A(core.filter(ImageFilter.GaussianBlur(.9 * SS))).point(lambda v: int(v * .22))
    tile = Image.new('RGBA', (W, H), col + (0,)); tile.putalpha(ImageChops.lighter(body, soft))
    dark = tuple(int(c * .62) for c in col); et = Image.new('RGBA', (W, H), dark + (0,)); et.putalpha(edge); tile.alpha_composite(et); return tile
def clip_margin(tile, m=M):
    k = Image.new('L', tile.size, 0); ImageDraw.Draw(k).rectangle([m, m, tile.size[0] - 1 - m, tile.size[1] - 1 - m], fill=255)
    tile.putalpha(ImageChops.multiply(tile.getchannel('A'), k)); return tile
def bubble(strokes, size, rad, rng, fill=(46, 47, 50), rim=(168, 172, 176), throw=False):
    """bubble letters: each letter's outline is drawn as wobbly pen strokes along offset curves (no font outlines), then filled"""
    W, H = size; cv = Image.new('RGBA', (W * SS, H * SS), (0, 0, 0, 0)); d = ImageDraw.Draw(cv)
    def disc(x, y, r, c): d.ellipse([x * SS - r * SS, y * SS - r * SS, x * SS + r * SS, y * SS + r * SS], fill=c)
    # strokes arrive grouped per letter in order; group by x gap is unnecessary: outline+fill each stroke group sequentially
    for grp in strokes:
        paths = [resample(cr(st), .8) for st in grp]
        loops = []
        for p in paths:  # dark backing, slightly fat
            if throw: break
            for x, y in p: disc(x, y, rad + 2.3, fill + (255,))
        for p in paths:
            n = len(p); wob = Wob(rng, 3, 2, 9); wob2 = Wob(rng, 3, 2, 9); L = []; R = []
            for i, (x, y) in enumerate(p):
                a = p[max(0, i - 2)]; b = p[min(n - 1, i + 2)]; tx, ty = b[0] - a[0], b[1] - a[1]; dd = math.hypot(tx, ty) or 1; nx, ny = -ty / dd, tx / dd
                t = i / max(1, n - 1); r1 = rad + 1.1 * wob(t) - .4; r2 = rad + 1.1 * wob2(t) - .4
                L.append((x + nx * r1, y + ny * r1)); R.append((x - nx * r2, y - ny * r2))
            def cap(c, nx, ny, sgn):
                return [(c[0] + math.cos(math.atan2(ny, nx) + sgn * k * math.pi / 8) * rad, c[1] + math.sin(math.atan2(ny, nx) + sgn * k * math.pi / 8) * rad) for k in range(1, 8)]
            e = p[-1]; a = p[-3] if n > 3 else p[0]; tx, ty = e[0] - a[0], e[1] - a[1]; dd = math.hypot(tx, ty) or 1
            capE = cap(e, -ty / dd, tx / dd, -1); s0 = p[0]; b = p[min(n - 1, 2)]; tx, ty = b[0] - s0[0], b[1] - s0[1]; dd = math.hypot(tx, ty) or 1
            capS = cap(s0, ty / dd, -tx / dd, -1)
            loop = L + capE + R[::-1] + capS + [L[0]]; m = len(loop)
            if throw: loops.append(resample(loop, .7)); continue
            for i, (x, y) in enumerate(loop):
                disc(x, y, 1.65 + .3 * math.sin(i * .11) + rng.uniform(-.12, .12), rim + (255,))
        if throw:  # throw-up: thin dark line either side of a coloured wobbly outline, interior emptied, then partly filled
            for lp in loops:
                for x, y in lp: disc(x, y, 2.1, (34, 32, 32, 255))
            for lp in loops:
                for i, (x, y) in enumerate(lp): disc(x, y, 1.25, rim + (255,))
            for p in paths:
                for x, y in p: disc(x, y, rad - 2.6, (0, 0, 0, 0))
            for p in paths:
                wf = Wob(rng, 2, 3, 9); off = rng.uniform(-.3, .3)
                for i, (x, y) in enumerate(p):
                    if wf(i / max(1, len(p) - 1)) + off > .0 and rng.random() < .93: disc(x, y, rad - 3.4, fill + (200,))
            continue
        for p in paths:
            for x, y in p: disc(x, y, rad - 3.0, fill + (255,))
    big = cv.resize((W, H), Image.LANCZOS)
    if throw: return big.filter(ImageFilter.GaussianBlur(.7))
    sh = Image.new('RGBA', (W, H), (0, 0, 0, 0)); sa = big.getchannel('A').filter(ImageFilter.GaussianBlur(2.2)); sa = ImageChops.offset(sa, 4, 5).point(lambda v: int(v * .35)); sh.putalpha(sa)
    out = Image.new('RGBA', (W, H), (0, 0, 0, 0)); out.alpha_composite(sh); out.alpha_composite(big); return out

# ---------------------------------------------------------------- cells 0-3: hand-drawn tags (strokes, never fonts)
cells = []
def groups(strokes):
    out = []; k = 0
    for n in GROUP_SIZES: out.append(strokes[k:k + n]); k += n
    return out
# 0: big red spray piece, overspray, drips, end blobs
R0 = random.Random(311)
a = fitbox(layout('MAXO', 100, R0, sloppy=.045, slant=.28, track=.03, rotj=8, wander=.1), (22, 24, 236, 138), -6)
b = fitbox(layout('311', 60, R0, sloppy=.05, slant=.2, track=.16, rotj=6, wander=.1), (64, 152, 200, 214), -4)
sw = swoosh(22, 232, 226, R0, 7) + [[(210, 150), (226, 136), (222, 158), (234, 146)]]
l = paint(a + b + sw, (256, 256), 'spray', (156, 58, 50), 13, R0, drip=.55, drip_len=(14, 62), halo=4, blob=.5, press=.3, ymax=250, spk=1.1)
cells.append(clip_margin(l))
# 1: thin black felt marker, tall slanted, crown, underline, ring around the number
R1 = random.Random(52)
a = fitbox(layout('NIMBO', 80, R1, sloppy=.04, slant=.32, track=.0, rotj=6, wander=.09), (22, 66, 236, 140), 5)
b = fitbox(layout('52', 60, R1, sloppy=.05, slant=.25, rotj=7), (96, 160, 168, 212), -3)
ex = crown(80, 42, 60, 26, R1) + swoosh(24, 234, 152, R1, 5) + scribble_ring(134, 188, 52, 34, R1, 1.25) + starsk(212, 190, 14, R1)
l = paint(a + b + ex, (256, 256), 'marker', (24, 24, 28), 3.6, R1, drip=.15, drip_len=(6, 20), blob=.25, press=.35, ymax=250)
cells.append(clip_margin(l))
# 2: blue paint-marker, fat strokes, a few drips, arrow
R2 = random.Random(640)
a = fitbox(layout('TEBA', 90, R2, sloppy=.04, slant=.22, track=.04, rotj=7, wander=.1), (18, 28, 238, 128), -5)
b = fitbox(layout('640', 60, R2, sloppy=.05, slant=.15, rotj=6), (54, 146, 190, 206), 4)
ar = [[(26, 228), (120, 222), (232, 226)], [(214, 214), (234, 226), (216, 238)]]
l = paint(a + b + ar, (256, 256), 'paint', (28, 38, 74), 8, R2, drip=.4, drip_len=(10, 38), blob=.45, press=.25, ymax=250)
cells.append(clip_margin(l))
# 3: bubble letters, silver wobbly outlines over dark fill
R3 = random.Random(205)
fl = fitbox(layout('KEMO', 100, R3, sloppy=.025, slant=.1, track=.3, rotj=4, wander=.06), (34, 36, 222, 108), -3); g1 = groups(fl)
fl2 = fitbox(layout('205', 80, R3, sloppy=.03, slant=.1, track=.3, rotj=4, wander=.06), (62, 142, 196, 208), 2); g2 = groups(fl2)
l = bubble(g1 + g2, (256, 256), 13, R3)
cells.append(clip_margin(l))
# restore the RNG exactly where the old generator left it before cell 4, so signs 4-7 are unchanged
_ST = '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'
rnd.setstate((3, struct.unpack('625I', zlib.decompress(base64.b64decode(_ST))), None))
# 4: torn poster in a thin dark metal frame
l = Image.new('RGBA', (256, 256), (0, 0, 0, 0)); d = ImageDraw.Draw(l)
d.rectangle([M, M, 255 - M, 255 - M], fill=(52, 55, 58, 255)); d.rectangle([M + 1, M + 1, 254 - M, 254 - M], outline=(112, 116, 120, 255))
d.rectangle([M + 7, M + 7, 248 - M, 248 - M], fill=(0, 0, 0, 0))
p = Image.new('RGBA', (256, 256), (0, 0, 0, 0)); pd = ImageDraw.Draw(p)
pd.rectangle([14, 14, 241, 241], fill=(228, 210, 152, 255))
st = Image.new('RGBA', (256, 256), (0, 0, 0, 0)); sdr = ImageDraw.Draw(st)
for _ in range(40):
    x, y, r = rnd.randint(14, 241), rnd.randint(14, 241), rnd.randint(6, 26); sdr.ellipse([x - r, y - r, x + r, y + r], fill=(190, 150, 90, 22))
st = st.filter(ImageFilter.GaussianBlur(5)); p.alpha_composite(st)
pd.rectangle([14, 14, 241, 241], outline=(190, 160, 100, 255), width=2)
f = fit('SEE NEW YORK', FL + 'LiberationSans-Bold.ttf', 205, 40); pd.text((24, 22), 'SEE NEW YORK', font=f, fill=(120, 45, 35, 215))
f = fit('BY SUBWAY \u00b7', FL + 'LiberationSans-Bold.ttf', 200, 40); pd.text((24, 62), 'BY SUBWAY \u00b7', font=f, fill=(120, 45, 35, 215))
pd.rectangle([14, 108, 241, 150], fill=(150, 70, 45, 200)); sky = [(14, 150)]; x = 14
while x < 241:
    h = rnd.randint(12, 38); w = rnd.randint(10, 20); sky += [(x, 150 - h), (x + w, 150 - h)]; x += w
sky += [(241, 150)]; pd.polygon(sky, fill=(70, 40, 35, 215))
f = font(FL + 'LiberationSans-Bold.ttf', 56); pd.text((24, 162), '35\u00a2', font=f, fill=(120, 45, 35, 215))
gap = [(241, 96)]; n = 9
for i in range(n + 1):
    t = i / n; gap.append((241 - 125 * t + rnd.randint(-9, 9), 96 + 145 * t + rnd.randint(-9, 9)))
gap += [(241, 241)]; gm = Image.new('L', (256, 256), 0); ImageDraw.Draw(gm).polygon(gap, fill=255)
ImageDraw.Draw(gm).polygon([(14, 14), (40, 14), (14, 34 + rnd.randint(-3, 3))], fill=255)
edge = Image.new('RGBA', (256, 256), (0, 0, 0, 0)); ImageDraw.Draw(edge).line(gap[1:-1], fill=(244, 236, 206, 255), width=5, joint='curve')
paper = Image.composite(Image.new('RGBA', (256, 256), (0, 0, 0, 0)), p, gm)
edge = Image.composite(Image.new('RGBA', (256, 256), (0, 0, 0, 0)), edge, gm.filter(ImageFilter.MinFilter(5)))
l.alpha_composite(paper); l.alpha_composite(edge)
fr = Image.new('RGBA', (256, 256), (0, 0, 0, 0)); fd = ImageDraw.Draw(fr)
fd.rectangle([M, M, 255 - M, 255 - M], outline=(52, 55, 58, 255), width=7); fd.rectangle([M + 1, M + 1, 254 - M, 254 - M], outline=(112, 116, 120, 255))
l.alpha_composite(fr); cells.append(finish(l, 0, 0.4, 'e'))
def enamel(box, bg, lines, fnt, rad, rim):
    l = Image.new('RGBA', (256, 256), (0, 0, 0, 0)); d = ImageDraw.Draw(l); x0, y0, x1, y1 = box
    d.rounded_rectangle(box, rad, fill=bg + (255,)); d.rounded_rectangle([x0 + 1, y0 + 1, x1 - 1, y1 - 1], rad, outline=rim + (255,), width=2)
    d.rounded_rectangle([x0 + 8, y0 + 8, x1 - 8, y1 - 8], rad - 4, outline=(240, 240, 236, 255), width=3)
    for text, cy, s in lines:
        f = fit(text, fnt, x1 - x0 - 36, s); b = f.getbbox(text); d.text(((x0 + x1) / 2 - (b[0] + b[2]) / 2, cy - (b[1] + b[3]) / 2), text, font=f, fill=(244, 244, 240, 255))
    for _ in range(22):  # wear and rust specks, heavier toward the edges
        a = rnd.uniform(0, 6.283); r = rnd.uniform(.35, 1.0) ** .5
        x = (x0 + x1) / 2 + math.cos(a) * r * (x1 - x0) / 2; y = (y0 + y1) / 2 + math.sin(a) * r * (y1 - y0) / 2; s = rnd.uniform(.8, 1.6)
        d.ellipse([x - s, y - s, x + s, y + s], fill=rnd.choice([(150, 120, 90, 170), (230, 230, 226, 130), (60, 60, 56, 120)]))
    m = Image.new('L', (256, 256), 0); md = ImageDraw.Draw(m); md.rounded_rectangle(box, rad, fill=255)
    for _ in range(14):  # chips along the rim
        a = rnd.choice([0, 1, 2, 3]); t = rnd.random(); s = rnd.uniform(2, 5)
        x, y = [(x0 + t * (x1 - x0), y0), (x0 + t * (x1 - x0), y1), (x0, y0 + t * (y1 - y0)), (x1, y0 + t * (y1 - y0))][a]
        md.ellipse([x - s, y - s, x + s, y + s], fill=0)
    l.putalpha(ImageChops.multiply(l.getchannel('A'), m)); return l
cells.append(finish(enamel((12, 40, 244, 216), (22, 88, 58), [('BMT', 94, 84), ('\u2193 TO TRAINS', 168, 40)], FD + 'DejaVuSans-Bold.ttf', 18, (10, 40, 26)), 0, 0.4, 'f'))
cells.append(finish(enamel((30, 62, 226, 194), (186, 30, 32), [('NO SMOKING', 106, 30), ('NO SPITTING', 150, 30)], FL + 'LiberationSans-Bold.ttf', 12, (100, 14, 16)), 0, 0.4, 'g'))
# 7: scuffed hand-painted arrow and EXIT, black paint
l = Image.new('RGBA', (256, 256), (0, 0, 0, 0)); d = ImageDraw.Draw(l); ink = (18, 18, 20, 255)
pts = [(24, 88), (84, 44), (84, 72), (228, 72), (228, 106), (84, 106), (84, 134)]
d.polygon([(x + rnd.uniform(-3, 3), y + rnd.uniform(-3, 3)) for x, y in pts], fill=ink)
f = font(FL + 'LiberationSans-Bold.ttf', 76); l.alpha_composite(render(glyphs('EXIT', f, 28, 148, 3, 5, 0.04), f, 0.06, ink, 1))
drips(l, ink, 0.12, 6, 26)
sc = Image.new('L', (256, 256), 255); sd = ImageDraw.Draw(sc)
for _ in range(34):
    x, y = rnd.randint(14, 240), rnd.randint(40, 230); sd.line([x, y, x + rnd.randint(-22, 22), y + rnd.randint(-5, 5)], fill=0, width=rnd.randint(1, 3))
for _ in range(30):
    x, y, r = rnd.randint(14, 240), rnd.randint(40, 230), rnd.uniform(1, 3); sd.ellipse([x - r, y - r, x + r, y + r], fill=0)
l.putalpha(ImageChops.multiply(l.getchannel('A'), sc)); cells.append(finish(l, -2, 0.8, 'h'))

# ---------------------------------------------------------------- bands: dense 1973 tag layers, wrap seamlessly in x
BW, BH = 1024, 256
NAMES = ['TOBA', 'ZANO', 'RUDI', 'MOKA', 'PELO', 'DAXI', 'BIZO', 'TUKA', 'NEVA', 'GOMA', 'YEBO', 'FANU', 'KIPO', 'SOLA', 'WEXO', 'JAMI', 'RONO', 'ZIPA',
         'MUNO', 'BAKO', 'LENI', 'VADO', 'HUBI', 'TIMO', 'ORBO', 'KRUZ', 'LAKO', 'GRIZ', 'ZEKE', 'EMBO', 'NOBU', 'FIDO', 'CASO', 'PUMA7', 'DEKO', 'RAMI',
         'SUKI', 'TAZO', 'BEBO', 'KOJI', 'MAVO', 'LUPO', 'YOMO', 'DRAX', 'SKEE', 'PAZO', 'TREB', 'COLO', 'NIKO', 'FRAZ', 'OZZO', 'WILO', 'HAKA', 'JUBO']
NAMES = [n for n in NAMES if not n.endswith('7')]
COLS = {'black': [(24, 23, 24), (34, 30, 28)], 'brown': [(64, 44, 32), (78, 54, 38)], 'navy': [(26, 34, 62), (32, 42, 74)],
        'red': [(150, 60, 52), (136, 54, 48)], 'orange': [(196, 140, 74), (184, 128, 66)], 'purple': [(92, 70, 100), (80, 64, 92)], 'silver': [(146, 149, 152), (132, 136, 140)], 'blue': [(46, 72, 132), (54, 82, 142)]}
COLW = {'red': 4, 'silver': 2, 'orange': 2, 'purple': 2}
def pickcol(rng, wts):
    r = rng.random() * sum(wts.values())
    for k, v in wts.items():
        r -= v
        if r <= 0: return rng.choice(COLS[k]), k
    return COLS['black'][0], 'black'
def a_name(rng):
    n = rng.choice(NAMES); num = rng.choice([rng.randint(1, 99), rng.randint(100, 199), rng.randint(200, 999)]); r = rng.random()
    if r < .45: return n + ' ' + str(num)
    if r < .57: return n + ' ' + 'I' * rng.randint(1, 3)
    if r < .75: return n
    if r < .88: return n[:rng.randint(2, 3)] + ' ' + str(rng.randint(1, 99))
    return n[:3] + str(num)
def over(dst, tile, x, y):
    W, H = dst.size
    for dx in (-W, 0, W):
        x0 = x + dx; l = max(0, x0); t = max(0, y); r = min(W, x0 + tile.size[0]); b = min(H, y + tile.size[1])
        if r <= l or b <= t: continue
        box = (l, t, r, b); dst.paste(Image.alpha_composite(dst.crop(box), tile.crop((l - x0, t - y, r - x0, b - y))), (l, t))
def cloud(cx, cy, rx, ry, rng):
    ph = rng.uniform(0, 6.28); k = rng.randint(5, 8)
    return [[(cx + rx * (1 + .14 * math.sin(k * a + ph)) * math.cos(a), cy + ry * (1 + .14 * math.sin(k * a + ph)) * math.sin(a)) for a in [i * 6.283 * 1.04 / 40 for i in range(42)]]]
def chain(sts, H, rng):
    """connect letter strokes into loopy runs of handwriting (little curls where the pen travels between letters)"""
    out = []; cur = []
    for st in sts:
        if cur and rng.random() < .8 and math.hypot(st[0][0] - cur[-1][0], st[0][1] - cur[-1][1]) < H * .5:
            a = cur[-1]; b = st[0]; dx, dy = b[0] - a[0], b[1] - a[1]
            cur += [(a[0] + dx * .3 + rng.gauss(0, H * .04), a[1] + dy * .3 - H * rng.uniform(.06, .14)), (a[0] + dx * .65 + H * .04, a[1] + dy * .6 - H * rng.uniform(0, .06))]
            cur += st
        else:
            if cur: out.append(cur)
            cur = list(st)
    if cur: out.append(cur)
    return out
def mk_tag(rng, name, H, kind, col, ang, faded=False, big=False, thin=True):
    st = layout(name, H, rng, sloppy=rng.uniform(.04, .08), slant=rng.uniform(-.05, .4), track=rng.uniform(-.2, .05), rotj=rng.uniform(4, 11), wander=rng.uniform(.05, .16))
    if thin: st = chain(st, H, rng)
    b = bbox(st); w0 = b[2] - b[0]; r = rng.random()
    if r < .16: st += swoosh(b[0] - 2, b[2] + rng.uniform(0, 8), b[3] + H * .18, rng, H * .1)
    elif r < .22: st += crown((b[0] + b[2]) / 2 - w0 * .2, b[1] - H * .3, w0 * .35, H * .3, rng)
    elif r < .27: st += starsk(b[2] + H * .3, b[1] + H * .2, H * .22, rng)
    b = bbox(st); st = xform(st, 1, ang, 0, 0, ((b[0] + b[2]) / 2, (b[1] + b[3]) / 2)); b = bbox(st)
    if not thin:
        if kind == 'paint': w = min(9, max(3.0, H * .19)); halo = 1; dl = (4, max(6, H * .9)); dp = .2
        else: w = min(24, max(3.4, H * .21)); halo = max(1.2, H * .055); dl = (5, max(8, H * 1.5)); dp = .85
    elif kind == 'marker': w = min(3.8, max(1.5, .8 + H * .035)); halo = 1; dl = (3, max(5, H * .45)); dp = .12
    else: w = min(6, max(2.2, 1 + H * .06)); halo = 1.6; dl = (4, max(8, H * .8)); dp = .3
    padx = int(w + halo * 7 + 6); pady = padx; bot = int(dl[1] + 8)
    tw = int(b[2] - b[0]) + 2 * padx; th = int(b[3] - b[1]) + pady + bot
    st = xform(st, 1, 0, padx - b[0], pady - b[1])
    tile = paint(st, (tw, th), kind, col, w, rng, drip=dp, drip_len=dl, halo=halo, blob=.3, press=.4 if thin else .32, ymax=th - 1, spk=.8 if kind == 'spray' else 0)
    if thin:  # slightly soft edges: ~1 px blur on marker, more on spray (alpha boosted so hairlines stay)
        bl = rng.uniform(.8, 1.2) if kind == 'marker' else rng.uniform(1.3, 1.9)
        tile.putalpha(tile.getchannel('A').filter(ImageFilter.GaussianBlur(bl)).point(lambda v: min(255, int(v * 1.35))))
    if faded:
        a = tile.getchannel('A'); a1 = a.filter(ImageFilter.GaussianBlur(rng.uniform(.9, 1.7))); a2 = ImageChops.offset(a1, rng.randint(-3, 3), rng.randint(2, 5))
        a = ImageChops.lighter(a1.point(lambda v: int(v * .85)), a2.point(lambda v: int(v * .5))); f = rng.uniform(.15, .3)
        grey = tuple(int(c * .45 + g * .55) for c, g in zip(col, (156, 150, 142))); tile = Image.new('RGBA', tile.size, grey + (0,)); tile.putalpha(a.point(lambda v: int(min(255, v * f * 1.2))))
    return tile
def throwup(rng, name, H, col, fillc, rad):
    """big bubble-outline throw-up: wobbly coloured outline, thin dark edge lines, partial fill"""
    st = layout(name, H, rng, sloppy=.03, slant=.12, track=.34, rotj=4, wander=.06); gs = GROUP_SIZES[:]
    b = bbox(st); pad = int(rad + 8); st = xform(st, 1, 0, pad - b[0], pad - b[1]); k = 0; grp = []
    for n in gs: grp.append(st[k:k + n]); k += n
    return bubble(grp, (int(b[2] - b[0]) + 2 * pad, int(b[3] - b[1]) + 2 * pad), rad, rng, fill=fillc, rim=col, throw=True)
def place(T, tile, cx, ycen):
    tw, th = tile.size; y = int(min(max(6, ycen - th / 2), max(6, BH - 6 - th))); over(T, tile, int((cx % BW) - tw / 2), y)
def grime_chunk(rng, n, kind, ctrs):
    """soft smudges around the clusters on a 3x wide canvas (so the blur wraps), returns an L mask of band width"""
    g = Image.new('L', (3 * BW, BH), 0); d = ImageDraw.Draw(g)
    for _ in range(n):
        c = rng.choice(ctrs); x = (c[0] + rng.gauss(0, 55)) % BW; y = min(BH + 10, max(-10, c[1] + rng.gauss(0, 45)))
        for o in (0, BW, 2 * BW):
            if kind == 'blob':
                rx = rng.uniform(12, 50); ry = rng.uniform(6, 22); d.ellipse([x + o - rx, y - ry, x + o + rx, y + ry], fill=int(255 * rng.uniform(.08, .18)))
            elif kind == 'streak':
                L = rng.uniform(25, 100); w = rng.uniform(2, 5); d.rectangle([x + o, y, x + o + w, y + L], fill=int(255 * rng.uniform(.08, .16)))
            elif kind == 'wipe':
                L = rng.uniform(30, 100); d.line([x + o, y, x + o + L, y + rng.uniform(-8, 8)], fill=int(255 * rng.uniform(.08, .16)), width=int(rng.uniform(6, 14)))
    g = g.filter(ImageFilter.GaussianBlur({'blob': rng.uniform(6, 10), 'streak': 2.2, 'wipe': 4}[kind]))
    return g.crop((BW, 0, 2 * BW), BH) if False else g.crop((BW, 0, 2 * BW, BH))
def band(seed, wts, ncl, n_small, n_faded, large, throws, fat, grime, n_clouds):
    rng = random.Random(seed); T = Image.new('RGBA', (BW, BH), (0, 0, 0, 0))
    ctrs = [((i + .5) * BW / ncl + rng.uniform(-45, 45), rng.uniform(85, 175)) for i in range(ncl)]
    def spot(sx=60, sy=46):
        c = rng.choice(ctrs); return c[0] + rng.gauss(0, sx), min(222, max(34, c[1] + rng.gauss(0, sy)))
    mix = dict(wts)
    for _ in range(n_clouds):  # light outlined bubble clouds, as on the reference wall
        cx, cy = spot(); rx = rng.uniform(26, 44); ry = rng.uniform(13, 22)
        t = paint(cloud(rx + 8, ry + 8, rx, ry, rng), (int(rx * 2 + 16), int(ry * 2 + 16)), 'marker', (150, 152, 160), 1.6, rng, press=.3)
        t.putalpha(t.getchannel('A').point(lambda v: int(v * .5))); place(T, t, cx, cy)
    for i in range(n_faded):  # half-buffed ghosts: alpha .2-.35, greyed, smeared
        c, k = pickcol(rng, mix); cx, cy = spot(60, 44) if i % 4 else (rng.uniform(0, BW), rng.uniform(40, 215))
        place(T, mk_tag(rng, a_name(rng), rng.triangular(15, 45, 24), rng.choice(['marker', 'marker', 'marker', 'spray']), c, rng.uniform(-14, 14), faded=True), cx, cy)
    for name, H, c, fc, rad, ci in throws:  # big throw-ups, each sitting in a cluster
        place(T, throwup(rng, name, H, c, fc, rad), ctrs[ci][0], ctrs[ci][1])
    for name, H, kind, c, ci, ang, thin in fat:
        place(T, mk_tag(rng, name, H, kind, c, ang, big=True, thin=thin), ctrs[ci][0], ctrs[ci][1] + 20)
    for name, H, c, ci, ang in large:  # one or two large loopy marker handstyles
        place(T, mk_tag(rng, name, H, 'marker', c, ang), ctrs[ci][0], ctrs[ci][1] - 10)
    for i in range(n_small):  # varied sizes: tiny, medium, a few bigger
        c, k = pickcol(rng, mix); r = rng.random()
        H = rng.uniform(15, 24) if r < .62 else rng.uniform(25, 35) if r < .96 else rng.uniform(36, 42)
        cx, cy = spot() if rng.random() < .88 else (rng.uniform(0, BW), rng.uniform(30, 225))
        place(T, mk_tag(rng, a_name(rng), H, 'spray' if rng.random() < .1 else 'marker', c, rng.uniform(-16, 16)), cx, cy)
    Gm = Image.new('L', (BW, BH), 0)
    for kd, n in grime: Gm = ImageChops.lighter(Gm, grime_chunk(rng, n, kd, ctrs))
    U = Image.new('RGBA', (BW, BH), (72, 60, 48, 0)); U.putalpha(Gm); U.alpha_composite(T)
    k = Image.new('L', (BW, BH), 0); ImageDraw.Draw(k).rectangle([0, 6, BW - 1, BH - 1 - 6], fill=255); U.putalpha(ImageChops.multiply(U.getchannel('A'), k))
    return U
RED = (150, 60, 52); SILV = (176, 178, 176)
MIXA = {'black': 30, 'brown': 20, 'silver': 20, 'red': 15, 'blue': 15}
MIXB = {'black': 28, 'brown': 22, 'silver': 20, 'red': 14, 'blue': 16}
# v3 (oversight on 6b: still well short of DOCUMERICA 548271): ~1.8x the small tags, more ghosts, three or four large
# loopy handstyles per band and one bold drippy spray piece (red / black) sitting in the tag mass, not alone as a sticker
BLK = (28, 28, 30)
bandA = band(1973, MIXA, 6, 62, 26, [('SKEE 4', 52, BLK, 0, -3), ('TOBA 133', 46, RED, 3, 5), ('MOKA', 50, (30, 38, 70), 4, -6)],
             [('KRUZ', 58, RED, (150, 60, 52), 9, 2)], [('ZANO', 74, 'spray', RED, 5, -4, True)],
             [('blob', 2), ('streak', 3), ('wipe', 1)], 2)
bandB = band(4417, MIXB, 6, 60, 28, [('NOBU 61', 50, (30, 38, 70), 3, 4), ('RUDI II', 48, BLK, 0, -5), ('GRIZ 7', 44, RED, 5, 3)],
             [('VADO', 56, SILV, (110, 112, 112), 9, 2)], [('DAXI', 70, 'spray', BLK, 1, 3, True)],
             [('blob', 2), ('streak', 3), ('wipe', 1)], 2)
img = Image.new('RGBA', (1024, 1024), (0, 0, 0, 0))
for i, c in enumerate(cells):
    img.alpha_composite(c, ((i % 4) * 256, (i // 4) * 256))
    print(i, 'bbox', c.getchannel('A').getbbox(), 'ink %.0f%%' % (100 * coverage(c)))
for r, bd in ((2, bandA), (3, bandB)):
    img.alpha_composite(bd, (0, r * 256))
    print('band row', r, 'cells %d-%d' % (r * 4, r * 4 + 3), 'coverage a>10: %.0f%%  a>128: %.0f%%' % (100 * coverage(bd, 10), 100 * coverage(bd, 128)))
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/textures/exteriors/signs/subwaygraf.png'); img.save(out); print(out)
if os.environ.get('SUBWAYGRAF_PREVIEW'):
    bg = Image.new('RGBA', img.size, (0xe8, 0xe2, 0xd4, 255)); bg.alpha_composite(img); bg.save(os.environ['SUBWAYGRAF_PREVIEW'])
