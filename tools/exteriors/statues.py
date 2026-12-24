"""The Library's attic figures and the seated ones in its niches: robed grown-ups in the classical manner, sculpted from nothing but proportions and the way
heavy cloth falls: python3 tools/exteriors/statues.py -> src/world/exteriors/midtown42/statueMesh.ts. d forward, y up, s to the side; 2 m standing"""
import os, sys, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sculpt import *
def ridge(v, sharp=1.6): return np.abs(2 * (v - np.floor(v)) - 1) ** sharp  # 1 in the furrow, 0 on the fold
def head(P, d0, y0, s0, turn, beard, veil, big=1.2):  # a little large, as figures meant to be seen from below are
    P = tuple(p / big for p in P); d0, y0, s0 = d0 / big, y0 / big, s0 / big
    c, k = np.cos(turn), np.sin(turn); x, z = P[0] - d0, P[2] - s0; Q = (x * c + z * k, P[1] - y0, -x * k + z * c); A = (Q[0], Q[1], np.abs(Q[2]))
    f = smin(egg(Q, (0, 0.02, 0), (0.098, 0.118, 0.080)), egg(Q, (0.035, -0.065, 0), (0.060, 0.065, 0.052)), 0.03)
    f = smin(f, cone(A, (0.088, 0.045, 0.012), (0.075, 0.042, 0.058), 0.013, 0.010), 0.016); f = smax(f, -egg(A, (0.100, 0.018, 0.033), (0.018, 0.014, 0.018)), 0.014); f = smin(f, egg(A, (0.083, 0.016, 0.033), (0.012, 0.010, 0.014)), 0.006)
    f = smin(f, cone(Q, (0.096, 0.038, 0), (0.108, -0.016, 0), 0.011, 0.017), 0.016); f = smin(f, egg(Q, (0.092, -0.056, 0), (0.016, 0.012, 0.026)), 0.010); f = smax(f, -cone(A, (0.112, -0.054, 0), (0.096, -0.053, 0.028), 0.003, 0.003), 0.006); f = smin(f, egg(Q, (0.085, -0.098, 0), (0.022, 0.020, 0.024)), 0.014)
    if beard: b = smin(egg(Q, (0.070, -0.120, 0), (0.056, 0.092, 0.062)), egg(A, (0.030, -0.060, 0.060), (0.050, 0.066, 0.030)), 0.03); f = smin(f, b + 0.015 * ridge(Q[2] * 26 + 0.4 * np.sin(Q[1] * 40)), 0.012); f = smax(f, -cone(A, (0.125, -0.058, 0), (0.104, -0.064, 0.026), 0.005, 0.004), 0.008)
    th = np.arctan2(Q[1] - 0.0, -Q[0]); h = smin(egg(Q, (-0.022, 0.040, 0), (0.118, 0.124, 0.112)), egg(A, (0.0, -0.03, 0.085), (0.05, 0.07, 0.035)), 0.02); h = smax(h, Q[0] - 0.066 + 0.25 * np.clip(0.03 - Q[1], 0, 1), 0.012); f = smin(f, h + 0.014 * ridge(th * 3.2 + 6 * A[2] + 0.5 * np.sin(A[2] * 50), 1.3), 0.008)
    if veil: w = smax(egg(Q, (-0.030, 0.02, 0), (0.135, 0.155, 0.128)), Q[0] - 0.045, 0.015); w = smin(w, cone(Q, (-0.07, -0.05, 0), (-0.10, -0.32, 0), 0.115, 0.15), 0.06); f = smin(f, w + 0.010 * ridge(np.arctan2(A[2], -Q[0]) * 3.2 + Q[1] * 3), 0.010)
    return big * smin(f, cone(P, (d0 - 0.005, y0 - 0.05, s0), (d0 - 0.03, y0 - 0.20, s0 * 0.7), 0.054, 0.068), 0.03)
def standing(kind):
    lean, rng = 0.035, np.random.default_rng(40 + kind); ph = rng.uniform(0, 6.28, 8)
    def shape(P):
        d, y, s = P; hip = lean * np.sin(np.clip(y, 0, 1.5) * 2.0); S = s - hip; Q = (d, y, S); phi = np.arctan2(S, d)
        # the gown to the ground, wide at the foot, the free knee pressing through it
        g = smin(cone(Q, (0, 0.05, 0), (0, 0.92, 0), 0.265, 0.190), egg(Q, (0, 0.98, 0), (0.165, 0.24, 0.205)), 0.08); g = smin(g, cone(Q, (0.06, 1.0, 0.10), (0.17, 0.56, 0.11), 0.10, 0.085), 0.08); g = smin(g, cone(Q, (0.17, 0.56, 0.11), (0.10, 0.10, 0.13), 0.085, 0.075), 0.06)
        down = phi * 3.5 + 0.35 * np.sin(y * 5 + ph[0]) + 0.2 * np.sin(y * 11 + phi * 3 + ph[1]); g = g + (0.046 * ridge(down) + 0.014 * ridge(down * 2.3 + 0.3)) * smooth(1.05, 0.55, y) * (0.45 + 0.55 * smooth(0.10, 0.20, np.hypot(d - 0.2, S - 0.11) + np.clip(0.30 - y, 0, 1)))
        # chest and shoulders under a mantle drawn across from the left shoulder to the right hip
        t = smin(egg(Q, (0.01, 1.28, 0), (0.135, 0.26, 0.185)), egg(Q, (-0.01, 1.47, 0), (0.105, 0.105, 0.235)), 0.07); m = smin(t, egg(Q, (0.02, 1.02, 0), (0.190, 0.24, 0.225)), 0.09) - 0.020
        a = y * 0.80 + S * 0.62 * (1 if kind != 1 else -1); cross = a * 9.5 + 0.4 * np.sin(phi * 3 + ph[2]) + 0.15 * np.sin(S * 20); m = m + 0.040 * ridge(cross) + 0.010 * ridge(cross * 2.6)
        edge = (y - 1.30) * 0.72 - S * 0.75 * (1 if kind != 1 else -1); m = smax(m, edge - 0.10, 0.012); m = smax(m, 0.66 + 0.05 * np.sin(phi * 5 + ph[3]) - 0.55 * S * (1 if kind != 1 else -1) - y, 0.015); f = smin(smin(g, t + 0.012 * ridge(S * 13 + y * 2), 0.03), m, 0.010)
        w = 1 if kind != 1 else -1; f = smin(f, path(Q, [((0.06, 1.50, 0.17 * w), 0.055), ((-0.06, 1.48, 0.20 * w), 0.06), ((-0.16, 1.2, 0.17 * w), 0.055), ((-0.19, 0.7, 0.14 * w), 0.06), ((-0.20, 0.25, 0.12 * w), 0.035)]) + 0.012 * ridge(S * 24), 0.02)  # its end thrown over the back
        if kind == 0:  # hand to the beard, the other across holding the elbow
            f = smin(f, path(Q, [((0.0, 1.46, -0.225), 0.066), ((0.09, 1.20, -0.265), 0.058), ((0.20, 1.24, -0.15), 0.046), ((0.165, 1.52, -0.055), 0.032)]), 0.02); f = smin(f, egg(Q, (0.170, 1.535, -0.045), (0.036, 0.058, 0.040)), 0.018); f = smin(f, egg(Q, (0.215, 1.18, -0.16), (0.035, 0.036, 0.062)), 0.018); f = smin(f, path(Q, [((0.0, 1.46, 0.225), 0.066), ((0.08, 1.19, 0.265), 0.060), ((0.22, 1.13, 0.05), 0.046), ((0.20, 1.17, -0.12), 0.034)]), 0.02)
        elif kind == 1:  # one arm lifts the edge of the veil, the other holds the cloth at the hip
            f = smin(f, path(Q, [((0.0, 1.46, 0.225), 0.062), ((0.05, 1.27, 0.34), 0.052), ((0.10, 1.55, 0.27), 0.038), ((0.085, 1.68, 0.19), 0.028)]), 0.02); f = smin(f, path(Q, [((0.05, 1.72, 0.17), 0.02), ((0.02, 1.45, 0.32), 0.045), ((-0.02, 1.0, 0.33), 0.05), ((0.0, 0.62, 0.29), 0.02)]) + 0.010 * ridge(d * 26), 0.02); f = smin(f, path(Q, [((0.0, 1.46, -0.225), 0.062), ((0.0, 1.18, -0.30), 0.054), ((0.15, 1.03, -0.20), 0.040), ((0.20, 1.02, -0.10), 0.030)]), 0.02); f = smin(f, egg(Q, (0.205, 1.01, -0.075), (0.036, 0.040, 0.058)), 0.018); f = smin(f, egg(Q, (0.090, 1.70, 0.185), (0.032, 0.056, 0.036)), 0.018)
        else:  # a tablet on the forearm, the other hand resting on it
            f = smin(f, path(Q, [((0.0, 1.46, 0.225), 0.066), ((0.03, 1.17, 0.27), 0.058), ((0.22, 1.10, 0.15), 0.044)]), 0.02); q = (np.abs(d - 0.245 + (y - 1.22) * 0.35) - 0.016, np.abs(y - 1.24) - 0.165, np.abs(S - 0.06) - 0.125); f = np.minimum(f, np.maximum(np.maximum(q[0], q[1]), q[2]) - 0.006); f = smin(f, path(Q, [((0.0, 1.46, -0.225), 0.066), ((0.07, 1.20, -0.28), 0.056), ((0.24, 1.22, -0.10), 0.038), ((0.265, 1.27, 0.02), 0.026)]), 0.015); f = smin(f, egg(Q, (0.262, 1.275, 0.035), (0.026, 0.040, 0.056)), 0.014)
        f = smin(f, head(P, 0.030, 1.775, lean * np.sin(3.0), (0.35, -0.30, 0.18)[kind], kind != 1, kind == 1), 0.018)
        for e in (-1, 1): f = smin(f, egg(Q, (0.24, 0.035, 0.10 * e + 0.02), (0.10, 0.038, 0.045)), 0.015)
        return smax(smin(f, np.maximum(np.maximum(np.abs(d) - 0.31, np.abs(s) - 0.31), np.abs(y - 0.02) - 0.02), 0.004), -y, 0.002)
    return shape
def seated(P):  # half turned on a block of rock, a mantle over the lap, one arm up along the rock, looking down
    d, y, s = P; phi = np.arctan2(s, d); rock = egg(P, (-0.14, 0.30, 0), (0.36, 0.40, 0.42)); rock = smin(rock, egg(P, (-0.22, 0.62, 0.22), (0.20, 0.36, 0.20)), 0.08) + 0.03 * np.sin(d * 13 + s * 7) * np.sin(y * 11 + s * 5)
    b = smin(egg(P, (-0.02, 1.02, 0), (0.125, 0.27, 0.175), 0.12), egg(P, (0.0, 1.21, 0), (0.095, 0.095, 0.22)), 0.06); lap = smin(egg(P, (0.02, 0.72, 0), (0.22, 0.19, 0.26)), path(P, [((0.02, 0.72, 0.11), 0.125), ((0.42, 0.70, 0.12), 0.10), ((0.40, 0.18, 0.10), 0.075)]), 0.07); lap = smin(lap, path(P, [((0.02, 0.70, -0.11), 0.125), ((0.38, 0.62, -0.16), 0.10), ((0.26, 0.14, -0.14), 0.075)]), 0.07)
    lap = smin(lap, cone(P, (0.30, 0.50, -0.02), (0.30, 0.08, -0.02), 0.13, 0.17), 0.08); u = np.where(y > 0.6, d * 7 + s * 6, s * 9 + 0.5 * np.sin(y * 7)); lap = lap - 0.018 + 0.034 * ridge(s * 8.5 + d * 1.8 + 0.5 * np.sin(y * 6)) * smooth(0.95, 0.75, y) + 0.010 * ridge(s * 21 + y * 3)
    f = smin(smin(rock, lap, 0.02), b + 0.012 * ridge(s * 12 + y * 4), 0.02); f = smin(f, path(P, [((-0.02, 1.20, 0.20), 0.062), ((-0.10, 1.22, 0.40), 0.050), ((-0.06, 1.44, 0.34), 0.040), ((0.0, 1.55, 0.20), 0.030)]), 0.02); f = smin(f, egg(P, (0.01, 1.565, 0.165), (0.036, 0.040, 0.060)), 0.018); f = smin(f, egg(P, (0.355, 0.815, -0.02), (0.060, 0.032, 0.046)), 0.018); f = smin(f, path(P, [((-0.01, 1.20, -0.20), 0.062), ((0.08, 0.95, -0.27), 0.052), ((0.26, 0.82, -0.12), 0.040), ((0.33, 0.82, -0.04), 0.030)]), 0.02)
    for p in ((0.47, 0.05, 0.11), (0.34, 0.05, -0.15)): f = smin(f, egg(P, p, (0.10, 0.042, 0.048)), 0.02)
    return smax(smin(f, head(P, 0.045, 1.475, 0.0, -0.45, False, False), 0.015), -y, 0.002)
if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else 'src/world/exteriors/midtown42/statueMesh.ts'; o = ['/** Generated by tools/exteriors/statues.py: four carved figures at two distances. Positions in 1/8000 m, normals, how open each point lies to the sky, triangles. */']
    def warp(c, r0=0.17, r1=0.42):  # the head keeps two and a half times its share of the triangles
        c = np.array(c); G = np.linspace(0, 3, 6000); W = np.concatenate([[0], np.cumsum(1 + 1.4 * (1 - smooth(r0, r1, G[1:]))) * (G[1] - G[0])])
        def go(v, a, b): q = v - c; l = np.linalg.norm(q, axis=1, keepdims=True); return c + q * np.interp(l, a, b) / (l + 1e-9)
        return (lambda v: go(v, G, W)), (lambda v: go(v, W, G))
    for name, f, hi in (('SAGE', standing(0), 2.05), ('VEILED', standing(1), 2.05), ('SCRIBE', standing(2), 2.05), ('SEATED', seated, 1.8)):
        V, T = carve(f, (-0.62, -0.02, -0.62), (0.68, hi, 0.62), 0.0085)
        for suffix, n in (('_NEAR', 3400), ('', 1300)): m = light(f, V, T, n, warp=warp((0.04, 1.78, 0) if name != 'SEATED' else (0.05, 1.48, 0)), reach=(0.02, 0.045, 0.09, 0.18)); print(name + suffix, len(m[3])); o.append(ts(name + suffix, *m)); np.savez(f'/tmp/{name}{suffix}.npz', v=m[0], N=m[1], a=m[2], t=m[3])
    open(out, 'w').write('\n'.join(o) + '\n'); print(sum(map(len, o)) // 1024, 'KB')
