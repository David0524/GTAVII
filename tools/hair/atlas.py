"""The hair atlas every groom shares (our own procedural work, no source images).
    python3 -I tools/hair/atlas.py public/characters/hair/atlas.webp [preview.png]
1024 x 1024, 8 columns x 2 rows of 128 x 512 tiles, root at the top, tip at the bottom:
  row 0  0-1 dense straight, 2-3 medium, 4 sparse, 5 fine short wisps, 6-7 locks that gather to a point
  row 1  0-1 dense tight coils, 2-3 open coil tufts, 4-5 loose curl, 6-7 cropped hair (short strands all over)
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

def straight(count, w=(.7, 1.5), lo=.6, gather=0.0, amp=(.3, 2.2), minlen=0):
    t = tile()
    # sub-clumps: strands lean to a few centres, so the card has partings instead of an even comb
    cen = np.sort(rng.uniform(.1, .9, 6)) * W
    for k in range(count):
        z = (k / count) ** 1.0
        x0 = rng.uniform(.03, .97) * W; e = 1 - abs(x0 / W - .5) * 2
        L = H * min(.995, rng.uniform(lo, 1.0) * (.8 + .2 * e)); y0 = rng.uniform(0, 6) if k > count * .15 else 0
        c = cen[np.argmin(abs(cen - x0))]
        xs, ys, v = path(x0, y0, L, rng.uniform(*amp), rng.uniform(.6, 2.6), rng.uniform(-5, 5))
        xs = xs + (c - xs) * (.35 * v ** 1.3); xs = xs + (W * .5 - xs) * gather * v ** 1.6
        wd = rng.uniform(*w) * (1 - .65 * v ** 2)
        stroke(t, xs, ys, wd * .5, z, rng.beta(2.2, 2.2), rng.uniform())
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
        tone, idn = rng.beta(2.2, 2.2), rng.uniform(); wd = rng.uniform(*w) * (1 - .5 * v)
        f = np.cos(a) > -.2  # the front half of each turn sits over the back half
        for m, dz in ((~f, -.12), (f, .05)): stroke(t, xs[m], np.clip(ys[m], 0, H), wd[m] * .5, z + dz, tone, idn)
    return t

def crop():
    t = tile()
    for k in range(1500):
        x, y = rng.uniform(0, W), rng.uniform(-8, H); L = rng.uniform(14, 34); v = np.linspace(0, 1, 40); lean = rng.normal(0, 5)
        stroke(t, x + lean * v, y + L * v, (1.05 * (1 - .7 * v)) * .5, rng.uniform(), rng.beta(2.2, 2.2), rng.uniform())
    return t

JOBS = [[(straight, (320,), dict(w=(.9, 1.8))), (straight, (320,), dict(w=(.9, 1.8), amp=(.5, 3.2))), (straight, (120,), dict(lo=.5)), (straight, (120,), dict(lo=.5, amp=(.6, 3.6))),
         (straight, (20,), dict(w=(.6, 1.1), lo=.45, amp=(1, 6))), (straight, (38,), dict(w=(.5, .95), lo=.25, amp=(.3, 2))), (straight, (210,), dict(gather=.86, lo=.7)), (straight, (150,), dict(gather=.95, lo=.6, amp=(.5, 4)))],
        [(coil, (105, (5, 10), (11, 18)), dict(w=(1, 1.7))), (coil, (105, (4, 9), (9, 16)), dict(w=(1, 1.7))), (coil, (30, (5, 11), (11, 19)), {}), (coil, (18, (6, 13), (12, 22)), {}),
         (coil, (120, (7, 14), (60, 110)), dict(edge=.6, frizz=.35, w=(1, 1.8))), (coil, (45, (8, 16), (60, 120)), dict(edge=.7, frizz=.4)), (crop, (), {}), (crop, (), {})]]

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
