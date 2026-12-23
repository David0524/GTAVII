#!/usr/bin/env python3
"""Bark-draw simulator (oversight, 3 Dec: "grow the bark pools so no line repeats within ~10 minutes of normal play").

  python3 narrative/tools/barksim.py            # report -> narrative/BARKSIM.md
  python3 narrative/tools/barksim.py --check    # exit 1 if any ambient pool repeats within 10 min under shuffle-bag

What it models (engine branch claude/tenderloin-74-engine-qi54lt, read 3 Dec):
- src/sim/memory.ts: a ped in walk/loiter/queue state within 3.5 m of the player gets ONE roll, then a 45 s cooldown.
  Neutral rep: player speed > 4 m/s and 25% -> player_running; else 8% -> greet; most say nothing.
- src/audio/world/crowdReactions.ts: a player bump -> `collision` line from the ped's pool (1 s gap); greets are
  heard within 20 m, one line per 4 s at most (shared gap).
- src/sim/archetypes.ts: spawn weight = density(day|night) x (1 inside the schedule area, 0.15 outside; an area the
  resolver can't parse counts as "anywhere"). Areas resolve as named districts or "Ave & St" intersections (+-100 m).
- src/audio/dialogue/dialogue.ts barkFrom: today a uniform random line from the context. We also score a
  shuffle-bag (no line twice until the bag empties; never the last line first after a reshuffle).

Assumptions (stated, tunable below): normal on-foot play = 10 minutes in one neighbourhood, sprinting 30% of the time;
peds passing within 3.5 m per minute walking (busier blocks higher); sprinting meets 2.5x as many peds and bumps
~2 per minute. Ambient: one line every 1.5-3 min (sim fa968fd8), scored as idle by day and night at night (rain/heat/brownout\nare rarer subsets). Memory contexts (greet_known, antagonize, fear, complain) depend on reputation and are not drawn here.
Standard library only. Narrative-team tooling."""
import json, random, re, sys
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
C = ROOT / "content"
RUNS, MINUTES = 1500, 10
SPRINT_SHARE, SPRINT_MULT, BUMPS_RUN, BUMPS_WALK = 0.30, 2.5, 2.0, 0.15
GREET_P, RUN_P, AUDIO_GAP = 0.08, 0.25, 4.0

# metres: avenues west->east, streets south->north (80 m a block)
AVE = {"12th": -560, "11th": -280, "10th": 0, "9th": 280, "8th": 560, "7th": 840, "6th": 1120, "5th": 1400,
       "madison": 1530, "vanderbilt": 1600, "park": 1660, "park avenue south": 1660, "lexington": 1790, "3rd": 1920}
def stz(n): return (n - 14) * 80
# engine DISTRICTS (src/sim/archetypes.ts) plus the two keys asked of engine on 3 Dec (hell's kitchen, broadway wholesale)
DIST = {"garment district": ("9th", "6th", 34, 42), "flower district": ("7th", "6th", 26, 29), "fur district": ("8th", "7th", 27, 30),
        "herald square": ("7th", "5th", 33, 36), "times square": ("8th", "6th", 41, 44), "42nd street": ("8th", "5th", 41, 43),
        "eighth avenue strip": ("9th", "7th", 38, 44), "madison square": ("6th", "madison", 22, 26), "flatiron": ("6th", "park avenue south", 19, 26),
        "penn station": ("8th", "7th", 31, 33), "chelsea": ("9th", "7th", 19, 29), "koreatown": ("6th", "5th", 31, 33),
        "bryant park": ("6th", "5th", 40, 42), "murray hill": ("madison", "3rd", 34, 42), "tenderloin": ("7th", "5th", 23, 42),
        "grand central": ("vanderbilt", "lexington", 41, 45),
        "hell's kitchen": ("10th", "8th", 34, 44), "broadway wholesale": ("6th", "5th", 24, 31)}
ENGINE_KNOWS = set(DIST) - {"hell's kitchen", "broadway wholesale"}


def box(area, engine_today=False):
    """Area string -> (x0, x1, z0, z1) or None (= anywhere), mirroring AreaResolver.resolve."""
    if not area: return None
    k = area.strip().lower()
    if k in DIST:
        if engine_today and k not in ENGINE_KNOWS: return None
        w, e, s, n = DIST[k]; return (AVE[w], AVE[e], stz(s), stz(n))
    parts = [p.strip().lower() for p in area.split("&")]
    if len(parts) == 2:
        x = z = None
        for p in parts:
            m = re.match(r"^(\d+(?:st|nd|rd|th)|madison|park|lexington|vanderbilt) ave(?:nue)?$", p)
            if m: x = AVE.get(m.group(1))
            m = re.match(r"^(?:w|e|west|east)\.? (\d+)", p)
            if m: z = stz(int(m.group(1)))
        if x is not None and z is not None: return (x - 100, x + 100, z - 100, z + 100)
    return None


# where the player walks: neighbourhood -> (box, peds within 3.5 m per minute walking, day/night)
HOODS = {
    "Garment District": (("8th", "6th", 35, 40), {"day": 22, "night": 6}),
    "the Deuce": (("8th", "7th", 41, 43), {"day": 22, "night": 22}),
    "Hell's Kitchen": (("10th", "8th", 35, 44), {"day": 12, "night": 8}),
    "Chelsea": (("9th", "7th", 22, 29), {"day": 12, "night": 7}),
    "Herald Square": (("7th", "5th", 33, 36), {"day": 26, "night": 9}),
    "Madison Square": (("6th", "madison", 22, 26), {"day": 16, "night": 6}),
}


def archetypes(engine_today=False):
    out = []
    for f in sorted((C / "npc_archetypes").glob("*.json")):
        a = json.loads(f.read_text())
        # drivers stay in their vehicles and critters don't talk: memory.ts only rolls walk/loiter/vendor/queue peds
        if not a.get("barks") or a.get("scripted") or a.get("behaviour") in ("driver", "critter"): continue
        rows = [box(s.get("area"), engine_today) for s in a.get("schedule", [])]
        out.append((a["id"], a["barks"], a.get("density", {}), rows))
    return out


def weights(arch, x, z, tod):
    w = []
    for aid, pool, dens, rows in arch:
        d = dens.get(tod, 0.5 if tod == "day" else 0.2)
        if not d: continue
        best = 1.0 if not rows else max((1.0 if b is None or (min(b[0], b[1]) <= x <= max(b[0], b[1]) and b[2] <= z <= b[3]) else 0.15) for b in rows)
        w.append((aid, pool, d * best))
    return w


def pools():
    P = {}
    for f in (C / "barks").glob("*.json"):
        d = json.loads(f.read_text()); P[d["id"]] = d
    return P


class Bag:
    def __init__(self, n, rng): self.n, self.rng, self.left, self.last = n, rng, [], None
    def draw(self):
        if not self.left:
            self.left = list(range(self.n)); self.rng.shuffle(self.left)
            if self.n > 1 and self.left[-1] == self.last: self.left[0], self.left[-1] = self.left[-1], self.left[0]
        self.last = self.left.pop(); return self.last


def simulate(hood, tod, arch, P, rng):
    (w_, e_, s_, n_), rate = HOODS[hood]
    x0, x1, z0, z1 = AVE[w_], AVE[e_], stz(s_), stz(n_)
    events, t = [], 0.0
    # pre-sample weight tables at a few points in the neighbourhood
    tables = [weights(arch, rng.uniform(min(x0, x1), max(x0, x1)), rng.uniform(z0, z1), tod) for _ in range(6)]
    base = rate[tod] / 60.0
    while t < MINUTES * 60:
        sprint = rng.random() < SPRINT_SHARE
        seg = 15.0  # play in 15 s stretches of walking or sprinting
        enc = base * (SPRINT_MULT if sprint else 1) ; bumps = (BUMPS_RUN if sprint else BUMPS_WALK) / 60.0
        tab = rng.choice(tables); tot = sum(w for _, _, w in tab)
        for kind, r in (("enc", enc), ("bump", bumps)):
            tt = t + rng.expovariate(r) if r else t + seg + 1
            while tt < t + seg:
                q = rng.random() * tot
                for aid, pool, w in tab:
                    q -= w
                    if q <= 0: break
                if kind == "bump": events.append((tt, pool, "collision", True))
                elif sprint and rng.random() < RUN_P: events.append((tt, pool, "player_running", False))
                elif not sprint and rng.random() < GREET_P: events.append((tt, pool, "greet", False))
                tt += rng.expovariate(r)
        t += seg
    # ambient lines (sim fa968fd8): every 1.5-3 min a ped within 12 m speaks; brownout > rain > heat > night > idle
    ta = rng.uniform(90, 180)
    while ta < MINUTES * 60:
        tab = rng.choice(tables); tot = sum(w for _, _, w in tab); q = rng.random() * tot
        for aid, pool, w in tab:
            q -= w
            if q <= 0: break
        events.append((ta, pool, "night" if tod == "night" else "idle", False)); ta += rng.uniform(90, 180)
    events.sort()
    heard, last = [], -99.0
    for tt, pool, ctx, bump in events:
        if tt - last < (1.0 if bump else AUDIO_GAP): continue
        if not [l for l in P.get(pool, {}).get("lines", []) if l["context"] == ctx]: continue
        heard.append((pool, ctx)); last = tt
    return heard


def run():
    P, arch, rng = pools(), archetypes(), random.Random(1974)
    res = {}  # (hood, tod) -> {(pool, ctx): [draw counts]}, plus repeat stats
    for hood in HOODS:
        for tod in ("day", "night"):
            counts = defaultdict(list); rep_u = Counter(); rep_b = Counter(); keys = set()
            for _ in range(RUNS):
                heard = simulate(hood, tod, arch, P, rng)
                c = Counter(heard)
                keys |= set(c)
                for (pool, ctx), k in c.items():
                    n = sum(1 for l in P[pool]["lines"] if l["context"] == ctx)
                    seen = set(); hit = False
                    for _ in range(k):
                        i = rng.randrange(n)
                        if i in seen: hit = True
                        seen.add(i)
                    rep_u[(pool, ctx)] += hit
                    bag = Bag(n, rng); seen = set(); hitb = False
                    for _ in range(k):
                        i = bag.draw()
                        if i in seen: hitb = True
                        seen.add(i)
                    rep_b[(pool, ctx)] += hitb
                for kk in keys: counts[kk].append(c.get(kk, 0))
            for kk in keys: counts[kk] += [0] * (RUNS - len(counts[kk]))
            res[(hood, tod)] = {kk: (sorted(v), rep_u[kk] / RUNS, rep_b[kk] / RUNS) for kk, v in counts.items()}
    return P, res


def pct(v, p): return v[min(len(v) - 1, int(p * len(v)))]


# Overheard exchanges (overhear triggers): the same exchange must not replay within earshot more often than every
# 20 real minutes (oversight 2026-12-09). Clock: one game day = 48 real minutes by default (src/world/Clock.ts), so
# 30 game minutes per real minute; cooldownMin is in game minutes.
DAY_REAL_MIN, MIN_REPEAT_REAL = 48, 20


def ave_x(name, n):
    k = name.lower().replace(" ave", "").replace(" avenue", "").strip()
    if k == "broadway": return 1400 - 28 * (n - 23)
    return AVE.get(k)


def place_xz(at):
    n = re.search(r"\b[WE] (\d+)(?:st|nd|rd|th) St\b", at)
    a = [p.strip() for p in at.split("&") if not re.search(r"\bSt\b", p)]
    if not n or not a: return None
    x = ave_x(a[0], int(n.group(1)))
    return None if x is None else (x, stz(int(n.group(1))))


def window(t):
    a, b = (int(x[:2]) * 60 + int(x[3:]) for x in t)
    return (b - a) % 1440 or 1440


def overheard():
    rate = 1440 / DAY_REAL_MIN; rows = []
    for f in sorted((C / "triggers").glob("*.json")):
        t = json.loads(f.read_text())
        for d in t.get("do", []):
            if d.get("type") != "overhear" or t.get("once"): continue
            w = window(t["when"]["time"]) if t.get("when", {}).get("time") else 1440
            cd = t.get("cooldownMin", 0)
            gap = cd if w >= cd else max(cd, 1440 - w)
            rows.append((gap / rate, t["id"], d["at"], cd, w, t["when"].get("time"), d.get("radius", 12)))
    rows.sort()
    pos = {r[1]: place_xz(r[2]) for r in rows}
    # densest earshot: other repeatable exchanges whose volumes touch this one's, live at the same hour
    def live(r, h): 
        tm = r[5]
        if not tm: return True
        a = int(tm[0][:2]) * 60 + int(tm[0][3:]); return (h - a) % 1440 < r[4]
    dense = []
    for r in rows:
        if not pos[r[1]]: continue
        for h in range(0, 1440, 30):
            if not live(r, h): continue
            near = [q[1] for q in rows if q is not r and pos[q[1]] and live(q, h) and
                    ((pos[q[1]][0] - pos[r[1]][0]) ** 2 + (pos[q[1]][1] - pos[r[1]][1]) ** 2) ** .5 <= r[6] + q[6]]
            dense.append((len(near), r[1], h, near))
    dense.sort(reverse=True)
    return rows, dense, [r for r in rows if r[0] < MIN_REPEAT_REAL], [r[1] for r in rows if not pos[r[1]]]


def main():
    P, res = run()
    need = defaultdict(int); bad = []
    L = ["# Bark-draw simulation (generated by narrative/tools/barksim.py; don't edit)", "",
         f"{RUNS} runs x {MINUTES} min on foot per neighbourhood and time of day; sprinting {int(SPRINT_SHARE*100)}% of the time. "
         "Rules mirror engine memory.ts / crowdReactions.ts / archetypes.ts (see the tool header).",
         "", "`draws` = lines of that pool+context heard in 10 min (median / 95th pct). `lines` = pool size for the context. "
         "`repeat` = chance some line plays twice inside the 10 min: uniform pick (engine today) / shuffle-bag.", ""]
    for (hood, tod), d in res.items():
        L += [f"## {hood}, {tod}", "", "| pool · context | lines | draws p50/p95 | repeat uniform | repeat bag |", "|---|---|---|---|---|"]
        for (pool, ctx), (v, ru, rb) in sorted(d.items(), key=lambda kv: -pct(kv[1][0], .95)):
            n = sum(1 for l in P[pool]["lines"] if l["context"] == ctx); p95 = pct(v, .95)
            if p95 == 0: continue
            need[(pool, ctx)] = max(need[(pool, ctx)], p95)
            L.append(f"| {pool} · {ctx} | {n} | {pct(v, .5)}/{p95} | {ru:.0%} | {rb:.0%} |")
            if rb > 0.05: bad.append(f"{hood} {tod}: {pool}·{ctx} {n} lines, p95 {p95} draws, bag repeat {rb:.0%}")
        L.append("")
    L += ["## Lines needed per pool and context (shuffle-bag, 95th percentile of the busiest neighbourhood)", ""]
    for (pool, ctx), k in sorted(need.items()):
        n = sum(1 for l in P[pool]["lines"] if l["context"] == ctx)
        L.append(f"- {pool} · {ctx}: have {n}, need {k}" + ("" if n >= k else "  **SHORT**"))
    L += ["", f"Pools/contexts repeating >5% within 10 min under shuffle-bag: {len(bad)}", *[f"- {b}" for b in bad], ""]
    rows, dense, fast, unplaced = overheard()
    L += ["## Overheard exchanges: worst-case repeat within earshot", "",
          f"{len(rows)} repeatable overhear triggers. Clock {DAY_REAL_MIN} real min per game day. Repeat = the soonest the same "
          f"exchange can replay at the same spot (cooldown, or the gap to its next daily window if that is longer). Bar: {MIN_REPEAT_REAL} real min.", "",
          "| trigger | at | cooldown (game min) | window (game min) | soonest repeat (real min) |", "|---|---|---|---|---|"]
    L += [f"| {r[1]} | {r[2]} | {r[3]} | {r[4]} | {r[0]:.0f} |" for r in rows]
    top = dense[0] if dense else (0, "-", 0, [])
    L += ["", f"Worst case: {rows[0][1]} can replay after {rows[0][0]:.0f} real min." if rows else "",
          f"Densest earshot: {top[1]} at {top[2]//60:02d}:{top[2]%60:02d} overlaps {top[0]} other live exchange(s) {top[3]}.",
          f"Below the {MIN_REPEAT_REAL}-min bar: {len(fast)}" + "".join(f"\n- {r[1]} ({r[0]:.0f} min)" for r in fast),
          f"Unplaced (couldn't read the intersection): {unplaced}", ""]
    if "--check" not in sys.argv:
        (ROOT / "narrative" / "BARKSIM.md").write_text("\n".join(L))
    if rows: print(f"overheard: {len(rows)} repeatable; worst repeat {rows[0][0]:.0f} real min ({rows[0][1]}); "
                   f"densest earshot overlap {top[0]}; {len(fast)} below {MIN_REPEAT_REAL} min; {len(unplaced)} unplaced")
    print("\n".join(L[-(len(bad) + 2):]))
    short = [(p, c, k) for (p, c), k in need.items() if sum(1 for l in P[p]["lines"] if l["context"] == c) < k]
    print(f"barksim: {len(need)} pool·contexts drawn; {len(short)} short for a bag; {len(bad)} repeat >5% under bag")
    if "--check" in sys.argv and (bad or fast): sys.exit(1)


if __name__ == "__main__":
    main()
