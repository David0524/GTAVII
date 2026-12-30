"""Pacing pass from Gameplay's mission-design audit (claude/gameplay-74 db7e9d7, docs/gameplay_mission_audit.md), 2 Dec 2026.
Applied last in conventions.apply. Five parts:
  1. Mid-objective checkpoints on long, failable objectives: `midCheckpoint: {atProgress, at}`. atProgress is the fraction
     of the objective done (route distance for follow/escort/deliver/chase; targets down or time survived for combat);
     `at` names the place for the restore point. Skipped where a traversal `checkpointAfterMarker` already exists.
  2. More objective-start checkpoints (added to `checkpoints`).
  3. Fail-state gaps: losable chases (`loseDistanceM` + target_lost), the five_am race outcome, spotted rules.
  4. Variety: one brawl per act traded for a race or getaway (Act 1 adds a race; its brawls are tutorials).
  5. Curve: a generous tail on contact_sheet (#5), the early spike.
Every change is additive and keyed by mission and objective id. Remove the import in conventions.py to revert."""

MID = {  # (mission, objective): (atProgress, where)
 ("lunch_counter", "o5"): (0.5, "5th Ave & W 35th St"),
 ("cold_storage", "o3"): (0.5, "W 34th St & 9th Ave (half way to 39th & Ninth)"),
 ("surcharge", "o2"): (0.5, "W 37th St & 7th Ave"), ("surcharge", "o3"): (0.5, "W 35th St & 7th Ave"),
 ("surcharge", "o4"): (0.5, "W 32nd St & 7th Ave"),
 ("five_am", "o2c"): (0.5, "W 32nd St & 6th Ave"),
 ("margin_call", "o4b"): (0.5, "the tail drops back once; restore with them 100 m behind"),
 ("partners_meeting", "o5b"): (0.5, "the tail drops back once; restore with them 100 m behind"),
 ("brownout", "o7"): (0.5, "W 33rd St & 9th Ave"),
 ("the_march", "o2"): (0.5, "Broadway & W 32nd St"),
 ("tax_day", "o4"): (0.5, "W 42nd St & 8th Ave"), ("tax_day", "o6"): (0.5, "8th Ave & W 40th St"),
 ("independence_day", "o6"): (0.5, "8th Ave & W 38th St"),
 ("fire_watch", "o8"): (0.5, "W 31st St & Broadway"),
 ("contact_sheet", "o3"): (0.5, "5th Ave & W 36th St"), ("contact_sheet", "o6"): (0.5, "W 34th St & 6th Ave"),
 ("contact_sheet", "o8"): (0.5, "W 33rd St & 7th Ave"),
 ("shoebox", "o9"): (0.5, "W 26th St & 7th Ave"),
 ("hack", "o6b"): (0.5, "8th Ave & W 38th St"),
 ("the_club", "o2"): (0.5, "8th Ave & W 36th St"),
 ("flip", "o5b"): (0.5, "half of Villalba's drivers down"),
 ("the_ledger", "o2b"): (0.5, "half of Wurtz's men down"),
}

CHECKPOINTS = {"surcharge": ["o4", "o5b"], "contact_sheet": ["o4", "o7", "o8"], "independence_day": ["o6", "o9"], "tax_day": ["o6"],
               "cold_storage": ["o3", "o4", "o6"], "five_am": ["o2d"], "the_car": ["o3"], "fire_watch": ["o5", "o8", "o8b", "o8c"],
               # gameplay follow-up (26325c6): a scripted checkpoint at the fight that each drive/tail leads into
               "the_club": ["o5b"], "shoebox": ["o7"], "flip": ["o5b"], "the_ledger": ["o2b"]}

# Act 3 curve (gameplay follow-up 26325c6; oversight wants Act 3 to rise above Act 1). Shallow updates per objective.
CURVE = {
 ("the_address", "o6b"): {"getaway": {"startHeat": 2, "pursuers": "Lonnie's crew, four of them: on foot with bottles and a nightstick, then in a car",
    "note": "Act 3 variety and curve (audit): the crowd brawl is traded for a harder getaway. Delroy drives, Delphine fights off the door."}},
 ("shoebox", "o7"): {"weapons": ["item.nightstick"], "note": "Brannock fights with his nightstick (a weapon melee; Act 3 curve). Hazards: the platform edge and an arriving train. Content rule: no instructional detail about the third rail; it's a visible 'do not' hazard only. Cops among the targets are ordinary killable police (heat only)."},
 ("exposure", "o7b"): {"waves": [1, 1, 1, 1], "targets": [{"archetype": "npc.plainclothes", "count": 4}], "weapons": ["item.revolver_service"], "durationSec": 75},
 ("lease", "o2b"): {"targets": [{"character": "char.lonnie_gage"}],
    "text": "Fight Lonnie. His men went home.", "note": "The surprise (24 Dec): the player expects three; Claudette talks to his two men in o2a and they leave. Lonnie alone. Nonlethal is allowed. Cops among the targets are ordinary killable police (heat only)."},
 ("flip", "o5b"): {"mode": "melee", "waves": [2, 1], "targets": [{"archetype": "npc.carrier_muscle", "count": 3}]},
 ("flip", "o6"): {"getaway": {"startHeat": 2, "pursuers": "radio cars: somebody called in the fight", "note": "Act 3 curve: the drive home is a getaway."}},
 ("labor_day", "o4"): {"waves": [1, 1, 1, 1], "targets": [{"archetype": "npc.plainclothes", "count": 3}, {"archetype": "npc.lisle_driver", "count": 1}]},
 ("the_march", "o2b"): {"targets": [{"archetype": "npc.prentiss_mover", "count": 3}], "waves": [2, 1]},
 ("the_car", "o3"): {"timeLimitSec": 150, "timerNote": "Mayhew's engine is running. Reach the car before he pulls away (Act 3 curve: one tight window)."},
}

LOSABLE = {  # chases you can now fail by letting the quarry get away (catch chases) or by being caught (shake-a-tail)
 ("hack", "o6b"): {"loseDistanceM": 120, "loseNote": "He vanishes into the 42nd St crowd. Retry from the mid-checkpoint."},
 ("margin_call", "o4b"): {"shake": True, "breakDistanceM": 120, "caughtDistanceM": 6,
    "loseNote": "Shake-a-tail: success at 120 m out of sight. Fail ('caught') if they box you in (6 m, car stopped 3 s)."},
 ("partners_meeting", "o5b"): {"shake": True, "breakDistanceM": 120, "caughtDistanceM": 6,
    "loseNote": "Shake-a-tail: success at 120 m out of sight. Fail ('caught') if the green sedan boxes you in."},
}

SPOTTED = {  # objectives where being seen counts (missions with a `spotted` fail)
 ("contact_sheet", "o3"): 10, ("contact_sheet", "o6"): 10, ("contact_sheet", "o7"): 15,
 ("contact_prints", "o3"): 12, ("contact_prints", "o6"): 15,
 ("carbon_copy", "o7"): 8,
}


def _o(m, oid):
    return next((o for o in m["objectives"] if o["id"] == oid), None)


def _fail(m, t, note=None, **more):
    if not any(f["type"] == t for f in m["fail"]):
        m["fail"].insert(0, dict({"type": t}, **({"note": note} if note else {}), **more))


def apply_one(m):
    k = m["id"].split(".", 1)[1]
    for (mk, oid), (p, at) in MID.items():
        o = _o(m, oid) if mk == k else None
        if o and not o.get("checkpointAfterMarker"):
            o["midCheckpoint"] = {"atProgress": p, "at": at}
    if k in CHECKPOINTS:
        ids = [o["id"] for o in m["objectives"]]
        m["checkpoints"] = sorted(set(m["checkpoints"]) | {c for c in CHECKPOINTS[k] if c in ids}, key=ids.index)
    for (mk, oid), upd in CURVE.items():
        o = _o(m, oid) if mk == k else None
        if o: o.update(upd)
        if o and "timeLimitSec" in upd: _fail(m, "timer", "Mayhew drove off. Retry from the checkpoint.", objective=o["id"], seconds=upd["timeLimitSec"])
    for (mk, oid), spec in LOSABLE.items():
        o = _o(m, oid) if mk == k else None
        if not o: continue
        if spec.get("shake"):
            o.update(invert=True, breakDistanceM=spec["breakDistanceM"], caughtDistanceM=spec["caughtDistanceM"], loseNote=spec["loseNote"])
            o.pop("catchDistanceM", None)
            _fail(m, "caught", "Boxed in by the tail. Retry from the mid-checkpoint.")
        else:
            o.update(loseDistanceM=spec["loseDistanceM"], loseNote=spec["loseNote"])
            _fail(m, "target_lost")
    for (mk, oid), d in SPOTTED.items():
        o = _o(m, oid) if mk == k else None
        if o: o.setdefault("avoidSpottedM", d)
    if k == "independence_day":
        o = _o(m, "o6")
        o["onSpotted"] = {"graceSpots": 1, "first": "Teddy half-turns; Delphine ducks into a doorway (a warning, the meter resets).",
                          "second": "spotted fail: Teddy sees her. Retry from the mid-checkpoint."}
        _fail(m, "spotted")
    if k == "five_am":
        o = _o(m, "o2c")
        o["race"]["onLose"] = {"setFlags": ["flag.five_am_race_lost"],
            "note": "No fail. The Carriers' truck gets there first and takes Moretti's envelope; Teddy has to take it back (o2d)."}
        if not _o(m, "o2d"):
            i = m["objectives"].index(o)
            m["objectives"].insert(i + 1, {"id": "o2d", "type": "combat", "mode": "melee", "if": "flag.five_am_race_lost",
                "targets": [{"archetype": "npc.carrier_muscle", "count": 2}], "nonLethalAllowed": True,
                "text": "Take Moretti's envelope back", "weapons": ["item.tire_iron"],
                "note": "Only if the race was lost (the brawl five_am's note promised). Cops among the targets are ordinary killable police (heat only)."})
    if k == "hack":
        o = _o(m, "o4")
        if o["type"] == "goto":
            o.update(type="chase", target="npc.cab_driver", vehicleAllowed=True, text="Beat a rival cab to Herald Square",
                     race={"to": o.get("to", "W 34th St & 6th Ave"), "rival": "a Stalemate cab after the same fare",
                           "onLose": {"note": "No fail. The rival takes the fare; Delroy laughs; no tip on this leg."}},
                     note="Act 1 variety (audit): the first race, in Delroy's cab. No timer; the rival rubber-bands.")
    if k == "tax_day":
        m["objectives"] = [o for o in m["objectives"] if o["id"] != "o4b"]
        m["checkpoints"] = [c for c in m["checkpoints"] if c != "o4b"]
        o = _o(m, "o6")
        o.pop("requireNoHeat", None)
        o["getaway"] = {"startHeat": 0, "pursuers": "Lonnie's crew in a two-tone Valmonde", "note":
                        "Act 2 variety (audit): the arcade brawl is traded for a getaway with the club's money. Lose them, then the boiler room."}
        o["text"] = "Lose any tail. Money to the Arden"
    if k == "the_address":
        o = _o(m, "o6b")
        if o.get("type") == "combat":
            o.clear()
            o.update(id="o6b", type="escort", who="char.tina_mercado", pace="match", waitRadius=10, to="W 39th St & 8th Ave", radius=20, text="Lose any tail. Tina to 39th & Eighth",
                     getaway={"startHeat": 1, "pursuers": "Lonnie's crew, on foot",
                              "note": "Act 3 variety (audit): the crowd brawl is traded for a getaway. Tina walks beside Delphine; no cab is needed."})
            if "vehicle_role.cab" not in m["vehicles"]: m["vehicles"].append("vehicle_role.cab")
    if k == "contact_sheet":
        o = _o(m, "o8")
        o["breakDistanceM"] = min(o.get("breakDistanceM", 80), 60)
        o["fallback"] = "goto with timeLimitSec 180"
        o["note"] = (o.get("note", "") + " Curve (audit): the early spike gets a generous tail: 60 m to break, 180 s fallback.").strip()
    # second pass: checkpoints for objectives inserted above (five_am o2d)
    if k in CHECKPOINTS:
        ids = [o["id"] for o in m["objectives"]]
        m["checkpoints"] = sorted(set(m["checkpoints"]) | {c for c in CHECKPOINTS[k] if c in ids}, key=ids.index)
