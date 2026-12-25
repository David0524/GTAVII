#!/usr/bin/env python3
"""Joins two branches' city tiles (public/data/chunks/*.bin) section by section, for git merges that call every changed tile a clash.
A tile holds its buildings, wall occlusion, doors, ground and paint in sections of their own (src/shared/chunkFormat.ts), so streets' curbs and
engine's houses can both be kept: each section comes from the side that changed it since the common ancestor. A section both sides
changed stops the run, and nothing is written.
  python3 tools/integration/mergeTiles.py OURS THEIRS      writes the joined tiles into the working tree
"""
import os, struct, subprocess, sys
from collections import Counter, OrderedDict
DIR = 'public/data/chunks'
git = lambda *a: subprocess.run(['git', *a], capture_output=True, check=True).stdout
ours, theirs = sys.argv[1:3]
base = git('merge-base', ours, theirs).decode().strip()
tree = lambda r: {f: m.split()[2] for m, f in (l.split('\t') for l in git('ls-tree', '-r', r, DIR).decode().splitlines())}
def sections(blob):
    b, o, d = git('cat-file', 'blob', blob), 12, OrderedDict()
    while o < len(b):
        n = struct.unpack('<I', b[o + 4:o + 8])[0]; assert b[o:o + 4] not in d; d[b[o:o + 4]] = b[o + 8:o + 8 + n]; o += 8 + n
    assert o == len(b); return b[:12], d
B, O, T = tree(base), tree(ours), tree(theirs); out, clash, mine, other = {}, [], Counter(), Counter()
for f in sorted({*B, *O, *T}):
    b, o, t = B.get(f), O.get(f), T.get(f)
    if o == t or t == b: pick = o
    elif o == b: pick = t
    elif None in (b, o, t): clash.append(f'{f}: added or removed'); continue
    else:
        (head, sb), (_, so), (_, st) = sections(b), sections(o), sections(t); res = []
        for k in list(st) + [k for k in so if k not in st]:   # engine's order: the writer's
            x, y, z = sb.get(k), so.get(k), st.get(k)
            if y != x and z != x and y != z: clash.append(f'{f}: {k.decode()} changed on both sides'); continue
            v = y if z == x else z; mine[k.decode()] += y != x; other[k.decode()] += z != x
            if v is not None: res.append(k + struct.pack('<I', len(v)) + v)
        out[f] = head + b''.join(res); continue
    out[f] = pick
if clash: print('\n'.join(clash)); sys.exit(1)
joined = 0
for f, v in out.items():
    if v is None:
        if os.path.exists(f): os.remove(f)
        continue
    if isinstance(v, bytes): joined += 1
    open(f, 'wb').write(v if isinstance(v, bytes) else git('cat-file', 'blob', v))
print(f'{len(out)} tiles, {joined} joined from both sides; sections from ours {dict(+mine)}, from theirs {dict(+other)}')
