"""Posts of the blog Daytonian in Manhattan (Tom Miller) that name a house in the game's area.
  python3 tools/research/daytonian.py        writes docs/research/buildings/DAYTONIAN.md
Reads only the blog's sitemap, which its robots.txt allows (never /search). A post is matched by the house number and street in its address line; posts that only
carry a building's name are missed. "read" = the post stands as a source in a record."""
import re, subprocess, time, glob, os
U = 'building-history-research/0.1'; S = 'https://daytoninmanhattan.blogspot.com/sitemap.xml'
def get(u): time.sleep(1); return subprocess.run(['curl', '-sL', '-A', U, u], capture_output=True, text=True).stdout
P = [u for p in re.findall(r'http[^<]*page=\d+', get(S)) for u in re.findall(r'<loc>([^<]*)', get(p))]
A = {'fifth': ('Fifth Avenue', 130, 550), 'madison': ('Madison Avenue', 1, 360), 'park': ('Park Avenue', 1, 260), 'lexington': ('Lexington Avenue', 370, 470)}
seen = ''.join(open(f).read() for f in glob.glob('docs/research/buildings/seen/*.json')); R = []
for u in P:
    s = u.split('/')[-1][:-5]
    m = re.search(r'(?:^|-)(\d{1,3})(?:-\d{1,3})?-(east|west|e|w)-(2[1-9]|3\d|4[0-6])(?:st|nd|rd|th)?(?:-|$)', s)
    if m:
        e = m[2][0] == 'e'
        if e and int(m[1]) > 170: continue
        R.append(('E' if e else 'W', int(m[3]), int(m[1]), u)); continue
    m = re.search(r'(?:^|-)(\d{1,4})(?:-\d{1,4})?-(fifth|madison|park|lexington)(?:-|$)', s)
    if m and A[m[2]][1] <= int(m[1]) <= A[m[2]][2]: R.append(('A ' + A[m[2]][0], 0, int(m[1]), u))
R.sort(); o = [__doc__.split('\n')[0], '', f'{len(R)} posts, made by `tools/research/daytonian.py`. Each has photographs (often in color, 2010 to 2026, many also of about 1900 to 1940) and dates of alterations. Look only: the photographs belong to their makers.',
 'The number in an address can be a house elsewhere on the same street (Third Avenue, Ninth Avenue) or a house gone before 1974 ("lost"): read before use. Paint and street floors of today are not those of 1974.', '', '| House | Post | In a record |', '|---|---|---|']
for a, st, n, u in R:
    o.append(f"| {n} {a[2:] if a[0] == 'A' else a + ' ' + str(st)} | [{u.split('/')[-1][:-5].replace('-', ' ')}]({u}) | {'read' if u in seen or u.replace('https', 'http') in seen else ''} |")
open('docs/research/buildings/DAYTONIAN.md', 'w').write('# ' + '\n'.join(o) + '\n'); print(len(P), len(R), sum(l.endswith('read |') for l in o))
