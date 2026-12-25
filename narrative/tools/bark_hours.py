#!/usr/bin/env python3
"""Lines that name a time of day carry `hours` ([from, to], may pass midnight), so nobody says "Afternoon" at half past one at night
(seen at the Hotel Arden by interiors 2, 25 Dec). Runs last over content/barks/*.json; the words don't change.  --check validates.
Audio skips a line outside its hours. Every place that has such lines must keep at least one that fits any hour."""
import json, re, sys
from pathlib import Path
B = Path(__file__).resolve().parents[2] / "content/barks"
SKIP = {"daily_change"}  # its contexts are times already (coffee_cart.morning)
RULES = [  # first match wins; None = fits any hour
 (r"He'll go home tonight", None),
 (r"last train tonight", ["23:30", "01:10"]),
 (r"^(Dominoes|Block meeting) tonight|avenue tonight", ["09:00", "04:30"]),
 (r"\bIt's two in the morning\b|^Two in the morning", ["01:00", "04:00"]),
 (r"^(Good )?morning\b[.,!]|\bGood morning\.|\) Morning\.", ["04:30", "12:00"]),
 (r"^(Good )?afternoon\b[.,!]", ["12:00", "17:30"]),
 (r"^(Good )?evening\b[.,!]", ["17:00", "04:30"]),
 (r"^Good night for", ["19:00", "04:30"]),
 (r"\btonight\b", ["16:00", "04:30"]),
 (r"\bthis morning\b", ["08:00", "19:00"]),
]
PLACE = [  # timeless greetings where a pool had too few: pool, context, lead, emotion, text
 ("passerby", "greet", None, "neutral", "How are you."),
 ("passerby", "greet", None, "friendly", "Hello, hello."),
]


def fits(h, m):
    if not h: return True
    a, b = (int(x[:2]) * 60 + int(x[3:]) for x in h)
    return a <= m < b if a < b else m >= a or m < b


check, err, n = "--check" in sys.argv, [], 0
for f in sorted(B.glob("*.json")):
    d = json.loads(f.read_text())
    if f.stem in SKIP or not isinstance(d.get("lines"), list): continue
    for p, c, lead, emo, t in PLACE:
        if p == f.stem and not any(l.get("text") == t for l in d["lines"]): d["lines"].append({"context": c, **({"lead": lead} if lead else {}), "emotion": emo, "text": t})
    groups = {}
    for l in d["lines"]:
        l.pop("hours", None)
        h = next((h for r, h in RULES if re.search(r, l.get("text", ""), re.I)), None)
        if h: l["hours"] = h; n += 1
        who = re.match(r"\((\w+)\)", l.get("text", ""))
        groups.setdefault((l.get("context"), l.get("lead") or (who and who[1])), []).append(l)
    for k, ls in groups.items():
        bad = [m // 60 for m in range(0, 1440, 60) if any("hours" in l for l in ls) and not any(fits(l.get("hours"), m) for l in ls)]
        if bad: err.append(f"{f.stem} {k}: nothing to say at {bad[0]}:00 to {bad[-1]}:59 ({len(ls)} lines)")
    if json.loads(f.read_text()) == d: continue
    out = json.dumps(d, ensure_ascii=False, indent=2) + "\n"
    if check: err.append(f"{f.name}: out of date")
    if not check: f.write_text(out)
print("\n".join(err)); print(f"bark hours: {n} lines with a time; {len(err)} errors"); sys.exit(bool(err))
