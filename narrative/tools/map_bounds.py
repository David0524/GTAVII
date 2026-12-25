#!/usr/bin/env python3
"""--check (or no argument): every street corner the content names must lie on the playable map (src/shared/bounds.ts: 22nd to 43rd St,
9th to Madison Ave, plus the Grand Central annex to Lexington, 42nd to 44th). Mid-block "9th–10th Ave" is the west edge and allowed."""
import json, re, sys
from pathlib import Path
C = Path(__file__).resolve().parents[2] / "content"
CORNER = re.compile(r"^([EW]) (\d+)(?:st|nd|rd|th) St(?: & |, )(.+?) *(?:\(.*)?$")
ANNEX = {"Vanderbilt Ave", "Park Ave", "Lexington Ave", "Madison–Park Ave", "Madison–Vanderbilt Ave"}
KEYS = {"at", "to", "place", "alsoAt", "from", "home", "near"}
bad, n = [], 0
def look(o, f, key=None):
    global n
    if isinstance(o, dict): [look(v, f, k) for k, v in o.items()]
    elif isinstance(o, list): [look(v, f, key) for v in o]
    elif isinstance(o, str) and key in KEYS and (m := CORNER.match(o)):
        n += 1; st, av = int(m[2]), m[3]
        ok = 22 <= st <= 43 and av not in ANNEX or av == "Madison–Park Ave" and 22 <= st <= 43 or av in ANNEX and 42 <= st <= 44
        if not ok or av.startswith(("10th Ave", "11th", "12th", "3rd", "2nd")): bad.append(f"{f.relative_to(C)}: {key}: {o}")
for f in sorted(C.rglob("*.json")): look(json.loads(f.read_text()), f)
print("\n".join(sorted(set(bad)))); print(f"map bounds: {n} corners; {len(set(bad))} outside"); sys.exit(bool(bad))
