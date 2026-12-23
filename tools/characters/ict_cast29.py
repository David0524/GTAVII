"""Candidate ICT identities for the supporting cast without a scanned head (oversight on board 132: synthesised, never
fitted to photographs). For each cast member: 4 candidate coefficient vectors from their sheet (sex -> mode 0, age ->
mode 2, build and ancestry -> mode 3; the other modes seeded per id), written to tools/characters/scratch/cast29.json and
viewable with ?characters=1&scene=ict&cands=...  python3 tools/characters/ict_cast29.py <null29.txt>"""
import json, re, sys, random, hashlib
FX = ['src/characters/test/fixtures/cast_principals.json', 'src/characters/test/fixtures/cast_secondary.json', 'src/characters/test/fixtures/cast_side.json']
fx = {}
for f in FX:
    d = json.load(open(f)); d = d if isinstance(d, list) else d['characters']
    for x in d: fx[x['id']] = x
rows = []
for l in open(sys.argv[1]):
    m = re.match(r'CHAR castHead (\S+) null (.*)', l.strip())
    if m: rows.append((m.group(1), json.loads(m.group(2))))
HEAVY = re.compile(r'heavy|broad|barrel|round|squat|solid|full-figured|wide|big|thick|square', re.I)
THIN = re.compile(r'thin|bony|slight|slim|wiry|gaunt|narrow|slender', re.I)
def ancestry(ap):
    t = (ap.get('skinTone', '') + ' ' + ap.get('ethnicity', '')).lower()
    return 'african' if re.search(r'brown|dark|deep', t) else 'asian' if re.search(r'golden|warm undertone', t) and False else 'other'
out = {}
for i, a in rows:
    ap = fx[i].get('appearance', {})
    rng = random.Random(int(hashlib.md5(i.encode()).hexdigest()[:8], 16))
    female = a['sex'] < 0.5; age = a['age']
    build = ap.get('build', '')
    m3 = 1.4 if HEAVY.search(build) else -1.0 if THIN.search(build) else 0.3
    if re.search(r'brown|dark|deep', ap.get('skinTone', ''), re.I): m3 += 0.7
    m2 = -0.6 + (age - 24) / 50 * 2.8
    cands = []
    for k in range(4):
        c = [round(rng.gauss(0, 1.0), 2) for _ in range(20)]
        c[0] = round((1.6 if female else -1.9) + rng.gauss(0, 0.25), 2)
        c[2] = round(m2 + rng.gauss(0, 0.3), 2)
        c[3] = round(m3 + rng.gauss(0, 0.35), 2)
        cands.append(c)
    out[i] = {'sex': 'F' if female else 'M', 'age': age, 'build': build, 'tone': a['tone'], 'cands': cands}
json.dump(out, open('tools/characters/scratch/cast29.json', 'w'), indent=1)
print(len(out), 'cast members')
