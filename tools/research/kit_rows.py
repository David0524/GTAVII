"""The kit table in the row form that tools/exteriors/chelsea/side.py gives (claude/exteriors-chelsea-74), without going through words.
  python3 tools/research/undrawn.py <branches>   first: it says which houses nobody draws yet (/tmp/undrawn.json)
  python3 tools/research/kit_rows.py [all]       writes docs/research/buildings/kit/rows.json: {rows, left}; 'all': also houses that are drawn
Same fields and words as there; besides: side (W or E), window, second, ground, height, color, shade, grades, record. Nothing is filled in: a field that is not known is left out and its name stands in `blank`; the front tool fills it from TYPICAL_FRONTS.md and marks it as a guess (agreed with exteriors 1, December 31, 2026).
Where masses/<block>.json has an outline of its own for the house, `id` is that new number, `was` the old one, and `outline` says ready or not ready.
`ids` after a new `id`: the front is several equal houses, one number each.
Where one old number still stands for several houses, `part` gives the house's share of the front, from/to between 0 and 1 from the west (streets) or south (avenues) end,
worked out from the count of house numbers: an assumption (`part` stands in `blank` too), never a measurement.
`second` names the second floor's kind where it differs; `note` says what a row cannot draw."""
import glob, json, os, re, sys
K = 'docs/research/buildings/kit/'; AVE = {'Madison': 'Madison', 'Lexington': 'Lexington', 'Fifth': 5, 'Sixth': 6, 'Seventh': 7, 'Eighth': 8, 'Ninth': 9, 'Tenth': 10, 'Broadway': 'Broadway', 'Park': 'Park', 'Third': 3, 'Avenue of the Americas': 6, '6': 6, '7': 7, '8': 8, '9': 9, '10': 10}
want = None if 'all' in sys.argv else {(b, a) for b, _, _, a, *_ in json.load(open('/tmp/undrawn.json'))}
COL = {'white': 'white', 'cream': 'cream', 'buff': 'buff', 'tan': 'tan', 'light gray': 'pale', 'mid gray': 'gray', 'blue-gray': 'gray', 'dark gray': 'dark', 'black': 'nearblack', 'red': 'red', 'red-brown': 'redbrown', 'brown': 'brown'}
def wall(r):
    if r['wall'] == 'cast iron' and r['color'] is None: return 'iron'
    if r['wall'] == 'brownstone' and r['color'] in (None, 'brown', 'red-brown'): return 'brownstone'
    if r['color'] in COL: return COL[r['color']]
    if r['shade'] == 'dark': return 'dark'
    if r['shade'] == 'light': return 'pale'
    return {'limestone': 'pale', 'terracotta': 'pale', 'concrete': 'stone', 'stucco': 'pale', 'brick': 'brick', 'masonry': 'stone'}.get(r['wall'])
NUM = r'^(?:[Aa]bout )?(\d+)(?:\s?-\s?(\d+))?,? '
def place(a):
    """(number, last number, side, street, avenue) or None"""
    m = re.match(NUM + r'(West|East|W|E) (\d\d)', a)
    if m: return int(m[1]), int(m[2] or m[1]), {'W': 'West', 'E': 'East'}.get(m[3], m[3]), int(m[4]), 0
    m = re.match(NUM + r'(?:(Fifth|Sixth|Seventh|Eighth|Ninth|Tenth|Madison|Lexington|Broadway|Park|Third|Avenue of the Americas)|(\d+)(?:th)? Av)', a)
    return (int(m[1]), int(m[2] or m[1]), None, 0, AVE[m[3] or m[4]]) if m else None
MASS = {}
for f in glob.glob('docs/research/buildings/masses/[0-9]*.json'):
    for x in json.load(open(f)).get('buildings', []): MASS.setdefault(str(x.get('lot')), []).append(x)
BLOCK = {}
for l, v in MASS.items(): BLOCK.setdefault(l.split('/')[0], []).extend(v)
TOP = {x['building']: x['top'] for f in glob.glob('docs/research/buildings/masses/heights*.json') for x in json.load(open(f)).get('buildings', []) if 'top' in x}  # same ground, other height
def mass(b, k, a):
    l = b + '/' + re.split(r'#| \(', k)[0]; m = MASS.get(l, []); p = place(a)
    if '#' in k or '(' in k or len(m) > 1: m = [x for x in m if p and (place(x['address'] or '') or (0,))[0] == p[0]]
    if not m: m = [x for x in BLOCK.get(b, []) if (x['address'] or '').split(', house ')[0] == a]
    if len(m) > 1 and all(', house ' in x['address'] for x in m): return dict(m[0], houses=[x['building'] for x in m])
    return m[0] if len(m) == 1 else None
KIT = {os.path.basename(f)[:-5]: json.load(open(f)) for f in sorted(glob.glob(K + '[0-9]*.json'))}
def part(b, k, r):
    """share of the front among the houses under the same number, if all of them have numbers on the same street"""
    L = [(b, k, r)] + [(q.split('/', 1)[0], q.split('/', 1)[1], KIT[q.split('/', 1)[0]][q.split('/', 1)[1]]) for q in r['covers']['sharedWith']]
    if any(x['ids'] != r['ids'] or mass(q, w, x['address']) for q, w, x in L): return None
    P = [place(x['address']) for _, _, x in L]
    if None in P or len({(p[2], p[3], p[4]) for p in P}) > 1 or len({p[0] % 2 for p in P}) > 1: return None
    w = [(p[1] - p[0]) // 2 + 1 for p in P]; o = sorted(range(len(P)), key=lambda i: P[i][0] * (-1 if P[i][2] == 'West' else 1))
    if len({p[0] for p in P}) < len(P): return None
    s = sum(w[i] for i in o[:o.index(0)]) / sum(w); return [round(s, 3), round(s + w[0] / sum(w), 3)]
PIECES = json.load(open(K + 'pieces.json')) if os.path.exists(K + 'pieces.json') else {'front': {}, 'side': {}}
rows = []; left = []
for b, J in KIT.items():
    for k, r in J.items():
        if want is not None and (b, r['address']) not in want: continue
        a = r['address']; p = place(a); bad = None; x = mass(b, k, a); pt = part(b, k, r) if r['covers'] and not x else None
        if not r['ids'] and not x: bad = 'no game number'
        elif r['kind'] != 'house': bad = 'a shape of its own: ' + r['kind']
        elif r['grade'] == 'E' or r['grade'] == 'D' and sum(bool(r[q]) for q in ('bays', 'window', 'wall', 'crown')) < 2: bad = 'no description'
        elif not p: bad = 'no street number'
        elif not r['storeys'] or r['storeys'] < 2: bad = f"storeys {r['storeys']}"
        elif r['ground'] == 'garage door' or r['window'] == 'deck' or re.search(r'\bgarage\b|parking', (r['front'] or '').lower()[:90]): bad = 'garage'
        elif r['covers'] and not x and not pt: bad = 'one number for several houses: ' + ', '.join(r['covers']['sharedWith'][:3])
        elif r['verdict'] in ('missing', 'wrong building') and not x and not pt and not any(i in TOP for i in r['ids']): bad = 'the map has another building there and no new outline is made yet'
        if bad: left.append([r['ids'], a, bad]); continue
        g = []; w = wall(r)
        if w in (None, 'brick', 'stone'): g.append('wall')
        o = dict(id=x['building'] if x else r['ids'][0], address=a.split(',')[0], street=p[3], side=p[2][0] if p[2] else None, ave=p[4], no=p[0], storeys=r['storeys'], wall=w, conf=r['grade'])
        if x and r['ids'] != [x['building']]: o['was'] = r['ids'] or None; o['outline'] = 'ready' if x.get('ready') else 'not ready'
        elif len(r['ids']) > 1: o['ids'] = r['ids']
        if x and x.get('houses'): o['ids'] = x['houses']
        if pt: o['part'] = {'from': pt[0], 'to': pt[1]}; g.append('part')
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
        if r['ground'] == 'shops' or p[4] and r['ground'] != 'house door': o['shop'] = True
        if r['ground'] is None: g.append('ground')
        for q in ('window', 'windowSome', 'second', 'ground', 'height', 'color', 'shade', 'sideWall', 'secondStreet', 'doorAt', 'fireAt', 'fireFlights', 'bands', 'trait', 'stepsBack', 'setback', 'steps'):
            if r.get(q): o[q] = r[q]
        if not x and r['ids'][0] in TOP: o['height'] = TOP[r['ids'][0]]
        o['shaped'] = True if r['crown'] == 'shaped parapet' else None; o = {a_: b_ for a_, b_ in o.items() if b_ is not None}
        o['material'] = r['wall']; o['grades'] = r['grades']; o['record'] = b + '/' + k; o['words'] = r['front']
        n = [w_ for w_, p_ in [('turret or dome', r'turret|dome|cupola'), ('a middle part that rises higher', r'(?:central|middle)[^.;]{0,30}(?:rais|ris|taller|higher)|pavilion'), ('sculpture', r'statue|sculpt|figures|carved head'), ('mural or big painted sign', r'mural|painted sign')] if re.search(p_, (r['front'] or '').lower())]
        if n: o['note'] = 'not drawable from a row: ' + ', '.join(n)
        if g: o['blank'] = g
        rows.append(o)
        # pieces.json: the map cuts some houses in two or more; the other pieces get rows of their own with `pieceOf`
        for i, v in PIECES['front'].items():
            if v['record'] != o['record'] or x: continue
            o['bays'] = v['mainBays']; o['grades'] = {**o['grades'], 'shape': 'D'}; o.setdefault('pieces', []).append(int(i))
            q = {**o, 'id': int(i), 'pieceOf': o['id'], 'bays': v['bays'], 'blank': [z for z in g if z != 'bays']}
            for z in ('pieces', 'ids', 'height'): q.pop(z, None)
            if r['ids'][0] in TOP: q['height'] = TOP[r['ids'][0]]
            rows.append({a_: b_ for a_, b_ in q.items() if b_ != []})
        for i, v in PIECES['side'].items():
            if v != o['record'] or x: continue
            q = {**o, 'id': int(i), 'pieceOf': o['id'], 'piece': 'side street, rear part', 'blank': sorted(set(g) | {'bays', 'ground'})}
            for z in ('pieces', 'ids', 'height', 'bays', 'ground', 'shop', 'stoop', 'fire'): q.pop(z, None)
            rows.append(q)
json.dump(dict(rows=rows, left=left), open(K + 'rows.json', 'w'), indent=0, ensure_ascii=False)
import collections
print(len(rows), 'rows;', len(left), 'left:', dict(collections.Counter(re.split(r'[:\d]', x[2])[0].strip() for x in left)), '; blank:', dict(collections.Counter(q for o in rows for q in o.get('blank', []))), '; nothing blank but trim or heads:', sum(not (set(o.get('blank', [])) - {'trim', 'heads'}) for o in rows))
