"""Fetches reference photographs to look at (never into the repository). List: one line each, `name url`.
   python3 -I tools/look/fetch_refs.py <list.txt> <out folder outside the repository>
Read the site's robots.txt and terms first. At least 6 s between requests; the FIRST refusal (429, 403, 503) or failed connection ends the run, and that host is left alone
for the rest of the day (a note beside the pictures: refused_<host>_<date>). Wikimedia is not asked at all until the owner names a contact address (oversight, 31 December 2026)."""
import sys, time, urllib.error, urllib.request
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlparse
NEVER = ('wikimedia.org', 'wikipedia.org')
lst, out = Path(sys.argv[1]), Path(sys.argv[2]).resolve(); repo = Path(__file__).resolve().parents[2]
if out == repo or repo in out.parents: sys.exit('the photographs stay out of the repository')
out.mkdir(parents=True, exist_ok=True); day = datetime.now(timezone.utc).strftime('%Y-%m-%d'); got = 0
for row in lst.read_text().split('\n'):
    if not row.strip(): continue
    name, url = row.split(None, 1); url = url.strip(); u = urlparse(url); host = u.hostname or ''
    if u.scheme != 'https' or '/' in name or name.startswith('.'): sys.exit(f'bad line: {row}')
    if any(host == h or host.endswith('.' + h) for h in NEVER): sys.exit(f'{host} is not asked')
    note, file = out / f'refused_{host}_{day}', out / f'{name}.jpg'
    if note.exists(): sys.exit(f'{host} refused today; not asked again')
    if file.exists(): continue
    if got: time.sleep(6)
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'reference-photo-lookup/1.0'}), timeout=40) as r: data = r.read()
    except (urllib.error.URLError, TimeoutError) as e:
        note.write_text(str(e)); sys.exit(f'{host}: {e}. Stopped after {got} pictures; not asked again today')
    file.write_bytes(data); got += 1; print(name, len(data))
print(got, 'fetched')
