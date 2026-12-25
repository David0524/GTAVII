#!/usr/bin/env python3
"""narrative/FIRST_HOUR.md: the first hour as a new player lives it, from content/ui/lessons.json. Run after lessons.py."""
import json
from pathlib import Path
R = Path(__file__).resolve().parents[2]
L = json.loads((R / "content/ui/lessons.json").read_text())
TODAY = {  # what the build does today (gameplay-74-set af0c1c457, read in code; playtest's notes where marked)
 "move": "taught late: 25 s in, after the player is already walking (playtest)", "look": "taught late: 30 s in, same (playtest)", "talk": "taught at 10 s; also shows while driving (playtest)",
 "sprint": "taught, by gameplay", "alt_talk": "taught at 40 s, during the walk with Mayhew", "map": "not taught; a key strip shows the word Map", "wait": "taught; keys and pads get the touch words, 'Tap Wait'",
 "melee": "taught, but in a pile of three cards (now fixed in M1)", "disarm": "taught, in the same pile (fixed)", "heavy": "taught, in the same pile (fixed)", "guard": "new (gameplay, set 8)", "witness": "taught, with two more cards behind it (fixed)",
 "heat": "taught; the card points at the subway, which cannot be entered", "save": "NOT TAUGHT. The game saves itself every 90 s and never says so", "wound": "NOT TAUGHT. Teddy starts with two gauze rolls and is never told (playtest: 'nothing said what to do')",
 "bribe": "NOT TAUGHT. Only the button 'Pay off' appears", "surrender": "NOT TAUGHT. Only the button 'Hands up' appears", "elevator": "NOT TAUGHT. A playtest bot found no prompt at the Corwin's elevator", "pick_up": "taught",
 "enter_car": "taught, M3", "drive": "taught; a keyboard player reads pad words, 'Squeeze to drive' (playtest)", "exit": "words exist, nothing calls them", "shop": "NOT TAUGHT. Nearest working shop is 730 m from the start (playtest)",
 "follow": "taught, M4", "crouch": "taught, M5", "photo": "taught, M5", "phone": "NOT TAUGHT. Only the button 'Phone 10¢' appears", "cab": "NOT TAUGHT, and does not work: nobody can get in", "subway": "NOT TAUGHT, and does not work: no entrance opens",
 "lock_on": "taught when a gun is in hand", "reload": "NOT TAUGHT", "cover": "taught by standing near any wall; shown in a car (playtest)", "weapons": "NOT TAUGHT", "sleep": "NOT TAUGHT", "lead": "NOT TAUGHT"}
def main():
    v = [e["verb"] for e in L["lessons"]]; assert set(v) == set(TODAY), set(v) ^ set(TODAY)
    n = [x for x in v if TODAY[x].startswith("NOT TAUGHT")]
    o = ["# The first hour, lesson by lesson", "", "Built by `narrative/tools/build_first_hour.py`. The words live in `content/ui/lessons.json`. Sources: the mission files, the game code at gameplay-74-set af0c1c457, and playtest's notes of 24 Dec (M1 start by hand, the rest of M1 and M2 up to the fight by a bot, M3 not played). Minutes are the planned mission lengths, not measured play.", "",
         f"**{len(v)} lessons, {len(n)} never taught today:** {', '.join(n)}.", "", "| Minute | Lesson | First needed when | Keyboard words | Today |", "|---|---|---|---|---|"]
    for e in L["lessons"]:
        o.append(f"| {'later' if e['minute'] is None else e['minute']} | {e['verb']} | {e['when']} | {e['keys']}{' *' + e['second'] + '*' if e.get('second') else ''} | {TODAY[e['verb']]} |")
    o += ["", "## Rules for the cards", ""] + [f"- {r}" for r in L["rules"]] + ["", "## What has to be fixed first, by team", "",
      "- **Engine:** `newspaper: () => null` in main.ts: the player never gets a paper, neither the weekly front pages nor the news they made. No code sends UI's `travel` event, so the subway never opens.",
      "- **Gameplay:** a phoned cab cannot be boarded (`boardCab` has no caller). First-need calls for the untaught lessons above. Cover only when shot at on foot, not beside every wall. After an arrest in M1: no Retry, and nothing says the mission comes back at 8:15 the next evening (playtest has a patch).",
      "- **UI:** read the words from lessons.json. Key names print raw: 'ShiftLeft', 'ControlLeft'. Keyboard needs its own words, apart from the pad's. The queue has no gap between cards. Phone talk and police radio do not hold a card back.", ""]
    (R / "narrative/FIRST_HOUR.md").write_text("\n".join(o)); print(f"first hour: {len(v)} lessons, {len(n)} untaught")
main()
