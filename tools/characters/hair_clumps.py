"""Hair-card clump texture, generated (no source image; CC0 as our own work). The same layout as hair_strands.py: 4
variants side by side, 128x512 each in a 512x512 RGBA, root at row 0; R strand brightness, G strand shading (darker
between strands and toward the root), A coverage.

Unlike hair_strands (thin strands, all of the detail in alpha), a clump here is SOLID in its core: the strand detail
is in R/G, and only the clump's edges and its tip break up into single strands. Cards whose alpha is mostly gaps cut
out into stacked flat sheets and straw at 85 mm (oversight boards 101-110); game hair cards are dense clumps with
feathered silhouettes.

Variants: 0 broad dense clump (the scalp-covering layers), 1 tapered lock, 2 lock splitting into two tips,
3 wisps (sparse fine strands: hairline baby hairs, flyaways).
    python3 -I tools/characters/hair_clumps.py public/characters/hair_clumps.png
"""
import sys
import numpy as np
from PIL import Image, ImageDraw

SS = 4                      # supersampling
W, H = 128, 512             # one variant
rng = np.random.default_rng(1974)


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def variant(kind):
    cov = Image.new('L', (W * SS, H * SS), 0)
    bri = Image.new('L', (W * SS, H * SS), 0)
    dc, db = ImageDraw.Draw(cov), ImageDraw.Draw(bri)
    if kind == 0:   n, spread, tips, core, lenr = 520, 0.44, [0.5], 0.80, (0.82, 1.0)
    elif kind == 1: n, spread, tips, core, lenr = 380, 0.36, [0.5], 0.62, (0.7, 1.0)
    elif kind == 2: n, spread, tips, core, lenr = 400, 0.40, [0.34, 0.68], 0.66, (0.7, 1.0)
    else:           n, spread, tips, core, lenr = 70, 0.42, [0.5], 0.0, (0.25, 0.75)
    for s in range(n):
        # root position across the card: dense in the middle, thinner toward the edges
        x0 = 0.5 + rng.normal(0, spread / 2.2)
        if not 0.03 < x0 < 0.97:
            continue
        tip = tips[int(rng.integers(len(tips)))] if len(tips) > 1 else tips[0]
        tip = tips[0] if len(tips) > 1 and x0 < 0.5 else tip
        L = rng.uniform(*lenr)
        edge = abs(x0 - 0.5) / 0.5                      # 0 centre, 1 edge
        # strands at the edge are shorter and wander more (the clump's feathered outline)
        L *= 1 - 0.25 * edge * rng.random()
        conv = rng.uniform(0.35, 0.8) if kind != 3 else rng.uniform(0, 0.3)
        wav_a, wav_l, wav_p = rng.uniform(0.002, 0.012) * (3 if kind == 3 else 1), rng.uniform(0.15, 0.4), rng.uniform(0, 6.28)
        wid = rng.uniform(0.55, 1.0) * (0.6 if kind == 3 else 1.0)
        b = int(np.clip(rng.normal(0.62, 0.16), 0.15, 1.0) * 255)
        pts = []
        for i in range(48 + 1):
            v = L * i / 48
            x = x0 + (tip - x0) * conv * smooth(0.25, 1.0, v / max(L, 1e-3)) + wav_a * np.sin(wav_p + v / wav_l * 6.283)
            pts.append((x * W * SS, v * H * SS))
        # taper: draw in pieces, width falling to the tip
        for i in range(len(pts) - 1):
            t = i / (len(pts) - 1)
            w = max(1, int(round(wid * SS * (1.25 - 0.75 * t))))
            dc.line([pts[i], pts[i + 1]], fill=255, width=w)
            db.line([pts[i], pts[i + 1]], fill=b, width=w)
    A = np.asarray(cov.resize((W, H), Image.LANCZOS)).astype(np.float32) / 255
    R = np.asarray(bri.resize((W, H), Image.LANCZOS)).astype(np.float32) / 255
    R = np.where(A > 1e-3, R / np.maximum(A, 1e-3), 0)
    yy, xx = np.mgrid[0:H, 0:W]
    u, v = (xx + 0.5) / W, (yy + 0.5) / H
    if core > 0:
        # the solid core: a lens from the root narrowing to the tip, under the strands; its edge is soft so the
        # strands, not the core, make the silhouette
        half = core / 2 * (1 - 0.8 * smooth(0.15, 0.95, v))
        ctr = np.full_like(u, 0.5) if len(tips) == 1 else 0.5 + (np.where(u < 0.5, tips[0], tips[1]) - 0.5) * smooth(0.4, 1, v)
        d = np.abs(u - ctr)
        coreA = (1 - smooth(half * 0.7, half + 0.02, d)) * (1 - smooth(0.7, 0.92, v))
        A = np.maximum(A, coreA * 0.98)
        R = np.where(R > 0, R, 0.55)
    # G: strand shading: dark in the gaps between strands within the core, darker at the root
    G = np.clip(0.55 + 0.45 * np.clip(R, 0, 1), 0, 1) * (0.7 + 0.3 * smooth(0, 0.25, v))
    return np.dstack([np.clip(R, 0, 1), G, np.clip(A, 0, 1)])


out = np.zeros((512, 512, 4), np.uint8)
for k in range(4):
    vv = variant(k)
    # 128 x 512 per variant, placed at x = k*128 (the 512x512 sheet holds four)
    out[:, k * 128:(k + 1) * 128, 0] = (vv[..., 0] * 255).astype(np.uint8)
    out[:, k * 128:(k + 1) * 128, 1] = (vv[..., 1] * 255).astype(np.uint8)
    out[:, k * 128:(k + 1) * 128, 2] = (vv[..., 1] * 255).astype(np.uint8)
    out[:, k * 128:(k + 1) * 128, 3] = (vv[..., 2] * 255).astype(np.uint8)
Image.fromarray(out, 'RGBA').save(sys.argv[1])
print('wrote', sys.argv[1])
