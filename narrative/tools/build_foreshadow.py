#!/usr/bin/env python3
"""Environmental foreshadowing (oversight 2 Dec 2026): every side quest's twist gets at least one sign, bark, prop or sound
placed in the world before the player meets it, RDR2-style. Writes content/foreshadow.json (per quest, with an owner to place
it) and the bark pool barks.foreshadow (overheard lines; context = quest key). Adults only, invented names only."""
import json
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
C = ROOT / "content"

# quest key: [(kind, where, what, owner, bark_text_or_None)]
F = {
 "pigeon_commodore": [("prop", "Roof over W 29th St & 7th Ave", "A hand-lettered sign wired to the coop: 'IF FOUND, RETURN TO THE COMMODORE. REWARD.'", "interiors", None),
                      ("bark", "W 29th St sidewalk", None, "audio", "Old Hallisey's yelling at the sky again. Says somebody's stealing his birds.")],
 "pigeon_bands": [("prop", "Ambient flocks near W 29th–38th St", "A few pigeons wear bright leg bands; photo mode highlights them", "sim", None)],
 "last_pan_roast": [("prop", "Grand Central, lower level", "A hand-lettered closing sign taped over the Oyster Room's menu", "interiors", None)],
 "buckwheat": [("prop", "W 32nd St & Broadway", "Empty spaghetti boxes stacked by Hanyang House's kitchen door", "interiors", None)],
 "the_pot": [("prop", "The Corwin lobby", "A round clean mark on the desk where a hot pot stood", "interiors", None)],
 "mayonnaise": [("sign", "W 38th St & 7th Ave", "Zelnick's window card: PLEASE DO NOT ASK FOR MAYONNAISE", "engine", None)],
 "two_sides": [("prop", "W 25th St & 8th Ave", "La Perla's old menu in the window, the fried rice crossed out on both sides", "engine", None)],
 "eleven_minutes": [("prop", "W 37th St & 7th Ave", "A dress rack at the curb hung with paper lunch bags, names in grease pencil", "engine", None)],
 "red_rice": [("prop", "The Corwin lobby", "A covered pot on the front desk, a folded note under the lid: NOT FOR THE HOUSE", "interiors", None)],
 "night_owl_special": [("prop", "W 23rd St & 9th Ave", "A card in the Penny Lantern's window: SPECIAL, with the rest scratched out", "engine", None)],
 "coop_thief": [("prop", "Roofs W 32nd–38th St", "An empty wire basket left on a parapet, feathers in it", "interiors", None)],
 "night_rate_stunts": [("sign", "9th Ave & W 42nd St", "A yellow film-shoot notice taped to a lamppost: 'KETTLE & CRANE · NIGHT SHOOT · NO PARKING'", "engine", None)],
 "photo_night_desk": [("bark", "Near any newsstand", None, "audio", "Ticker pays ten bucks a picture if you beat the press car. My cousin bought a TV.")],
 "hack_turns": [("sign", "Penn hack stand", "A taxi dispatcher's chalkboard: 'DRIVERS WANTED · DAY OR NIGHT'", "engine", None)],
 "hack_license": [("sign", "Hack bureau door", "'HACK LICENSES · FORMS 1–7 · BRING EVERYTHING'", "interiors", None)],
 "hollis_postcards": [("prop", "The Corwin lobby, Hollis's mailbox", "A postcard of a foreign harbor sticking out of mailbox 11B", "interiors", None)],
 "the_lost_husband": [("sign", "W 42nd St marquees", "A Velvet Moon one-sheet for an old crime picture: the bit player's face is in the corner", "engine", None),
                      ("bark", "Kafeneio, W 30s", None, "audio", "Mrs. Cho swears she saw her husband at the pictures. Ten years dead. Poor thing.")],
 "weather_prophet": [("prop", "Herald Square", "A sandwich board: 'THE LIGHTS GO OUT THURSDAY. ASK ME WHERE.'", "engine", None)],
 "four_pianos": [("prop", "W 35th St", "A flatbed truck with a piano under a tarp and a frayed rope coiled on the tailgate", "vehicles", None),
                 ("bark", "W 35th St", None, "audio", "Old Tibor's back is shot. His boy can't carry a piano alone. Somebody's gotta help.")],
 "telegrams": [("sign", "Telegraph office window, W 34th St", "'MESSENGERS WANTED · BICYCLE PROVIDED'", "interiors", None)],
 "garden_runaway": [("sign", "Madison Square Garden marquee", "'SUMMER HORSE SHOW · ALL WEEK' on the letterboard", "engine", None)],
 "garment_rush": [("bark", "7th Ave, garment blocks", None, "audio", "Need hands! Two bucks a rack to Thirty-Eighth! Anybody with legs!")],
 "bulldog_scoop": [("prop", "Newsstands at dawn", "Bundles of the Ticker's bulldog edition, tied with wire, dropped from a moving truck", "vehicles", None)],
 "skip_board": [("sign", "Abend Bail Bonds window, W 31st & 8th", "Mugshots taped inside the glass: 'WANTED BY THIS OFFICE · REWARD'", "interiors", None)],
 "chop_list": [("prop", "A Ninth Ave garage", "A chalkboard half-erased: three car models and prices", "interiors", None)],
 "locksmith": [("sign", "Krause Hardware window", "'KEYS MADE · LOCKOUTS · ASK FOR TEDDY'", "engine", None)],
 "fight_door": [("sign", "Madison Square Garden one-sheets", "Fight-card posters on the boarded walls of W 33rd St", "engine", None)],
 "numbers_runner": [("bark", "Earl's shine stand", None, "audio", "Three-four-seven. Track handle. Paper says it, so it's true.")],
 "hill_races": [("bark", "Cab stands near Murray Hill", None, "audio", "Twenty says no sedan beats a hack up Park. Twenty says it twice.")],
 "corner_pocket": [("sign", "Pool hall door, W 40th St", "'BILLIARDS · 50¢ HR · NO HUSTLING (HA)'", "engine", None)],
 "otb_tips": [("bark", "Cab fares and bar regulars", None, "audio", "Sixth race, Aqueduct. A horse called Second Thoughts. Remember I told you.")],
 "fence_wants": [("prop", "Pawnshop window, 8th Ave", "A handwritten card in the corner: 'BUYING: RADIOS, CAMERAS, FURS. ASK MARTY.'", "interiors", None)],
 "own_business": [("sign", "Several shops", "'BUSINESS FOR SALE · INQUIRE WITHIN' cards in windows", "engine", None)],
 "hydrant_war": [("prop", "W 27th St", "A wrench left on a hydrant cap; wet pavement on a dry day", "engine", None)],
 "purse_snatch": [("bark", "W 34th St shoppers", None, "audio", "Hold your bag in front. They grab and run on Thirty-Fourth.")],
 "stuck_elevator": [("sign", "Lisle building lobby elevators, Fifth Ave & W 36th St (two blocks up Fifth from the quest's tower)", "'ELEVATOR INSPECTED 1971' certificate in a frame, yellowed", "interiors", None)],
 "cardiac_fare": [("sign", "W 26th St", "'PENNINGTON GENERAL · EMERGENCY →' arrow sign two blocks out", "engine", None)],
 "monte": [("bark", "W 42nd St", None, "audio", "Don't play the cards, mister. The lady's never under the one you pick.")],
 "tar_beach": [("bark", "W 35th St walk-up stoop", None, "audio", "Him and that radio. Every Sunday, the ballgame. I could throw it off the roof.")],
 "lost_tourists": [("prop", "Herald Square", "A dropped tourist map on the pavement, folded wrong", "engine", None)],
 "bryant_brawl": [("bark", "Bryant Park", None, "audio", "That bench is Morty's. Everybody knows it's Morty's.")],
 "runaway_rack": [("prop", "Sloped garment blocks", "A rack with a broken wheel lock, tied to a pole with string", "vehicles", None)],
 "three_am_phone": [("prop", "The street payphone booth, W 33rd St & 8th Ave", "The receiver hanging off the hook in daytime; a pencilled '3' on the booth", "engine", None)],
 "old_beat": [("bark", "Station house steps", None, "audio", "Kearney's asking about Arce again. Says he still owes him.")],
 "club_crisis": [("bark", "Rita's bar", None, "audio", "Del's got three emergencies and one pair of shoes. Somebody help that woman.")],
 "practice_chair": [("sign", "Barber shop window, 8th Ave", "'CHAIR FOR RENT · AFTER HOURS · ASK SAL'", "interiors", None)],
 "rent_day": [("prop", "The Corwin, 3rd-floor corridor and stairs (Nick owns it by Act 2)", "A rent notice under every door, and one on the stair landing with a corner torn off", "interiors", None)],
 "buyers_banquet": [("sign", "Hotel Pennsylvania lobby easel", "'WELCOME · FUR BUYERS' DINNER · GRAND BALLROOM' in gold script on a black felt easel board", "interiors", None)],
 "insomnia_drives": [("bark", "Nick's doorman", None, "audio", "Mr. Varelas went out again at two. Took the car. No tie.")],
 "projectionist": [("prop", "Velvet Moon lobby", "A film can with a torn label: 'REEL 4 OF 12'", "interiors", None)],
 "passage_shops": [("prop", "Old 33rd St passage", "A shuttered gate with a padlock newer than the gate", "interiors", None)],
 "last_train": [("sign", "Subway platforms after midnight", "'LAST TRAIN 1:12' chalked on a pillar", "engine", None)],
 "rizo_147": [("sign", "W 34th St station walls", "The tag 'RIZO 147' in bubble letters, half buffed", "engine", None)],
 "water_tank_radio": [("prop", "Roofs near W 36th & 9th", "Chalk hearts and an arrow on tar roofs, pointing toward one water tank", "interiors", None),
                      ("bark", "A 9th Ave stoop", None, "audio", "Somebody's painting up in that water tank. At night. With a flashlight.")],
 "wanted_1971": [("sign", "Station-house corridor", "A faded 1971 wanted poster, edges curled, under newer ones", "interiors", None)],
 "marquee_letters": [("sign", "Velvet Moon marquee", "Gaps in the letter rows: 'VELV T MO N'", "engine", None)],
 "club_ious": [("prop", "The club's cash box", "A rubber-banded stack of IOUs in Delphine's ledger", "interiors", None)],
 "fire_escape_gardens": [("prop", "Fire escapes at W 29th to W 30th St, 9th Ave, east side", "Tomato plants in coffee cans on fire escapes", "engine", None)],
 "collections_marked": [("bark", "loc.calloway_car (a tan sedan, engine off, east kerb of 5th Ave, W 33rd–34th St)", None, "audio", "Count the bills, Mr. Arce. Some of them count back.")],
 "desk_requests": [("prop", "Corwin desk", "The desk bell, and a list of room numbers on the blotter", "interiors", None)],
 "brownout_relief": [("bark", "Brownout streets", None, "audio", "Ice! Who's got ice? The old folks on Thirty-First are cooking up there!")],
 "vendor_tipsters": [("bark", "Hot-dog carts", None, "audio", "Peppy knows everything. Peppy knows what you had for breakfast.")],
 "sully_weekly": [("prop", "Bryant Park, 41st St bench", "A paper bag with a pretzel, set on the same bench every Sunday", "engine", None)],
 "cart_racket": [("bark", "Carts on Eighth Ave", None, "audio", "Ten a week now. Who's collecting? Don't ask. Just pay.")],
 "vito_again": [("prop", "Mama Lucchese's cart", "A second apron hanging on the cart (if Vito works it)", "vehicles", None)],
 "permit_fight": [("bark", "Herald Square shoppers", None, "audio", "Cyrus and Dominick. Same nose, same temper, same corner. Go figure."),
                  ("prop", "Both franks carts at Herald Square", "The same dented 1950s cart body under two different umbrellas: one cart, cut in two", "vehicles", None)],
 "whispering_corner": [("bark", "Grand Central information booth", None, "audio", "Feeney's waiting for his Thursday lady again. Five-forty, every Thursday.")],
 "platform_dip": [("sign", "Penn and Herald Sq platforms", "'BEWARE OF PICKPOCKETS' enamel signs", "engine", None)],
 "platform_dip_vendor": [("bark", "Any vendor near a subway entrance", None, "audio", "Watch your wallet on the platforms. Rush hour's harvest time.")],
}

# "After" states (oversight 2 Dec): what replaces the seed once the quest resolves. Owners place both.
AFTER = {
 "pigeon_commodore": [("prop", "Roof over W 29th St & 7th Ave", "The 'IF FOUND' sign is gone; a new one reads 'CHAMPIONS ALL HOME. THANK YOU, FRIEND.'", "interiors", None),
                      ("bark", "W 29th St sidewalk", None, "audio", "Hallisey's birds are back. He's up there singing to them. Badly.")],
 "marquee_letters": [("sign", "Velvet Moon marquee", "The rows are whole again; the bottom row shows the message the player chose", "engine", None)],
 "permit_fight": [("prop", "Herald Square", "One cart under the sewn umbrella 'DOMINICK & CYRUS' (brothers path) or the winner's umbrella alone (other paths)", "vehicles", None)],
 "water_tank_radio": [("prop", "Roofs near W 36th & 9th", "The chalk hearts are washed away; across the air shaft, a second set of hearts in a different hand, pointing back", "interiors", None),
                      ("bark", "A 9th Ave stoop", None, "audio", "The painter and the lady from 4C. Holding hands on the roof. At their age!")],
 "the_lost_husband": [("sign", "W 42nd St, Velvet Moon", "The old one-sheet is replaced by a hand-lettered card: 'MIDNIGHT SCREENING · ONE NIGHT ONLY'", "engine", None)],
 "three_am_phone": [("prop", "The street payphone booth, W 33rd St & 8th Ave", "The receiver is back on the hook; the pencilled '3' has been scratched out", "engine", None)],
}


# Small strangers (density pass, 3 Dec 2026): one cheap tell each. Repeatable random events (ev_*) are exempt:
# like GTA V's random events they announce themselves with a shout when they fire.
F.update({
 "bench_mirror": [("sign", "Madison Square Park chess tables, E 24th St side", "A hand-lettered card propped on a chess board: 'SOL PLAYS ALL COMERS · $5 A GAME'", "engine", "Sol lost again? Sol never loses. Something's funny at that table.")],
 "served": [("sign", "Phone booth by the courthouse steps, E 27th St", "A business card wedged in the booth: 'G. PINSKY · PAPERS SERVED · DISCREET'", "engine", "That lady with the envelopes is back. Every barber on Madison's hiding somebody.")],
 "tin_birds": [("prop", "Importers' storefronts, E 31st St", "A window full of wind-up tin birds on wire perches; one still chirping", "interiors", None)],
 "overdue": [("sign", "The library's back steps, E 41st St", "A typed notice in a glass case: 'RARE ATLASES MAY NOT LEAVE THE MAP ROOM'", "engine", None)],
 "strobe_kit": [("sign", "Loft door, W 22nd St & 6th Ave", "A card taped over a buzzer: 'LAZLO STUDIO · 5TH FL · NO DELIVERIES DURING SHOOTS'", "engine", None)],
 "ghost_sign": [("sign", "Party wall over the lot, W 25th St & 6th Ave", "The faded ghost of a 1928 wall ad: THOM'S SHOE POLISH, barely readable", "engine", "See that old wall ad? The old fella painted that before the Crash. Still talks about it.")],
 "hat_wind": [("prop", "Millinery showroom windows, W 39th St", "Hats on wooden heads in a row of windows; one head bare", "interiors", None)],
 "lost_shoe": [("sign", "Freight elevator gate, W 37th St & 7th Ave", "A stencilled plate on the gate: 'FREIGHT ONLY · GATE STICKS · LIFT HARD'", "interiors", None)],
 "caption": [("prop", "A hotel bar off W 43rd St", "Framed magazine cartoons along the bar wall; one empty frame marked NEXT WEEK", "interiors", None)],
 "side_of_beef": [("prop", "W 43rd St & 9th Ave", "A meat truck double-parked outside a butcher's, a ticket fluttering under the wiper", "engine", None)],
 "high_line": [("sign", "A lamppost, W 30th St & 9th Ave", "A typed card on the post: 'FREIGHT DUE TODAY · LOOK WEST · W. PRYCE, CONDUCTOR (RET.)'", "engine", None)],
 "runaway_cab": [("sign", "Fleet cab garage door, W 35th St between 8th & 9th Aves", "A chalkboard by the door: 'CAB 12 · HANDBRAKE!! · TELL BENNY'", "engine", None)],
 "doorman": [("prop", "The apartment block door, W 24th St & 9th Ave", "A racing form folded on the doorman's podium, two horses circled", "engine", None)],
 "wrong_bag": [("sign", "Laundromat window, W 22nd St & 9th Ave", "A hand-lettered card: 'CHECK YOUR BAG BEFORE YOU LEAVE!! NOT RESPONSIBLE'", "engine", None)],
 "ring_grate": [("sign", "Newsstand at W 34th St & 5th Ave", "A card on the gum rack: 'GUM 10¢ · STRING FREE'", "engine", "Another one dropped something down the grate. Every day, a ring or a token.")],
})
AFTER.update({
 "ghost_sign": [("sign", "Party wall over the lot, W 25th St & 6th Ave", "The wall ad bright again: THOM'S SHOE POLISH · A SHINE FOR EVERY MAN", "engine", None)],
 "high_line": [("prop", "The Corwin clerk room, behind the desk", "A framed print of the freight train on the High Line (int.fs_high_line_after)", "interiors", None)],
})

def main():
    side_ids = {p.stem for p in (C / "side").glob("*.json") if p.stem != "side_content"}
    rows, barks = [], []
    for state, table in (("before", F), ("after", AFTER)):
      for k, items in table.items():
        for kind, where, what, owner, bark in items:
            r = {"quest": f"mission.side_{k}" if k in side_ids else k, "state": state, "kind": kind, "where": where, "owner": owner}
            if state == "after": r["when"] = "after the quest resolves (its completion, or the flag the quest sets)"
            if what: r["what"] = what
            if bark:
                assert len(bark) <= 90, bark
                r["bark"] = "barks.foreshadow"; r["context"] = k if state == "before" else f"{k}_after"
                barks.append({"context": r["context"], "emotion": "overheard", "text": bark})
            rows.append(r)
    missing = sorted(k for k in side_ids - set(F) if not k.startswith("ev_"))
    (C / "foreshadow.json").write_text(json.dumps({"_note": "Environmental foreshadowing per side quest (oversight 2 Dec 2026). state=before: placed before the player meets the quest; state=after: replaces it once the quest resolves. Barks are in barks.foreshadow (context = quest key).",
        "entries": rows, "uncovered": missing}, ensure_ascii=False, indent=2) + "\n")
    (C / "barks" / "foreshadow.json").write_text(json.dumps({"id": "barks.foreshadow", "core": False,
        "note": "Overheard foreshadowing lines for side quests (context = quest key); play near the quest's location before it is discovered. Adults only.",
        "lines": barks}, ensure_ascii=False, indent=2) + "\n")
    print(len(rows), "foreshadow entries;", len(barks), "barks; uncovered:", missing)


if __name__ == "__main__":
    main()
