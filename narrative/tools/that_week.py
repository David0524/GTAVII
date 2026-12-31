#!/usr/bin/env python3
"""What the city talked about that week, summer 1974 (oversight, 25 Dec). Two-voice street talks tied to real dates.
Writes content/dialogue/amb_street_week_<key>.json, content/triggers/street_week_<key>.json and narrative/THAT_WEEK.md.  --check: up to date and in bounds.
Rules: every fact has a source in SRC; public events only, no private person; nobody knows how it will end; no slogans or lyrics. Show titles are plain facts."""
import json, re, sys
from pathlib import Path
R = Path(__file__).resolve().parents[2]; C = R / "content"
M, W, A, O = "male", "female", "adult", "older"
ANY, DRY = ["clear", "overcast", "rain"], ["clear", "overcast"]
T = [  # key, corner, hours, weather, dates or None, context, lines, source keys
 ("misbegotten", "W 43rd St & Broadway", ["17:00", "20:00"], ANY, ["1974-07-08", "1974-07-12"], "Two theatergoers below the theater blocks, the last week before a play's summer break.",
  [("evening_commuter", W, A, "informed", "The Silent Supper shuts Saturday. Just for the summer. They need the rest."),
   ("evening_commuter", M, O, "sympathetic", "I saw it. I needed the rest.")], ["moon"]),
 ("raisin", "W 42nd St & 7th Ave", ["17:30", "20:00"], ANY, None, "Two office workers on their way up to a show.",
  [("office_lunch_crowd", W, A, "eager", "I've got two for Six in Two Rooms. It won everything."),
   ("office_lunch_crowd", W, O, "warm", "Bring a handkerchief. I called my mother from the lobby.")], ["raisin", "tony"]),
 ("pippin", "W 43rd St & 7th Ave", ["12:00", "18:00"], ANY, None, "Two friends with one pair of balcony tickets.",
  [("shopper", M, A, "proud", "Two for Nephew. Last row of the balcony."),
   ("shopper", W, A, "doubtful", "Can you see anything?"),
   ("shopper", M, A, "loyal", "Hats, mostly. Very good hats.")], ["pippin"]),
 ("grease", "W 38th St & 7th Ave", ["11:30", "14:00"], DRY, "weekday", "Two garment workers at lunch.",
  [("garment_cutter", W, A, "amused", "My sister's been to Ducktail four times."),
   ("garment_cutter", M, O, "puzzled", "Does it change?"),
   ("garment_cutter", W, A, "fond", "No. She does. She comes home singing.")], ["grease"]),
 ("hearings", "W 34th St & 7th Ave", ["18:30", "21:30"], ANY, ["1974-07-24", "1974-07-30"], "Two commuters at a store window full of television sets, the committee on every one.",
  [("evening_commuter", M, O, "absorbed", "Thirty-eight of them, one after another. Every one brought a speech."),
   ("evening_commuter", W, A, "wry", "It's my family at Thanksgiving. Who's the one in trouble?"),
   ("evening_commuter", M, O, "flat", "He's not there. He's never there.")], ["hearings"]),
 ("the_vote", "8th Ave & W 34th St", ["09:00", "20:00"], ANY, ["1974-07-28", "1974-07-28"], "The Sunday after the committee's first vote. Two men over one newspaper.",
  [("lunch_counter_regular", M, O, "reading", "Twenty-seven to eleven."),
   ("lunch_counter_regular", M, A, "hopeful", "The Mets?"),
   ("lunch_counter_regular", M, O, "dry", "The President.")], ["hearings"]),
 ("new_man", "6th Ave & W 33rd St", ["12:30", "18:00"], ANY, ["1974-08-09", "1974-08-09"], "The Friday a new President was sworn in at noon. Two shoppers.",
  [("shopper", W, O, "matter-of-fact", "We got a new President at noon. I was buying stockings."),
   ("shopper", W, A, "curious", "How does he seem?"),
   ("shopper", W, O, "considering", "Tired. But they start that way now.")], ["noon"]),
 ("muggers", "8th Ave & W 40th St", ["19:00", "23:30"], ANY, ["1974-07-25", "1974-08-11"], "Two people coming from a new picture about a man with a gun.",
  [("deuce_crowd", M, A, "worked up", "So this fella walks around the park at night and shoots muggers."),
   ("deuce_crowd", W, A, "dry", "In the picture, or on the way here?"),
   ("deuce_crowd", M, A, "thoughtful", "My cousin says they clapped at his. At mine, somebody ate.")], ["deathwish"]),
 ("ten_days", "W 27th St & 8th Ave", ["17:00", "21:00"], DRY, ["1974-07-31", "1974-07-31"], "The last evening of a hot July. A stoop.",
  [("stoop_wife", W, O, "announcing", "That's ten days over ninety this month."),
   ("stoop_husband", M, O, "weary", "You counted?"),
   ("stoop_wife", W, O, "flat", "I ironed.")], ["heat"]),
 ("dividend", "Madison Ave & E 26th St", ["10:00", "16:00"], DRY, "weekday", "A bench by the park. An older woman with one share certificate and a lot to say.",
  [("shopper", W, O, "indignant", "Eighty-nine years the electric company paid me my quarter. This spring, nothing."),
   ("shopper", M, O, "impressed", "You had it eighty-nine years?"),
   ("shopper", W, O, "dignified", "My family. Don't be smart. And the bill went up.")], ["coned"]),
 ("half_fare", "6th Ave & W 34th St", ["10:00", "19:00"], ANY, "weekend", "Two riders by the subway stairs.",
  [("subway_rider", M, O, "pleased", "Sundays they let you ride for half. I go to Coney Island and look at it."),
   ("subway_rider", W, A, "curious", "You don't swim?"),
   ("subway_rider", M, O, "content", "For half? I look.")], ["halffare"]),
 ("gold_street", "W 34th St & 5th Ave", ["19:30", "20:12"], DRY, ["1974-07-11", "1974-07-14"], "A driver leaning on a parked cab, and somebody waiting for a bus. A hint for wonder 29.",
  [("cab_driver", M, O, "confiding", "Quarter past eight, the sun sits down at the end of this street. Right in the middle."),
   ("shopper", W, A, "doubtful", "It goes down every night."),
   ("cab_driver", M, O, "patient", "Sure. Most nights it hits a building.")], ["sun34"]),
 ("same_bag", "9th Ave & W 41st St", ["10:00", "18:00"], ANY, ["1974-08-12", "1974-09-01"], "Two neighbors with shopping, comparing receipts.",
  [("hk_market", W, O, "grim", "Same bag. Same store. Same tomatoes. Two dollars more than Easter."),
   ("hk_market", W, A, "practical", "Buy less."),
   ("hk_market", W, O, "grim", "I did. That's with less.")], ["prices"]),
]
SRC = {
 "moon": ("Invented title. Behind it: A Moon for the Misbegotten paused from July 13 to September 3, 1974.", "Internet Broadway Database, seen by building research as a search summary only", "one summary, not seen directly"),
 "raisin": ("Invented title. Behind it: Raisin played October 1973 to January 1975, W 46th St.", "city landmark report LP-1333", "firm"),
 "tony": ("Raisin was named best musical on April 21, 1974.", "https://tonyawards.com/history/year-by-year/1974", "firm"),
 "pippin": ("Invented title. Behind it: Pippin played 1972 to 1977, W 45th St.", "Wikipedia, Imperial Theatre", "good"),
 "grease": ("Invented title. Behind it: Grease played 1972 to 1980, W 45th St.", "city landmark report LP-1372", "firm"),
 "hearings": ("The House committee (38 members) debated on television on July 24, 25, 26, 27, 29 and 30, 1974; first vote 27 to 11 on Saturday, July 27.", "https://www.govinfo.gov/content/pkg/GPO-HPREC-DESCHLERS-V3/html/GPO-HPREC-DESCHLERS-V3-5-5-2.htm ; https://jurist.org/thisday/2009/07/27/house-judiciary-committee-voted-to-impeach-president-nixon", "firm; no session on Sunday the 28th"),
 "noon": ("The new President was sworn in about noon on Friday, August 9, 1974.", "https://www.fordlibrarymuseum.gov/LIBRARY/document/0036/pdd740809.pdf", "firm"),
 "deathwish": ("A film about a man who shoots muggers opened in New York on July 24, 1974. The talk doesn't name it.", "https://catalog.afi.com/Film/54021-DEATH-WISH", "date firm; the clapping is hearsay in the talk too, no source found"),
 "heat": ("Central Park had ten days of 90 degrees or more in July 1974 (one in June, five in August).", "https://www.weather.gov/media/okx/Climate/CentralPark/90DegreeDays.pdf", "firm; the days themselves are not listed, so the talk plays on the 31st only"),
 "coned": ("The electric company left out its dividend in the second quarter of 1974, the first time in 89 years.", "https://ir.lawnet.fordham.edu/ulj/vol3/iss3/5 and a 1974 hearing, seen in a search", "good"),
 "halffare": ("Sunday half fare existed by May 1974 and ended on May 1, 1980.", "https://rosap.ntl.bts.gov/view/dot/30111/dot_30111_DS1.pdf ; https://nycsubway.org/wiki/The_New_York_Transit_Authority_in_the_1980s", "good; how it was paid was not found, so nobody explains it"),
 "sun34": ("From July 11 to 14, 1974, the sun set in line with 34th Street at about 20:15 to 20:22.", "computed by weather from the sun's path (claude/weather-74, 34c194d6b)", "good; pictures were made for July 13 only"),
 "prices": ("Consumer prices rose 12 percent in 1974 and 1.3 percent in August alone, meat among the causes.", "federal price release for August 1974 and a 1975 congressional report, seen in a search", "good; two dollars on a bag is our estimate"),
}
KNOW = re.compile(r"\b(someday|some day|one day|won't last|be gone|goodbye|remember this|years from now|these days)\b", re.I)


def build():
    out, errs, n = {}, [], 0
    md = [f"# That week: {len(T)} street talks on real dates", "", "> Built by `narrative/tools/that_week.py`; don't edit by hand.", ""]
    for key, at, when, wx, day, ctx, lines, src in T:
        L = []
        for i, (a, v, age, emo, t) in enumerate(lines, 1):
            n += 1
            if len(t) > 90: errs.append(f"{key} l{i}: {len(t)} characters")
            if KNOW.search(t): errs.append(f"{key} l{i}: knows the future")
            if not (C / "npc_archetypes" / f"{a}.json").exists(): errs.append(f"{key}: no archetype {a}")
            L.append({"id": f"l{i}", "speaker": f"npc.{a}", "emotion": emo, "text": t, "voice": v, "age": age, "part": "a" if i % 2 else "b"})
        errs += [f"{key}: no source {s}" for s in src if s not in SRC]
        sid = f"dlg.amb_street_week_{key}"
        out[C / "dialogue" / f"amb_street_week_{key}.json"] = json.dumps({"id": sid, "context": ctx, "channel": "ambient", "priority": "ambient", "lines": L}, ensure_ascii=False, indent=2) + "\n"
        w = {"flags": [], "time": when, "weather": wx}
        if isinstance(day, list): w["dateRange"] = day
        elif day: w["days"] = day
        out[C / "triggers" / f"street_week_{key}.json"] = json.dumps(
            {"id": f"trigger.street_week_{key}", "volume": {"at": at, "radius": 12}, "when": w, "once": isinstance(day, list), "cooldownMin": 1440,
             "do": [{"type": "overhear", "script": sid, "at": at, "radius": 12, "falloff": "soft"}]}, ensure_ascii=False, indent=2) + "\n"
        d = "" if not day else ", " + (day if isinstance(day, str) else " to ".join(dict.fromkeys(day)))
        md += [f"## {at}, {when[0]} to {when[1]}{d}", "", f"*{ctx}*", ""] + [f"- {x[4]}" for x in lines] + [""] + [f"Fact: {SRC[s][0]} Source: {SRC[s][1]}. How sure: {SRC[s][2]}." for s in src] + [""]
    out[R / "narrative/THAT_WEEK.md"] = "\n".join(md)
    return out, errs, n


out, errs, n = build()
if "--check" in sys.argv: errs += [f"{p.name} is out of date" for p, t in out.items() if not p.exists() or p.read_text() != t]
elif not errs:
    for p, t in out.items(): p.write_text(t)
print("\n".join(errs)); print(f"that week: {len(T)} talks, {n} lines; {len(errs)} errors"); sys.exit(bool(errs))
