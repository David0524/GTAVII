"""Shape a synthesised face by plain measures (never fitted to a real person): what each ICT identity mode does to them, and the mix that
reaches a wanted change with the least movement elsewhere.
  python identity.py show <name>...                 measures, in mm, of heads in tools/characters/ict_leads.json
  python identity.py solve <name> lower=+6 eye=-1.2 ...   prints new coefficients (add --write to store them)"""
import sys, json, os, re, numpy as np
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'); SRC = os.environ.get('ICT', '/home/user/ict-vgl/ict-facekit/FaceXModel'); CA = os.path.join(R, 'data/raw_ict/modes.npz'); K = 40
if not os.path.exists(CA):
    rd = lambda f: np.array([[float(x) for x in l.split()[1:4]] for l in open(f) if l.startswith('v ')], np.float32) * 10
    N = rd(f'{SRC}/generic_neutral_mesh.obj'); D = np.stack([rd(f'{SRC}/identity{m:03d}.obj') - N for m in range(K)]); np.savez_compressed(CA, N=N, D=D)
Z = np.load(CA); N, D = Z['N'].astype(float), Z['D'].astype(float)
uv, V = [], {}
for l in open(f'{SRC}/generic_neutral_mesh.obj'):
    if l.startswith('vt '): uv.append([float(x) for x in l.split()[1:3]])
    elif l.startswith('f '):
        for t in l.split()[1:]:
            a, b = (int(x) - 1 for x in t.split('/')[:2])
            if a < 9409: V.setdefault(a, b)
F = np.array(sorted(V)); U = np.array([uv[V[a]] for a in F]); at = lambda u, v: F[((U - (u, v)) ** 2).sum(1).argmin()]
P = {k: at(*q) for k, q in dict(chin=(.5, .27), lipU=(.5, .508), lipC=(.5, .464), lipL=(.5, .35), noseB=(.5, .545), noseT=(.5, .6), nasion=(.5, .725), hair=(.5, .905), cheekL=(.72, .62), cheekR=(.28, .62), jawL=(.74, .4), jawR=(.26, .4), alaL=(.545, .566), alaR=(.455, .566), mouthL=(.592, .46), mouthR=(.408, .46), buccL=(.67, .47), buccR=(.33, .47), lidU=(.65, .728), lidD=(.65, .706), browM=(.65, .772)).items()}
EL, ER = slice(21451, 23021), slice(23021, 24591)
def measure(X):
    p = {k: X[i] for k, i in P.items()}; e = (X[EL].mean(0) + X[ER].mean(0)) / 2; w = lambda a: abs(p[a + 'L'][0] - p[a + 'R'][0])
    ring = F[(abs(U[:, 0] - .65) < .02) & (abs(U[:, 1] - .7175) < .03)]; y = X[ring, 1]
    return dict(lower=e[1] - p['chin'][1], chin=p['lipC'][1] - p['chin'][1], nose=p['nasion'][1] - p['noseB'][1], noseW=w('ala'), noseOut=p['noseT'][2] - p['nasion'][2], bridge=p['nasion'][2] - e[2], cheek=w('cheek'), jaw=w('jaw'), bucc=w('bucc'), cheekOut=(p['cheekL'][2] + p['cheekR'][2]) / 2 - e[2], mouth=w('mouth'), lips=p['lipU'][1] - p['lipL'][1], eyes=abs(X[EL].mean(0)[0] - X[ER].mean(0)[0]), brow=p['browM'][1] - e[1], fore=p['hair'][1] - e[1])
KEY = list(measure(N)); vec = lambda X: np.array([measure(X)[k] for k in KEY]); base = vec(N); J = np.stack([vec(N + d) - base for d in D], 1)
f = os.path.join(R, 'tools/characters/ict_leads.json'); L = json.load(open(f)); face = lambda c: N + np.tensordot(np.array((c + [0] * K)[:K]), D, 1)
a = [x for x in sys.argv[2:] if not x.startswith('--') and '=' not in x]; W = {k: float(v) for k, v in (x.split('=') for x in sys.argv[2:] if '=' in x)}
if sys.argv[1] == 'show':
    names = a or [k for k, v in L.items() if isinstance(v, dict) and 'c' in v]; M = np.array([vec(face(L[n]['c'])) for n in names]); print(' ' * 24 + ' '.join(f'{k:>8}' for k in KEY))
    for n, m in zip(names, M): print(f'{n:24}' + ' '.join(f'{x:8.1f}' for x in m))
    print(f'{"mean":24}' + ' '.join(f'{x:8.1f}' for x in M.mean(0)) + '\n' + f'{"spread (sd)":24}' + ' '.join(f'{x:8.1f}' for x in M.std(0)))
else:
    n = a[0]; c = np.array((L[n]['c'] + [0] * K)[:K], float); want = np.array([W.get(k, 0) for k in KEY]); s = np.array([1.0 if k in W else 0.25 for k in KEY])
    # modes are standard deviations of real faces' variation: keep every one within 2.6
    dc = np.zeros(K); lam = 0.6
    for _ in range(60):
        A = (J * s[:, None]); r = (want - J @ dc) * s; free = np.abs(c + dc) < 2.6; g = np.zeros(K); g[free] = np.linalg.solve(A[:, free].T @ A[:, free] + lam * np.eye(free.sum()), A[:, free].T @ r - lam * dc[free]); dc = np.clip(c + dc + 0.5 * g, -2.6, 2.6) - c
    out = [round(float(x), 2) for x in c + dc]; m0, m1 = vec(face(L[n]['c'])), vec(face(out))
    for k, x, y in zip(KEY, m0, m1): print(f'{k:9}{x:7.1f} -> {y:6.1f}' + (f'   asked {W[k]:+.1f}' if k in W else ''))
    print('largest coefficient', max(abs(x) for x in out))
    if '--write' in sys.argv: L[n]['c'] = out; json.dump(L, open(f, 'w'), indent=1, ensure_ascii=False); print('written')
