#!/usr/bin/env python3
"""Holes at the neck of the baked people, seen from 8 sides round: along the middle of the neck (3 cm to each side) the nearest
surface must lie on the near half. Where it lies behind the neck's axis, or nothing is there, the eye sees into or through the
body. (Collars and lapels are single sheets drawn from both sides: a surface seen from its inside is no fault.)
tests/neck-seam does this for the full-detail cast; this is for the crowd's own meshes, at rest.
  neck.py <pool dir> [most cm2 allowed, 0.5]   -> worst people; exit 1 when one is over"""
import json, sys
import numpy as np
P = sys.argv[1].rstrip('/') + '/'; LIM = float(sys.argv[2]) if len(sys.argv) > 2 else .5; PX = .002; out = []
for q in json.load(open(P + 'pool.json'))['people']:
    b = open(P + f"{q['i']}.bin", 'rb').read(); n = q['verts']; v = np.frombuffer(b[:n * 28], np.uint8).reshape(n, 28)
    p = np.frombuffer(v[:, :12].tobytes(), '<f4').reshape(n, 3); T = np.frombuffer(b[n * 28:], '<u2').reshape(-1, 3); cut = v[:, 15]
    top = p[cut == 0][:, 1].max(); y0, y1 = .81 * top, .89 * top; T = T[(cut[T] != 2).all(1)]; worst = (0, 0)
    band = p[(cut == 0) & (p[:, 1] > .84 * top) & (p[:, 1] < .88 * top) & (abs(p[:, 0]) < .07)]; ax = np.array([0, 0, (band[:, 2].min() + band[:, 2].max()) / 2])
    for k in range(8):
        a = k * np.pi / 4; r = np.array([np.cos(a), 0, -np.sin(a)]); f = np.array([np.sin(a), 0, np.cos(a)])  # right, toward the eye
        g = p - ax; Q = np.stack([g @ r, p[:, 1], g @ f], 1); W, Hh = 90, int((y1 - y0) / PX); z = np.full((Hh, W), -9.)
        for t in Q[T]:
            if t[:, 1].max() < y0 or t[:, 1].min() > y1 or t[:, 0].max() < -.09 or t[:, 0].min() > .09: continue
            X, Y = (t[:, 0] + .09) / PX, (t[:, 1] - y0) / PX; A = (X[1] - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (Y[1] - Y[0])
            if abs(A) < 1e-6: continue
            i0, i1, j0, j1 = max(0, int(X.min())), min(W, int(X.max()) + 2), max(0, int(Y.min())), min(Hh, int(Y.max()) + 2)
            if i0 >= i1 or j0 >= j1: continue
            gx, gy = np.meshgrid(np.arange(i0, i1) + .5, np.arange(j0, j1) + .5)
            u = ((X[1] - gx) * (Y[2] - gy) - (X[2] - gx) * (Y[1] - gy)) / A; w = ((X[2] - gx) * (Y[0] - gy) - (X[0] - gx) * (Y[2] - gy)) / A; m = 1 - u - w
            d = u * t[0, 2] + w * t[1, 2] + m * t[2, 2]; ok = (u >= 0) & (w >= 0) & (m >= 0) & (d > z[j0:j1, i0:i1])
            z[j0:j1, i0:i1][ok] = d[ok]
        c = (z[:, 30:60] < 0).sum() * PX * PX * 1e4
        if c > worst[0]: worst = (c, k * 45)
    out.append((round(float(worst[0]), 2), q['i'], q['age'], worst[1]))
out.sort(reverse=True); print(len(out), 'people; see-through at the neck from the worst side (cm2), id, age, side in degrees'); print(out[:20]); print('median', out[len(out) // 2][0], ' over', LIM, ':', [o[1] for o in out if o[0] > LIM])
sys.exit(any(o[0] > LIM for o in out))
