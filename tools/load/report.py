"""Tables from a measure.ts json: bytes to first control by group and phase, biggest files, files fetched twice.
   python3 tools/load/report.py run.json [--files=40]"""
import json, sys, re, collections
d = json.load(open(sys.argv[1])); n = next((int(a[8:]) for a in sys.argv if a.startswith('--files=')), 25)
G = [(r'^/textures/interiors', 'interiors: surface textures'), (r'^/models/interiors', 'interiors: models'), (r'^/data/interiors', 'interiors: data'), (r'^/textures/exteriors', 'exteriors: textures'),
  (r'^/textures/materials', 'engine: ground/facade materials'), (r'^/textures/sky', 'engine: sky'), (r'^/characters/rbg', 'characters: garments'), (r'^/characters/rbh', 'characters: hair'), (r'^/characters/rb/', 'characters: heads'),
  (r'^/characters/', 'characters: body, anims, shared'), (r'^/vehicles', 'vehicles: textures'), (r'^/vegetation', 'vegetation'), (r'^/audio', 'audio'), (r'^/data/chunks', 'engine: city chunks'), (r'^/data', 'data: other'), (r'^/map', 'ui: map'),
  (r'^/content', 'content'), (r'^/assets/.*\.js$', 'code'), (r'^/assets/.*\.(jpg|png|webp)$', 'bundled images'), (r'.*', 'page, fonts, other')]
def group(p): return next(g for r, g in G if re.search(r, p))
rows = [r for r in d['rows'] if r['phase'] != 'after']; ph = ['title', 'menu', 'card', 'opening']
t = collections.defaultdict(lambda: collections.Counter()); c = collections.Counter(); b = collections.Counter()
for r in rows: g = group(r['path']); t[g][r['phase']] += r['wire']; c[g] += 1; b[g] += r['wire'] if r.get('behind') else 0
tot = lambda g: sum(t[g].values())
print(f"{d['quality']} {d['backend']} {d['mbit']} Mbit: {sum(map(tot, t))/1e6:.1f} MB, {len(rows)} requests to first control; {sum(b.values())/1e6:.1f} MB of it streamed behind, {(sum(map(tot, t))-sum(b.values()))/1e6:.1f} MB waited for\n")
print('| what | files | MB | of it behind | to title | in menu | card | opening |\n|---|---|---|---|---|---|---|---|')
for g in sorted(t, key=tot, reverse=True): print(f"| {g} | {c[g]} | {tot(g)/1e6:.2f} | {b[g]/1e6:.2f} | " + ' | '.join(f"{t[g][p]/1e6:.2f}" for p in ph) + ' |')
seen = collections.defaultdict(list)
for r in rows: seen[r['path']].append(r)
dup = {p: v for p, v in seen.items() if len(v) > 1 and sum(x['wire'] for x in v[1:]) > 0}
print(f"\nfetched more than once: {len(dup)} files, {sum(sum(x['wire'] for x in v[1:]) for v in dup.values())/1e6:.2f} MB wasted")
for p, v in sorted(dup.items(), key=lambda kv: -sum(x['wire'] for x in kv[1][1:]))[:15]: print(f"  {len(v)}x {v[0]['raw']/1e6:.2f} MB {p}")
print('\nbiggest files'); 
for r in sorted(rows, key=lambda r: -r['wire'])[:n]: print(f"  {r['wire']/1e6:6.2f} MB (raw {r['raw']/1e6:.2f}) {r['phase']:7s} {r['t0']/1000:6.1f}-{r['t1']/1000:.1f} s {r['path']}")
print('\nnot found:', [r['path'] for r in rows if r['status'] == 404]); print('errors:', d['errors'][:5])
print('\nmarks'); 
for k, v in d['marks']: print(f"  {v/1000:7.1f} {k}")
