#!/usr/bin/env python3
"""Forty overheard talks by neighborhood, summer 1974 (oversight, 25 Dec): rent, the mayor, the heat, Nixon and the Mets by date, where to eat.
Writes content/dialogue/amb_street_nb_<key>.json, content/triggers/street_nb_<key>.json and narrative/CORNER_TALK.md.   --check: up to date and in bounds.
Sim: 15 to 20 corners with several talks each, chosen by hour, date and weather. Format agreed with audio: npc.* archetypes, voice, age, part a/b. A dated fact needs a source in SRC; talks without one are invented small talk."""
import json, re, sys
from pathlib import Path
R = Path(__file__).resolve().parents[2]; C = R / "content"
M, W, A, O = "male", "female", "adult", "older"
ANY, DRY = ["clear", "overcast", "rain"], ["clear", "overcast"]
def on(a, b=None): return [f"1974-{a}", f"1974-{b or a}"]
T = [("Chelsea", [
 ("walk_home", "W 24th St & 9th Ave", ["20:00", "22:30"], DRY, None, "Windows open the length of the block, every set on the same program.",
  [("chelsea_resident", M, O, "pleased", "I walked home from Seventh and didn't miss a word. Every window had it on."), ("chelsea_stoop", W, O, "eager", "So who did it?"), ("chelsea_resident", M, O, "casual", "The brother. Somewhere around Eighth.")], []),
 ("the_fold", "W 25th St & 8th Ave", ["11:30", "21:00"], ANY, None, "Two neighbors outside La Perla de Cantón.",
  [("chelsea_resident", W, A, "explaining", "Left side of the menu's Cuban. Right side's Chinese."), ("chelsea_resident", M, A, "hungry", "What do you get?"), ("chelsea_resident", W, A, "certain", "I order from the fold.")], []),
 ("new_law", "W 25th St & 8th Ave", ["17:00", "21:00"], DRY, on("07-01", "07-31"), "Two tenants, the month the rent law changed.",
  [("chelsea_stoop", M, O, "explaining", "Three years, somebody moved out, the landlord could ask what he liked."), ("chelsea_resident", W, A, "hopeful", "And now?"), ("chelsea_stoop", M, O, "content", "Now there's a law. He's very hurt.")], ["rent"]),
 ("penny_more", "W 23rd St & 8th Ave", ["09:00", "19:00"], ANY, on("07-01", "07-07"), "Two shoppers with bags, the first week of the higher city sales tax.",
  [("shopper", M, O, "grumbling", "Another penny on the dollar since Monday. They say it's temporary."), ("shopper", W, O, "dry", "So was my husband's cough. That was 1951.")], ["tax"]),
 ("hot_water", "W 25th St & 8th Ave", ["07:00", "10:00"], ANY, None, "Two tenants on their way out in the morning.",
  [("chelsea_resident", W, A, "tired", "The super says the hot water's coming."), ("chelsea_stoop", M, O, "dry", "In July it's coming. In January it's on its way.")], [])]),
 ("Penn South and Ninth Avenue", [
 ("bench_vote", "W 25th St & 9th Ave", ["10:00", "18:00"], DRY, None, "Two co-op neighbors on the morning after a meeting.",
  [("penn_south_neighbor", W, O, "worn out", "Two hours we voted on the color of the benches."), ("penn_south_neighbor", M, O, "curious", "What won?"), ("penn_south_neighbor", W, O, "flat", "Green. They were green.")], []),
 ("three_accounts", "W 24th St & 9th Ave", ["10:00", "15:00"], ["clear"], "weekday", "A hot noon outside Old Guilder Savings, which has air-conditioning.",
  [("shopper", W, O, "sly", "It's sixty-eight degrees in that bank. I've opened three accounts."), ("shopper", M, A, "amused", "How much is in them?"), ("shopper", W, O, "satisfied", "A dollar each. You can't rent a fan for that.")], []),
 ("fan_or_window", "W 25th St & 9th Ave", ["20:00", "23:30"], ["clear"], None, "Two neighbors on a bench who should be in bed.",
  [("penn_south_neighbor", M, O, "weary", "She wants the fan. I want the window."), ("penn_south_neighbor", W, A, "sympathetic", "So what do you do?"), ("penn_south_neighbor", M, O, "resigned", "We lie there and discuss it.")], []),
 ("the_air", "W 25th St & 9th Ave", ["10:00", "17:00"], DRY, None, "Two older neighbors with shopping.",
  [("penn_south_neighbor", W, O, "skeptical", "My son the dentist moved to Long Island. For the air."), ("penn_south_neighbor", M, O, "puzzled", "What does he do with it?")], []),
 ("five_in_a_row", "W 24th St & 9th Ave", ["07:00", "12:00"], ANY, on("07-31"), "The morning after the Mets' fifth win running.",
  [("lunch_counter_regular", M, O, "low", "The Mets. Five in a row."), ("lunch_counter_regular", W, O, "alarmed", "Don't say it out loud!"), ("lunch_counter_regular", M, O, "guilty", "I told the cat. The cat got nervous.")], ["mets"])]),
 ("Flowers and furs", [
 ("two_dozen", "W 28th St & 6th Ave", ["05:30", "09:30"], ANY, "weekday", "Two flower dealers over an order slip.",
  [("florist_wholesaler", M, O, "reading", "Two dozen red, no card, and he wants them by ten."), ("florist_wholesaler", W, A, "certain", "Guilty."), ("florist_wholesaler", M, O, "reading on", "He'll pay extra for nine.")], []),
 ("cloth_coat", "W 29th St & 7th Ave", ["12:00", "18:00"], DRY, "weekday", "Two fur workers on their break.",
  [("fur_worker", M, O, "rueful", "Thirty years I sew mink. My wife's got a cloth coat."), ("fur_worker", W, A, "curious", "Does she mind?"), ("fur_worker", M, O, "sheepish", "She sewed it herself. To make a point.")], []),
 ("proud_lamb", "W 29th St & 7th Ave", ["11:00", "14:00"], ANY, "weekday", "Two fur workers deciding on lunch.",
  [("fur_worker", M, A, "hungry", "The counter's got lamb today."), ("fur_worker", W, O, "unmoved", "The counter's got lamb every day."), ("fur_worker", M, A, "respectful", "Today he's proud of it.")], []),
 ("the_forest", "W 28th St & 6th Ave", ["11:00", "16:00"], ["clear"], None, "Outside a florist with a walk-in cooler.",
  [("shopper", W, A, "confessing", "I go in for the cold, and I come out with a fern."), ("shopper", M, A, "amused", "How many is that?"), ("shopper", W, A, "calm", "I live in a forest.")], []),
 ("eight_nothing", "W 29th St & 7th Ave", ["13:00", "20:00"], ANY, on("07-24", "07-25"), "The Supreme Court has ruled that the President must hand over his tapes.",
  [("fur_worker", W, O, "impressed", "Eight to nothing. He has to hand over the tapes."), ("fur_worker", M, O, "surprised", "He picked some of those judges himself."), ("fur_worker", W, O, "dry", "Eight to nothing.")], ["court"])]),
 ("The Garment District", [
 ("whole_line", "W 39th St & 7th Ave", ["11:30", "14:30"], ANY, "weekday", "Two garment workers after lunch at Zelnick's.",
  [("garment_cutter", W, A, "shaken", "I asked for mayonnaise."), ("garment_cutter", M, O, "horrified", "At Zelnick's?"), ("garment_cutter", W, A, "haunted", "The whole line turned around.")], []),
 ("which_friday", "W 36th St & 8th Ave", ["10:00", "17:00"], ANY, "weekday", "Two small dealers with the same slow customer.",
  [("wholesaler", M, O, "sour", "He's late with the money again. He says Friday."), ("wholesaler", W, A, "patient", "So wait till Friday."), ("wholesaler", M, O, "flat", "He never says which.")], []),
 ("pressing_table", "W 36th St & 8th Ave", ["12:00", "18:00"], ["clear"], "weekday", "Two workers out of a pressing room for five minutes.",
  [("garment_cutter", M, A, "wilting", "It's a hundred and four by the pressing table. I try to think about February."), ("garment_cutter", W, O, "interested", "Does it help?"), ("garment_cutter", M, A, "defeated", "Then I remember the radiator.")], []),
 ("new_car", "W 36th St & 8th Ave", ["16:30", "19:00"], ANY, "weekday", "Two workers after a talk from the owner.",
  [("garment_cutter", W, A, "suspicious", "He came down to tell us business is bad."), ("garment_cutter", M, O, "knowing", "What did he come in?"), ("garment_cutter", W, A, "dry", "It's new. It's blue.")], []),
 ("own_tape", "W 39th St & 7th Ave", ["08:00", "19:00"], ANY, on("08-06", "08-07"), "The President's own transcripts are in the papers.",
  [("office_lunch_crowd", M, A, "amazed", "So he knew. It's in the paper. It's on his own tape."), ("office_lunch_crowd", W, O, "baffled", "Who tapes himself?"), ("office_lunch_crowd", M, A, "thoughtful", "I don't even like my voice on the phone.")], ["tapes"])]),
 ("Penn Station and the Garden", [
 ("both_lost", "W 33rd St & 8th Ave", ["06:30", "11:30"], ANY, on("08-09"), "The morning after the resignation speech.",
  [("evening_commuter", M, O, "gloomy", "The President quit and the Mets lost."), ("evening_commuter", W, A, "curious", "Which one did you watch?"), ("evening_commuter", M, O, "serious", "The Mets. They might've needed me.")], ["speech", "mets"]),
 ("ran_too", "W 31st St & 8th Ave", ["16:30", "20:00"], ANY, "weekday", "Two commuters comparing methods.",
  [("evening_commuter", W, A, "curious", "How do you know which track before they call it?"), ("evening_commuter", M, A, "confident", "People run. I run with them. I've seen a lot of Trenton.")], []),
 ("the_roof", "W 33rd St & 8th Ave", ["18:00", "23:00"], ANY, None, "Two people outside the Garden with free tickets.",
  [("evening_commuter", W, A, "dry", "My boss gave me his seats. I know why."), ("evening_commuter", M, A, "hopeful", "Can you see the ring?"), ("evening_commuter", W, A, "flat", "I can see the roof. I could fix the roof.")], []),
 ("twelve_days", "W 31st St & 8th Ave", ["09:00", "18:00"], ANY, None, "Two neighbors near the big post office.",
  [("sro_resident", W, O, "indignant", "Twelve days, this letter. From Brooklyn!"), ("sro_resident", M, O, "curious", "What's it say?"), ("sro_resident", W, O, "flat", "'See you Sunday.' He came. He never mentioned it.")], []),
 ("shoreline", "W 33rd St & 8th Ave", ["08:00", "20:00"], ANY, on("08-18"), "The Sunday after a record rain.",
  [("shopper", M, A, "informed", "Almost three inches yesterday. That's the record for the date."), ("shopper", W, O, "unimpressed", "Come see my basement. It's got a shoreline.")], ["rain"])]),
 ("Herald Square and Broadway", [
 ("past_the_hats", "W 35th St & 6th Ave", ["10:00", "18:30"], ANY, None, "Two shoppers with one small bag and one round box.",
  [("shopper", W, O, "aggrieved", "They moved the stockings. Now you have to walk past the hats."), ("shopper", M, O, "calm", "So walk past them."), ("shopper", W, O, "dignified", "I own a hat.")], []),
 ("two_clocks", "W 32nd St & Broadway", ["11:00", "20:00"], DRY, None, "Two friends who have finally found each other.",
  [("shopper", M, A, "defensive", "I said meet me under the clock."), ("shopper", W, A, "cool", "There are two clocks."), ("shopper", M, A, "working it out", "So we were both on time. For an hour.")], []),
 ("just_home", "W 32nd St & Broadway", ["08:00", "20:00"], ANY, on("08-15"), "The day after the Mets took three straight from Los Angeles.",
  [("lunch_counter_regular", M, A, "glowing", "Three straight off Los Angeles!"), ("lunch_counter_regular", W, O, "surprised", "So they're good again?"), ("lunch_counter_regular", M, A, "honest", "No. They had company, and they behaved.")], ["mets"]),
 ("nobody_hired", "W 35th St & 6th Ave", ["09:00", "18:00"], ANY, "weekday", "Two office workers over the city news.",
  [("office_lunch_crowd", W, A, "reading", "The mayor says the city isn't hiring anybody."), ("office_lunch_crowd", M, O, "interested", "So the payroll's smaller?"), ("office_lunch_crowd", W, A, "reading on", "Bigger. Nobody can explain it. They'd have to hire somebody.")], ["freeze"]),
 ("looks_up", "W 32nd St & Broadway", ["09:30", "17:30"], DRY, "weekday", "Two dealers watching a third across the street.",
  [("wholesaler", M, O, "admiring", "Monday he sold wigs. Today it's umbrellas."), ("wholesaler", W, A, "curious", "How does he know?"), ("wholesaler", M, O, "admiring", "He looks up. Then he looks at your hair.")], [])]),
 ("Forty-Second Street", [
 ("grace", "W 41st St & 8th Ave", ["21:25", "23:59"], ANY, on("08-08"), "Minutes after the President's resignation speech.",
  [("deuce_crowd", W, O, "quiet", "Sixteen minutes. And then he's not the President."), ("deuce_crowd", M, A, "correcting", "Tomorrow at noon."), ("deuce_crowd", W, O, "quiet", "My father took longer to say grace.")], ["speech"]),
 ("the_schedule", "W 41st St & 8th Ave", ["10:00", "23:00"], ANY, None, "Two travelers outside the bus terminal.",
  [("bus_terminal_crowd", W, A, "dry", "Six men asked if I was lonely. I said I'm waiting for the Scranton bus."), ("bus_terminal_crowd", M, O, "concerned", "Did that work?"), ("bus_terminal_crowd", W, A, "dry", "Two of them were from Scranton.")], []),
 ("nobody_asks", "W 41st St & 8th Ave", ["00:00", "05:00"], ANY, None, "A cabdriver and a night cleaner on a place to eat.",
  [("cab_driver", M, O, "fond", "Four in the morning, coffee and a roll. Nobody asks you to leave."), ("office_cleaner", W, A, "interested", "How's the food?"), ("cab_driver", M, O, "honest", "Nobody asks that, either.")], [])]),
 ("Fifth and Madison", [
 ("ten_steps", "5th Ave & W 36th St", ["10:00", "18:00"], DRY, None, "Two visitors looking up.",
  [("holiday_stroller", W, A, "let down", "That's the Empire State? I thought it'd be taller."), ("holiday_stroller", M, O, "patient", "You're looking at the wrong one. Look behind it."), ("holiday_stroller", W, A, "awed", "Oh.")], []),
 ("client_lunch", "5th Ave & W 36th St", ["15:30", "17:30"], ANY, "weekday", "Two office workers looking at a watch.",
  [("office_lunch_crowd", W, A, "worried", "He took the client to lunch at noon."), ("office_lunch_crowd", M, O, "checking", "It's going very well or very badly."), ("office_lunch_crowd", W, A, "resigned", "With him it's the same bill.")], []),
 ("two_lions", "5th Ave & W 41st St", ["10:00", "19:00"], DRY, None, "Two people at the library steps.",
  [("holiday_stroller", M, O, "informed", "The left lion's Patience. The right one's Fortitude."), ("holiday_stroller", W, A, "curious", "What's the difference?"), ("holiday_stroller", M, O, "certain", "One waits for the crosstown bus. The other one gets on it.")], ["lions"])]),
 ("Ninth Avenue and Hell's Kitchen", [
 ("say_hello", "W 39th St & 9th Ave", ["08:00", "18:00"], DRY, None, "A tomato stand.",
  [("hk_market", M, O, "stern", "Don't squeeze."), ("hk_market", W, O, "innocent", "I'm not squeezing. I'm saying hello."), ("hk_market", M, O, "stern", "Say it with your eyes.")], []),
 ("roof_lamp", "W 39th St & 9th Ave", ["21:00", "23:59"], ["clear"], None, "Two tenants on a hot night, everybody else already upstairs.",
  [("hk_tenant", M, A, "sweating", "How's the roof tonight?"), ("hk_tenant", W, O, "envious", "Full. Four-B took the good corner. They brought a lamp."), ("hk_tenant", M, A, "impressed", "They're staying till September.")], []),
 ("labor_day", "W 43rd St & 9th Ave", ["09:00", "20:00"], ANY, on("09-02"), "Labor Day. Two neighbors with nowhere to be.",
  [("hk_tenant", W, A, "cheerful", "It's Labor Day. What are you doing?"), ("hk_tenant", M, O, "content", "Nothing. I worked all year for it.")], []),
 ("won_one", "W 43rd St & 9th Ave", ["08:00", "14:00"], ANY, on("07-05"), "The morning after the Mets' holiday doubleheader.",
  [("hk_tenant", M, O, "even", "The Mets won one and lost one. Both on the Fourth."), ("hk_tenant", W, O, "practical", "So nobody's happy."), ("hk_tenant", M, O, "even", "So nobody's surprised.")], ["mets"])]),
]
SRC = {
 "tax": ("New York City's sales tax went from 3 to 4 percent on July 1, 1974, a Monday, and was promised as temporary.", "tax.ny.gov; Gotham Gazette", "good"),
 "rent": ("A flat vacated after June 30, 1971 left rent control, and the owner could set a market rent. The Emergency Tenant Protection Act of 1974 (Laws of 1974, chapter 576) put such flats back under regulation.", "NYC Rent Guidelines Board, history of the board, https://rentguidelinesboard.cityofnewyork.us/wp-content/uploads/2020/01/historyoftheboard.pdf", "good on the change and the year; the day it took effect is not in that text, so nobody names one, and the talk plays all July"),
 "freeze": ("In 1974 the mayor froze city hiring, and the payroll still grew.", "found in a search for this list", "fair; he isn't named"),
 "court": ("On July 24, 1974 the Supreme Court ruled 8 to 0 that the President must hand over the tapes. Three of the eight were his own choices.", "Supreme Court, United States v. Nixon; the three from general knowledge", "good"),
 "tapes": ("On August 5, 1974 the White House gave out transcripts showing he had known since June 1972.", "public record", "good"),
 "speech": ("He announced his resignation on August 8, 1974 at 9:01 p.m., in about 16 minutes, effective at noon the next day.", "public record", "good"),
 "rain": ("2.86 inches of rain fell on August 17, 1974, the record for that date.", "extremeweatherwatch", "good"),
 "mets": ("July 4: one won, one lost, against Philadelphia. July 26 to 30: five wins running. August 8: lost 3 to 4 at Pittsburgh, a night game that began at 7:35 and was lost in the ninth, so it could be on during the 9:01 speech. August 12 to 14: three straight from Los Angeles.", "statscrew, 1974 game results; for August 8 also https://www.baseball-reference.com/boxes/PIT/PIT197408080.shtml, seen in a search", "good"),
 "lions": ("The library's lions: Patience on the south side, Fortitude on the north. Facing the steps, Patience is on the left.", "general knowledge, not looked up for this list", "good"),
}
KNOW = re.compile(r"\b(someday|some day|one day|won't last|be gone|goodbye|remember this|years from now|these days)\b", re.I)


def build():
    out, errs, n, k, seen = {}, [], 0, 0, set()
    md = ["# Corner talk: forty overheard talks by neighborhood", "", "> Built by `narrative/tools/corner_talk.py`; don't edit by hand.", ""]
    for hood, talks in T:
        md += [f"## {hood}", ""]
        for key, at, when, wx, day, ctx, lines, src in talks:
            L = []; k += 1; parts = {}
            if key in seen: errs.append(f"{key}: twice")
            seen.add(key)
            for i, (a, v, age, emo, t) in enumerate(lines, 1):
                n += 1; who = parts.setdefault((a, v, age), "ab"[min(len(parts), 1)])
                if len(t) > 90: errs.append(f"{key} l{i}: {len(t)} characters")
                if KNOW.search(t): errs.append(f"{key} l{i}: knows the future")
                if not (C / "npc_archetypes" / f"{a}.json").exists(): errs.append(f"{key}: no archetype {a}")
                L.append({"id": f"l{i}", "speaker": f"npc.{a}", "emotion": emo, "text": t, "voice": v, "age": age, "part": who})
            if len(parts) != 2: errs.append(f"{key}: {len(parts)} voices, not 2")
            errs += [f"{key}: no source {s}" for s in src if s not in SRC]
            sid = f"dlg.amb_street_nb_{key}"
            out[C / "dialogue" / f"amb_street_nb_{key}.json"] = json.dumps({"id": sid, "context": ctx, "channel": "ambient", "priority": "ambient", "lines": L}, ensure_ascii=False, indent=2) + "\n"
            w = {"flags": [], "time": when, "weather": wx}
            if isinstance(day, list): w["dateRange"] = day
            elif day: w["days"] = day
            out[C / "triggers" / f"street_nb_{key}.json"] = json.dumps(
                {"id": f"trigger.street_nb_{key}", "volume": {"at": at, "radius": 12}, "when": w, "once": isinstance(day, list), "cooldownMin": 720,
                 "do": [{"type": "overhear", "script": sid, "at": at, "radius": 12, "falloff": "soft"}]}, ensure_ascii=False, indent=2) + "\n"
            d = "" if not day else ", " + (day if isinstance(day, str) else " to ".join(dict.fromkeys(day)))
            md += [f"### {at}, {when[0]} to {when[1]}{d}", "", f"*{ctx}*", ""] + [f"- {x[4]}" for x in lines] + [""]
            for s in src: md += [f"Fact: {SRC[s][0]} Source: {SRC[s][1]}. How sure: {SRC[s][2]}.", ""]
    corners = len({t[1] for _, ts in T for t in ts})
    if not 15 <= corners <= 20: errs.append(f"{corners} corners; sim wants 15 to 20")
    if k != 40: errs.append(f"{k} talks, not 40")
    out[R / "narrative/CORNER_TALK.md"] = "\n".join(md)
    return out, errs, n


out, errs, n = build()
if "--check" in sys.argv: errs += [f"{p.name} is out of date" for p, t in out.items() if not p.exists() or p.read_text() != t]
elif not errs:
    for p, t in out.items(): p.write_text(t)
print("\n".join(errs)); print(f"corner talk: 40 talks, {n} lines; {len(errs)} errors"); sys.exit(bool(errs))
