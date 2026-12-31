"""The two bronzes of Duffy Square, sculpted from proportions, no likeness: figures of our own and not the poses of the real monuments: a chaplain in the uniform and long coat of
1918, his helmet under one arm, the other hand raised as he calls after somebody; and a song-and-dance man in a long coat, his hat thrown up over his head, the cane tucked under his arm, one foot forward: python3 tools/exteriors/duffy.py -> src/world/exteriors/timessq/bronzeMesh.ts.
d forward, y up, s to the side; 1.9 m standing (the statues are 2.44 m and 2.62 m)"""
import os, sys, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sculpt import *
from statues import head, ridge
def box(P, c, h, r=0.01): q = [np.abs(P[i] - c[i]) - h[i] + r for i in range(3)]; return np.sqrt(sum(np.maximum(a, 0) ** 2 for a in q)) + np.minimum(np.maximum(np.maximum(q[0], q[1]), q[2]), 0) - r
def legs(P, w, boot):
    f = None
    for e in (-1, 1):
        g = path(P, [((0.0, 0.92, 0.09 * e), 0.10), ((0.015 + 0.03 * e, 0.50, w * e), 0.072), ((-0.01 + 0.03 * e, 0.30, w * e), 0.066 if boot else 0.074), ((-0.02 + 0.03 * e, 0.07, w * e), 0.046 if boot else 0.068)], 0.03)
        if boot: g = g + 0.005 * ridge(P[1] * 16 + np.arctan2(P[2] - w * e, P[0]) / 6.28)  # puttees
        g = smin(g, egg(P, (0.075 + 0.03 * e, 0.045, (w + 0.02) * e), (0.135, 0.050, 0.052)), 0.02); f = g if f is None else np.minimum(f, g)
    return f
def coat(P, hem, flare, opening):  # shoulders, chest, a skirt that hangs in folds and stands open in front
    d, y, s = P; phi = np.arctan2(s, d); t = np.clip((1.05 - y) / (1.05 - hem), 0, 1); a, b = 0.135 + flare * t, 0.185 + flare * 1.15 * t
    r = np.sqrt((d / a) ** 2 + (s / b) ** 2); skirt = (r - 1) * np.minimum(a, b) * 0.9 + (0.006 + 0.022 * t) * (ridge(phi * 2.2 + 0.3 * np.sin(y * 5)) - 0.5); skirt = smax(skirt, -(y - hem), 0.012); skirt = smax(skirt, y - 1.12, 0.05); skirt = np.maximum(skirt, -(skirt + 0.035))  # cloth, not a bell full of bronze
    skirt = smax(skirt, -np.maximum(np.abs(s) - opening * (0.25 + 0.75 * t), -d), 0.012)
    b = smin(egg(P, (0.0, 1.22, 0), (0.135, 0.32, 0.185)), egg(P, (-0.01, 1.46, 0), (0.105, 0.095, 0.225)), 0.06); return smin(skirt, b, 0.03)
def arm(P, e, elbow, wrist, r=0.066): return path(P, [((-0.01, 1.47, 0.205 * e), r), (elbow, r * 0.95), (wrist, r * 0.72)], 0.03) + 0.004 * ridge(P[1] * 11 + P[0] * 6)
def chaplain(P):
    d, y, s = P; f = smin(legs(P, 0.115, True), coat(P, 0.42, 0.075, 0.12), 0.01)
    f = np.minimum(f, box(P, (0.0, 1.02, 0), (0.158, 0.026, 0.205), 0.01) if False else smax(egg(P, (0.0, 1.03, 0), (0.158, 0.4, 0.208)), np.abs(y - 1.03) - 0.028, 0.008))  # his belt
    for e in (-1, 1): f = smin(f, box((d, y, s), (0.115, 1.33, 0.095 * e), (0.022, 0.05, 0.045), 0.01), 0.01); f = smin(f, cone(P, (0.045, 1.60, 0.03 * e), (0.128, 1.44, 0.10 * e), 0.028, 0.012), 0.015)  # pockets, lapels of the coat
    f = smin(f, arm(P, -1, (0.10, 1.40, -0.40), (0.22, 1.66, -0.36)), 0.02); f = smin(f, egg(P, (0.245, 1.74, -0.355), (0.024, 0.062, 0.042)), 0.014)  # the raised hand
    f = smin(f, cone(P, (0.245, 1.78, -0.355), (0.262, 1.855, -0.362), 0.030, 0.020), 0.014); f = smin(f, cone(P, (0.245, 1.73, -0.325), (0.25, 1.775, -0.285), 0.016, 0.012), 0.01)
    f = smin(f, arm(P, 1, (-0.05, 1.17, 0.34), (0.15, 0.90, 0.355)), 0.02); f = smin(f, egg(P, (0.17, 0.875, 0.345), (0.045, 0.036, 0.040)), 0.015)
    f = smin(f, cone(P, (0.0, 1.50, 0), (0.0, 1.66, 0), 0.066, 0.058), 0.02); f = smin(f, head(P, 0.02, 1.775, 0, 0.0, False, False, 1.08), 0.012)
    h = (P[0] - 0.13, P[2] - 0.315, P[1] - 1.02); r = np.sqrt(h[0] ** 2 + h[2] ** 2); helm = np.minimum(smax(egg(h, (0, 0, 0), (0.125, 0.105, 0.115)), -h[1], 0.004), np.maximum(r - 0.175, np.abs(h[1] + 0.012 - 0.02 * (r < 0.1)) - 0.012)); f = np.minimum(f, helm)
    return smax(smin(f, box(P, (0.06, 0.0, 0.05), (0.33, 0.028, 0.42), 0.004), 0.004), -y - 0.02, 0.002)
def showman(P, cane=True):
    d, y, s = P; f = smin(legs(P, 0.10, False), coat(P, 0.62, 0.05, 0.05), 0.01); f = np.minimum(f, smin(egg(P, (0.0, 1.2, 0), (0.142, 0.30, 0.19)), cone(P, (0.12, 1.42, 0), (0.135, 1.05, 0), 0.02, 0.012), 0.02))
    f = smin(f, arm(P, 1, (0.05, 1.62, 0.40), (0.10, 1.90, 0.36)), 0.02); f = smin(f, egg(P, (0.11, 1.97, 0.355), (0.036, 0.046, 0.040)), 0.015)  # the arm that holds the hat up
    h = (P[0] - 0.12, P[1] - 2.02, P[2] - 0.345); c, w = np.cos(0.35), np.sin(0.35); h = (h[0], h[1] * c + h[2] * w, h[2] * c - h[1] * w); f = np.minimum(f, np.minimum(egg((h[0], h[1] - 0.05, h[2]), (0, 0, 0), (0.095, 0.075, 0.10)), np.maximum(np.sqrt(h[0] ** 2 + h[2] ** 2) - 0.165, np.abs(h[1]) - (0.011 if cane else 0.022))))
    f = smin(f, arm(P, -1, (-0.10, 1.19, -0.33), (0.11, 1.12, -0.25)), 0.02); f = smin(f, egg(P, (0.145, 1.12, -0.235), (0.040, 0.038, 0.040)), 0.015); f = f if not cane else np.minimum(f, cone(P, (0.46, 1.04, -0.215), (-0.38, 1.25, -0.285), 0.015, 0.014))  # the cane under the other
    f = smin(f, cone(P, (0.0, 1.50, 0), (0.005, 1.66, 0), 0.085, 0.072), 0.03); f = smin(f, cone(P, (-0.02, 1.53, 0), (-0.02, 1.575, 0), 0.105, 0.088), 0.02); f = smin(f, head(P, 0.02, 1.755, 0, 0.12, False, False, 1.08), 0.012)
    for e in (-1, 1): f = smin(f, cone(P, (0.05, 1.60, 0.03 * e), (0.130, 1.36, 0.045 * e), 0.026, 0.012), 0.015)
    return smax(smin(f, box(P, (0.06, 0.0, 0.03), (0.30, 0.028, 0.42), 0.004), 0.004), -y - 0.02, 0.002)
if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else 'src/world/exteriors/timessq/bronzeMesh.ts'; o = ['/** Generated by tools/exteriors/duffy.py: the two bronzes of Duffy Square at two distances. Positions in 1/8000 m, normals, how open each point lies to the sky, triangles. */']
    for name, f in (('CHAPLAIN', chaplain), ('SHOWMAN', showman)):
        V, T = carve(f, (-0.42, -0.03, -0.58), (0.56, 2.28, 0.60), 0.008, 0.6)
        for suffix, n in (('_NEAR', 3000), ('', 700), ('_FAR', 150)):
            if suffix == '' and name == 'SHOWMAN': f = lambda P: showman(P, False); V, T = carve(f, (-0.42, -0.03, -0.58), (0.56, 2.28, 0.60), 0.014, 0.6)  # (from far off nobody sees the cane, and so thin a thing can't be made simple)
            m = light(f, V, T, n, reach=(0.02, 0.045, 0.09, 0.18)); print(name + suffix, len(m[3])); o.append(ts(name + suffix, *m))
    open(out, 'w').write('\n'.join(o) + '\n'); print(sum(map(len, o)) // 1024, 'KB')
