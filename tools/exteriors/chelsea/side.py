"""Chelsea's side street houses (W 21st to W 27th) as a table: building research 2's words (docs/research/buildings/<block>.json on claude/building-research-74-west) turned into storeys, bays, wall, windows, crown,
stoop and fire escape. What the words leave open is filled by research 1's TYPICAL_FRONTS.md and marked in `guess`.
  python3 tools/exteriors/chelsea/side.py > rows.json     then     npx tsx tools/exteriors/sidestreets/faces.ts tools/exteriors/sidestreets/chelsea.json rows.json > src/world/exteriors/chelsea/side_houses.json"""
import json, re, subprocess, sys
REF = 'origin/claude/building-research-74-west:docs/research/buildings/'
BLOCKS = [753, 719, 720, 722, 744, 745, 746, 748, 749, 770, 771, 772, 773, 774, 775, 776, 796, 797, 798, 799, 800, 801, 802]
NUM = dict(two=2, three=3, four=4, five=5, six=6, seven=7, eight=8, nine=9, ten=10, eleven=11, twelve=12)
# first match wins: the wall as named, most exact first
WALL = [(r'ivy|brick rowhouse|brick house', None), (r'cast[- ]iron', 'iron'), (r'(white|pale)[- ](painted|glazed)|painted white|white (brick|front|stucco|loft|stone)|^white', 'white'), (r'cream', 'cream'), (r'(near[- ]black|very dark|black[- ]painted|black) (brick|front|paint)', 'nearblack'),
        (r'(orange|red)[- ]?(orange|red)? ?brick.*|orange', None), (r'red-brown brick|red-brown', 'redbrown'), (r'dark red', 'darkred'), (r'orange-red|red-orange|orange', 'orange'), (r'red brick|\bred\b', 'red'), (r'(gray|grey)[- ]tan|tan[- ](gray|grey)', 'graytan'), (r'tan-brown|brown-tan|dark tan', 'tanbrown'),
        (r'buff|yellow', 'buff'), (r'\btan\b', 'tan'), (r'dark (brown )?brick|sooty', 'dark'), (r'brownstone', 'brownstone'), (r'brown', 'brown'), (r'blue-gray|blue-grey|gray|grey', 'gray'), (r'limestone|pale stone|pale|light', 'pale'), (r'stone|concrete|masonry', 'stone'), (r'brick', 'brick')]
WALL = [(p, w) for p, w in WALL if w]
def words(f): return ' '.join(str(v) for v in f.values()) if isinstance(f, dict) else str(f or '')
def num(s): s = s.lower(); return NUM.get(s) or (int(s) if s.isdigit() else None)
rows = []; left = []
for b in BLOCKS:
    for r in json.loads(subprocess.check_output(['git', 'show', f'{REF}{b}.json'])):
        a, g = r.get('address', ''), r.get('gameId'); m = re.match(r'(?:about )?(\d+)(?:-\d+)? West (2[0-79]|30)', a); v = re.match(r'(?:about )?(\d+)(?:-\d+)? (Sixth|Seventh|Eighth|Ninth|Tenth|6|7|8|9|10)(?:th)? Avenue', a)
        if isinstance(g, str) and re.match(r'\d+, \d+$', g): g = int(g.split(',')[0]) # (one house in two pieces: its front is the first)
        if (b == 753) != bool(m and int(m.group(2)) > 28) and not (b == 753 and v): continue # (W 29th and W 30th: only block 753)
        if not (m or v) or not isinstance(g, int) or (m and m.group(2) == '20' and int(m.group(1)) % 2 == 0): continue # (of W 20th only the north side)
        t = words(r.get('front')); low = t.lower(); st = re.match(r'(?:about )?(\d+)', str(r.get('storeys') or '')); st = int(st.group(1)) if st else None
        if not t or r.get('confidence') == 'E' or (r.get('confidence') == 'D' and (len(t) < 60 or re.search(r'not (seen|known)|no photo', low))): left.append([g, a, 'no description']); continue
        if st is None or st < 2: left.append([g, a, f'storeys {r.get("storeys")}']); continue
        if re.search(r'church|chapel|synagogue|parking|garage|theater|convent|gas station', re.sub(r'(toward|faces|facing|beside|over|by|on|along)[^.,;:]{0,24}(parking|church|garage)[^.,;:]{0,12}|parking lot beside it|garage-like', ' ', low) + str(r.get('name') or '').lower()): left.append([g, a, 'a shape of its own: ' + (r.get('name') or t[:60])]); continue
        guess = []; up = re.sub(r'(rusticated|stone|painted|brownstone|gray|white|rough[- ]faced|pale)[^.,;:]{0,40}(ground floor|foot|base|basement)', ' ', low)
        wall = next((w for p, w in WALL if re.search(p, up)), None) or next((w for p, w in WALL if re.search(p, low)), None)
        if wall in (None, 'brick'): guess.append('wall'); wall = 'brick'
        n = re.search(r'\b(two|three|four|five|six|seven|eight|nine|ten|\d)\b(?: or \w+)?(?: \w+)? (?:window )?bays', low) or re.search(r'\b(two|three|four|five|six)\b windows', low); n = num(n.group(1)) if n else None
        if not n: guess.append('bays')
        attic = bool(re.search(r'mansard|dormer', low)); raised = bool(re.search(r'raised|basement', low + str(r.get('storeys')).lower()))
        o = dict(id=g, address=a.split(',')[0], street=int(m.group(2)) if m else 0, ave=(dict(Sixth=6, Seventh=7, Eighth=8, Ninth=9, Tenth=10).get(v.group(2)) or int(v.group(2))) if v else 0, no=int((m or v).group(1)), storeys=st, wall=wall, conf=r.get('confidence'))
        if n: o['bays'] = n
        if raised: o['raised'] = True
        if attic: o['attic'] = True
        if 'stoop' in low and not re.search(r'no stoop|stoop (is |was )?(gone|removed)|without (a )?stoop', low): o['stoop'] = True
        if re.search(r'fire escape', low) and not re.search(r'no fire escape', low): o['fire'] = 'wide' if re.search(r'(across|whole|full).{0,20}fire escape|fire escapes?.{0,24}(across|whole|full)', low) else 'one'
        o['crown'] = 'bracket' if re.search(r'bracket|deep .{0,12}cornice|heavy .{0,12}cornice', low) else 'plain' if re.search(r'cornice', low) and not re.search(r'no cornice|without (a )?cornice', low) else 'parapet' if re.search(r'parapet|flat top|no cornice|refaced|rebuilt|without', low) else None
        if o['crown'] is None: guess.append('crown'); o['crown'] = 'plain' if st < 7 else 'parapet'
        c = re.search(r'(white|pale|dark|green|black|brown|red|cream|gray)[- ]?(?:green |painted |metal |bracketed |deep |bracket |heavy |wood )*cornice', low); o['trim'] = c.group(1) if c else 'dark'
        o['heads'] = 'hood' if 'hood' in low else 'lintel' if re.search(r'lintel|stone trim|stone heads', low) else 'arched' if re.search(r'(round|segmental|arched)[- ]?(headed|arched)? (window|sash)|arched windows', low) else 'lintel'
        if re.search(r'loft|grid|wide (three-part|window)|band', low) or st >= 7: o['wide'] = True
        if v or re.search(r'\bshops?\b|store|showroom', low): o['shop'] = True # (every avenue house has its shops)
        o['base'] = 'brownstone' if re.search(r'brownstone (ground|base|foot|basement)', low) else 'stone' if re.search(r'(stone|rusticated|limestone)[^.;]{0,30}(ground|base|foot|basement)|rusticated', low) else 'painted' if re.search(r'painted[^.;]{0,24}(ground|base|foot|basement)', low) else None
        if o['base'] is None: del o['base']
        if guess: o['guess'] = guess
        p = [q['link'] for q in r['photos'] if '80snyc' in q.get('link', '')]
        if p: o['photo'] = p[0].split('/photos/1/')[1].replace('.jpg', '')
        rows.append(o)
json.dump(dict(rows=rows, left=left), sys.stdout, indent=0)
