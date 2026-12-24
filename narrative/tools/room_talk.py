#!/usr/bin/env python3
"""Talk between other people in the story rooms of M1 to M6, so a room is never silent while the player looks around
(oversight, 24 Dec). Writes content/dialogue/room_*.json and content/room_talk.json.
  room_talk.py          build
  room_talk.py --check  nothing out of date, every line in bounds
Nobody here speaks to the player or needs an answer. A row: key | when | after flag | until flag | context, then its lines:
  person @ slot : feeling : line        slot = an interiors slot; "words" = no slot, a spot in the room"""
import json, sys
from pathlib import Path
C = Path(__file__).resolve().parents[2] / "content"
WHEN = {"any": ["00:00", "24:00"], "day": ["08:00", "18:00"], "morning": ["06:00", "11:00"], "evening": ["17:00", "23:00"], "night": ["21:00", "04:00"], "work": ["07:00", "19:00"]}
WHO = {  # short name: (archetype, voice, age)
 "res_f": ("sro_resident", "woman", "older"), "res_m": ("sro_resident", "man", "older"), "res_n": ("night_reader", "woman", "adult"),
 "cut_m": ("garment_cutter", "man", "older"), "sew_f": ("garment_cutter", "woman", "adult"), "sew_o": ("garment_cutter", "woman", "older"), "push": ("garment_pushboy", "man", "adult"), "fit": ("fit_model", "woman", "adult"),
 "reg_m": ("hotel_bar_regular", "man", "older"), "reg_f": ("hotel_bar_regular", "woman", "older"), "bell": ("hotel_bellhop", "man", "adult"), "port": ("penn_porter", "man", "older"), "bar": ("barman", "man", "adult"),
 "maid": ("club_maid", "woman", "adult"), "wait": ("club_waitress", "woman", "adult"), "hat": ("club_hatcheck", "woman", "adult"),
 "whole": ("wholesaler", "man", "adult"), "imp": ("importer", "woman", "adult"), "truck": ("truck_driver", "man", "adult")}
X = """
## interior.corwin_lobby
elevator | any | | | Two residents in the lobby chairs, watching the elevator dial.
res_f @ resident_lobby : dry : It's been on six since the news.
res_m @ resident_lobby : patient : It likes six. There's a breeze on six.
mail | morning | | flag.vacate_notices | Mail time. One envelope between two people.
res_m @ resident_tenant : hopeful : Anything from the pension?
res_f @ resident_lobby : wry : A carpet sale. In Yonkers. For the carpet you don't have.
crossword | day | | | A resident reads clues to the whole room.
res_n @ resident_tenant : brisk : Six letters. 'Falling apart, but standing.'
res_m @ resident_lobby : dry : Corwin.
res_n @ resident_tenant : surprised : That fits.
fan | evening | | | One lobby fan. Four chairs.
res_f @ resident_lobby : stern : You moved the fan.
res_m @ resident_lobby : innocent : The fan turned its head. I only sat where it looked.
paper | any | flag.vacate_notices | | After the notices. A paper passed from chair to chair.
res_f @ resident_lobby : low : Thirty days, it says. I've had colds longer than that.
res_n @ resident_tenant : firm : Don't sign it. Don't even dust it.
sold | evening | flag.corwin_sold | | After the sale. The chairs are closer together now.
res_m @ resident_lobby : uneasy : New owner came by. He measured the lobby. Didn't say hello to it.
res_f @ resident_lobby : dry : Did he measure you?
res_m @ resident_lobby : dry : Twice.
carried | any | flag.arson_stopped | flag.epilogue_started | The day after the false alarm. Everybody has compared notes.
res_m @ resident_lobby : dry : Mrs. Pruitt's writing down what everybody carried out.
res_f @ resident_lobby : curious : What did you carry?
res_m @ resident_lobby : proud : My teeth. She wrote 'sensible.'
## interior.corwin_floor11
bathroom | morning | | | The shared bathroom at the end of the hall. A queue of two.
res_m @ "outside the shared bathroom" : tired : Who's in there?
res_f @ "in the doorway of 1108" : dry : Mrs. Abel. She took a magazine. Go have breakfast.
hotplate | evening | | | Two open doors across the corridor, both for the draft.
res_f @ "in the doorway of 1108" : suspicious : I smell onions. We're not allowed onions.
res_m @ "in the doorway of 1109" : innocent : It's my aftershave.
ballgame | evening | | flag.hollis_dead | A radio behind a door. Mr. Hollis has the ballgame on.
res_m @ "in the doorway of 1109" : hopeful : What inning?
res_f @ "in the doorway of 1108" : fond : Hollis's wall says the seventh. He knocks twice for a run.
view | night | | | The window at the end of the hall, where the air is.
res_n @ "at the corridor window" : quiet : Can't sleep. I came out to look at the Empire State.
res_m @ "outside the shared bathroom" : gentle : It isn't going anywhere, dear. That's what I like about it.
movers | any | flag.vacate_notices | | After the movers came. Doors open two inches, on the chain.
res_f @ "behind the door of 1108" : wary : Is that them again?
res_m @ "in the doorway of 1109" : steady : It's the pipes. They walk like the pipes.
his_radio | evening | flag.hollis_dead | | A quiet hall. No ballgame through the wall.
res_f @ "in the doorway of 1108" : soft : I keep listening for the score.
res_m @ "in the doorway of 1109" : soft : I'll put mine on. Leave your door open.
## interior.feld_loft
needles | work | | flag.feld_left | Machines running, talk over the top of them.
sew_f @ garment_worker : annoyed : Third needle today. This crepe's got gravel in it.
sew_o @ garment_worker : dry : Slow down on the curves. It's a dress, not the Cyclone.
radio | work | | flag.feld_left | An argument about the shop radio.
sew_o @ garment_worker : firm : Leave it on the bolero.
sew_f @ garment_worker : teasing : An hour of bolero. I'm stitching in the rain with a broken heart.
cutter | work | | flag.feld_left | The cutting table. Forty layers of rayon under one blade.
cut_m @ cutter : proud : Forty layers. One mistake, that's forty mistakes.
push @ "by the freight elevator" : cheerful : So make one good one.
clock | day | | flag.feld_left | The time clock has been wrong since spring.
sew_f @ garment_worker : suspicious : That clock says ten to twelve.
sew_o @ garment_worker : dry : It says that until Feld's had his lunch.
hem | work | | flag.feld_left | A fit model on a box, pins all round her.
fit @ "on the fitting box" : still : You stuck me.
cut_m @ cutter : gentle : I stuck the hem. You were behind it.
heat | day | flag.saw_surcharge | flag.feld_left | Windows open, fans on, everybody counting.
sew_f @ garment_worker : low : He's paying somebody again. You can tell. He goes round shutting off lights.
sew_o @ garment_worker : low : Sew. Lights we can do without.
## interior.arden_lobby
bar_ice | any | | | Two regulars at Rita's bar.
reg_m @ public_bar : dry : This ice is mostly hole.
reg_f @ public_bar : dry : So's your story. Go on. You're at the racetrack.
convention | evening | | | Guests at a lobby table. Name tags still on.
whole @ public_guest_lobby : pleased : I told my wife the Commodore.
whole @ public_guest_lobby : worried : I told mine Cleveland.
bags | day | | | The bellhop leans by the desk. The porter keeps his stool.
bell @ staff_bellhop : wistful : Man checks in with no bags, I make no money.
port @ staff_porter : wise : Man checks in with no bags, he tips double on the way out.
shoes | evening | | | Two women off shift, shoes under the table.
wait @ public_guest_lobby : tired : Eleven hours in these. I can feel the brand name.
hat @ public_guest_lobby : dry : Read it to me. I'll know what to avoid.
jukebox | night | | | Late. The jukebox has eaten a quarter.
reg_f @ public_bar : annoyed : It took my quarter and played nothing.
reg_m @ public_bar : content : Leave it. That's the best thing on there.
quiet_car | night | flag.tax_raised | | Late. Voices drop when a car slows outside.
hat @ public_guest_lobby : low : Same car?
wait @ public_guest_lobby : low : Same car. Finish your drink like you didn't see it.
## interior.shamrock_rail
knock | any | flag.act3_started | flag.epilogue_started | The last stool is empty. Nobody has taken it.
reg_m @ public_bar : curious : Carl's third one used to be on the house.
bar @ bartender : flat : I used to knock for everybody.
reg_m @ public_bar : careful : And now?
bar @ bartender : flat : Now I look who's sitting there.
## interior.arden_back_stairs
laundry | day | | | The service stairs. Sheets going down, towels going up.
maid @ back_stairs_a : tired : Fourth floor wants more towels. He's got nine up there already.
bell @ back_stairs_b : curious : What's he do with them?
maid @ back_stairs_a : dry : I knock. I don't investigate.
boiler | any | | | The boiler knocks below.
port @ back_stairs_b : uneasy : Boiler's knocking again.
maid @ back_stairs_a : dry : Don't let it in.
smoke | evening | | | A cigarette on the landing, door propped with a mop bucket.
wait @ back_stairs_a : tired : Two minutes. If Rita asks, I'm getting limes.
hat @ back_stairs_b : amused : You've been getting limes since Tuesday.
tips | night | | | Counting tips on the stairs after closing.
wait @ back_stairs_a : pleased : Thirty-one dollars and a subway token.
hat @ back_stairs_b : amused : Keep the token. That one's a sincere man.
bulb | night | | | One bulb for two landings.
bell @ back_stairs_b : annoyed : Bulb's out on three again.
maid @ back_stairs_a : wry : It's not out. It's unscrewed. Somebody's saving it for somebody.
## interior.seoul_star
dozen | work | | | Two buyers at the wholesale counter.
whole @ "at the wholesale counter" : hopeful : I only need three.
imp @ "by the handbag shelves" : dry : The sign says a dozen. You need twelve. You just don't know nine of them yet.
wigs | work | | | A row of wig stands, all facing the door.
imp @ "by the wig stands" : amused : Which one's the best seller?
whole @ "at the wholesale counter" : certain : The one in the window. Every week somebody wants to be her.
clasp | work | | | A buyer opens and shuts the same handbag, listening.
whole @ "by the handbag shelves" : curious : Hear that? That's a two-dollar clasp on a four-dollar bag.
imp @ "at the wholesale counter" : dry : Then you pay for the bag and we both keep quiet.
delivery | morning | | | A driver with cartons and nowhere to put them.
truck @ "inside the door with a hand truck" : tired : Sixteen cartons of hair. I had to explain it at the bridge.
whole @ "at the wholesale counter" : amused : What did they say?
truck @ "inside the door with a hand truck" : dry : They wanted to see one on me.
sticker | work | flag.saw_surcharge | | Low voices by the shelves. A look at the door first.
whole @ "by the handbag shelves" : low : They come to you, too? Fridays?
imp @ "by the wig stands" : low : Every shop on the block. Same man. Same pencil.
"""

def main():
    check = "--check" in sys.argv; err, talk, files, room, cur = [], [], {}, None, None
    rooms = {i["id"] for i in json.loads((C / "interiors.json").read_text())["interiors"]}
    flags = (C / "flags.json").read_text() if (C / "flags.json").exists() else None
    for l in X.strip().splitlines():
        if l.startswith("## "):
            room = l[3:]; err += [] if room in rooms else [f"no room {room}"]; continue
        p = [x.strip() for x in l.split("|")] if "|" in l else None
        if p is None:
            who, feel, text = (x.strip() for x in l.split(" : ", 2)); who, slot = who.split(" @ "); a, voice, age = WHO[who]
            if not (C / "npc_archetypes" / f"{a}.json").exists(): err.append(f"{cur['id']}: no archetype {a}")
            if len(text) > 90: err.append(f"{cur['id']}: {len(text)} characters: {text}")
            n = len(cur["lines"]) + 1
            cur["lines"].append({"id": f"l{n}", "speaker": f"npc.{a}", "emotion": feel, "text": text, "voice": voice, "age": age, "part": "a" if n % 2 else "b"})
            e = {"line": f"l{n}", "who": f"npc.{a}"}; e["spot" if slot[0] == '"' else "slot"] = slot.strip('"'); talk[-1]["people"].append(e); continue
        key, when, after, until, ctx = p
        sid = f"room_{room.split('.')[1]}_{key}"
        cur = {"id": f"dlg.{sid}", "context": ctx, "channel": "ambient", "priority": "ambient", "lines": []}; files[C / "dialogue" / f"{sid}.json"] = cur
        for f in (after, until):
            if f and flags and f not in flags: err.append(f"{sid}: no flag {f}")
        talk.append({"id": f"roomtalk.{sid[5:]}", "room": room, "script": f"dlg.{sid}", "time": WHEN[when], "after": after or None, "until": until or None, "people": []})
    files[C / "room_talk.json"] = {"_note": "Built by narrative/tools/room_talk.py; edit there. What other people in a story room say to each other while the player looks around. Play one only while the player is inside `room` (that part of the building), never from the sidewalk, and never while a scene, phone or fight is on. `after`/`until`: a flag that must be set / not yet set. `people`: who says each line and where they stand; `slot` is an interiors slot, `spot` is words. If nobody stands there, skip the exchange rather than play a voice from nowhere. Wait `firstS` after the player walks in, `gapS` between exchanges, and use every exchange that fits once before any repeats. A line stops when a scene starts.",
        "rules": {"firstS": 8, "gapS": [25, 50], "radiusM": 9, "duringMission": True}, "talk": talk}
    for r in {t["room"] for t in talk if not t["after"]}:
        if sum(t["room"] == r and not t["after"] for t in talk) < 4: err.append(f"{r}: fewer than 4 from the start")
    texts = [l["text"] for f in files.values() for l in f.get("lines", [])]
    err += [f"said twice: {t}" for t in set(texts) if texts.count(t) > 1]
    for f, d in files.items():
        s = json.dumps(d, ensure_ascii=False, indent=2) + "\n"
        if check:
            if not f.exists() or f.read_text() != s: err.append(f"{f.name}: out of date")
        elif not err: f.write_text(s)
    print(*err, sep="\n"); print(f"room talk: {len({t['room'] for t in talk})} rooms, {len(talk)} exchanges, {len(texts)} lines; {len(err)} errors"); sys.exit(bool(err))
main()
