"""Staging data on dialogue objectives, for the runtime that places a dialogue's named speakers (Gameplay, 23 Dec).

  seats:    {"char.x": "<slot role>"}  who sits where, when it isn't the slot with their own name
  offstage: ["char.x"]                 speaks but is not in the room (telephone, radio): never place a body

Applied by both mission builders through conventions.apply. Run on its own to patch content/missions in place."""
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
}


def apply_one(m):
    for o in m["objectives"]:
        for key, table in (("seats", SEATS), ("offstage", OFFSTAGE)):
            if o.get("script") in table:
                o[key] = table[o["script"]]


if __name__ == "__main__":
    d = Path(__file__).resolve().parents[2] / "content" / "missions"
    for f in sorted(d.glob("*.json")):
        old = f.read_text()
        m = json.loads(old)
        apply_one(m)
        new = json.dumps(m, ensure_ascii=False, indent=2) + "\n"
        if new != old:
            f.write_text(new)
            print("staged", f.name)
