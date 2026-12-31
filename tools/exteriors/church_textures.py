#!/usr/bin/env python3
"""Two texture masters drawn from nothing but numbers (our own work, CC0), for the Marble Collegiate Church and any other pale ashlar:
     python3 -I tools/exteriors/church_textures.py marble <dir>     albedo.png, normal.png, orm.png: 6 x 6 m of coursed marble ashlar, 12 courses of 0.5 m
     python3 -I tools/exteriors/church_textures.py stained <file>   four leaded windows side by side, each 1 wide by 4 high, the picture as light coming through
     python3 -I tools/exteriors/church_textures.py limestone <dir>  the same three for 12 x 12 m of smooth Indiana limestone, 16 courses of 0.75 m (the Empire State Building)
   Marble: blocks of uneven length, each its own shade; gray veins that stop at the joints; joints black with coal smoke, with a soft dirty edge wide enough to
   survive the smaller levels (4 to 6 cm: a pixel at 40 m); drips under some joints. Stained: 0 and 1 are leaded ornament (diamond panes round one tall composition a light,
   a border of small pieces), 2 and 3 two pictures (a man with a sword before marching men; a man with a staff before a burning bush), our own drawings."""
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
rng = np.random.default_rng(1851)

def noise(n, f, seed, fx=None):
    """value noise that repeats: n pixels, f (and fx across) cells over the whole picture"""
    r = np.random.default_rng(seed); fx = fx or f; g = r.random((f, fx)).astype(np.float32)
    def ax(k, m): p = (np.arange(m) + .5) / m * k; i = np.floor(p).astype(int); t = p - i; return i % k, (i + 1) % k, t * t * (3 - 2 * t)
    y0, y1, ty = ax(f, n); x0, x1, tx = ax(fx, n); a = g[y0][:, x0] * (1 - tx) + g[y0][:, x1] * tx; b = g[y1][:, x0] * (1 - tx) + g[y1][:, x1] * tx
    return a * (1 - ty[:, None]) + b * ty[:, None]
def fbm(n, f, seed, o=5, fx=None): fx = fx or f; return sum(noise(n, f * 2 ** i, seed + i * 17, fx * 2 ** i) * .5 ** i for i in range(o)) / sum(.5 ** i for i in range(o))
srgb = lambda v: np.where(v <= .0031308, v * 12.92, 1.055 * np.clip(v, 1e-6, None) ** (1 / 2.4) - .055)
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

def marble(out, n=2048, M=6.0, rows=12):
    px = M / n; Y, X = np.mgrid[0:n, 0:n].astype(np.float32); X = (X + .5) * px; Y = M - (Y + .5) * px  # meters, up
    wob = (fbm(n, 24, 3) - .5) * .012; tone = np.ones((n, n), np.float32); warm = np.zeros((n, n), np.float32); vein = np.zeros((n, n), np.float32); jd = np.full((n, n), 9., np.float32); drip = np.zeros((n, n), np.float32); tilt = np.zeros((n, n), np.float32)
    f1, f2, f3 = fbm(n, 5, 11), fbm(n, 9, 31), fbm(n, 40, 51, 4)
    for r in range(rows):
        w = rng.uniform(.75, 1.45, 5); w *= M / w.sum(); e = np.cumsum(w) - w + rng.uniform(0, M); y0 = r * M / rows; hh = M / rows
        inrow = (Y >= y0) & (Y < y0 + hh); v = np.minimum(Y - y0, y0 + hh - Y)
        for a, l in zip(e, w):
            u = (X - a) % M; m = inrow & (u < l); t = rng.normal(0, .085); t = min(.13, t) if rng.random() > .22 else -rng.uniform(.15, .31)
            tone[m] = 1 + t; warm[m] = rng.normal(.004, .009) + (.022 if t < -.1 and rng.random() < .5 else 0); tilt[m] = ((u[m] / l - .5) * rng.normal(0, 1) + (v[m] / hh) * rng.normal(0, .6)) * .5
            jd[m] = np.minimum(np.minimum(u[m], l - u[m]), v[m]) + wob[m]
            # veins: a few warped bands across the block at its own slope, some blocks nearly plain, some clouded
            th = rng.uniform(-.6, .6) + (1.2 if rng.random() < .25 else 0); s = rng.uniform(2.2, 5.5); ph = rng.uniform(0, 9); k = rng.choice([.15, .5, .9, 1.2], p=[.25, .35, .25, .15])
            q = (u[m] * np.sin(th) + (Y[m] - y0) * np.cos(th)) * s + (f1[m] - .5) * 3.6 + (f2[m] - .5) * 1.9 + (f3[m] - .5) * .45 + ph; d = np.abs((q % 1) - .5); fat = .014 + .12 * f2[m] ** 3
            vein[m] = np.maximum(vein[m], k * np.exp(-(d / fat) ** 2) * ss(.36, .62, f1[m] * .5 + f3[m] * .5 + .08)); vein[m] += k * .22 * ss(.5, .72, f1[m])
        for a in e:  # smoke washed out of an upright joint and down the block under it
            if rng.random() < .55:
                L, W = rng.uniform(.3, 1.1), rng.uniform(.03, .1); du = np.abs((X - a + M / 2) % M - M / 2); dy = (y0 - Y) % M; drip = np.maximum(drip, np.exp(-(du / W) ** 2) * np.clip(1 - dy / L, 0, 1) * (dy < L) * rng.uniform(.35, .9))
    grit = fbm(n, 220, 71, 3, 220) - .5; cloud = fbm(n, 3, 91) - .5; streak = ss(.48, .74, fbm(n, 2, 5, 3, 36)) * ss(.35, .7, fbm(n, 4, 7, 2, 6))
    joint = ss(.0066, .003, jd) * np.clip(.35 + 1.1 * fbm(n, 14, 41, 3), .3, 1.15); edge = np.exp(-np.clip(jd, 0, None) / .032); low = np.exp(-((Y % (M / rows))) / .09) * .5
    g = .62 * tone * (1 + cloud * .22 + grit * .16) * (1 - .24 * np.clip(vein, 0, 1.3)) * (1 - .17 * edge) * (1 - .1 * low) * (1 - .42 * drip) * (1 - .36 * streak)
    dirt = np.clip(.55 * edge + .6 * drip + .5 * streak, 0, 1)
    c = np.stack([g * (1 + warm + .03 * dirt), g, g * (1 - warm - .07 * dirt + .05 * np.clip(vein, 0, 1))], -1)  # veins bluish, smoke brown
    c = c * (1 - joint[..., None] * .55); print('marble mean', c.reshape(-1, 3).mean(0).round(4), 'spread', (c[..., 1].std() / c[..., 1].mean()).round(3))
    Image.fromarray((np.clip(srgb(c), 0, 1) * 255 + .5).astype(np.uint8)).save(f'{out}/albedo.png')
    # worn by acid rain: rounded arrises, a sugary skin, veins standing a hair proud
    h = -.006 * joint - .0035 * np.exp(-np.clip(jd, 0, None) / .012) + grit * .0016 + (f3 - .5) * .002 + vein * .0006 + tilt * .004
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / (2 * px); dy = (np.roll(h, 1, 0) - np.roll(h, -1, 0)) / (2 * px); N = np.stack([-dx, -dy, np.ones_like(h)], -1); N /= np.linalg.norm(N, axis=-1, keepdims=True)
    Image.fromarray(((N * .5 + .5) * 255 + .5).astype(np.uint8)).save(f'{out}/normal.png')
    ao = 1 - .55 * joint - .18 * edge; ro = np.clip(.8 + grit * .25 - .1 * vein + .1 * dirt, .5, 1); z = np.zeros_like(h)
    Image.fromarray((np.clip(np.stack([ao, ro, z, .5 + h * 40], -1), 0, 1) * 255 + .5).astype(np.uint8), 'RGBA').save(f'{out}/orm.png')

def limestone(out, n=2048, M=12.0, rows=16):
    """sawn slabs, buff to gray, no veins: each its own shade and a little its own hue, faint bedding, thin joints gray with soot, rain that carried it down over a course or two"""
    r = np.random.default_rng(1931); px = M / n; Y, X = np.mgrid[0:n, 0:n].astype(np.float32); X = (X + .5) * px; Y = M - (Y + .5) * px; hh = M / rows
    tone = np.ones((n, n), np.float32); warm = np.zeros_like(tone); jd = np.full((n, n), 9., np.float32); run = np.zeros_like(tone); tilt = np.zeros_like(tone); bed = np.zeros_like(tone); f3 = fbm(n, 60, 251, 4); long = fbm(n, 90, 261, 3, 9)
    for k in range(rows):
        w = r.uniform(1.05, 1.9, 8); w *= M / w.sum(); e = np.cumsum(w) - w + r.uniform(0, M); y0 = k * hh; inrow = (Y >= y0) & (Y < y0 + hh); v = np.minimum(Y - y0, y0 + hh - Y)
        for a, l in zip(e, w):
            u = (X - a) % M; m = inrow & (u < l); q = r.random(); t = r.normal(0, .05) if q > .2 else -r.uniform(.07, .16) if q > .06 else r.uniform(.08, .13)  # (a slab replaced or cleaner than the rest)
            tone[m] = 1 + t; warm[m] = r.normal(0, .006) + (.016 if q > .9 else 0); tilt[m] = (u[m] / l - .5) * r.normal(0, 1) + (v[m] / hh) * r.normal(0, .5); jd[m] = np.minimum(np.minimum(u[m], l - u[m]), v[m]); bed[m] = r.uniform(.3, 1.5)
        for a in e:
            if r.random() < .5:
                L, W = r.uniform(.5, 1.9), r.uniform(.03, .12); du = np.abs((X - a + M / 2) % M - M / 2); dy = (y0 + hh - Y) % M; run = np.maximum(run, np.exp(-(du / W) ** 2) * np.clip(1 - dy / L, 0, 1) * (dy < L) * r.uniform(.3, .8))
    cloud = fbm(n, 4, 291) - .5; grit = fbm(n, 300, 271, 3, 300) - .5; wash = ss(.5, .76, fbm(n, 2, 205, 3, 54)) * ss(.3, .7, fbm(n, 3, 207, 2, 8)); pale = ss(.55, .8, fbm(n, 2, 215, 3, 70))
    joint = ss(.0075, .003, jd) * (.6 + .5 * fbm(n, 20, 241, 3)); edge = np.exp(-np.clip(jd, 0, None) / .03); foot = np.exp(-((Y % hh)) / .1)
    g = .6 * tone * (1 + cloud * .2 + grit * .1 + (long - .5) * .13 * bed + (f3 - .5) * .1) * (1 - .1 * edge) * (1 - .06 * foot) * (1 - .3 * run) * (1 - .26 * wash) * (1 + .08 * pale)
    dirt = np.clip(.4 * edge + .7 * run + .7 * wash, 0, 1); c = np.stack([g * (1 + warm - .004 * dirt), g, g * (1 - warm * 1.6 - .012 * dirt)], -1) * (1 - joint[..., None] * .5); c /= c.reshape(-1, 3).mean(0) / .55; print('limestone mean', c.reshape(-1, 3).mean(0).round(4), 'spread', (c[..., 1].std() / c[..., 1].mean()).round(3))
    Image.fromarray((np.clip(srgb(c), 0, 1) * 255 + .5).astype(np.uint8)).save(f'{out}/albedo.png')
    h = -.004 * joint - .0022 * np.exp(-np.clip(jd, 0, None) / .01) + grit * .0009 + (f3 - .5) * .0018 + tilt * .003; dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / (2 * px); dy = (np.roll(h, 1, 0) - np.roll(h, -1, 0)) / (2 * px); N = np.stack([-dx, -dy, np.ones_like(h)], -1); N /= np.linalg.norm(N, axis=-1, keepdims=True)
    Image.fromarray(((N * .5 + .5) * 255 + .5).astype(np.uint8)).save(f'{out}/normal.png'); ao = 1 - .5 * joint - .1 * edge; ro = np.clip(.84 + grit * .2 + .08 * dirt, .5, 1)
    Image.fromarray((np.clip(np.stack([ao, ro, np.zeros_like(h), .5 + h * 40], -1), 0, 1) * 255 + .5).astype(np.uint8), 'RGBA').save(f'{out}/orm.png')

# ---- stained glass: every pixel belongs to a piece; the lead runs where two pieces meet -------------------------------------------------------------------
RUBY, BLUE, AMBER, GREEN, PALE, VIOLET, SKY, FLESH, OLIVE, ROSE = (.46, .03, .028), (.035, .085, .34), (.66, .37, .09), (.07, .24, .1), (.6, .56, .38), (.19, .09, .27), (.3, .46, .62), (.72, .42, .24), (.3, .32, .1), (.7, .28, .22)
WHITE, BROWN = (.82, .76, .6), (.24, .11, .04)
def shards(H, W, n, seed, sq=1.0):
    """uneven pieces: nearest of n points per picture (by a grid of cells)"""
    r = np.random.default_rng(seed); cy, cx = n, max(2, round(n * W / H / sq)); P = r.random((cy + 2, cx + 2, 2)) * .8 + .1; Y, X = np.mgrid[0:H, 0:W].astype(np.float32); v = Y / H * cy; u = X / W * cx; best = np.full((H, W), 9., np.float32); ID = np.zeros((H, W), np.int32)
    for oy in (-1, 0, 1):
        for ox in (-1, 0, 1):
            i = np.clip(np.floor(v).astype(int) + oy, -1, cy) + 1; j = np.clip(np.floor(u).astype(int) + ox, -1, cx) + 1; d = (v - (i - 1 + P[i, j, 0])) ** 2 + (u - (j - 1 + P[i, j, 1])) ** 2; m = d < best; best = np.where(m, d, best); ID = np.where(m, i * 997 + j, ID)
    return ID
def finish(reg, sub, cols, seed, lead=5, var=.32, free=()):
    H, W = reg.shape; ids = reg.astype(np.int64) * 1000003 + sub; u, inv = np.unique(ids, return_inverse=True); inv = inv.reshape(H, W); r = np.random.default_rng(seed); k = np.exp(r.normal(0, var, len(u))); hue = r.normal(0, .12, (len(u), 3)); C = np.array(cols, np.float32)[reg]
    n = 1024 if H <= 1024 else 2048; s = fbm(n, 6, seed, 5, 40)[:H, :W]; w = fbm(n, 60, seed + 5, 3)[:H, :W]; C = C * (k[inv] * (.62 + .5 * s + .28 * w))[..., None] * np.exp(hue[inv])
    e = np.zeros((H, W), bool)
    for d in range(1, lead):
        e[:, d:] |= inv[:, d:] != inv[:, :-d]; e[d:] |= inv[d:] != inv[:-d]
    for f in free: e &= ~(reg == f)
    a = np.asarray(Image.fromarray((e * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.1))) / 255.; return C * (1 - a[..., None]) + .006 * a[..., None]
W0, H0 = 512, 2048; SP = .872  # the springing of the arch, from the foot
def lights(): # which half a pixel is in, across it -1..1, and meters-like units
    Y, X = np.mgrid[0:H0, 0:W0].astype(np.float32); half = (X >= W0 / 2).astype(int); u = (X % (W0 / 2)) / (W0 / 4) - 1; return Y, X, half, u
def ornament(seed, field, chain, border):
    Y, X, half, u = lights(); q = X % (W0 / 2) - W0 / 4; reg = np.zeros((H0, W0), np.int32); d = 30.; a, b = np.floor((q * 1.25 + Y) / (2 * d) + half * 40), np.floor((q * 1.25 - Y) / (2 * d)); sub = (a * 211 + b + 9000).astype(np.int64); cols = [field[0], field[1], *border, *chain, WHITE]; nb, nc = len(border), len(chain)
    reg = ((a * 3 + b * 5) % 7 == 0).astype(np.int32); ring = lambda m, k, s: (reg.__setitem__(m, k), sub.__setitem__(m, s[m] if hasattr(s, 'shape') else s))
    # one tall composition a light, never a row of the same thing: a quatrefoil over a long almond over a lozenge, on a stem with leaves; the two lights hang theirs at other heights
    stem = np.abs(q + 7 * np.sin(Y / 61.)) < 7; ring(stem, 2 + nb + 1, (np.floor(Y / 66) + 900).astype(np.int64))
    for i in range(24):
        for h in (0, 1): e = 1 if i % 2 else -1; yy = Y - (150 + i * 74 + h * 31); u2, v2 = q * e - 30, yy + 14; ring((half == h) & ((u2 / 26) ** 2 + ((v2 + u2 * .6) / 13) ** 2 < 1), 2 + nb + (1 if i % 3 else 0), 60000 + i * 2 + h)
    for n, (yc, rx, ry, kind) in enumerate([(395, 84, 84, 4), (930, 86, 300, 0), (1450, 72, 118, 1), (1790, 84, 84, 4)]):
        for h in (0, 1):
            yy = Y - yc - (h * 2 - 1) * (26 if n < 3 else 0); t = np.arctan2(yy / ry, q / rx); r = np.hypot(q / rx, yy / ry)
            if kind == 4: r = r / (.78 + .24 * np.abs(np.cos(2 * t)))
            elif kind == 1: r = np.abs(q / rx) + np.abs(yy / ry)
            else: r = np.abs(q / rx) + (yy / ry) ** 2
            here = half == h; seg = (12, 16, 8, 12)[n]; o = 1000 * (n * 2 + h + 1); turn = (n + h) % 2
            ring(here & (r < 1), 2 + nb + (2 if nc > 2 and turn else 0), (np.floor(t / 6.2832 * seg * 1.5) + o + 40).astype(np.int64)); ring(here & (r < .86), 2 + nb + (1 if turn else 0), (np.floor(t / 6.2832 * seg + .5) % seg + o).astype(np.int64)); ring(here & (r < .55), 2 + nb + (0 if turn else 1) if kind else 1, (np.floor(t / 6.2832 * seg) + np.floor(yy / 74) * 20 + o + 400).astype(np.int64)); ring(here & (r < .55) & (np.abs(q) < 13), 2 + nb + nc, (np.floor(yy / 58) + o + 700).astype(np.int64)) if kind == 0 else ring(here & (r < .26), 2 + nb + nc, o + 7)
    B = np.minimum(np.minimum(W0 / 4 - np.abs(q), Y), H0 - Y); idx = np.floor(Y / 40).astype(np.int64); m = B < 40; ring(m & (B > 13), 0, idx * 3 + 5000); reg[m] = 2 + (idx[m] + half[m]) % nb; m2 = B <= 13; reg[m2] = 2 + nb + nc; sub[m2] = (np.floor(Y / 90).astype(np.int64) + 7000)[m2]
    # the head: a round eye over the two lights, petals round a boss, small dark pieces between
    cy = H0 * (1 - .945); rr = np.hypot(X - W0 / 2, Y - cy); tt = np.arctan2(Y - cy, X - W0 / 2); top = Y < H0 * (1 - SP) ; sh = shards(H0, W0, 46, seed + 3)
    m = top & (rr > 84) & (rr < 150); reg[m] = np.array([2, 0, 3, 2 + nb, 1])[sh[m] % 5]; sub[m] = sh[m] + 20000
    m = rr < 84; reg[m] = np.where(rr[m] > 66, 2 + nb + nc, np.where((np.floor(tt[m] / 6.2832 * 12) % 2) == 0, 2, 2 + nb)); sub[m] = (np.floor(tt[m] / 6.2832 * 12) + 30000).astype(np.int64); m = rr < 22; reg[m] = 2 + nb + nc; sub[m] = 31000
    return finish(reg, sub, cols, seed)[:, :]
def scene(seed, paint_fn):
    im = Image.new('I', (W0, H0), 0); D = ImageDraw.Draw(im); cols, size = [], {}
    def add(c, n, sq=1.0): cols.append(c); size[len(cols) - 1] = (n, sq); return len(cols) - 1
    free = paint_fn(D, add) or (); reg = np.asarray(im).astype(np.int32); sub = np.zeros_like(reg, dtype=np.int64)
    for (n, sq) in set(size.values()):
        s = shards(H0, W0, n, seed + n, sq); m = np.isin(reg, [k for k, v in size.items() if v == (n, sq)]); sub[m] = s[m]
    return finish(reg, sub, cols, seed, lead=4, var=.26, free=free)
def curve(p, n=14):
    """a soft line through points (Catmull-Rom, closed)"""
    P = np.array(p, float); o = []
    for i in range(len(P)):
        a, b, c, d = P[i - 1], P[i], P[(i + 1) % len(P)], P[(i + 2) % len(P)]
        for t in np.linspace(0, 1, n, endpoint=False): o.append(tuple(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)))
    return o
def man(D, add, x, foot, h, robe, cloak, halo=None, beard=BROWN, look=1, arm=None, hood=None):
    """a robed man, `h` high, feet at `foot`; `arm`: where his raised hand is"""
    u = h / 100.; P = lambda q: curve([(x + a * u * look, foot - b * u) for a, b in q])
    if halo: k = add(halo, 60); D.ellipse([x - 11 * u, foot - 104 * u, x + 13 * u, foot - 80 * u], fill=k)
    k = add(robe, 44, .5); D.polygon(P([(-15, 0), (-16, 20), (-12, 45), (-13, 66), (-7, 79), (5, 80), (12, 70), (12, 45), (17, 18), (18, 0), (6, 3)]), fill=k)
    for a in (-9, -3, 4, 10): k = add(tuple(v * (.6 if a % 2 else 1.3) for v in robe), 26, .4); D.polygon([(x + (a - 1.6) * u * look, foot - 4 * u), (x + (a + 1.4) * u * look, foot - 2 * u), (x + (a * .6 + 1) * u * look, foot - 52 * u)], fill=k)
    k = add(cloak, 38, .6); D.polygon(P([(-17, 6), (-20, 34), (-17, 64), (-9, 79), (4, 80), (9, 72), (-1, 58), (-7, 36), (-10, 10)]), fill=k); k = add(tuple(v * .7 for v in cloak), 38, 1.6); D.polygon(P([(-14, 52), (-3, 46), (13, 60), (12, 70), (2, 62)]), fill=k)
    if arm:
        ax, ay = arm; k = add(robe, 50); D.line([(x + 8 * u * look, foot - 72 * u), ((x + 8 * u * look + ax) / 2 + 3 * u * look, (foot - 72 * u + ay) / 2 + 6 * u), (ax, ay)], fill=k, width=int(8 * u), joint='curve'); k = add(FLESH, 9); D.ellipse([ax - 3.4 * u, ay - 4 * u, ax + 3.4 * u, ay + 4 * u], fill=k)
    L = lambda a: x + a * u * look; box = lambda a, b, c, d: [min(L(a), L(c)), foot - d * u, max(L(a), L(c)), foot - b * u]
    k = add(hood or beard, 7); D.ellipse(box(-8, 79, 7, 100), fill=k); k = add(FLESH, 3); D.ellipse(box(-4, 79.5, 7, 97), fill=k); k = add(tuple(v * 1.5 for v in beard), 7); D.polygon(P([(-4, 84), (0, 82.5), (3, 84), (6.5, 83), (6, 77), (2, 71), (-3, 77)]), fill=k)
    k = add((.05, .03, .02), 3)  # the face is painted on: brows, eyes, the line of the nose, the mouth
    for a, b, c, d in ((-1.5, 91.2, 1.2, 91.9), (3.2, 91.2, 5.8, 91.9), (-.8, 89.2, .8, 90.2), (3.8, 89.2, 5.2, 90.2), (2.4, 86.4, 2.9, 91), (1.2, 84.6, 4.2, 85.1)): D.rectangle(box(a, b, c, d), fill=k)
def land(D, add, sky, hills, ground, r):
    n = 9
    for i in range(n): k = add(tuple(np.array(sky[0]) * (1 - i / n) + np.array(sky[1]) * i / n), 34, 2.4); y = i * 1500 / n; D.polygon([(-9, y - 50), *[(x, y + 34 * np.sin(x / 90. + i * 1.7)) for x in range(0, W0 + 20, 16)], (W0 + 9, H0), (-9, H0)], fill=k)
    for j, c in enumerate(hills): k = add(c, 30, 1.8); y = 980 + j * 150; D.polygon([(-9, H0), *[(x, y - 90 * np.sin(x / (120. + 30 * j) + j * 2.1 + r) - 30 * np.sin(x / 41. + j)) for x in range(-9, W0 + 20, 12)], (W0 + 9, H0)], fill=k)
    for j, c in enumerate(ground): k = add(c, 34, 1.5); y = 1500 + j * 120; D.polygon([(-9, H0), *[(x, y + 24 * np.sin(x / 70. + j * 1.3)) for x in range(-9, W0 + 20, 12)], (W0 + 9, H0)], fill=k)
def leaves(D, add, pts, cs, r, s):
    for x, y in pts: k = add(cs[r.integers(len(cs))], 7); a = r.uniform(0, 3.14); q = s * r.uniform(.7, 1.3); c, d = np.cos(a), np.sin(a); D.polygon(curve([(x + c * q, y + d * q), (x - d * q * .5, y + c * q * .5), (x - c * q, y - d * q), (x + d * q * .5, y - c * q * .5)], 6), fill=k)
def base(D, add, c):  # a dedication panel under each light, a narrow border round all
    for h in (0, 1):
        x = h * 256; k = add(OLIVE, 60); D.rectangle([x + 14, 1850, x + 242, 2032], fill=k); k = add(WHITE, 5); D.rectangle([x + 34, 1880, x + 222, 2002], fill=k)
        for y in range(0, H0, 58):
            for q in (x, x + 242): k = add(c[(y // 58 + h) % len(c)], 1); D.rectangle([q, y, q + 13, y + 57], fill=k)
def sword(D, add):
    r = np.random.default_rng(5); land(D, add, [(.16, .22, .5), (.86, .6, .3)], [(.2, .13, .34), (.3, .2, .32)], [(.34, .3, .1), (.24, .24, .08), (.17, .12, .05)], .4); leaves(D, add, [(r.uniform(0, W0), abs(r.normal(0, 190))) for _ in range(120)], [GREEN, OLIVE, (.12, .4, .12)], r, 34)
    for i, x in enumerate((476, 310, 392)): k = add(BROWN, 9); D.line([(x + 26, 760 - i * 30), (x + 34, 1700)], fill=k, width=9); k = add((.75, .75, .7), 5); D.polygon([(x + 17, 772 - i * 30), (x + 26, 700 - i * 30), (x + 35, 772 - i * 30)], fill=k)
    k = add(RUBY, 40); D.polygon(curve([(345, 720), (430, 700), (500, 740), (496, 850), (420, 830), (345, 860)]), fill=k); man(D, add, 468, 1660, 600, OLIVE, VIOLET, look=-1); man(D, add, 322, 1700, 620, AMBER, GREEN, look=-1, hood=RUBY); man(D, add, 398, 1790, 650, ROSE, BLUE, look=-1, hood=WHITE)
    man(D, add, 112, 1810, 980, WHITE, RUBY, halo=AMBER, look=1, arm=(196, 900)); k = add((.8, .82, .8), 6); D.polygon([(188, 890), (204, 890), (214, 500), (206, 460), (198, 500)], fill=k); k = add(AMBER, 5); D.rectangle([164, 882, 230, 900], fill=k); base(D, add, [AMBER, BLUE])
def bush(D, add):
    r = np.random.default_rng(8); land(D, add, [(.1, .12, .36), (.6, .42, .5)], [(.14, .16, .38), (.24, .15, .3)], [(.3, .24, .1), (.2, .2, .07), (.14, .1, .05)], 2.2); leaves(D, add, [(r.uniform(0, W0), abs(r.normal(0, 150))) for _ in range(90)], [GREEN, OLIVE, (.06, .24, .16)], r, 34)
    k = add(BROWN, 14, .4); D.polygon([(372, 1640), (388, 1300), (330, 1080), (392, 1240), (400, 980), (412, 1240), (470, 1090), (410, 1310), (424, 1640)], fill=k)
    leaves(D, add, [(390 + r.normal(0, 62), 1120 + r.normal(0, 150)) for _ in range(90)], [GREEN, OLIVE, (.1, .36, .1)], r, 30)
    for i in range(26):
        x, y, s = 390 + r.normal(0, 58), 1270 - i * 17, r.uniform(46, 90); k = add([RUBY, (.95, .34, .04), (1., .66, .14), (1., .8, .36)][min(3, int(r.integers(0, 4)))], 5); D.polygon(curve([(x - s * .3, y), (x - s * .22, y - s * .8), (x + s * .1, y - s * 1.9), (x + s * .12, y - s * .9), (x + s * .34, y - s * .2), (x, y + s * .2)], 8), fill=k)
    man(D, add, 124, 1810, 960, (.62, .52, .3), (.1, .3, .5), halo=None, beard=(.6, .58, .5), look=1, arm=(204, 1010)); k = add(BROWN, 8); D.line([(214, 930), (226, 1830)], fill=k, width=11); base(D, add, [GREEN, AMBER])
def stained(out):
    A = [ornament(3, [PALE, (.5, .55, .34)], [RUBY, BLUE, AMBER], [RUBY, AMBER, BLUE]), ornament(8, [(.6, .5, .26), (.46, .4, .2)], [GREEN, RUBY, PALE], [GREEN, AMBER, VIOLET]), scene(21, sword), scene(22, bush)]
    c = np.concatenate(A, 1); print('stained mean', c.reshape(-1, 3).mean(0).round(3)); Image.fromarray((np.clip(srgb(np.clip(c, 0, 1)), 0, 1) * 255 + .5).astype(np.uint8)).resize((1024, 1024), Image.LANCZOS).save(out)  # (a centimeter a pixel)
if __name__ == '__main__': {'marble': marble, 'limestone': limestone, 'stained': stained}[sys.argv[1]](sys.argv[2])
