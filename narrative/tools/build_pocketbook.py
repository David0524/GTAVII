#!/usr/bin/env python3
"""Pocketbook: the lead's own notebook in Pockets, our stand-in for GTA's phone and RDR2's journal (UI and gameplay ask,
3 Dec 2026; narrative owns the content).

  python3 narrative/tools/build_pocketbook.py        # writes content/ui/pocketbook.json

One book per lead. PEOPLE lines appear when the lead first shares a scene with someone, JOBS lines when a mission opens
(struck through with a result line when it's done), side-quest leads when one is found, ADDRESSES when a place is
discovered. Hand-written lines are below in each lead's voice; side quests and addresses are filled from their specs.
Limits: name/where <= 40, note <= 90. No line may say more than the lead knows at its trigger."""
import json, glob, re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
C = ROOT / "content"
T, D, N = "char.teddy_arce", "char.delphine_moore", "char.nick_varelas"
LEAD = {"t": T, "d": D, "n": N}

HANDS = {
    T: {"book": "Black spiral memo book, the size of a patrol notebook", "hand": "block capitals, ballpoint, pressed hard",
        "habit": "Grid directions and times, like a report. 'For the record' at most once a page."},
    D: {"book": "Green steno pad, spiral on top", "hand": "neat looped hand, blue ink, numbers circled",
        "habit": "Counts everything. Rules numbered. Amounts to the dollar."},
    N: {"book": "Burgundy leather appointment diary, gilt edges", "hand": "slanted fountain pen, the odd Greek word",
        "habit": "Money as weather. A Kastoria proverb now and then, translated badly on purpose."},
}

# Fictional 1974 exchange: KLondike 5 (= 555), numbers in the 01xx block reserved for fiction.
PHONE = {"char.carl_mayhew": "KLondike 5-0100", "char.luis_navarro": "KLondike 5-0100", "char.pat_kearney": "KLondike 5-0100",
         "char.howard_lisle": "KLondike 5-0122", "char.marjorie_kell": "KLondike 5-0122", "char.augie_lomax": "KLondike 5-0133",
         "char.claudette_bijou": "KLondike 5-0168", "char.manny_soto": "KLondike 5-0131", "char.odessa_pruitt": "KLondike 5-0131",
         "char.carmen_arce": "KLondike 5-0114", "char.delroy_tate": "KLondike 5-0127",
         "char.tina_mercado": "KLondike 5-0139", "char.eleni_varelas": "KLondike 5-0142",
         "char.bernard_ostrow": "KLondike 5-0156", "char.rita_haines": "KLondike 5-0161",
         "char.nora_finch": "KLondike 5-0173", "char.ruth_calloway": "KLondike 5-0188",
         "char.gordon_whitlock": "KLondike 5-0190", "char.marty_fence": "KLondike 5-0195"}

# (character, lead) -> (where, note). Trigger: the first mission in that lead's book whose scene includes them.
P = {
 # --- Teddy -------------------------------------------------------------------------------------------------------
 ("carl_mayhew", "t"): ("Midtown Central, W 31st St", "Old partner, Sgt. now. Walked me up Broadway with an offer. For the record: no."),
 ("odessa_pruitt", "t"): ("Corwin lobby, the chair by the radiator", "Thirty years in hotel laundry. Knows every coat that comes through my door."),
 ("bernard_ostrow", "t"): ("Corwin, room 703", "Retired court stenographer. If it was said in the lobby, he has it down."),
 ("carmen_arce", "t"): ("Penn South co-op, W 26th & 8th Ave", "Mamá. Feld Frocks, W 37th. Sunday dinner, no excuses."),
 ("gus_wilkie", "t"): ("Corwin basement", "Super. Fixes the boiler, jumps at the buzzer. Scared of somebody."),
 ("inez_rivera", "t"): ("Corwin, 4th floor", "Placed here by welfare with her mother. Watches the stairs."),
 ("vic_prentiss", "t"): ("Corwin lobby, uninvited", "'Relocation consultant.' Envelopes and a smile. Keep him off the elevator."),
 ("walter_hollis", "t"): ("Corwin, room 1112", "Mr. Hollis. Seventy-four, chess at midnight, won't take the buyout."),
 ("delroy_tate", "t"): ("Penn Station cab line, 7th Ave side", "Hacks the Penn line. Lent me his cab. Owes me nothing, says otherwise."),
 ("luis_navarro", "t"): ("Herald Square foot post", "My rookie, once. Still believes in it. Don't ruin that."),
 ("augie_lomax", "t"): ("Carriers' garage, W 38th & 9th", "Runs the racks on Seventh. Remembers me from the job. That's bad."),
 ("dwayne_little", "t"): ("Seventh Ave, 35th to 39th", "Pushboy. Draws dresses on the back of tickets. Good ones."),
 ("hector_villalba", "t"): ("Carriers' garage dispatch window", "Augie's right hand. Counts racks, counts people."),
 ("jung_ho_baek", "t"): ("Seoul Star Imports, W 29th St", "Wigs and handbags. Paid the envelope like a man swallowing a nail."),
 ("sam_feld", "t"): ("Feld Frocks, W 37th St", "Forty on the floor, Mamá among them. Pays the surcharge, hates it."),
 ("howard_lisle", "t"): ("Lisle & Associates, 5th & W 36th", "The face from 1971. A lawyer now. Lunches at the same table."),
 ("marjorie_kell", "t"): ("Lisle & Associates, front desk", "Lisle's secretary, fifteen years. Saw my camera. Said nothing."),
 ("ruth_calloway", "t"): ("Herald Square lunch counter", "Special Prosecutor's office. Wants me in a wire. Thinking."),
 ("pat_kearney", "t"): ("Midtown Central, front desk", "Desk sergeant. Kept my file in his drawer, not downtown."),
 ("earl_poole", "t"): ("Shoeshine stand, 42nd & 7th", "Shines shoes, banks the numbers. First envelope on the route."),
 ("jimmy_brannock", "t"): ("Plainclothes car, 8th Ave", "Brannock. Wurtz's collector. Smiles while he counts."),
 ("lonnie_gage", "t"): ("Eighth Ave, the hotel doors", "Pimp. Works with Brannock. Hit the handover with his crew."),
 ("tina_mercado", "t"): ("Eighth Ave strip, the Arden side", "Delphine's friend. Fast mouth, kind eyes."),
 ("anna_moretti", "t"): ("Moretti & Sons, W 28th St", "Flowers, second generation. Told me no at five a.m. Respect."),
 ("mi_sook_baek", "t"): ("Seoul Star Imports, the back office", "Runs the merchants' kye. Looked at me like a bad ledger line."),
 ("stavros_kallis", "t"): ("Kallis Fur Salon, W 29th & 7th", "Furs. Talks about Varelas the whole time I collect."),
 ("yiannis_doukas", "t"): ("Varelas & Co. cutting floor", "Head cutter, union steward. Counted the vault for me twice."),
 ("manny_soto", "t"): ("Corwin desk, 7 a.m. to 3 p.m.", "Day clerk. Hands me the shift and the gossip."),
 ("mei_lin_chow", "t"): ("Feld Frocks, the machine by Mamá", "Operator, piecework at home too. Mamá's friend on the line."),
 ("nora_finch", "t"): ("Evening Dispatch, city room", "Reporter. Buys the coffee, wants the story. Better at it than me."),
 ("ray_bauer", "t"): ("Lucky Quarter arcade, 42nd & 8th", "Arcades and the Arden bar. Sweats in air conditioning."),
 ("rita_haines", "t"): ("Arden lobby bar", "Pours for Bauer, holds Delphine's club together. Don't lie to her."),
 # --- Delphine ----------------------------------------------------------------------------------------------------
 ("claudette_bijou", "d"): ("Hotel Pennsylvania, housekeeping", "Club member. Chambermaid. Sends $40 home every Friday. Her turn this month."),
 ("jimmy_brannock", "d"): ("Plainclothes car, 8th Ave & W 38th", "Brannock. Collector. Raised the tax to $25 a head. Rule: count his visits."),
 ("lonnie_gage", "d"): ("Eighth Ave, outside the Arden", "Lonnie. Pimp. Stands where we stand. Rule: never alone with him."),
 ("marcus_teague", "d"): ("Arden night porter's desk", "Marcus. Holds the back door for us. Tip him, every time."),
 ("rita_haines", "d"): ("Arden lobby bar", "Rita. Taught me the book. Keeps the club box under the register."),
 ("tina_mercado", "d"): ("Arden side of the strip", "Tina. My friend. Wants a beauty shop. Saving $11 a week, I checked."),
 ("dennis_wurtz", "d"): ("Midtown Central, plainclothes unit", "Wurtz. Brannock's boss. Saw him in the car. Rule: he never gets out."),
 ("ray_bauer", "d"): ("Lucky Quarter arcade, 42nd & 8th", "Bauer. Three arcades, the Arden bar. Let me hide behind the pinball."),
 ("earl_poole", "d"): ("Shoeshine stand, 42nd & 7th", "Earl. Banks the numbers. Old friend. His book is cleaner than mine."),
 ("ricky_vail", "d"): ("Bryant Park, the west benches", "Ricky. Sells in the park. Talks to Wurtz. Talks to me for less."),
 ("eleni_varelas", "d"): ("Varelas & Co. office, W 30th St", "Mrs. Varelas. Keeps the books. Counted my money faster than I did."),
 ("mi_sook_baek", "d"): ("Hanyang House, W 32nd St", "Mrs. Baek. Runs a kye for the merchants. A club like mine, bigger."),
 ("howard_lisle", "d"): ("Lisle & Associates, 5th & W 36th", "Lisle. Lawyer for all of them. Two lines on every page are his."),
 # --- Nick --------------------------------------------------------------------------------------------------------
 ("eleni_varelas", "n"): ("Home, Madison Ave & E 37th", "Eleni. My wife, my books. In Kastoria we say the wife counts the thunder."),
 ("yiannis_doukas", "n"): ("Cutting floor, Varelas & Co.", "Yiannis. Best cutter in the district. Union. Loyal, which costs more."),
 ("gordon_whitlock", "n"): ("Ashgrove Trust, 5th Ave & W 34th", "Whitlock. My loan officer. Smiles like a lien."),
 ("howard_lisle", "n"): ("Lisle & Associates, 5th & W 36th", "Lisle. Counsel to the partners. Bills by the hour, the hour is his."),
 ("jung_ho_baek", "n"): ("Seoul Star Imports, W 29th St", "Mr. Baek. My tenant. Bid on my building. Admirable."),
 ("marjorie_kell", "n"): ("Lisle & Associates, front desk", "Mrs. Kell. Lisle's door. Remembers every name I give her."),
 ("mi_sook_baek", "n"): ("Seoul Star Imports, the back office", "Mrs. Baek. The money in that family has her handwriting."),
 ("stavros_kallis", "n"): ("Kallis Fur Salon, W 29th & 7th", "Kallis. Forty years my rival. Offered to buy me, out of pity."),
 ("dennis_wurtz", "n"): ("A car outside my vault", "Lt. Wurtz. Police. The kind that sends invoices."),
 ("jimmy_brannock", "n"): ("Wurtz's car, the passenger side", "Brannock. Wurtz's hands. Counts my ice like it's his."),
 ("augie_lomax", "n"): ("Carriers' garage, W 38th & 9th", "Augie. My partner on paper. The paper is thin."),
 ("hector_villalba", "n"): ("Carriers' garage dispatch window", "Villalba. Augie's man. Watches the door when Augie talks."),
 ("ruth_calloway", "n"): ("Special Prosecutor's office", "Mrs. Calloway. Offers a deal. In Kastoria we say the fox also has a menu."),
 ("bernard_ostrow", "n"): ("Hotel Corwin, room 703", "Mr. Ostrow. Tenant. Wrote down every word I said. Every one."),
 ("manny_soto", "n"): ("Hotel Corwin, day desk", "The day clerk. Did not stand up when I came in."),
 ("odessa_pruitt", "n"): ("Hotel Corwin lobby", "Mrs. Pruitt. Tenant, thirty years. Looks at me like weather coming."),
 ("carl_mayhew", "n"): ("Midtown Central", "Sgt. Mayhew. Teddy's old partner. A man paid to stand nearby."),
 ("delroy_tate", "n"): ("Penn Station cab line", "The cabdriver, Tate. Knows the city by the meter."),
}

# Later lines, shown under a struck-through first note once the named mission is done.
UPDATES = {
 ("jimmy_brannock", "t"): ("mission.independence_day", "Took Delphine's money from me in Penn Station. I'll remember the coat."),
 ("walter_hollis", "t"): ("mission.rewiring", "Room 1112 is empty. Chess board still on the sill. Hasta luego, viejo."),
 ("carl_mayhew", "t"): ("mission.the_car", "W 35th St. Same spot as '71. I know now. For the record."),
 ("howard_lisle", "n"): ("mission.partners_meeting", "His ledger has my name on every page. Never sign his paper again."),
 ("tina_mercado", "d"): ("mission.shoebox", "She told me everything at Hanyang House. Still my friend. Rule: forgive once."),
 ("ruth_calloway", "t"): ("mission.lunch_counter", "Made my choice at the counter. Can't take it back."),
 ("vic_prentiss", "t"): ("mission.fire_watch", "Two cans, Thirty-First Street, 3 a.m. We were awake. He wasn't ready."),
}

# Side cast, met through their side quest; any lead can find them. One note, written plainly enough for any hand.
SIDE = {
 "albertine_cho": ("W 39th St & 9th Ave, the stoop", "Mrs. Cho. Retired bookkeeper. Looking for her husband in an old film."),
 "lou_ferraro": ("Velvet Moon, the projection booth", "Lou. Runs the Velvet Moon's projector. Knows every reel by its scratches."),
 "myrna_pelletier": ("Velvet Moon, the box office", "Myrna. Owns the Velvet Moon. Short of marquee letters, never of opinions."),
 "obadiah_vane": ("Herald Square, the north island", "The weather prophet. Wrong about the sky, right about the people."),
 "rizo_147": ("Stockroom, W 33rd St", "RIZO 147. Stock clerk by day. His name is on half the trains."),
 "marty_fence": ("Radio repair, W 39th & 9th", "Marty. Fixes radios. Also buys things that fell off trucks."),
 "janos_tibor": ("Moving van, W 35th & 10th", "János and his son Laci. Pianos up five flights, by hand."),
 "augustus_kitt": ("Fight club door, W 31st & 8th", "Gus Kitt. Fight promoter. Needs a doorman with a straight face."),
 "ezekiel_barber": ("Moss Barbers, W 38th & 8th", "Zeke Moss. Barber. The practice chair is free, the advice isn't."),
 "otto_krause": ("Krause Hardware, W 31st & 6th", "Otto. Hardware and keys. Can open anything, asks why first."),
 "ignatz_hallisey": ("Rooftop coop, W 29th & 7th", "The Commodore. Races pigeons off the roof. Reads the city by wing."),
 "walter_feeney": ("Grand Central information booth", "Mr. Feeney. Answers questions at the clock. Hears the ones not asked."),
}

# Mission JOBS: open line in the playing lead's voice and a result line, struck through when done.
# Leads who carry the job: from N3_STRUCTURE's T/D/N column.
J = {
 1: ("t", "Mayhew wants to walk. Flatiron, 8:15. Wear the good shoes.", "Walked. Listened. Said no."),
 2: ("t", "Night desk, the Corwin. Sale notice on the board. Read it twice.", "Met the floors. Prentiss came by. Hollis on 11 is a friend."),
 3: ("t", "Delroy's cab tonight, Penn line. Three fares, one-ways only.", "Three fares. Navarro waved me through Herald Square."),
 4: ("t", "Day job for Feld. Racks on Seventh, 8 a.m.", "Racks moved. Saw the envelope at Baek's. Augie knows me."),
 5: ("t", "Tail the lunch, 12:40. Bring the camera. Find the face.", "Found him. Lisle. Then Mayhew in the Pennsylvania lobby."),
 6: ("d", "Payout night at Rita's. 1. Count. 2. Count again. 3. Claudette's turn.", "Paid out $98. Brannock raised the tax."),
 7: ("t", "Vacate notices on every door. Dinner at Mamá's, 7. Then Kearney.", "Said yes. Shamrock Rail. Don't tell Mamá."),
 8: ("d", "Brannock's car, 8th & 38th. Get the picture. Rule: no flash twice.", "One print. One flash too many. Out the back stairs."),
 9: ("td", "Fourth of July. Earl's stand, then the handover. Keep my eyes on it.", "Lonnie's crew tried for it. Lost them in Penn Station."),
 10: ("t", "Flower District, 4:30 a.m. Collections before the trucks.", "Somebody cut Moretti's tires. Baek wants a receipt."),
 11: ("d", "Move the club money, 3 p.m. Brannock watching. Bauer's office.", "Moved it. Lonnie tailed me. Eleven hundred light. Say nothing."),
 12: ("td", "Herald Square lunch counter, 12:30. R.C.?", "Decided. The counter knows what I said."),
 13: ("d", "Build the file on Wurtz's unit. Earl, then Ricky. In that order.", "File thicker. Ricky's hands shake."),
 14: ("t", "Fur District collections, 11 a.m. Learn the vaults.", "Vaults mapped. Mayhew went pale at a name."),
 15: ("n", "The power is failing. The vault does not care about Confused Edison.", "Ice trucks, favors, and a man at my door to collect."),
 16: ("n", "Whitlock at nine. Kallis at eleven. Lisle at one. Eat nothing.", "Every offer was a knife with a bow on it."),
 17: ("dn", "W 37th St lease. The office on W 30th, 4 p.m.", "Two bankers, one table. Nobody left with all of it."),
 18: ("tdn", "Second brownout. The vault, 10 p.m.", "Yiannis counted. The count did not match."),
 19: ("t", "Corwin power cut. Get the floors cool. Check on Hollis.", "Hollis is gone. The lobby didn't sleep."),
 20: ("n", "Partners' meeting, Lisle's office, 11 a.m.", "I read the ledger upside down. My name, everywhere."),
 21: ("tn", "The ledger. Lisle's office after hours.", "Done. Marjorie, Bernard, Delroy. Owe them all."),
 22: ("tdn", "The President's on every radio tonight. Stay near one.", "Resignation night. Everybody sold somebody."),
 23: ("d", "Club money downtown, under 34th. 1. Token. 2. Train. 3. Hanyang House.", "Delivered. Fought Brannock on the platform. Tina talked."),
 24: ("n", "Calloway, Grand Central. In Kastoria we say the fox also listens.", "A deal on the table. Villalba moved first."),
 25: ("t", "Mayhew's car, W 35th St, 10 p.m.", "The truth, and Kearney's list."),
 26: ("td", "Fire watch, the Corwin, 11 p.m. till light.", "Nobody burned. Gus, Manny, Inez stood up."),
 27: ("dn", "Wurtz squeezes the club and the showroom. Penn Station locker.", "Tina chose. The locker's empty."),
 28: ("tdn", "March, 10 a.m. Corwin steps to Herald Square.", "We walked. They counted us. We counted more."),
 29: ("t", "The ledger. Who gets it. Decide tonight.", "Decided. For the record, I'd do it again."),
 30: ("n", "Closing, 10 a.m. Bring the pen. Mrs. Pruitt will be there.", "Signed what I signed. In front of her."),
 31: ("d", "The shop on my terms. 2 p.m. Bring the book.", "On my terms. Counted twice."),
 32: ("tdn", "Labor Day. Garment District to the Flatiron. Don't stop.", "The prow, past midnight. Still here."),
}


def chk(s, n, what):
    assert len(s) <= n, f"{what} > {n}: {s}"
    return s


def _strings(x):
    if isinstance(x, dict):
        for k, v in x.items():
            if k != "_note":
                yield from _strings(v)
    elif isinstance(x, list):
        for v in x:
            yield from _strings(v)
    elif isinstance(x, str):
        yield x


def main():
    cast = {c["id"]: c for f in glob.glob(str(C / "cast" / "*.json")) for c in json.loads(Path(f).read_text())}
    missions = {m["number"]: m for m in (json.loads(Path(f).read_text()) for f in glob.glob(str(C / "missions" / "*.json")))}
    first = {}
    for n in sorted(missions):
        m = missions[n]
        leads = [LEAD[x] for x in J[n][0]]
        for cid in sorted(set(re.findall(r"char\.[a-z_0-9]+", json.dumps(m)))):
            for lead in leads:
                first.setdefault((cid, lead), m["id"])
    people = []
    for (key, lc), (where, note) in P.items():
        cid, lead = f"char.{key}", LEAD[lc]
        assert cid in cast, cid
        when = first.get((cid, lead))
        assert when, f"{cid} never shares a mission with {lc}"
        e = {"id": f"pb.{lc}.{key}", "book": lead, "character": cid, "name": chk(cast[cid]["name"].replace("“", '"').replace("”", '"'), 40, "name"),
             "where": chk(where, 40, "where"), "note": chk(note, 90, "note"), "when": {"missionOpen": when}}
        if cid in PHONE:
            e["phone"] = PHONE[cid]
        if (key, lc) in UPDATES:
            mid, line = UPDATES[(key, lc)]
            assert mid in {m["id"] for m in missions.values()}, mid
            e["update"] = {"when": {"missionDone": mid}, "note": chk(line, 90, "update")}
        people.append(e)
    for key, (where, note) in SIDE.items():
        cid = f"char.{key}"
        c = cast[cid]
        e = {"id": f"pb.any.{key}", "book": "any", "character": cid, "name": chk(c["name"].replace("“", '"').replace("”", '"'), 40, "name"),
             "where": chk(where, 40, "where"), "note": chk(note, 90, "note"), "when": {"sideFound": c["sideQuests"]}}
        if cid in PHONE:
            e["phone"] = PHONE[cid]
        people.append(e)
    jobs = []
    for n in sorted(missions):
        m = missions[n]
        lc, open_, done = J[n]
        jobs.append({"id": f"pb.job.{n:02d}", "books": [LEAD[x] for x in lc], "mission": m["id"], "title": chk(m["title"], 40, "title"), "giver": m.get("giver"), "at": (m.get("start") or {}).get("at"),
                     "note": chk(open_, 90, "job"), "done": chk(done, 90, "done"),
                     "when": {"missionOpen": m["id"]}, "strike": {"missionDone": m["id"]}})
    for f in sorted(glob.glob(str(C / "side" / "*.json"))):
        s = json.loads(Path(f).read_text())
        if not s.get("title") or s.get("kind") == "event":
            continue
        leads = s.get("leads") or ["any"]
        where = (s.get("where") or "").split(";")[0].strip()
        if len(where) > 90:
            where = where[:87].rsplit(" ", 1)[0] + "..."
        jobs.append({"id": f"pb.side.{s['id'].split('.', 1)[1]}", "books": ["any"] if "any" in leads else leads, "mission": s["id"],
                     "title": chk(s["title"], 40, "side title"), "note": where, "side": True,
                     "when": {"sideFound": s["id"]}, "strike": {"missionDone": s["id"]}})
    places = json.loads((C / "places.json").read_text())["places"]
    addresses = []
    for p in places:
        at = p.get("at", "")
        if p.get("between"):
            at += f", {p['between'][0]} to {p['between'][1]}"
        addresses.append({"id": f"pb.addr.{p['id'].split('.', 1)[1]}", "book": "any", "place": p["id"], "name": chk(re.sub(r"\s*\(.*?\)", "", p["name"]), 60, "place"),
                          "at": chk(at, 90, "at"), "waypoint": p["id"], "when": {"placeFound": p["id"]}})
    out = {
        "_note": ("Pocketbook (UI + gameplay ask, 3 Dec 2026; narrative content). The lead's own notebook in Pockets: our phone "
                  "stand-in. One book per lead (book = lead id; 'any' = shown in every lead's book). Tabs: people, jobs, addresses. "
                  "An entry appears when its `when` fires (missionOpen = the mission is offered; missionDone; sideFound = any of "
                  "the listed side quests found; placeFound = the place discovered). Jobs are struck through on `strike` and show "
                  "`done` under the strike. A person's `update` strikes the first note and writes the new one under it. Phone "
                  "numbers are fictional (KLondike 5-01xx) and dial the act_payphone_* contacts from any payphone. Silent by "
                  "default: no popup, at most a pencil tick on the Pockets icon until opened. Addresses set a waypoint on tap. "
                  "Generated by narrative/tools/build_pocketbook.py; edit there."),
        "hands": HANDS,
        "tabs": [{"id": "people", "label": "People"}, {"id": "jobs", "label": "Jobs"}, {"id": "addresses", "label": "Addresses"}],
        "empty": {T: "Nothing yet. Walk the grid.", D: "Blank page. Rule one: write it down.", N: "No appointments. Unusual."},
        "people": people, "jobs": jobs, "addresses": addresses,
    }
    # every string here is player-facing (usspell.py only checks known keys, and side 'where' text is not one of them)
    import sys
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    import usspell
    bad = [(m.group(0), x) for x in _strings(out) for m in usspell.RX.finditer(x)]
    assert not bad, f"British spelling in pocketbook: {bad}"
    (C / "ui" / "pocketbook.json").write_text(json.dumps(out, ensure_ascii=False, indent=2) + "\n")
    print(f"pocketbook: {len(people)} people, {len(jobs)} jobs, {len(addresses)} addresses")


if __name__ == "__main__":
    main()
