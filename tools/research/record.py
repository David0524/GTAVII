"""Writes docs/research/buildings/<block>.json and .md from the city's records plus what was seen in the photographs, and STATUS.md.
  python3 tools/research/record.py <block> <seen.json>      python3 tools/research/record.py --status
seen.json: {"intro": "...", "checkedBy": "...", "seen": {"<lot>": {address, name, built, storeys, use, front, sides, shops1974, changes, confidence,
verdict, why, open, photos1980s (false if none), extraPhotos, bins (only these records), heightM, drop,
noRecord (the city's records do not list it), gameIds, outline + outlineFrom (with noRecord), removeIds (game parts that must go: later additions), heightFrom (only when heightM is an estimate: how it was made), outlineCertain (an outline given by hand that is the city's own footprint record), noMass (reason why the record's outline or height must not be built)}}}. Anything not seen stays out or goes in "open"."""
import glob, json, os, subprocess, sys
ROOT = os.path.join(os.path.dirname(__file__), '../..'); OUT = os.path.join(ROOT, 'docs/research/buildings')
VERDICTS = ['ok', 'mass ok, front not compared', 'wrong front', 'wrong building', 'missing', 'should not exist']
def status():
    T = {}; rows = []
    for f in sorted(glob.glob(OUT + '/[0-9]*.json')):
        r = json.load(open(f)); c = {k: sum(x['confidence'] == k for x in r) for k in 'ABCDE'}
        w = sum(x['verdict'] in VERDICTS[2:] for x in r); fx = sum(x.get('fixed', False) for x in r); b = os.path.basename(f)[:-5]
        rows.append(f'| [{b}]({b}.md) | {len(r)} | ' + ' | '.join(str(c[k]) for k in 'ABCDE') + f' | {w} | {fx} |')
        for k, v in [('n', len(r)), ('w', w), ('f', fx), *c.items()]: T[k] = T.get(k, 0) + v
    open(OUT + '/STATUS.md', 'w').write('# Building research: status\n\nMade by `tools/research/record.py`. A = photograph within five years of 1974; B = photographs before and after show the same; '
        'C = one side only; D = records without a photograph; E = nothing found. "Wrong" counts wrong front, wrong building, missing and should not exist.\n\n'
        '| Block | Records | A | B | C | D | E | Wrong | Fixed |\n|---|---|---|---|---|---|---|---|---|\n' + '\n'.join(rows)
        + f"\n| **{len(rows)} blocks** | {T.get('n',0)} | " + ' | '.join(str(T.get(k, 0)) for k in 'ABCDE') + f" | {T.get('w',0)} | {T.get('f',0)} |\n")
def masses(block, recs, S):
    """Real outlines and heights of the wrong and missing buildings, in the form the exteriors kit takes (herald_massing.json). New ids are kept in ids.json."""
    M = OUT + '/masses'; os.makedirs(M, exist_ok=True); led = json.load(open(M + '/ids.json')) if os.path.exists(M + '/ids.json') else {}
    used = {i for r in recs for i in r.get('removeIds', []) + (r['gameId'] if r['verdict'] == 'should not exist' else [])}; bl = []; n = {}
    mid = lambda o: [sum(p[i] for p in o) / len(o) for i in (0, 1)]; old = f'{M}/{part}.json'  # a house keeps its number for good, also when its address is written better: same lot, same middle within 3 m
    was = [(b['lot'], mid(b['parts'][0]['ring']), b['building']) for b in json.load(open(old))['buildings'] if b['new']] if os.path.exists(old) else []
    for r in recs:
        if r['verdict'] not in ('wrong building', 'missing') or not isinstance(r['footprint'], list) or r.get('noMass'): continue
        for f in r['footprint']:
            k = f"{r['lot']}/{f.get('bin') or r['address']}"; n[k] = n.get(k, 0) + 1; k += f'#{n[k]}' if n[k] > 1 else ''; g = next((i for i in r['gameId'] if i not in used), None)
            if g: used.add(g); new = False
            else:
                m = mid(f['outline']); had = next((i for l, c, i in was if l == f"{block}/{int(r['lot'][-4:])}" and abs(c[0] - m[0]) + abs(c[1] - m[1]) < 3), None)
                if had and k not in led: led[k] = had
                g = led.setdefault(k, max([900000, 900124, *led.values()]) + 1); new = True
            st = r['storeys'] if isinstance(r['storeys'], int) else None; top = r['heightM'] or (round(st * 3.5 + 1, 1) if st else None)
            if not top: continue
            bl.append({'building': g, 'new': new, 'replaces': r['gameId'], 'lot': f"{block}/{int(r['lot'][-4:])}", 'name': r['name'], 'address': r['address'], 'built': r['built'], 'storeys': r['storeys'], 'confidence': r['confidence'],
                'outlineFrom': f.get('from', 'city footprint record'), 'heightFrom': r.get('heightFrom') or 'record' if r['heightM'] else 'storeys x 3.5 m + 1 m: assumed', 'heightCertain': bool(r['heightM']) and not r.get('heightFrom'), 'outlineCertain': f.get('from') is None or bool(r.get('outlineCertain')), 'parts': [{'id': 'body', 'top': top, 'ring': f['outline']}]})
    json.dump(led, open(M + '/ids.json', 'w'), indent=0)
    gone = [{'id': i, 'certain': r['confidence'] in 'AB', 'why': r.get('why') or 'Open lot in the 1980s photograph; 1974 itself not seen.'}
            for r in recs for i in sorted(set(r.get('removeIds', []) + (r['gameId'] if r['verdict'] == 'should not exist' else [])))]
    json.dump({'note': f'Block {block}: what stood there in 1974 instead of the invented buildings. Metres above the sidewalk, rings in world x, z. "replaces" lists every game building on the same ground. "remove" lists game buildings to take away; "certain" false means the lot is known to be open only from a 1980s photograph, and 1974 is not proven.', 'source': f'docs/research/buildings/{part}.json', 'remove': gone, 'buildings': bl}, open(f'{M}/{part}.json', 'w'), indent=1, ensure_ascii=False)
if sys.argv[1] == '--status': status(); sys.exit()
part = sys.argv[1]; block = int(part.split('-')[0]); S = json.load(open(sys.argv[2]))
D = json.loads(subprocess.run(['npx', 'tsx', 'tools/research/lot.ts', str(block), '--json'], cwd=ROOT, capture_output=True, text=True, check=True).stdout)
lots = {l['lot']: l for l in D['lots']}; recs = []
for lot, s in S['seen'].items():
    lot = int(lot.split('#')[0])
    if s.get('drop'): continue
    bs = [] if s.get('noRecord') else [b for b in D['buildings'] if b['lot'] == lot and b['stood1974'] != 'no' and (not s.get('bins') or b['bin'] in s['bins'])]
    assert bs or s.get('noRecord'), f'lot {lot}: no building in the records; set noRecord if a photograph alone shows it'
    assert s['confidence'] in 'ABCDE' and s['verdict'] in VERDICTS, lot
    P = lots.get(lot, {}); ids = s.get('gameIds') or [g['id'] for b in bs for g in b['game'] if g['coversPct'] > (2 if g['standIn'] else 15) or (not g['standIn'] and g['insidePct'] > 60)]; ids = list(dict.fromkeys(ids))
    standin = [g for b in bs for g in b['game'] if g['coversPct'] > 15 and g['standIn']]
    r = {'lot': f'1-{block:05d}-{lot:04d}', 'lotToday': None if any(not b['demolished'] for b in bs) else sorted({x['lot'] for x in D['buildings'] if x['stood1974'] == 'no' and set(ids) & {g['id'] for g in x['game']}}) or None,
         'bin': [b['bin'] for b in bs], 'gameId': ids, 'address': s.get('address') or P.get('address'), 'name': s.get('name'),
         'built': s.get('built') or next((b['built'] for b in bs if b['built']), None), 'builtSource': s.get('builtSource', 'city footprint record (years ending in 0 or 5 are often estimates)' if any(b['built'] for b in bs) else None),
         'demolished': next((b['demolished'] for b in bs if b['demolished']), None), 'heightM': s.get('heightM') or max([b['heightM'] or 0 for b in bs], default=0) or None, 'storeys': s.get('storeys'),
         'footprint': [{'bin': b['bin'], 'areaM2': b['areaM2'], 'outline': b['outline']} for b in bs] if bs and s['verdict'] in ('wrong building', 'missing') else ({'areaM2': None, 'outline': s['outline'], 'from': s['outlineFrom']} if s.get('outline') else 'not known' if not bs else 'as in the game'),
         'use': s.get('use'), 'front': s.get('front'), **({'report': s['report']} if s.get('report') else {}), 'sides': s.get('sides'), 'shops1974': s.get('shops1974', []), 'changes': s.get('changes'),
         'photos': ([{'link': f'https://80snyc.bdon.org/photos/1/{block:05d}/{lot:04d}.jpg', 'archive': 'NYC Municipal Archives, 1980s tax photographs, via 80s.nyc', 'callNumber': f'Manhattan block {block} lot {lot}', 'date': 'c. 1982-1987', 'shows': s.get('shows', 'street front, color'), 'rights': 'City of New York; reference only'}] if s.get('photos1980s', True) else []) + s.get('extraPhotos', []),
         'confidence': s['confidence'], 'openQuestions': s.get('open', []), 'verdict': s['verdict'], 'why': s.get('why'), **({'removeIds': s['removeIds']} if s.get('removeIds') else {}), **({'noMass': s['noMass']} if s.get('noMass') else {}), **({'heightFrom': s['heightFrom']} if s.get('heightFrom') else {}), **({'outlineCertain': True} if s.get('outlineCertain') else {})}
    if isinstance(r['footprint'], dict): r['footprint'] = [r['footprint']]
    recs.append(r); r['_g'] = standin
recs.sort(key=lambda r: r['lot'])
order = {v: k for k, v in enumerate(['missing', 'wrong building', 'should not exist', 'wrong front', 'mass ok, front not compared', 'ok'])}
md = [f'# Block {part}', '', S.get('intro', ''), '', f"Photographs looked at by: {S.get('checkedBy', '?')}. Data: [{part}.json]({part}.json). World outlines (metres) are in the data for every wrong or missing building.", '', '## What must change, worst first', '']
bad = sorted([r for r in recs if order[r['verdict']] < 4], key=lambda r: S.get('worst', []).index(int(r['lot'][-4:])) if int(r['lot'][-4:]) in S.get('worst', []) else 99)
for k, r in enumerate(bad): md.append(f"{k + 1}. **{r['address']}** (lot {int(r['lot'][-4:])}, game {', '.join(map(str, r['gameId'])) or 'nothing'}): {r['verdict']}. {r['why'] or ''}")
md += ['', '## All buildings', '', '| Lot | Address | Built | Storeys | Height | Game | Sure? | Verdict | Front |', '|---|---|---|---|---|---|---|---|---|']
for r in recs: md.append(f"| {int(r['lot'][-4:])} | {r['address']}{', ' + r['name'] if r['name'] else ''} | {r['built'] or '?'}{', gone ' + str(r['demolished']) if r['demolished'] else ''} | {r['storeys'] or '?'} | {str(r['heightM']) + ' m' if r['heightM'] else '?'} | {', '.join(map(str, r['gameId'])) or '-'} | {r['confidence']} | {r['verdict']} | {r['front'] or 'not seen'} |")
q = [(r['address'], o) for r in recs for o in r['openQuestions']]
if q: md += ['', '## Open questions', ''] + [f'- {a}: {o}' for a, o in q]
for r in recs: r.pop('_g')
open(f'{OUT}/{part}.json', 'w').write(json.dumps(recs, indent=1, ensure_ascii=False) + '\n'); open(f'{OUT}/{part}.md', 'w').write('\n'.join(md) + '\n'); status()
seen = {int(k.split('#')[0]) for k in S['seen']}; left = sorted({b['lot'] for b in D['buildings'] if b['stood1974'] != 'no'} - seen)
masses(block, recs, S)
allp = [q for b in D['buildings'] for q in b['outline']]; cx, cz = [(min(v) + max(v)) / 2 for v in zip(*allp)]  # block middle: a corner's compass point must fit its place
import re
def middle(r):
    ps = [q for b in D['buildings'] if b['bin'] in r['bin'] for q in b['outline']] or [q for f in (r['footprint'] if isinstance(r['footprint'], list) else []) for q in f['outline']]
    return [sum(v) / len(v) for v in zip(*ps)] if ps else None
for r in recs:
    m = re.search(r'\b([NS])([EW]) corner of ([EW]) ', r['address'] or ''); p = middle(r)
    if m and p and (m[1] == 'S') != (p[1] < cz): print(f"  CHECK corner: {r['address']} (lot {r['lot'][-4:]}): {'north' if p[1] < cz else 'south'} side of the block, so it is the {'S' if p[1] < cz else 'N'}? corner")
    if m and ('Fifth' in r['address'] or 'Madison' in r['address'] or 'Park Avenue' in r['address']):
        no = re.match(r'\d+', r['address']); west = int(no[0]) % 2 == 0 if no else m[2] == 'W'; even = west  # Fifth, Madison and Park South: even numbers on the west side
        if (m[2] == 'W') != west: print(f"  CHECK corner: {r['address']} (lot {r['lot'][-4:]}): {'even' if even else 'odd'} number, so it is the ?{'W' if west else 'E'} corner")
print(f'{len(recs)} records, {len(bad)} wrong' + (f'; NOT COVERED: lots {left}' if left else ''))
