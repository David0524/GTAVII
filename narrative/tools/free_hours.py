#!/usr/bin/env python3
"""The hours between two story jobs, as a gift and not a wait (oversight, 30 Dec 2026). Writes content/ui/free_hours.json; --check: in bounds, up to date.
Row: words on the card | place | from-to | what is there (a side job, a room, a dish), checked against the content"""
import json, re, sys
from pathlib import Path
C = Path(__file__).resolve().parents[2] / "content"
OUT = C / "ui" / "free_hours.json"
ROWS = {"mission.night_desk": """
Your own bed, nine floors up. | interior.corwin_9f | 00:00-24:00 | room
Takis is being squeezed. Cash for help. | W 23rd St & 9th Ave | 00:00-05:00 | side:night_owl_special
Two franks and a papaya, Mr. Lucky's. | W 41st St & 8th Ave | 00:00-24:00 | dish:Two franks and a papaya drink
Krause has a lock job. Cash. | interior.krause_hardware | 08:00-19:00 | side:locksmith
The first pretzel of the morning. | W 23rd St & Broadway | 09:00-10:30 | dish:The first pretzel of the morning
Cold noodles at Hanyang House. | W 32nd St & Broadway | 11:30-22:00 | dish:Cold noodles in iced broth
A pool table on Fortieth. Bring money. | interior.corner_pocket | 12:00-03:00 | side:corner_pocket
Red rice, says Mrs. Pruitt. | interior.corwin_lobby | 18:00-21:00 | side:red_rice
"""}
# Comes back when the pot can be eaten from (gameplay, 30 Dec): Rice on your mother's stove. | interior.carmen_apartment | 00:00-24:00 | room
HOW = {
 "when": "The wait card for the story job named here. It must not come up by itself after the end card of the job before: only when the player uses the desk or the bed, or has been more than 40 m away and comes back.",
 "show": "Under the hour, at most three of the rows that are open now, nearest first, never two of the same kind (`kind`: room, side, dish). A side job that is done drops out. If none is open, nothing is shown.",
 "pick": "Choosing a row closes the card and marks its place on the map. Wait and Not now stay as they are.",
 "words": "Instead of '20 hours to kill': 'About 20 hours, all yours.' Under six hours: 'About 5 hours, all yours.'",
}
m = lambda t: int(t[:2]) * 60 + int(t[3:])


def main():
    err, out = [], {}
    rooms = {i["id"]: i.get("hours") or ["00:00", "24:00"] for i in json.loads((C / "interiors.json").read_text())["interiors"]}
    dishes = {d["dish"]: d for d in json.loads((C / "food.json").read_text())["worthCrossingTownFor"]}
    for job, rows in ROWS.items():
        L = out[job] = []
        for r in rows.strip().splitlines():
            text, at, hours, what = [x.strip() for x in r.split(" | ")]
            a, b = hours.split("-"); kind, _, ref = what.partition(":"); e = {"text": text, "at": at, "hours": [a, b], "kind": kind}
            if len(text) > 40: err.append(f"{len(text)} characters: {text}")
            if at.startswith("interior."):
                if at not in rooms: err.append(f"no such room: {at}")
                elif rooms[at] != ["00:00", "24:00"] and rooms[at] != [a, b]: err.append(f"{at} is open {rooms[at]}, the row says {a}-{b}")
            if kind == "side":
                s = json.loads((C / "side" / f"{ref}.json").read_text()); w = (s.get("requires") or {}).get("timeWindow"); e["side"] = s["id"]
                if w and (m(a) < m(w[0]) or m(b) > m(w[1])): err.append(f"{ref} runs {w}, the row says {a}-{b}")
                if s["start"]["at"] != at: err.append(f"{ref} starts at {s['start']['at']}, the row says {at}")
            if kind == "dish" and (ref not in dishes or dishes[ref]["at"] != at or dishes[ref]["hours"] != [a, b]): err.append(f"{ref}: not that place or those hours in food.json")
            L.append(e)
    s = json.dumps({"id": "free_hours", "_note": "Built by narrative/tools/free_hours.py; edit there.", "how": HOW, "before": out}, ensure_ascii=False, indent=1) + "\n"
    if "--check" in sys.argv:
        if not OUT.exists() or OUT.read_text() != s: err.append("out of date")
    elif not err: OUT.write_text(s)
    for e in err: print("ERROR", e)
    print(f"free hours: {sum(map(len, out.values()))} places before {len(out)} job(s); {len(err)} errors"); sys.exit(bool(err))


if __name__ == "__main__":
    main()
