"""Heaps of fruit and vegetables for the stand on Ninth Avenue: a sheet of 4 x 3 crates, each 0.465 m wide and 0.30 m deep, seen square on.
  python3 -I tools/streets/produceArt.py <out folder> [scans.npz from scanPoints.py]   ->  produce_color.png, produce_normal.png (2048 x 1024), produce_heights.json (40 x 27 a crate, for the mesh)
Pieces are NVIDIA's SimReady scans (CC-BY 4.0) turned every way; corn in the husk, lettuce and cabbage, which that set lacks or has only peeled, are drawn: a round body of its own size, turn and color, laid in three loose layers; the highest wins the pixel; what lies between two of them is dark.
Order: oranges, red apples, tomatoes, corn, potatoes, peaches, lettuce, lemons, onions, eggplants, cabbages, peppers (produceKit.ts GOODS)."""
import json, sys
import numpy as np
from PIL import Image
W, H, CW, CD = 512, 341, 0.465, 0.30; PX = W / CW; rng = np.random.default_rng(541)
V = lambda *a: np.array(a, float)
def blur(a, s):
    r = int(s * 3) + 1; k = np.exp(-np.arange(-r, r + 1) ** 2 / (2 * s * s)); k /= k.sum(); p = np.pad(a, r, 'edge'); p = np.apply_along_axis(lambda m: np.convolve(m, k, 'valid'), 0, p); return np.apply_along_axis(lambda m: np.convolve(m, k, 'valid'), 1, p)
def noise3(P, f, seed):
    """smooth noise on the body's own surface, so that a spot turns with the piece"""
    g = np.random.default_rng(seed); K = g.normal(size=(9, 3)) * f; ph = g.uniform(0, 6.28, 9); return sum(np.sin(P @ K[i] + ph[i]) for i in range(9)) / 3
def turn():
    a = rng.normal(size=4); a /= np.linalg.norm(a); w, x, y, z = a
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
mix = lambda a, b, t: a + (b - a) * np.clip(t, 0, 1)[..., None]
smooth = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
# each gives the color of a point q of the unit body (its stem end at +y) and how far it bulges there
def orange(q, s, u): n = noise3(q, 34, s); st = q[..., 1]; return mix(V(.56, .215, .028) * (.92 + .16 * u), V(.12, .14, .04), smooth(.975, .99, st)) * (1 + .05 * n[..., None]), .012 * n - .05 * smooth(.93, 1, st)
def apple(q, s, u): a = np.arctan2(q[..., 2], q[..., 0]); n = noise3(q * V(9, 1.5, 9), 1, s); f = noise3(q, 20, s + 1); red = smooth(-.9, .3, noise3(q, 1.3, s + 2) + u * 1.6 - .5); st = q[..., 1]; c = mix(V(.36, .33, .08), V(.27, .025, .022), red) * (1 + .16 * n[..., None] * red[..., None]); c = mix(c, V(.4, .3, .14), smooth(1.5, 2.2, f) * .5); return mix(c, V(.09, .06, .03), smooth(.955, .985, st)), .02 * np.cos(5 * a) * (1 - np.abs(st)) - .22 * smooth(.8, 1, st)
def tomato(q, s, u): a = np.arctan2(q[..., 2], q[..., 0]); st = q[..., 1]; star = smooth(.80, .84, st + .1 * np.cos(5 * a)); c = mix(V(.42, .04, .018) * (.85 + .3 * u), V(.45, .2, .04), smooth(.55, .95, st) * .5 * (u < .5)); return mix(c, V(.07, .13, .03), star), .03 * np.cos(5 * a + s) * smooth(.2, .9, st) - .1 * smooth(.85, 1, st) + .04 * star
def corn(q, s, u): a = np.arctan2(q[..., 2], q[..., 0]); n = noise3(np.stack([np.cos(a), np.sin(a), q[..., 1] * .12], -1), 9, s); f = np.sin(a * 46 + 3 * n); silk = smooth(.78, .97, q[..., 1]); return mix(mix(V(.19, .27, .07), V(.33, .38, .13), .5 + .28 * n) * (1 + .1 * f[..., None]), V(.2, .11, .04), silk), .05 * n + .012 * f + .05 * silk * noise3(q, 25, s)
def potato(q, s, u): n = noise3(q, 4, s); f = noise3(q, 26, s + 1); eye = smooth(1.5, 1.9, noise3(q, 6, s + 2)); return mix(V(.34, .245, .14) * (.85 + .3 * u), V(.17, .115, .065), .4 * smooth(-.2, 1.6, n) + .3 * smooth(.6, 1.6, f)) * (1 - .4 * eye[..., None]), .05 * n - .07 * eye + .006 * f
def peach(q, s, u): t = noise3(q, 1.5, s) + u - .4; line = np.exp(-(q[..., 0] / .07) ** 2) * (q[..., 2] > 0); st = q[..., 1]; return mix(V(.56, .33, .11), V(.38, .08, .05), smooth(-.4, .8, t) * .85) * (1 - .12 * line[..., None]) * (1 + .03 * noise3(q, 30, s)[..., None]), -.05 * line - .18 * smooth(.85, 1, st)
def leafy(core, edge, ribs, wild):
    def f(q, s, u):
        a = np.arctan2(q[..., 2], q[..., 0]); p = np.arccos(np.clip(q[..., 1], -1, 1)); n0 = noise3(q, 5, s + 40); rib0 = np.exp(-(np.sin(a * 3.5 + 1.2 * n0) / .16) ** 2) * smooth(.05, .5, p); h = .05 * rib0 + .03 * n0; c = mix(core * .62, edge, .35 + .3 * n0) * (1 + .5 * rib0[..., None]); g = np.random.default_rng(s)
        for i in range(9): # leaves folded over one another, the outer ones last
            a0, w, r = g.uniform(0, 6.28), g.uniform(.75, 1.25), .35 + .24 * i; d = (a - a0 + np.pi) % (2 * np.pi) - np.pi; rag = wild * (noise3(np.stack([np.cos(a), np.sin(a), p * .4], -1), 9, s + i) * .16 + np.sin(a * 40 + i) * .05)
            m = (np.abs(d) < w * (1 - .12 * i / 9)) & (p > r + rag + .35 * (d / w) ** 2); vein = np.exp(-(d / .045) ** 2) + .55 * np.exp(-(np.sin((d * 1.3 + np.sign(d) * p * .9) * 9) / .3) ** 2) * (np.abs(d) > .04); rim = np.exp(-((p - r - rag - .35 * (d / w) ** 2) / .06) ** 2)
            h = np.where(m, .035 * i + .05 * vein * ribs + .04 * rim + wild * .05 * noise3(q, 12, s + i), h); c = np.where(m[..., None], mix(mix(core, edge, smooth(0, .8, p - r)) * (.85 + .3 * g.random()), V(.45, .5, .32), vein * .45 * ribs) * (1 + .3 * rim[..., None]), c)
        return c, h
    return f
def lemon(q, s, u): n = noise3(q, 30, s); st = np.abs(q[..., 1]); return mix(V(.6, .46, .05), V(.42, .42, .07), smooth(.3, 1.2, noise3(q, 1.6, s)) * .5) * (.93 + .14 * u + .04 * n[..., None]), .012 * n + .2 * smooth(.86, 1, st)
def onion(q, s, u): a = np.arctan2(q[..., 2], q[..., 0]); st = q[..., 1]; f = np.sin(a * 26 + noise3(q, 3, s) * 1.5); peel = smooth(.7, .9, noise3(q, 2.4, s + 3)); return mix(mix(V(.42, .225, .075), V(.3, .12, .04), .5 + .35 * f), V(.52, .38, .2), peel * .7) * (.85 + .3 * u), .008 * f - .02 * peel + .25 * smooth(.88, 1, st)
def plum(q, s, u): b = noise3(q, 3, s); line = np.exp(-(q[..., 0] / .06) ** 2) * (q[..., 2] > 0); return mix(V(.065, .014, .035) * (.8 + .5 * u), V(.17, .16, .23), smooth(-.4, 1.5, b) * .55) * (1 - .15 * line[..., None]), -.05 * line - .1 * smooth(.9, 1, q[..., 1])
def pepper(q, s, u): a = np.arctan2(q[..., 2], q[..., 0]); st = q[..., 1]; return mix(V(.05, .125, .024) * (.8 + .5 * u), V(.13, .19, .05), smooth(.94, .97, st)), .1 * np.cos(4 * a + .4 * np.sin(s)) * (.35 + .65 * smooth(-.2, .9, st)) - .25 * smooth(.72, .97, st) + .3 * smooth(.965, .985, st)
#        color, half axes in m (across, the stem's way, up), how even, spacing, layers
KIND = [(orange, (.038, .038, .037), .05, 1.0, 3), (apple, (.038, .034, .037), .07, 1.0, 3), (tomato, (.039, .032, .037), .1, 1.0, 3), (corn, (.027, .1, .026), .08, 1.0, 3), (potato, (.031, .045, .027), .16, 1.0, 3), (peach, (.036, .034, .036), .06, 1.0, 3),
        (leafy(V(.33, .4, .13), V(.15, .24, .055), .8, 1.0), (.085, .08, .07), .08, 1.0, 1), (lemon, (.027, .036, .027), .06, 1.0, 3), (onion, (.036, .032, .035), .12, 1.0, 3), (plum, (.024, .027, .024), .08, 1.0, 3), (leafy(V(.4, .47, .27), V(.24, .33, .15), 1.0, .25), (.082, .078, .072), .07, 1.0, 1), (pepper, (.036, .046, .034), .1, 1.0, 3)]
# scans for a crate: names, scale, tint (their colors are a shade too pure), lying along the crate or turned at random, half axes for the spacing
green = lambda c: np.stack([c[:, 0] * .115 + c[:, 1] * .3 + .006, c[:, 0] * .235 + c[:, 1] * .8 + .012, c[:, 0] * .035 + c[:, 2]], -1) # red bells were rare in 1974: the same skins, unripe
SCAN = {0: ('orange_j01', 1.06, (.98, .92, 1.5), 0), 1: ('apple_r01 apple_c01 apple_r01 apple_q01', .98, (.58, .85, 1.5), 0), 2: ('tomato_a01 tomato_e01 tomato_h01 tomato_e01', 1.12, (.86, 1.15, 1.6), 0), 4: ('potato_f01 potato_a01 potato_f01 potato_d01', .8, (.72, .82, 1.1), 0), 5: ('peach_d01 peach_d01 peach_f01', .84, (.8, 1.15, 1.0), 0),
        7: ('lemon_a07 lemon_a11', .72, (.84, .84, 1.2), 0), 8: ('onion_b01', .86, (1.15, 1.35, .8), 0), 9: ('eggplant_a01 eggplant_c01', .72, (2.1, 1.05, 1.9), 2), 11: ('bellPepper_a01 bellPepper_b01', .92, green, 0)} if len(sys.argv) > 2 else {}
CLOUD = np.load(sys.argv[2]) if SCAN else None
if SCAN: KIND[9] = (plum, (.038, .098, .036), .06, 1.0, 2)
def splat(t, x, y, k, yaw):
    names, scale, tint, lie = SCAN[t]; n = names.split()[int(rng.integers(len(names.split())))]; P, C = CLOUD[n + '.p'] * scale * k, CLOUD[n + '.c']; C = tint(C) if callable(tint) else C * np.array(tint)
    if lie: a = rng.uniform(0, 6.28); P = P @ np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]]); a = yaw + (np.pi / 2 if lie == 2 else 0); P = P @ np.array([[np.cos(a), np.sin(a), 0], [-np.sin(a), np.cos(a), 0], [0, 0, 1]])
    else: P = P @ turn().T
    j, i = np.floor((P[:, 0] + x) * PX * 2).astype(int), np.floor((CD - P[:, 1] - y) * PX * 2).astype(int); ok = (P[:, 2] > -.2 * P[:, 2].max()) & (i >= 0) & (i < 2 * H) & (j >= 0) & (j < 2 * W); i, j, z, C = i[ok], j[ok], P[ok, 2], C[ok]; o = np.argsort(z); return i[o], j[o], z[o], C[o]
yy, xx = np.mgrid[0:H, 0:W] + .5; X, Y = xx / PX, (H - yy) / PX; COL, NOR, HGT = np.zeros((1024, 2048, 3)), np.zeros((1024, 2048, 3)), []
for t, (fn, ax, vary, gap, layers) in enumerate(KIND):
    z, c = np.full((H, W), -.03), np.ones((H, W, 3)) * V(.05, .035, .022); laid = []; a0, b0, h0 = ax; flat = fn in (corn,)
    for layer in range(layers):
        whole = layers == 1; seats = [((i + .5) * CW / 3, (j + .5) * CD / 2) for j in range(2) for i in range(3)] # six heads a crate
        for step in range(6 if whole else 6000 if layer < layers - 1 else 900):
            big = max(a0, b0); x, y = rng.uniform(a0 * .8, CW - a0 * .8), rng.uniform(min(b0, a0) * .8, CD - min(b0, a0) * .8) if not flat else rng.uniform(b0 * .95, CD - b0 * .95)
            if whole: x, y = seats[step][0] + rng.normal(0, .004), seats[step][1] + rng.normal(0, .004)
            heap = np.sin(np.pi * x / CW) * np.sin(np.pi * y / CD)
            if layer and rng.random() > heap * (1.15 if layer == 1 else .8): continue
            yaw = rng.normal(0, .12 if t != 9 else .2) + (np.pi if rng.random() < .5 else 0) if flat else rng.uniform(0, 6.28); co, si = np.cos(yaw), np.sin(yaw); d = lambda p: np.hypot(((p[0] - x) * co + (p[1] - y) * si) / a0, (-(p[0] - x) * si + (p[1] - y) * co) / b0)
            if not whole and any(d(p) < (1.62 if layer == 0 else 1.9) * gap for p in laid if p[2] == layer): continue
            laid.append((x, y, layer)); k = 1 + rng.normal(0, vary); a, b, h = a0 * k, b0 * k, h0 * k; cz = layer * h0 * 1.25 + rng.uniform(-.1, .1) * h0; R = big * 1.35 * k
            if t in SCAN: # drawn at twice the size, highest point wins, then halved: a clean edge
                i, j, q, col = splat(t, x, y, k, yaw); Z2, C2 = np.full((2 * H, 2 * W), -9.), np.zeros((2 * H, 2 * W, 3)); Z2[i, j] = q + cz; C2[i, j] = col * (.9 + .2 * rng.random()); g = Z2.reshape(H, 2, W, 2).transpose(0, 2, 1, 3).reshape(H, W, 4); got = g > -8; some = got.sum(-1); top = np.where(some > 0, np.where(got, g, 0).sum(-1) / np.maximum(some, 1), -9); cc = (C2.reshape(H, 2, W, 2, 3).transpose(0, 2, 1, 3, 4).reshape(H, W, 4, 3) * got[..., None]).sum(2) / np.maximum(some, 1)[..., None]; w = (some > 0) & (top > z); z[w] = top[w]; c[w] = np.clip(cc[w], 0, .8); continue
            i0, i1, j0, j1 = max(0, int(H - (y + R) * PX)), min(H, int(H - (y - R) * PX) + 1), max(0, int((x - R) * PX)), min(W, int((x + R) * PX) + 1); dx, dy = X[i0:i1, j0:j1] - x, Y[i0:i1, j0:j1] - y; u, v = (dx * co + dy * si) / a, (-dx * si + dy * co) / b; rho = u * u + v * v; m = rho < 1
            up = np.sqrt(np.maximum(0, 1 - rho)); p = np.stack([u, v, up], -1)
            q = p if flat else p @ turn(); q = q if not flat else np.stack([u, v, up], -1)
            col, bump = fn(q, int(rng.integers(1 << 30)), rng.random()); top = cz + h * up * (1 + 0 * up) + bump * h * np.minimum(1, up * 2.5); w = m & (top > z[i0:i1, j0:j1]); z[i0:i1, j0:j1][w] = top[w]; c[i0:i1, j0:j1][w] = np.clip(col[w] * (.88 + .24 * rng.random()), 0, .8)
    # shade: deep between the pieces the sky does not reach
    dark = np.ones((H, W)); 
    for s, k in ((3, 40), (8, 34), (20, 14)): dark *= np.exp(-k * np.maximum(0, blur(z, s) - z))
    c *= (.22 + .78 * np.clip(dark, 0, 1))[..., None]; zs = blur(z, .8); gx, gy = np.gradient(zs, 1 / PX, axis=1), -np.gradient(zs, 1 / PX, axis=0); n = np.stack([-gx, -gy, np.ones((H, W))], -1); n[..., :2] = np.clip(n[..., :2], -2.2, 2.2); n /= np.linalg.norm(n, axis=-1, keepdims=True)
    r, q = t // 4, t % 4; COL[r * H:(r + 1) * H, q * W:(q + 1) * W] = c; NOR[r * H:(r + 1) * H, q * W:(q + 1) * W] = n
    zb = .85 * blur(z, 5) + .15 * blur(z, 20); g = np.linspace(0, 1, 40), np.linspace(0, 1, 27); I, J = np.clip((g[1] * (H - 1)).astype(int), 0, H - 1), np.clip((g[0] * (W - 1)).astype(int), 0, W - 1); HGT.append([int(v) for v in np.clip(zb[H - 1 - I][:, J] * 1000, 0, 255).ravel()]) # rows from the front, in mm
    print(t, len(laid), 'pieces, mean reflectance', (c.mean((0, 1)) * 100).round(1), 'height mm', int(zb.min() * 1000), int(zb.max() * 1000))
COL[3 * H:] = COL[3 * H - 1]; NOR[3 * H:] = (0, 0, 1); enc = np.where(COL <= .0031308, COL * 12.92, 1.055 * np.maximum(COL, 1e-6) ** (1 / 2.4) - .055)
Image.fromarray((enc * 255 + .5).astype(np.uint8)).save(sys.argv[1] + '/produce_color.png'); Image.fromarray(((NOR * .5 + .5) * 255 + .5).astype(np.uint8)).save(sys.argv[1] + '/produce_normal.png'); json.dump(HGT, open(sys.argv[1] + '/produce_heights.json', 'w'), separators=(',', ':'))
