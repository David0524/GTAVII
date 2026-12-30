"""Dated alterations of each house in a landmark district report (text made with pdftotext -layout).
  python3 tools/research/alterations.py data/raw/research/lpc/1609.txt 822 823     -> one block per lot: pages, dates, every filing, sentences on later change"""
import json, re, sys
t = open(sys.argv[1]).read().split('\f'); want = {int(b) for b in sys.argv[2:] if b.isdigit()}
s = ''; pages = []
for i, p in enumerate(t): pages.append((len(s), i + 1)); s += ' ' + re.sub(r'\s+', ' ', re.sub(r'-\n\s*', '', p))
page = lambda k: max(n for o, n in pages if o <= k)
heads = [(m.start(), int(m[1]), int(m[2])) for m in re.finditer(r'[\[\(]Tax Map Block/Lot: ?(\d+)/ ?(\d+)', s)]
def entry(j):
    a, b, l = heads[j]; e = heads[j + 1][0] if j + 1 < len(heads) else len(s); x = s[a:e]; name = re.findall(r'([0-9][0-9\- ,&A-Z]{0,30}(?:AVENUE|STREET|BROADWAY))', s[max(0, a - 260):a])
    d = re.search(r'BUI ?LDINGS INFORMATION(.*?)(?:REFERENCES|$)', x); d = d[1] if d else ''
    built = re.search(r'DATE OF CONSTRUCTION ?:? ?([^A-Z]{3,24})', x)
    filings = [re.sub(r'(Architect|Owner|Builder|Tenant|Engineer|Contractor) ?-.*', '', f).strip() for f in re.split(r'(?=\*?1[89]\d\d(?:-\d+)? ?: )', d)[1:]]
    pre = x[:x.find('BUILDINGS INFORMATION')] if d else x
    late = [q.strip() for q in re.split(r'(?<=\.) ', pre) if re.search(r'recent|replace|19[67]\d|198\d|remov|altered|modern|paint|cover', q)]
    return dict(block=b, lot=l, name=name[-1] if name else '', pages=[page(a), page(max(a, e - 200))], built=built[1].strip() if built else '', filings=filings, late=late, text=x)
E = [entry(j) for j in range(len(heads)) if heads[j][1] in want]
if __name__ == '__main__':
    for e in E:
        print(f"## {e['block']}/{e['lot']} {e['name']} p{e['pages'][0]}-{e['pages'][1]} built {e['built']}")
        for f in e['filings']: print('  F', f[:210])
        for q in e['late']: print('  L', q[:230])
