#!/usr/bin/env python3
"""Validate content/cast/*.json against the brief, then render narrative/N2_CAST.md.

Usage:  python3 narrative/tools/cast.py          # validate and render
        python3 narrative/tools/cast.py --check  # validate only (exit 1 on errors)

Narrative-team tooling (not engine code). Uses the standard library only.
"""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CAST = ROOT / "content" / "cast"
PLACES = ROOT / "content" / "places.json"
OUT = ROOT / "narrative" / "N2_CAST.md"
STORY_YEAR = 1974
MAX_LINE = 90
MISSIONS = range(1, 33)
ID_RE = re.compile(r"^char\.[a-z0-9_]+$")
HEX_RE = re.compile(r"^#[0-9A-Fa-f]{6}$")
TIME_RE = re.compile(r"^([01]\d|2[0-3]):[0-5]\d$")
ACTIVITIES = {"sleep", "home", "work", "eat", "drink", "errand", "socialize", "commute", "drive", "loiter"}
APPEARANCE = ["build", "heightCm", "skinTone", "skinHex", "hair", "hairHex", "face", "posture",
              "mannerisms", "gait", "wardrobeByAct"]
TIER_LIMITS = {"lead": (3, 3), "principal": (8, 14), "secondary": (20, 40)}
MIN_AGE = 25   # everyone with a role (oversight, 23 Dec)


YOUNG = re.compile(r"\((1[0-9]|2[0-4])(, adult)?\)|\b(1[0-9]|2[0-4])[- ]years?[- ]old|\bteen(s|ager?s?)?\b|\bschool(boy|girl)s?\b"
                   r"|\bchildren\b|\bstudents?\b|\b(stock|bus|shoeshine|delivery|news) ?boys?\b|\bin college\b|\byoung(er)? (man|men|woman|women|mothers?|waiter|person)\b"
                   r"|\b(eighteen|nineteen|twenty|twenty-(one|two|three|four)) years old\b", re.I)
# "children" in a rule that forbids them, a rule's own wording, and a way of talking, are not people under 25
YOUNG_OK = re.compile(r"\bno (readable faces|child|children)|adults only|content rule|calls (young )?people|children's (shoes|clothes)", re.I)


def ages_in(docs):
    """Any age under MIN_AGE in (name, json) pairs: an `age` field, a birth year, an ageRange, or a description that makes a person young."""
    out = []

    def walk(x, who, f):
        if isinstance(x, dict):
            who = x.get("id") or x.get("name") or who
            if isinstance(x.get("age"), int) and x["age"] < MIN_AGE:
                out.append(f"{f} {who}: age {x['age']} is under {MIN_AGE}")
            if isinstance(x.get("born"), int) and x["born"] > STORY_YEAR - MIN_AGE:
                out.append(f"{f} {who}: born {x['born']} is under {MIN_AGE} in {STORY_YEAR}")
            r = x.get("ageRange")
            if isinstance(r, list) and r and isinstance(r[0], (int, float)) and r[0] < MIN_AGE:
                out.append(f"{f} {who}: ageRange {r} starts under {MIN_AGE}")
            for k, v in x.items():
                if isinstance(v, str):   # spoken lines may say "kid"; no text may make a person young
                    m = YOUNG.search(v)
                    if m and not YOUNG_OK.search(v) and not (k == "text" and re.search(r"young (man|lady)", v, re.I)):
                        out.append(f"{f} {who}.{k}: {m[0]!r} makes someone under {MIN_AGE}")
                walk(v, who, f)
        elif isinstance(x, list):
            for v in x:
                if isinstance(v, str):
                    walk({"id": who, "text": v}, who, f)
                else:
                    walk(v, who, f)

    for f, d in docs:
        walk(d, "", f)
    return sorted(set(out))


def too_young():
    """The whole of content/, not only the cast."""
    root = Path(__file__).resolve().parents[2]
    return ages_in((str(f.relative_to(root)), json.loads(f.read_text())) for f in sorted((root / "content").rglob("*.json")))


def too_young_at(ref):
    """The same on another branch: every cast or archetype json there, copies in src/ and public/ included."""
    import subprocess
    git = lambda *a: subprocess.run(["git", *a], capture_output=True, text=True, check=True).stdout
    names = [n for n in git("ls-tree", "-r", "--name-only", ref).splitlines() if n.endswith(".json") and re.search(r"cast|archetype", n)]
    return ages_in((n, json.loads(git("show", f"{ref}:{n}"))) for n in names)


REQUIRED = ["id", "tier", "name", "age", "born", "origin", "occupation", "want", "need", "secret",
            "speech", "home", "haunts", "schedule", "edges", "arc", "visual", "missions"]


def load():
    chars = []
    for f in sorted(CAST.glob("*.json")):
        for c in json.loads(f.read_text()):
            c["_file"] = f.name
            chars.append(c)
    places = {p["id"]: p for p in json.loads(PLACES.read_text())["places"]}
    return chars, places


def minutes(t):
    h, m = t.split(":")
    return int(h) * 60 + int(m)


def check_at(at, places):
    if at == "off_map":
        return None
    if at.startswith("loc."):
        return None if at in places else f"unknown place id {at}"
    if "&" in at or re.search(r"\b(St|Ave|Broadway)\b", at):
        return None
    return f"location '{at}' is not a loc id, intersection or address"


def validate(chars, places):
    errs, warns = [], []
    ids = {}
    for c in chars:
        cid = c.get("id", "?")
        for k in REQUIRED:
            if k not in c:
                errs.append(f"{cid}: missing field '{k}'")
        if not ID_RE.match(cid):
            errs.append(f"{cid}: id must be char.snake_case")
        if cid in ids:
            errs.append(f"{cid}: duplicate id")
        ids[cid] = c
    by_tier = {}
    for c in chars:
        by_tier.setdefault(c.get("tier"), []).append(c)
    for tier, (lo, hi) in TIER_LIMITS.items():
        n = len(by_tier.get(tier, []))
        if not lo <= n <= hi:
            errs.append(f"tier '{tier}' has {n} characters; brief asks for {lo}-{hi}")
    errs += too_young()
    for c in chars:
        cid = c["id"]
        if c.get("seenIn", STORY_YEAR) - c["born"] not in (c["age"], c["age"] + 1):   # seenIn: on film only (side cast)
            errs.append(f"{cid}: born {c['born']} doesn't fit age {c['age']} in {STORY_YEAR}")
        sp = c["speech"]
        if len(sp.get("samples", [])) != 3:
            errs.append(f"{cid}: needs exactly 3 sample lines")
        for s in sp.get("samples", []):
            if len(s) > MAX_LINE:
                errs.append(f"{cid}: sample over {MAX_LINE} chars ({len(s)}): {s}")
        for loc in [c["home"]] + [h["at"] for h in c["haunts"]]:
            e = check_at(loc, places)
            if e:
                errs.append(f"{cid}: {e}")
        # schedule: contiguous circular cover of 24h
        sched = c["schedule"]
        total = 0
        for i, s in enumerate(sched):
            if not (TIME_RE.match(s["from"]) and TIME_RE.match(s["to"])):
                errs.append(f"{cid}: bad time in schedule entry {i}")
                continue
            if s["activity"] not in ACTIVITIES:
                errs.append(f"{cid}: unknown activity '{s['activity']}'")
            e = check_at(s["at"], places)
            if e:
                errs.append(f"{cid}: schedule {e}")
            total += (minutes(s["to"]) - minutes(s["from"])) % 1440
            nxt = sched[(i + 1) % len(sched)]
            if s["to"] != nxt["from"]:
                errs.append(f"{cid}: schedule gap/overlap {s['to']} -> {nxt['from']}")
        if total != 1440:
            errs.append(f"{cid}: schedule covers {total} min, not 1440")
        for e in c["edges"]:
            if e["to"] not in ids:
                errs.append(f"{cid}: edge to unknown {e['to']}")
            if e["to"] == cid:
                errs.append(f"{cid}: edge to self")
            if not -3 <= e["weight"] <= 3:
                errs.append(f"{cid}: edge weight out of -3..3")
        for col in c["visual"]["palette"]:
            if not HEX_RE.match(col):
                errs.append(f"{cid}: bad palette colour {col}")
        for m in c["missions"]:
            if m not in MISSIONS:
                errs.append(f"{cid}: mission {m} outside 1-32")
        if c["tier"] in ("lead", "principal", "secondary", "side"):
            ap = c.get("appearance")
            if not ap:
                errs.append(f"{cid}: leads, principals and secondary cast need an 'appearance' sheet")
            else:
                sec = c["tier"] in ("secondary", "side")   # secondary keep visual.wardrobe (one outfit), no per-act wardrobe
                for k in APPEARANCE:
                    if sec and k == "wardrobeByAct": continue
                    if k not in ap:
                        errs.append(f"{cid}: appearance missing '{k}'")
                if not 140 <= ap.get("heightCm", 0) <= 205:
                    errs.append(f"{cid}: implausible heightCm")
                for k in ("skinHex", "hairHex"):
                    if not HEX_RE.match(ap.get(k, "")):
                        errs.append(f"{cid}: bad {k}")
                for k in ([] if sec else ("act1", "act2", "act3")):
                    if k not in ap.get("wardrobeByAct", {}):
                        errs.append(f"{cid}: wardrobeByAct missing {k}")
                if len(ap.get("mannerisms", [])) < (2 if sec else 3):
                    errs.append(f"{cid}: needs at least {2 if sec else 3} mannerisms")
        if not c["edges"]:
            warns.append(f"{cid}: no relationship edges")
    # every character should be connected to someone (in- or out-edge)
    linked = {e["to"] for c in chars for e in c["edges"]} | {c["id"] for c in chars if c["edges"]}
    for cid in ids:
        if cid not in linked:
            warns.append(f"{cid}: isolated in the relationship graph")
    # each lead should be reachable from each other lead via edges (convergence)
    return errs, warns


def label(at, places):
    if at == "off_map":
        return "off map"
    if at in places:
        p = places[at]
        loc = p["at"] + (f" ({p['between'][0]}–{p['between'][1]})" if "between" in p else "")
        return f"{p['name']}, {loc}"
    return at


def render(chars, places):
    ids = {c["id"]: c for c in chars}
    nm = lambda i: ids[i]["name"] if i in ids else i
    L = []
    w = L.append
    w("# Tenderloin '74: Cast (Phase N2)")
    w("")
    w("> **Generated file. Don't edit by hand.** The source of truth is `content/cast/*.json` (with")
    w("> `content/places.json`). Regenerate with `python3 narrative/tools/cast.py`, which also")
    w("> validates sample-line length (90 characters or fewer), 24-hour schedules, ids, places,")
    w("> relationship edges, tier counts and appearance sheets (leads and principals).")
    w(">")
    w("> **Likeness rule:** appearance sheets describe invented people only. No face, body or styling is")
    w("> modelled on a real person, actor or existing fictional character (see the Characters brief).")
    w("")
    tiers = [("lead", "Leads (playable)"), ("principal", "Principal characters"), ("secondary", "Secondary characters")]
    w("## Roster")
    for t, title in tiers:
        group = [c for c in chars if c["tier"] == t]
        w("")
        w(f"### {title} ({len(group)})")
        w("")
        w("| Id | Name | Age | Occupation | Home | Missions |")
        w("|---|---|---|---|---|---|")
        for c in group:
            occ = c["occupation"].split(";")[0]
            w(f"| `{c['id']}` | {c['name']} | {c['age']} | {occ} | {label(c['home'], places)} | {', '.join(map(str, c['missions']))} |")
    w("")
    w("## Relationship edges")
    w("")
    w("Weights run from −3 (hostile) to +3 (devoted), from the first character's point of view. They seed")
    w("`relationships` in save state for the leads. P4 (“Owed, not owned”) moves them.")
    w("")
    w("| From | Kind | To | Weight | Note |")
    w("|---|---|---|---|---|")
    for c in chars:
        for e in c["edges"]:
            w(f"| {c['name']} | {e['kind'].replace('_', ' ')} | {nm(e['to'])} | {e['weight']:+d} | {e.get('note', '')} |")
    for t, title in tiers:
        w("")
        w(f"## {title}")
        for c in [c for c in chars if c["tier"] == t]:
            w("")
            w(f"### {c['name']}  `{c['id']}`")
            w("")
            w(f"- **Age:** {c['age']} (born {c['born']}) · **Origin:** {c['origin']}")
            w(f"- **Occupation:** {c['occupation']}")
            w(f"- **Want:** {c['want']}")
            w(f"- **Need:** {c['need']}")
            w(f"- **Secret:** {c['secret']}")
            w(f"- **Speech:** {c['speech']['pattern']}")
            for s in c["speech"]["samples"]:
                w(f"  - “{s}”")
            w(f"- **Home:** {label(c['home'], places)}")
            w("- **Haunts:** " + "; ".join(f"{label(h['at'], places)} ({h['why']})" for h in c["haunts"]))
            w("- **Daily schedule (weekday):**")
            for s in c["schedule"]:
                note = f" — {s['note']}" if s.get("note") else ""
                w(f"  - {s['from']}–{s['to']} · {s['activity']} · {label(s['at'], places)}{note}")
            w("- **Relationships:** " + "; ".join(
                f"{nm(e['to'])} ({e['kind'].replace('_', ' ')}, {e['weight']:+d})" for e in c["edges"]))
            arc = c["arc"]
            if isinstance(arc, dict):
                w("- **Arc:**")
                for k in ("act1", "act2", "act3"):
                    w(f"  - *Act {k[-1]}:* {arc[k]}")
            else:
                w(f"- **Arc:** {arc}")
            v = c["visual"]
            w(f"- **Visual:** palette {' '.join('`' + p + '`' for p in v['palette'])}. *Silhouette:* {v['silhouette']}")
            w(f"  *Wardrobe:* {v['wardrobe']} *Props:* {', '.join(v['props'])}.")
            ap = c.get("appearance")
            if ap:
                w(f"- **Appearance:** {ap['heightCm']} cm; {ap['build']}. *Skin:* {ap['skinTone']} (`{ap['skinHex']}`). "
                  f"*Hair:* {ap['hair']} (`{ap['hairHex']}`). *Face:* {ap['face']}.")
                w(f"  *Posture:* {ap['posture']}. *Gait:* {ap['gait']}. *Mannerisms:* {'; '.join(ap['mannerisms'])}.")
                if ap.get("wardrobeByAct"): w("- **Wardrobe by act:**")
                for k, v in ap.get("wardrobeByAct", {}).items():
                    w(f"  - *{k}:* {v}")
            w(f"- **Missions:** {', '.join(map(str, c['missions']))}")
    w("")
    return "\n".join(L)


def main():
    if "--ages" in sys.argv:   # --ages <ref>...: only the age rule, on other branches
        bad = 0
        for ref in sys.argv[sys.argv.index("--ages") + 1:]:
            e = too_young_at(ref); bad += len(e)
            print(f"{ref}: {len(e)} under {MIN_AGE}"); [print("  ", x) for x in e]
        sys.exit(bad > 0)
    chars, places = load()
    errs, warns = validate(chars, places)
    service = json.loads((ROOT / "content/cast_service.json").read_text())
    everyone = chars + next(v for v in service.values() if isinstance(v, list)) if isinstance(service, dict) else chars + service
    everyone = everyone + json.loads((ROOT / "content/cast_side.json").read_text())["characters"]
    errs += [f"{c['id']}: no `pronouns` (casting and writing read it)" for c in everyone if c.get("pronouns") not in ("he", "she", "they")]
    for x in warns:
        print("WARN ", x)
    for x in errs:
        print("ERROR", x)
    counts = {t: sum(c["tier"] == t for c in chars) for t in TIER_LIMITS}
    print(f"{len(chars)} characters {counts}; {sum(len(c['edges']) for c in chars)} edges; "
          f"{len(errs)} errors, {len(warns)} warnings")
    if errs:
        sys.exit(1)
    if "--check" not in sys.argv:
        OUT.write_text(render(chars, places))
        print(f"wrote {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
