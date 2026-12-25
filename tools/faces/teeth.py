"""Teeth and gums that stand outside the cheeks and lips, per head (mm), from the head's own identity: python teeth.py [names]"""
import json, os, sys, numpy as np
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'); Z = np.load(R + '/data/raw_ict/modes.npz'); N, D = Z['N'].astype(float), Z['D'].astype(float)
L = json.load(open(R + '/tools/characters/ict_leads.json')); SRC = os.environ.get('ICT', '/home/user/ict-vgl/ict-facekit/FaceXModel'); F = []
for l in open(f'{SRC}/generic_neutral_mesh.obj'):
    if l.startswith('f '):
        q = [int(t.split('/')[0]) - 1 for t in l.split()[1:]]
        if max(q) < 9409: F += [[q[0], q[i], q[i + 1]] for i in range(1, len(q) - 1)]
F = np.array(F); G = slice(17039, 21451)   # gums and teeth lie before the eyes (21451)
def over(X):
    P = X[G]; mx = X[21451:24591, 0].mean(); A, B, C = X[F[:, 0]], X[F[:, 1]], X[F[:, 2]]; zc = X[21451:24591, 2].mean(); out = np.full(len(P), -99.)
    keep = (A[:, 1] < X[21451:24591, 1].mean() - 25) & (A[:, 2] > P[:, 2].min() - 5); A, B, C = A[keep], B[keep], C[keep]
    c = np.array([mx, P[:, 1].mean(), P[:, 2].max() - 35])
    for i, p in enumerate(P):   # outward from the middle of the mouth: the skin must lie further out than the tooth
        d = p - [c[0], p[1], c[2]]; r = np.linalg.norm(d); d = d / r; o = np.array([c[0], p[1], c[2]])
        e1, e2 = B - A, C - A; h = np.cross(d, e2); a = (e1 * h).sum(1); f = 1 / np.where(abs(a) < 1e-9, 1e9, a); s = o - A; u = f * (s * h).sum(1); q = np.cross(s, e1); v = f * (q @ d); t = f * (e2 * q).sum(1)
        ok = (u >= 0) & (v >= 0) & (u + v <= 1) & (t > 5)
        if ok.any(): out[i] = r - t[ok].max()
    return out
names = sys.argv[1:] or [k for k, v in L.items() if isinstance(v, dict) and 'c' in v]
if __name__ == '__main__':
    n0 = over(N); print('average head', round(n0.max(), 2))
    for n in names:
        o = over(N + np.tensordot((L[n]['c'] + [0] * 40)[:40], D, 1)); i = o.argmax(); print(f'{n:24} worst {o.max():5.2f} mm, {int((o > -.3).sum())} vertices within .3 mm of the skin or outside')
