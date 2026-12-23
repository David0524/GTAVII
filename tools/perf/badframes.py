#!/usr/bin/env python3
"""Worst frames of a run: self time by leaf (with the nearest named callers) from profiles.json.gz.
usage: badframes.py perf-out/<run> [n]"""
import sys, json, gzip, collections
run = sys.argv[1].rstrip('/'); N = int(sys.argv[2]) if len(sys.argv) > 2 else 6
p = json.load(open(run + '/probe.json')); P = json.loads(gzip.open(run + '/profiles.json.gz').read())
at = {p['phases'][x[0]]: x[1] for x in p['phaseAt']}
fr = sorted(((f[1], f[0], p['phases'][f[3]]) for f in p['frames'] if f[0] > at['intro']), reverse=True)[:N]
print('#', run.split('/')[-1])
for iv, t, ph in fr:
    a, b = t - iv, t; self_ = collections.Counter()
    for name, pr in P.items():
        if name not in at: continue
        by = {n['id']: n for n in pr['nodes']}; par = {c: n['id'] for n in pr['nodes'] for c in n.get('children', [])}
        now = at[name]
        for sid, dt in zip(pr['samples'], pr['timeDeltas']):
            now += dt / 1000
            if a <= now <= b:
                st, i = [], sid
                while i is not None and len(st) < 5:
                    st.append(by[i]['callFrame']['functionName'] or 'anon'); i = par.get(i)
                self_[' < '.join(st)] += dt / 1000
    print(f'{iv/1000:.1f} s frame at {t/1000:.1f} s ({ph}):')
    for k, v in self_.most_common(5): print(f'   {v/1000:5.2f} s  {k}')
