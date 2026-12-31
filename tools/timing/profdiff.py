"""Which functions of the main thread grew: reads <out>.profile.json of pair.ts --profile=N.
  python3 tools/timing/profdiff.py x.json.profile.json [how many]
Self time, ms a frame, the middle of the visits; the profiler itself costs time, so read differences and shares. (idle) and (program) are not work of the game's code."""
import json, statistics as s, sys
d = json.load(open(sys.argv[1])); n = int(sys.argv[2]) if len(sys.argv) > 2 else 12; out = ('(idle)', '(program)', '(root)')
for spot in sorted({v['spot'] for v in d['prof'][0]}):
    V = [[v for v in p if v['spot'] == spot] for p in d['prof']]
    def mid(i, w, k): return s.median(v[w].get(k, 0) for v in V[i])
    def rng(i, w, k): l = [v[w].get(k, 0) for v in V[i]]; return f'{min(l):.2f}-{max(l):.2f}'
    busy = [s.median(sum(x for k, x in v['self'].items() if k not in out) for v in V[i]) for i in (0, 1)]
    print(f"place {spot}: busy ms a frame under the profiler, A {busy[0]:.1f} B {busy[1]:.1f}\n A {d['sides'][0]}\n B {d['sides'][1]}")
    for w, t in (('self', 'SELF TIME, grew most'), ('total', 'WITH ALL IT CALLS, grew most')):
        ks = {k for i in (0, 1) for v in V[i] for k in v[w]} - set(out); l = sorted(((mid(1, w, k) - mid(0, w, k), k) for k in ks), reverse=True)
        print(f' {t}'); [print(f'  {x:+6.2f}  {mid(0, w, k):6.2f} -> {mid(1, w, k):6.2f}  (visits {rng(0, w, k)} -> {rng(1, w, k)})  {k}') for x, k in l[:n]]
        if w == 'self': print(' shrank most'); [print(f'  {x:+6.2f}  {mid(0, w, k):6.2f} -> {mid(1, w, k):6.2f}  {k}') for x, k in l[-5:][::-1]]
    top = [k for _, k in sorted(((mid(1, 'self', k) - mid(0, 'self', k), k) for k in {k for v in V[1] for k in v['self']} - set(out)), reverse=True)[:6]]
    print(' where they sit and who calls them (B)')
    for k in top:
        for w in ('at', 'by'): print('  ', '; '.join(f'{x} {m:.2f}' for m, x in sorted(((mid(1, w, q), q) for q in {q for v in V[1] for q in v[w]} if q.startswith(k + ' ')), reverse=True)[:4]))
