#!/usr/bin/env python3
"""Love letter, part three: small talks about places and trades that New York has since lost. Nobody in them knows it.
RULE: no one predicts, says goodbye or says "always". If a line only works because the listener knows the future, cut it.
Files: content/dialogue/amb_street_lost_<key>.json, content/triggers/street_lost_<key>.json; page: narrative/LOST_PLACES.md.
--check: files up to date, lines 90 or fewer, no knowing words."""
import json, re, sys
from pathlib import Path
R = Path(__file__).resolve().parents[2]
C = R / "content"
DRY, WET, ANY = ["clear", "overcast"], ["rain"], ["any"]
M, W, A, O = "man", "woman", "adult", "older"
# key, what is gone, at, time, weather, days or date, context, lines
T = [
 ("wire", "the two towers (the wire walk of August 7, 1974; the walker is never named)", "W 34th St & 7th Ave", ["09:00", "19:00"], ANY, "1974-08-07", "Strangers with a transistor radio, the day a man walked between the towers.",
  [("evening_commuter", M, A, "amazed", "A fella walked across. On a wire. Between the towers. I was on the ferry. I saw a dot."),
   ("office_lunch_crowd", W, A, "practical", "What did he want?"),
   ("evening_commuter", M, A, "amazed", "That's it. Nothing. He lay down on it. Forty-five minutes and he wanted nothing.")]),
 ("towers", "the two towers", "7th Ave & W 28th St", ["18:30", "21:00"], DRY, None, "Two neighbors looking down the avenue.",
  [("chelsea_resident", W, O, "grudging", "Two of them. Like the box the city came in, and they left it standing."),
   ("chelsea_resident", M, O, "caught", "Look now, though. When the sun gets on them."),
   ("chelsea_resident", W, O, "softer", "I'm looking. Don't tell my sister.")]),
 ("automat", "the automats", "5th Ave & W 42nd St", ["11:30", "14:30"], ANY, None, "Two lunchers coming away from the little glass doors.",
  [("office_lunch_crowd", W, A, "fond", "Coins in, the door pops, and there's pie. I'm forty-one. I still look for the hand."),
   ("office_lunch_crowd", M, A, "confiding", "I saw it once. Red nail polish. It waved.")]),
 ("printers", "metal type", "W 34th St & 8th Ave", ["03:00", "06:00"], ANY, None, "Two newspaper printers going home before light.",
  [("truck_driver", M, O, "proud", "I read upside down and backward. Thirty years. My wife hides the mail."),
   ("truck_driver", M, A, "amused", "What's it do to a menu?"),
   ("truck_driver", M, O, "dry", "I can tell you what the next table ordered.")]),
 ("operator", "telephone operators", "W 36th St & 8th Ave", ["22:30", "23:45"], DRY, "weekday", "Two operators off the late board.",
  [("office_cleaner", W, A, "warm", "Man calls every night for the time. He's got a clock. I can hear it."),
   ("office_cleaner", W, O, "knowing", "What do you tell him?"),
   ("office_cleaner", W, A, "warm", "The time. Slowly.")]),
 ("elevator", "elevator operators", "5th Ave & W 34th St", ["17:00", "18:30"], ANY, "weekday", "Two elevator men in uniform, off shift.",
  [("doorman", M, O, "satisfied", "Every floor to the inch. No button does that. That's wrist."),
   ("doorman", M, A, "dry", "I was an inch high on nine today. A woman thanked me for the exercise.")]),
 ("furs", "the fur market", "W 29th St & 7th Ave", ["12:00", "14:00"], DRY, "weekday", "Two fur cutters arguing on the sidewalk over lunch.",
  [("fur_worker", M, O, "professorial", "Blow on it. You see the skin? That's a winter in Canada. That's a cold winter."),
   ("fur_worker", M, A, "patient", "It's ninety-four degrees, Morris."),
   ("fur_worker", M, O, "unmoved", "Not in there it isn't.")]),
 ("flowers", "the flower market at full size", "W 28th St & 6th Ave", ["04:30", "07:00"], ANY, None, "Two flower men with the whole block wet and green around them.",
  [("florist_wholesaler", M, O, "contented", "Four blocks of this. A blind man could walk to work."),
   ("flower_truck_driver", W, A, "dry", "I had a cold in May. I got lost.")]),
 ("cloth", "the garment trade in every window", "W 37th St & 7th Ave", ["10:00", "16:00"], DRY, "weekday", "Two cutters looking up at the lofts.",
  [("garment_cutter", M, O, "enjoying it", "Buttons on two, zippers on four, a pleater on six. You could come out of here dressed."),
   ("garment_cutter", W, A, "dry", "I went in for lunch once. I came out with a lining.")]),
 ("doublebill", "the old movie houses on the Deuce", "W 42nd St & 7th Ave", ["13:00", "17:00"], ANY, None, "Two regulars under a marquee.",
  [("arcade_patron", M, O, "scholarly", "Cupids on the ceiling. Gold leaf. Two karate pictures and a seat with no arm."),
   ("arcade_patron", M, A, "agreeable", "I sit under the one with the harp. I feel he's following the story.")]),
 ("fumbels", "the store across from the other store", "W 33rd St & 6th Ave", ["11:00", "17:30"], ANY, None, "Two shoppers between the two big stores.",
  [("shopper", W, O, "firm", "My mother was Fumbels. I'm Fumbels. My sister married into Mercy's."),
   ("shopper", W, A, "careful", "Do you speak?"),
   ("shopper", W, O, "grave", "On the bridge. We meet on neutral escalators.")]),
 ("aldermans", "the quiet store on Fifth", "5th Ave & W 34th St", ["11:00", "16:00"], WET, None, "Two women waiting out the rain by the store's stone arches.",
  [("shopper", W, O, "approving", "They don't put their name on the front. If you have to ask, it's a store."),
   ("shopper", W, A, "amused", "I had to ask. They were very nice about it. It took a while.")]),
 ("tokens", "the subway token", "W 34th St & 8th Ave", ["07:00", "09:30"], ANY, "weekday", "Two riders at the top of the stairs.",
  [("subway_rider", W, A, "practical", "I keep one in my shoe. Whatever happens to me, I'm getting home."),
   ("subway_rider", M, A, "impressed", "What about the heel?"),
   ("subway_rider", W, A, "practical", "I limp in one direction.")]),
 ("booth", "the phone booth with a door", "W 31st St & 7th Ave", ["08:00", "22:00"], WET, None, "One man in a phone booth, one woman waiting in the rain.",
  [("rain_pedestrian", W, A, "loud", "Mister! Are you talking or are you standing?"),
   ("rain_pedestrian", M, A, "honest", "I hung up ten minutes ago. It has a little seat. It has a light.")]),
 ("freight", "the freight trains over the west side", "W 30th St & 9th Ave", ["16:00", "20:00"], DRY, None, "Two men listening to the elevated freight line farther west.",
  [("rail_buff", M, O, "hushed", "Hear that? Diesel, two cars. That's the turkeys."),
   ("truck_driver", M, A, "kind", "How do you know it's turkeys?"),
   ("rail_buff", M, O, "hushed", "They know the crossing.")]),
 ("highway", "the elevated highway by the river", "W 23rd St & 9th Ave", ["10:00", "18:00"], DRY, "weekend", "Two neighbors, one with a bicycle.",
  [("holiday_stroller", W, A, "gleeful", "Truck went through the highway in December. So it's shut. So I went up and had a look."),
   ("holiday_stroller", M, A, "curious", "And?"),
   ("holiday_stroller", W, A, "gleeful", "Three lanes, a river and me. I signaled.")]),
 ("liner", "the last ocean liners", "W 42nd St & 9th Ave", ["11:00", "15:00"], DRY, None, "Two people watching luggage go west in a cab.",
  [("cab_fare_tourist", W, O, "elegant", "I came by ship in 'forty-nine. Five days. You arrived as somebody."),
   ("holiday_stroller", M, O, "gentle", "Who'd you arrive as?"),
   ("cab_fare_tourist", W, O, "elegant", "I hadn't decided. That's what the five days were for.")]),
 ("hotel", "the big hotel across from the station", "W 33rd St & 7th Ave", ["23:00", "03:00"], ANY, None, "Two hotel workers behind the biggest hotel on the avenue.",
  [("hotel_bellhop", M, O, "wistful", "They used to dance in there. Twelve-piece band, live on the radio. I carried a tuba."),
   ("hotel_bellhop", W, A, "dry", "Tonight I carried a man. He tipped better than a tuba.")]),
 ("rooms", "the cheap room by the week", "W 31st St & 6th Ave", ["17:00", "21:00"], DRY, None, "Two hotel residents on the step.",
  [("sro_resident", M, O, "at ease", "Bed, sink, window. Twenty-eight a week. I've had wives who took up more room."),
   ("sro_resident", W, O, "dry", "I've had the window. You're not missing much of a wife.")]),
 ("magazines", "the magazine stand with everything", "W 42nd St & 8th Ave", ["20:00", "01:00"], ANY, None, "Two readers at the all-night newsstand.",
  [("night_reader", W, O, "delighted", "Eleven magazines on trains. Two on worms. And he knows who buys the worms."),
   ("night_reader", M, O, "dignified", "Fishing, madam. It's for fishing.")]),
]
DATE_READ = False  # the game doesn't read `date` in a trigger yet: a dated talk gets no trigger until it does (gameplay asked, 24 Dec)
KNOW = re.compile(r"\b(always be|forever|never change|someday|some day|won't last|one day|be gone|last time|goodbye|remember this|fifty years from|these days|gone by)\b", re.I)


def build():
    out, errs = {}, []
    for key, gone, at, when, wx, day, ctx, lines in T:
        L = []
        for i, (a, v, age, emo, t) in enumerate(lines, 1):
            if len(t) > 90: errs.append(f"{key} l{i}: {len(t)} characters")
            if KNOW.search(t): errs.append(f"{key} l{i}: knows the future")
            if not (C / "npc_archetypes" / f"{a}.json").exists(): errs.append(f"{key}: no archetype {a}")
            L.append({"id": f"l{i}", "speaker": f"npc.{a}", "emotion": emo, "text": t, "voice": v, "age": age, "part": "a" if i % 2 else "b"})
        sid = f"dlg.amb_street_lost_{key}"
        out[C / "dialogue" / f"amb_street_lost_{key}.json"] = json.dumps(
            {"id": sid, "context": ctx, "channel": "ambient", "priority": "ambient", "lines": L}, ensure_ascii=False, indent=2) + "\n"
        w = {"flags": [], "time": when, "weather": wx}
        if day: w["date" if day[0] == "1" else "days"] = day
        if day and day[0] == "1" and not DATE_READ: continue
        out[C / "triggers" / f"street_lost_{key}.json"] = json.dumps(
            {"id": f"trigger.street_lost_{key}", "volume": {"at": at, "radius": 12}, "when": w, "once": False, "cooldownMin": 1440,
             "do": [{"type": "overhear", "script": sid, "at": at, "radius": 12, "falloff": "soft"}]}, ensure_ascii=False, indent=2) + "\n"
    n = sum(len(x[7]) for x in T)
    md = ["# Lost places: twenty small talks", "", "> Built by `narrative/tools/build_lost_places.py`; don't edit by hand.", "",
          "Things New York has since lost, spoken of by people to whom they are ordinary. Nobody predicts, nobody says goodbye. The player may notice; the game never does.", ""]
    for key, gone, at, when, wx, day, ctx, lines in T:
        md += [f"## {gone[0].upper() + gone[1:]}", "", f"*{at}, {when[0]} to {when[1]}{', ' + day if day else ''}. {ctx}*", ""] + [f"- {t}" for *_, t in lines] + [""]
    out[R / "narrative/LOST_PLACES.md"] = "\n".join(md)
    return out, errs, n


out, errs, n = build()
if "--check" in sys.argv: errs += [f"{p.name} is out of date" for p, t in out.items() if not p.exists() or p.read_text() != t]
elif not errs:
    for p, t in out.items(): p.write_text(t)
print("\n".join(errs)); print(f"lost places: {len(T)} talks, {n} lines; {len(errs)} errors"); sys.exit(bool(errs))
