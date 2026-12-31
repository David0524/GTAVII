"""What grew between two heap snapshots of one page: python3 tools/perf/heapgrow.py <a.json> <b.json>   (the .json tools/perf/heap.ts writes beside each snapshot)"""
import json, sys
a, b = (json.load(open(f)) for f in sys.argv[1:3])
print(f"reachable {a['totalMB']} -> {b['totalMB']} MB, array buffers {a['arrayBuffersMB']} -> {b['arrayBuffersMB']} MB")
print('\nby owner, MB'); oa, ob = ({r['owner']: r['mb'] for r in x['owners']} for x in (a, b))
for k in sorted(set(oa) | set(ob), key=lambda k: oa.get(k, 0) - ob.get(k, 0))[:15]: print(f"{ob.get(k, 0) - oa.get(k, 0):+8.1f}  {k}")
for what, i, f in (('MB', 1, 1048576), ('count', 0, 1)):
    print(f'\nby type and constructor, {what}'); z = [0, 0]
    for k in sorted(set(a['kinds']) | set(b['kinds']), key=lambda k: a['kinds'].get(k, z)[i] - b['kinds'].get(k, z)[i])[:30]:
        x, y = a['kinds'].get(k, z), b['kinds'].get(k, z); print(f"{(y[i] - x[i]) / f:+12.2f}   {x[0]:>8} -> {y[0]:<8} {k}")
