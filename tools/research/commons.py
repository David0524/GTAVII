"""Present-day (and older) photographs of a building on Wikimedia Commons, through its API. Reference only, never commit the pictures.
  python3 tools/research/commons.py find "Lincoln Building 60 East 42nd Street" [n, 20]      title, date, license, size, first words of the description
  python3 tools/research/commons.py get "File:Name.jpg" [...]                                fetch at 1280 px into data/raw/research/commons/
We are an unidentified client on a shared address: 10 requests a minute. One request at a time, 7 seconds apart, waits as told after a 429
(they send 1 second; without a figure 5), gives up after 40 tries. Answers are cached. No contact details or project name go out."""
import hashlib, html, json, os, re, sys, time, urllib.error, urllib.parse, urllib.request
DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../data/raw/research/commons'); os.makedirs(DIR, exist_ok=True)
def fetch(url):
    lock = DIR + '/last'
    for t in range(40):
        gap = 7 - (time.time() - os.path.getmtime(lock)) if os.path.exists(lock) else 0
        if gap > 0: time.sleep(gap)
        open(lock, 'w').close()
        try: return urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'building-history-research/0.1'}), timeout=60).read()
        except urllib.error.HTTPError as e:
            if e.code not in (429, 503): raise
            time.sleep(int(e.headers.get('Retry-After') or 5))  # plus the 7 seconds above
    sys.exit('Commons keeps answering "too many requests": try later')
def api(**q):
    q = dict(action='query', format='json', prop='imageinfo', iiprop='url|size|extmetadata', iiurlwidth=1280, iiextmetadatafilter='DateTimeOriginal|LicenseShortName|Artist|ImageDescription', **q)
    f = f"{DIR}/{hashlib.sha1(json.dumps(q, sort_keys=True).encode()).hexdigest()[:16]}.json"
    for t in range(4):
        if os.path.exists(f): break
        b = fetch('https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode(q))
        if json.loads(b).get('error'): time.sleep(20 * (t + 1))  # e.g. "search is too busy": an answer, but not a result
        else: open(f, 'wb').write(b)
    else: sys.exit('the API reports an error, try later')
    return sorted((json.load(open(f)).get('query') or {}).get('pages', {}).values(), key=lambda p: p.get('index', 0))
clean = lambda s: re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', '', html.unescape(s or ''))).strip()
def row(p):
    i = p['imageinfo'][0]; m = {k: clean(v.get('value')) for k, v in i.get('extmetadata', {}).items()}
    return i, f"{p['title']} | {m.get('DateTimeOriginal', '?')[:40]} | {m.get('LicenseShortName', '?')} | {i['width']}x{i['height']} | {m.get('ImageDescription', '')[:160]}"
if __name__ == '__main__':
    if sys.argv[1] == 'find':
        for p in api(generator='search', gsrsearch=sys.argv[2], gsrnamespace=6, gsrlimit=int(sys.argv[3]) if len(sys.argv) > 3 else 20):
            if p.get('imageinfo'): print(row(p)[1])
    else:
        for p in api(titles='|'.join(sys.argv[2:])):
            if 'imageinfo' not in p: print('not there:', p['title']); continue
            i, t = row(p); f = f"{DIR}/{re.sub(r'[^A-Za-z0-9._-]+', '_', p['title'][5:])[:90]}.jpg"
            if not os.path.exists(f): b = fetch(i.get('thumburl') or i['url']); open(f, 'wb').write(b)
            print(f, '|', t)
