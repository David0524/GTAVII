"""The kit table in the row form that tools/exteriors/chelsea/side.py gives (claude/exteriors-chelsea-74), without going through words.
  python3 tools/research/undrawn.py <branches>   first: it says which houses nobody draws yet (/tmp/undrawn.json)
  python3 tools/research/kit_rows.py [all]       writes docs/research/buildings/kit/rows.json: {rows, left}; 'all': also houses that are drawn
Same fields and words as there; besides: side (W or E), window, second, ground, height, color, shade, grades, record. Nothing is filled in: a field that is not known is left out and its name stands in `blank`; the front tool fills it from TYPICAL_FRONTS.md and marks it as a guess (agreed with exteriors 1, December 31, 2026).
`second` names the second floor's kind where it differs; `note` says what a row cannot draw."""
import glob, json, os, re, sys
K = 'docs/research/buildings/kit/'; AVE = {'Madison': 'Madison', 'Lexington': 'Lexington', 'Fifth': 5, 'Sixth': 6, 'Seventh': 7, 'Eighth': 8, 'Ninth': 9, 'Tenth': 10, 'Broadway': 'Broadway', 'Park': 'Park', 'Third': 3}
want = None if 'all' in sys.argv else {(b, a) for b, _, _, a, *_ in json.load(open('/tmp/undrawn.json'))}
COL = {'white': 'white', 'cream': 'cream', 'buff': 'buff', 'tan': 'tan', 'light gray': 'pale', 'mid gray': 'gray', 'blue-gray': 'gray', 'dark gray': 'dark', 'black': 'nearblack', 'red': 'red', 'red-brown': 'redbrown', 'brown': 'brown'}
def wall(r):
    if r['wall'] == 'cast iron' and r['color'] is None: return 'iron'
    if r['wall'] == 'brownstone' and r['color'] in (None, 'brown', 'red-brown'): return 'brownstone'
    if r['color'] in COL: return COL[r['color']]
    if r['shade'] == 'dark': return 'dark'
    if r['shade'] == 'light': return 'pale'
    return {'limestone': 'pale', 'terracotta': 'pale', 'concrete': 'stone', 'stucco': 'pale', 'brick': 'brick', 'masonry': 'stone'}.get(r['wall'])
rows = []; left = []
for f in sorted(glob.glob(K + '[0-9]*.json')):
    b = os.path.basename(f)[:-5]
    for k, r in json.load(open(f)).items():
        if want is not None and (b, r['address']) not in want: continue
        a = r['address']; m = re.match(r'(\d+)(?:-\d+)? (West|East) (\d\d)', a); v = re.match(r'(\d+)(?:-\d+)? (Fifth|Sixth|Madison|Lexington|Broadway|Park|Third)', a); bad = None
        if not r['ids']: bad = 'no game number'
        elif r['kind'] != 'house': bad = 'a shape of its own: ' + r['kind']
        elif r['grade'] in 'DE': bad = 'no description'
        elif not (m or v): bad = 'no street number'
        elif not r['storeys'] or r['storeys'] < 2: bad = f"storeys {r['storeys']}"
        elif r['ground'] == 'garage door' or r['window'] == 'deck' or re.search(r'\bgarage\b|parking', (r['front'] or '').lower()[:90]): bad = 'garage'
        elif r['covers']: bad = 'one number for several houses: ' + ', '.join(r['covers']['sharedWith'][:3])
        elif r['verdict'] in ('missing', 'wrong building'): bad = 'needs the new outline from masses/ first'
        if bad: left.append([r['ids'], a, bad]); continue
        g = []; w = wall(r)
        if w in (None, 'brick', 'stone'): g.append('wall')
        o = dict(id=r['ids'][0], address=a.split(',')[0], street=int(m[3]) if m else 0, side=m[2][0] if m else None, ave=AVE[v[2]] if v and not m else 0, no=int((m or v)[1]), storeys=r['storeys'], wall=w, conf=r['grade'])
        if len(r['ids']) > 1: o['ids'] = r['ids']
        if r['bays']: o['bays'] = r['bays']
        else: g.append('bays')
        if r['crown'] == 'mansard': o['attic'] = True
        if r['stoop']: o['stoop'] = True
        if r['fireEscape']: o['fire'] = 'one'
        o['crown'] = {'bracketed cornice': 'bracket', 'plain cornice': 'plain', 'plain parapet': 'parapet', 'shaped parapet': 'parapet', 'mansard': 'plain'}.get(r['crown'])
        if not o['crown']: g.append('crown')
        o['trim'] = {'white': 'white', 'cream': 'cream', 'light gray': 'pale', 'light': 'pale', 'red': 'red', 'brown': 'brown', 'green': 'green', 'black': 'black', 'dark': 'dark', 'dark gray': 'dark', 'mid gray': 'gray', 'tan': 'tan'}.get(r['crownColor'])
        if r['crown'] and r['crown'].endswith('cornice') and not r['crownColor']: g.append('trim')
        o['heads'] = {'hood': 'hood', 'arch': 'arched', 'lintel': 'lintel'}.get(r['heads'])
        if not r['heads']: g.append('heads')
        if r['window'] in ('band', 'triple') or 'wide' in (r['windowSome'] or []) or r['storeys'] >= 7: o['wide'] = True
        if r['window'] is None: g.append('window')
        if r['ground'] == 'shops' or (v and not m): o['shop'] = True
        if r['ground'] is None: g.append('ground')
        for q in ('window', 'windowSome', 'second', 'ground', 'height', 'color', 'shade', 'sideWall', 'stepsBack', 'setback', 'steps'):
            if r.get(q): o[q] = r[q]
        o['shaped'] = True if r['crown'] == 'shaped parapet' else None; o = {a_: b_ for a_, b_ in o.items() if b_ is not None}
        o['material'] = r['wall']; o['grades'] = r['grades']; o['record'] = b + '/' + k; o['words'] = r['front']
        n = [w_ for w_, p_ in [('turret or dome', r'turret|dome|cupola'), ('a middle part that rises higher', r'(?:central|middle)[^.;]{0,30}(?:rais|ris|taller|higher)|pavilion'), ('sculpture', r'statue|sculpt|figures|carved head'), ('mural or big painted sign', r'mural|painted sign')] if re.search(p_, (r['front'] or '').lower())]
        if n: o['note'] = 'not drawable from a row: ' + ', '.join(n)
        if g: o['blank'] = g
        rows.append(o)
json.dump(dict(rows=rows, left=left), open(K + 'rows.json', 'w'), indent=0, ensure_ascii=False)
import collections
print(len(rows), 'rows;', len(left), 'left:', dict(collections.Counter(re.split(r'[:\d]', x[2])[0].strip() for x in left)), '; blank:', dict(collections.Counter(q for o in rows for q in o.get('blank', []))), '; nothing blank but trim or heads:', sum(not (set(o.get('blank', [])) - {'trim', 'heads'}) for o in rows))
