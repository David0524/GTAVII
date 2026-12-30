#!/usr/bin/env python3
"""Joins two branches' lists of things in the street (furniture, benches, trees, shop goods) piece by piece: the lists are one line each, so git calls any two changes a clash.
Starts from THEIRS and carries OURS' changes since the common ancestor over: what we took away goes, what we added is put at the end. A piece both sides moved stays as THEIRS has it,
and our replacement for it (the nearest new piece of the kind within 8 m) is left out. Prints every such piece.
  python3 tools/integration/mergeLists.py OURS THEIRS
"""
import json, math, subprocess, sys
from collections import Counter
git = lambda *a: subprocess.run(['git', *a], capture_output=True, check=True, text=True).stdout
ours, theirs = sys.argv[1:3]; base = git('merge-base', ours, theirs).strip()
D = lambda q: json.dumps(q, separators=(',', ':'), ensure_ascii=False)
FILES = {'public/data/furniture.json': (['items'], lambda q: q[1:3]), 'public/data/parks.json': (['benches', 'trees'], lambda q: q[:2]), 'public/data/shopwork.json': ([None], lambda q: q[1:3])}
for f, (keys, at) in FILES.items():
    t = git('show', f'{theirs}:{f}'); B, O, T = json.loads(git('show', f'{base}:{f}')), json.loads(git('show', f'{ours}:{f}')), json.loads(t); out = T
    for k in keys:
        b, o, c = (x if k is None else x[k] for x in (B, O, T)); cb, co, cc = (Counter(map(D, x)) for x in (b, o, c))
        gone, new = cb - co, co - cb; both = [json.loads(q) for q in (gone - cc).elements()]; add = [json.loads(q) for q in new.elements()]; add = [q for q in add if cc[D(q)] == 0]
        for g in both:
            near = min((q for q in add if len(q) == len(g) and (not isinstance(g[0], str) or q[0] == g[0])), key=lambda q: math.dist(at(q), at(g)), default=None)
            hit = near is not None and math.dist(at(near), at(g)) < 8
            print(f, k, 'moved on both sides, theirs stays:', D(g), '; ours left out:' if hit else '; no replacement of ours', D(near) if hit else '')
            if hit: add.remove(near)
        left, res = Counter(gone), []
        for q in c:
            if left[D(q)] > 0: left[D(q)] -= 1
            else: res.append(q)
        res += add; print(f, k, f'{len(c)} - {len(c) + len(add) - len(res)} + {len(add)} = {len(res)}')
        if k is None: out = res
        else: out[k] = res
    open(f, 'w').write(D(out) + ('\n' if t.endswith('\n') else ''))
