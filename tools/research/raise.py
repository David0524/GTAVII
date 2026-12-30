"""Enter dated 'before' pictures into the records: python3 tools/research/raise.py <list.json>
list.json: [{"block": "837", "lot": "48", "to": "B", "pic": "712342f-a", "date": "1929", "shows": "...", "add": "text for the front", "front": "whole new text", "note": "open point"}]
Pictures are ids of oldnyc.org. Writes seen/<block>.json and runs record.py for each block touched."""
import json, subprocess, sys
from collections import defaultdict
G = defaultdict(list); [G[str(x['block'])].append(x) for x in json.load(open(sys.argv[1]))]
for b, L in G.items():
    f = f'docs/research/buildings/seen/{b}.json'; d = json.load(open(f))
    for x in L:
        s = d['seen'][x['lot']]; print(b, x['lot'], (s.get('address') or '')[:40], s['confidence'], '->', x.get('to', s['confidence']))
        if x.get('to'): s['confidence'] = x['to']
        if x.get('front'): s['front'] = x['front']
        if x.get('add'): s['front'] = ((s.get('front') or '').rstrip() + ' ' + x['add']).strip()
        for p in str(x.get('pic', '')).split():
            s.setdefault('extraPhotos', []).append({'link': f'https://www.oldnyc.org/#{p}', 'archive': 'OldNYC, New York Public Library', 'date': x['date'], 'shows': x.get('shows', 'front'), 'rights': 'reference only'})
        if x.get('note'): s.setdefault('open', []).append(x['note'])
        if x.get('report'): s['report'] = {**(s.get('report') or {}), **x['report']}
    json.dump(d, open(f, 'w'), indent=1, ensure_ascii=False)
    subprocess.run([sys.executable, 'tools/research/record.py', b, f], check=True, stdout=subprocess.DEVNULL)
