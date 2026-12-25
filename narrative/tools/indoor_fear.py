#!/usr/bin/env python3
"""What people indoors say when a gun comes out or a fight starts, and just after (oversight, 24 Dec; sim builds the reactions).
Writes content/barks/indoor_fear.json, context "<room>.<gun|fight|after>", room = lobby, bar, diner, shop, ward, station.  --check: in bounds and up to date.
Rules: nobody is a hero, nobody begs for long, nobody names the player or guesses man or woman; some are funny because they are frightened.
`gun` also serves for shots. A line in `after` waits until it is over. `who`: staff or guest, so a guest doesn't talk about her own counter."""
import json, re, sys
from pathlib import Path
P = Path(__file__).resolve().parents[2] / "content" / "barks" / "indoor_fear.json"
X = """
lobby.gun
staff | frightened | The safe's behind the clock. I never saw you. I never saw the clock.
guest | whispered | Get behind the sofa. Not that end, that end's got no back.
guest | frightened | Don't run for the elevator. It takes a week.
staff | shaking | I only do nights. Please. I only do nights.
lobby.fight
staff | alarmed | Not on the carpet! It's the last good carpet!
guest | alarmed | Somebody call somebody!
guest | nervous | I'm going up to my room. I'm taking the stairs.
lobby.after
guest | shaken | Is it over? I had my eyes shut since the clock.
staff | trembling | Anybody hurt? No? Then who's screaming? …Oh. That was me.
bar.gun
staff | low | Everybody on the floor. Yeah, I know it's sticky. On the floor.
guest | frightened | I'm not here. I told my wife I'm not here.
guest | whispered | Put the glass down, Al. Al. Put the glass down.
staff | tight | Nobody's a hero in my place. Heads down.
bar.fight
staff | loud | Outside! You want to do that, there's a whole street!
guest | alarmed | Watch the bottles! Watch the bottles!
guest | nervous | Pick up your drink. Always pick up your drink first.
bar.after
staff | shaken | Okay. Okay. I'm having one. Who else is having one?
guest | shaken | Look at that. I never spilled a drop. I can't feel my legs.
diner.gun
guest | frightened | Under the table. Leave the eggs. Leave the eggs!
staff | shaking | Register's open. There's forty dollars and a button.
guest | whispered | Don't look over there. Look at the pie.
staff | frightened | Get down, hon. Get down, get down.
diner.fight
staff | loud | Hey! That's hot coffee back here! I'll use it!
guest | alarmed | My soup! They're in my soup!
guest | nervous | I'll sit at the counter. I'll sit in New Jersey.
diner.after
staff | shaken | Anybody want a refill? My hands need something to do.
guest | faint | I'd like my check, please. I'd like it very much.
shop.gun
staff | frightened | Take it. Whatever it is. I'll write it up as a sale.
guest | whispered | Behind the coats. Quick. Don't breathe on the coats.
staff | shaking | There's a bell under here and I'm not touching it. See? Not touching it.
guest | frightened | I came in for a button. One button!
shop.fight
staff | alarmed | Not the window! I just paid for that window!
guest | alarmed | Let me out! Which way does this door go?
staff | loud | You break it, you… oh, never mind. Everybody out the back!
shop.after
staff | shaken | I'm closing early. I'm closing till Thursday.
guest | faint | I've still got the hat on. I haven't paid for the hat.
ward.gun
staff | low | Lights off. Curtains shut. Nobody on this floor makes a sound.
guest | whispered | I came in with a toe. One toe.
ward.fight
staff | furious | This is a hospital! You want a bed? I'll get you a bed!
guest | alarmed | Mind the drip! That's attached to me!
ward.after
staff | steady | Everybody breathe. Slower. That's an order, not a suggestion.
guest | shaken | My pulse is what? No. Take it again tomorrow.
station.gun
staff | loud | In here? You pulled that in here? Everybody down!
guest | frightened | I only came to report a bicycle.
station.fight
staff | dry | There's thirty cops in this building. Go ahead. Finish.
guest | nervous | I'll come back. The bicycle can wait.
station.after
staff | tired | Wonderful. Now I've got to type all that up.
guest | shaken | Where do I sign? I'd like to sign it and go home.
"""


def main():
    err, lines, ctx = [], [], None
    for r in X.strip().splitlines():
        if " | " not in r: ctx = r.strip(); continue
        who, emo, text = (x.strip() for x in r.split(" | "))
        if len(text) > 90: err.append(f"{ctx}: {len(text)} characters: {text}")
        if re.search(r"\b(kid|kids|child|children|boy|girl|sir|lady|mister|he|she|him|her)\b", text, re.I): err.append(f"{ctx}: a word this pool may not use: {text}")
        lines.append({"context": ctx, "emotion": emo, "text": text, "who": who})
    n = {c: sum(l["context"] == c for l in lines) for c in {l["context"] for l in lines}}
    want = {f"{r}.{k}": m for r in ("lobby", "bar", "diner", "shop") for k, m in (("gun", 4), ("fight", 3), ("after", 2))}
    want |= {f"{r}.{k}": 2 for r in ("ward", "station") for k in ("gun", "fight", "after")}  # hospital and station house (sim asked, 25 Dec); homes stay silent
    if n != want: err.append(f"counts: {n}")
    texts = [l["text"] for l in lines]; err += [f"said twice: {t}" for t in set(texts) if texts.count(t) > 1]
    s = json.dumps({"id": "barks.indoor_fear", "core": False, "note": "Built by narrative/tools/indoor_fear.py; edit there. People indoors when a gun comes out (gun, also shots), a fight starts (fight), and once it is over (after). Context \"<room>.<event>\"; `who` staff = whoever works there, guest = anybody else; every voice is an adult. Other rooms: a hotel, station or office takes lobby; a club or pool hall takes bar; a lunch counter or coffee shop takes diner; any store, bank or barber takes shop. At most two people speak per event, a second or more apart; the rest are quiet. `after` once, 6 to 20 s after the danger is gone.", "lines": lines}, ensure_ascii=False, indent=2) + "\n"
    if "--check" in sys.argv:
        if not P.exists() or P.read_text() != s: err.append("out of date")
    elif not err: P.write_text(s)
    print(*err, sep="\n"); print(f"indoor fear: {len(lines)} lines; {len(err)} errors"); sys.exit(bool(err))
main()
