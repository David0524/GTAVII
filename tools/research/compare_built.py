"""Built fronts (output of game_fronts.ts, one file per area) against the records: what to look at, worst first. It flags; a person reads both lines before saying so.
  python3 tools/research/compare_built.py <area>=<fronts.json> [...] > out.tsv     area = folder in src/world/exteriors"""
import collections, glob, json, os, re, sys
R = os.path.join(os.path.dirname(__file__), '../../docs/research/buildings')
rec = {}
for f in glob.glob(R + '/[0-9]*.json'):
    for r in json.load(open(f)):
        for i in r['gameId']: rec.setdefault(i, []).append((os.path.basename(f)[:-5], r))
MEAN = {'brick': (.199, .0862, .0513), 'brick_soot': (.0957, .0558, .0443), 'brownstone': (.0881, .0454, .0297), 'brick_paint': (.3246, .2699, .1436), 'stone': (.1824, .1124, .0747), 'terracotta': (.2053, .035, .009), 'paint': (.85, .85, .85),
        'limestone_smooth': (.3864, .3448, .2759), 'limestone': (.3864, .3448, .2759), 'terracotta_buff': (.7414, .6788, .4762)}  # copied from MEAN in src/world/exteriors/heroMerge.ts (linear light)
def num(s):
    if isinstance(s, int): return s
    m = re.match(r'\s*(?:about |more than )?(\d+)', str(s or '')); return int(m[1]) if m else None
out = []
for a in sys.argv[1:]:
    area, f = a.split('='); g = collections.defaultdict(list)
    for x in json.load(open(f)): g[x['id']].append(x)
    for i, parts in g.items():
        if i not in rec: continue
        blocks = rec[i]; b, r = blocks[0]; parts = [p for p in parts if sum(q[1] for q in p['floors']) > 3] or parts
        level = collections.defaultdict(int)
        for p in parts: level[round(p.get('lift') or 0)] = max(level[round(p.get('lift') or 0)], sum(q[1] > .5 for q in p['floors']))
        n = sum(level.values()); own = n <= 1 and (num(r['storeys']) or 1) > 1
        h = max((p.get('lift') or 0) + (p.get('roofH') or 0) for p in parts); foot = bool(r['heightM']) and h < .6 * r['heightM'] and not r['verdict'].startswith('wrong'); mats = collections.Counter(q[2] for p in parts for q in p['floors'][1:] if q[2]); mat = mats.most_common(1)[0][0] if mats else None
        faces = [q for p in parts for q in p['faces'] if q.get('kind') == 'street']; bays = [q['bays'] for q in faces][:4]; fe = any(q['fe'] for q in faces)
        t = (r['front'] or '').lower(); flags = []; score = 0
        if own and r['verdict'] == 'wrong building': continue
        if r['verdict'] in ('wrong building', 'should not exist'): flags.append('BUILT ON A ' + r['verdict'].upper()); score += 10
        elif r['verdict'] == 'wrong front': flags.append('record says wrong front'); score += 4
        s = num(r['storeys'])
        if s and not own and not foot and len(blocks) == 1 and abs(s - n) >= max(2, .15 * s): flags.append(f'storeys {n} built, {s} real'); score += 3
        tint = next((p.get('tint') or {} for p in parts if any(q[2] == mat for q in p['floors'][1:])), {}); col = [m * c for m, c in zip(MEAN[mat], tint.get(mat, (1, 1, 1)))] if mat in MEAN else None
        lum = .2126 * col[0] + .7152 * col[1] + .0722 * col[2] if col else None; body = re.sub(r'(base|ground floor|shop|trim|cornice|behind|neighbor|side wall|panels|bands?)[^.;,]*', '', t); tone = f", wall lightness {lum:.2f}" if col else ''
        if t and col and not own and not foot:
            dark = re.search(r'\b(dark|red|reddish|red-brown|brown)[- a-z]*(brick|brownstone|masonry|shaft|tower|block)', body); light = re.search(r'\b(white|cream|light|pale)[- a-z]*(brick|stone|terra ?cotta|front|limestone|masonry|building)|marble', body)
            if dark and not light and lum > .2: flags.append(f'wall too light: dark or red brick seen'); score += 3 if lum > .3 else 2
            if light and not dark and lum < .16: flags.append(f'wall too dark: light front seen'); score += 3 if lum < .11 else 2
        if 'fire escape' in t and not fe and not own and not foot: flags.append('fire escape seen, none built'); score += 1
        if fe and t and 'fire escape' not in t and r['confidence'] in 'AB': flags.append('fire escape built, none in the record'); score += 1
        if flags: out.append((score, r['confidence'], area, b, i, r['address'], '; '.join(flags), f"{'own drawing code' if own else str(n) + ' storeys'}, {h:.0f} m, {mat}{tone}, bays {bays}{', fire escape' if fe else ''}", f"{r['storeys']} storeys, {r['heightM']} m: {(r['front'] or 'front not seen')[:260]}", (r.get('why') or '')[:200]))
order = {'A': 0, 'B': 1, 'C': 2, 'D': 3, 'E': 4}
for o in sorted(out, key=lambda o: (-o[0], order[o[1]], ' St' in o[5].split(',')[0])): print('\t'.join(map(str, o)))
