#!/usr/bin/env python3
"""The street after a gunshot in three phases, and what a witness says into a payphone (oversight, 25 Dec; sim and audio place them).
Writes content/barks/shot_street.json, contexts run, hide, return, phone.ask, phone.what, phone.who, phone.end.  --check: in bounds and up to date.
Rules: the first second still belongs to the pools' own `shot` lines. Nobody names the player or guesses man or woman. Two people talking to each other afterward: after_talk.json."""
import json, re, sys
from pathlib import Path
P = Path(__file__).resolve().parents[2] / "content" / "barks" / "shot_street.json"
X = """
run | screaming | Go! Go! Go!
run | panting | I don't know where I'm running! Keep running!
run | shouting | Leave the shoe! Leave it!
run | panicked | Not that way! That's where it came from!
run | shouting | Move! Move, I've got a bad knee and I'm passing you!
run | panting | I quit smoking for this?
run | crying out | Frank! Frank! Where's Frank?
run | shouting | Off the street! Everybody off the street!
hide | whispered | Stay down. Stay down. Is it still down here?
hide | whispered | If I can't see them, they can't see me. Right? Right?
hide | muttered | It's a mailbox. It's federal. They can't shoot a mailbox.
hide | shaking | I'm a parked car. I'm a parked car.
hide | whispered | Is there room behind there? Make room.
hide | hissed | Whose elbow is that?
hide | praying | Saint Anthony, I'm not lost, I just don't want to be found.
hide | whispered | Count to a hundred. Slow. Slower than that.
hide | faint | I still have my coffee. How do I still have my coffee?
return | cautious | Is it over? You go look. No, you.
return | shaky | Everybody all right? You all right? I'm not all right.
return | curious | What happened? I heard a bang. Was it a bang?
return | craning | I can't see anything. Can you see anything? Move your hat.
return | flat | Somebody's kneeling on my newspaper.
return | important | I saw the whole thing. From under a car, but the whole thing.
return | quiet | Look at that. The hot dog man never even left.
return | brisk | All right. All right. I've got a train.
return | shaken | I was standing there. Right there. I'd just moved.
return | tired | Somebody ought to sweep up that glass.
phone.ask | breathless | Police! Give me the police! Yes, I'll hold. No, I won't hold!
phone.ask | shaking | Hello? Somebody's shooting. No, not at me. Not yet.
phone.ask | whispered | I can't talk louder. That's the whole reason I'm calling.
phone.what | breathless | A gun. How big? I didn't measure it! Big!
phone.what | trembling | Two shots. Or one, and the building said it again.
phone.what | urgent | People are lying down. I don't know which ones mean it.
phone.who | flustered | Clothes? Yes! Clothes! I was looking at the gun!
phone.who | precise | Medium. Medium everything. I'm sorry. I'd know the shoes.
phone.who | frightened | No, I'm not going back to look!
phone.end | firm | My name? I'm a person on a corner. Goodbye.
phone.end | shaken | Tell them to hurry. And tell them which one's me. I'm the one waving.
phone.end | annoyed | What do you mean, which borough?
"""
HOW = {
 "run": "From 1 s after the shot while people run. At most 3 voices within 25 m, 0.6 s or more apart; the runner nearest the player first.",
 "hide": "While somebody crouches behind something, 4 to 30 s after the last shot. Quiet, heard to about 6 m, one at a time, 5 s between.",
 "return": "When people come back to look: nobody has fired or aimed for 20 s. One at a time, 4 s between, four in all; then after_talk.json takes over (its afterS counts from here).",
 "phone": "A witness at a payphone says one line each of phone.ask, phone.what, phone.who, phone.end, in that order, 1.5 s between, for the length of the call; heard to 10 m. Hang-up, a threat or a bribe cuts it off at once. A story step's own `witness.lines` go first.",
 "indoors": "Rooms use barks.indoor_fear instead.",
}


def main():
    err, lines = [], []
    for r in X.strip().splitlines():
        ctx, emo, text = (x.strip() for x in r.split(" | "))
        if len(text) > 90: err.append(f"{ctx}: {len(text)} characters: {text}")
        if re.search(r"\b(kid|kids|child|children|boy|girl|sir|lady|mister|he|she|him|her)\b", text, re.I): err.append(f"{ctx}: a word this pool may not use: {text}")
        lines.append({"context": ctx, "emotion": emo, "text": text})
    t = [l["text"] for l in lines]; err += [f"twice: {x}" for x in set(t) if t.count(x) > 1]
    old = {}
    for p in P.parent.glob("*.json"):
        if p != P:
            for l in json.loads(p.read_text()).get("lines", []): old[l["text"]] = p.name
    err += [f"already in {old[x]}: {x}" for x in t if x in old]
    s = json.dumps({"id": "barks.shot_street", "core": False, "note": "Built by narrative/tools/shot_street.py; edit there. The street after a gunshot: run, hide, return, and a witness at a payphone (phone.*).", "how": HOW, "lines": lines}, ensure_ascii=False, indent=1) + "\n"
    if "--check" in sys.argv:
        if not P.exists() or P.read_text() != s: err.append("out of date")
    elif not err: P.write_text(s)
    n = {}
    for l in lines: n[l["context"].split(".")[0]] = n.get(l["context"].split(".")[0], 0) + 1
    print(*err, sep="\n"); print(f"after a shot: {n}; {len(err)} errors"); sys.exit(bool(err))
main()
