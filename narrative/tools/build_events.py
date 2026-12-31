#!/usr/bin/env python3
"""Repeatable systemic street events (oversight, 3 Dec 2026): GTA V-style random events for the corners the density pass
filled, so those blocks keep happening after their one-off strangers are done.

Six events, each a side spec (kind side, systemic, repeatable) and a trigger (once: false, a cooldown, several spots).
All share a group cooldown (`group: "random_event"`; proposed to gameplay: at most one live at a time, 6 game-minutes
between any two). Adults only; no fail; ignoring is always fine; the choice to return or keep goods feeds heat the
same way enc_purse_snatch does. Writes content/side/ev_<key>.json and content/triggers/enc_ev_<key>.json.
Pay/start rows are exported to side_pay.py / side_start.py (PAY, START); archetypes to build_archetypes.py (ARCH)."""
import json
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
C = ROOT / "content"
OBJ_MAX, LINE_MAX = 40, 90


def O(id, type, text, **kw):
    return dict({"id": id, "type": type, "text": text}, **kw)


CHASE_MOBILE = ("One context button (climb/vault/tackle), auto-aligned. No precise timing. The quarry rubber-bands "
                "(never more than ~40 m ahead), so no timer fails the player.")
EV = []


def ev(key, title, spots, time, objectives, barks, *, money, minutes, cooldown, reward, archetypes, systems, mobile,
       outcomes, heat=0, traversal_kinds=None, note="", scenario=None):
    EV.append(dict(key=key, title=title, spots=spots, time=time, objectives=objectives, barks=barks, money=money,
                   minutes=minutes, cooldown=cooldown, reward=reward, archetypes=archetypes, systems=systems,
                   mobile=mobile, outcomes=outcomes, heat=heat, traversal_kinds=traversal_kinds, note=note, scenario=scenario))


THF, SHP = "npc.stickup_man", "npc.shopper"

# 1. Bag snatch from a bicycle (variant of Snatch on Thirty-Fourth, for the east side and the low 20s)
ev("bike_snatch", "Snatch and Pedal", ["E 31st St & Madison Ave", "E 24th St & Madison Ave", "E 38th St & Madison Ave", "W 23rd St & 6th Ave", "E 23rd St & Madison Ave"],
   ["09:00", "21:00"], [
    O("o1", "chase", "Catch the bike thief", target="npc.bike_snatcher", catchDistanceM=3, finish="tackle", lawful=True,
      traversalMobile=CHASE_MOBILE, barks="barks.chase_bystander",
      note="He rides a stolen delivery bicycle on the sidewalk; cutting across a corner or a stoop gains ground. A tackle spills him and the bag."),
    O("o2", "deliver", "Bag back to its owner", item="item.shopping_bag", to="{spot}", radius=15)],
   {"start": [SHP, "My bag! He took my bag! The bicycle, the bicycle!"],
    "caught": ["npc.bike_snatcher", "Take it! It's just shoes! Who steals shoes? I steal shoes."],
    "returned": [SHP, "You darling. Those are my sister's shoes. He'd have had to answer to her. Here, take it."],
    "kept": ["npc.passerby_witness", "Hey! That's not yours either! Somebody get a cop!"]},
   money=0, minutes=3, cooldown=120, reward="Owner's tip $10–30, or keep the bag (pawn $15–40; +1 heat if a witness sees)",
   archetypes=["npc.bike_snatcher", SHP], systems=["chase", "witness system", "traversal markup"],
   mobile="Bike speed is capped at a sprint; corners favour the player.",
   outcomes={"return": {"tip": [10, 30]}, "keep": {"item": "item.shopping_bag", "heatIfWitnessed": 1, "crime": "theft", "crimeVisible": True}},
   traversal_kinds=["vault", "stoop", "car_hood", "crowd_push", "cellar_doors"])

# 2. Car-radio thief (the 1970s NO RADIO sign era)
ev("no_radio", "No Radio", ["W 25th St & 9th Ave", "W 28th St & 9th Ave", "W 37th St & 9th Ave", "E 27th St & Madison Ave", "W 40th St & 8th Ave", "E 35th St, Madison–Park Ave"],
   ["20:00", "05:00"], [
    O("o1", "goto", "The man at the parked car", to="{spot}", radius=25,
      note="A thief has a car door jimmied and is prying out the dashboard radio. A hand-lettered NO RADIO sign sits in the next car's window."),
    O("o2", "chase", "Catch the radio thief", target=THF, catchDistanceM=3, finish="tackle", lawful=True,
      traversalMobile=CHASE_MOBILE, barks="barks.chase_bystander",
      note="If the player walks up quietly (crouch), the thief doesn't notice until 3 m: o2 completes on the spot."),
    O("o3", "deliver", "Radio back to the car's owner", item="item.car_radio", to="{spot}", radius=15,
      note="The owner leans out of a window above, in an undershirt. Keeping it: a fence pays $15, +1 heat if a witness saw.")],
   {"start": ["npc.window_neighbor", "Hey! Hey, that's Sal's Ostrander! He's got the radio out!"],
    "caught": [THF, "It's a radio! It don't even get FM! Come on!"],
    "returned": ["npc.window_neighbor", "Sal! Your radio's back! Some stranger! I know, I know!"],
    "kept": ["npc.window_neighbor", "Great. Now there's two of 'em. I'm calling Midtown Central."]},
   money=0, minutes=3, cooldown=150, reward="$10 from the owner, or $15 at a fence (+1 heat if seen)",
   archetypes=[THF, "npc.window_neighbor"], systems=["sneak", "chase", "fences", "witness system"],
   mobile="Sneaking is optional; the chase is generous.",
   outcomes={"return": {"tip": [10, 10]}, "keep": {"item": "item.car_radio", "fence": 15, "heatIfWitnessed": 1, "crime": "theft", "crimeVisible": True}},
   traversal_kinds=["vault", "car_hood", "fence_climb", "stoop"],
   note="Period detail: 'NO RADIO' signs in car windows were a 1970s New York fixture.")

# 3. Mugging in progress
ev("mugging", "In the Doorway", ["W 40th St & 8th Ave", "W 43rd St & 8th Ave", "W 27th St & 8th Ave", "W 24th St & 7th Ave"],
   ["21:00", "04:00"], [
    O("o1", "goto", "The shout from the doorway", to="{spot}", radius=25,
      note="Two men have a third backed into a shop doorway, one with a straight razor low at his side (no cutting is ever shown)."),
    O("o2", "combat", "Break up the mugging", mode="melee", targets=[{"archetype": "npc.mugger", "count": 2}],
      enemyWeapons=["item.straight_razor"], lawful=True,
      note="Uses the combat driver: they surrender or flee at low nerve (archetype combat block). Running at them shouting also scatters them (intimidate)."),
    O("o3", "dialogue", "Check on the man", script="dlg.ev_mugging_after")],
   {"start": ["npc.mug_victim", "Take it! Take the watch! Just take it!"],
    "flee": ["npc.mugger", "Forget it! Forget it, he's crazy! Go, go!"],
    "ignored": ["npc.mug_victim", "Thanks for nothing, pal! Thanks a lot!"]},
   money=0, minutes=2, cooldown=180, reward="The man's thanks and $20; ignoring it costs nothing",
   archetypes=["npc.mugger", "npc.mug_victim"], systems=["melee", "intimidate", "surrender"],
   mobile="Two weak opponents; intimidation ends it without a fight.",
   outcomes={"save": {"tip": [20, 20], "completeWhen": "all_enemies_fled_or_surrendered"}, "ignore": {}}, heat=0)

# 4. Hot-dog cart fire
ev("cart_fire", "Cart on Fire", ["W 37th St & 6th Ave", "E 41st St & Madison Ave", "W 23rd St & 8th Ave", "W 32nd St & 6th Ave"],
   ["11:00", "20:00"], [
    O("o1", "goto", "The burning cart", to="{spot}", radius=25,
      note="A frank cart's charcoal tray has caught; flames lick the umbrella. The vendor is beating it with his apron."),
    O("o2", "goto", "Grab an extinguisher from the diner", to="{spot}", radius=30, pickup="item.fire_extinguisher",
      note="The nearest lunch counter or diner door; the counterman holds it out. Any open shop works."),
    O("o3", "wait", "Put out the fire", seconds=8,
      note="Hold the extinguisher on the base of the flames. If it takes more than 40 s from the start, the umbrella goes up "
           "and the cart is a loss (no fail; the vendor just sits down on the curb)."),
    O("o4", "dialogue", "The vendor's thanks", script="dlg.ev_cart_fire_after")],
   {"start": ["npc.cart_vendor", "Fire! My cart! Somebody, a bucket, anything!"],
    "lost": ["npc.cart_vendor", "Twenty-two years. Twenty-two years and a cigar did it."]},
   money=0, minutes=2, cooldown=240, reward="Free franks at that vendor for the rest of the week (or nothing, if the cart's lost)",
   archetypes=["npc.cart_vendor"], systems=["fire (small)", "vendors"], mobile="One hold; a generous clock.",
   outcomes={"saved": {"vendorFreeDays": 7, "sim": "vendorFreeDays(vendorId, 7)"},
             "lost": {"vendorClosedDays": 3, "sim": "vendorClosedDays(vendorId, 3)"}},  # sim 9d390d52; days count midnights
   note="Vendors are sim-placed (content/vendors.json): this fires at the nearest cart to a spot.")

# 5. A shouting match on a stoop
ev("stoop_opera", "Stoop Opera", ["W 24th St & 9th Ave", "W 29th St & 9th Ave", "W 36th St & 9th Ave", "W 41st St & 9th Ave"],
   ["17:00", "23:00"], [
    O("o1", "goto", "The shouting on the stoop", to="{spot}", radius=25,
      note="A couple (adults, 40s) on a tenement stoop, shouting about a lottery ticket. Neighbours hang out of every window."),
    O("o2", "dialogue", "Step in, or keep walking", script="dlg.ev_stoop_opera")],
   {"start": ["npc.stoop_wife", "You used my numbers! My mother's numbers! On the wrong day!"],
    "window": ["npc.window_neighbor", "Give it a rest, the both of you! Some of us work nights!"],
    "ignored": ["npc.stoop_husband", "Even the stranger don't care, Lorraine! Even the stranger!"]},
   money=0, minutes=2, cooldown=240, reward="A laugh, and the block's goodwill (neighbors tip off the next police sweep)",
   archetypes=["npc.stoop_husband", "npc.stoop_wife", "npc.window_neighbor"], systems=["dialogue choice", "neighbourhood goodwill"],
   mobile="One untimed choice.", outcomes={"any": {"blockGoodwill": 1, "sim": "addBlockGoodwill(x, z, 1) at the stoop"}},  # sim 9d390d52
   note="A loud argument about money and luck, played for comedy. Nobody is hurt or threatened. Until sim can place "
        "window-leaning peds (needs engine facade data), the 'window' line comes from a neighbour in the stoop's doorway.")

# 6. Pickpocket in a crowd
ev("light_fingers", "Light Fingers", ["W 42nd St & 5th Ave", "W 34th St & 5th Ave", "W 43rd St & 6th Ave", "E 24th St & Madison Ave"],
   ["10:00", "19:00"], [
    O("o1", "photo", "Spot the lift in the crowd", subject="npc.pickpocket", minScreenFraction=0.05,
      note="A tourist crowd (library steps, the Empire State queue). One man bumps, apologises, and his hand comes away with a wallet: "
           "a 2-second tell. Aiming the camera at him (or locking on) marks him."),
    O("o2", "follow", "Tail him to his partner", target="npc.pickpocket", keepWithinM=40,
      note="He passes the wallet to a partner within 60 s. Getting within 5 m early spooks him into a run (becomes a chase, still fine)."),
    O("o3", "chase", "Catch the partner with the wallets", target="npc.pickpocket_partner", catchDistanceM=3, finish="tackle", lawful=True,
      traversalMobile=CHASE_MOBILE, barks="barks.chase_bystander"),
    O("o4", "deliver", "Wallets to the cop on the corner", item="item.lifted_wallet", to="{spot}", radius=20,
      note="A beat cop takes them (heat -1). Keeping them: $20–60 cash, +1 heat if a witness saw.")],
   {"start": ["npc.pickpocket", "Pardon me, sir. Big crowd. Big crowd today."],
    "caught": ["npc.pickpocket_partner", "I found 'em! On the ground! A whole bunch of wallets!"],
    "returned": ["npc.beat_cop", "Six wallets. You'd make a decent cop. Don't."]},
   money=0, minutes=4, cooldown=180, reward="Heat -1 and the cop's thanks, or $20–60 (+1 heat if seen)",
   archetypes=["npc.pickpocket", "npc.pickpocket_partner", "npc.beat_cop"], systems=["observation", "tail", "chase", "witness system"],
   mobile="The tell repeats every 20 s until spotted; the tail has a wide radius.",
   outcomes={"return": {"heat": -1}, "keep": {"cash": [20, 60], "heatIfWitnessed": 1, "crime": "theft", "crimeVisible": True}},
   traversal_kinds=["crowd_push", "vault", "stoop", "subway_stairs"],
   scenario={"kind": "tourists", "note": "Starts inside a sim tourist crowd (scenarioStart {kind:'tourists', place}, sim 9d390d52): "
             "dry days 10:00-19:00 at the library steps, 34th & 5th, 43rd & 6th, Madison Square Park. The pickpocket works that crowd."})

DLG = {
 "dlg.ev_mugging_after": {"id": "dlg.ev_mugging_after", "context": "Random event: the man in the doorway, shaking, straightening his tie.", "lines": [
   {"id": "l1", "speaker": "npc.mug_victim", "emotion": "shaken", "text": "I've lived here thirty years. Thirty. Never once. Here, take twenty, please."},
   {"id": "l2", "speaker": "npc.mug_victim", "emotion": "shaken", "text": "I'm taking a cab home. I'm taking cabs home forever."}]},
 "dlg.ev_cart_fire_after": {"id": "dlg.ev_cart_fire_after", "context": "Random event: the vendor, sooty, patting his blackened umbrella.", "lines": [
   {"id": "l1", "speaker": "npc.cart_vendor", "emotion": "relieved", "text": "You saved my cart. You eat free all week. Onions, kraut, the works. Not the knish."}]},
 "dlg.ev_stoop_opera": {"id": "dlg.ev_stoop_opera", "context": "Random event: the stoop. Lorraine holds the ticket; Frank holds the newspaper with the numbers.", "lines": [
   {"id": "l1", "speaker": "npc.stoop_husband", "emotion": "exasperated", "text": "Fourteen, nine, thirty-one! I played them Tuesday! The drawing was Monday!"},
   {"id": "c1", "choices": [{"text": "Next week's drawing. Play it again.", "goto": "l_a"},
                            {"text": "She's right. Wrong day, Frank.", "goto": "l_b"},
                            {"text": "Walk on by.", "goto": "l_c"}]},
   {"id": "l_a", "speaker": "npc.stoop_wife", "emotion": "considering", "text": "...Play it again. Same numbers. Same newsstand. Fine. Fine!", "goto": "l_e"},
   {"id": "l_b", "speaker": "npc.stoop_husband", "emotion": "deflating", "text": "Wrong day. Twenty years married and I pick the wrong day. Okay. Okay.", "goto": "l_e"},
   {"id": "l_c", "speaker": "npc.window_neighbor", "emotion": "loud", "text": "Even the stranger's had enough of you two!"},
   {"id": "l_e", "speaker": "npc.window_neighbor", "emotion": "applauding", "text": "Bravo! Encore! Now everybody go inside!"}]},
}

ARCH = [
 ("npc.bike_snatcher", "Bag snatcher (20s) on a stolen delivery bicycle: windbreaker, sneakers, a basket on the front."),
 ("npc.passerby_witness", "A passer-by (adult) who shouts at whoever looks guilty."),
 ("npc.window_neighbor", "A neighbor (adult, 50s) leaning out of a tenement window in an undershirt or a housecoat."),
 ("npc.mugger", "Mugger (adult, 20s–30s): denim jacket, a knit cap, a straight razor kept low."),
 ("npc.mug_victim", "A middle-aged man in a summer suit, briefcase held like a shield."),
 ("npc.stoop_husband", "Frank (40s): sleeveless undershirt, the Daily Ticker folded to the lottery numbers."),
 ("npc.stoop_wife", "Lorraine (40s): curlers under a scarf, housecoat, the lottery ticket held high."),
 ("npc.pickpocket", "Pickpocket (40s): a good jacket, a folded newspaper over one hand, very polite."),
 ("npc.pickpocket_partner", "His partner (30s): a tourist's camera round her neck and six wallets in her bag."),
]
ITEMS = [("item.shopping_bag", "A shopping bag with new shoes"), ("item.car_radio", "An 8-track car radio"),
         ("item.fire_extinguisher", "Diner's fire extinguisher")]

PAY = {f"ev_{e['key']}": (e["money"], e["minutes"], e["heat"], "Repeatable street event: " + e["reward"]) for e in EV}
START = {f"ev_{e['key']}": ("auto", e["spots"][0]) for e in EV}


def write():
    for sid, d in DLG.items():
        for l in d["lines"]:
            if "text" in l: assert len(l["text"]) <= LINE_MAX, l["text"]
            for c in l.get("choices", []): assert len(c["text"]) <= 40, c["text"]
        (C / "dialogue" / f"{sid.split('.', 1)[1]}.json").write_text(json.dumps(d, ensure_ascii=False, indent=2) + "\n")
    for i, e in enumerate(EV):
        for o in e["objectives"]:
            assert len(o["text"]) <= OBJ_MAX, o["text"]
        for k, (sp, tx) in e["barks"].items():
            assert len(tx) <= LINE_MAX, tx
        objs = json.loads(json.dumps(e["objectives"]).replace('"{spot}"', json.dumps(e["spots"][0])))
        sid = f"mission.side_ev_{e['key']}"
        spec = {"id": sid, "kind": "side", "title": e["title"], "number": None, "leads": ["any"], "acts": [1, 2, 3],
                "objectives": objs, "fail": [], "checkpoints": [objs[0]["id"]],
                "rewards": {"text": e["reward"], "money": e["money"], "payNote": ""}, "where": "; ".join(e["spots"]),
                "systems": e["systems"], "mobile": e["mobile"], "rank": 90 + i, "slice": False, "durationMin": e["minutes"],
                "heat": e["heat"], "systemic": True, "repeatable": True, "randomEvent": True, "archetypes": e["archetypes"],
                "barks": e["barks"], "outcomes": e["outcomes"],
                "spotNote": "Objectives written for the first spot; at another spot, every place equal to the first spot is that spot.",
                "reference": "GTA V random events: repeatable, a few minutes, a moral beat (return or keep), ignorable."}
        if e["note"]: spec["note"] = e["note"]
        if "npc.window_neighbor" in e["archetypes"]:
            # sim 564812ba: she leans out of a real window facing the event (doorway if none), released after her last line
            spec["stage"] = {"npc.window_neighbor": {"call": "sim.placeAtWindow", "args": {"cast": "npc.window_neighbor", "radius": 25,
                             "floors": [2, 5]}, "at": "the event spot", "release": "sim.releaseWindow(pedId) after her last line"}}
        (C / "side" / f"ev_{e['key']}.json").write_text(json.dumps(spec, ensure_ascii=False, indent=2) + "\n")
        do = {"type": "encounter", "spec": sid, "systemic": True,
              "note": "Repeatable random event (narrative/tools/build_events.py). Fires at whichever spot the player is near."}
        if e["traversal_kinds"]:
            do["traversalFrom"] = {"markupKinds": e["traversal_kinds"], "withinM": 150, "beats": [3, 5]}
        trig = {"id": f"trigger.enc_ev_{e['key']}", "volume": {"at": e["spots"][0], "radius": 120, "alsoAt": e["spots"][1:]},
                "when": {"flags": [], "time": e["time"], "weather": ["any"], "notDuringMission": True, "noHeat": True, "minActs": 1,
                         **({"scenario": e["scenario"]} if e.get("scenario") else {})},
                "once": False, "cooldownMin": e["cooldown"],
                "group": "random_event", "groupCooldownMin": 6, "groupMaxLive": 1, "groupMinMFromLast": 150,
                "do": [do]}
        (C / "triggers" / f"enc_ev_{e['key']}.json").write_text(json.dumps(trig, ensure_ascii=False, indent=2) + "\n")


if __name__ == "__main__":
    write()
    import side_pay  # noqa: F401
    print(len(EV), "repeatable events;", len(DLG), "dialogue scripts")
