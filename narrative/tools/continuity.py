#!/usr/bin/env python3
"""Script-wide continuity check (oversight, 3 Dec): years, ages, addresses and names per character.

  python3 narrative/tools/continuity.py          # report -> narrative/CONTINUITY.md, exit 1 on errors
  python3 narrative/tools/continuity.py --check  # no report file

Checks every spoken line in content/dialogue and content/barks against the cast sheets
(content/cast/*.json, cast_side.json, cast_service.json) and archetype descriptions ("Frank (40s)", "(71)"):
- ERROR  a speaker claims "N years" of anything that would start before age 16 (also guards the adults-only rule).
- ERROR  the same speaker gives two different numbers for the same thing ("years on this avenue").
- WARN   a "Mr./Mrs./Miss/Sergeant/... Name" the cast, archetypes and businesses don't know (typo or stray name).
Narrative-team tooling; standard library only."""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
C = ROOT / "content"
NUM = {w: i for i, w in enumerate("zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen "
                                    "fifteen sixteen seventeen eighteen nineteen".split())}
NUM.update({"twenty": 20, "thirty": 30, "forty": 40, "fifty": 50, "sixty": 60, "seventy": 70, "eighty": 80, "ninety": 90})
NUMRE = r"(\d+|(?:twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)(?:-(?:one|two|three|four|five|six|seven|eight|nine))?|" \
        r"one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen)"
YEARS = re.compile(NUMRE + r" years?\b((?: [a-z']+){0,4})", re.I)
TITLE = re.compile(r"\b(?:(?:Mr|Mrs|Ms|Dr|Sgt|Lt)\.?|Miss|Sergeant|Lieutenant|Officer|Detective|Doctor|Father|Sister) ([A-Z][a-zA-Z\-]+)")
# Offstage people named in passing, and joke titles ("Mr. Personality"): known on purpose, not typos.
MINOR = {"Lefkowitz", "Duffy", "Ortiz", "Owner", "Personality", "Regular"}
# Not a time span claim: "years old", "years ago", "years from now", ages of things, generic sayings.
SKIP_TAIL = re.compile(r"^\s*(old|ago|from now|later|younger|older|before|after|and )", re.I)
GENERIC = re.compile(r"\b(fifteen to life|years to life|ten years for|a hundred years)\b", re.I)


def num(w):
    w = w.lower()
    if w.isdigit(): return int(w)
    if "-" in w:
        a, b = w.split("-"); return NUM[a] + NUM[b]
    return NUM.get(w)


def ages():
    out, names = {}, set()
    for f in (C / "cast").glob("*.json"):
        for c in json.loads(f.read_text()):
            out[c["id"]] = c["age"]; names.update(c["name"].replace('"', " ").split())
    for extra in ("cast_side.json", "cast_service.json"):
        p = C / extra
        if p.exists():
            for c in json.loads(p.read_text())["characters"]:
                if c.get("age"): out[c["id"]] = c["age"]
                names.update(c["name"].split())
    for f in (C / "npc_archetypes").glob("*.json"):
        a = json.loads(f.read_text()); txt = " ".join(str(a.get(k, "")) for k in ("wardrobe", "note"))
        m = re.search(r"\((\d\d)s?\)|\((\d\d)\b|\(adult, (\d\d)s\)", txt)
        if m: out[a["id"]] = int(next(g for g in m.groups() if g)) + (5 if "s)" in m.group(0) else 0)
        for n in re.findall(r"\b([A-Z][a-z]+) \(", txt): names.add(n)
    for f in ("businesses.json", "shops.json"):
        p = C / f
        if p.exists(): names.update(re.findall(r"\b[A-Z][a-z]{2,}\b", p.read_text()))
    return out, names


def lines():
    for f in sorted((C / "dialogue").glob("*.json")):
        d = json.loads(f.read_text())
        for l in d.get("lines", []):
            if l.get("text"): yield d["id"] + ":" + l.get("id", ""), l.get("speaker", ""), l["text"]
    for f in sorted((C / "cast").glob("*.json")):
        for c in json.loads(f.read_text()):
            for i, t in enumerate(c.get("speech", {}).get("samples", [])): yield f"{c['id']}.sample[{i}]", c["id"], t
    for f in sorted((C / "barks").glob("*.json")):
        d = json.loads(f.read_text())
        for i, l in enumerate(d.get("lines", [])):
            if l.get("text"): yield d["id"] + f"[{i}]", d.get("speaker", d["id"]), l["text"]


def run():
    age, names = ages()
    errs, warns, claims = [], [], {}
    for where, sp, t in lines():
        for m in YEARS.finditer(t):
            n, tail = num(m.group(1)), (m.group(2) or "").strip()
            if n is None or SKIP_TAIL.match(tail) or GENERIC.search(t): continue
            a = age.get(sp)
            if a and n > a - 16:
                errs.append(f"{where}: {sp} (age {a}) claims {n} years ({tail!r}), which starts before age 16")
            key = (sp, re.sub(r"\b(this|that|the|my)\b", "", tail.lower()).strip())
            if key[1]: claims.setdefault(key, set()).add((n, where))
        for m in TITLE.finditer(t):
            nm = m.group(1)
            if nm not in names and nm not in MINOR and nm not in ("Arce", "Moore", "Varelas", "President", "Mayor", "Nobody", "Right"):
                warns.append(f"{where}: unknown name '{m.group(0)}'")
    for (sp, what), vals in claims.items():
        if len({v for v, _ in vals}) > 1:
            errs.append(f"{sp}: different numbers for '{what}': " + "; ".join(f"{v} ({w})" for v, w in sorted(vals)))
    return errs, warns, claims


def main():
    errs, warns, claims = run()
    for x in warns: print("WARN ", x)
    for x in errs: print("ERROR", x)
    print(f"continuity: {sum(len(v) for v in claims.values())} year claims checked; {len(errs)} errors, {len(warns)} warnings")
    if "--check" not in sys.argv:
        L = ["# Continuity report (generated by narrative/tools/continuity.py; don't edit)", "",
             "Year claims per speaker (number, line). Ages come from the cast sheets and archetype descriptions.", ""]
        for (sp, what), vals in sorted(claims.items()):
            L.append(f"- `{sp}` · years {what}: " + ", ".join(f"{v} ({w})" for v, w in sorted(vals)))
        L += ["", f"Errors: {len(errs)}", *[f"- {e}" for e in errs], "", f"Warnings: {len(warns)}", *[f"- {w}" for w in warns], ""]
        (ROOT / "narrative" / "CONTINUITY.md").write_text("\n".join(L))
    if errs: sys.exit(1)


if __name__ == "__main__":
    main()
