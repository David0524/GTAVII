"""Shares from docs/research/people/tally.csv, or another file of that folder named as argument. Every share is of the people on whom that feature could be seen."""
import csv, collections, pathlib, sys
R = list(csv.DictReader(open(pathlib.Path(__file__).parents[2] / 'docs/research/people' / (sys.argv[1] if len(sys.argv) > 1 else 'tally.csv'))))
WARM = [r for r in R if not r['scene'].endswith('s')]          # an "s" marks scenes with coats (spring)
def show(name, rows, f):
    c = collections.Counter(v for v in map(f, rows) if v and v != '-'); n = sum(c.values())
    print(f"{name} (n={n}): " + ', '.join(f"{k} {v} ({100*v/n:.0f}%)" for k, v in c.most_common()))
BRIGHT = {'red','orange','yellow','green','pink','purple','blue'}
fam = lambda c: '-' if c == '-' else 'strong color' if c in BRIGHT else c
for title, rows in (('ALL', R), ('WARM', WARM)):
    M = [r for r in rows if r['sex'] == 'M']; W = [r for r in rows if r['sex'] == 'W']
    print(f"\n== {title}: {len(rows)} people, {len(M)} men, {len(W)} women, {len(rows)-len(M)-len(W)} not clear")
    show('men upper', M, lambda r: r['upper']); show('men upper color', M, lambda r: fam(r['uppercol']))
    show('men suit color', [r for r in M if r['upper'] == 'suit'], lambda r: r['uppercol'])
    show('men lower', M, lambda r: r['lower']); show('men lower color', M, lambda r: r['lowercol']); show('men cut', M, lambda r: r['cut'])
    show('women lower', W, lambda r: r['lower']); show('women upper color', W, lambda r: fam(r['uppercol']))
    show('women length', [r for r in W if r['lower'] in ('dress','skirt','coat')], lambda r: r['cut'])
    show('men hair', M, lambda r: r['hair']); show('women hair', W, lambda r: r['hair'])
    show('age', rows, lambda r: r['age']); show('build', rows, lambda r: r['build'])
    show('build men', M, lambda r: r['build']); show('build women', W, lambda r: r['build'])
    show('build 30 and over', [r for r in rows if r['age'] in 'MO'], lambda r: r['build'])
    for k, t in (('g','glasses'),('s','sunglasses'),('h','hat'),('b','bag'),('f','beard or moustache')):
        for nm, g in (('men', M), ('women', W)): print(f"  {t} {nm}: {sum(k in r['marks'] for r in g)} of {len(g)}")
print('\n== upper color with lower color, warm scenes, both seen')
for s, nm in (('M', 'men'), ('W', 'women')):
    c = collections.Counter((r['uppercol'], r['lowercol']) for r in WARM if r['sex'] == s and '-' not in (r['uppercol'], r['lowercol']) and r['lower'] != 'dress')
    print(f"{nm} (n={sum(c.values())}): " + ', '.join(f"{a}/{b} {v}" for (a, b), v in c.most_common()))
