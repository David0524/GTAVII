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
# The runner's objective `if` takes one flag and no "!"; `when` can say "not".
WHEN = {("lease", "o4"): {"notFlag": "flag.delphine_shop"}}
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


BLOCKED_ON = {"high_line": ["prop.freight_train", "tv.hl_w30_ladder"]}


def apply_one(m):
    k = m["id"].split(".", 1)[1].removeprefix("side_")
    if k in BLOCKED_ON:
        m["blockedOn"] = BLOCKED_ON[k]
    for o in m["objectives"]:
        for key, table in (("seats", SEATS), ("offstage", OFFSTAGE)):
            if o.get("script") in table:
                o[key] = table[o["script"]]
        if o["type"] == "photo" and (k, o["id"]) in PHOTO_AT:
            o["at"] = PHOTO_AT[k, o["id"]]
        if o["type"] == "enter_interior" and o.get("marker") in ROOM_FALLBACK:
            o["at"] = ROOM_FALLBACK[o["marker"]]
        if o["type"] == "switch_to":
            o["text"] = f"Switch to {SHORT[o['character']]}"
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
