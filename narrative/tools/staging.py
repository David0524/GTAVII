"""Staging data on dialogue objectives, for the runtime that places a dialogue's named speakers (Gameplay, 23 Dec).

  seats:    {"char.x": "<slot role>"}  who sits where, when it isn't the slot with their own name
  offstage: ["char.x"]                 speaks but is not in the room (telephone, radio): never place a body
  at:       place of a photo's subject (photo objectives; Gameplay, 23 Dec). Every string resolves in engine's Places.
  at:       also on enter_interior: the room that contains `marker`, while no built room carries the marker's own id
  requires.missionsDone: every mission that unlocks this one (mission_flow, 23 Dec): the runner reads no `unlock`
  blockedOn: things a side piece needs that the world doesn't have yet: don't offer the piece until they exist

Applied by both mission builders through conventions.apply. Run on its own to patch content/missions and content/side in place."""
import functools
import json
from pathlib import Path

LISLE, GUEST = "char.howard_lisle", "nick_guest"   # nick_guest: the seat facing Nick's in the Iron Gate booth
SEATS = {
    "dlg.m21_dinner": {LISLE: GUEST},
    # Opposite corners of the whispering gallery, faces to the tile. The room isn't built yet (Interiors, 23 Dec).
    "dlg.m24_calloway": {"char.nick_varelas": "whisper_a", "char.ruth_calloway": "whisper_b"},
    # Lisle has taken Nick's seat, only in the New Pad branch. The other branches' speakers use the default rule.
    "dlg.m29_handover": {LISLE: "nick_varelas", "char.teddy_arce": GUEST},
}
OFFSTAGE = {
    "dlg.m02_carmen_phone": ["char.carmen_arce"],
    "dlg.m20_eleni_call": ["char.eleni_varelas"],
    "dlg.m22_lisle_call": [LISLE],
    "dlg.m24_villalba": ["char.hector_villalba"],
    "dlg.m26_false_alarm": ["char.delphine_moore"],          # on a payphone
    "dlg.m27_locker": ["char.claudette_bijou"],              # on a payphone
    "dlg.m32_call": ["char.teddy_arce"],                     # on the telephone
    "dlg.side_screening": ["char.pier17_detective", "char.harold_cho"],   # on the movie screen: Harold Cho has been dead for years
    "dlg.enc_hat_wind_3": ["npc.cart_vendor"],               # sim's own hot-dog cart and vendor, W 38th & 6th NW, 10:00-22:00
}
FOLLOW_TO = {   # where the person being followed is going
    ("surcharge", "o2"): "W 36th St & 7th Ave",
    ("contact_sheet", "o3"): "loc.lisle_luncheonette",
    ("contact_sheet", "o6"): "W 34th St & 6th Ave",          # he takes a cab from here (o6b); on foot to 33rd & Seventh was too long
    ("independence_day", "o6"): "8th Ave & W 35th St",
    ("lunch_counter", "o5"): "loc.calloway_car",
    ("fire_watch", "o8"): "W 31st St & 5th Ave",             # Prentiss's parked car (o9)
    ("cart_racket", "o3"): "W 26th St & 8th Ave",
    ("runaway_rack", "o2"): "W 37th St & 9th Ave",
}
PHOTO_AT = {
    ("back_stairs", "o2"): "8th Ave & W 38th St, SE corner",
    ("cold_storage", "o8"): "loc.varelas_loft",
    ("contact_prints", "o3"): "loc.poole_shine",
    ("contact_prints", "o6"): "loc.bryant_park",
    ("contact_sheet", "o4"): "loc.lisle_luncheonette",       # shot through the window
    ("contact_sheet", "o7"): "loc.hotel_pennsylvania",
    ("exposure", "o8"): "loc.hotel_pennsylvania",            # dlg.m27_locker: he drinks at the Pennsylvania bar with Lisle
    ("fire_watch", "o5"): "W 31st St & 6th Ave, SW corner",
    ("lunch_counter", "o4"): "interior.herald_lunch_counter",
    ("bench_mirror", "o2"): "E 24th St & Madison Ave, west side",
    ("ev_light_fingers", "o1"): "W 42nd St & 5th Ave, SW corner",
    ("fire_escape_gardens", "o3"): "W 28th St & 9th Ave, NE corner",
    ("fire_escape_gardens", "o4"): "W 29th St & 9th Ave, SE corner",
    ("high_line", "o3"): "W 30th St & 10th Ave",
    ("photo_night_desk", "o3"): "W 34th St & 7th Ave, NW corner",
    ("pigeon_bands", "o3"): "loc.bryant_park",
    ("pigeon_bands", "o4"): "loc.nypl_main",                 # "On the Library steps!"
    ("pigeon_commodore", "o4"): "interior.pigeon_roof",
    ("rizo_147", "o4"): "interior.penn_ind_platform",
    ("three_am_phone", "o5"): "W 36th St & 9th Ave, SW corner",
}
# Rooms interiors haven't tagged with their own id: the step completes in the room that holds them. Remove when tagged.
ROOM_FALLBACK = {
    "interior.arden_back_stairs": "interior.arden_lobby",
    "interior.gc_whispering_gallery": "interior.grand_central_concourse",
}
# Dialogues with no step before them that takes the player into the room (scene_staging `placeNotEntered`): the runner
# holds the lines until the player is inside, or plays them after a minute at the door. Bauer's arcade has no interior.
# The two whispering-gallery scenes follow an enter_interior that the concourse can complete (ROOM_FALLBACK).
_COR, _ARD = "interior.corwin_lobby", "interior.arden_lobby"
DIALOGUE_MARKER = {
    ("night_desk", "o1"): _COR, ("night_desk", "o2"): _COR, ("the_club", "o1"): _ARD, ("yes", "o1"): _COR,
    ("independence_day", "o10"): "interior.penn_station_concourse", ("tax_day", "o1"): _ARD,
    ("brownout", "o1"): "interior.pennsylvania_ballroom", ("brownout", "o4"): "interior.varelas_vault",
    ("cold_storage", "o1"): "interior.varelas_office", ("cold_storage", "o10"): "interior.varelas_vault",
    ("rewiring", "o1"): _COR, ("rewiring", "o3"): "interior.corwin_basement",
    ("carbon_copy", "o1"): _COR, ("carbon_copy", "o5"): "interior.iron_gate", ("carbon_copy", "o10"): _COR,
    ("the_address", "o1"): _COR, ("fire_watch", "o1"): _COR, ("exposure", "o1"): _ARD,
    ("exposure", "o3"): "interior.varelas_office", ("the_march", "o1"): _COR, ("the_ledger", "o1"): _COR,
    ("the_ledger", "o2"): _COR, ("closing", "o1"): "interior.varelas_office", ("lease", "o1"): _ARD,
    ("yes", "o2b"): "interior.carmen_apartment", ("yes", "o3"): "interior.carmen_apartment",
    ("surcharge", "o1"): "interior.feld_loft",
    ("lease", "o4"): "interior.hanyang_house", ("shoebox", "o10"): "interior.hanyang_house",
    ("flip", "o2"): "interior.gc_whispering_gallery", ("whispering_corner", "o6"): "interior.gc_whispering_gallery",
}
# Scenes added in the player read-through (23 Dec): (mission, before this objective) -> objective.
INSERT = {
    ("contact_sheet", "o1"): {"id": "o0", "type": "dialogue", "text": "Talk to Bernard outside the Corwin", "script": "dlg.m05_bernard"},
    ("contact_sheet", "o7"): {"id": "o6b", "type": "goto", "text": "He hailed a cab: the Pennsylvania, 33rd", "to": "loc.hotel_pennsylvania", "radius": 30},
    ("contact_sheet", "o8"): {"id": "o7b", "type": "dialogue", "text": "See who Lisle came to meet", "script": "dlg.m05_mayhew"},
    ("five_am", "o1"): {"id": "o0", "type": "dialogue", "text": "Talk to Mayhew outside the Corwin", "script": "dlg.m10_mayhew"},
    ("cold_room", "o1"): {"id": "o0", "type": "dialogue", "text": "Talk to Mayhew outside the Corwin", "script": "dlg.m14_mayhew_list"},
    ("cold_room", "o5"): {"id": "o4c", "type": "dialogue", "text": "See if Yiannis is all right", "script": "dlg.m14_after", "requireNoHeat": True},
    ("margin_call", "o1"): {"id": "o0", "type": "dialogue", "text": "Talk to Eleni outside the loft", "script": "dlg.m16_eleni"},
    ("the_lease", "o1"): {"id": "o0", "type": "dialogue", "text": "Talk to Tina outside the Arden", "script": "dlg.m17_tina"},
    ("cold_storage", "o7"): {"id": "o6b", "type": "dialogue", "text": "Talk to Yiannis on the dock", "script": "dlg.m18_after", "requireNoHeat": True},
    ("cold_storage", "o8"): {"id": "o7b", "type": "dialogue", "text": "Watch who comes to the green sedan", "script": "dlg.m18_delphine"},
    ("partners_meeting", "o1"): {"id": "o0", "type": "dialogue", "text": "Talk to Eleni outside the loft", "script": "dlg.m20_eleni_note"},
    ("lease", "o2b"): {"id": "o2a", "type": "dialogue", "text": "Talk to Lonnie at the shop door", "script": "dlg.m31_twenty"},
    ("partners_meeting", "o5b"): {"id": "o5a", "type": "dialogue", "text": "Ask the waiter for the check", "script": "dlg.m20_waiter"},
    ("cold_storage", None): {"id": "o10b", "type": "dialogue", "text": "Talk to Miss Moore by the dock door", "script": "dlg.m18_negatives", "requireNoHeat": True},
    ("cold_storage", "o10b"): {"id": "o10a", "type": "goto", "text": "Down to the loading dock", "to": "loc.varelas_loft", "radius": 15},
    ("exposure", "o4"): {"id": "o3b", "type": "goto", "text": "Down to the loading dock", "to": "loc.varelas_loft", "radius": 15},
    ("flip", "o1"): {"id": "o0", "type": "dialogue", "text": "Talk to Eleni outside the loft", "script": "dlg.m24_message"},
    ("flip", None): {"id": "o7", "type": "dialogue", "text": "Talk to Eleni at the street door", "script": "dlg.m24_eleni", "requireNoHeat": True},
    ("labor_day", "o1"): {"id": "o0", "type": "dialogue", "text": "Answer the phone in the office", "script": "dlg.m32_call", "marker": "interior.varelas_office", "offstage": ["char.teddy_arce"]},
    ("tax_day", None): {"id": "o7", "type": "dialogue", "text": "Hide it with Marcus", "script": "dlg.m11_marcus", "requireNoHeat": True, "marker": "interior.arden_back_stairs", "room": "arden_trunk_room"},
    ("back_stairs", "o3b"): {"id": "o3a", "type": "dialogue", "text": "Face Lonnie, Eighth & 38th", "script": "dlg.m08_stairwell"},
    ("back_stairs", "o1"): {"id": "o0", "type": "dialogue", "text": "Talk to Tina outside the Arden", "script": "dlg.m08_tina"},
}
TEXT = {
    ("contact_sheet", "o6"): "Tail Lisle down to Herald Square",
    ("the_club", "o3"): "Hand Claudette her turn",
    ("the_club", "o5b"): "Fight off Lonnie's boys",
    ("five_am", "o2c"): "Beat the Carriers to Sixth Avenue",
    ("five_am", "o2d"): "Take Moretti's cash box back",
    ("yes", "o1"): "Talk to Prentiss by the elevator",
    ("yes", "o8"): "Talk to Mayhew again at the bar",
}
# Where the new lead stands after a switch (Gameplay, 23 Dec). A step short of the next `goto`, so the walk still happens.
SWITCH_AT = {
    ("independence_day", "o5"): "8th Ave & W 41st St, east side",     # across from the cafeteria, watching Teddy leave
    ("independence_day", "o8"): "8th Ave & W 35th St, SE corner",
    ("lunch_counter", "o3"): "interior.herald_lunch_counter",
    ("the_lease", "o5"): "interior.varelas_office",
    ("cold_storage", "o4"): "loc.varelas_loft",
    ("cold_storage", "o7"): "loc.varelas_loft",
    ("cold_storage", "o9"): "interior.varelas_vault",
    ("carbon_copy", "o4"): "interior.iron_gate",
    ("carbon_copy", "o6"): "loc.lisle_office",
    ("the_address", "o4"): "W 40th St & 7th Ave, NE corner",
    ("the_address", "o7"): "interior.varelas_office",
    ("fire_watch", "o3"): "W 33rd St & 6th Ave, SW corner",
    ("fire_watch", "o6"): "loc.corwin_hotel",
    ("exposure", "o2"): "interior.varelas_office",
    ("exposure", "o5"): "8th Ave & W 35th St, SE corner",
    ("the_march", "o3"): "W 34th St & 7th Ave, SE corner",
    ("the_march", "o5"): "W 32nd St & 6th Ave, NW corner",
    ("labor_day", "o3"): "interior.penn_station_concourse",           # the fight that follows is in the concourse
    ("labor_day", "o6"): "5th Ave & W 25th St, SW corner",
}
# The runner's objective `if` takes one flag and no "!"; `when` can say "not".
WHEN = {("lease", o): {"notFlag": "flag.delphine_shop"} for o in ("o3b", "o4")}
SHORT = {"char.teddy_arce": "Teddy", "char.delphine_moore": "Delphine", "char.nick_varelas": "Nick"}
CONTENT = Path(__file__).resolve().parents[2] / "content"


@functools.cache
def _unlockers():
    out = {}
    for f in sorted((CONTENT / "missions").glob("*.json")):
        d = json.loads(f.read_text())
        for u in d["rewards"].get("unlock", []):
            out.setdefault(u, []).append((d["number"], d["id"]))
    return {u: [i for _, i in sorted(v)] for u, v in out.items()}


BLOCKED_ON = {
    "high_line": ["prop.freight_train", "tv.hl_w30_ladder"],
    "pigeon_commodore": ["npc.racing_pigeon"],   # o3 follows a bird in flight; nothing flies one yet
    "rizo_147": ["prop.rizo_painted_car"],       # o4 photographs it; nothing draws it yet
}


def apply_one(m):
    k = m["id"].split(".", 1)[1].removeprefix("side_")
    if k in BLOCKED_ON:
        m["blockedOn"] = BLOCKED_ON[k]
    ids = [o["id"] for o in m["objectives"]]
    for (mk, before), new in INSERT.items():
        if mk == k and new["id"] not in ids:
            m["objectives"].insert([o["id"] for o in m["objectives"]].index(before) if before else len(m["objectives"]), dict(new))
    for o in m["objectives"]:
        o["text"] = TEXT.get((k, o["id"]), o["text"])
        for key, table in (("seats", SEATS), ("offstage", OFFSTAGE)):
            if o.get("script") in table:
                o[key] = table[o["script"]]
        if o["type"] == "photo" and (k, o["id"]) in PHOTO_AT:
            o["at"] = PHOTO_AT[k, o["id"]]
        if o["type"] == "follow" and (k, o["id"]) in FOLLOW_TO:
            o["to"] = FOLLOW_TO[k, o["id"]]
        if o["type"] == "enter_interior" and o.get("marker") in ROOM_FALLBACK:
            o["at"] = ROOM_FALLBACK[o["marker"]]
        if o["type"] == "dialogue" and (k, o["id"]) in DIALOGUE_MARKER:
            o["marker"] = DIALOGUE_MARKER[k, o["id"]]
        if o["type"] == "dialogue" and (k, o["id"]) == ("tax_day", "o5"):
            o["at"] = "loc.bauer_arcade"   # no interior yet
        if o["type"] == "switch_to":
            o["text"] = f"Switch to {SHORT[o['character']]}"
            o["at"] = SWITCH_AT[k, o["id"]]
        if (k, o["id"]) in WHEN:
            o.pop("if", None)
            o["when"] = WHEN[k, o["id"]]
    if "number" in m and m["id"] in _unlockers():
        m["requires"]["missionsDone"] = _unlockers()[m["id"]]


if __name__ == "__main__":
    d = Path(__file__).resolve().parents[2] / "content"
    for f in sorted([*(d / "missions").glob("*.json"), *(d / "side").glob("*.json")]):
        if f.name == "side_content.json":
            continue
        old = f.read_text()
        m = json.loads(old)
        apply_one(m)
        new = json.dumps(m, ensure_ascii=False, indent=2) + "\n"
        if new != old:
            f.write_text(new)
            print("staged", f.name)
