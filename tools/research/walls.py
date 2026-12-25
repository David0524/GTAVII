"""Wall family of every recorded building, read from the words of its record, against what the game draws there.
  python3 tools/research/walls.py <out.json> [--west=<records folder of research 2>] [<area>=<fronts.json from game_fronts.ts> ...]
Families: white (white, cream, pale stone), tan (tan, buff, beige, yellow), gray, red, brown (brown, red-brown, brownstone), dark (dark, black: exact color not seen), glass (curtain wall), banded (window ribbons between plain bands; the band color is in "band").
Only words of the main wall count: base, shops, trim, cornice, side walls and neighbors are cut out first. Two different families in the wall text = "mixed", left out of the conflicts.
"sure" is false for painted walls (color of the 1980s), walls seen in shade, and texts that only say "light" or "dark"."""
import collections, glob, json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
SRC = open(HERE + '/compare_built.py').read().split('\n'); exec('\n'.join(l for l in SRC if l.startswith('MEAN') or l.startswith("        'limestone_smooth'")))
STYLE = {'generic': (.42, .38, .34), 'tenement': (.45, .25, .19), 'cast-iron loft': (.52, .5, .45), 'masonry loft': (.56, .45, .34), 'prewar office': (.66, .61, .52), 'setback tower': (.62, .57, .48), 'postwar': (.6, .6, .58), 'low commercial': (.38, .34, .3), 'civic': (.5, .5, .52)}  # src/world/meshBuilder.ts
lin = lambda v: v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4
MATTER = r'(?:brick(?:work)?|stone|limestone|sandstone|marble|terra[- ]?cotta|masonry|concrete|granite|front|facade|wall|walls|shaft|loft|tower|block|building|slab|house|metal|panels|cast iron|stucco|body|tenement|corner)'
FAM = [('red', r'(?:orange[- ]red|dark red|red(?!-brown)|reddish|orange|salmon|pinkish[- ]red|pink-red|brick-red)'), ('brown', r'(?:red-brown|brown-red|brown|brownish|chocolate|rust)'), ('tan', r'(?:tan|buff|beige|yellow|yellowish|golden|sand-colored|sandy|ochre|blonde?|light brown|pale brown|tan-[a-z]+|gray-tan|gray-beige)'),
       ('gray', r'(?:gray|grey|grayish)'), ('white', r'(?:white|whitish|cream|off-white|ivory|pale|light(?:-colored)?)'), ('dark', r'(?:dark|black|blackish|sooty)')]
GLASS = re.compile(r'curtain wall|glass (?:wall|front|tower|slab|skin|box)|(?:dark|tinted|bronze|green|blue)[- a-z]* glass and (?:metal|steel|aluminum)|glass and metal|metal and glass (?:front|wall|grid|curtain)|continuous (?:dark )?glass', re.I)
BANDED = re.compile(r'ribbon windows|(?:continuous|horizontal) [a-z -]*bands alternating|continuous window bands?', re.I)
CUT = re.compile(r'\b(?:base|ground[- ]floor|ground storey|street level|shops?|shop ?fronts?|store ?fronts?|awnings?|signs?|trim|cornice|crown|parapet|band|bands|sills?|lintels?|surrounds?|frames?|quoins?|side wall|side walls|neighbou?rs?|behind|next door|beside|balcon|fire escape|roof|dormers?|spandrels?|window|windows|water tank|door|doors|first (?:two|three)|two-storey|lower (?:floors|storeys)|top floor|top storey|arch|columns?|ornament|details?|lettering|painted sign)\b', re.I)
def family(txt):
    t = re.sub(r'\([^)]*\)', ' ', txt); hits = []
    if GLASS.search(t) and not re.search(r'shop|store|ground', t[max(0, GLASS.search(t).start() - 40):GLASS.search(t).start()], re.I): hits.append('glass')
    for part in re.split(r'[.;:]|, (?=and |with |the |a |an |over |above )| over | above (?=a )| with | under ', t):
        for k, w in FAM:
            for m in re.finditer(rf'\b{w}\b((?:[ ,/-]+(?:and |or )?[a-z-]+){{0,3}}?)[ -]+{MATTER}\b', part, re.I):
                pre, post = part[max(0, m.start() - 28):m.start()], part[m.end():m.end() + 26]
                if CUT.search(m[1]) or CUT.search(post) or re.search(r'\b(?:base|cornice|shop|sign|behind|beside|next to|side)\b', pre, re.I): continue
                hits.append(k)
    if not hits: return ('banded', True) if BANDED.search(t) else (None, False)
    strong = [h for h in hits if h not in ('dark', 'white')] or hits; c = collections.Counter(strong); top = c.most_common(2)
    f = top[0][0] if len(top) == 1 or top[0][1] > top[1][1] or strong[0] == top[0][0] and {top[0][0], top[1][0]} <= {'tan', 'gray', 'white'} else ('brown' if {'red', 'brown'} == {top[0][0], top[1][0]} else 'mixed')
    if 'glass' in hits: f = 'glass'
    elif BANDED.search(t): f = 'banded'
    if re.match(r'\s*brick with (?:pale|light|white|cream)', t, re.I): return None, False  # only the trim is pale
    vague = f == 'dark' or (f == 'white' and not re.search(r'\b(white|cream|limestone|marble|terra)', t, re.I))
    return f, not (vague or f == 'mixed' or re.search(r'\bpainted\b|\bin (?:deep )?(?:shade|shadow)\b|dim (?:photo|picture)|colou?r (?:not|cannot|unknown)', t, re.I))
def drawn(rgb):
    r, g, b = rgb; L = .2126 * r + .7152 * g + .0722 * b; q = r / b / 1.4  # redness against the game's limestone
    return ('red' if q > 1.9 and L > .07 else 'brown' if q > 1.45 and L < .16 or L < .07 and q > 1.2 else 'dark' if L < .07 else 'tan' if q > 1.12 and L < .3 else 'pale' if L >= .16 else 'gray'), round(q, 2), round(L, 2)
def ids(v):
    if isinstance(v, list): return [i for x in v for i in ids(x)]
    s = re.sub(r'(\d+) to (\d+)', lambda m: ' '.join(map(str, range(int(m[1]), int(m[2]) + 1))), str(v or '')); return [int(x) for x in re.findall(r'\d+', s)]
def text(f):
    if isinstance(f, dict): return ' '.join(str(v) for v in f.values() if v)
    return f or ''
if __name__ == '__main__':
    out = sys.argv[1]; west = next((a[7:] for a in sys.argv if a.startswith('--west=')), None); fronts = {}
    for a in sys.argv[2:]:
        if '=' in a and not a.startswith('--'):
            k, f = a.split('=')
            for x in json.load(open(f)):
                m = collections.Counter(q[2] for q in x['floors'][1:] if q[2]).most_common(1); n = m[0][1] if m else 0
                if x['id'] in fronts and (fronts[x['id']][0] != k or fronts[x['id']][3] >= n): continue
                t = (x.get('tint') or {}).get(m[0][0], (1, 1, 1)) if m else None
                fronts[x['id']] = (k, m[0][0], [u * v for u, v in zip(MEAN[m[0][0]], t)], n) if m and m[0][0] in MEAN else (k, 'own drawing code', None, 0)
    model = json.load(open(ROOT + '/data/raw/research/model.json')); rows = {}
    for side, d in (('east', ROOT + '/docs/research/buildings'), ('west', west)):
        for f in sorted(glob.glob(d + '/[0-9]*.json')) if d else []:
            for r in json.load(open(f)):
                w = text(r.get('front')); fam, sure = family(w)
                if not fam or r['verdict'] in ('missing', 'should not exist'): continue
                g = ids(r['gameId'])
                if r['verdict'] == 'wrong building':  # the engine builds it anew: its number stands in masses/
                    mf = os.path.join(d, 'masses', os.path.basename(f)); g = [x['building'] for x in json.load(open(mf))['buildings'] if x['address'] == r['address']] if os.path.exists(mf) else []
                own = max((fronts[i] for i in g if i in fronts), key=lambda q: q[3], default=None)
                for i in g:
                    if not i or i in rows: continue
                    s = model.get(str(i));
                    if own: k, mat, rgb, _ = own; d1 = drawn(rgb) if rgb else None
                    elif s: k, mat, rgb = 'plain model', s, [lin(v) for v in STYLE[s]] if s in STYLE else None; d1 = drawn(rgb) if rgb else None
                    else: k, mat, rgb, d1 = 'new mass', None, None, None
                    rows[i] = {'id': i, 'side': side, 'block': os.path.basename(f)[:-5], 'address': r['address'], 'wall': fam, 'sure': sure, 'confidence': r['confidence'], 'verdict': r['verdict'], 'drawnBy': k, 'material': mat, 'drawn': d1[0] if d1 else None, 'redness': d1[1] if d1 else None, 'light': d1[2] if d1 else None, 'text': w[:220], 'floors': r.get('storeys'), 'height': r.get('heightM')}
    json.dump(list(rows.values()), open(out, 'w'), indent=0, ensure_ascii=False)
    print(len(rows), collections.Counter(r['wall'] for r in rows.values()), 'sure', sum(r['sure'] for r in rows.values()))
