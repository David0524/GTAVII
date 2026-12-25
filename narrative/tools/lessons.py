#!/usr/bin/env python3
"""The first hour's lessons: one help card per control or system, with words for keys, pad and touch (oversight, 24 Dec).
Writes content/ui/lessons.json.   lessons.py --check  = nothing out of date, lines fit, every `teach` in a mission has a card.
Row: verb | minute first needed | first needed when | who can tell it is needed | keys | pad | touch | second line
{use} and the like are the player's live key. '=' repeats the field before it. A minute of '-' is after the first hour."""
import json, re, sys
from pathlib import Path
C = Path(__file__).resolve().parents[2] / "content"
ROWS = """
move | 0 | the player has control for 4 s and has not moved | ui | {move} to walk. | {move} to walk. | Drag on the left to walk. |
look | 0 | the player has moved, and the view has not turned for 4 s | ui | Move the mouse to look around. | {look} to look around. | Drag on the right to look around. |
talk | 1 | somebody to talk to is within reach, and no car | gameplay | Press {use} to talk. | = | Tap the button to talk. |
sprint | 2 | 20 m walked without running | gameplay | Hold {sprint} to run. | = | Push to the rim to run. |
alt_talk | 3 | a passer-by is within reach, no mission talk within 20 s | gameplay | Hold {use} to mouth off. | = | Hold the button to mouth off. | New Yorkers mouth back.
map | 4 | the first walk ends, or 30 s without getting nearer the goal | gameplay | Press {map} for the map. | = | Tap the small map to open it. | Streets cross avenues. Uptown counts higher.
wait | 10 | a step waits for an hour | mission | Press {use} at the desk to wait. | = | Tap Wait to let the clock run. | Shops close. Streets change.
melee | 11 | somebody hostile within 4 m | gameplay | Press {melee} to punch. | = | Tap to punch. |
disarm | 12 | a gun is held on the player within 5 m | gameplay | Hold {melee}: a heavy blow frees the gun. | = | Hold to punch hard. It frees the gun. | Stagger them first.
heavy | 12 | two light blows have landed | gameplay | Hold {melee} for a heavy blow. | = | Hold for a heavy blow. | It opens a guard.
guard | 12 | the second blow taken with hands down | gameplay | Hold {aim} to guard. {jump} to sidestep. | = | Hold Aim to guard. Tap Roll to sidestep. | A big swing goes through a guard.
witness | 13 | a witness sets off for a call box | gameplay | A witness is running for the police call box. | = | = | The red box on a post. Stop them or pay them.
heat | 14 | the police are looking for the player for the first time | gameplay | Get out of their sight. Stay out. | = | = | Corners, doorways, a change of clothes.
save | 15 | the first mission has ended and its card is gone | ui | The game saves itself as you go. | = | = | Your own copy: pause, System, Saves.
wound | 16 | bleeding, and no fight for 3 s | gameplay | You're bleeding. Use the gauze: {inventory}. | = | You're bleeding. Use the gauze: Pockets. | No gauze? A hot plate at a diner does it.
bribe | 17 | an officer has stopped the player, who has $10 | gameplay | Press {use} to offer the cop money. | = | Tap Pay off to offer the cop money. | Some take it. Some take offense.
surrender | 17 | an officer has stopped the player, who has less than $10 | gameplay | Press {use} to put your hands up. | = | Tap Hands up. | A night in the tank. Not the river.
elevator | 20 | at an elevator door, a step leads upstairs | gameplay | Press {use} at the elevator. | = | Tap the button at the elevator. | It gets there. Don't rush it.
pick_up | 22 | a gun on the ground within 4 m | gameplay | Press {use} to pick up the gun. | = | Tap the button to pick up the gun. | Before somebody else does.
enter_car | 29 | a step needs a car, and one is near | mission | Press {vehicle} by the door to get in. | = | Tap the button by the door to get in. |
drive | 29 | in the driver's seat for the first time | gameplay | W for gas. S to brake, then reverse. | Right trigger for gas, left to brake. | Slide up the pedal for more gas. | Avenues run one way. Check the arrows.
exit | 32 | the car stops where a step ends on foot | gameplay | Press {vehicle} to get out. | = | Tap Exit to get out. |
shop | 40 | outside an open shop with money in hand, no mission step close | gameplay | Go in and talk to the counter to buy. | = | = | Cash only. Hours on the door.
follow | 45 | a step says follow | mission | Keep them in sight. Not too close. | = | = | Let the crowd hide you.
crouch | 60 | a step says stay unseen | mission | Press {crouch} to stay low. | = | Tap Crouch to stay low. | Hang back. Let them lead.
photo | 62 | a step asks for a picture | mission | Turn to frame it, then press {use}. | = | Frame it, then tap the shutter. | Too far is a blur. Too close is caught.
phone | - | at a payphone with a dime, no mission step close | gameplay | Press {use} at a phone booth. A dime. | = | Tap Phone at a booth. A dime. | Only people whose number you have.
cab | - | a cab phoned for has stopped | gameplay | Your cab is at the curb, light on. | = | = | It won't wait all night.
subway | - | at a subway entrance, no mission step close | gameplay | Take the stairs. A token is 35 cents. | = | = | Nobody looks for you down there.
lock_on | - | a gun in the player's hand | gameplay | Hold {aim} to aim. Then {fire}. | = | Tap a target to aim. Then Fire. | Everybody hears a gun.
reload | - | the gun is empty | gameplay | Press {reload} to reload. | = | Tap Reload. | Six shots. Count them.
cover | - | shot at, on foot, a wall or car within 2 m | gameplay | Press {cover} to take cover. | = | Tap Cover by a wall or a car. | Brick stops bullets. Glass doesn't.
weapons | - | a second weapon is in the player's pockets | gameplay | Hold {weaponSelect} to change what you hold. | = | Hold the weapon button to change it. |
sleep | - | at the lead's own bed | gameplay | Press {use} at your bed to sleep. | = | Tap Sleep at your bed. | It heals you. You pick the hour.
lead | - | the first time another lead may be played freely | ui | Pause to change who you play. | = | = | They get on with their lives without you.
"""
# lessons that name something the build cannot do yet; the card stays off until its team says it works
OFF = {"subway": "nothing in the game sends UI's `travel` event, so no entrance opens (playtest saw the same)",
       "cab": "a phoned cab stops, but gameplay's boardCab is called by nobody, so the player cannot get in"}
RULES = ["One card at a time. The next waits until the last has been gone 20 s, unless it is about danger (witness, heat, wound, bribe, surrender, disarm).",
         "Never while anybody in a scene or on the phone is speaking, a choice is open, or the police radio line is up.",
         "Never for a control the player has already used. Using it closes the card.",
         "At most three times each, never twice in a row. A card whose moment has passed is dropped, not kept for later.",
         "On foot: no driving card. In a car: no cover, talk, phone, shop or crouch card.",
         "A card shows the player's own key. If there is no key for it, show the touch line, never a control the player does not have."]


def main():
    check, err, out = "--check" in sys.argv, [], []
    for r in ROWS.strip().splitlines():
        p = [x.strip() for x in r.split("|")]
        if len(p) != 8: raise SystemExit(f"{len(p)} fields: {r}")
        v, m, when, who, keys, pad, touch, aside = p
        pad = keys if pad == "=" else pad; touch = pad if touch == "=" else touch
        e = {"verb": v, "minute": None if m == "-" else int(m), "when": when, "from": who, "keys": keys, "pad": pad, "touch": touch}
        if aside: e["second"] = aside
        if v in OFF: e["off"] = OFF[v]
        out.append(e)
        for t in (keys, pad, touch, aside):
            if len(re.sub(r"\{\w+\}", "Shift", t)) > 45: err.append(f"{v}: over 45: {t}")
        if "{" in touch: err.append(f"{v}: touch names a key")
    verbs = [e["verb"] for e in out]
    err += [f"twice: {v}" for v in set(verbs) if verbs.count(v) > 1]
    for f in sorted((C / "missions").glob("*.json")):
        for o in json.loads(f.read_text())["objectives"]:
            t = o.get("teach") or []
            err += [f"{f.stem} {o['id']}: no lesson '{x}'" for x in t if x not in verbs]
            if len(t) > 2: err.append(f"{f.stem} {o['id']}: {len(t)} lessons at once")
    s = json.dumps({"_note": "Built by narrative/tools/lessons.py; edit there. The words of every help card: keys, pad and touch, with an optional second line. `when` is the moment it is first needed and `from` who can tell. `minute` is roughly when in the first hour (null = later). `off` = do not show it until that works.", "rules": RULES, "lessons": out}, ensure_ascii=False, indent=2) + "\n"
    f = C / "ui" / "lessons.json"
    if check and (not f.exists() or f.read_text() != s): err.append("lessons.json: out of date")
    if not check and not err: f.write_text(s)
    print(*err, sep="\n"); print(f"lessons: {len(out)} cards, {len(OFF)} off; {len(err)} errors"); sys.exit(bool(err))
main()
