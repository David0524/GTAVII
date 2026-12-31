"""The hair atlas every groom shares (our own procedural work, no source images).
    python3 -I tools/hair/atlas.py public/characters/hair_atlas.webp [preview.png]
1024 x 1024, 8 columns x 2 rows of 128 x 512 tiles, root at the top, tip at the bottom:
  row 0  0-1 dense straight, 2-3 medium, 4 sparse, 5 separate tapering hairs (the hairline), 6 locks that gather to a point, 7 small curls in tufts (tightly coiled hair)
  row 1  0-1 dense tight coils, 2-3 open coil tufts, 4-5 loose curl, 6 cropped hair (short strands all over), 7 separate small curls
R per-strand tone, G depth inside the card (0 underneath .. 1 on top), B a second per-strand random (grey strands, highlight
shift), A coverage. RGB is spread under the empty texels so the mips stay clean. Drawn at 4x and box-filtered.
"""
import sys
import numpy as np
from PIL import Image

W, H, SS = 128, 512, 3
rng = np.random.default_rng(1974)

def tile():
    return dict(z=np.full((H * SS, W * SS), -1.0), a=np.zeros((H * SS, W * SS)), r=np.full((H * SS, W * SS), .5), b=np.full((H * SS, W * SS), .5))

def stroke(t, xs, ys, wid, z, tone, idn, alpha=1.0):
    """a polyline (tile px) with per-point width; higher z covers lower"""
    xs, ys, wid = xs * SS, ys * SS, wid * SS
    n = len(xs)
    for i in range(n):
        w = max(wid[i], .35) + .5; x, y = xs[i], ys[i]
        x0, x1, y0, y1 = int(x - w), int(x + w) + 2, int(y - w), int(y + w) + 2
        if x1 <= 0 or y1 <= 0 or x0 >= W * SS or y0 >= H * SS: continue
        x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, W * SS), min(y1, H * SS)
        yy, xx = np.mgrid[y0:y1, x0:x1]
        d = np.hypot(xx - x, yy - y)
        c = np.clip(w - d, 0, 1) * alpha
        s = np.s_[y0:y1, x0:x1]
        zz = z + .06 * np.clip(1 - (d / w) ** 2, 0, 1)
        top = (c > .5) & (zz > t['z'][s])
        t['z'][s][top] = zz[top]; t['r'][s][top] = tone; t['b'][s][top] = idn
        t['a'][s] = np.maximum(t['a'][s], c)

def path(x0, y0, y1, amp, freq, drift, step=.5):
    n = max(4, int((y1 - y0) / step)); v = np.linspace(0, 1, n); ys = y0 + (y1 - y0) * v
    ph = rng.uniform(0, 6.28); return x0 + amp * np.sin(ph + freq * 6.28 * v) + drift * v ** 1.5, ys, v

def straight(count, w=(.7, 1.5), lo=.5, gather=0.0, amp=(.3, 2.2), clumps=9, base=0.0):
    """strands gathered in small clumps (1-2 mm on a head): at a metre a pixel is half a millimetre, so what the eye gets is the
    clumps: their gaps, their uneven ends, one lighter than the next. base: share of loose dark strands under them"""
    t = tile(); nb = int(count * base)
    for k in range(nb):
        x0 = rng.uniform(.04, .96) * W; L = H * rng.uniform(.35, .8); xs, ys, v = path(x0, rng.uniform(20, 110), L, rng.uniform(*amp), rng.uniform(.6, 2.6), rng.uniform(-5, 5))
        stroke(t, xs, ys, rng.uniform(*w) * (1 - .65 * v ** 2) * .5, .22 * k / nb, .35 * rng.beta(2.2, 2.2) + .08, rng.uniform())
    cen = (np.arange(clumps) + .5 + rng.uniform(-.32, .32, clumps)) / clumps * .92 + .04; order = rng.permutation(clumps)
    for q, c in enumerate(cen):
        e = 1 - abs(c - .5) * 2; Lc = H * min(.99, rng.uniform(lo, 1.02) * (.78 + .24 * e)); tc = float(np.clip(rng.normal(.55, .17), .15, .95)); zc = .3 + .55 * order[q] / clumps
        rs = rng.uniform(0, 70)  # roots start raggedly, like the ends
        cd, ca, cf, cp = rng.uniform(-9, 9), rng.uniform(1, 4.5), rng.uniform(.5, 1.5), rng.uniform(0, 6.28); wc = W / clumps * rng.uniform(.75, 1.35); n = max(3, int((count - nb) * .9 / clumps * wc / (W / clumps)))
        for k in range(n):
            o = rng.uniform(-.5, .5); y0 = rs + rng.uniform(0, 45); L = Lc * rng.uniform(.72, 1.0); xs, ys, v = path(c * W + o * wc, y0, max(y0 + 30, L), rng.uniform(*amp) * .6, rng.uniform(.6, 2.6), 0)
            pull = np.clip(ys / Lc, 0, 1) ** 1.4 * .72; xs = xs + (c * W - xs) * pull + ca * np.sin(cp + cf * 6.28 * v) * v + cd * v ** 1.5; xs = xs + (W * .5 - xs) * gather * v ** 1.6
            stroke(t, xs, ys, rng.uniform(*w) * (1 - .65 * v ** 2) * .5, zc + .12 * (1 - 2 * abs(o)) + .02 * rng.uniform(), np.clip(tc + rng.normal(0, .13), 0, 1), rng.uniform())
    for k in range(int(count * .08)):
        L = H * rng.uniform(.4, .98); xs, ys, v = path(rng.uniform(.05, .95) * W, 0, L, rng.uniform(1, 6), rng.uniform(.5, 2), rng.uniform(-14, 14))
        stroke(t, xs, ys, rng.uniform(.7, 1.2) * (1 - .6 * v) * .5, .97, rng.beta(2.2, 2.2), rng.uniform())
    return t

def smooth(n, k):
    """a random walk's low-pass: k independent knots over n points, about -1 .. 1"""
    return np.interp(np.linspace(0, k - 1, n), np.arange(k), rng.normal(0, .6, k))

def coil(count, rad, pitch, w=(.8, 1.5), edge=1.0, frizz=1.0):
    """coils: every turn's radius, pitch and lean wander, so the mass reads as frizz and not as telephone cord"""
    t = tile()
    for k in range(count):
        z = k / count; x0 = rng.uniform(.1, .9) * W; r = rng.uniform(*rad); p = rng.uniform(*pitch)
        e = 1 - abs(x0 / W - .5) * 2; L = H * rng.uniform(.4, .97) * (1 - edge * .45 * (1 - e)); turns = L / p
        n = int(turns * 6.283 * r * 2.2 + L * 2); v = np.linspace(0, 1, n); kn = max(4, int(turns * .9))
        a = np.cumsum(np.clip(1 + .75 * frizz * smooth(n, kn), .15, 3)); a = a / a[-1] * turns * 6.283 + rng.uniform(0, 6.28)
        rr = r * np.clip(1 + .8 * frizz * smooth(n, kn), .15, 2.2) * (1 - .3 * v)
        xs = x0 + rr * np.sin(a) + 11 * smooth(n, max(4, int(L / 60))); ys = v * L + rr * .7 * np.cos(a) + 5 * frizz * smooth(n, kn)
        tone, idn = np.clip(rng.normal(.25 + .5 * z, .16), 0, 1), rng.uniform(); wd = rng.uniform(*w) * (1 - .5 * v)
        f = np.cos(a) > -.2  # the front half of each turn sits over the back half
        for m, dz in ((~f, -.12), (f, .05)): stroke(t, xs[m], np.clip(ys[m], 0, H), wd[m] * .5, z + dz, tone, idn)
    return t

def singles(count=7):
    """the hairline: a few hairs a card, never a comb: each with its own length, lean and curve, thick at the root and
    drawn out to nothing"""
    t = tile()
    for k in range(count):
        x0 = (k + .5 + rng.uniform(-.38, .38)) / count * W * .8 + W * .1; y0 = rng.uniform(0, 230); L = rng.uniform(210, 480); y1 = min(H - 4, y0 + L)
        n = int((y1 - y0) * 2); v = np.linspace(0, 1, n); lean = rng.normal(0, 15); bend = rng.normal(0, 12)
        xs = np.clip(x0 + lean * v + bend * v ** 2, 5, W - 5)
        stroke(t, xs, y0 + (y1 - y0) * v, rng.uniform(2.5, 3.8) * (1 - v) ** .75 * np.minimum(1, v * 12 + .5) * .5, .5 + .4 * k / count, rng.beta(2.2, 2.2), rng.uniform())
    return t

def curls(count=34):
    """the hairline of coiled hair: separate small curls, half a turn to one and a half, drawn to the scale of the card (not stretched)"""
    t = tile()
    for k in range(count):
        x0, y0 = rng.uniform(16, W - 16), (k + rng.uniform(0, 1)) / count * H; r0 = rng.uniform(7, 14); turns = rng.uniform(.5, 1.5); d = rng.choice([-1, 1]); n = int(turns * 6.283 * r0 * 2.5)
        v = np.linspace(0, 1, n); a = rng.uniform(0, 6.28) + d * turns * 6.283 * v; rr = r0 * (1 - .55 * v)
        stroke(t, x0 + rr * np.cos(a) + rng.normal(0, 6) * v, np.clip(y0 + rr * np.sin(a) + rng.normal(0, 6) * v, 0, H - 4), rng.uniform(2.2, 3.4) * (1 - .8 * v) * .5, k / count, rng.beta(2.2, 2.2), rng.uniform())
    return t

def frizz(count=460):
    """the mass of tightly coiled hair a centimetre at a time: small curls and broken turns in loose tufts, holes between them, thinning out
    toward the card's sides; the same all the way down, so any piece of it will do"""
    t = tile(); tufts = [(rng.uniform(.26, .74) * W, (q + rng.uniform(.1, .9)) / 44 * H, rng.uniform(13, 24), float(np.clip(rng.normal(.5, .16), .15, .9)), rng.uniform()) for q in range(44)]
    for k in range(count):
        cx, cy, R, tone, z = tufts[rng.integers(44)]; x0, y0 = np.clip(cx + rng.normal(0, .62) * R, 12, W - 12), cy + rng.normal(0, .62) * R; r0 = rng.uniform(4, 11); turns = rng.uniform(.45, 1.9); d = rng.choice([-1, 1]); n = int(turns * 6.283 * r0 * 2.5) + 8
        v = np.linspace(0, 1, n); a = rng.uniform(0, 6.28) + d * turns * 6.283 * v; rr = r0 * (1 - .5 * v) * (1 + .25 * smooth(n, 5)); sq = rng.uniform(.55, 1); lx, ly = rng.normal(0, 9), rng.normal(0, 9)
        stroke(t, x0 + rr * np.cos(a) * sq + lx * v, np.clip(y0 + rr * np.sin(a) + ly * v, 0, H - 4), rng.uniform(1.5, 2.6) * (1 - .6 * v) * .5, .6 * z + .4 * k / count, np.clip(tone + rng.normal(0, .15), 0, 1), rng.uniform())
    return t

def crop():
    t = tile()
    for k in range(1500):
        x, y = rng.uniform(0, W), rng.uniform(-8, H); L = rng.uniform(14, 34); v = np.linspace(0, 1, 40); lean = rng.normal(0, 5)
        stroke(t, x + lean * v, y + L * v, (1.05 * (1 - .7 * v)) * .5, rng.uniform(), rng.beta(2.2, 2.2), rng.uniform())
    return t

JOBS = [[(straight, (300,), dict(w=(.9, 1.8), base=.35)), (straight, (300,), dict(w=(.9, 1.8), amp=(.5, 3.2), base=.35, clumps=7)), (straight, (150,), dict(lo=.4, clumps=6, w=(.9, 1.6))), (straight, (130,), dict(lo=.4, amp=(.6, 3.6), clumps=5, w=(.9, 1.6))),
         (straight, (16,), dict(w=(1, 1.7), lo=.45, amp=(1, 6), clumps=8)), (singles, (), {}), (straight, (210,), dict(gather=.86, lo=.7, base=.2)), (frizz, (), {})],
        [(coil, (60, (7, 14), (15, 26)), dict(w=(1.6, 2.8))), (coil, (60, (6, 12), (13, 22)), dict(w=(1.5, 2.6))), (coil, (20, (8, 16), (16, 30)), dict(w=(1.5, 2.6))), (coil, (12, (9, 18), (18, 34)), dict(w=(1.4, 2.4))),
         (coil, (80, (7, 14), (60, 110)), dict(edge=.6, frizz=.35, w=(1.2, 2.2))), (coil, (34, (8, 16), (60, 120)), dict(edge=.7, frizz=.4, w=(1.2, 2.2))), (crop, (), {}), (curls, (), {})]]

def finish(t):
    f = lambda m: m.reshape(H, SS, W, SS).mean((1, 3))
    A = t['a']; hit = A > .3; z = np.where(hit, np.clip(t['z'], 0, 1), 0)
    a = f(A); wsum = f(hit.astype(float)); out = [np.where(wsum > 0, f(np.where(hit, m, 0)) / np.maximum(wsum, 1e-6), 0) for m in (t['r'], z, t['b'])]
    know = wsum > .02
    for _ in range(40):  # spread colour under the gaps
        if know.all(): break
        k = np.pad(know.astype(float), 1); s = k[:-2, 1:-1] + k[2:, 1:-1] + k[1:-1, :-2] + k[1:-1, 2:]
        new = (~know) & (s > 0)
        for i in range(3):
            m = np.pad(np.where(know, out[i], 0), 1); q = m[:-2, 1:-1] + m[2:, 1:-1] + m[1:-1, :-2] + m[1:-1, 2:]
            out[i] = np.where(new, q / np.maximum(s, 1), out[i])
        know |= new
    for i, d in enumerate((.5, .3, .5)): out[i] = np.where(know, out[i], d)
    # a clear margin so neighbouring tiles don't bleed into each other's mips
    a[:, :2] = 0; a[:, -2:] = 0; a[-3:] = 0
    return np.dstack([*out, a])

def one(j):
    global rng
    i, (f, a, k) = j; rng = np.random.default_rng(1974 + i); return finish(f(*a, **k))

from multiprocessing import Pool
with Pool() as pool: T = pool.map(one, list(enumerate(JOBS[0] + JOBS[1])), chunksize=1)
img = np.vstack([np.hstack(T[:8]), np.hstack(T[8:])])
im = Image.fromarray((np.clip(img, 0, 1) * 255 + .5).astype(np.uint8), 'RGBA')
im.save(sys.argv[1], quality=88, method=6, exact=True, alpha_quality=95)
print(im.size, [round(float(img[r * H:(r + 1) * H, c * W:(c + 1) * W, 3].mean()), 2) for r in range(2) for c in range(8)])
if len(sys.argv) > 2:
    bg = np.array([.75, .72, .68]); c = np.repeat((.08 + .35 * img[..., :1] * (.35 + .65 * img[..., 1:2])), 3, 2) * np.array([1.2, 1, .8]); a = img[..., 3:]
    Image.fromarray((np.clip(c * a + bg * (1 - a), 0, 1) * 255).astype(np.uint8)).save(sys.argv[2])
