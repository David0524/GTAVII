#!/usr/bin/env python3
"""What somebody at the player's side says when the player walks or drives the wrong way, or runs into people (oversight, 25 Dec).
Writes content/companions.json; --check: in bounds and up to date. Keys: "<mission id>#<objective id>" or a role ("npc.subway_rider").
wrong: away from the goal. hit: the player ran into, struck or drove at somebody who did nothing. Each a shuffle bag, never the same twice in a row."""
import json, re, sys
from pathlib import Path
C = Path(__file__).resolve().parents[2] / "content"
OUT = C / "companions.json"
X = """
mission.dusk_on_broadway#o2 | char.carl_mayhew
wrong | wry | Broadway's this way, kid. It's been this way since the Dutch.
wrong | patient | Uptown. Like old times. We never got lost, we got paid.
wrong | dry | You walk, I'll sweat here. Come back when you're done.
hit | low | Easy. You need a badge for that, kid.
hit | wry | That one was a citizen. You used to be able to tell.
hit | dry | There he is. And they told me you'd gone soft.
stop | wry | Coffee. Sure. I'll hold up this lamppost.
stop | dry | Go ahead, eat. It's my evening. I was only using it to sweat.
stop | sentimental | You still take it light? Some things they can't take off a man.
resume | dry | Like I was saying, before you got hungry.
resume | wry | Where was I. Doesn't matter. Walk.
resume | patient | You done shopping? Good. So.
late | wry | Past midnight, kid. You had a desk at eleven. I only mention it.
late | dry | Two in the morning. I've had marriages shorter than this walk.
late | patient | You hear that? That's the milk trucks. That's how long we've been going to Thirty-First.
mission.the_address#o6b | char.tina_mercado
wrong | quick | Del. Thirty-Ninth is that way. My feet know it and they hate you.
wrong | wry | Is this the scenic route? I've seen it. It's got Lonnie in it.
wrong | nervous | Not to be rude, mami, but they're behind us and so is home.
hit | hissed | Del! We're supposed to be nobody. Nobodies say excuse me.
hit | wry | That's a stranger. We're running from different people.
hit | quick | Sorry! She's sorry! We're both very sorry! Walk, walk.
mission.the_march#o2 | char.odessa_pruitt
wrong | firm | Uptown, Mr. Arce. The city gave us one street. I mean to use it.
wrong | dry | I am sixty-seven years old. I do not walk any block twice.
wrong | patient | They're following my hat, Mr. Arce. My hat is going to Herald Square.
hit | sharp | Mr. Arce. You will apologize to that person.
hit | steady | They want us to push. So we don't push.
hit | cold | Not beside me. Not today.
npc.subway_rider | npc.subway_rider
wrong | tipsy | That sign said something else. I read it with both eyes.
wrong | worried | My cat gets fed at one. This isn't toward my cat.
wrong | polite | Excuse me. Are we lost, or is it me?
hit | shocked | Oh! Sorry! We're sorry! Were we sorry?
hit | tipsy | You bumped him. I felt it over here.
hit | worried | Could we get there without touching anybody?
npc.cab_fare | npc.cab_fare
wrong | annoyed | The numbers are going the wrong way. I can count, you know.
wrong | dry | I said the address. You heard an adventure.
wrong | suspicious | That's the same mailbox. I waved at it before.
hit | shouting | That was a person! That was a whole person!
hit | faint | I'll walk. I'll walk from here. I like walking.
hit | shouting | The brake! It's the other one! The other one!
"""
HOW = {
 "wrong": "The player is at least 40 m farther from the goal (or from the next point of the route) than the closest they have been, and still moving away. Again only after another 40 m or 25 s. Stops the moment they turn round.",
 "hit": "The player knocks down, strikes, robs or drives into somebody who did nothing, with the companion in sight. At most once in 12 s; three hits in a minute: the third line, then silence.",
 "stop": "Only where there is one. The player goes into a shop or buys from a cart while the companion walks along: one line, as the door opens or the thing is paid for. Not twice in 60 s.",
 "resume": "Only where there is one. A piece of the walk's talk was cut off because the player went into a shop, a fight or out of earshot (over 15 m). The line being spoken ends; the rest of the piece waits. Back within 12 m for 2 s: one `resume` line, then the piece goes on with its next line. Nothing of the piece is lost, nothing is said twice.",
 "late": "Only where there is one, and in order, each once in the mission: the first after midnight, the second after 2 a.m., the third after 4 a.m., while the companion is within 12 m and nobody else is speaking. If one was missed, it is dropped, never said late.",
 "both": "Waits for a story line that is playing and never cuts one off. One shuffle bag per kind; the bag's first line is never the last one heard. Never in a fight or a chase the story started. In M22 a detour that puts distance between Tina and Lonnie's crew is not the wrong way: count `wrong` only when nobody follows.",
 "cab": "npc.cab_fare: any fare in the player's cab, together with the pool barks.cab_fare. `hit` is a pedestrian or another car.",
}


def main():
    err, out, key, n = [], {}, None, 0
    for r in X.strip().splitlines():
        f = [x.strip() for x in r.split(" | ")]
        if len(f) == 2: key = f[0]; out[key] = {"speaker": f[1], "wrong": [], "hit": []}; continue
        kind, emo, text = f; n += 1
        if len(text) > 90: err.append(f"{key}: {len(text)} characters: {text}")
        L = out[key].setdefault(kind, [])
        L.append({"id": f"{kind[0]}{len(L) + 1}", "emotion": emo, "text": text})
    for k, v in out.items():
        if min(len(v["wrong"]), len(v["hit"])) < 3: err.append(f"{k}: fewer than three lines")
        if "#" in k:
            m, o = k.split("#"); hit = [d for d in (json.loads(p.read_text()) for p in (C / "missions").glob("*.json")) if d["id"] == m]
            ob = next((x for x in hit[0]["objectives"] if x["id"] == o), None) if hit else None
            if not ob or ob.get("who") != v["speaker"]: err.append(f"{k}: that step has no such companion")
    # every escort with a speaking companion has lines
    for p in (C / "missions").glob("*.json"):
        d = json.loads(p.read_text())
        err += [f"no lines: {d['id']}#{o['id']}" for o in d["objectives"] if o["type"] == "escort" and f"{d['id']}#{o['id']}" not in out]
    t = [l["text"] for v in out.values() for k in ("wrong", "hit", "stop", "resume", "late") for l in v.get(k, [])]; err += [f"twice: {x}" for x in set(t) if t.count(x) > 1]
    s = json.dumps({"id": "companions", "note": "Built by narrative/tools/companions.py; edit there. What somebody at the player's side says when the player goes the wrong way or hits people.", "how": HOW, "lines": out}, ensure_ascii=False, indent=1) + "\n"
    if "--check" in sys.argv:
        if not OUT.exists() or OUT.read_text() != s: err.append("out of date")
    elif not err: OUT.write_text(s)
    print(*err, sep="\n"); print(f"companions: {len(out)} people, {n} lines; {len(err)} errors"); sys.exit(bool(err))
main()
