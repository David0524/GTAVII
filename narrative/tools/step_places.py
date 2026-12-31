#!/usr/bin/env python3
"""Write `place` on every step that has no marker, to or at: main missions, side pieces and repeatable activities.

place is an `interior.` id, a `loc.` id, a street corner, a {pool} name in an activity, or "here": wherever the player is
when the step begins, on purpose (a fight at the end of a chase, a phone call in the street). `room` names a room or floor area
inside the interior. Main-story dialogue takes its place from scene_staging. Everything else follows from the last step that named one,
unless OVER says otherwise. A street event (side_ev_) can start on any of several corners, so its steps are "here".
    python3 narrative/tools/step_places.py            write
    python3 narrative/tools/step_places.py --check    fail on a missing, unknown or stale place
"""
import json
import re
import sys
from pathlib import Path

C = Path(__file__).resolve().parents[2] / "content"
MOVES = {"chase", "evade", "follow", "escort", "herd", "enter_vehicle"}   # these end wherever the other party goes
H = "here"
M = {   # main missions; M29's hand-over plays in whichever room the branch step before it entered
    "the_ledger": {"o4": H}, "five_am": {"o2d": "W 38th St & 6th Ave"},
    "brownout": {"o2": "7th Ave & W 33rd St"}, "cold_storage": {"o2": "loc.varelas_loft"}, "labor_day": {"o1": "W 30th St & 7th Ave"},
    "margin_call": {"o4b": "loc.kallis_furs"}, "partners_meeting": {"o5b": "loc.steakhouse"}, "shoebox": {"o6": "interior.passage_33rd", "o7": "interior.penn_ind_platform"},
}
S = {"tar_beach": {"o5": "W 35th St & 9th Ave"},    # side pieces: the room behind the door, not the corner outside it
    "brownout_relief": {"o1": H}, "bulldog_scoop": {"o1": "W 34th St & 7th Ave", "o2": "W 34th St & 7th Ave", "o6": "interior.ticker_bureau"},
    "buyers_banquet": dict.fromkeys(("o3", "o4", "o5"), "interior.pennsylvania_ballroom"), "caption": {"o4": "W 43rd St & 6th Ave"},
    "cardiac_fare": {"o4": "interior.pennington_er"}, "chop_list": dict.fromkeys(("o2", "o6"), "interior.dukes_garage"),
    "club_crisis": {"o1": "loc.arden_hotel"}, "corner_pocket": dict.fromkeys(("o2", "o3", "o4"), "interior.corner_pocket"),
    "desk_requests": {"o1": "interior.corwin_lobby", "o4": ("interior.corwin_floor11", "floor11_corridor")},
    "fence_wants": dict.fromkeys(("o2", "o5"), "interior.marty_back_room"), "fire_escape_gardens": {"o5": "loc.moretti_flowers"},
    "hack_license": {"o5": "loc.lawyer_office"}, "garment_rush": {"o1": "W 37th St & 7th Ave"}, "marquee_letters": {"o4": "interior.velvet_moon_lobby"},
    "otb_tips": dict.fromkeys(("o3", "o4", "o5"), "interior.teletrack"), "permit_fight": dict.fromkeys(("o4", "o6"), "W 34th St & 6th Ave"),
    "pigeon_bands": {"o5": "interior.pigeon_roof"}, "platform_dip": dict.fromkeys(("o2", "o4"), "interior.penn_ind_platform"),
    "practice_chair": dict.fromkeys(("o3", "o3b", "o4"), "interior.moss_barbers"), "projectionist": {"o5": "interior.velvet_moon_auditorium"},
    "skip_board": {"o2": "interior.abend_bail", "o4": "interior.corner_pocket", "o5": "W 41st St & 8th Ave"}, "stuck_elevator": dict.fromkeys(("o2", "o4", "o5"), "interior.fifth_ave_tower"),
    "the_lost_husband": dict.fromkeys(("o4", "o6"), "interior.velvet_moon_auditorium"),
    "october_reunion": {"o1": "interior.corwin_lobby", "o1s": "loc.corwin_hotel", "o2": "here", "o3": "here"},
    "october_envelope": {"o1": "interior.beauty_shop", "o1n": "interior.arden_lobby", "o3": "here"},
    "october_desk": {"o1": "interior.varelas_office", "o1s": "interior.varelas_office", "o3": "interior.corwin_lobby", "o3s": "loc.corwin_hotel", "o4s": "here"},
    "wanted_1971": dict.fromkeys(("o1", "o3"), "interior.station_house_desk"),
}
OVER = {(f"mission.{k}", o): p for k, v in M.items() for o, p in v.items()}
OVER |= {(f"mission.side_{k}", o): p for k, v in S.items() for o, p in v.items()}
OVER["activity.postcards", "o1"] = "{landmark}"
# the part of a building a step is in: interiors' own cell names
ROOM = {("mission.night_desk", "o4"): "room_1112", ("mission.night_desk", "o4b"): "floor11_corridor", ("mission.night_desk", "o4c"): "floor11_corridor",
        ("mission.rewiring", "o5"): "room_1112", ("mission.partners_meeting", "o3"): "interior.lisle_conference",
        ("mission.partners_meeting", "o4"): "lisle_reception", ("mission.carbon_copy", "o8"): "interior.lisle_records",
        ("mission.carbon_copy", "o8b"): "lisle_private_office",
        ("mission.tax_day", "o7"): "arden_trunk_room", ("mission.margin_call", "o8"): "lisle_private_office", ("mission.shoebox", "o2"): "arden_trunk_room", ("mission.shoebox", "o10"): "back", ("mission.lease", "o4"): "back", ("mission.lease", "o5"): "back", ("mission.the_ledger", "o3d"): "corwin_boiler_room", ("mission.side_four_pianos", "o5"): "arden_trunk_room"}


FREE = {("mission.the_ledger", "o4")}   # plays wherever he was left; missions 3 want no place on it


def own(o):
    return o.get("marker") or o.get("to") or o.get("at")


def places(pid, start, steps, staged):
    """step id -> (place, room) for each step that names no target of its own."""
    out, cur = {}, own(start or {})
    for o in steps:
        room = ROOM.get((pid, o["id"]))
        if own(o):
            cur = own(o)
            if room:
                out[o["id"]] = (None, room)
            continue
        p = OVER.get((pid, o["id"])) or staged.get((pid, o["id"])) or (None if "side_ev_" in pid else cur) or H
        if isinstance(p, tuple):
            p, room = p
        out[o["id"]] = (None if (pid, o["id"]) in FREE else p, room)
        cur = H if o["type"] in MOVES else p
    return out


def pieces():
    for d in ("missions", "side"):
        for f in sorted((C / d).glob("*.json")):
            m = json.loads(f.read_text())
            if "objectives" in m:
                yield f, m, m["id"], m.get("start"), m["objectives"]
    f = C / "activities.json"
    d = json.loads(f.read_text())
    for a in d["activities"]:
        yield f, d, a["id"], a.get("start"), a["loop"]


def build():
    """(errors, steps placed, files with every place written)"""
    staged = {(r["mission"], r["objective"]): r.get("place", "by branch") for r in json.loads((C / "scene_staging.json").read_text())["scenes"]}
    known = {i["id"] for i in json.loads((C / "interiors.json").read_text())["interiors"]} | {p["id"] for p in json.loads((C / "places.json").read_text())["places"]}
    errs, n, docs = [], 0, {}
    for f, doc, pid, start, steps in pieces():
        if f in docs:
            doc = docs[f]
            steps = next(a["loop"] for a in doc["activities"] if a["id"] == pid)
        docs[f] = doc
        want = places(pid, start, steps, staged)
        for o in steps:
            p, room = want.get(o["id"], (None, None))
            if (o.get("place"), o.get("room")) != (p, room):
                errs.append(f"{pid} {o['id']}: place is {o.get('place')!r}/{o.get('room')!r}, should be {p!r}/{room!r}")
            for k, v in (("place", p), ("room", room)):
                if v:
                    o[k] = v   # a key that is there keeps its place in the file
                else:
                    o.pop(k, None)
            n += p is not None
            if o["type"] in ("enter_interior", "switch_to", "goto", "deliver") and not own(o):
                errs.append(f"{pid} {o['id']}: a {o['type']} step must name its own target")
            if p and re.match(r"(interior|loc)\.", p) and p not in known:
                errs.append(f"{pid} {o['id']}: unknown place {p}")
    return errs, n, docs


def main():
    errs, n, docs = build()
    if "--check" in sys.argv:
        for e in errs:
            print("ERROR", e)
        print(n, "steps placed;", len(errs), "errors")
        sys.exit(bool(errs))
    for f, d in docs.items():
        if json.loads(f.read_text()) != d:   # leave a file alone when nothing in it moves
            f.write_text(json.dumps(d, ensure_ascii=False, indent=2) + "\n")
    print(n, "steps placed")


if __name__ == "__main__":
    main()
