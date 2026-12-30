"""Shapes and small painted things shared by the counter's and the cart's food (city.py, street.py)."""
from foodlib import *
from PIL import Image, ImageDraw
N = 512; C = lambda *c: np.array(c) / 255.; L = lambda a, b, t: a + (b - a) * np.asarray(t)[..., None]; g = (np.arange(N) + .5) / N; U, V_ = np.meshgrid(g, g); X, Y = U * 2 - 1, V_ * 2 - 1; RR = np.hypot(X, Y); ns = lambda c, s, o=4: noise(N, c, s, o); flat_ = lambda *c: np.ones((N, N, 3)) * C(*c); pk = lambda k, *v: v[min(k, len(v) - 1)]
def dots(pic, n, col, r0, r1, seed, where=None, a=.95):
    k = Image.new('L', (N, N)); d = ImageDraw.Draw(k); q = np.random.default_rng(seed)
    for _ in range(n):
        x, y = q.uniform(0, N, 2)
        if where is not None and q.random() > where[int(y), int(x)]: continue
        r = q.uniform(r0, r1); d.ellipse((x - r, y - r * q.uniform(.6, 1), x + r, y + r), fill=255)
    return L(pic, col, ndimage.gaussian_filter(np.array(k) / 255., .6) * a)
def lines(pic, n, col, l0, l1, w, seed, ang=(0, 6.28), where=None, a=.9):
    k = Image.new('L', (N, N)); d = ImageDraw.Draw(k); q = np.random.default_rng(seed)
    for _ in range(n):
        x, y = q.uniform(0, N, 2)
        if where is not None and q.random() > where[int(y), int(x)]: continue
        t = q.uniform(*ang); l = q.uniform(l0, l1); b = q.normal(0, .25); pts = [(x, y)]
        for _ in range(5): x += math.cos(t) * l / 5; y += math.sin(t) * l / 5; t += b; pts.append((x, y))
        d.line(pts, fill=255, width=w)
    return L(pic, col, ndimage.gaussian_filter(np.array(k) / 255., .6) * a)
def grid(P, uv, name):
    P = np.asarray(P, float); a, b = P.shape[:2]; F = [(i * b + j, (i + 1) * b + j, (i + 1) * b + j + 1, i * b + j + 1) for i in range(a - 1) for j in range(b - 1)]; return new_mesh(name, P.reshape(-1, 3), F, np.asarray(uv, float).reshape(-1, 2))
def outward(o, c=None):
    V = co(o); c = V.mean(0) if c is None else np.array(c); n = np.array([p.normal[:] for p in o.data.polygons]); m = np.array([p.center[:] for p in o.data.polygons]); [o.data.flip_normals() if (n * (m - c)).sum() < 0 else 0]; return o
def upward(o): [o.data.flip_normals() if sum(p.normal.z * p.area for p in o.data.polygons) < 0 else 0]; return o
def box(u0, v0, du, dv): return lambda a, b: np.stack(np.broadcast_arrays(u0 + du * (.03 + .94 * np.clip(a, 0, 1)), v0 + dv * (.03 + .94 * np.clip(b, 0, 1))), -1)
def spun(o, at=(0, 0, 0), rot=0, tilt=0, roll=0):
    from mathutils import Euler; m = np.array(Euler((roll, tilt, rot)).to_matrix()); set_co(o, co(o) @ m.T + np.array(at)); return o
def dome(rx, ry, rings, seg, zf, uv, name='dome', wob=0, seed=1):
    """a closed low loaf: top zf(q, angle), flat below"""
    r = np.random.default_rng(seed); ph = r.uniform(0, 6.28, 4); P, T = [], []; an = np.linspace(0, 2 * math.pi, seg + 1)
    for q in np.linspace(0, 1, rings + 1): w = 1 + wob * (np.sin(an * 2 + ph[0]) + .6 * np.sin(an * 3 + ph[1]) + .4 * np.sin(an * 5 + ph[2])); x, y = rx * q * w * np.cos(an), ry * q * w * np.sin(an); P.append(np.stack([x, y, zf(q, an) + 0 * an], -1)); T.append(uv(.5 + .5 * q * np.cos(an), .5 + .5 * q * np.sin(an)))
    P.append(P[-1] * [.90, .90, 0]); T.append(T[-1]); o = grid(P, T, name); weld(o, 1e-5); return outward(o)
def ball(r, a, b, uv, seed, sq=(1, 1, 1), rough=.06, name='ball'):
    q = np.random.default_rng(seed); ph = q.uniform(0, 6.28, 6); u0, v0 = q.uniform(0, .4, 2); th, an = np.meshgrid(np.linspace(0, math.pi, a + 1), np.linspace(0, 2 * math.pi, b + 1), indexing='ij'); w = r * (1 + rough * (np.sin(an * 3 + ph[0]) * np.sin(th * 3 + ph[1]) + .6 * np.sin(an * 5 + ph[2] + th * 4) * np.sin(th) ** 2)); w[:, -1] = w[:, 0]; P = np.stack([w * np.sin(th) * np.cos(an) * sq[0], w * np.sin(th) * np.sin(an) * sq[1], w * np.cos(th) * sq[2]], -1); P = np.stack([P[..., 2] / sq[2] * sq[0], P[..., 1], P[..., 0] / sq[0] * sq[2]], -1); o = grid(P, uv(u0 + .55 * abs(an / math.pi - 1), v0 + .55 * th / math.pi), name); weld(o, 1e-5); return outward(o)
def disc(rad, a, b, uv, seed, amp):
    q = np.random.default_rng(seed); ph = q.uniform(0, 6.28, 2); an = np.linspace(0, 2 * math.pi, b + 1); P = [np.stack([rad * s * np.cos(an), rad * s * np.sin(an), amp * s ** 2 * np.sin(an * 3 + ph[0]) + .0015 * s * np.sin(an * 2 + ph[1])], -1) for s in np.linspace(0, 1, a + 1)]; o = grid(P, [uv(.5 + .5 * s * np.cos(an), .5 + .5 * s * np.sin(an)) for s in np.linspace(0, 1, a + 1)], 'slice'); weld(o, 1e-5); upward(o); return thick(o, .0014) if a > 2 else o
def thick(o, t):
    md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = t; md.offset = 0; me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.clear(); o.data = me; me.shade_smooth(); return o
def paper(sx, sy, k, seed, uv, lift=.0022):
    n = [12, 5, 2][k]; r = np.random.default_rng(seed); ph = r.uniform(0, 6.28, 5); a, b = np.meshgrid(np.linspace(-1, 1, n + 1), np.linspace(-1, 1, n + 1), indexing='ij'); e = np.maximum(abs(a), abs(b)); z = .0014 + .45 * lift * (np.sin(a * 3 + ph[0] + b) * np.sin(b * 2.6 + ph[1]) * .5 + .5) * e ** 2 + .0025 * np.clip(e - .75, 0, 1) * (1 + np.sin(a * 4 + ph[2] + b * 3)); return upward(grid(np.stack([a * sx / 2 + .004 * np.sin(b * 2 + ph[3]), b * sy / 2 + .004 * np.sin(a * 2 + ph[4]), z], -1), uv((a + 1) / 2, (b + 1) / 2), 'paper'))
def tube(P, r, b, uv, name='tube'):
    P = np.asarray(P, float); d = np.gradient(P, axis=0); d /= np.linalg.norm(d, axis=1)[:, None] + 1e-9; R, T = [], []; s = np.linspace(0, 2 * math.pi, b + 1)
    for i, p in enumerate(P): sd = np.cross([0, 0, 1], d[i]); sd /= np.linalg.norm(sd) + 1e-9; up = np.cross(d[i], sd); rr = r * (.3 if i in (0, len(P) - 1) else 1); R.append(p + rr * (np.cos(s)[:, None] * sd + np.sin(s)[:, None] * up)); T.append(uv(np.full(b + 1, i / (len(P) - 1)), s / 6.2832))
    o = grid(R, T, name); f = np.array([q.center[:] for q in o.data.polygons]); n = np.array([q.normal[:] for q in o.data.polygons]); j = ((f[:, None] - P[None]) ** 2).sum(2).argmin(1); o.data.flip_normals() if (n * (f - P[j])).sum() < 0 else 0; return o
