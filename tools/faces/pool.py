"""Faces for passers-by: grown adults by sex, age and background, each at least MIN mm (mean over the face) from every written character and every
other pool head. Shapes come from ICT's identity modes, steered by plain measures (identity.py), never fitted to a person.
  python pool.py            writes tools/characters/ict_pool.json (all replaced; _topo, the shared mesh, stays)
  python pool.py --add      leaves every head there is as it is and adds those of MORE that are missing"""
import sys, os, json, numpy as np
ADD = '--add' in sys.argv
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H); sys.argv = ['identity.py', 'show', 'teddy_ict_a']
import io, contextlib
with contextlib.redirect_stdout(io.StringIO()): import identity as I
F = os.path.join(H, '../characters/ict_pool.json'); P = json.load(open(F)); LE = json.load(open(os.path.join(H, '../characters/ict_leads.json'))); MIN = 4.2
D = I.D[:, :9409]; shape = lambda c: (lambda X: X - X.mean(0))(np.tensordot((list(c) + [0] * 40)[:40], D, 1)); dist = lambda a, b: float(np.sqrt(((a - b) ** 2).sum(-1).mean()))
lead = {k: v for k, v in LE.items() if isinstance(v, dict) and 'c' in v and not k.endswith('_b')}
WOM = 'delphine cast_marjorie_kell cast_mi_sook_baek cast_mei_lin_chow cast_albertine_cho cast_odessa_pruitt cast_ruth_calloway cast_eleni_varelas cast_rita_haines cast_claudette_bijou cast_nora_finch cast_myrna_pelletier'.split()
M = {s: np.array([I.vec(I.face(v['c'])) for k, v in lead.items() if (k in WOM) == (s == 'f')]) for s in 'fm'}
MU, SD = {s: M[s].mean(0) for s in 'fm'}, {s: M[s].std(0) for s in 'fm'}; K = I.KEY
# background: how the measures lean (mm); widely overlapping, every person also varies freely
LEAN = {'afr': dict(noseW=4, lips=5, bridge=-3, noseOut=-1), 'asn': dict(noseOut=-2, bridge=-4, cheek=4, cheekOut=2), 'lat': dict(noseW=1.5, lips=1.5, cheek=2), 'cau': dict(noseOut=1, lips=-2)}
ANC = {'afr': [1, 0, 0], 'asn': [0, 1, 0], 'lat': [.15, .15, .7], 'cau': [0, 0, 1]}
TONE = {'afr': ['#4a2e1f', '#5c3a26', '#6e4630', '#7a5038', '#8a5c40'], 'asn': ['#d9b48e', '#d2ac86', '#c89f7a', '#e0c09c'], 'lat': ['#b88a66', '#a87a58', '#c79a76', '#94694a'], 'cau': ['#e2bda2', '#d9ae90', '#e6c8b2', '#cf9e80']}
IRIS = {'afr': ['#2e1a10', '#3a2214'], 'asn': ['#2a1a10', '#38220f'], 'lat': ['#3a2414', '#2e1a10', '#5a4028'], 'cau': ['#4a5a68', '#5a4632', '#6b7a5a', '#50626f']}
m, w = (lambda n: 'Male_Adult_%02d' % n), (lambda n: 'Female_Adult_%02d' % n); PB = 'Female_Party_02'
# (only photo heads whose brows came over; the others have none in their maps)
SKIN = {('m', 'afr'): [m(12), m(18), m(4)], ('m', 'asn'): [m(9), m(10)], ('m', 'lat'): [m(7), m(20), m(10)], ('m', 'cau'): [m(8), m(11), m(16), m(6), m(1)],
        ('f', 'afr'): [w(6), PB], ('f', 'asn'): [w(11), w(14)], ('f', 'lat'): [w(15), w(14), PB], ('f', 'cau'): [w(9), w(4), w(17)]}
OLD = {'m': [m(3), m(13), m(14)], 'f': [w(2), m(3)]}
WANT = [('f', 'afr', 48), ('f', 'cau', 45), ('f', 'cau', 56), ('f', 'asn', 44), ('f', 'asn', 55), ('f', 'lat', 42), ('f', 'lat', 54), ('f', 'afr', 68), ('f', 'cau', 66), ('f', 'asn', 70), ('f', 'lat', 63),
        ('m', 'afr', 46), ('m', 'afr', 55), ('m', 'asn', 48), ('m', 'lat', 47), ('m', 'cau', 53), ('m', 'afr', 69), ('m', 'asn', 66), ('m', 'lat', 64),
        ('m', 'asn', 31), ('m', 'asn', 36), ('m', 'lat', 30), ('m', 'lat', 35), ('m', 'afr', 33), ('m', 'cau', 34), ('f', 'asn', 36), ('f', 'lat', 35), ('f', 'afr', 37),
        ('m', 'afr', 39), ('m', 'afr', 51), ('m', 'cau', 60), ('m', 'cau', 45), ('m', 'lat', 51), ('f', 'afr', 42), ('f', 'afr', 57), ('f', 'cau', 38), ('m', 'cau', 40), ('f', 'lat', 47)]
# twenty more (31 December), nobody near an age where they could be taken for young
MORE = [('f', 'afr', 39), ('f', 'afr', 46), ('f', 'afr', 53), ('f', 'cau', 52), ('f', 'cau', 49), ('f', 'cau', 61), ('f', 'asn', 48), ('f', 'asn', 61), ('f', 'lat', 50), ('f', 'lat', 58),
        ('m', 'afr', 36), ('m', 'afr', 43), ('m', 'afr', 60), ('m', 'cau', 37), ('m', 'cau', 48), ('m', 'cau', 67), ('m', 'asn', 42), ('m', 'asn', 56), ('m', 'lat', 41), ('m', 'lat', 58)]
if ADD: WANT = [w_ for w_ in MORE if '%s_%s_%d' % w_ not in P['heads']]
else: P['heads'] = {'_topo': P['heads']['_topo']}
P['defaults']['neckCut'] = .137                                  # (one mesh for all: the cut is the pool's, not a head's)
for v in P['heads'].values():                                    # (no passer-by under 25)
    if v.get('tag'): v['tag']['age'][0] = max(25, v['tag']['age'][0])
have = [shape(v['c']) for v in lead.values()] + [shape(v['c']) for k, v in P['heads'].items() if k != '_topo']; r = np.random.default_rng(1975 if ADD else 1974)
def solve(c, want, lam=0.6):
    dc = np.zeros(40); s = np.ones(len(K))
    for _ in range(40):
        free = np.abs(c + dc) < 2.4; g = np.zeros(40); A = I.J[:, free]; g[free] = np.linalg.solve(A.T @ A + lam * np.eye(free.sum()), A.T @ (want - I.J @ dc) - lam * dc[free]); dc = np.clip(c + dc + .5 * g, -2.4, 2.4) - c
    return c + dc
for n, (s, a, age) in enumerate(WANT):
    best = None
    for _ in range(40):
        c = np.concatenate([r.normal(0, .75, 40)]); old = max(0, age - 40) / 30
        t = MU[s] + r.normal(0, 1, len(K)) * SD[s] * .9 + np.array([LEAN[a].get(k, 0) for k in K]) + old * np.array([dict(lips=-4, nose=2, noseOut=1, bucc=2, cheekOut=-1.5).get(k, 0) for k in K])
        # grown proportions: a long enough lower face and nose, eyes not set wide or low
        i = {k: j for j, k in enumerate(K)}; t[i['lower']] = max(t[i['lower']], (113 if ADD else 106) if s == 'f' else (124 if ADD else 119)); t[i['nose']] = max(t[i['nose']], 46 if s == 'f' else 51); t[i['jaw']] = max(t[i['jaw']], 92 if s == 'f' else 104)
        c = solve(c, t - I.vec(I.face(c))); X = shape(c); d = min(dist(X, h) for h in have)
        if best is None or d > best[0]: best = (d, c, X)
        if d > MIN + .8: break
    d, c, X = best; have.append(X); base = SKIN[(s, a)]; o = OLD[s]; first = base[n % len(base)]
    skin = [first, base[(n + 1) % len(base)], int(r.integers(2))] if age < 42 else [first, o[n % len(o)], int(r.integers(2))] if age < 58 or a in ('afr', 'asn') else [o[n % len(o)], first, int(r.integers(2))]
    e = np.clip((age - 25) / 40, 0, 1.2); sc = {'naso': round(float(.2 + 1.4 * e), 2), 'undereye': round(float(.2 + 1.3 * e), 2)}
    sc['old'] = round(float(max(.45 if s == 'f' else .25, (age - 28) / 32)), 2)                              # (nobody without a line: a smooth face reads far too young)
    sc['asym'] = round(float(r.uniform(.4, 1.1)), 2)
    if ADD: sc['old'] = round(max(sc['old'], .85) + .1, 2); sc['undereye'] = round(max(sc['undereye'], 1.2) + .1, 2); sc['naso'] = round(max(sc['naso'], 1.1) + .1, 2); sc['jaw'] = .6; sc.update({'woman': .6} if s == 'f' else {})
    if a == 'asn': q = r.uniform(.6, 1.2, 5); sc.update(lid=round(q[0], 2), fold=round(q[1], 2), bridge=round(q[2] * .8, 2), midface=round(q[3] * .7, 2), cheek=round(q[4] * .8, 2))
    hair = {'f': ['short', 'curly', 'long', 'tied'], 'm': ['short', 'short', 'bald', 'curly']}[s][n % 4]; hair = 'curly' if a == 'afr' else hair
    e = dict(made=1, c=[round(float(x), 2) for x in c], tone=TONE[a][n % len(TONE[a])], iris=IRIS[a][n % len(IRIS[a])], brow='#1a1410' if a != 'cau' else ['#5a4030', '#3a2a20', '#7a6a58'][n % 3], tag=dict(sex=int(s == 'm'), age=[max(25, age - 9), min(82, age + 9)], anc=ANC[a], hair=hair), seed=1000 + n * 37,
             skin=skin, lipSat=.75 if s == 'f' else .5, flush={'cau': .5, 'lat': .3, 'asn': .3, 'afr': .2}[a], sculpt=sc, stubble=round(float(r.uniform(.1, .7)), 2) if s == 'm' else 0)
    if ADD: e['tag']['age'][0] = max(33, e['tag']['age'][0])
    if ADD: e['lidDrop'] = .0024
    if hair == 'bald': e['pattern'] = 'horseshoe'
    P['heads'][f'{s}_{a}_{age}'] = e; print(f'{s}_{a}_{age}', '%.1f mm from the nearest' % d, 'largest %.1f' % np.abs(c).max(), ' '.join(f'{k} {v:.0f}' for k, v in zip(K, I.vec(I.face(c))) if k in ('lower', 'noseW', 'jaw', 'lips', 'eyes')))
if ADD and 'f_cau_49' in P['heads']: h_ = P['heads']['f_cau_49']; h_['sculpt'].update(old=1.3, naso=1.8, undereye=1.8, cheek=.6); h_['tag']['age'] = [46, 64]; h_['lidDrop'] = .003      # (read about thirty)
if not ADD:
  for k in ('f_lat_42', 'f_afr_42', 'f_afr_37', 'f_asn_44', 'm_cau_34', 'f_lat_35'): P['heads'].pop(k, None)     # looked at, and could be taken for under 25 at a glance: out
out = json.dumps(P, indent=1, ensure_ascii=False); open(F + '.new', 'w').write(out); os.replace(F + '.new', F)
