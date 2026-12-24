"""New York Public Library street photographs (mostly 1900 to 1945) by street corner, through OldNYC's public files. Reference only, never commit.
  python3 tools/research/oldnyc.py <x> <z> [radius m, 60] [--from 1920] [--grep word]     list captions near a world point
  python3 tools/research/oldnyc.py --get <photo id> [...]                                 fetch pictures into data/raw/research/oldnyc/
Cached; one request at a time with a pause; stops at a refusal."""
import json, math, os, re, sys, time, urllib.request, urllib.error
DIR = os.path.join(os.path.dirname(__file__), '../../data/raw/research/oldnyc'); os.makedirs(DIR, exist_ok=True)
def get(url, name):
    f = os.path.join(DIR, name)
    if not os.path.exists(f):
        time.sleep(1)
        try: b = urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'building-history-research/0.1'}), timeout=40).read()
        except urllib.error.HTTPError as e: sys.exit(f'{url} answered {e.code}: stopping')
        open(f, 'wb').write(b)
    return f
if sys.argv[1] == '--get':
    for i in sys.argv[2:]: print(get(f'https://oldnyc-assets.nypl.org/600px/{i}.jpg', i + '.jpg'))
    sys.exit()
a = sys.argv[1:]; opt = {}
for k in ('--from', '--grep'):
    if k in a: p = a.index(k); opt[k] = a[p + 1]; del a[p:p + 2]
X, Z, R = float(a[0]), float(a[1]), float(a[2]) if len(a) > 2 else 60
D = math.pi / 180; C, S = math.cos(29.11 * D), math.sin(29.11 * D); LA, LO = 40.741226, -73.989584 # as src/shared/geo.ts
s = open(get('https://www.oldnyc.org/static/lat-lon-counts.js', 'index.js')).read()
for k in json.JSONDecoder().raw_decode(s[s.index('{'):])[0]:
    la, lo = map(float, k.split(',')); e = (lo - LO) * D * 6378137 * math.cos(LA * D); n = (la - LA) * D * 6378137; x, z = e * C - n * S, -(e * S + n * C)
    if math.hypot(x - X, z - Z) > R: continue
    q = k.replace(',', ''); d = json.load(open(get(f'https://www.oldnyc.org/by-location/{q}.json', q + '.json')))
    print(f'## {x:.0f},{z:.0f}  {len(d)} photographs')
    for i, r in (d.items() if isinstance(d, dict) else [(r.get('id') or r.get('photo_id'), r) for r in d]):
        yr = re.findall(r'(?:18|19)\d\d', str(r.get('date') or '')); text = ' '.join(str(r.get(w) or '') for w in ('title', 'original_title', 'text')).replace('\n', ' ')
        if '--from' in opt and (not yr or int(yr[-1]) < int(opt['--from'])): continue
        if '--grep' in opt and not re.search(opt['--grep'], text, re.I): continue
        print(i, r.get('date'), '|', re.sub(r'\s+', ' ', text)[:330])
