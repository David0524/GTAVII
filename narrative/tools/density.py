#!/usr/bin/env python3
"""Side-content density on the block grid (oversight milestone, 3 Dec 2026).

Question: from any block in the playable core, is there something to find within a two-minute walk?
(GTA V strangers / random events, RDR2 strangers and points of interest.)

Model (approximate Manhattan metres; engine owns the real geometry):
- streets 80 m apart (20 blocks a mile); avenues measured from 9th Ave going east;
- Broadway is a diagonal, interpolated from Times Sq (43rd, by 7th) to Herald Sq (34th, 6th) to the Flatiron (23rd, 5th);
- two-minute walk = 200 m on the street grid (Manhattan distance, 1.65 m/s, the default on-foot pace in GTA V and RDR2).

"Finds" (primary): side-piece starts, encounter trigger volumes (incl. alsoAt), activity starts, small encounters in
content/side/encounters.json, Hollis postcard spots. Secondary (counted, not enough on its own): foreshadow props, landmarks.
Prints the grid; `--md` also writes narrative/DENSITY.md. `--check` exits 1 if any cell is a gap.
`--engine` (or `--streets FILE`) uses the engine's real street graph and a Python port of its resolver
(engine_places.py): real block corners and Manhattan distance on the real grid angle. Prefer it when the engine
branch is fetched; the built-in model is the fallback."""
import json, re, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
C = ROOT / "content"
J = lambda p: json.load(open(C / p))

AVE = {"10th": -280, "9th": 0, "8th": 280, "7th": 560, "6th": 840, "5th": 1100, "madison": 1230, "park": 1360, "lexington": 1490}
WORD = {"tenth": "10th", "ninth": "9th", "eighth": "8th", "seventh": "7th", "sixth": "6th", "fifth": "5th", "americas": "6th"}
WALK = 200   # two minutes at 1.65 m/s (GTA V / RDR2 default on-foot pace); Manhattan distance
STREETS = range(22, 44)                       # south edge mid 21st-22nd, north edge mid 43rd-44th
AVE_ORDER = ["9th", "8th", "7th", "6th", "5th", "madison"]
XCOLS = [("9th-10th", -140)] + [(f"{a}-{b}", (AVE[a] + AVE[b]) / 2) for a, b in zip(AVE_ORDER, AVE_ORDER[1:])] + [("Mad-Park", 1295)]


# Cells with no walkable street (engine street graph, 3 Dec 2026): the Penn rail cut west of 9th Ave, 31st-33rd St.
EXCLUDE = {(31, "9th-10th"), (32, "9th-10th")}


def ordinal(n):
    return f"{n}{'th' if 10 <= n % 100 <= 20 else {1: 'st', 2: 'nd', 3: 'rd'}.get(n % 10, 'th')}"


def broadway_x(st):
    pts = [(23, 1100), (34, 840), (43, 600)]
    st = max(23, min(43, st))
    for (s0, x0), (s1, x1) in zip(pts, pts[1:]):
        if s0 <= st <= s1:
            return x0 + (x1 - x0) * (st - s0) / (s1 - s0)


def parse(s):
    """Return (x, y) for an address-ish string, or None."""
    if not s or not isinstance(s, str):
        return None
    t = s.replace("–", "-").replace("—", "-")
    streets = [int(n) for n in re.findall(r"(?:[WE]\.? )?(\d{1,2})(?:st|nd|rd|th) St", t)]
    aves = re.findall(r"(\d{1,2}(?:st|nd|rd|th)) Ave", t)
    for w, v in WORD.items():
        if re.search(rf"\b{w}\b", t, re.I):
            aves.append(v)
    if re.search(r"\bMadison\b", t): aves.append("madison")
    if re.search(r"\bPark Ave", t): aves.append("park")
    if re.search(r"\bLexington\b", t): aves.append("lexington")
    if not streets:
        return None
    y = sum(streets) / len(streets)
    xs = [AVE[a.lower()] for a in aves if a.lower() in AVE]
    if re.search(r"\bBroadway\b", t):
        xs.append(broadway_x(y))
    if not xs:
        return None
    return (sum(xs) / len(xs), (y - 22) * 80)


def build_index():
    ix = {}
    for p in J("places.json")["places"]:
        b = p.get("between") or ""
        ix[p["id"]] = (p.get("at") or "") + " " + (" & ".join(b) if isinstance(b, list) else b)
    for i in J("interiors.json")["interiors"]:
        ix[i["id"]] = i.get("address", "")
    return ix


ENGINE_BRANCH = "claude/tenderloin-74-engine-qi54lt"
ENGINE = None          # engine_places.Places when run with --streets <public/data/streets.json from the engine branch>
FRAME = None           # (origin, avenue unit vector, street unit vector) for Manhattan distance on the real grid


def resolve(ref, ix, depth=0):
    if ENGINE is not None:
        if not ref: return None
        if ref.startswith("interior."):
            return ENGINE.resolve(ix.get(ref, "")) if ix.get(ref) else None
        r = ENGINE.resolve(ref)
        return to_frame(r) if r else None
    return _resolve_model(ref, ix, depth)


def to_frame(r):
    o, u, v = FRAME
    dx, dz = r[0] - o[0], r[1] - o[1]
    return (dx * u[0] + dz * u[1], dx * v[0] + dz * v[1])    # x along the streets (crosstown), y along the avenues (uptown)


def _resolve_model(ref, ix, depth=0):
    if not ref:
        return None
    if ref in ix and depth < 3:
        r = parse(ix[ref])
        if r is None and ix[ref].strip() in ix:
            return _resolve_model(ix[ref].strip(), ix, depth + 1)
        return r
    return parse(ref)


def finds():
    ix = build_index()
    prim, sec, unresolved = [], [], []

    def add(lst, ref, label, kind):
        r = resolve(ref, ix)
        if r is None:
            unresolved.append((label, ref))
        else:
            lst.append((r, label, kind))

    for f in sorted((C / "side").glob("*.json")):
        if f.name in ("side_content.json", "encounters.json"):
            continue
        d = json.load(open(f))
        st = d.get("start", {})
        if d.get("systemic"):
            continue                      # placed by its encounter trigger (counted below)
        if st.get("type") != "system":
            add(prim, st.get("at"), d["id"], "side")
    for f in sorted((C / "triggers").glob("enc_*.json")):
        d = json.load(open(f))
        v = d["volume"]
        for at in [v["at"]] + v.get("alsoAt", []):
            add(prim, at, d["id"], "encounter" if d.get("once", True) else "repeatable")
    for a in J("activities.json")["activities"]:
        add(prim, a.get("start", {}).get("at"), a["id"], "activity")
    enc = C / "side" / "encounters.json"
    if enc.exists():
        for e in json.load(open(enc))["encounters"]:
            add(prim, e["at"], e["id"], "stranger")
    pc = C / "collectibles" / "hollis_postcards.json"
    if pc.exists():
        for e in json.load(open(pc))["spots"]:
            add(prim, e["at"], e["id"], "postcard")
    for e in J("foreshadow.json")["entries"]:
        r = resolve(e.get("where"), ix)
        if r: sec.append((r, e["quest"], "foreshadow"))
    return prim, sec, unresolved


def cell_centre(st, i):
    """Engine mode: the mean of the block's real corner intersections (None when the block has no streets)."""
    name = XCOLS[i][0]
    pairs = {"9th-10th": ("10th Ave", "9th Ave"), "Mad-Park": ("Madison Ave", "Park Ave")}
    if name in pairs: a, b = pairs[name]
    else:
        a, b = name.split("-")
        a, b = (x if x != "madison" else "Madison" for x in (a, b))
        a, b = f"{a} Ave", f"{b} Ave"
    pts = []
    for s in (st, st + 1):
        for av in (a, b):
            side = "E" if av in ("Madison Ave", "Park Ave") else "W"
            r = ENGINE.intersection(f"{side} {ordinal(s)} St & {av}")
            if r: pts.append(to_frame(r))
    if len(pts) < 2: return None
    return (sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts))


def grid(prim):
    rows = []
    for st in STREETS:
        y = (st + 0.5 - 22) * 80
        row = []
        for ci, (name, x) in enumerate(XCOLS):
            if ENGINE is not None:
                c = cell_centre(st, ci)
                if c is None:
                    row.append((None, 0, None)); continue
                x, y = c
            best = min((abs(px - x) + abs(py - y), lab) for (px, py), lab, _ in prim) if prim else (9e9, None)
            n = sum(1 for (px, py), _, _ in prim if abs(px - x) + abs(py - y) <= WALK)
            if ENGINE is None and (st, name) in EXCLUDE:
                n = None                      # not walkable: neither a gap nor counted
            row.append((n, best[0], best[1]))
        rows.append((st, row))
    return rows


def main():
    global ENGINE, FRAME
    if "--streets" in sys.argv or "--engine" in sys.argv:
        import engine_places, subprocess
        if "--streets" in sys.argv:
            streets = json.load(open(sys.argv[sys.argv.index("--streets") + 1]))
        else:   # the engine branch's street graph, straight from git (fetch it first)
            streets = json.loads(subprocess.run(["git", "show", f"origin/{ENGINE_BRANCH}:public/data/streets.json"], cwd=ROOT,
                                                capture_output=True, text=True, check=True).stdout)
        places = {p["id"]: p for p in J("places.json")["places"]}
        ENGINE = engine_places.Places(streets, places)
        o = ENGINE.intersection("W 23rd St & 8th Ave"); n = ENGINE.intersection("W 42nd St & 8th Ave")
        L = ((n[0] - o[0]) ** 2 + (n[1] - o[1]) ** 2) ** 0.5
        v = ((n[0] - o[0]) / L, (n[1] - o[1]) / L)          # uptown
        FRAME = (o, (-v[1], v[0]), v)
        if to_frame(ENGINE.intersection("W 23rd St & 7th Ave"))[0] < 0:   # make crosstown point east
            FRAME = (o, (v[1], -v[0]), v)
    prim, sec, unres = finds()
    rows = grid(prim)
    gaps = [(st, XCOLS[i][0], d) for st, row in rows for i, (n, d, _) in enumerate(row) if n == 0]
    cells = sum(1 for _, row in rows for n, *_ in row if n is not None)
    head = "street  " + " ".join(f"{n:>9}" for n, _ in XCOLS)
    lines = [head]
    for st, row in reversed(rows):
        lines.append(f"{st}-{st+1:<4}" + " ".join(f"{('x' if n is None else '·' if n == 0 else str(n)):>9}" for n, _, _ in row))
    out = "\n".join(lines)
    print(out)
    print(f"\n{len(prim)} finds ({', '.join(f'{k} {sum(1 for *_, kk in prim if kk == k)}' for k in ['side', 'encounter', 'repeatable', 'activity', 'postcard'])}); "
          f"{len(sec)} foreshadow props; {cells} cells, {len(gaps)} gaps (nothing within {WALK} m)")
    rep = [p for p in prim if p[2] == "repeatable"]
    rgaps = sum(1 for n, *_ in (c for _, row in grid(rep) for c in row) if n == 0)
    print(f"repeatable only (what stays after one-offs are cleared): {cells - rgaps}/{cells} cells covered")
    if unres:
        print("unresolved (no fixed spot, e.g. anywhere-in-the-core systems):", ", ".join(sorted({l for l, _ in unres})))
    if "--md" in sys.argv:
        md = ["# Side-content density (block grid)", "", f"Geometry: {'the engine street graph (' + ENGINE_BRANCH + ')' if ENGINE else 'the built-in approximate grid'}.", "",
              f"Generated by `narrative/tools/density.py`. A cell is one block (street pair × avenue block). The number is how many finds "
              f"(side starts, encounters, activities, strangers, postcard spots) are within a two-minute walk ({WALK} m on the grid). "
              "`·` = a gap; `x` = no walkable street (the Penn rail cut). North is up. Reference: GTA V and RDR2 put a stranger, random event or point of interest within a short walk "
              "almost everywhere in their dense areas.", "", "```", out, "```", "",
              f"**{len(prim)} finds; {cells} cells; {len(gaps)} gaps.** Repeatable events alone (after every one-off is done) "
              f"cover {cells - rgaps}/{cells} cells.", ""]
        if gaps:
            md += ["Gaps:", ""] + [f"- {ordinal(st)}–{ordinal(st+1)} St, {c} ({int(d)} m to the nearest find)" for st, c, d in gaps]
        (ROOT / "narrative" / "DENSITY.md").write_text("\n".join(md) + "\n")
    if "--check" in sys.argv and gaps:
        sys.exit(1)


if __name__ == "__main__":
    main()
