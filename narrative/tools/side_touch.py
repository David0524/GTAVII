#!/usr/bin/env python3
"""Ten side stories made more of this city (oversight, 24 Dec; the list is LOVE_LETTER.md, section 3): lines added or changed inside
existing steps. Run after dlg_side.py and line_gates.py: they write the older text, this puts the lines in. Safe to run again.
  side_touch.py [--check]      also writes narrative/SIDE_TOUCH.md, the table for missions 3"""
import json, sys
from pathlib import Path
R = Path(__file__).resolve().parents[2]; D = R / "content" / "dialogue"
CHECK, T, err, n = "--check" in sys.argv, [], [], 0
OLD = {"side_numbers_runner_1": "Slips from the barber, the newsstand, the candy store. Back by noon. Walk, don't run.", "side_last_train_2": "Twenty-Third! Thank you. Here's my card. I'm a secretary. I know everybody's secrets."}


def go(sid, story, step, *ops):
    global n
    p = D / f"{sid}.json"; d = json.loads(p.read_text()); L = d["lines"]; before = json.dumps(d)
    for op, i, after, sp, em, tx in ops:
        if len(tx) > 90: err.append(f"{sid} {i}: {len(tx)} characters")
        l = next((x for x in L if x["id"] == i), None)
        if op == "set": l["text"] = tx; T.append((story, step, f"dlg.{sid}#{i}", OLD[sid], tx)); continue
        if l is None:
            l = {"id": i}; L.insert(0 if after is None else next(j for j, x in enumerate(L) if x["id"] == after) + 1, l)
        l.update(speaker=sp, emotion=em, text=tx); T.append((story, step, f"dlg.{sid}#{i}", "new, first" if after is None else f"new, after {after}", tx))
    if json.dumps(d) != before:
        n += 1
        if CHECK: err.append(f"{sid}: not applied")
        else: p.write_text(json.dumps(d, ensure_ascii=False, indent=2) + "\n")


BT, EP, AD, SR, HB = "npc.bank_teller", "char.earl_poole", "npc.film_ad", "npc.subway_rider", "npc.hotel_bar_regular"
RS, TE, AM, MG = "npc.sro_resident", "npc.ticker_editor", "char.anna_moretti", "char.marty_fence"
go('side_telegrams_1','telegrams','o1',('new','l3','l2',BT,'brisk',"And get a name on each slip. A name. Last week I got 'Who wants to know?'"))
go('side_telegrams_2','telegrams','o6',
 ('new','l0a',None,BT,'reading',"Let's see the slips. Twenty-Eighth Street signed, 'Not before supper.' That's not a name."),
 ('new','l0b','l0a',BT,'reading',"Thirty-Ninth signed, 'Read to me by the messenger.' You read it to her?"),
 ('new','l0c','l0b',BT,'softer',"Her glasses were upstairs. They're always upstairs. People don't want to be alone with it."))
go('side_numbers_runner_1','numbers_runner','o1',
 ('set','l1',None,None,None,"Barber keeps his in a rolled towel. Newsstand, in yesterday's paper. Back by noon."),
 ('new','l1b','l1',EP,'slow',"Don't ask for them. Ask for a towel. Ask for yesterday's paper."))
go('side_numbers_runner_2','numbers_runner','o6',
 ('new','l0a',None,EP,'quiet',"Barber's on four-one-seven again. It was his brother's room at Bellevue. Nine years."),
 ('new','l0b','l0a',EP,'dry',"If it ever hits, I'm broke, and I'll be the first one to shake his hand."))
go('side_stunt_1','night_rate_stunts','o1',
 ('new','l1b','l1',AD,'bullhorn',"And mind the woman with the groceries. She lives here. She's been in every take."))
go('side_stunt_2','night_rate_stunts','o4',
 ('new','l0a',None,AD,'bullhorn',"Who's in the shot? …Again? Ma'am! Ma'am, we're making a picture! …She says so is she."),
 ('new','l0b','l0a',AD,'low',"Ten dollars and she'll turn her kitchen light off. Pay her. Everybody pays her."))
go('side_last_train_1','last_train','o1',
 ('new','l2','l1',SR,'squinting',"What did the loudspeaker say? I got 'express,' 'Queens' and 'sorry.'"),
 ('new','l3','l2',SR,'tipsy',"That man heard 'local.' That one heard his name. I'm going with you."))
go('side_last_train_2','last_train','o4',
 ('set','l1',None,None,None,"This is my train! Thank you. Here's my card. I'm a secretary. I know everybody's secrets."))
go('side_corner_pocket_1','corner_pocket','o2',
 ('new','l3','l2',HB,'low',"And that table rolls toward Ninth Avenue. Everybody in here knows it. Now you do."))
go('side_corner_pocket_2','corner_pocket','o4',
 ('new','l2','l1',HB,'impressed',"You shot for Ninth Avenue. Took me eleven years to shoot for Ninth Avenue."))
go('side_desk_requests_1','desk_requests','o1',
 ('new','l1b','l1',RS,'apologetic',"Ring his night bell. He throws them down in a sock. He'll want the sock back."))
go('side_desk_requests_2','desk_requests','o4',
 ('new','l2','l1',RS,'wry',"Is that the green sock? I'm honored. Mrs. Abel only ever got the brown."))
go('side_ticker_1','photo_night_desk','o1',
 ('new','l3','l2',TE,'rapid',"Page four's set around a lost parrot. Get me something, or the parrot runs."))
go('side_ticker_2','photo_night_desk','o5',
 ('new','l1b','l1',TE,'rapid',"The parrot goes to page nine. They'll be sore downstairs. They liked the parrot."))
go('side_fence_wants_1','fence_wants','o2',
 ('new','l3','l2',MG,'flat',"That lamp? Don't read the tag. …I know it says 'Room Six.' I said don't read it."))
go('side_collections_marked_2','collections_marked','o3',
 ('new','l3','l2',AM,'dry',"Then count it. Out loud. Nobody ever had the nerve to count it out loud."))

new = "You darling. Those are my sister's shoes. He'd have had to answer to her. Here, take it."  # written in build_events.py
if json.loads((R / "content/side/ev_bike_snatch.json").read_text())["barks"]["returned"][1] != new: err.append("ev_bike_snatch: returned line")
T.append(("ev_bike_snatch", "o2", "barks.returned", "Oh, you darling. Here, for your trouble. Don't argue.", new))
md = "\n".join(["# Side stories: lines added or changed", "", "> Built by `narrative/tools/side_touch.py`; don't edit by hand. For missions 3: no new places, people or steps.", "",
                "One step changed: *Last Train Home* o3 now escorts `npc.subway_rider`, who does the talking, and o4 reads \"Say goodbye at her train\".", "",
                "| Story | Step | Line | Before | Now |", "|---|---|---|---|---|"] + ["| " + " | ".join(r) + " |" for r in T]) + "\n"
q = R / "narrative/SIDE_TOUCH.md"
if CHECK: err += [] if q.exists() and q.read_text() == md else ["SIDE_TOUCH.md is out of date"]
elif not err: q.write_text(md)
print("\n".join(err)); print(f"side touch: {len(T)} lines, {n} files changed; {len(err)} errors"); sys.exit(bool(err))
