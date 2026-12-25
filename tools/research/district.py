"""Entries of the Madison Square North historic district report (LP-2097, 2001) as data, and beside our records.
  python3 tools/research/district.py <2097.txt from pdftotext -raw> <out.json>"""
import json, re, sys, glob
T = open(sys.argv[1]).read().split('\n')
T = T[1060:5205]
heads = [i for i, l in enumerate(T) if re.search(r'Tax Map Block', l)]
E = []
for n, i in enumerate(heads):
    end = heads[n + 1] - 1 if n + 1 < len(heads) else len(T)
    t = '\n'.join(T[i:end])
    if 'Date of Construction' not in t and 'Structure' not in t: continue
    a = []; j = i - 1
    while j > 0 and len(a) < 4 and T[j].strip() and not re.match(r'^\d{1,3}$', T[j].strip()) and not re.search(r'c\. ?19\d\d|\(Roll|file\.|Side between|books|System|photographic', T[j]): a.insert(0, T[j].strip()); j -= 1
    m = re.search(r'Block (\d+), Lot (\d+)(.*)', T[i]); g = lambda k: (re.search(rf'^[·. ]*{k}: *(.*)', t, re.M) or [None, ''])[1].strip()
    sec = lambda s, e: re.sub(r'\n\d{1,3}\n', '\n', (re.search(rf'^{s}\n(.*?)(?=^(?:{e})\b)', t, re.M | re.S) or [None, ''])[1]).replace('\n', ' ').strip()
    mat = re.search(r'Structure/ ?Materials?: *(.*?)(?=\nHistory|\n\d+\n)', t, re.S)
    E.append({'address': ' / '.join(a), 'block': m[1] if m else '', 'lot': int(m[2]) if m else 0, 'date': g('Date of Construction'), 'stories': g('Stories'), 'materials': (mat[1] if mat else '').replace('\n', ' '),
              'history': sec('History', 'Description'), 'description': sec('Description', 'Significant Alterations|References'), 'alterations': sec('Significant Alterations', 'References')})
json.dump(E, open(sys.argv[2], 'w'), indent=1); print(len(E))
R = {}
for f in glob.glob('docs/research/buildings/[0-9]*.json'):
    for r in json.load(open(f)): R.setdefault((f.split('/')[-1].split('.')[0].split('-')[0], int(re.search(r'\d+$', r['lot'][-4:])[0])), []).append(r)
for e in sorted(E, key=lambda e: (e['block'], e['lot'])):
    rs = R.get((e['block'], e['lot']), [])
    print('#', e['block'], e['lot'], e['address'][:70], '|', e['date'][:34], '|', e['stories'][:26], '|', e['materials'][:90]); print('    ours:', '; '.join(f"{r['address'][:32]} {r['storeys']}st {r['confidence']} {r['verdict'][:14]}" for r in rs) or 'NONE')
