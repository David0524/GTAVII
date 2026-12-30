#!/usr/bin/env python3
"""Something solid inside the collar, the short sleeves and the shirt. The low mesh keeps what can be seen from outside, and simplifying draws its open
edges back: thin slits stay at the neck and where a bare arm goes into a sleeve, and one looks through the person. Plain tubes
of the person's own skin or cloth just under the surface closes them, 4 mm inside whatever they wear (60 to 170
triangles a person). Run once on a pool dir, after compress.ts:
  cores.py <pool dir> <dir with the <i>.png pictures>      people that have cores already ("core" in pool.json) are left alone"""
import json, sys
import numpy as np
from PIL import Image
P, O = [d.rstrip('/') + '/' for d in sys.argv[1:3]]; J = json.load(open(P + 'pool.json')); SEG = 8; rng = np.random.default_rng(74)
ARMS = (8, 12)  # upperarm_l, upperarm_r in the crowd skeleton (bake.ts CROWD_JOINTS)
def unit(v): return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-9)
for q in J['people']:
    if q.get('core'): continue
    i, n = q['i'], q['verts']; b = open(P + f'{i}.bin', 'rb').read(); v = np.frombuffer(b[:n * 28], np.uint8).reshape(n, 28); T = np.frombuffer(b[n * 28:], '<u2').reshape(-1, 3)
    p = np.frombuffer(v[:, :12].tobytes(), '<f4').reshape(n, 3).astype(float); uv = np.frombuffer(v[:, 16:20].tobytes(), '<u2').reshape(n, 2) / 65535; cut = v[:, 15]
    im = np.asarray(Image.open(O + f'{i}.png').convert('RGB')).astype(float); h, w = im.shape[:2]
    # points spread evenly over the surface, with their colour and main bone
    t = T[(cut[T] == 0).all(1)]; A = np.linalg.norm(np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]), axis=1); k = rng.choice(len(t), 60000, p=A / A.sum()); r = rng.random((60000, 2)); r[r.sum(1) > 1] = 1 - r[r.sum(1) > 1]; B = np.c_[1 - r.sum(1), r]
    S = (p[t[k]] * B[..., None]).sum(1); U = (uv[t[k]] * B[..., None]).sum(1); X, Y = np.clip((U[:, 0] * w).astype(int), 2, w - 3), np.clip(((1 - U[:, 1]) * h).astype(int), 2, h - 3); C = im[Y, X]
    bone = v[np.arange(n), 20 + v[:, 24:28].argmax(1)][t[k, 0]]; top = p[cut == 0][:, 1].max()
    face = (S[:, 1] > .905 * top) & (S[:, 1] < .925 * top) & (S[:, 2] > np.percentile(S[S[:, 1] > .9 * top][:, 2], 60)); skin0 = np.median(C[face], 0)
    like = lambda c, lim: np.linalg.norm(c - skin0 * (c.sum(-1, keepdims=True) / skin0.sum()), axis=-1) / (c.sum(-1) / 3 + 12) < lim  # same hue, whatever the shade
    skin = like(C, .3) & (C.sum(1) > skin0.sum() * .45) & (C.sum(1) < skin0.sum() * 1.9)
    pos, nrm, tri, tex = [], [], [], []
    V0, E1, E2 = p[t[:, 0]], p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]
    def room(c, d, ax):
        """how far the person's own surface is from c along d, looked at in nine nearby directions (one alone may pass through a slit)"""
        best, l = 9., np.linalg.norm(d); d = d / l; side = np.cross(d, ax)
        for o in (-.012, 0, .012):
            for g in (-.3, 0, .3):
                e = unit(d + side * g); H = np.cross(e, E2); a = (E1 * H).sum(1); a = np.where(abs(a) < 1e-12, 1e-12, a); q0 = c + ax * o - V0; u = (q0 * H).sum(1) / a; Q = np.cross(q0, E1); w = (Q @ e) / a; z = (E2 * Q).sum(1) / a
                z = z[(u >= -.01) & (w >= -.01) & (u + w <= 1.01) & (z > .012)]
                if len(z): best = min(best, z.min())
        return min(l, max(.012, best - .004)) / l
    def tube(rings, col):
        """rings: (centre, two half axes) from bottom to top"""
        o = len(pos)
        ax = unit(rings[-1][0] - rings[0][0])
        for c, a, e in rings:
            for s in range(SEG): g = 2 * np.pi * s / SEG; d = a * np.cos(g) + e * np.sin(g); d = d * room(c, d, ax); pos.append(c + d); nrm.append(unit(d)); tex.append(col)
        for m in range(len(rings) - 1):
            for s in range(SEG): x, y = o + m * SEG + s, o + m * SEG + (s + 1) % SEG; tri.extend([(x, x + SEG, y), (y, x + SEG, y + SEG)])
    def flat(m):
        """a spot of the picture that is this skin all round, so that small mip levels stay skin"""
        c = np.median(C[m], 0); I = np.flatnonzero(m); I = I[rng.permutation(len(I))[:400]]; e = [np.abs(im[Y[z] - 2:Y[z] + 3, X[z] - 2:X[z] + 3] - c).sum(2).max() for z in I]; return U[I[int(np.argmin(e))]]
    # neck: from under the jaw to well below the collar, leaning as the neck does
    yb = [.80, .83, .855, .885]; band = skin & (S[:, 1] > .835 * top) & (S[:, 1] < .885 * top) & (abs(S[:, 0]) < .075); parts = []
    if band.sum() > 60:
        L = S[band]; lo, hi = np.percentile(L[:, 1], [5, 95]); rings = []
        a = min(.058, .84 * np.percentile(abs(L[:, 0]), 80)); z0, z1 = np.percentile(L[:, 2], [6, 94]); e = np.clip(.80 * (z1 - z0) / 2, .034, .058); zc = (z0 + z1) / 2
        slope = .30  # a neck leans forward about 17 degrees
        for y in yb: s = 1.12 if y == .80 else 1; rings.append((np.array([0, y * top, zc + slope * (y - .86) * top]), np.array([a * s, 0, 0]), np.array([0, 0, -e * s])))
        tube(rings, flat(band)); parts.append('neck')
    for side, j in zip('lr', ARMS):
        m = (bone == j) & skin
        if m.sum() < 150 or m.sum() < .12 * (bone == j).sum(): continue
        L = S[m]; al = S[bone == j]; ax = unit(np.linalg.svd(al - al.mean(0), full_matrices=False)[2][0]); ax = ax if ax[1] > 0 else -ax; u = L @ ax; end = np.percentile(u, 97); near = L[u > end - .05]
        if len(near) < 30: continue
        e1 = unit(np.cross(ax, [0, 0, 1])); e2 = np.cross(ax, e1); f = [np.percentile(near @ e, [6, 94]) for e in (e1, e2)]; rad = np.clip([.84 * (g[1] - g[0]) / 2 for g in f], .022, .055); c = e1 * f[0].mean() + e2 * f[1].mean()
        reach = min((al @ ax).max() - .03, end + .10)
        thin = lambda y: min(room(c + ax * y, .06 * (e1 * np.cos(g) + e2 * np.sin(g)), ax) for g in np.arange(8) * np.pi / 4) * .06 < .0125
        while reach > end + .01 and thin(reach): reach -= .01  # not up into the shoulder seam
        if reach < end + .01: continue
        tube([(c + ax * y, e1 * rad[0] * s, e2 * rad[1] * s) for y, s in ((end - .035, 1), (min(end + .02, reach - .005), 1), (reach, .9))], flat(m)); parts.append('arm_' + side)
    # chest: past the arm in a wide sleeve one sees into the shirt, and out at the other side
    m = np.isin(bone, (2, 3, 4)) & (S[:, 1] < .82 * top)
    if m.sum() > 300:
        L = S[m]; rings = []
        for y in (.60, .66, .72, .77, .805):
            N = L[abs(L[:, 1] - y * top) < .03]
            if len(N) < 40: continue
            (x0, x1), (z0, z1) = np.percentile(N[:, 0], [8, 92]), np.percentile(N[:, 2], [8, 92]); rings.append((np.array([(x0 + x1) / 2, y * top, (z0 + z1) / 2]), np.array([.92 * (x1 - x0) / 2, 0, 0]), np.array([0, 0, -.8 * (z1 - z0) / 2])))
        if len(rings) > 1: tube(rings, flat(m & (abs(S[:, 1] - .7 * top) < .06))); parts.append('chest')
    if not parts: print('no core:', i); continue
    pos, nrm, tex = np.array(pos), np.array(nrm), np.array(tex); Z = np.zeros((len(pos), 28), np.uint8); keep = np.flatnonzero(cut == 0)
    for z in range(len(pos)): Z[z, 20:28] = v[keep[np.argmin(((p[keep] - pos[z]) ** 2).sum(1))], 20:28]
    Z[:, :12] = np.frombuffer(pos.astype('<f4').tobytes(), np.uint8).reshape(-1, 12); Z[:, 12:15] = np.round(nrm * 127).astype(np.int8).view(np.uint8); Z[:, 16:20] = np.frombuffer(np.round(tex * 65535).astype('<u2').tobytes(), np.uint8).reshape(-1, 4)
    open(P + f'{i}.bin', 'wb').write(v.tobytes() + Z.tobytes() + T.tobytes() + (np.array(tri) + n).astype('<u2').tobytes())
    q['verts'] = n + len(pos); q['tris'] = q['tris'] + len(tri); q['core'] = len(parts)
json.dump(J, open(P + 'pool.json', 'w'), separators=(',', ':')); c = [q.get('core', 0) for q in J['people']]; print(len(c), 'people; cores:', {k: c.count(k) for k in sorted(set(c))})
