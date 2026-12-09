#!/usr/bin/env python3
"""Radio-free street ambience: short overheard exchanges between trades, per district and time of day.
Writes content/dialogue/amb_street_<key>.json and content/triggers/street_<key>.json (overhear, repeatable, cooldown).
Same shape as the subway grates in build_world_b.py. Lines are lead-neutral, 90 characters or fewer, 1974-checked.
Run, then validate with content.py --check, usspell.py, continuity.py, trademark_scan.py."""
import json
from pathlib import Path

C = Path(__file__).resolve().parents[2] / "content"
DAY, NIGHT, DAWN, EVE, LUNCH, LATE = (["08:00", "18:00"], ["20:00", "03:00"], ["04:30", "08:00"],
                                      ["17:00", "21:00"], ["11:30", "14:30"], ["22:00", "04:00"])

# (key, intersection, time window, context, [(archetype, emotion, line), ...])
X = [
 ("garment_racks", "W 37th St & 7th Ave", DAY, "Seventh Avenue, two pushboys jamming racks through the crosswalk.",
  [("garment_pushboy", "annoyed", "Who loaded this rack? Half the sleeves are dragging in the gutter."),
   ("garment_pushboy", "dry", "Same guy who's gonna pay for 'em. Push.")]),
 ("garment_watch", "W 38th St & 7th Ave", NIGHT, "Two night watchmen share a cigarette by a loading dock.",
  [("night_watchman", "low", "Third time this month somebody tried the loading door on Thirty-Eighth."),
   ("night_watchman", "dry", "Tried it, or had a key?"),
   ("night_watchman", "low", "That's what I'd like to know.")]),
 ("flowers", "W 28th St & 6th Ave", DAWN, "Flower district at first light, wholesalers hosing the sidewalk.",
  [("florist_wholesaler", "brisk", "Gladiolas went up a dime a bunch. Funerals don't haggle, so I don't either."),
   ("florist_wholesaler", "wry", "June's all weddings. Weddings haggle.")]),
 ("furs", "W 29th St & 7th Ave", DAY, "Fur district loft window open to the heat.",
  [("fur_worker", "weary", "Ninety in the shade and we're nailing mink. God has a sense of humor."),
   ("fur_worker", "dry", "God's got air-conditioning. Ask Kallis.")]),
 ("herald_shoppers", "W 34th St & Broadway", DAY, "Two shoppers outside the Herald Square store windows.",
  [("shopper", "outraged", "They want forty dollars for a pantsuit. Forty! I'll make one."),
   ("shopper", "dry", "You said that about the drapes.")]),
 ("penn_porters", "W 31st St & 8th Ave", NIGHT, "Porters on a smoke break at the Penn Station taxi ramp.",
  [("penn_porter", "weary", "Last train up from Washington's late again. Forty minutes."),
   ("penn_porter", "wry", "Forty minutes late is on time for Washington.")]),
 ("deuce_seats", "W 42nd St & 8th Ave", NIGHT, "Under a grindhouse marquee, two regulars counting change.",
  [("deuce_crowd", "wry", "Three features, a buck and a half. Where else you gonna sleep for that?"),
   ("deuce_crowd", "dry", "My seat's got a spring in it. Ask me how I know.")]),
 ("deuce_marquee", "W 42nd St & Broadway", DAY, "A sign painter on a ladder, changing marquee letters.",
  [("sign_painter", "annoyed", "New picture Friday. Kung fu again. I'm running out of K's."),
   ("sign_painter", "dry", "Borrow from the Pharaoh. They're showing nothing but Swedish.")]),
 ("hack_stand", "W 44th St & Broadway", NIGHT, "Two cabbies leaning on their fenders at the hack stand.",
  [("cab_driver", "sour", "Took a fare out to Kennedy. Came back empty. An hour on the Van Wyck for nothing."),
   ("cab_driver", "wise", "Kennedy's a sucker's ride. Stay in Manhattan and eat.")]),
 ("hk_butcher", "W 45th St & 9th Ave", DAY, "Ninth Avenue butcher in his doorway, a regular with a string bag.",
  [("butcher", "apologetic", "Lamb's up again. Tell the house it's chicken till Labor Day."),
   ("hk_market", "firm", "The house eats what I cook. Same as always.")]),
 ("hk_stoop", "W 47th St & 10th Ave", NIGHT, "A tenement stoop, a couple in folding chairs.",
  [("stoop_wife", "angry", "That's the third time the super shut the water off. He wants us out."),
   ("stoop_husband", "tired", "He wants a cold beer. Same as me. Sit down."),
   ("stoop_wife", "firm", "You sit. I'm calling the city in the morning.")]),
 ("chelsea_purple", "W 23rd St & 8th Ave", EVE, "Two neighbors on a Chelsea stoop, looking up the block.",
  [("chelsea_stoop", "amused", "Somebody's painting the whole fourth floor of the Chelsea purple."),
   ("chelsea_stoop", "dry", "Inside or out?"),
   ("chelsea_stoop", "amused", "In there, does it matter?")]),
 ("laundromat", "W 21st St & 8th Ave", DAY, "A laundromat door propped open with a bucket.",
  [("laundry_customer", "annoyed", "Dryer ate my quarter. Second time. I'm keeping score."),
   ("laundry_customer", "helpful", "Kick it low, on the left. Everybody knows that.")]),
 ("chess", "W 40th St & 6th Ave", DAY, "Bryant Park chess tables, a hustler and his shill.",
  [("chess_hustler", "smooth", "Dollar a game. Two if you want me to pretend it's close."),
   ("chess_shill", "loud", "I beat him once. Nineteen sixty-nine. He still owes me the dollar.")]),
 ("park_night", "W 41st St & 6th Ave", LATE, "Bryant Park bench, a sleeper and a reader under one lamp.",
  [("park_sleeper", "grumpy", "Turn the page quieter. Some of us got an early bench."),
   ("night_reader", "dry", "Reading's quiet. Snoring isn't. Go back to sleep.")]),
 ("office_coffee", "E 42nd St & Madison Ave", LUNCH, "Office workers eating on a bank's front steps.",
  [("office_lunch_crowd", "sour", "They cut the coffee wagon. Budget. Now I bring a thermos like my father."),
   ("office_lunch_crowd", "dry", "Next they'll cut the windows. Save on glass.")]),
 ("gc_trains", "E 42nd St & Park Ave", EVE, "Commuters on the Grand Central steps, newspapers folded.",
  [("gc_commuter", "weary", "Five-fifty-two to Stamford. If it leaves on time I'll buy a lottery ticket."),
   ("gc_commuter", "dry", "The railroad's broke. Broke trains don't hurry.")]),
 ("beat_coffee", "W 30th St & 8th Ave", NIGHT, "Two patrolmen under a diner awning.",
  [("beat_cop", "indignant", "Since the Commission, the sergeant counts my coffees. My coffees!"),
   ("beat_cop", "dry", "So pay for 'em. Thirty cents. You'll live.")]),
 ("sro_hotplate", "W 29th St & Broadway", NIGHT, "Two SRO residents at an open window over Broadway.",
  [("sro_resident", "complaining", "Hot plate in four-ten again. Whole hall smells like kidney beans."),
   ("sro_resident", "wry", "Don't tell the desk. Next week it's your hot plate.")]),
 ("token", "W 33rd St & 6th Ave", DAY, "A subway token booth at the top of the stairs.",
  [("subway_rider", "wry", "One token. And a smile, if they still make 'em."),
   ("token_clerk", "flat", "Thirty-five cents for the token. The smile's extra.")]),
 ("trucks", "W 35th St & 8th Ave", DAWN, "Two delivery trucks double-parked, drivers on the curb.",
  [("truck_driver", "outraged", "Double-parked eleven minutes and I got a ticket in ten. That's a record."),
   ("truck_driver", "wise", "Cops can't take nothing now, so they write. Everybody's gotta eat.")]),
 ("counter", "W 36th St & 6th Ave", DAWN, "A lunch counter with its door open for the breeze.",
  [("lunch_counter_regular", "grumbling", "Two eggs, toast, coffee. Sixty-five cents. Last year it was fifty."),
   ("lunch_counter_regular", "dry", "Last year you had hair. Things change.")]),
 ("cleaners", "5th Ave & W 34th St", LATE, "Office cleaners at the side door of the Empire State Building.",
  [("office_cleaner", "weary", "Forty floors to go and they give me the one full of lawyers. Ashtrays everywhere."),
   ("office_cleaner", "dry", "Lawyers smoke because they know what's coming.")]),
 ("garden_fight", "W 33rd St & 7th Ave", EVE, "Outside Madison Square Garden before a fight card.",
  [("evening_commuter", "sour", "Fight at the Garden tonight. Twenty bucks for a seat behind a pillar."),
   ("evening_commuter", "dry", "For twenty bucks I'll punch you myself. Front row.")]),
]

for key, at, when, ctx, lines in X:
    assert len(lines) in (2, 3)
    for a, _, t in lines:
        assert len(t) <= 90, (key, len(t), t)
        assert (C / "npc_archetypes" / f"{a}.json").exists(), a
    d = {"id": f"dlg.amb_street_{key}", "context": ctx, "channel": "ambient",
         "lines": [{"id": f"l{i}", "speaker": f"npc.{a}", "emotion": e, "text": t} for i, (a, e, t) in enumerate(lines, 1)]}
    (C / "dialogue" / f"amb_street_{key}.json").write_text(json.dumps(d, ensure_ascii=False, indent=2) + "\n")
    t = {"id": f"trigger.street_{key}", "volume": {"at": at, "radius": 12},
         "when": {"flags": [], "time": when, "weather": ["clear", "overcast"]}, "once": False, "cooldownMin": 240,
         "do": [{"type": "overhear", "script": f"dlg.amb_street_{key}", "at": at, "radius": 12, "falloff": "soft"}]}
    (C / "triggers" / f"street_{key}.json").write_text(json.dumps(t, ensure_ascii=False, indent=2) + "\n")
print(f"overheard: {len(X)} exchanges, {sum(len(x[4]) for x in X)} lines")
