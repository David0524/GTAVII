"""Writes docs/research/buildings/<block>.json and .md from the city's records plus what was seen in the photographs, and STATUS.md.
  python3 tools/research/record.py <block> <seen.json>      python3 tools/research/record.py --status
seen.json: {"intro": "...", "checkedBy": "...", "seen": {"<lot>": {address, name, built, storeys, use, front, sides, shops1974, changes, confidence,
verdict, why, open, photos1980s (false if none), extraPhotos, bins (only these records), heightM, drop}}}. Anything not seen stays out or goes in "open"."""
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
if sys.argv[1] == '--status': status(); sys.exit()
block = int(sys.argv[1]); S = json.load(open(sys.argv[2]))
D = json.loads(subprocess.run(['npx', 'tsx', 'tools/research/lot.ts', str(block), '--json'], cwd=ROOT, capture_output=True, text=True, check=True).stdout)
lots = {l['lot']: l for l in D['lots']}; recs = []
for lot, s in S['seen'].items():
    lot = int(lot.split('#')[0])
    if s.get('drop'): continue
    bs = [b for b in D['buildings'] if b['lot'] == lot and b['stood1974'] != 'no' and (not s.get('bins') or b['bin'] in s['bins'])]
    assert bs or s.get('noRecord'), f'lot {lot}: no building in the records; set noRecord if a photograph alone shows it'
    assert s['confidence'] in 'ABCDE' and s['verdict'] in VERDICTS, lot
    P = lots.get(lot, {}); ids = [g['id'] for b in bs for g in b['game'] if g['coversPct'] > 15]; ids = list(dict.fromkeys(ids))
    standin = [g for b in bs for g in b['game'] if g['coversPct'] > 15 and g['standIn']]
    r = {'lot': f'1-{block:05d}-{lot:04d}', 'lotToday': None if any(not b['demolished'] for b in bs) else sorted({x['lot'] for x in D['buildings'] if x['stood1974'] == 'no' and set(ids) & {g['id'] for g in x['game']}}) or None,
         'bin': [b['bin'] for b in bs], 'gameId': ids, 'address': s.get('address') or P.get('address'), 'name': s.get('name'),
         'built': s.get('built') or next((b['built'] for b in bs if b['built']), None), 'builtSource': s.get('builtSource', 'city footprint record (years ending in 0 or 5 are often estimates)' if any(b['built'] for b in bs) else None),
         'demolished': next((b['demolished'] for b in bs if b['demolished']), None), 'heightM': s.get('heightM') or max([b['heightM'] or 0 for b in bs], default=0) or None, 'storeys': s.get('storeys'),
         'footprint': [{'bin': b['bin'], 'areaM2': b['areaM2'], 'outline': b['outline']} for b in bs] if s['verdict'] in ('wrong building', 'missing') else 'as in the game',
         'use': s.get('use'), 'front': s.get('front'), 'sides': s.get('sides'), 'shops1974': s.get('shops1974', []), 'changes': s.get('changes'),
         'photos': ([{'link': f'https://80snyc.bdon.org/photos/1/{block:05d}/{lot:04d}.jpg', 'archive': 'NYC Municipal Archives, 1980s tax photographs, via 80s.nyc', 'callNumber': f'Manhattan block {block} lot {lot}', 'date': 'c. 1982-1987', 'shows': s.get('shows', 'street front, color'), 'rights': 'City of New York; reference only'}] if s.get('photos1980s', True) else []) + s.get('extraPhotos', []),
         'confidence': s['confidence'], 'openQuestions': s.get('open', []), 'verdict': s['verdict'], 'why': s.get('why')}
    recs.append(r); r['_g'] = standin
recs.sort(key=lambda r: r['lot'])
order = {v: k for k, v in enumerate(['missing', 'wrong building', 'should not exist', 'wrong front', 'mass ok, front not compared', 'ok'])}
md = [f'# Block {block}', '', S.get('intro', ''), '', f"Photographs looked at by: {S.get('checkedBy', '?')}. Data: [{block}.json]({block}.json). World outlines (metres) are in the data for every wrong or missing building.", '', '## What must change, worst first', '']
bad = sorted([r for r in recs if order[r['verdict']] < 4], key=lambda r: S.get('worst', []).index(int(r['lot'][-4:])) if int(r['lot'][-4:]) in S.get('worst', []) else 99)
for k, r in enumerate(bad): md.append(f"{k + 1}. **{r['address']}** (lot {int(r['lot'][-4:])}, game {', '.join(map(str, r['gameId'])) or 'nothing'}): {r['verdict']}. {r['why'] or ''}")
md += ['', '## All buildings', '', '| Lot | Address | Built | Storeys | Height | Game | Sure? | Verdict | Front |', '|---|---|---|---|---|---|---|---|---|']
for r in recs: md.append(f"| {int(r['lot'][-4:])} | {r['address']}{', ' + r['name'] if r['name'] else ''} | {r['built'] or '?'}{', gone ' + str(r['demolished']) if r['demolished'] else ''} | {r['storeys'] or '?'} | {str(r['heightM']) + ' m' if r['heightM'] else '?'} | {', '.join(map(str, r['gameId'])) or '-'} | {r['confidence']} | {r['verdict']} | {r['front'] or 'not seen'} |")
q = [(r['address'], o) for r in recs for o in r['openQuestions']]
if q: md += ['', '## Open questions', ''] + [f'- {a}: {o}' for a, o in q]
for r in recs: r.pop('_g')
open(f'{OUT}/{block}.json', 'w').write(json.dumps(recs, indent=1, ensure_ascii=False) + '\n'); open(f'{OUT}/{block}.md', 'w').write('\n'.join(md) + '\n'); status()
seen = {int(k.split('#')[0]) for k in S['seen']}; left = sorted({b['lot'] for b in D['buildings'] if b['stood1974'] != 'no'} - seen)
print(f'{len(recs)} records, {len(bad)} wrong' + (f'; NOT COVERED: lots {left}' if left else ''))
