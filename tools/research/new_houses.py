"""Sheet for the builders: every house east of Broadway that the engine added, redrew or lowered from the research masses, with what is known for its front.
  git show <integration commit>:tools/pipeline/massing/research.json > r.json;  python3 tools/research/new_houses.py r.json <commit>"""
import glob, json, os, re, sys
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'); D = json.load(open(sys.argv[1]))['buildings']
num = lambda b: int(str(b).split('-')[0]); east = lambda b: 821 <= b <= 875 or 994 <= b <= 998 or 1257 <= b <= 1300
R = [dict(r, _b=num(os.path.basename(f)[:-5])) for f in glob.glob(ROOT + '/docs/research/buildings/[0-9]*.json') for r in json.load(open(f))]
def owner(b, a):
    fifth = 'Fifth' in a or 'FIFTH' in a or '5TH AVE' in a
    if b in (822, 823, 824, 825, 826, 827, 828, 850, 851, 856, 857): return 'exteriors 1 (Madison Square)'
    if 829 <= b <= 834: return 'exteriors 6 (Fifth and Madison)' if fifth else 'exteriors 3 (Tenderloin)'
    if 858 <= b <= 867: return 'exteriors 6 (Fifth and Madison)'
    if 837 <= b <= 841 and not fifth: return 'exteriors 5 (Garment, W 35th to W 40th)'
    return 'exteriors 4 (42nd Street, Fifth above 35th)'
rows = {}; n = 0
for x in D:
    b = num(x['block'])
    if x.get('remove') or not east(b): continue
    a = x.get('address') or ''; ps = x.get('parts') or []; ring = [p for q in ps for p in q.get('ring', [])]; key = a.split(',')[0]
    c = [r for r in R if r['_b'] == b and key and (r['address'] or '').split(',')[0] == key] or [r for r in R if r['_b'] == b and x['building'] in r['gameId']]
    r = c[0] if c else {}; ad = r.get('address') or a
    near = bool(re.search(r'Fifth|Broadway|East 23rd|East 26th|42nd', ad)) or bool(ring and abs(sum(p[0] for p in ring) / len(ring) - 15) < 75)
    top = ps[0].get('top') if ps else (r['heightM'] if r.get('heightFrom','').startswith('estimate') else x.get('top') or r.get('heightM')); fl = ps[0].get('floors') if ps else x.get('floors')
    ph = [p for p in r.get('photos', [])]
    rows.setdefault(owner(b, ad), []).append((not near, b, x['building'], f"| {x['building']}{' new' if x.get('add') else ''} | {ad} | {top or '?'} m, {fl or r.get('storeys') or '?'} | {r.get('front') or 'nothing seen'} | {r.get('use') or '?'} | {' '.join(r.get('openQuestions', []))} | {r.get('confidence', '-')} | {', '.join('[' + str(p['date']) + '](' + p['link'] + ')' for p in ph) or '-'} |")); n += 1
o = ['# New, redrawn and lowered houses east of Broadway: what is known for their fronts', '', f'{n} buildings the engine changed from the research outlines (integration {sys.argv[2]}), by builder. Made by `tools/research/new_houses.py` from the block records.', '',
     'Houses within about 60 m of Madison Square, Fifth, Broadway or 42nd Street come first in each list. Their photographs were looked at again by the research lead on December 25, 2026.', '',
     '**Before drawing:** almost every photograph is of about 1982-87. Wall, windows and cornice may be taken from it. **Shop signs, awnings and plastic fronts may not:** they are of the 1980s, the shop of 1974 is not known unless it says so. C = seen from one side of 1974 only; B = an earlier and a later photograph agree; D = city records only, no picture. Photographs are references, never textures.']
for k in sorted(rows): o += ['', f'## {k}: {len(rows[k])}', '', '| Map id | Address | Height, floors | Front and street level | Use | Open | Sure? | Photographs |', '|---|---|---|---|---|---|---|---|'] + [q[3] for q in sorted(rows[k])]
open(ROOT + '/docs/research/buildings/NEW_HOUSES_EAST.md', 'w').write('\n'.join(o) + '\n'); print({k: (len(v), sum(not q[0] for q in v)) for k, v in rows.items()}, n)
