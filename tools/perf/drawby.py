#!/usr/bin/env python3
"""--drawby runs: draws, triangles and own CPU per frame by owner. usage: drawby.py old new [rows]"""
import sys, json, collections, re
A, B = (json.load(open(r.rstrip('/') + '/probe.json')) for r in sys.argv[1:3]); N = int(sys.argv[3]) if len(sys.argv) > 3 else 22
def tab(p, w, f):
    W = p['drawBy'][w]; o = collections.defaultdict(lambda: [0, 0, 0])
    for k, v in W['by'].items():
        for i in range(3): o[f(k)][i] += v[i] / W['frames']
    return W['frames'], o
def top(k): a = k.split('|'); return a[0] + ' | ' + a[1].split('/')[0]
for w in ('start', 'walk'):
    for title, f, n in (('pass', lambda k: k.split('|')[0], 4), ('pass | group', top, N), ('pass | path | material', lambda k: k, N)):
        fa, a = tab(A, w, f); fb, b = tab(B, w, f); print(f'\n## {w} ({fa} vs {fb} frames) by {title}: draws, k triangles, CPU ms per frame')
        for k in sorted(set(a) | set(b), key=lambda k: -abs(b[k][0] - a[k][0]))[:n]: print(f'{a[k][0]:7.1f} -> {b[k][0]:7.1f} | {a[k][1]/1e3:7.0f} -> {b[k][1]/1e3:7.0f} | {a[k][2]:5.1f} -> {b[k][2]:5.1f} | {k}')
def links(p, play):
    c = collections.Counter()
    for t, ph, lab, nm, n in p.get('linkLog', []):
        if not play or ph in ('dialogue', 'walk', 'end'): c[re.sub(r'\d+', '#', lab if play else re.sub(r'^.*\[', '[', lab)) + (f' ({nm})' if play else '')] += 1
    return c
for nm, p in (('old', A), ('new', B)):
    c = links(p, True); print(f'\n## links in play, {nm}: {sum(c.values())}'); [print(f'  {v} x {k}') for k, v in c.most_common(30)]
a, b = links(A, False), links(B, False); print(f'\n## links, whole run by material: {sum(a.values())} -> {sum(b.values())}')
for k in sorted(set(a) | set(b), key=lambda k: -abs(b[k] - a[k]))[:25]: print(f'{a[k]:4d} -> {b[k]:4d}  {k}')
