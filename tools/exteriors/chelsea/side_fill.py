"""Fills what side.py's records leave open from building research 2's kit rows (docs/research/buildings/kit/rows.json on claude/building-research-74-west, read by eye from the 1980s tax photographs), and adds the
houses side.py has no description for, the second pieces of houses the map cuts in two among them. What a record says stays.
  python3 tools/exteriors/chelsea/side.py > a.json;  python3 tools/exteriors/chelsea/side_fill.py a.json > rows.json;  then side_faces.ts"""
import collections, json, subprocess, sys
from side_blocks import BLOCKS, REF
kit = json.loads(subprocess.check_output(['git', 'show', REF + 'kit/rows.json'])); kit = kit['rows'] if isinstance(kit, dict) else kit
d = json.load(open(sys.argv[1])); rows = d['rows']; by = {}; n = collections.Counter(); blocks = {str(b) for b in BLOCKS} | {'723', '747'}
one = lambda v: v[0] if isinstance(v, list) and v else v
kit = [q for q in kit if q['record'].split('/')[0] in blocks and not q.get('part') and q.get('storeys') and q['storeys'] >= 2]
for q in kit:
    for k in (one(q['id']), one(q.get('was'))):
        if isinstance(k, int): by.setdefault(k, q)
known = lambda q, f: q.get(f) if f not in q.get('blank', []) else None
wall = lambda w: {'metal': 'gray'}.get(w, w)
def look(r, q): # what the records' words hardly ever say
    for f in ('shade', 'window'):
        if known(q, f): r[f] = q[f]
    if q.get('blank'): r['blank'] = [f for f in q['blank'] if f in ('trim', 'heads')] or None
    if not r.get('blank'): r.pop('blank', None)
    if q.get('ground') and (q.get('grades') or {}).get('ground') in ('A', 'B', 'C') and not r['ave']:
        if q['ground'] == 'shops' and not r.get('shop'): r['shop'] = True; r.pop('stoop', None); n['shop'] += 1
        if q['ground'] == 'house door' and r.get('shop'): del r['shop']; n['house door'] += 1
    if q.get('stoop') and not r.get('shop') and not r.get('stoop'): r['stoop'] = True; n['stoop'] += 1
for r in rows:
    q = by.get(r['id'])
    if not q: n['no kit row'] += 1; continue
    for f in list(r.get('guess', [])):
        v = known(q, f)
        if v: r[f] = wall(v) if f == 'wall' else v; r['guess'].remove(f); n[f] += 1
    if not r.get('guess'): r.pop('guess', None)
    if r['trim'] == 'dark' and known(q, 'trim') and q['trim'] != 'dark': r['trim'] = q['trim']; n['trim'] += 1
    look(r, q)
have = {r['id'] for r in rows}
for q in kit:
    g = one(q['id'])
    if not isinstance(g, int) or g in have or 'not drawable' in q.get('note', '') or not q.get('wall'): continue
    have.add(g); r = {k: q[k] for k in ('address', 'street', 'ave', 'no', 'storeys', 'conf', 'bays', 'raised', 'attic', 'stoop', 'fire', 'heads', 'shop', 'wide') if q.get(k)}
    r = dict(id=g, street=0, ave=0, **{k: v for k, v in r.items() if k not in ('street', 'ave')}) | {'street': q['street'], 'ave': q['ave']}; r['wall'] = wall(q['wall']); r['crown'] = q.get('crown') or ('plain' if q['storeys'] < 7 else 'parapet'); r['trim'] = q.get('trim') or 'dark'; r.setdefault('heads', 'lintel')
    if q.get('pieceOf'): r.pop('fire', None); r.pop('stoop', None)
    look(r, q); rows.append(r); n['new'] += 1
print(dict(n), file=sys.stderr); json.dump(d, sys.stdout, indent=0)
