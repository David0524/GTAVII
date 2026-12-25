"""Sheet for the builders: every house west of Broadway that the engine added, redrew or lowered, near mission places first.
  python3 tools/research/new_houses_west.py R946.json R947.json      (research.json of the merged state and of the engine's next state)
  Wall colors by eye: docs/research/buildings/west_walls.json. Houses, photos, open questions: the block records."""
import glob, json, math, os, re, sys
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../docs/research/buildings/')
OLD = {x['building'] for x in json.load(open(sys.argv[1]))['buildings']}; NEW = json.load(open(sys.argv[2]))['buildings']; W = json.load(open(D + 'west_walls.json'))
num = lambda b: int(re.match(r'\d+', str(b))[0]); west = lambda b: 718 <= b <= 829 and not 821 <= b <= 828 or 1012 <= b <= 1060
P = {'Corwin hotel': (1, -290, -680), 'Penn hack stand': (3, -619, -743), 'Baek wholesale': (4, -104, -495), 'Feld loft': (4, -744, -1135), 'Herald Sq store': (5, -309, -870), 'Hotel Pennsylvania': (5, -591, -824), 'Lisle luncheonette': (5, -176, -1058), 'Arden hotel': (6, -870, -1318), 'cop bar': (7, -867, -655), 'Penn South': (7, -891, -275), 'station house': (7, -742, -652), 'Bauer arcade': (8, -871, -1537), 'Eighth Ave cafeteria': (9, -896, -1385), 'Penn Station lockers': (9, -879, -823), 'Poole shine': (9, -619, -1537), 'Moretti flowers': (10, -467, -416)}
def owner(b):
    if b in (731, *range(753, 759), *range(780, 785), 808, 809, 810): return 'exteriors 2 (Herald Square, W 34th, Penn)'
    if b in (777, 778, 779, 829, *range(803, 808)): return 'exteriors 3 (Tenderloin)'
    if b in (*range(733, 738), *range(759, 764), *range(785, 790), *range(811, 816)): return 'exteriors 5 (Garment District)'
    if b < 803: return 'exteriors 7 (Chelsea)'
    return 'exteriors 8 (Times Square)' if 1015 <= b <= 1020 else 'exteriors 4 (42nd Street)'
R = {}
for f in glob.glob(D + '[0-9]*.json'):
    for r in json.load(open(f)): R.setdefault(num(os.path.basename(f)[:-5]), []).append(r)
def record(b, a, i):
    n = lambda s: re.sub(r'[^a-z0-9]', '', s.lower().replace('avenue', 'ave').replace('street', 'st'))
    k = a.split(', house ')[0]
    for t in (lambda r: r['address'] == k, lambda r: k and n(r['address']).startswith(n(k)[:14]), lambda r: str(i) in re.findall(r'\d+', str(r['gameId']))):
        c = [r for r in R[b] if t(r)]
        if c: return c[0]
def words(f): return f if isinstance(f, str) else ' '.join(f"{'' if k in ('all', 'layout') else re.sub(r'([a-z])([A-Z0-9])', r'\1 \2', k) + ': '}{v}" for k, v in (f or {}).items())
CENTER = json.load(open(sys.argv[3])) if len(sys.argv) > 3 else {}      # id: [x, z] for changed houses that keep the map's own outline
rows = {}; n = 0
for x in NEW:
    b = num(x['block']); i = x['building']
    if not west(b) or x.get('remove') or str(i) not in W: continue
    ps = x.get('parts') or []; pt = [p for q in ps for p in q.get('ring', [])]
    c = ((min(p[0] for p in pt) + max(p[0] for p in pt)) / 2, (min(p[1] for p in pt) + max(p[1] for p in pt)) / 2) if pt else CENTER.get(str(i))
    r = record(b, x.get('address') or '', i) or {}
    d, m, p = min((math.hypot(c[0] - q[1], c[1] - q[2]), q[0], l) for l, q in P.items()); near = d <= 150
    top = x.get('top') or max([q.get('top') or 0 for q in ps] or [0]) or '?'; w, s = W[str(i)]
    ph = ', '.join(f"[{q['date']}]({q['link']})" for q in r.get('photos', []) if 'wikimedia' not in q['link']) or '-'
    cell = lambda t: str(t).replace('|', '/').replace('\n', ' ')
    rows.setdefault(owner(b), []).append(((0, m, d) if near else (1, 0, d), f"| {i}{' new' if x.get('add') else ''}{'' if i in OLD else ' *'} | {cell(r.get('address') or x.get('address'))} | {f'M{m}, {d:.0f} m from {p}' if near else '-'} | {top} m, {cell(x.get('floors') or r.get('storeys') or '?')} | {cell(w)} | {s} | {cell(words(r.get('front')) or 'nothing seen')} | {cell('; '.join(r.get('openQuestions', [])))} | {r.get('confidence', '-')} | {ph} |")); n += 1
o = ['# New, redrawn and lowered houses west of Broadway: walls and fronts', '', f'{n} buildings, by builder. Those within 150 m of a mission place come first, in the order of missions M1 to M12. Made by `tools/research/new_houses_west.py` from the block records; wall colors read by eye on December 25, 2026 (`west_walls.json`).', '',
     "**Star (\\*)** = not in the joined game yet: it comes with the engine's next state (9.4.7).", '',
     '**Wall:** *sure* = color plainly visible in light, or named by a report. *Likely* = seen in shade or haze. *Open* = do not paint from this. "Paint" = the color is paint of the photograph\'s year, 1974 may have been another.', '',
     '**Before drawing:** nearly every photograph is of about 1983-88. Shape, floors, bays, windows and brick may be taken from it. **Shop signs, awnings, plastic and panel fronts may not**, unless the text gives a year near 1974. Last column but one: A = photo of 1969 to 1979; B = earlier and later photograph agree; C = one side of 1974 only; D = records only. Photographs are references, never textures.']
for k in sorted(rows):
    q = sorted(rows[k]); o += ['', f"## {k}: {len(q)}, {sum(v[0][0] == 0 for v in q)} near mission places", '', '| Map id | Address | Mission place | Height, floors | Wall | How sure | Front and street level | Open | Evidence | Photographs |', '|---|---|---|---|---|---|---|---|---|---|'] + [v[1] for v in q]
open(D + 'NEW_HOUSES_WEST.md', 'w').write('\n'.join(o) + '\n'); print(n, {k: (len(v), sum(q[0][0] == 0 for q in v)) for k, v in rows.items()})
