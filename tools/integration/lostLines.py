#!/usr/bin/env python3
"""What a merge dropped: lines one side added since the common base that the merge does not have, in files BOTH sides changed.
   python3 tools/integration/lostLines.py <merge commit> [...]     (12-31: a merge of 12-25 had dropped the step that climbs ladders)
A line rewritten on purpose shows up too: read them. Exit 1 when there is anything to read."""
import subprocess, sys
g = lambda *a: subprocess.run(['git', *a], capture_output=True, text=True, errors='replace').stdout
some = False
for m in sys.argv[1:]:
    ps = g('log', '-1', '--format=%P', m).split()
    if len(ps) < 2: continue
    base = g('merge-base', *ps).strip(); ch = [set(g('diff', '--name-only', base, p).split('\n')) for p in ps]
    for f in sorted(x for x in set.intersection(*ch) if x.startswith(('src/', 'tests/', 'tools/')) and x.endswith(('.ts', '.js', '.mjs', '.cjs', '.py'))):
        now = {l.strip() for l in g('show', f'{m}:{f}').split('\n')}
        for i, p in enumerate(ps):
            add = [l[1:].strip() for l in g('diff', '-U0', base, p, '--', f).split('\n') if l.startswith('+') and not l.startswith('+++')]
            lost = [l for l in add if len(l) > 8 and l not in now]
            if lost:
                some = True; print(f'{m[:9]} {f}: {len(lost)} of {len(add)} lines of parent {i + 1} ({p[:9]})')
                for l in lost[:12]: print('     ', l[:200])
sys.exit(1 if some else 0)
