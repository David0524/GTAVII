#!/usr/bin/env python3
"""Side missions: steps that ended where the player already stood, or named the wrong building (oversight, 24 Dec).
  side_steps.py          apply (safe to rerun; run after build_side.py)
  side_steps.py --check  nothing left to apply, and no goto/enter/deliver that is over the moment it begins"""
import json, sys
from pathlib import Path
S = Path(__file__).resolve().parents[2] / "content" / "side"
DROP = {  # the player is already there
 "bryant_brawl": ["o1"], "buyers_banquet": ["o2"], "cart_racket": ["o1"], "chop_list": ["o1"], "coop_thief": ["o1"], "corner_pocket": ["o1"],
 "desk_requests": ["o2"], "ev_cart_fire": ["o1", "o2"], "ev_mugging": ["o1"], "ev_no_radio": ["o1"], "ev_stoop_opera": ["o1"], "fence_wants": ["o1"],
 "high_line": ["o2"], "hydrant_war": ["o1"], "marquee_letters": ["o2"], "monte": ["o1"], "passage_shops": ["o2"], "permit_fight": ["o1"],
 "pigeon_commodore": ["o2"], "platform_dip": ["o1"], "practice_chair": ["o2"], "runaway_rack": ["o1", "o3"], "served": ["o2"], "skip_board": ["o1"], "stuck_elevator": ["o1", "o3"],
 "sully_weekly": ["o1"], "tar_beach": ["o2", "o4"], "telegrams": ["o2"], "three_am_phone": ["o1"], "vendor_tipsters": ["o1"], "vito_again": ["o1"],
 "wanted_1971": ["o2"], "water_tank_radio": ["o1", "o3"]}
SET = {
 ("projectionist", "o5"): {"text": "Lou's house at midnight, Velvet Moon"},
 ("projectionist", "o6"): {"when": {"notFlag": "flag.harold_on_screen"}},
 ("bulldog_scoop", "o3"): {"text": "Stand one, W 36th & 7th", "to": "W 36th St & 7th Ave"},
 ("caption", "o1"): {"text": "Meet the cartoonist, 43rd & Sixth"},
 ("club_ious", "o2"): {"text": "The Penn Station lockers, Eighth Ave"},
 ("ev_cart_fire", "o3"): {"text": "Smother the fire with the umbrella"},
 ("four_pianos", "o2"): {"text": "The walk-up, W 39th & Eighth", "to": "loc.arden_hotel"},
 ("high_line", "o3"): {"text": "Photograph the train on the trestle"},
 ("last_train", "o3"): {"who": "npc.subway_rider"}, ("last_train", "o4"): {"text": "Say goodbye at her train"},
 ("locksmith", "o5"): {"text": "Back to Krause Hardware, 31st & Sixth", "to": "W 31st St & 6th Ave"},
 ("night_rate_stunts", "o3"): {"text": "Hit your mark, W 41st & Ninth", "to": "W 41st St & 9th Ave"},
 ("night_rate_stunts", "o4"): {"place": "W 41st St & 9th Ave"},
 ("numbers_runner", "o5"): {"text": "Slips to Earl's stand, 42nd & Seventh", "to": "loc.poole_shine"},
 ("own_business", "o4"): {"type": "wait", "text": "Go over the first week's books", "seconds": 15, "to": None, "radius": None, "place": "loc.korean_restaurant"},
 ("telegrams", "o5"): {"text": "Back to the office, W 34th St"},
 ("passage_shops", "o3"): {"mode": "melee"},
 ("ring_grate", "o3"): {"text": "Fish out the ring, E 33rd & Madison", "at": "E 33rd St & Madison Ave", "place": None},
 ("ring_grate", "o4"): {"place": "E 33rd St & Madison Ave"},
 ("rizo_147", "o2"): {"text": "Penn Station's platform, 33rd & Eighth"},
 ("runaway_cab", "o2"): {"text": "Drive it to the garage, 33rd & Ninth"},
 ("runaway_cab", "o1"): {"place": "W 31st St & 9th Ave"},
 ("runaway_rack", "o2"): {"text": "Catch the loose rack before Ninth"},
 ("served", "o3"): {"text": "Hand Lasko the envelope, 28th & Madison"},
 ("side_of_beef", "o2"): {"text": "Side of beef to the cooler, 42nd & Ninth", "to": "W 42nd St & 9th Ave"},
 ("side_of_beef", "o3"): {"place": "W 42nd St & 9th Ave"},
 ("skip_board", "o5"): {"text": "Bring the skip in, 41st & Eighth"},
 ("strobe_kit", "o2"): {"text": "Strobe case to the loft, 22nd & Sixth", "to": "W 22nd St & 6th Ave"},
 ("strobe_kit", "o3"): {"place": "W 22nd St & 6th Ave"}, ("strobe_kit", "o4"): {"place": "W 22nd St & 6th Ave"},
 ("tar_beach", "o5"): {"place": "W 35th St & 9th Ave", "room": None},
 ("tin_birds", "o2"): {"text": "Stop the birds, E 32nd & Madison", "to": "E 32nd St & Madison Ave"},
 ("water_tank_radio", "o4"): {"text": "Talk to the man from the water tank", "place": "W 36th St & 9th Ave"}}
def _T(i, text, script, place): return {"id": i, "type": "dialogue", "text": text, "script": script, "place": place}
ADD = {  # a last word for the jobs that stopped without one (24 Dec)
 "numbers_runner": [_T("o6", "Talk to Earl at his stand", "dlg.side_numbers_runner_2", "loc.poole_shine")],
 "photo_night_desk": [_T("o5", "Show the night editor the prints", "dlg.side_ticker_2", "W 26th St & 7th Ave")],
 "telegrams": [_T("o6", "Report to the telegraph clerk", "dlg.side_telegrams_2", "W 34th St & 8th Ave")],
 "own_business": [_T("o5", "Show Mrs. Baek the books", "dlg.side_own_business_3", "loc.korean_restaurant")],
 "club_ious": [_T("o5", "Think of the sixth woman, at the mailbox", "dlg.side_club_ious_2", "W 33rd St & 8th Ave")],
 "club_crisis": [_T("o5", "Talk to Rita at the club table", "dlg.side_club_crisis_3", "loc.penn_south_delphine")],
 "wanted_1971": [_T("o5", "Look at the painted-over wall", "dlg.side_wanted_1971_3", "W 33rd St & 8th Ave")],
 "wrong_bag": [_T("o5", "Give the bowler his shirts", "dlg.enc_wrong_bag_3", "W 22nd St & 9th Ave")],
 "buyers_banquet": [_T("o6", "Talk to Eleni in the ballroom", "dlg.side_buyers_banquet_4", "interior.pennsylvania_ballroom")],
 "projectionist": [{**_T("o7", "Talk to Lou in the Velvet Moon", "dlg.side_projectionist_2", "interior.velvet_moon_auditorium"), "when": {"flag": "flag.harold_on_screen"}}]}
START = {"runaway_cab": "W 31st St & 9th Ave"}

def main():
    check = "--check" in sys.argv; n = 0; err = []
    for f in sorted(S.glob("*.json")):
        d = json.loads(f.read_text()); k = f.stem
        if "objectives" not in d: continue
        before = json.dumps(d)
        gone = [i for i in DROP.get(k, []) if any(o["id"] == i for o in d["objectives"])]
        ids = [o["id"] for o in d["objectives"]]
        d["objectives"] = [o for o in d["objectives"] if o["id"] not in gone]; left = [o["id"] for o in d["objectives"]]
        if gone and "checkpoints" in d:  # a checkpoint on a dropped step moves to the next one kept
            d["checkpoints"] = list(dict.fromkeys(c if c in left else next((i for i in ids[ids.index(c):] if i in left), left[-1]) for c in d["checkpoints"]))
        for o in d["objectives"]:
            for a, b in SET.get((k, o["id"]), {}).items():
                if b is None: o.pop(a, None)
                else: o[a] = b
        for o in ADD.get(k, []):
            if o["id"] not in {x["id"] for x in d["objectives"]}: d["objectives"].append(dict(o))
        if k in START: d["start"]["at"] = START[k]
        if json.dumps(d) != before:
            n += 1
            if check: err.append(f"{k}: not applied")
            else: f.write_text(json.dumps(d, ensure_ascii=False, indent=2) + "\n")
        here = d["start"].get("at") or d["start"].get("marker")
        for o in d["objectives"]:
            t = o.get("to") or o.get("marker") or o.get("at")
            if o["type"] in ("goto", "enter_interior", "deliver") and t and t == here: err.append(f"{k} {o['id']}: over at once ({t})")
            if o["type"] in ("chase", "follow", "escort", "herd", "enter_vehicle"): here = o.get("to")
            else: here = t or (o.get("place") if o.get("place") != "here" else None) or here
            if len(o["text"]) > 40: err.append(f"{k} {o['id']}: text over 40")
    t = S.parent / "triggers" / "enc_runaway_cab.json"; d = json.loads(t.read_text())  # fires where the cab starts to roll
    if d["volume"]["at"] != START["runaway_cab"]:
        if check: err.append("enc_runaway_cab: not applied")
        else: d["volume"]["at"] = START["runaway_cab"]; t.write_text(json.dumps(d, ensure_ascii=False, indent=2) + "\n")
    print(*err, sep="\n"); print(f"side steps: {n} pieces changed; {len(err)} errors"); sys.exit(bool(err))
main()
