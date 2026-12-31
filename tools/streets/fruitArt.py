"""Single fruit and vegetables for the stand on Ninth Avenue: the skins of 30 scanned pieces and two drawn heads, unrolled side by side, and how far each bulges, for the mesh.
  python3 -I tools/streets/fruitArt.py <out folder> <scans.npz from scanPoints.py>   ->  fruit_color.png, fruit_normal.png (2048 x 2048, 4 x 8 cells of 512 x 256), fruit_shape.json
A cell runs once round the stem (across) and from the stem end to the other (down). Long pieces are pressed to a ball first (their `tall`), so that every point is seen from the middle."""
import json, os, sys
import numpy as np
from PIL import Image
out, src = sys.argv[1:3]; here = os.path.dirname(os.path.abspath(__file__)); code = open(here + '/produceArt.py').read().split('# scans for a crate')[0]; sys.argv = ['x', out]; exec(code) # the drawn heads' own color and leaves (leafy), noise, blur
W, H = 512, 256; CLOUD = np.load(src); green = lambda c: np.stack([c[:, 0] * .115 + c[:, 1] * .3 + .006, c[:, 0] * .235 + c[:, 1] * .8 + .012, c[:, 0] * .035 + c[:, 2]], -1)
# name, scale, tint, roughness
CELLS = [('orange_d01', .98, (.98, .92, 1.5), .62), ('orange_f01', 1.1, (.98, .92, 1.5), .62), ('orange_j01', 1.06, (.98, .92, 1.5), .62), ('apple_c01', .98, (.7, .9, .85), .42), ('apple_q01', 1.05, (.7, .9, .85), .42), ('apple_r01', 1.05, (.7, .9, .85), .42), ('apple_s01', 1.1, (.7, .9, .85), .42),
         ('tomato_a01', 1.12, (.86, 1.15, 1.6), .4), ('tomato_b01', 1.12, (.86, 1.15, 1.6), .4), ('tomato_e01', 1.15, (.86, 1.15, 1.6), .4), ('tomato_h01', 1.2, (.86, 1.15, 1.6), .4), ('bellPepper_a01', .85, green, .38), ('bellPepper_b01', .92, green, .38), ('bellPepper_d01', .85, green, .38),
         ('lemon_a07', .72, (.84, .84, 1.2), .55), ('lemon_a09', .72, (.84, .84, 1.2), .55), ('lemon_a11', .7, (.84, .84, 1.2), .55), ('onion_a01', .82, (1.15, 1.35, .8), .6), ('onion_b01', .86, (1.15, 1.35, .8), .6), ('potato_j01', .84, (.72, .82, 1.1), .9), ('potato_a01', .85, (.72, .82, 1.1), .9), ('potato_d01', .8, (.72, .82, 1.1), .9), ('potato_f01', .82, (.72, .82, 1.1), .9),
         ('peach_c01', .82, (.8, 1.15, 1.0), .85), ('peach_d01', .84, (.8, 1.15, 1.0), .85), ('peach_f01', .86, (.8, 1.15, 1.0), .85), ('eggplant_a01', .72, (2.1, 1.05, 1.9), .3), ('eggplant_c01', .66, (2.1, 1.05, 1.9), .3), ('corn_a01', 1.15, (1, 1, 1), .8), ('apple_redDelicous_a01', .9, (.7, .9, .85), .4)]
# reflectance the skins are brought to, GUESSED after the same goods in daylight photographs
AIM = dict(orange=(.5, .2, .035), apple=(.27, .045, .028), tomato=(.36, .05, .028), bellPepper=(.06, .125, .025), lemon=(.52, .4, .07), onion=(.37, .2, .075), potato=(.33, .235, .13), peach=(.45, .2, .085), eggplant=(.03, .016, .022), corn=(.3, .3, .1))
COL, NOR, SHAPE = np.zeros((2048, 2048, 3)), np.zeros((2048, 2048, 3)), []; NA, NB = 12, 7 # the mesh's rings: 12 round, 7 from pole to pole
th = (np.arange(W) + .5) / W * 2 * np.pi; ph = (np.arange(H) + .5) / H * np.pi; TH, PH = np.meshgrid(th, ph)
def g1(a, s, ax, wrap):
    r = int(s * 3) + 1; k = np.exp(-.5 * (np.arange(-r, r + 1) / s) ** 2); k /= k.sum(); a = np.pad(a, [(r, r) if i == ax else (0, 0) for i in range(a.ndim)], mode='wrap' if wrap else 'edge'); return np.apply_along_axis(lambda v: np.convolve(v, k, 'valid'), ax, a)
soft = lambda a, s: g1(g1(a, s, 0, False), s, 1, True)
for n in range(32):
    if n < 30:
        name, sc, tint, rough = CELLS[n]; P, C = CLOUD[name + '.p'].astype(float) * sc, CLOUD[name + '.c'].astype(float); C = tint(C) if callable(tint) else C * np.array(tint); P -= (P.max(0) + P.min(0)) / 2; e = P.max(0) - P.min(0); wide = (e[0] + e[2]) / 2; tall = e[1] / wide
        if np.median(np.abs(P[P[:, 1] > e[1] * .42, 0])) > np.median(np.abs(P[P[:, 1] < -e[1] * .42, 0])) * 1.5: P[:, 1] *= -1; P[:, 0] *= -1 # the narrow end (a stem) up
        Q = P / np.array([1, tall, 1]); r = np.linalg.norm(Q, axis=1); i = np.clip((np.arccos(np.clip(Q[:, 1] / r, -1, 1)) / np.pi * H).astype(int), 0, H - 1); j = np.clip((np.arctan2(Q[:, 2], Q[:, 0]) % (2 * np.pi) / (2 * np.pi) * W).astype(int), 0, W - 1)
        top = np.zeros((H, W)); np.maximum.at(top, (i, j), r); ok = r > top[i, j] - .06 * wide; i, j, r, C = i[ok], j[ok], r[ok], C[ok]; w = np.zeros((H, W)); R = np.zeros((H, W)); K = np.zeros((H, W, 3)); np.add.at(w, (i, j), 1); np.add.at(R, (i, j), r); np.add.at(K, (i, j), C)
        R0, K0, have = R, K, None; Rr, Kr = np.zeros((H, W)), np.zeros((H, W, 3)); left = np.ones((H, W))
        for s in (.55, 1.2, 3, 9, 30): # what has no point of its own takes its neighbors'
            ws = soft(w, s); f = np.clip(ws / .25, 0, 1) if s < 30 else np.ones((H, W)); take = left * f; Rr += take * soft(R, s) / np.maximum(ws, 1e-9); Kr += (take / np.maximum(ws, 1e-9))[..., None] * soft(K, s); left = left - take
        R, K = Rr, Kr
        # the scans' reds and yellows are purer than any skin: brought to a measured-looking mean, a fifth of the difference kept, so that the varieties stay apart; never a channel at nothing
        g = AIM[name.split('_')[0]]; m = np.average(K.reshape(-1, 3), 0, np.sin(PH).ravel()); K = K * ((np.array(g) * (m / g) ** .2) / np.maximum(m, .004)); K = np.clip(K, 0, .8) * .95 + .05 * K.mean(-1, keepdims=True)
    else:
        fn, rad = [(leafy(V(.33, .4, .13), V(.15, .24, .055), .8, 1.0), .082), (leafy(V(.4, .47, .27), V(.24, .33, .15), 1.0, .25), .079)][n - 30]; name, rough, wide, tall = ['lettuce', 'cabbage'][n - 30], [.75, .6][n - 30], rad * 2, .95
        q = np.stack([np.sin(PH) * np.cos(TH), np.cos(PH), np.sin(PH) * np.sin(TH)], -1); K, bump = fn(q, 40 + n, .5); R = rad * (.9 + .5 * bump); K = np.clip(K, 0, .8); lo = soft(R, 6); K = K * (.55 + .45 * np.clip(1 + (R - lo) / (.012 * rad * 2), 0, 1))[..., None] # dark under the leaves' edges
    # relief finer than the mesh, as slopes along the two ways
    sm = soft(R, 10); d = soft(R, .7) - sm; circ = 2 * np.pi * sm * np.maximum(np.sin(PH), .12); dx = (np.roll(d, -1, 1) - np.roll(d, 1, 1)) / 2 * W / circ; dy = np.gradient(d, axis=0) * H / (np.pi * sm * (1 + tall) / 2); k = 1.0 if n < 30 else .8
    nx, ny = np.clip(-dx * k, -.9, .9), np.clip(dy * k, -.9, .9); l = np.sqrt(1 + nx * nx + ny * ny); y0, x0 = n // 4 * H, n % 4 * W
    COL[y0:y0 + H, x0:x0 + W] = np.clip(K, 0, .85); NOR[y0:y0 + H, x0:x0 + W] = np.stack([nx / l * .5 + .5, ny / l * .5 + .5, 1 / l * .5 + .5], -1)
    J = ((np.arange(NA)) / NA * W).astype(int); I = np.clip((np.arange(1, NB) / NB * H).astype(int), 0, H - 1); sR = soft(R, 5); SHAPE.append({'n': name, 'tall': round(float(tall), 3), 'r': [round(float(sR[2].mean()) * 1000, 1), *[round(float(sR[a, b]) * 1000, 1) for a in I for b in J], round(float(sR[-3].mean()) * 1000, 1)]})
    print(n, name, 'wide', round(wide, 3), 'tall', round(tall, 2), 'mean', (K.mean((0, 1)) * 100).round(1), flush=True)
enc = np.where(COL <= .0031308, COL * 12.92, 1.055 * np.maximum(COL, 1e-6) ** (1 / 2.4) - .055)
Image.fromarray((enc * 255 + .5).astype(np.uint8)).save(out + '/fruit_color.png'); Image.fromarray((NOR * 255 + .5).astype(np.uint8)).save(out + '/fruit_normal.png'); json.dump(SHAPE, open(out + '/fruit_shape.json', 'w'))
import base64
open(here + '/../../src/world/streets/fruitShape.ts', 'w').write('/** Generated by tools/streets/fruitArt.py: for each cell of the fruit picture how tall it is for its width, and how far its skin is from its middle, in tenths of a mm: the stem end, six rings of twelve, the other end */\nexport const RINGS = 6, ROUND = 12;\nexport const TALL = ' + json.dumps([q['tall'] for q in SHAPE]) + ';\nexport const SKINS = \'' + base64.b64encode(np.array([[v * 10 for v in q['r']] for q in SHAPE]).round().astype('<u2').tobytes()).decode() + '\';\n')
