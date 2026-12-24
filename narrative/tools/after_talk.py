#!/usr/bin/env python3
"""What bystanders say to each other after something happened in the street (oversight, 24 Dec): a shot, a punch, a drawn gun, a
car on the sidewalk, somebody on the ground. Writes content/dialogue/after_*.json and content/after_talk.json.
  after_talk.py          build
  after_talk.py --check  nothing out of date, every line in bounds
Nobody here saw enough to be sure, so no line says who did it, he or she, or how it ended. The first line stands on its own: it
works when only one bystander is left. What people shout at the moment itself is in bark_street.py.
Rows: event / key, then lines  person : feeling : text   (person = archetype letter below; two people, a and b by turns)"""
import json, sys
from pathlib import Path
C = Path(__file__).resolve().parents[2] / "content"
WHO = {"pm": ("passerby_witness", "man", "adult"), "pw": ("passerby_witness", "woman", "adult"), "po": ("passerby_witness", "man", "older"), "wo": ("passerby_witness", "woman", "older")}
EVENTS = ("shot", "punch", "gun", "car", "body")
X = """
## shot
count
pw : shaken : How many was that? I heard two.
pm : certain : Three. The third one was me dropping my lunch.
truck
po : stubborn : Backfire. That was a truck.
wo : dry : Then why are you behind a mailbox, Al?
hands
pm : shaken : Look at my hands. Look at that.
pw : gentle : Put them in your pockets. That's what I did.
radio
wo : low : It'll be on the news tonight. They'll say the wrong street.
po : dry : They always say the wrong street.
move
pw : quiet : My sister says come live in Jersey.
pm : quiet : Mine too.
pw : dry : I hope she's got two couches.
question
pm : low : The cops ask, what did we see?
po : flat : A wall. I had a very good look at a wall.
## punch
start
wo : curious : What was it about?
po : certain : Nothing. The good ones are always about nothing.
heat
pm : tired : It's the heat. Everybody's one elbow from it.
pw : dry : I've been hot since May. I haven't hit anybody.
pm : fair : Give it time. The summer's long.
score
po : pleased : That was a proper right hand. You don't see that anymore.
wo : dry : I'd like to not see it some more.
step
pw : annoyed : And nobody stepped in. All of us, standing there.
pm : ashamed : I was going to. I was finding a place for my coffee.
shoe
pm : puzzled : Somebody lost a shoe.
pw : dry : Somebody won a shoe.
old_days
wo : wistful : In my day they took their hats off first.
po : dry : In your day they had hats.
## gun
real
pw : shaken : Was that real? It looked real.
pm : low : I didn't ask to hold it.
wallet
pm : embarrassed : I had my wallet out already. Nobody even asked me.
wo : gentle : It's good to be prepared, dear.
quiet
po : low : You notice how quiet it got? On this street?
wo : dry : First time since the blackout of '65.
size
pm : shaken : It was this big. It was like this.
pw : dry : It was in a pocket, Frank.
legs
wo : shaken : My legs went one way and I went the other.
po : warm : You were very fast. I was behind you.
call
pw : low : Did you call it in?
pm : dry : I'm still on hold.
## car
meter
pm : amazed : It went between me and the parking meter.
wo : dry : Then it's the only thing on this block that fits.
license
pw : angry : Did anybody get the plate?
pm : apologetic : I got the hood ornament. It was very close.
walk
po : bitter : Seventy-one years I look both ways. Now I have to look behind me.
wo : dry : Walk with me. I'm slower. They'll get me first.
curb
wo : indignant : What's the curb for? I ask you. What do we have a curb for?
po : dry : So they know when they've arrived.
cart
pm : shaken : There was a pretzel cart right there. Right there, a minute ago.
pw : relieved : There's the man. He's fine. He's pricing them.
school
pw : dry : Where do they learn to drive like that?
pm : flat : New Jersey. I'm from there. We had a sidewalk course.
## body
sleeping
pw : ashamed : I thought it was just somebody sleeping. I walked right by.
wo : gentle : We all did, dear. You came back.
siren
po : low : Hear that? That's for us. No. It's going down Ninth.
wo : patient : The next one, then.
name
pm : quiet : Does anybody know the name?
pw : quiet : Nobody's asked. Somebody should have asked.
coat
wo : practical : That's my good coat under there.
pm : gentle : You want it back?
wo : quiet : No. Leave it.
heat
pm : unsure : It could be the heat. People go down in this heat.
po : low : It could be. Let's say it's the heat.
crowd
pw : annoyed : Look at them all. Nobody helps, but everybody's got a view.
po : dry : You're holding my elbow. We're two of them.
"""

def main():
    check = "--check" in sys.argv; err, files, talk, ev, cur = [], {}, [], None, None
    for l in X.strip().splitlines():
        if l.startswith("## "):
            ev = l[3:]; err += [] if ev in EVENTS else [f"no event {ev}"]; continue
        if " : " not in l:
            sid = f"after_{ev}_{l.strip()}"; cur = {"id": f"dlg.{sid}", "context": f"Two bystanders, a little after: {ev}.", "channel": "ambient", "priority": "ambient", "lines": []}
            if C / "dialogue" / f"{sid}.json" in files: err.append(f"{sid}: twice")
            files[C / "dialogue" / f"{sid}.json"] = cur; talk.append({"id": f"aftertalk.{ev}_{l.strip()}", "event": ev, "script": f"dlg.{sid}"}); continue
        who, feel, text = (x.strip() for x in l.split(" : ", 2)); a, voice, age = WHO[who]; n = len(cur["lines"]) + 1
        if len(text) > 90: err.append(f"{cur['id']}: {len(text)} characters: {text}")
        cur["lines"].append({"id": f"l{n}", "speaker": f"npc.{a}", "emotion": feel, "text": text, "voice": voice, "age": age, "part": "a" if n % 2 else "b"})
    for d in files.values():
        parts = {p: {(l["voice"], l["age"]) for l in d["lines"] if l["part"] == p} for p in "ab"}
        if any(len(v) != 1 for v in parts.values()) or parts["a"] == parts["b"]: err.append(f"{d['id']}: two different voices, by turns")
    if not all((C / "npc_archetypes" / f"{a}.json").exists() for a, _, _ in WHO.values()): err.append("archetype missing")
    barks = {l["text"] for f in (C / "barks").glob("*.json") for l in json.loads(f.read_text()).get("lines", [])}
    texts = [l["text"] for d in files.values() for l in d["lines"]]
    err += [f"said twice: {t}" for t in sorted(set(texts)) if texts.count(t) > 1 or t in barks]
    for e in EVENTS:
        if sum(t["event"] == e for t in talk) < 6: err.append(f"{e}: fewer than 6")
    files[C / "after_talk.json"] = {"_note": "Built by narrative/tools/after_talk.py; edit there. What bystanders say to each other after a shot, a punch, a drawn gun, a car on the sidewalk or somebody on the ground. Any two walkers of the right voice and age may play one; `part` a and b are the two of them. The first line stands on its own if only one is left. `rules`: wait `afterS` from the event (and until the danger is over and nobody is running), within `radiusM` of the place, at most `maxPerEvent` exchanges with `gapS` between them, and use every exchange of an event before any repeats. Not during a story scene. The moment itself uses the barks contexts shot, punch, gun, bad_driving, body.",
        "rules": {"afterS": [15, 120], "radiusM": 30, "maxPerEvent": 2, "gapS": [12, 25]}, "talk": talk}
    for f, d in files.items():
        s = json.dumps(d, ensure_ascii=False, indent=2) + "\n"
        if check:
            if not f.exists() or f.read_text() != s: err.append(f"{f.name}: out of date")
        elif not err: f.write_text(s)
    print(*err, sep="\n"); print(f"after talk: {len(talk)} exchanges, {len(texts)} lines; {len(err)} errors"); sys.exit(bool(err))
main()
