#!/usr/bin/env python3
"""content/ui/loading.json: loading-screen copy (UI request, 2 Dec 2026, claude/ui-combat-feedback ad707bda).
lines: cycled under the percentage, one at a time (~2.6 s each); UI appends the ellipsis. Each line is 40 characters or fewer.
tips: New York advice in a character's voice, one sentence, 90 characters or fewer, no spoilers. `afterMet`: show only once
the player has met that character (so the loading screen never introduces a lead early)."""
import json
from pathlib import Path
OUT = Path(__file__).resolve().parents[2] / "content" / "ui" / "loading.json"

LINES = [
 "Opening the newsstands", "Lighting the marquees on Broadway", "Waking the night clerk", "Sending the cabs out from Penn",
 "Setting the late edition", "Hosing down the Garment Center", "Starting coffee at the lunch counters",
 "Changing shifts at the precinct", "Rolling the racks down Seventh", "Stocking the automat windows",
 "Tuning the transistor radios", "Unlocking the fire escapes", "Counting the till at the Arden",
 "Warming the grills on the hot-dog carts", "Turning the steam up on Thirty-Fourth", "Sweeping the Deuce (it won't help)",
 "Winding the clock at Grand Central", "Collecting the numbers on Eighth", "Watering the flowers on Twenty-Eighth",
 "Fixing the Corwin elevator (again)",
]

# The black screen before the menu at the first start of each version, while the shaders are prepared (Loading chat, 30 Dec). Plain on purpose.
FIRST_START = {"title": "Getting the city ready. Once per version.", "skipKeys": "Press any key to start now. It may stutter.",
               "skipPad": "Press any button to start now. It may stutter.", "skipTouch": "Tap to start now. It may stutter."}

T, D, N = "char.teddy_arce", "char.delphine_moore", "char.nick_varelas"
TIPS = [
 ("char.delroy_tate", "Avenues go one way, Mac. Learn which before a bus teaches you.", None),
 ("char.delroy_tate", "The street signs are honest. Mostly.", None),
 ("char.delroy_tate", "Red light on Eighth at four a.m. is a suggestion. Cops don't think so.", None),
 ("char.delroy_tate", "Cab's empty with the roof light on. Light off, I'm working. Off duty, I'm lying.", None),
 ("char.odessa_pruitt", "In August, you walk on the shade side, and you carry water. No arguments.", None),
 ("char.odessa_pruitt", "Old folks on the top floors don't come down in the heat. Somebody goes up.", None),
 ("char.walter_hollis", "Every window in this city sticks. Hit the frame, not the glass.", None),
 ("char.walter_hollis", "Listen to the radio, son. The weather and the ballgame tell you the whole day.", None),
 ("char.manny_soto", "The day clerk knows who came in. The night clerk knows who went out.", None),
 ("char.gus_wilkie", "Fire escape's the fastest way down. Also up, if nobody's watching.", None),
 ("char.earl_poole", "Shine's a quarter. What I heard on the corner is a dollar.", None),
 ("char.pat_kearney", "Don't run from a cop on foot unless you mean it. They remember faces.", None),
 ("char.rita_haines", "Tip the bartender first night, and you'll hear everything by the third.", None),
 ("char.anna_moretti", "Flower market opens at four. By seven the good stuff's gone, and so am I.", None),
 ("char.nora_finch", "Read the late edition. Half of tomorrow is already in it.", None),
 ("char.carmen_arce", "Eat before you go out. Nobody in this city feeds you for free.", None),
 (T, "A token's thirty-five cents. Jumping the turnstile costs more, later.", None),
 (T, "Hotel lobbies are warm, dry and full of people who'll forget your face.", None),
 (D, "Keep your money in two places. Someone always finds the first one.", D),
 (D, "Eighth Avenue after midnight: walk like you're late, never like you're lost.", D),
 ("char.tina_mercado", "You see a man looking at you twice, you cross the street. Don't ask why.", D),
 (N, "Pay cash, say little, and always know where the freight elevator is.", N),
 (N, "Thirty-Seventh Street runs on credit and memory. Never test either.", N),
 ("char.eleni_varelas", "Read the bill twice. Somebody always adds a line hoping you won't.", N),
]


def main():
    assert all(len(l) <= 40 for l in LINES), [l for l in LINES if len(l) > 40]
    assert all(len(t) <= 90 for _, t, _ in TIPS), [t for _, t, _ in TIPS if len(t) > 90]
    out = {"_note": "Loading-screen copy (narrative). UI cycles `lines` (~2.6 s each, UI appends '…') and shows one `tips` entry per load. A tip with afterMet is shown only once the player has met that character (flag met:<char id> or UI's equivalent). No spoilers; adults only.",
           "firstStart": FIRST_START,
           "lines": LINES,
           "tips": [dict({"who": w, "text": t}, **({"afterMet": a} if a else {})) for w, t, a in TIPS]}
    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=2) + "\n")
    print(len(LINES), "lines,", len(TIPS), "tips")


if __name__ == "__main__":
    main()
