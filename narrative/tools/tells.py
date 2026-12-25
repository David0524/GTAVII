#!/usr/bin/env python3
"""Where the leads lie. Marks a line `"tell": true`: just before it Nick touches his signet ring (`habit_ring`) or Delphine turns her mother's
bracelet (`habit_bracelet`); movement's clips, claude/movement-74. Run after dlg_act*.py and dlg_side.py.  --check.
A tell means a statement the speaker knows to be untrue, or a true thing passed off as nothing. Not jokes, not hopes ("In October we'll laugh"),
not withholding. Never explain it in the game, never use the gesture elsewhere: then it can be read. The easy lies come first, the hard ones later."""
import json, sys
from pathlib import Path
D = Path(__file__).resolve().parents[2] / "content/dialogue"
TELLS = {  # script#line: (speaker, what is untrue)
 "m08_rita#l6": ("delphine_moore", "She has just taken the picture. An open lie to Brannock, so the player learns the gesture."),
 "m11_marcus#l2": ("delphine_moore", "She knows who had the eleven hundred: she lent it to Tina. The player learns that in M23."),
 "m27_wurtz_club#l_nothing": ("delphine_moore", "She knows Bauer is the name."),
 "m16_whitlock#l5": ("nick_varelas", "It is no rumor: the coats are pledged twice."),
 "m18_plan#l1": ("nick_varelas", "There is no failure. He is trying out the lie for the insurance on his own family."),
 "m20_eleni_note#l2": ("nick_varelas", "To Eleni: he doesn't know what he signed, and calls it a word."),
 "m20_washroom#l_wash": ("nick_varelas", "He was in Lisle's papers."),
 "m20_washroom#l_mar": ("nick_varelas", "Marjorie sent him for nothing."),
 "m20_washroom#l_leg": ("nick_varelas", "No doctor said so."),
 "m27_wurtz_showroom#l3": ("nick_varelas", "He won't pay. He is going to empty the locker."),
 "m27_brannock_key#l3": ("nick_varelas", "It was Delphine who told him."),
 "act_patronage_widow#l_promise": ("nick_varelas", "He won't talk to anybody."),
}
err, n, left = [], 0, dict(TELLS)
for f in sorted(D.glob("*.json")):
    old = f.read_text(); d = json.loads(old)
    for l in d.get("lines", []):
        k = f"{f.stem}#{l.get('id')}"; want = left.pop(k, None)
        if want and l.get("speaker") != "char." + want[0]: err.append(f"{k}: spoken by {l.get('speaker')}")
        if want and l.get("emotion") == "inner": err.append(f"{k}: nobody lies to himself aloud")
        if bool(want) != bool(l.get("tell")):
            n += 1; l.pop("tell", None)
            if want: l["tell"] = True
            if "--check" in sys.argv: err.append(f"{k}: tell missing or stale")
    new = json.dumps(d, ensure_ascii=False, indent=2) + "\n"
    if "--check" not in sys.argv and any(k.startswith(f.stem + "#") for k in TELLS) and new != old: f.write_text(new)
err += [f"no such line: {k}" for k in left]
print(*err, sep="\n"); print(f"tells: {len(TELLS)} lines, {n} {'wrong' if '--check' in sys.argv else 'changed'}; {len(err)} errors"); sys.exit(bool(err))
