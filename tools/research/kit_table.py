"""Turns the records into one row a house for the exteriors kit: docs/research/buildings/kit/<block>.json and kit/README.md.
  python3 tools/research/kit_table.py [<block>...]      all blocks without arguments
Only words that stand in a record are read; what is not said stays null. A hand-filled file kit/hand/<block>.json ({"<row key>": {field: value}}) wins over the reading.
Row key = lot, or lot#n in the order of the record when a lot has several houses."""
import collections, glob, json, os, re, sys
D = 'docs/research/buildings'; OUT = D + '/kit'; os.makedirs(OUT + '/hand', exist_ok=True)
N = {'one': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5, 'six': 6, 'seven': 7, 'eight': 8, 'nine': 9, 'ten': 10, 'eleven': 11, 'twelve': 12, 'thirteen': 13}
num = lambda s: int(s) if s.isdigit() else N.get(s)
NUM = r'(\d+|' + '|'.join(N) + ')'
WALL = [('cast iron', r'cast[- ]iron'), ('terracotta', r'terra[- ]?cotta'), ('glass', r'curtain[- ]wall|all[- ]glass|glass (?:and metal )?(?:front|wall|skin)|glass and metal'), ('brownstone', r'brown[- ]?stone'), ('stucco', r'stucco\w*|render\w*'), ('concrete', r'concrete'),
        ('limestone', r'limestone|marble|(?:light|pale|white|cream|gray|grey|tan|buff|smooth|dark|banded) (?:\w+ )?stone|stone[- ](?:front|fronted|grid|block|loft)'), ('brick', r'brick'), ('masonry', r'masonry')]  # masonry = stone, render or painted brick, the picture does not tell
TRIM = r'\s*(?:trim|quoin|keystone|lintel|sill|band|base|corner|cornice|course|ledge|coping|surround|parapet|frame|ornament|decor|column|pilaster|balcon|arch|strip|detail|head|ground|two-stor|entrance|doorway|portal|stoop|side|party)'
def wall_kind(t):
    """The first wall word that is not trim, a base or a side wall."""
    c = [(m.start(), k) for k, p in WALL for m in re.finditer(p, t) if not re.match(TRIM, t[m.end():]) and not re.search(r'(?:with|and|over an?|over|in|of) (?:\w+ ){0,2}$', t[max(0, m.start() - 18):m.start()] if k in ('limestone', 'brownstone', 'terracotta', 'cast iron') and m.start() > 25 and re.search(r'brick|stucco|masonry', t[:m.start()]) else '')]
    return min(c)[1] if c else first(WALL, t)
COLOR = [('red-brown', r'red-brown|reddish brown|brown-red|dark red'), ('blue-gray', r'blue-gr[ae]y'), ('light gray', r'(?:light|pale) gr[ae]y'), ('dark gray', r'dark gr[ae]y'), ('mid gray', r'gr[ae]y'), ('white', r'white'), ('cream', r'cream|ivory'), ('buff', r'buff|yellow'), ('tan', r'\btan\b|beige|sand'),
         ('black', r'black'), ('red', r'\bred\b'), ('brown', r'brown'), ('green', r'green'), ('light', r'light|pale'), ('dark', r'dark')]
OTHER = r'cornice|window|sign|awning|shop|door|fire escape|parapet|frame|trim|sill|base|canopy|glass|spandrel|panel|roof|ledge|shutter|board|lintel|band|metal|stair|coping|fascia'
def first(table, t): return next((k for k, p in table if re.search(p, t)), None)
def wall_color(t):
    """The color word nearest before the wall word, or before front, house, building; never one that belongs to a cornice, sign or window."""
    m = re.search(r'((?:[\w-]+[ ,]+){0,4})(?:painted )?(?:brick|stone|masonry|limestone|brownstone|terra[- ]?cotta|cast[- ]iron|stucco\w*|marble|concrete|front|facade|house|building|block|tower|loft|slab)\b', t)
    for m in re.finditer(r'((?:[\w-]+[ ,]+){0,4}?)(?:painted |glazed |face |common |banded |rough |smooth )*(?:brick|stone|masonry|limestone|brownstone|terra[- ]?cotta|cast[- ]iron|stucco\w*|marble|concrete|front|facade|house|building|block|tower|loft|slab)\b', t):
        w = m[1]
        if re.search(OTHER, w): w = re.split(OTHER, w)[-1]
        c = first(COLOR, w)
        if c: return c
    return None
def norm(x):
    """The west side's records in the east side's shape: lot {'1974': ...}, gameId number or text, front by parts, heights as text. Records already in shape pass unchanged."""
    x = dict(x); l = x.get('lot'); x['lot'] = ((l.get('1974') or l.get('today')) if isinstance(l, dict) else l) or '?'
    if not isinstance(x['gameId'], list): x['gameId'] = [int(i) for i in re.findall(r'\d+', str(x['gameId'] or ''))]  # '5326 to 5339' keeps its two ends
    f = x.get('front')
    if isinstance(f, dict): x['front'] = '. '.join((v if k in ('all', 'front', 'whole') else f'{k}: {v}').rstrip('. ') for k, v in f.items() if v and isinstance(v, str)) + '.' if any(f.values()) else None
    if isinstance(x.get('sides'), dict): x['sides'] = '. '.join(str(v) for v in x['sides'].values() if v)
    if isinstance(x.get('changes'), list): x['changes'] = '. '.join(map(str, x['changes']))
    h = x.get('heightM')
    if h is not None and not isinstance(h, (int, float)): m = re.search(r'\d+(?:\.\d+)?', str(h)); x['heightM'] = float(m[0]) if m else None
    s = x.get('storeys')
    if isinstance(s, str) and re.match(r'\s*(?:at least|more than|no\. ?\d|\w+ two-stor)', s.lower()): x['storeys'] = None  # a lower limit, a house number or double storeys are no count
    elif isinstance(s, str) and not re.match(r'(?:about )?\d', s): m = re.search(r'\b(\d{1,2})\b(?! ?(?:m|to)\b)', s) if not re.match(r'(?:not|none|no )', s) else None; w = re.match(r'(?:about )?' + NUM + r'\b', s.lower()); x['storeys'] = str(num(w[1])) if w else m[1] if m else None
    return x
def read(x):
    raw = (x.get('front') or ''); t = re.sub(r'\s+', ' ', raw.split('DESCRIBED BY THE CITY')[0]).lower(); allt = raw.lower(); u = (x.get('use') or '').lower()
    st = x.get('storeys'); m = re.match(r'(?:about )?(\d+)', str(st or '')); r = collections.OrderedDict()
    r['ids'] = x['gameId']; r['record'] = None; r['address'] = x['address']; r['covers'] = None  # filled below when a number has several houses
    r['kind'] = ('open ground' if x['verdict'] == 'should not exist' or re.search(r'^(open )?(paved )?parking lot|^open lot|^no building|; no building\.?$', t) else 'own model' if re.search(r'church|chapel|synagogue|theat(er|re)|school|library|station', t + ' ' + u) else 'house')
    r['storeys'] = int(m[1]) if m else None; r['height'] = x.get('heightM')
    def bays():
        for p in (NUM + r'[- ](?:\w+ )?bays?\b', NUM + r' (?:\w+[- ]){0,3}windows? (?:a|per|on each|on every|each) (?:floor|storey)', NUM + r' (?:double-hung |single |arched |small |square |narrow )*windows? (?:wide|across)', NUM + r' (?:double-hung |single )windows'):
            m = re.search(p, t)
            if m and num(m[1]) and num(m[1]) <= 24: return num(m[1])
        return 1 if re.search(r'(?:one|single) (?:very )?(?:wide|broad|large) (?:\S+ ){0,3}(?:window|bay|opening|band)|narrow .{0,30}one bay|wide window band|full-width|ribbon', t) else None
    r['bays'] = bays()
    r['window'] = first([('deck', r'open decks?|deck parking|parking deck|open(?:-| )?slots|floor slots'), ('band', r'ribbon|continuous (?:\w+ )?(?:window|band)|window bands?|bands? of (?:\w+ )?windows|window strips?|full-width|strips of windows'), ('triple', r'three-part|triple|three-light|in threes|groups? of three'), ('paired', r'paired|pairs|double windows'), ('arched', r'(?:round|segment\w*|flat)?-?(?:arched|headed) windows?'), ('single', r'double-hung|single windows|windows a floor|windows per floor|windows on')], t)
    r['windowSome'] = [k for k, p in [('arched', r'arch'), ('bay window', r'bay windows?|bowed|oriel|projecting (?:\w+ )?bays?'), ('wide', r'wide (?:\S+ )?windows?'), ('many panes', r'many-pane|multi-pane|small panes|divided')] if re.search(p, t)] or None
    m = re.search(r'second (?:floor|storey|story)[^.;]*', t); s2 = m[0] if m else ''
    r['second'] = first([('blank', r'blank|covered|panel|sign'), ('show window', r'wide|show|display|large|glass|glazed|band'), ('bay window', r'bay|bowed|project')], s2) if s2 else None
    r['wall'] = wall_kind(t); r['painted'] = True if re.search(r'paint', t) else None; r['color'] = wall_color(t)
    r['shade'] = 'dark' if r['color'] in ('black', 'dark gray', 'dark', 'brown', 'red-brown') else 'light' if r['color'] in ('white', 'cream', 'light gray', 'light', 'buff') else 'middle' if r['color'] else None
    if r['color'] in ('light', 'dark'): r['color'] = None
    m = re.search(r'((?:[\w-]+[ ,]+){0,4})cornice', t); nocor = re.search(r'(?:no|without a?|instead of a|lost its) (?:\w+ )?cornice|cornice (?:removed|gone|lost)', t)
    r['crown'] = ('mansard' if re.search(r'mansard', t) else 'plain parapet' if nocor and not re.search(r'stepped|peaked|gable', t) else 'shaped parapet' if re.search(r'(?:stepped|peaked|shaped|notched|curved) (?:\w+ )?(?:parapet|gable|top)|gable', t) and not (m and not nocor) else
                  'bracketed cornice' if m and re.search(r'bracket|dentil|toothed|ornate|heavy|deep', t) else 'plain cornice' if m and not nocor else 'plain parapet' if re.search(r'parapet|flat top|flat roof|flat stone band|flat coping|flat edge', t) else None)
    r['crownColor'] = first(COLOR, m[1]) if m and not nocor else None
    r['heads'] = 'none' if re.search(r'\bno (hoods|lintels)|without (hoods|lintels)', t) else first([('hood', r'hood|pediment'), ('arch', r'arched windows|arched heads|round-headed'), ('lintel', r'lintel')], t)
    r['fireEscape'] = True if re.search(r'fire escape', t) and not re.search(r'no fire escape', t) else None; r['stoop'] = True if re.search(r'stoop', t) else None; r['airConditioners'] = True if re.search(r'air condition', t) else None
    r['setback'] = None; r['steps'] = None
    m = re.search(r'(?:set(?:ting)?s?[- ]?backs?|steps? back|stepping back|stepped back)[^.;]*?(?:' + NUM + r')(?:st|nd|rd|th)', t); r['stepsBack'] = True if re.search(r'set-?backs?|steps? back|stepping back|stepped back|setback', t) else None
    r['ground'] = first([('garage door', r'garage door|roll-down door|vehicle|garage'), ('loading', r'loading|freight|truck door'), ('shops', r'shop|store ?front|restaurant|signs? over|sign ?board|bar\b|luncheon'), ('lobby', r'lobby|entrance|canopy'), ('house door', r'stoop|basement|front door')], t) or ('garage door' if 'garage' in u else 'shops' if re.search(r'shop|store', u) else None)
    sd = (x.get('sides') or '').lower() + ' ' + t; r['sideWall'] = 'sign painted on it' if re.search(r'painted sign|painted advert|old sign', sd) else 'bare brick' if re.search(r'(?:blank|bare|plain|windowless)[^.;]{0,40}(?:side|party) wall|(?:side|party) wall[^.;]{0,30}(?:blank|bare)', sd) else None
    td = x.get('today')  # wall color read from a present-day photograph: a help where the old picture gives none, never better than C
    if isinstance(td, dict) and td.get('wall') and not r['color']:
        c = wall_color(str(td['wall']).lower() + ' wall building') or first(COLOR, str(td['wall']).lower())
        if c and c not in ('light', 'dark'): r['color'] = c; r['colorFrom'] = 'photograph of today'
    r['front'] = raw or None
    ys = [int(y) for p in x.get('photos', []) for y in re.findall(r'(?:18|19)\d\d', str(p.get('date', '')))]; r['newestPicture'] = max([y for y in ys if y < 1990], default=None); r['pictures'] = sorted({y for y in ys if y < 1990}) or None
    g = x['confidence']; r['grade'] = g; r['grades'] = {k: (g if v else None) for k, v in {'shape': r['storeys'] and r['bays'], 'window': r['window'], 'wall': r['wall'], 'color': r['color'], 'crown': r['crown'], 'ground': r['ground']}.items()}
    if r['painted'] and r['color'] and g == 'B': r['grades']['color'] = 'C'  # paint of the 1980s is not proven for 1974
    if r.get('colorFrom') and g in 'AB': r['grades']['color'] = 'C'
    r['gradeAllOther'] = x['verdict']; r['assumed'] = []
    return r
if __name__ == '__main__':
    F = [f'{D}/{b}.json' for b in sys.argv[1:]] or sorted(glob.glob(D + '/[0-9]*.json')); tot = collections.Counter(); all_ = []; users = collections.defaultdict(list)
    for f in F:
        b = os.path.basename(f)[:-5]; X = [norm(x) for x in json.load(open(f))]; H = json.load(open(f'{OUT}/hand/{b}.json')) if os.path.exists(f'{OUT}/hand/{b}.json') else {}; n = collections.Counter(); o = collections.OrderedDict(); cnt = collections.Counter(x['lot'] for x in X)
        for x in X:
            l = x['lot'].split('-')[-1].lstrip('0'); n[l] += 1; k = l + (f'#{n[l]}' if cnt[x['lot']] > 1 else ''); r = read(x); r['record'] = b
            r['verdict'] = r.pop('gradeAllOther')
            h = H.get(k, {}); r0 = dict(r); g0 = dict(r['grades'])
            for a, v in h.items():
                if a.startswith('grade.'):
                    q = a[6:]; f = 'bays' if q == 'shape' else q
                    if v == 'C' and g0.get(q) in ('A', 'B') and (f not in h or h[f] == r0.get(f)): continue  # the picture only repeats what better evidence says: the better grade stays
                    r['grades'][q] = v
                else: r[a] = v
            o[k] = r
            for i in r['ids']: users[i].append((b, k))
        all_.append((b, o))
    for b, o in all_:
        for k, r in o.items():
            sh = sorted({f'{a}/{c}' for i in r['ids'] for a, c in users[i] if (a, c) != (b, k)}); r['covers'] = {'sharedWith': sh, 'from': None, 'to': None} if sh else None
            for a in ('storeys', 'height', 'bays', 'window', 'second', 'wall', 'color', 'crown', 'crownColor', 'ground', 'heads'): tot[a] += r[a] is not None
            tot['rows'] += 1
        json.dump(o, open(f'{OUT}/{b}.json', 'w'), indent=1, ensure_ascii=False)
    print(dict(tot))
