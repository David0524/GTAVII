#!/usr/bin/env python3
"""Ten minutes at one corner (oversight, 24 Dec 2026): does any passer-by line repeat at W 23rd St & Fifth Ave, by hour,
weather and what the player just did?

  python3 narrative/tools/cornersim.py [--check]    # --check: exit 1 if a state repeats in more than 5% of runs

Encounter rates, area weights and the shuffle bag come from barksim.py. Two differences: archetypes are filtered by the real
hour (their schedule), and every line is compared by TEXT, so the same words in two pools count as a repeat.
States: weather replaces the ambient line (memory.ts: brownout > rain > heat > night > idle). After the player did something
(wanted, bruised, sharp, bad_driving) the 8% who would greet use that context instead; that share is an ASSUMPTION,
because sim does not draw those four contexts yet (gameplay hands it the look: setPlayerLook).
disliked = the block's reputation is -3 or worse: memory.ts then has EVERY passer-by speak (complain or fear), about 100 lines in
ten minutes; no pool can cover that, so it is run here at the same 8%, the rate asked of sim on 24 Dec. sharp and bruised are run for the full ten minutes, the worst case."""
import json, random, sys
from collections import Counter, defaultdict
import barksim as b

X, Z = b.AVE["5th"], b.stz(23)
RUNS = 1500
HOURS = {"morning 8:30": 510, "noon 12:30": 750, "evening 18:30": 1110, "night 23:00": 1380, "late 3:00": 180}
AFTER = ("wanted", "bruised", "sharp", "bad_driving", "disliked")
mins = lambda s: int(s[:2]) * 60 + int(s[3:])


def on(row, t):
    a, z = mins(row["from"]) % 1440, mins(row["to"])
    return z - a >= 1440 or (a <= t < z if a < z else t >= a or t < z % 1440)


def crowd(t, weather):
    out = []
    for f in sorted((b.C / "npc_archetypes").glob("*.json")):
        a = json.loads(f.read_text())
        if not a.get("barks") or a.get("scripted") or a.get("behaviour") in ("driver", "critter"): continue
        if (a["id"] == "npc.rain_pedestrian") and weather != "rain": continue
        if a["id"] == "npc.holiday_stroller": continue
        night = t >= 1260 or t < 360
        d = a.get("density", {}).get("night" if night else "day", 0.3)
        w = 0
        for r in a.get("schedule") or [{"from": "00:00", "to": "24:00", "area": ""}]:
            if not on(r, t): continue
            bx = b.box(r.get("area"))
            w = max(w, 1.0 if bx is None or (bx[0] <= X <= bx[1] and bx[2] <= Z <= bx[3]) else 0.15)
        if d * w: out.append((a["barks"], d * w))
    return out


def run(t, weather, after, P, rng):
    tab = crowd(t, weather); pools = [p for p, _ in tab]; ws = [w for _, w in tab]
    if not pools: return None
    rate = b.HOODS["Madison Square"][1]["night" if t >= 1260 or t < 360 else "day"] / 60
    amb = weather if weather in ("rain", "heat", "brownout") else "night" if t >= 1320 or t < 300 else "idle"
    rep, need, heard_n, worst = 0, defaultdict(list), [], Counter()
    for _ in range(RUNS):
        ev, s = [], 0.0
        while s < 600:
            fast = rng.random() < b.SPRINT_SHARE
            for kind, r in (("enc", rate * (b.SPRINT_MULT if fast else 1)), ("collision", (b.BUMPS_RUN if fast else b.BUMPS_WALK) / 60)):
                u = s + rng.expovariate(r)
                while u < s + 15:
                    if kind == "collision": ev.append((u, "collision"))
                    elif fast and rng.random() < b.RUN_P: ev.append((u, "player_running"))
                    elif not fast and rng.random() < b.GREET_P: ev.append((u, rng.choice(("complain", "fear")) if after == "disliked" else after or "greet"))
                    u += rng.expovariate(r)
            s += 15
        u = rng.uniform(90, 180)
        while u < 600: ev.append((u, amb)); u += rng.uniform(90, 180)
        bags, seen, last, hit, n, c = {}, set(), -99, False, 0, Counter()
        for u, ctx in sorted(ev):
            if u - last < (1 if ctx == "collision" else b.AUDIO_GAP): continue
            pool = rng.choices(pools, ws)[0]
            ls = [l["text"] for l in P[pool]["lines"] if l["context"] == ctx]
            if not ls: continue
            bag = bags.setdefault((pool, ctx), b.Bag(len(ls), rng)); txt = ls[bag.draw()]
            last = u; n += 1; c[(pool, ctx)] += 1
            if txt in seen: hit = True; worst[(pool, ctx)] += 1
            seen.add(txt)
        rep += hit; heard_n.append(n)
        for k, v in c.items(): need[k].append(v)
    short = {k: (sorted(v + [0] * (RUNS - len(v)))[int(.99 * RUNS)], sum(l["context"] == k[1] for l in P[k[0]]["lines"])) for k, v in need.items()}
    return rep / RUNS, sum(heard_n) / RUNS, {k: v for k, v in short.items() if v[0] > v[1]}, dict(tab)


def main():
    P, rng, bad, gaps = b.pools(), random.Random(1974), 0, {}
    for hn, t in HOURS.items():
        day = 600 < t < 1200
        for weather in ["clear", "rain", "brownout"] + (["heat"] if day else []):
            for after in (None,) + (AFTER if weather == "clear" else ()):
                r = run(t, weather, after, P, rng)
                flag = r[0] > .05; bad += flag
                for k, (n, have) in r[2].items(): gaps[k] = max(gaps.get(k, (0, 0)), (n, have))
                print(f"{hn:14} {weather:9} {after or '-':12} lines {r[1]:4.1f}  repeat {r[0]:6.1%} {'<<' if flag else ''}")
    print("\npools short at the 99th percentile (needed, have):")
    for k, v in sorted(gaps.items(), key=lambda q: q[1][1] - q[1][0]): print("  ", *k, v)
    print(f"cornersim: {bad} states over 5%")
    return bad


if __name__ == "__main__":
    n = main(); sys.exit(bool(n) and "--check" in sys.argv)
