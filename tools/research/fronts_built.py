"""Which game buildings already have a front on some exteriors branch: data/raw/research/fronts_built.json (used by suspects.ts).
  git fetch origin 'refs/heads/claude/exteriors*:refs/remotes/origin/claude/exteriors*' && python3 tools/research/fronts_built.py"""
import json, os, re, subprocess
def sh(*a): return subprocess.run(a, capture_output=True, text=True, check=True).stdout
out = {}
for b in sh('git', 'for-each-ref', '--format=%(refname:short)', 'refs/remotes/origin').split():
    if 'exteriors' not in b: continue
    for f in sh('git', 'ls-tree', '-r', '--name-only', b, 'src/world/exteriors').split():
        if not f.endswith('.ts'): continue
        s = sh('git', 'show', f'{b}:{f}')
        ids = re.findall(r'gameId: *(\d+)', s) + re.findall(r'\{ id: (\d+), address', s) + re.findall(r'\brow(\d{2,4})\b', s)
        if 'rows' in f: ids += re.findall(r'\[(\d+), \d\]', s)
        for i in ids: out.setdefault(i, b.split('/')[-1])
os.makedirs('data/raw/research', exist_ok=True)
json.dump(out, open('data/raw/research/fronts_built.json', 'w')); print(len(out), 'buildings')
