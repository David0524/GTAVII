"""Mission variety pass (oversight approval 2 Dec 2026; see narrative/MISSION_VARIETY.md). Applied in conventions.apply
before essentials and fails are derived, so it is one clean, revertible layer: delete this module's call to revert.
Fixes: M7 comedy dinner (firefight cut), M10 dawn truck race (melee cut), M18 brownout getaway, M19 shaft climb
(melee cut), M25 quiet (firefight cut), M30 quiet resolution (defend cut). Gated variants (kept as data, the current
combat version stays live as the fallback until gameplay ships the verb): M15 disguise, M20 stealth."""
import copy

MOBILE_TV = ("One context button (climb/vault), auto-aligned. No precise timing. A missed grab catches the next rung "
             "or landing (never instant death).")


def _drop(m, ids):
    m["objectives"] = [o for o in m["objectives"] if o["id"] not in ids]


def _insert_after(m, after, objs):
    i = next(i for i, o in enumerate(m["objectives"]) if o["id"] == after)
    m["objectives"][i + 1:i + 1] = objs


def apply_one(m):
    mid = m["id"]
    if mid == "mission.yes":
        _drop(m, {"o9"})
        _insert_after(m, "o2", [{"id": "o2b", "type": "dialogue", "script": "dlg.m07_dinner_sideways", "text": "Go up to Ma's apartment for dinner",
                                 "note": "Comedy beat: a set-up, a burnt roast, cousins in fur in July. Then the serious talk (o3)."}])
        m["checkpoints"] = ["o2", "o4", "o6"]; m["durationMin"] = 14
        m["variety"] = "Comedy mission (firefight cut, 2 Dec). The revolver gift stays; its first use moves to M8+ free roam."
    elif mid == "mission.five_am":
        _drop(m, {"o2b"})
        _insert_after(m, "o2", [{"id": "o2c", "type": "chase", "target": "npc.flower_truck_driver", "vehicleAllowed": True,
                                 "race": {"to": "W 28th St & 6th Ave", "rival": "the Carriers' truck"}, "text": "Race the Carriers to Moretti's, W 28th",
                                 "note": "Dawn race through the Flower District in Moretti's van; one-ways and loading docks. No timer: the rival rubber-bands. Lose and Moretti pays the Carriers' surcharge (story beat, not a fail)."}])
        m["checkpoints"] = ["o2", "o2c", "o4", "o5"]
        m["variety"] = "Driving set piece (melee cut, 2 Dec)."
    elif mid == "mission.cold_storage":
        for o in m["objectives"]:
            if o["id"] == "o3":
                o["text"] = "Getaway: bales to 39th & Ninth, dark"
                o["getaway"] = {"startHeat": 2, "pursuers": "radio cars", "lights": "brownout: every signal is dark, every crossing a gamble"}
        m["variety"] = "Getaway drive through the brownout (2 Dec)."
    elif mid == "mission.rewiring":
        _drop(m, {"o2b"})
        _insert_after(m, "o2", [{"id": "o2b", "type": "enter_interior", "marker": "interior.corwin_elevator_shaft", "text": "Climb the Corwin's dead elevator shaft",
                                 "traversal": [{"move": "ladder", "at": "the shaft's service ladder, basement to 2", "marker": "tv.corwin_shaft_ladder"},
                                               {"move": "climb", "at": "onto the stalled car's roof at 3", "marker": "tv.corwin_car_roof"},
                                               {"move": "ladder", "at": "up past 4 to the machine-room hatch", "marker": "tv.corwin_shaft_upper"},
                                               {"move": "hang_drop", "at": "through the hatch into the machine room", "marker": "tv.corwin_machine_room"}],
                                 "traversalMobile": MOBILE_TV, "onComplete": {"setFlags": ["flag.corwin_power_restored"]}, "note": "No enemies. Heat, dark and the building's breathing; the grief stays quiet. Power returns, too late for Mr. Hollis."}])
        for o in m["objectives"]:
            if o["id"] == "o1": o["onComplete"] = {"setFlags": ["flag.corwin_power_cut"]}
        m["variety"] = "Traversal set piece, no combat (grief mission, 2 Dec). The Corwin elevator works all game except during M19: dead from o1 (flag.corwin_power_cut) until o2b (flag.corwin_power_restored)."
    elif mid == "mission.the_car":
        _drop(m, {"o4b"})
        m["checkpoints"] = ["o2", "o3", "o4"]; m["durationMin"] = 14
        m["variety"] = "Quiet mission (firefight cut, 2 Dec): the truth about 1971 ends on the walk back in the rain."
    elif mid == "mission.closing":
        _drop(m, {"o3b"})
        m["checkpoints"] = ["o2", "o3", "o4", "o5"]; m["durationMin"] = 13
        m["variety"] = "Quiet resolution (defend cut, 2 Dec): the lobby chair is the climax."
    elif mid == "mission.brownout":
        m["gatedVariant"] = {"requires": "gameplay verb: disguise (gameplay 88cff28)", "status": "fallback = current version (defend the ice truck)",
            "replaceAfter": "o5",
            "watchers": [{"id": "w.wurtz_man", "name": "Wurtz's man", "archetype": "npc.plainclothes", "knower": True, "inspectM": 4,
                          "post": {"at": "W 30th St loading dock (Varelas & Co. vault door)", "yaw": 90}, "barks": "barks.plainclothes"}],
            "objectives": [
              {"id": "o6d", "type": "disguise", "role": "ice_crew", "holds": "crate", "watchers": ["w.wurtz_man"], "outfits": ["outfit.nick_dinner_jacket_rolled"],
               "text": "Pass as one of the ice men, W 30th St",
               "note": "Carrying an ice crate keeps the disguise; Wurtz's man inspects anyone within 4 m (knower). Wardrobe: Nick's dinner jacket, sleeves rolled."},
              {"id": "o6e", "type": "dialogue", "script": "dlg.m15_teddy_at_door", "text": "Teddy, at the door, to collect"}]}
    elif mid == "mission.partners_meeting":
        m["gatedVariant"] = {"requires": "gameplay verb: stealth (gameplay 88cff28)", "status": "fallback = current version (inverted chase)",
            "replaceFrom": "o4",
            "watchers": [{"id": "w.secretary", "name": "Lisle's secretary", "archetype": "npc.office_lunch_crowd", "phone": {"countsAsRadio": True, "delaySec": 3, "note": "She calls security from the desk phone: a zone alert after 3 s, which the player can interrupt"}, "post": {"at": "interior.lisle_office: reception desk", "yaw": 180}, "barks": "barks.office"},
                         {"id": "w.guard", "name": "the building guard", "archetype": "npc.night_watchman", "radio": True, "patrol": ["interior.lisle_office: corridor east", "interior.lisle_office: records door", "interior.lisle_office: elevator bank"], "barks": "barks.service"}],
            "objectives": [
              {"id": "o4s", "type": "sneak", "to": "interior.lisle_office: records room", "text": "Slip out to Lisle's records room",
               "watchers": ["w.secretary", "w.guard"], "covers": 2, "coverBy": "char.marjorie_kell", "coverBarks": "barks.marjorie_cover",
               "bluffs": 1, "bluffDialogue": "dlg.m20_washroom", "note": "Marjorie covers you twice (each turns a watcher away for 6 s). Spotted once: the washroom bluff (choice-based). Spotted again: back to the meeting, no ledger photo (fallback branch)."},
              {"id": "o4t", "type": "photo", "subject": "item.ledger_pages", "text": "Photograph the ledger pages"},
              {"id": "o5s", "type": "sneak", "to": "interior.lisle_office: conference room", "text": "Back to your chair before the vote",
               "watchers": ["w.secretary", "w.guard"], "covers": 0, "bluffs": 1, "bluffDialogue": "dlg.m20_washroom"}]}
