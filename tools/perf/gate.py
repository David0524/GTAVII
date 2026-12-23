#!/usr/bin/env python3
"""Release gate summary. usage: gate.py old1,old2 new1,new2   (names under perf-out; runs with --no-trace --gl --counts)
Per run and as means: play = dialogue + walk. Card = the intro phase. '!' marks a mean over +10%."""
import json, re, statistics as st, subprocess, sys
def load(r):
    p = json.load(open(f'perf-out/{r}/probe.json')); at = {p['phases'][x[0]]: x[1] for x in p['phaseAt']}; end = at.get('end', 1e15)
    def win(a, b): return [x for x in p['frames'] if at[a] <= x[0] < b], [x[1] for x in p['draws'] if at[a] <= x[0] < b]
    o = {}
    if 'dialogue' not in at or 'walk' not in at: return {'ERR': p['meta']['notes'].get('error', 'did not reach play')}, p
    for n, a, b in (('play', 'dialogue', end), ('dialogue', 'dialogue', at['walk']), ('walk', 'walk', end)):
        F, D = win(a, b); o[f'{n} frame ms'] = st.median(x[1] for x in F); o[f'{n} loop cpu ms'] = st.median(x[2] for x in F); o[f'{n} draws'] = st.median(D)
        if n != 'play': o[f'{n} worst frame ms'] = max(x[1] for x in F)
    o['card worst ms'] = max(x[1] for x in win('intro', at['dialogue'])[0]); o['NG to play s'] = (at['dialogue'] - at['intro']) / 1000
    I = p.get('issued') or []; o['links in play'] = sum(n for t, n in I if at['dialogue'] <= t < end); o['links total'] = sum(n for _, n in I)
    o['console errors'] = len(p['meta']['consoleErrors'])
    if 'glErrors' in p['meta']: o['GL errors'] = sum(p['meta']['glErrors'].values())
    t = subprocess.run([sys.executable, 'tools/perf/texcat.py', f'perf-out/{r}'], capture_output=True, text=True).stdout
    m = re.search(r'\*\*([\d.]+) MB\*\*\s+render targets ([\d.]+)', t)
    if m: o['tex+RT MB'] = float(m[1]) + float(m[2])
    R = p['meta']['notes'].get('rssMB') or {}
    if isinstance(R, str): R = json.loads(R)
    o['GPU process MB'], o['page process MB'] = R.get('gpu-process', 0), R.get('renderer', 0)
    return o, p
if __name__ == '__main__':
    A, B = ([(r, load(r)[0]) for r in a.split(',')] for a in sys.argv[1:3])
    for r, o in A + B:
        if 'ERR' in o: print('!!', r, o['ERR'])
    A, B = ([o for _, o in X if 'ERR' not in o] for X in (A, B))
    if not A or not B: sys.exit('nothing to compare')
    for k in B[0]:
        a, b = [o.get(k, 0) for o in A], [o.get(k, 0) for o in B]; ma, mb = st.mean(a), st.mean(b); d = (mb / ma - 1) * 100 if ma else 0
        f = lambda v: ' / '.join(f'{x:.1f}' if abs(x) < 100 else f'{x:.0f}' for x in v)
        print(f'{k:24s} {f(a):>26s} -> {f(b):<26s} {d:+6.1f}%{" !" if d > 10 else ""}')
