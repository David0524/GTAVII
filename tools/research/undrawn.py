"""Researched houses whose number stands in no builder's code.   python3 tools/research/undrawn.py <branch> [<branch>...]   (names without origin/)
A house counts as drawn when its number is used as a house number under src/world/exteriors: id: N, gameId: N, N: <front>, [N, side], or in a list called covers, or in a row list.
Coordinates and letter shapes are left out by their form. Writes docs/research/buildings/UNDRAWN.md."""
import glob, json, os, re, subprocess, sys
BYHAND = {4651: 'part of metsouth in buildings.ts'}  # drawn, but not found by the tests below
OUTLINES = os.environ.get('OUTLINES', 'data/raw/research/lots.json'); LAND = []  # outlines of the game's houses: tools/research/lot.ts --json per block, joined
NUM = r'(?<![\d.\-])(\d{1,6})(?![\d.])'
drawn = {}; heads = []; pts = {}; boxes = []  # pts: file -> corner points written in it
for b in sys.argv[1:]:
    heads.append(b.split('/')[-1] + ' ' + subprocess.run(['git', 'log', '-1', '--format=%h', 'origin/' + b], capture_output=True, text=True).stdout.strip())
    files = subprocess.run(['git', 'ls-tree', '-r', '--name-only', 'origin/' + b, 'src/world/exteriors'], capture_output=True, text=True).stdout.split()
    for f in files:
        if not f.endswith('.ts') or re.search(r'glyph|letters|signFaces|curbClutter|bayFloors|returns|towerParts|map9\d\d', f): continue
        t = subprocess.run(['git', 'show', f'origin/{b}:{f}'], capture_output=True, text=True).stdout
        S = set()
        data = re.search(r'fronts\.ts$|Fronts\.ts$|rowFronts', f)  # tables of outlines: standing there alone does not mean drawn
        if not data:
            for m in re.finditer(r'\b(?:id|gameId|building|house)\s*[:=]\s*' + NUM, t): S.add(int(m[1]))
            for m in re.finditer(r'(?:^|[{,]\s*)' + NUM + r'\s*:\s*[A-Za-z{(\[]', t, re.M): S.add(int(m[1]))
            for m in re.finditer(r'\[' + NUM + r',\s*[0-9]\]', t): S.add(int(m[1]))
            for m in re.finditer(r'\w*(?:covers|cover|ids|houses|replaces|also|gone|hide|cut|games?Ids?)\w*\s*[:=][^\n\[]{0,40}\[([\d,\s]+)\]', t, re.I): S |= {int(x) for x in re.findall(r'\d+', m[1])}
            for m in re.finditer(r'\b\w+:\s*\[((?:\d{2,6},?\s*)+)\]', t): S |= {int(x) for x in re.findall(r'\d+', m[1])}
            for m in re.finditer(r"'row(\d{1,6})", t): S.add(int(m[1]))
            for m in re.finditer(r"'[^'\n]*',\s*" + NUM + r',\s*[\w\[]', t): S.add(int(m[1]))
            for m in re.finditer(r'(?:landmark\([^\n]*?,|bbox:)\s*\[(-?[\d.]+), (-?[\d.]+), (-?[\d.]+), (-?[\d.]+)\]', t): boxes.append([float(v) for v in m.groups()])
            pts[f] = pts.get(f, set()) | {(round(float(m[1])), round(float(m[2]))) for m in re.finditer(r'(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)', t)}
        for i in S: drawn.setdefault(i, set()).add(b.split('/')[-1].replace('exteriors-', ''))
if __name__ == '__main__':
    rows = []; O = {}
    for x in json.load(open(OUTLINES)):
        for g in x['g']: O.setdefault(g, []).append(x['o'])
    def corners(ids):  # a builder's file with three or more of the house's corners, good to a metre: landmarks are written without a number
        o = {(round(p[0]), round(p[1])) for i in ids for r in O.get(i, []) for p in r}
        hit = lambda q, P: any((q[0] + a, q[1] + b) in P for a in (-1, 0, 1) for b in (-1, 0, 1))
        return next((f for f, P in pts.items() if sum(hit(q, P) for q in o) >= 3), None) if len(o) >= 3 else None
    for f in sorted(glob.glob('docs/research/buildings/[0-9]*.json')):
        M = f'docs/research/buildings/masses/{os.path.basename(f)}'; new = {}
        for b in json.load(open(M))['buildings'] if os.path.exists(M) else []: new.setdefault((b['lot'].split('/')[1], b['address']), []).append(b['building'])
        for x in json.load(open(f)):
            if x['verdict'] == 'should not exist' or not x['gameId']: continue
            if any(i in drawn or i in BYHAND for i in x['gameId']): continue
            if any(i in drawn for i in new.get((x['lot'][-4:].lstrip('0'), x['address']), [])): continue
            q = [p for i in x['gameId'] for r in O.get(i, []) for p in r]
            if q:
                cx, cz = [(min(p[i] for p in q) + max(p[i] for p in q)) / 2 for i in (0, 1)]
                if any(b[0] - 2 < cx < b[1] + 2 and b[2] - 2 < cz < b[3] + 2 for b in boxes): continue  # inside a builder's landmark
            c = corners(x['gameId'])
            if c: LAND.append((x['address'][:40], c.split('/')[-1])); continue
            rows.append((f.split('/')[-1][:-5], x))
    json.dump([(b, x['lot'], x['gameId'], x['address'], x['confidence'], x['heightM'], x['verdict'], x['front']) for b, x in rows], open('/tmp/undrawn.json', 'w'))  # read by kit_rows.py
    V = json.load(open('data/raw/research/seen_share.json')) if os.path.exists('data/raw/research/seen_share.json') else {}
    WAY = [r'^\d+-?\d* (Broadway)', r'(West 23rd|West 34th|West 35th|West 31st)', r'^(3[3-9]\d|40\d)-?\d* Fifth', r'^(1[6-9]\d|2\d\d|30\d)-?\d* Fifth']
    def rank(x): return round(sum(V.get(str(i), 0) for i in x['gameId']), 3)
    way = lambda x: any(re.search(w, x['address']) for w in WAY)
    E = {'A': 0, 'B': 0, 'C': 1, 'D': 2, 'E': 3}; done = set(); out = {k: [] for k in ('avenue', 'way', 'side', 'none')}
    for b, x in rows:
        k = tuple(sorted(x['gameId'])) + (x['address'],)
        if k in done: continue
        done.add(k); ave = re.search(r'Fifth|Madison|Sixth|Broadway|Park Ave|Americas|Lexington|Vanderbilt|42nd', x['address'][:34])
        out['none' if E[x['confidence']] > 1 else 'way' if way(x) else 'avenue' if ave or rank(x) >= .06 else 'side'].append((rank(x), b, x))
    T = {'way': "On a mission's way", 'avenue': 'Avenues, 42nd Street and big houses', 'side': 'Side streets'}
    L = ["# Researched houses nobody draws yet (Broadway and east, 21st to 46th Street)", '', 'Made by `tools/research/undrawn.py` from the builders\' branches: ' + ', '.join(heads) + '.', '',
         'A house is listed when its game number, its corners and its place appear in no builder\'s code, so the game shows the plain city model there. "Seen" = share of all visible wall in the whole game (= 100), measured December 25 on the old map. '
         'Graded A, B or C only: for these the front is described in the record. For how to fill gaps in a C record see [TYPICAL_FRONTS.md](TYPICAL_FRONTS.md). Two rows can share a number where the game has one house for two real ones.',
         'The test can miss a house drawn in an unusual way; if you have it, say so and it goes.', '', f"Not listed: {len(out['none'])} houses graded D or E, where the front itself is not known.", '']
    for k in ('way', 'avenue', 'side'):
        o = sorted(out[k], key=lambda r: -r[0]); L += [f'## {T[k]}: {len(o)}', '', '| Seen | Record | Game | House | Storeys | Height | Sure | Front |', '|---|---|---|---|---|---|---|---|']
        for r, b, x in o:
            g = ', '.join(map(str, x['gameId'][:3])) + (' and more' if len(x['gameId']) > 3 else ''); f = re.split(r'(?<=[.;]) ', x['front'] or 'see record')[0]
            L.append(f"| {r} | [{b}]({b}.md) | {g} | {x['address']} | {str(x['storeys'] or '?').split(' (')[0]} | {x['heightM'] or '?'} | {x['confidence']}{', ' + x['verdict'] if x['verdict'] in ('missing', 'wrong building', 'wrong front') else ''} | {f[:220]} |")
        L.append('')
    open('docs/research/buildings/UNDRAWN.md', 'w').write('\n'.join(L)); print({k: len(v) for k, v in out.items()}, len(rows), heads)
