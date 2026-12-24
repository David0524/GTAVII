#!/usr/bin/env python3
"""October (oversight, 24 Dec): one quiet visit per lead after the finale jumps to 1 October 1974. No fight, no fail, any order.
Writes content/side/october_*.json and content/dialogue/side_october_*.json.   october.py [--check]
Order of checks: run after build_side.py, dlg_side.py; the two old seamen are in dlg_side.py's CAST."""
import json, sys
from pathlib import Path
C = Path(__file__).resolve().parents[2] / "content"
c = lambda n: "char." + n
T, D, N, ODE, AMES, LIN, CLA, RIT, ELE = map(c, ("teddy_arce", "delphine_moore", "nick_varelas", "odessa_pruitt", "cornelius_ames", "axel_lindgren", "claudette_bijou", "rita_haines", "eleni_varelas"))
SOLD, SHOP, KEPT, COURT, SETTLED = "flag.corwin_sold_on", "flag.delphine_shop", "flag.ledger_kept", "flag.ledger_to_prosecutor", "flag.club_count_settled"

def L(i, who, emo, text, yes=(), no=(), goto=None):
    d = {"id": i, "speaker": who, "emotion": emo, "text": text}; r = {}
    if yes: r["all"] = list(yes)
    if no: r["none"] = list(no)
    if r: d["requires"] = r; d["if"] = " && ".join(list(yes) + ["!" + x for x in no])
    if goto: d["goto"] = goto
    return d
def CH(*o): return {"id": "c1", "choices": [{"text": t, "goto": g} for t, g in o]}

S = {
 "reunion": ("1 October 1974, evening. The Corwin lobby (sold on: the same people on the sidewalk outside, among boxes). Two old seamen in good jackets, Odessa in her chair, Hollis's radio on, one empty chair beside it. Teddy found Walter Hollis on 29 July.", [
  L("l1", AMES, "courtly", "Mrs. Pruitt wrote us about Walt. We came anyhow. It was his turn to pick the place."),
  L("l2", LIN, "dry", "Nine of us in 'sixty-eight. Two this year. We saved him a chair out of habit."),
  L("l3a", ODE, "quiet", "His chair's by the radio. Nobody sits in it. Tonight you two can fight over it.", no=[SOLD]),
  L("l3b", ODE, "steady", "They want the lobby empty by six. So the chair came outside. So did the radio.", yes=[SOLD]),
  L("l4", AMES, "low", "You're the one who found him, son. So I'll ask you. Did Walt suffer?"),
  CH(("Tell them the truth.", "l_t"), ("Tell them something kinder.", "l_k")),
  L("l_t", T, "quiet", "It was hot, and dark, and he was by himself. I got there late."),
  L("l_t2", AMES, "moved", "Thank you. Everybody else said 'peaceful.' Walt was never peaceful a day in his life.", goto="l5"),
  L("l_k", T, "gentle", "In his sleep. Window open. He had the ballgame on."),
  L("l_k2", LIN, "tender", "He wrote us that window was stuck. …Thank you, son. That's a good one."),
  L("l5", AMES, "warm", "He wrote about you. A night man who read him his mail. Slow, like it mattered."),
  L("l6a", ODE, "cold", "He does other reading now. Sit down anyway, Mr. Arce. For Walter.", yes=[KEPT]),
  L("l6b", T, "quiet", "I've got an hour. There's a car across the street that counts it.", yes=[COURT]),
  L("l6c", T, "warm", "I still read slow.", no=[KEPT, COURT]),
  L("l7", LIN, "dry", "Turn it up. They're in Milwaukee. Extra innings. We always lose this one.")]),
 "reunion_end": ("After the ballgame. The two seamen get their hats.", [
  L("l1", AMES, "dry", "Lost by one. Same time next year. Whoever's left picks the place."),
  L("l2a", ODE, "gentle", "The radio's yours, Mr. Arce. It stays right here. But it's yours.", no=[SOLD]),
  L("l2b", ODE, "gentle", "Take the radio, Mr. Arce. I won't have it go in a box.", yes=[SOLD]),
  L("l3", T, "inner", "He wanted to make it to October. He was only a chair short.")]),
 "envelope": ("October, early evening. The shop on W 37th St if Delphine took it, else the Arden's back table. The club's women, an envelope on the table. Fifty-five dollars from each of twenty women is $1,100, the sum that was missing in summer.", [
  L("l1", CLA, "firm", "Sit down, Delphine. Tonight you don't count. We counted."),
  L("l2", RIT, "warm", "Twenty women. Fifty-five dollars apiece. Do the sum, sugar."),
  L("l3", D, "low", "Eleven hundred."),
  L("l4a", CLA, "gentle", "You put your own in to fill that hole. You thought nobody saw. We're women. We saw.", yes=[SETTLED]),
  L("l4b", CLA, "gentle", "There was a hole in the box. Now there isn't. Nobody's name goes next to it.", no=[SETTLED]),
  L("l5", D, "tight", "I'll write it down. I'll pay it back by the spring."),
  L("l6", RIT, "fond", "You write one word of this in that book and I'll break the pencil."),
  CH(("Take it. Say thank you.", "l_y"), ("Put it by for whoever's short next.", "l_p")),
  L("l_y", D, "quiet", "…Thank you. Is that all I say? I never got this far before."),
  L("l_y2", RIT, "warm", "That's all of it, sugar. That's the whole trick.", goto="l7"),
  L("l_p", D, "steady", "Then it sits in the box for whoever's short next. And nobody asks her why."),
  L("l_p2", CLA, "pleased", "That's still you giving. But I'll allow it. Next time you take."),
  L("l7", CLA, "bright", "Now get your camera. You've got a picture of every cop on Eighth and none of us.")]),
 "envelope_end": ("After the photograph.", [
  L("l1", D, "inner", "Twenty women, laughing. First picture all year nobody has to hide.")]),
 "desk": ("1 October 1974, morning. The Varelas office. Eleni at her desk with the mail. (Only if the Corwin was not sold on.)", [
  L("l1a", ELE, "dry", "The Housing Council wrote. They framed the dollar and sent a picture of it.", yes=["flag.corwin_to_council"]),
  L("l2a", N, "wry", "Best price I ever got. Don't tell Kallis.", yes=["flag.corwin_to_council"]),
  L("l1b", ELE, "dry", "Eleven complaints from the Corwin. All hot water. All signed, in ink.", yes=["flag.corwin_kept"]),
  L("l2b", N, "thoughtful", "Nine-oh-four has a bad hip. Do that one first. …Why are you looking at me?", yes=["flag.corwin_kept"]),
  L("l3", ELE, "warm", "You know who lives there, Nikos. In June you didn't know anybody lived there.", no=[SOLD]),
  L("l4", ELE, "dry", "Go. Take the cookies. The fresh ones. She'll say they're stale.", no=[SOLD])]),
 "desk_alone": ("1 October 1974, morning. The Varelas office after the Corwin was sold on. Eleni has gone. Her desk is bare except for the adding machine, and Nick sits on the wrong side of it. Nobody else in the room.", [
  L("l1s", N, "inner", "Forty thousand in. The bank paid, the firm open. I added it twice. It's right.", yes=[SOLD]),
  L("l2s", N, "quiet", "The seven sticks. All those years she hit it twice, and I never asked what the noise was.", yes=[SOLD]),
  L("l3s", N, "tired", "October first. I told them I'd stand there. So I'll stand there.", yes=[SOLD])]),
 "corwin_open": ("The Corwin lobby. Odessa in her chair, the other armchair free. Nick with a paper box.", [
  L("l1", ODE, "suspicious", "It's Tuesday, nobody died and nobody's suing. What do you want, Mr. Varelas?"),
  L("l2", N, "shy", "Nothing. I brought cookies."),
  L("l3", ODE, "dry", "…They're stale. Sit down.")]),
 "corwin_sold": ("The sidewalk outside the Corwin, moving day. Odessa in her chair beside the door. Boxes, a lamp, residents carrying their own things. Nobody is hurried or handled.", [
  L("l1", N, "ashamed", "I said I'd be here, Mrs. Pruitt."),
  L("l2", ODE, "level", "You did say. Most don't come. Don't just stand there looking sorry. Pick up a box."),
  L("l3", N, "quiet", "Which one?"),
  L("l4", ODE, "level", "The heavy one, Mr. Varelas.")]),
}
O = lambda i, t, text, **k: {"id": i, "type": t, "text": text, **k}
no, yes = lambda f: {"when": {"notFlag": f}}, lambda f: {"when": {"flag": f}}
COR, DOOR, SHOPI, ARD, OFF = "interior.corwin_lobby", "loc.corwin_hotel", "interior.beauty_shop", "interior.arden_lobby", "interior.varelas_office"
Q = "dlg.side_october_"
V = [
 ("reunion", "The Reunion", T, 101, "The Corwin, W 31st St", "W 31st St & Broadway", "flag.october_teddy", "Hollis's old shipmates hold their October reunion where he lived. They ask Teddy how he died.",
  [O("o1", "dialogue", "Meet Walter's shipmates in the lobby", script=Q + "reunion", place=COR, **no(SOLD)),
   O("o1s", "dialogue", "Meet Walter's shipmates on the sidewalk", script=Q + "reunion", place=DOOR, **yes(SOLD)),
   O("o2", "wait", "Listen to the ballgame with them", seconds=20, place="here", note="Nobody speaks. The radio, the fan, one cough. The player may sit."),
   O("o3", "dialogue", "Say goodnight to them", script=Q + "reunion_end", place="here")], "Hollis's radio"),
 ("envelope", "Fifty-Five Apiece", D, 102, "The shop on W 37th St, or the Arden", "W 37th St & 8th Ave", "flag.october_delphine", "The club gives Delphine what she never lets anybody give her.",
  [O("o1", "dialogue", "See what the women want at the shop", script=Q + "envelope", place=SHOPI, **yes(SHOP)),
   O("o1n", "dialogue", "See what the women want at the Arden", script=Q + "envelope", place=ARD, **no(SHOP)),
   O("o2", "photo", "Take their picture. All of them.", subject=CLA, minScreenFraction=0.08, at=SHOPI, note="Any framing with four faces counts. Nobody poses twice.", **yes(SHOP)),
   O("o2n", "photo", "Take their picture. All of them.", subject=CLA, minScreenFraction=0.08, at=ARD, note="Any framing with four faces counts. Nobody poses twice.", **no(SHOP)),
   O("o3", "dialogue", "Look at them a moment longer", script=Q + "envelope_end", place="here")], "A photograph for the lead's wall"),
 ("desk", "The Heavy One", N, 103, "The Varelas office, then the Corwin", "W 30th St & 7th Ave", "flag.october_nick", "Nick goes back to the hotel he owned, with nothing to sell.",
  [O("o1", "dialogue", "Talk to Eleni at her desk", script=Q + "desk", place=OFF, **no(SOLD)),
   O("o1s", "dialogue", "Sit down at Eleni's desk", script=Q + "desk_alone", place=OFF, **yes(SOLD)),
   O("o2", "goto", "Walk to the Corwin, W 31st St", to=DOOR, radius=15),
   O("o3", "dialogue", "Bring Mrs. Pruitt the cookies", script=Q + "corwin_open", place=COR, **no(SOLD)),
   O("o3s", "dialogue", "Talk to Mrs. Pruitt on the sidewalk", script=Q + "corwin_sold", place=DOOR, **yes(SOLD)),
   O("o4s", "wait", "Carry boxes to the truck", seconds=20, place="here", note="Walking pace, one box in his arms, down the steps and back. No dialogue. Fade on the third box.", **yes(SOLD))], "None"),
]
def main():
    check, err, files = "--check" in sys.argv, [], {}
    for k, (ctx, ls) in S.items():
        ids = [l["id"] for l in ls]
        for l in ls:
            if len(l.get("text", "")) > 90: err.append(f"{k} {l['id']}: {len(l['text'])} characters")
            for g in [l.get("goto")] + [x["goto"] for x in l.get("choices", [])]:
                if g and g not in ids: err.append(f"{k}: no line {g}")
        files[C / "dialogue" / f"side_october_{k}.json"] = {"id": Q + k, "context": ctx, "lines": ls}
    for k, title, lead, rank, where, at, flag, twist, obj, reward in V:
        files[C / "side" / f"october_{k}.json"] = {"id": f"mission.side_october_{k}", "kind": "side", "title": title, "number": None, "leads": [lead], "playAs": lead, "acts": [3],
          "requires": {"flags": ["flag.epilogue_started"], "missionsDone": ["mission.labor_day"]}, "objectives": obj, "fail": [], "checkpoints": [],
          "rewards": {"text": reward, "money": 0, "payNote": "A visit: no pay.", "setFlags": [flag]}, "where": where, "systems": ["flags", "dialogue variants"], "mobile": "No timers. No fail.",
          "rank": rank, "slice": False, "twist": twist, "durationMin": 3, "heat": 0, "discoveryNotify": "map", "start": {"type": "auto", "at": at},
          "note": "Shown on the map as soon as October begins, unlike other side pieces. Credits roll after the last of the three (flags october_teddy, october_delphine, october_nick)."}
    for f, d in files.items():
        if check and (not f.exists() or json.loads(f.read_text()) != d): err.append(f"{f.name}: out of date")
        elif not check and not err: f.write_text(json.dumps(d, ensure_ascii=False, indent=2) + "\n")
    print(*err, sep="\n"); print(f"october: {len(V)} visits, {sum(len([l for l in x[1] if 'text' in l]) for x in S.values())} lines; {len(err)} errors"); sys.exit(bool(err))
main()
