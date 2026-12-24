#!/usr/bin/env python3
"""Side-quest dialogue (N4b part 2), written by the lead writer. 'Any lead' pieces avoid fixed lead lines
(NPCs speak; the engine may add a generic lead acknowledgement). Recurring givers are added to
content/cast_side.json. Lines are 90 characters or fewer; choices are 40 or fewer, untimed."""
import json
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
C = ROOT / "content"
T, D, N = "char.teddy_arce", "char.delphine_moore", "char.nick_varelas"

# ---------------- recurring side givers (service-tier sheets)
def svc(id, name, age, role, at, samples, visual, note=""):
    return {"id": id, "tier": "service", "name": name, "age": age, "role": role, "at": at, "schedule": "per side-quest spec",
            "speech": {"samples": samples}, "visual": visual, "edges": [], "note": note}
CAST = [
 svc("char.albertine_cho", "Albertine Cho", 68, "Widow who sees her late husband on 42nd St screens", "A walk-up on W 39th St",
     ["Harold is alive. I saw him Tuesday. Third feature, second reel.", "He always said he'd be in pictures. Nobody believed him.", "I'm not crazy. I'm a widow. It's different."],
     "Small, neat, a good coat in July, a handbag held like a shield", note="Chinese-American, born in Brooklyn 1906; arc: The Lost Husband."),
 svc("char.obadiah_vane", "Obadiah Vane", 59, "Street weather prophet with a barometer, Herald Square", "Herald Square, by the newsstand",
     ["The glass is falling, friend. The glass never lies. People lie.", "Brownout Thursday, west of Sixth. Write it down.", "Science, my friend. Science and a good nose."],
     "Sandwich board ('THE WEATHER, 10¢'), a brass barometer on a strap, a bowler hat"),
 svc("char.rizo_147", "Ramón “RIZO 147” Ortiz", 25, "Graffiti writer (adult); wants his best piece photographed before it's buffed", "W 147th St (off map); paints in midtown yards and the passage",
     ["It's not vandalism. It's a gallery that moves.", "My piece runs on the downtown local till they buff it. Two days, maybe.", "Shoot it from the platform. Whole car. Nobody does whole cars."],
     "Paint-flecked sneakers, a canvas bag of cans, a sketchbook he guards", note="Adult (25). Art, not glamour; no instructions for anything."),
 svc("char.marty_fence", "Marty Glass", 55, "Fence with a weekly want list", "Back room behind a radio-repair shop, W 39th St & 9th Ave",
     ["This week I want a radio, a camera, and a fur. Don't ask about the fur.", "Thirty percent. Forty if it's clean. Nothing's clean.", "I don't buy from cops, drunks, or people who cry."],
     "Cardigan, jeweller's loupe on a cord, a radio always half-assembled on the counter"),
 dict(svc("char.cornelius_ames", "Cornelius Ames", 76, "Retired bosun; sailed with Walter Hollis and wrote him letters", "The Corwin, October only",
     ["Bosun, thirty-one years. I still count heads.", "Walt cooked. We complained. That's a ship.", "It was his turn to pick the place."],
     "Navy blazer with one button replaced, a cap he takes off indoors, a cane he denies needing", note="He writes the letter in dlg.act_desk_letter. The Reunion (October)."), pronouns="he"),
 dict(svc("char.axel_lindgren", "Axel Lindgren", 73, "Retired deckhand; the bosun's friend and the other half of the reunion", "The Corwin, October only",
     ["Nine of us in 'sixty-eight.", "He's the bosun. I just carry the sandwiches.", "We always lose this one."],
     "Tall, stooped, a good brown jacket too wide for him now, hands scarred by rope", note="The Reunion (October)."), pronouns="he"),
 svc("char.lou_ferraro", "Lou Ferraro", 66, "Projectionist on the Deuce; lost the reels of 'Pier Seventeen' (1949)", "The Velvet Moon projection booth",
     ["Twelve reels. Nineteen forty-nine. Shot on these streets. I lost them.", "Every grindhouse on the Deuce has had one. Some still do.", "Bring me a reel, I'll show you a city that's gone."],
     "Thick glasses, a cardigan with burn holes, smells of acetate"),
 svc("char.janos_tibor", "János and Laci Tibor", 63, "Piano-moving father and son (Hungarian, 1956 refugees; János is the father, Laci the son, 34)", "Their truck on W 35th St",
     ["Four pianos, one old man, one son, one rope. You see the problem.", "Up five flights. The piano doesn't care. Neither should you.", "Laci, the corner! The corner! Your mother is watching from heaven, Laci!"],
     "Two broad men in matching grey work shirts, a coil of rope, leather shoulder straps"),
 dict(svc("char.harold_cho", "Harold Cho", 43, "Mrs. Cho's late husband, seen only on screen: a waiter with two lines in 'Pier Seventeen' (1949)", "On film only (died 1971)",
     ["Mister, on Ninth Avenue everybody's seen everybody.", "That I can do."],
     "A white waiter's jacket, a pencil behind his ear, a grin he can't keep off his face", note="Chinese-American, born 1906. He is 43 on screen. Seen only in the screening cutscene."), pronouns="he"),
 dict(svc("char.pier17_detective", "Det. Lt. Joe Mulvaney (the film's hero)", 40, "The detective in 'Pier Seventeen' (1949), an invented picture by Harrowgate Pictures", "On film only",
     ["Seen this man?", "Coffee."],
     "A wide-brimmed fedora, a trench coat, a jaw like a bridge abutment", note="An invented 1940s contract player's role. Seen only in the screening cutscene."), pronouns="he"),
 svc("char.myrna_pelletier", "Myrna Pelletier", 61, "Owner of the Velvet Moon", "The Velvet Moon box office",
     ["Somebody stole my marquee letters. The whole alphabet.", "Thirty years I've run this house. I've seen worse. Not much.", "Find my letters and I'll put up whatever you want. Within reason."],
     "Platinum wig, cat-eye glasses, a cash-box key on a chain"),
 svc("char.augustus_kitt", "Augustus “Gus” Kitt", 58, "Fight promoter at the Garden (invented cards)", "The Garden's back corridor",
     ["Fight night. I need a door man who knows a fake ticket and a real drunk.", "Mallory's a bum. Okoro's a poet. Bet the poet.", "Ten bucks and a ringside folding chair. Don't sit on it."],
     "Camel coat over a sweat-stained shirt, a cigar the size of a candle"),
 svc("char.ezekiel_barber", "Ezekiel “Zeke” Moss", 72, "Barber on W 38th St; lets Tina practise after hours", "Moss Barbers, W 38th St & 8th Ave",
     ["Chair's yours after eight. Don't cut anybody I like.", "Forty years of heads. Every one tells you something.", "Hair's patient, miss. People ain't."],
     "White smock, half-glasses, scissors in his breast pocket like a pen"),
 # food stories (build_food.py)
 dict(svc("char.artie_quill", "Artie Quill", 62, "Counterman at the Concourse Oyster Room for thirty-one years", "Grand Central lower level, until 31 July",
     ["Thirty-one years. One man, every Wednesday.", "It was always good. Eat."], "White jacket gone soft with washing, a towel over one shoulder, burn marks on both wrists", note="The Last Pan Roast."), pronouns="he"),
 dict(svc("char.franklin_pell", "Franklin Pell", 71, "Retired train conductor; the end stool", "Bryant Park, a bench by the library",
     ["Is my tie straight?", "A man doesn't sit there and order water."], "Pressed gray suit from 1955, polished shoes, a railroad watch", note="The Last Pan Roast. His pension shrank after the railroad's bankruptcy (1970)."), pronouns="he"),
 dict(svc("char.noh_bok_soon", "Noh Bok-soon", 55, "Cook at Hanyang House", "Hanyang House, the kitchen",
     ["Dark flour. If it's white, it's a lie.", "Later. There are four more tables."], "Small, strong forearms, white apron, hair tied under a cotton scarf", note="Buckwheat. Left Pyongyang in December 1950. Called Mrs. Noh."), pronouns="she"),
 dict(svc("char.takis_lekas", "Takis Lekas", 54, "Owner and cook of the Penny Lantern", "The Penny Lantern, W 23rd St & 9th Ave",
     ["Don't ask what's in it. I stopped asking.", "Tomorrow I clean the grill."], "Paper hat, mustache, an apron with a history", note="Night Owl Special."), pronouns="he"),
 dict(svc("char.walter_dunphy", "Walter Dunphy", 49, "Laid-off apron salesman playing a health inspector", "Ninth Avenue, after midnight",
     ["What's that color? Is that a color?", "The eggs were always all right."], "A hat a size too big, a clipboard with nothing on it, worn cuffs", note="Night Owl Special."), pronouns="he"),
 dict(svc("char.abe_melnick", "Abe Melnick", 66, "Waiter at Zelnick's for forty-one years", "Zelnick's, W 38th St & 7th Ave",
     ["You want it lean? Eat a salad.", "Nothing. That's the secret."], "White apron to the shins, a black bow tie, a pencil behind the ear he rarely needs", note="Mayonnaise."), pronouns="he"),
 dict(svc("char.royce_tackett", "Royce Tackett", 51, "Dress buyer from Dallas", "Zelnick's, the first table",
     ["In Dallas a man gets what he orders.", "I can't get up. I'm busy."], "Cream suit, string tie, a good hat on the next chair", note="Mayonnaise."), pronouns="he"),
 dict(svc("char.fermin_lau", "Fermín Lau", 64, "Cook and half-owner of La Perla de Cantón", "La Perla de Cantón, W 25th St & 8th Ave",
     ["Eat. It gets cold and it gets sad.", "It says fired rice."], "Paper cap, a towel on the shoulder, reading glasses on a string", note="Two Sides to the Menu. Born in Havana's Chinatown."), pronouns="he"),
 dict(svc("char.ramon_achon", "Ramón Achón", 63, "Cook and half-owner of La Perla de Cantón", "La Perla de Cantón, W 25th St & 8th Ave",
     ["Black beans take four hours. You have ten minutes. Sit.", "Who fired it?"], "Guayabera under the apron, a thin gray mustache", note="Two Sides to the Menu. Born in Havana's Chinatown."), pronouns="he"),
 dict(svc("char.irma_voss", "Irma Voss", 52, "Printer: menus, cards and handbills", "Voss Printing, W 27th St & 7th Ave",
     ["Left, right or out the window?", "I've never misspelled a word."], "Ink-spotted smock, glasses pushed up into gray hair, a pica ruler in the pocket", note="Two Sides to the Menu."), pronouns="she"),
 svc("char.otto_krause", "Otto Krause", 64, "Hardware store owner; sends Teddy on lock call-outs", "Krause Hardware, 6th Ave & W 31st St",
     ["Lady on Twenty-Seventh locked out. Dead husband's place. Be gentle.", "You want a key made or a door opened? Opening's extra.", "Fans in stock. Sold out by noon. Every day."],
     "Brown shop coat, a pencil, a ring of key blanks on his belt"),
]
import build_cast_side  # noqa: E402  (full sheets live in content/cast/side.json; drop them here so no id is defined twice)
(C / "cast_side.json").write_text(json.dumps({"_note": "Recurring side-quest givers (N4b). Service-tier sheets. Names checked only for famous namesakes. Givers with full sheets are in content/cast/side.json (build_cast_side.py).", "characters": [c for c in CAST if c["id"] not in build_cast_side.PROMOTED]}, ensure_ascii=False, indent=2) + "\n")

S = {}
def s(sid, ctx, *lines):
    out = []
    for i, x in enumerate(lines):
        if isinstance(x, dict): out.append(x); continue
        sp, em, tx = x
        out.append({"id": f"l{i + 1}", "speaker": sp, "emotion": em, "text": tx})
    S[sid] = {"id": sid, "context": ctx, "lines": out}
def ch(*opts):
    out = []
    for o in opts:
        t, g = o[0], o[1]
        d = {"text": t, "goto": g}
        if len(o) > 2: d.update(o[2])
        out.append(d)
    return {"id": "c1", "choices": out}

CHO, OBA, RIZ, MAR, LOU, JAN, MYR, KIT, ZEK, OTT = (c["id"] for c in CAST if c["id"] not in ("char.harold_cho", "char.pier17_detective", "char.cornelius_ames", "char.axel_lindgren", "char.artie_quill", "char.franklin_pell", "char.noh_bok_soon", "char.takis_lekas", "char.walter_dunphy", "char.abe_melnick", "char.royce_tackett", "char.fermin_lau", "char.ramon_achon", "char.irma_voss"))
HAROLD, DET = "char.harold_cho", "char.pier17_detective"
s("dlg.side_cardiac_fare_1", "Encounter: a woman flags the cab; her husband Artie (adult, a print-shop foreman) is having a heart attack.",
  ("npc.cab_fare_night_worker", "strained", "Pennington General. Now. Not in a minute. Now. It's his heart."),
  ("npc.cab_fare_businessman", "weak", "It's indigestion, Rose. Tell him it's indigestion."),
  ("npc.cab_fare_night_worker", "strained", "Ninth Avenue. Twenty-Sixth. I'll call the turns. You, stop talking."))
s("dlg.side_cardiac_fare_2", "Pennington General, the ER hallway. Artie will live. Rose wants to thank the driver in the paper.",
  ("char.dr_osei", "dry", "He'll live. He'll complain, which is a good sign. Who drove?"),
  ("npc.cab_fare_night_worker", "exhausted", "They print thank-yous in the paper. 'To the driver.' What do I put?"),
  ch(("Hack number 4471. That's all.", "l_h"), ("A friend from Ninth Avenue.", "l_f"), ("Put nothing. Go sit with him.", "l_n")),
  {"id": "l_h", "speaker": "npc.cab_fare_night_worker", "emotion": "warm", "text": "Four-four-seven-one. I'll make them print it big.", "goto": "l_e"},
  {"id": "l_f", "speaker": "npc.cab_fare_night_worker", "emotion": "warm", "text": "A friend from Ninth Avenue. He'll like that. He thinks he has none.", "goto": "l_e"},
  {"id": "l_n", "speaker": "npc.cab_fare_night_worker", "emotion": "laughing", "text": "Nothing. A cabbie with manners. Now I've seen everything.", "goto": "l_e"},
  {"id": "l_e", "speaker": "char.dr_osei", "emotion": "dry", "text": "Out of my hallway, please. Both of you. Go home."})
s("dlg.side_brownout_relief_1", "Brownout block. Neighbours on the stoop.", ("npc.brownout_crowd", "tired", "Ice for the diabetics on four. Candles for the Royal. Somebody check the elevator."), ("npc.brownout_crowd", "wry", "Confused Edison says an hour. Confused Edison always says an hour."))
s("dlg.side_brownout_relief_2", "The block thanks the helper.", ("npc.brownout_crowd", "warm", "You're all right. Sit. Somebody's got a cold soda left. Somebody always does."))
s("dlg.side_bryant_brawl_1", "Bryant Park benches at dusk; two men over one bench.", ("npc.park_sleeper", "angry", "That's my bench! Since nineteen sixty-nine!"), ("npc.park_sleeper", "angry", "Benches don't have owners! It's a park!"))
s("dlg.side_bryant_brawl_2", "The crowd decides.", ("npc.night_reader", "dry", "Split the bench. Half each. Solomon would be proud. Solomon would be tired."))
s("dlg.side_bulldog_scoop_1", "Before dawn at the paper's loading dock (Teddy).", ("npc.truck_driver", "gruff", "Bulldog edition. Six stands. The other paper's truck leaves the same minute."), (T, "dry", "Then I leave the minute before."))
s("dlg.side_bulldog_scoop_2", "At the bureau after the run (Teddy).", ("char.nora_finch", "rapid", "You beat the Ticker truck to Herald Square? By how much?"), (T, "flat", "A cup of coffee and a red light."))
s("dlg.side_buyers_banquet_1", "Nick's briefing before the buyers' banquet (Nick).", (N, "expansive", "Ohio at table four, Chicago at table two. Never seat Chicago near Ohio."), ("char.eleni_varelas", "dry", "And Kallis's man is a waiter tonight. I saw his shoes."))
s("dlg.side_buyers_banquet_2", "Seating the buyers (Nick).", ("npc.trade_dinner_guest", "pleased", "Varelas! A window seat. You remembered I like the view of the Garden."), (N, "charming", "I remember everything about my buyers. Especially the size of their orders."))
s("dlg.side_buyers_banquet_3", "Catching the saboteur (Nick).", ("npc.hotel_bellhop", "caught", "It's just salt, Mr. Varelas! Salt in the champagne. Mr. Kallis said it was a joke!"), (N, "cold", "Tell Mr. Kallis the joke is on his account now. Out."))
s("dlg.side_chop_list_1", "The Dukes' garage on W 36th. A chalkboard of wanted cars.", ("npc.stickup_man", "flat", "List's on the board. Color, make, condition. No cabs. Cabbies are family."), ("npc.stickup_man", "wry", "And no doctors' cars. Bad luck. We tried once."))
s("dlg.side_club_crisis_1", "A club member's emergency (Delphine).", ("npc.club_waitress", "panicked", "Del, the landlord changed my lock. Mama's inside. She can't do stairs. My rent's paid!"), (D, "steady", "Rule two: I count everything. Including landlords. Show me the receipt."))
s("dlg.side_club_crisis_2", "Settled (Delphine).", ("npc.club_waitress", "relieved", "You got it open. How did you— Never mind. Thank you. Sunday I pay double."), (D, "warm", "Sunday you pay five. Like everybody. That's the point."))
s("dlg.side_club_ious_1", "Delphine finds the IOUs of women who left the city.", (D, "inner", "Six IOUs. Six women who went home, or somewhere. They paid in. Nobody paid out."), (D, "inner", "Money orders, then. Philadelphia, Wilmington, San Juan. Rule twenty-two: finish the count."))
s("dlg.side_collections_marked_1", "Calloway marks bills for the collection rounds (Teddy, wire branch).", ("char.ruth_calloway", "crisp", "These twenties are marked. Swap them into two envelopes. Which two is your call."), (T, "flat", "And if they find out?"), ("char.ruth_calloway", "dry", "Then you'll be very convincing about how surprised you are."))
s("dlg.side_collections_marked_2", "A stop's quiet scene (Teddy).", ("char.anna_moretti", "tired", "Here. Same as always. You look like you're carrying more than envelopes, collector."), (T, "quiet", "Just the usual, Mrs. Moretti."))
s("dlg.side_collections_marked_3", "Reporting back (Teddy).", ("char.ruth_calloway", "satisfied", "Two marked envelopes went into Mayhew's glove box. They'll come out somewhere interesting."))
s("dlg.side_corner_pocket_1", "Corner Pocket Billiards, smoke and green felt.", ("npc.arcade_patron", "smooth", "Friendly game? A hundred a rack. I'm terrible. Ask anybody."), ("npc.hotel_bar_regular", "low", "He's not terrible. He's never been terrible in his life."))
s("dlg.side_corner_pocket_2", "Settling up.", ("npc.arcade_patron", "sour", "Okay. Okay. You're not terrible either. Eight hundred. Don't come back."))
s("dlg.side_desk_requests_1", "The Corwin desk bell (Teddy).", ("npc.sro_resident", "apologetic", "Mr. Arce, I'm sorry, it's late. It's my pills. The drugstore on Eighth."), (T, "warm", "Write it down. I'll be back before you're asleep."))
s("dlg.side_desk_requests_2", "Back at the resident's door (Teddy).", ("npc.sro_resident", "grateful", "You're a good boy. Your mother raised you. Tell her I said."))
s("dlg.side_fence_wants_1", "Marty's back room.", (MAR, "flat", "This week I want a radio, a camera, and a fur. Don't ask about the fur."), (MAR, "dry", "I don't buy from cops, drunks, or people who cry. You're none of those. Today."))
s("dlg.side_fence_wants_2", "Paying out.", (MAR, "flat", "Thirty percent. Forty if it's clean. It isn't. Thirty."))
s("dlg.side_fight_door_1", "The Garden's back corridor.", (KIT, "rasping", "Fight night. I need a door man who knows a fake ticket and a real drunk."), (KIT, "wry", "Ten bucks and a ringside folding chair. Don't sit on it."))
s("dlg.side_fight_door_2", "At the door.", ("npc.holiday_stroller", "drunk", "This ticket's real, pal! I printed it myself!"), ("npc.holiday_stroller", "drunk", "Okay, okay. I'm going. I'll watch through the window. There's no window?"))
s("dlg.side_fight_door_3", "Ringside (Nick).", (N, "excited", "Okoro to win in six. A poet with a left hook. Put me down for five hundred."), (KIT, "rasping", "Mr. Varelas! Five hundred on the poet! Now that's a man who reads."))
s("dlg.side_fire_escape_gardens_1", "Moretti's wager about fire-escape tomatoes.", ("char.anna_moretti", "loud", "Every fire escape on the West Side has a tomato plant. Photograph the best fifteen."), ("char.anna_moretti", "proud", "Mine's on Twenty-Eighth. It's the best. Don't argue. Photograph it anyway."))
s("dlg.side_fire_escape_gardens_2", "Judging the shots.", ("char.anna_moretti", "grudging", "Hm. Number nine's better than mine. Whose is it? …Carmen Arce. Of course it is."))
s("dlg.side_four_pianos_1", "The Tibors' truck on W 35th St: János, the father, and his son Laci.", (JAN, "practical", "Four pianos, one old man, one son, one rope. You see the problem."), (JAN, "practical", "Up five flights. The piano doesn't care. Neither should you. Lift on 'three'."))
s("dlg.side_four_pianos_2", "Paid on the landing.", (JAN, "breathless", "Laci, the corner! …Ah. Good. Four hundred, the whole job. And our phone number."))
s("dlg.side_garden_runaway_1", "The Garden's stable ramp, W 31st St. A snapped lead rope on the cobbles.",
  ("npc.show_groom", "panicked", "She's gone! Duchess! Snapped her rope on the ramp and went up Seventh!"),
  ("npc.show_groom", "panicked", "Don't chase her. Chase a horse and she runs to Albany. Get ahead of her."),
  ("npc.show_groom", "urgent", "If she bolts, stand still. She'll stop and look. She's nosy, like my wife."),
  ("npc.show_groom", "urgent", "Sugar settles her. My tin's empty. The counter at Thirty-Fifth keeps a bowl."))
s("dlg.side_garden_runaway_2", "Back at the ramp. Duchess noses the groom's pockets.",
  ("npc.show_groom", "relieved", "Duchess. Up Seventh against the traffic and back. You're a New Yorker now."),
  ("npc.show_groom", "wry", "Forty dollars. And a stub for the fights. Don't tell the show what I paid you in."))
s("dlg.side_garment_rush_1", "37th & Seventh, morning gridlock.", ("char.dwayne_little", "cocky", "Racks to the dock on Thirty-Fifth. Gridlock's yours to solve. Side streets, genius."))
s("dlg.side_garment_rush_2", "Pay at the loft door.", ("char.dwayne_little", "impressed", "Under seven minutes. Through that? Okay. You're not a used-to-be. You're a might-be."))
s("dlg.side_hack_license_1", "Taxi-licence bureau, a clerk behind three inches of glass (Teddy).", ("npc.bank_teller", "flat", "Seven forms. Form A needs Form C. Form C needs a doctor. The doctor needs Form A."), (T, "dry", "So nobody gets a license."), ("npc.bank_teller", "flat", "Somebody does. Usually on Thursdays."))
s("dlg.side_hack_license_2", "Kehoe's office (Teddy).", ("char.maureen_kehoe", "brisk", "Seven forms, stamped, in order. You did it straight. I'm almost proud. Sign here."))
s("dlg.side_hill_races_1", "The cabbies' bet at the Iron Gate's back door.", ("npc.cab_driver", "cocky", "Your fancy sedan against my hack. The whole garage chipped in. Five thousand."), ("npc.cab_driver", "easy", "Wrong way on a one-way, you lose. That's the only rule. That's the whole city."))
s("dlg.side_hill_races_2", "Settling up at the finish.", ("npc.cab_driver", "sour", "Okay. You know the hill. Who taught you the hill?"))
s("dlg.side_hydrant_war_1", "A hot side street near Ninth: an open hydrant, a cop, a block.", ("npc.beat_cop", "weary", "Hydrant's gotta close. Water pressure's down on the whole block. Fire code."), ("npc.penn_south_neighbor", "pleading", "It's a hundred degrees, officer. Let the block cool off an hour. Just an hour."))
s("dlg.side_hydrant_war_2", "Settled.", ("npc.beat_cop", "relenting", "Spray cap on, pressure's fine, everybody's happy. Even me. Barely."))
s("dlg.side_insomnia_drives_1", "Nick, alone in the sedan at 2 a.m. (Nick).", (N, "inner", "There was a club on Thirty-Ninth. Nineteen fifty-two. I danced with Eleni there once."), (N, "inner", "Left here. Is it still there? Everything closes. Some things just change their name."))
s("dlg.side_insomnia_drives_2", "Nick finds the place (Nick).", (N, "inner", "Still here. Different sign, same door. The doorman's son is the doorman now. Good."))
s("dlg.side_last_train_1", "A tipsy office worker on the platform at 1 a.m.", ("npc.subway_rider", "tipsy", "Is this the last train? To Twenty-Third? I can't miss it. My cat has opinions."))
s("dlg.side_last_train_2", "Her stop.", ("npc.subway_rider", "grateful", "Twenty-Third! Thank you. Here's my card. I'm a secretary. I know everybody's secrets."))
s("dlg.side_locksmith_1", "Krause Hardware (Teddy).", (OTT, "gentle", "Lady on Twenty-Seventh locked out. Dead husband's place. Be gentle."), (T, "quiet", "I'm always gentle with doors."))
def L_(sp, em, tx, i, rq): return {"id": i, "speaker": sp, "emotion": em, "text": tx, "requires": rq}
MET_FLAGS = ["flag.corwin_sold_on", "flag.corwin_kept", "flag.corwin_to_council"]   # Nick has been inside (M30)
NO_ = {"none": MET_FLAGS}
MET_ = {"any": MET_FLAGS}
# ---- the ten weakest pieces get an ending (23 Dec): each closes on its turn
s("dlg.side_chop_list_2", "Back at the Dukes' garage. The man at the chalkboard sees which car it is.",
  ("npc.stickup_man", "horrified", "That's Duke's car. That's Duke's own car. He's on the phone right now, reporting it."),
  ("npc.stickup_man", "low", "He put it on the list himself. Insurance. He forgot to tell us where he parks."),
  ("npc.stickup_man", "impressed", "Six thousand for the night. And he says bring back the hat that was on the seat."))
s("dlg.side_coop_thief_1", "W 29th St & 8th Ave. Hallisey has come down to the street. He looks into the box the thief dropped.",
  ("char.ignatz_hallisey", "tender", "You ran all that way for the Admiral? He flew home an hour ago. He's asleep."),
  ("char.ignatz_hallisey", "wry", "This one's a street pigeon. The man stole a pigeon nobody owns."),
  ("char.ignatz_hallisey", "warm", "Seventy-five, for your knees. And Sunday, bet on the Admiral. He's had his exercise."))
s("dlg.side_locksmith_3", "Back at Krause Hardware (Teddy).",
  ("char.otto_krause", "quiet", "She opened the box. Forty letters, all to her. He never mailed one."),
  ("char.otto_krause", "gentle", "Married thirty-one years, and shy. Three locks, he was so shy."),
  ("char.otto_krause", "gentle", "She paid double. She says, put the locks back."))
s("dlg.side_old_beat_3", "Kearney at the station-house desk, a complaint form in his hand (Teddy).",
  ("char.pat_kearney", "gruff", "Got a complaint about Eddie. From a cabbie. He wants to know when he's coming back."),
  ("char.pat_kearney", "wry", "Two hours, and Eighth Avenue never moved so good. We'll have to stop him again."))
s("dlg.side_platform_dip_1", "The commuter, wallet in hand, looking at the one you brought back.",
  ("npc.subway_rider", "puzzled", "That's not mine. Mine's right here. I was buying a token."),
  ("npc.subway_rider", "delighted", "Look inside. Isn't that you?"),
  ("npc.subway_rider", "delighted", "Here's forty. I never saw anybody chase a thief for their own wallet."))
s("dlg.side_purse_snatch_1", "The owner of the purse, W 34th & 7th. She isn't worried.",
  ("npc.shopper", "kind", "Oh, you're sweet. That's the decoy, honey. The real one's in my girdle."),
  ("npc.shopper", "matter-of-fact", "There's nothing in it but a sandwich. He looked thin. They all look thin."),
  ("npc.shopper", "brisk", "Fifty for your trouble. If you see him again, tell him it's egg salad."))
s("dlg.side_rent_day_3", "Across the sidewalk from the Corwin (Nick). A resident on a folding chair.",
  L_(N, "inner", "The Corwin. Eleven floors. It pays me every month, and I've never been inside.", "l1", NO_),
  L_("npc.sro_resident", "friendly", "You lost, mister? You look like a man who needs a room.", "l2", NO_),
  L_(N, "low", "No. Only looking.", "l3", NO_),
  L_("npc.sro_resident", "friendly", "Don't take one here. The landlord's a bum. Nobody's ever met him.", "l4", NO_),
  L_("npc.sro_resident", "dry", "You again. Go on in. Just don't sit in Mrs. Pruitt's chair.", "l5", MET_))
s("dlg.side_skip_board_3", "Abend's office. Vinnie in cuffs on the bench.",
  ("char.bondsman_rizzo", "gruff", "Vinnie! Your mother called. She says happy birthday, and don't run with your asthma."),
  ("npc.park_dealer", "wounded", "She told you where I was."),
  ("char.bondsman_rizzo", "dry", "She wanted the ten percent. I said, lady, there's a line. Seventy-five hundred, yours."))
s("dlg.side_three_am_phone_2", "A payphone on the corner of W 36th & 9th rings while the camera's still warm.",
  ("npc.office_cleaner", "whisper", "(Payphone) You took the picture. Good. He counts the paper clips. He never counts me."),
  ("npc.office_cleaner", "tired", "(Payphone) Go to bed. One of us should."))
s("dlg.side_locksmith_2", "Inside the flat (Teddy).", (T, "inner", "Three locks inside the bedroom door. Not to keep people out. To keep something in."), (T, "inner", "A box of letters. Not mine to read. Hers."))
s("dlg.side_lost_tourists_1", "A couple from Ohio with a folded map, Herald Square.", ("npc.cab_fare_tourist", "lost", "Excuse me! The Empire State Building? The map says it's here. Here is very big."),
  ch(("Two blocks up, east side of Fifth.", "l_r"), ("Look up.", "l_u"), ("Take the subway. Any one.", "l_w")),
  {"id": "l_r", "speaker": "npc.cab_fare_tourist", "emotion": "happy", "text": "Two blocks up, east side of Fifth. Thank you! New Yorkers are nice!", "goto": "l_e"},
  {"id": "l_u", "speaker": "npc.cab_fare_tourist", "emotion": "startled", "text": "Oh! Oh, there it is. It's right there. I feel foolish. Thank you.", "goto": "l_e"},
  {"id": "l_w", "speaker": "npc.cab_fare_tourist", "emotion": "doubtful", "text": "Any one? Okay… we'll write to the paper about this.", "goto": "l_e"},
  {"id": "l_e", "speaker": "npc.cab_fare_tourist", "emotion": "warm", "text": "Norman, say thank you to the nice… person."})
s("dlg.side_lost_tourists_2", "Their thanks.", ("npc.cab_fare_tourist", "warm", "Here's a dollar. Don't argue, my wife says. My wife's in charge of dollars."))
s("dlg.side_marquee_letters_1", "The Velvet Moon box office.", (MYR, "indignant", "Somebody stole my marquee letters. The whole alphabet."), (MYR, "dry", "Find my letters and I'll put up whatever you want. Within reason. My reason."))
s("dlg.side_marquee_letters_2", "Handing back the first letters.", (MYR, "pleased", "An R, an O and a K. You could spell 'ROCK'. You could spell 'KORO'. I'll take them."))
s("dlg.side_monte_1", "A cardboard box on 42nd St. A crowd. A dealer with fast hands.", ("npc.deuce_crowd", "fast", "Find the lady, find the lady, red wins, black loses, find the lady!"),
  ch(("Play a dollar.", "l_p"), ("Point out the shill.", "l_s"), ("Walk away.", "l_w")),
  {"id": "l_p", "speaker": "npc.deuce_crowd", "emotion": "smug", "text": "Ooh, so close! Again? Again's free. No it isn't.", "goto": "l_e"},
  {"id": "l_s", "speaker": "npc.deuce_crowd", "emotion": "angry", "text": "Hey! That guy works for him! The one in the hat! He wins every time!", "goto": "l_e"},
  {"id": "l_w", "speaker": "npc.deuce_crowd", "emotion": "dry", "text": "Smart. Smartest one here today.", "goto": "l_e"},
  {"id": "l_e", "speaker": "npc.deuce_crowd", "emotion": "fast", "text": "Cops! Box up, box up, see you on Forty-First!"})
s("dlg.side_monte_2", "Aftermath.", ("npc.deuce_crowd", "wry", "He ran and left his roll. Seven hundred. Monte's about who's standing next to you."))
s("dlg.side_numbers_runner_1", "Earl's stand at 9 a.m.", ("char.earl_poole", "slow", "Slips from the barber, the newsstand, the candy store. Back by noon. Walk, don't run."), ("char.earl_poole", "slow", "Running looks like news. Walking looks like a Tuesday."))
s("dlg.side_old_beat_1", "Kearney at the station-house desk (Teddy).", ("char.pat_kearney", "low", "Eddie Duffy's in the back. Forty, and somebody took him in for directing traffic."), ("char.pat_kearney", "low", "I can't walk him out in uniform. You can walk him home. Go past his old man's corner."))
s("dlg.side_old_beat_2", "The favour's story (Teddy).", ("char.pat_kearney", "quiet", "His father had this corner in '49. Never took a dime. Died poor. Eddie kept the cap."))
s("dlg.side_otb_tips_1", "A fare whispers a tip.", ("npc.cab_fare_businessman", "low", "Fourth race at Belmar. Brass Token. Don't ask how I know. Don't tell your mother."))
s("dlg.side_otb_tips_2", "The Teletrack window.", ("npc.bank_teller", "flat", "Brass Token, fourth race, win. Good luck. Nobody here has had any."))
s("dlg.side_otb_tips_3", "Where the tip came from.", ("npc.hotel_bar_regular", "low", "Brass Token was fixed, friend. The lieutenant needs a boat motor. Everybody knew but you."))
s("dlg.side_own_business_1", "The sale terms.", ("char.mi_sook_baek", "sharp", "Half of Hanyang House. Four thousand. You keep the books honest or you keep nothing."))
s("dlg.side_own_business_2", "Signing.", ("char.jung_ho_baek", "dry", "Partners. Now two of us are optimists. Statistically very rare."))
s("dlg.side_passage_shops_1", "The shuttered gate in the old passage (Teddy).", (T, "inner", "Corwin master key. Doesn't fit. The old station key from the footlocker. …It fits."))
s("dlg.side_passage_shops_2", "A dead shoeshine stand behind the gate (Teddy).", (T, "inner", "A customer list from forty-eight. Names, shoe sizes, tips. A whole city, polished."))
s("dlg.side_practice_chair_1", "Moss Barbers after eight (Delphine).", (ZEK, "kind", "Chair's yours after eight. Don't cut anybody I like."), ("char.tina_mercado", "excited", "Del! A real chair! With a pump! Sit. Trust me. Don't look."))
s("dlg.side_practice_chair_2", "The regulars talk while Tina works (Delphine).", ("npc.hotel_bar_regular", "chatty", "Forty years I've come here. Never once a lady barber. I like it. Don't tell my wife."), (ZEK, "dry", "Hair's patient, miss. People ain't. You'll do fine."))
s("dlg.side_projectionist_1", "The Velvet Moon booth.", (LOU, "wistful", "Twelve reels. Nineteen forty-nine. Shot on these streets. I lost them."), (LOU, "wistful", "Bring me a reel, I'll show you a city that's gone."))
s("dlg.side_rent_day_1", "Nick's rent list (Nick).", ("char.eleni_varelas", "dry", "Twenty-Ninth has a burst pipe. The Corwin paid on time. Be ashamed of both."), (N, "tired", "The pipe first. A pipe doesn't lie about what it wants."))
s("dlg.side_rent_day_2", "The burst pipe (Nick).", ("npc.sro_resident", "angry", "Water in my bedroom, Mr. Owner! My bed is a boat!"), (N, "humble", "Then tonight you sleep at my expense, at the Pennsylvania. Tomorrow, a plumber."))
s("dlg.side_rizo_147_1", "RIZO on a platform bench (Delphine).", (RIZ, "intense", "My piece runs on the downtown local till they buff it. Two days, maybe."), (RIZ, "intense", "Shoot it from the platform. Whole car. Nobody does whole cars."))
s("dlg.side_rizo_147_2", "Showing RIZO the print (Delphine).", (RIZ, "moved", "That's it. That's the whole thing. It's not vandalism. It's a gallery that moves."), (D, "warm", "Rule twenty-three: if nobody photographs it, it didn't happen."))
s("dlg.side_runaway_rack_1", "The shop's thanks after the rack is caught on the W 37th hill.", ("char.sam_feld", "relieved", "Forty dresses saved by one lunatic. Take a suit. Take two. Take the one with the lapels."))
s("dlg.side_skip_board_1", "Abend's wall of mugshots.", ("char.bondsman_rizzo", "gruff", "Pick one. Each one's got a weakness. His mother's birthday. A pool habit. Pigeons."), ("char.bondsman_rizzo", "gruff", "Bring 'em in breathing. Breathing pays full."))
s("dlg.side_skip_board_2", "Asking the skip's regulars.", ("npc.hotel_bar_regular", "cagey", "Vinnie? Never heard of him. He plays Tuesdays at the Corner Pocket. Never heard of him."))
s("dlg.side_stuck_elevator_1", "A brownout. An office lobby on Fifth.", ("npc.hotel_bellhop", "frantic", "Elevator's stuck between nine and ten! Machine room's on the roof! The super's in Jersey!"))
s("dlg.side_stuck_elevator_2", "Cranked down. The doors open.", ("char.marjorie_kell", "shaken", "Two hours. Two hours with a man who sells insurance. Thank you. Who are you?"))
s("dlg.side_tar_beach_1", "A tar-beach roof. A sunbather in a folding chair.", ("npc.hotel_bar_regular", "outraged", "My radio! Off the ledge while my eyes were shut! He went over the planks to Thirty-Fifth!"))
s("dlg.side_tar_beach_2", "Returning it.", ("npc.hotel_bar_regular", "delighted", "My radio! Here, cold soda. You want the ballgame? Of course you want the ballgame."))
s("dlg.side_telegrams_1", "A telegraph office on W 34th St.", ("npc.bank_teller", "brisk", "Twelve telegrams. Births, deaths, one horse-race result. Bad news after six p.m. only."), ("npc.bank_teller", "brisk", "Company policy. People take it better after supper."))
s("dlg.side_the_lost_husband_1", "Mrs. Cho at the Velvet Moon's box office.", (CHO, "certain", "Harold is alive. I saw him Tuesday. Third feature, second reel."), (CHO, "proud", "He always said he'd be in pictures. Nobody believed him."), (CHO, "steady", "I'm not crazy. I'm a widow. It's different."))
s("dlg.side_the_lost_husband_2", "The projectionist's booth.", (LOU, "gentle", "Harold Cho? Bit part in 'Pier Seventeen', forty-nine. A waiter. Two lines. Good lines."), (LOU, "gentle", "I'll run the reel for her. Midnight. No charge. Some things you don't charge for."))
# Only once Mrs. Cho has her reel: the film is hers then, and the picture isn't run a second time for the finder.
s("dlg.side_projectionist_2", "The Velvet Moon at midnight, the screen dark. Mrs. Cho has found her husband's film already.", (LOU, "warm", "I'm saving the picture for Mrs. Cho. You get the coffee. It's from Tuesday."), (LOU, "wistful", "Forty-Second Street, forty-nine. Ties, hats, and the Moon was first run."), (LOU, "gentle", "Your reel goes in the can beside Harold's. Nobody loses them again."))
# The midnight screening (reward of The Projectionist's Reels and Mrs. Cho's Late Husband; UI cutscene cut.side_screening).
# Lou's lost picture and Harold's film are one and the same: 'Pier Seventeen' (Harrowgate Pictures, 1949). Film lines play
# from the screen (period mono, light hiss); Mrs. Cho says Harold's last line with him (l8 overlaps l7).
s("dlg.side_screening", "The Velvet Moon at midnight. The house is empty but for the lead and, if her story is done, Mrs. Cho.",
  {"id": "l1", "speaker": "char.lou_ferraro", "emotion": "warm", "text": "Midnight, Mrs. Cho. Four hundred and fifty seats, and every one of them's yours.", "if": "flag.harold_on_screen"},
  {"id": "l2", "speaker": "char.albertine_cho", "emotion": "soft", "text": "Harold sat on the aisle. In case he had to leave early. He never left early.", "if": "flag.harold_on_screen"},
  {"id": "l_solo0", "speaker": "char.lou_ferraro", "emotion": "warm", "text": "Coffee. It's from Tuesday. Sit anywhere, they're all bad.", "if": "!flag.harold_on_screen"},
  {"id": "l3", "speaker": "char.lou_ferraro", "emotion": "wry", "text": "I spliced the opening onto reel seven. Purists can sue me. Lights."},
  {"id": "l4", "speaker": "char.pier17_detective", "emotion": "hard", "text": "Seen this man?"},
  {"id": "l5", "speaker": "char.harold_cho", "emotion": "bright", "text": "Mister, on Ninth Avenue everybody's seen everybody."},
  {"id": "l6", "speaker": "char.pier17_detective", "emotion": "hard", "text": "Coffee."},
  {"id": "l7", "speaker": "char.harold_cho", "emotion": "bright", "text": "That I can do."},
  {"id": "l8", "speaker": "char.albertine_cho", "emotion": "whisper", "text": "That I can do.", "if": "flag.harold_on_screen"},
  {"id": "l9", "speaker": "char.albertine_cho", "emotion": "fond", "text": "He came home and did that line at supper for a month. Every night. I let him.", "if": "flag.harold_on_screen"},
  {"id": "l10", "speaker": "char.lou_ferraro", "emotion": "gentle", "text": "Same time next year, Mrs. Cho?", "if": "flag.harold_on_screen"},
  {"id": "l11", "speaker": "char.albertine_cho", "emotion": "steady", "text": "Save the aisle seat, Mr. Ferraro.", "if": "flag.harold_on_screen"},
  {"id": "l_solo1", "speaker": "char.lou_ferraro", "emotion": "wistful", "text": "Forty-Second Street, forty-nine. Ties, hats, and the Moon was first run.", "if": "!flag.harold_on_screen"},
  {"id": "l_solo2", "speaker": "char.lou_ferraro", "emotion": "gentle", "text": "That waiter. Cho. Nice fella. Two lines. Good lines. His widow still comes in.", "if": "!flag.harold_on_screen"})
s("dlg.side_three_am_phone_1", "The payphone at W 33rd & 8th rings at 3 a.m.", ("npc.office_cleaner", "whisper", "(Payphone) Thirty-Sixth and Ninth. A gray truck. Look at the dashboard. Don't call back."))
s("dlg.side_wanted_1971_1", "A faded poster in a station-house corridor (Teddy).", (T, "inner", "Nineteen seventy-one. I remember these faces. I remember the week they went up."))
s("dlg.side_wanted_1971_2", "The first poster (Teddy).", (T, "inner", "'Wanted: assault, W 35th St, October.' A trucker. The case went away. I never asked how."))
s("dlg.side_water_tank_radio_1", "Chalk on a rooftop near W 36th & Ninth.", ("npc.night_reader", "curious", "Somebody chalks the roofs at night. Arrows, numbers, all toward the tank on Thirty-Sixth."))
s("dlg.side_water_tank_radio_2", "The man in the tank.", ("npc.park_sleeper", "serene", "Best view in Manhattan, and dry. Mostly. I watch the block. The block doesn't watch back."), ("npc.park_sleeper", "serene", "Want to know who goes in Lisle's back door at night? Sit. Have some tea. It's cold."))
s("dlg.side_weather_prophet_1", "Herald Square, the man with the barometer.", (OBA, "booming", "The glass is falling, friend. The glass never lies. People lie."), (OBA, "conspiratorial", "Bring me readings from three roof gauges and I'll tell you which blocks go dark."))
s("dlg.side_weather_prophet_2", "Reporting the first reading.", (OBA, "satisfied", "Twenty-nine point six. Brownout Thursday, west of Sixth. Write it down. Science, friend."))

s("dlg.side_pigeon_bands_1", "Banded pigeons around the core; the Commodore's lost birds.", ("char.ignatz_hallisey", "wistful", "Fifteen of my lost birds still wear my bands. Photograph them. I want to know they're fed."))
s("dlg.side_pigeon_bands_2", "Bringing the band photos back.", ("char.ignatz_hallisey", "moved", "Admiral Nelson's granddaughter! On the Library steps! She's fat. Good. Race day, Sunday."))

WF, IL = "char.walter_feeney", "char.ida_lorne"
s("dlg.side_whispering_corner_1", "Grand Central, the information booth under the clock. Evening rush.",
  (WF, "precise", "Track twenty-nine. Next. Oh. You're not asking about a train."),
  (WF, "low", "Thursdays, five-forty, a woman says good night to me across the arches. Eleven years."),
  (WF, "low", "I've never seen her face. That was the arrangement. Three Thursdays now, nothing."),
  (WF, "precise", "She mentioned a switchboard once. And a cane she hated. That's all I have."))
s("dlg.side_whispering_corner_2", "A rooming house on E 41st St. Ida Lorne, ankle in plaster, by the window.",
  (IL, "sharp", "Leonard sent you? Leonard doesn't send people. Leonard answers questions."),
  (IL, "softer", "Broken ankle. Six weeks of stairs I can't do. Tell him the ankle, not the age."),
  (IL, "dry", "Better: stand in my corner Thursday and say it for me. You'll do it badly. Good."))
s("dlg.side_whispering_corner_3", "Thursday, 17:40, the whispering arches. The player faces the tile in Ida's corner and delivers her message (shown as text, not voiced).",
  (WF, "whisper", "That's not Ida. Did she send you? Tell me she's all right."),
  (WF, "whisper", "An ankle. Not the age. Of course she'd say that."),
  (WF, "whisper", "Good night, Ida. Tell her the five fifty-two still runs. Tell her I'll wait."))

VC = VP = VL = VN = "npc.cart_vendor"
s("dlg.side_vendor_tipsters_1", "Big Cyrus's cart, 34th & Seventh. Steam, onions.",
  (VC, "easy", "Thirty-five cents. For a dollar, I'll tell you what I saw this morning."),
  (VC, "low", "Two plainclothes on the Mercy's corner since nine. They're not shopping."),
  (VC, "wry", "Come back next week. I see everything from behind this umbrella."))
s("dlg.side_vendor_tipsters_2", "Peppy's cart, the Bryant Park edge of 42nd St.",
  (VP, "brisk", "Salt or no salt? Tip's free if you carry my propane up from Sixth."),
  {"id": "l2", "speaker": VP, "emotion": "low", "text": "There's a door on Forty-First nobody locks. Roof, water tank, the works."},
  {"id": "l3", "speaker": VP, "emotion": "easy", "text": "Tell the other carts Peppy says you're okay. Now we all watch for you.", "setFlags": ["flag.sidewalk_wire"]})
s("dlg.side_cart_racket_1", "Mama Lucchese's ice cart, 23rd & Eighth.",
  (VL, "tired", "Ten a week, they want now. Last year five. Next year my cart."),
  (VL, "low", "Thursday. A man in a short-sleeve shirt. He works down Eighth, cart by cart."))
s("dlg.side_vendor_tipsters_3", "Bryant Park, a bench by 41st St. Sully, a retired beat cop in a cardigan, feeding sparrows.",
  ("npc.off_duty_cop", "dry", "Peppy sent a pretzel. Peppy always sends a pretzel. Sit."),
  ("npc.off_duty_cop", "low", "Thirty years I walked Sixth. The carts were my eyes. Now I'm theirs."),
  ("npc.off_duty_cop", "dry", "You're alright. I'll tell 'em. When Sully says alright, the whole avenue listens."))
s("dlg.side_cart_racket_2", "Eighth Ave, after the takedown. The collector, bloody-nosed, is Vito: Mama Lucchese's son-in-law.",
  ("npc.stickup_man", "desperate", "Don't tell her. Please. I owe Lonnie's people two hundred. They'd break my hands."),
  ch(("Tell her. She deserves the truth.", "l_tell"), ("I'll pay your debt. Once.", "l_pay", {"money": -20000, "requires": {"money": 20000}, "disabledText": "You need $200"}), ("Work it off on her cart.", "l_work")),
  {"id": "l_tell", "speaker": "npc.stickup_man", "emotion": "broken", "text": "Then she'll know. Maybe that's right.", "goto": "l_end", "setFlags": ["flag.vito_told"]},
  {"id": "l_pay", "speaker": "npc.stickup_man", "emotion": "stunned", "text": "Two hundred? For me? Why would you do that?", "goto": "l_end", "setFlags": ["flag.vito_paid"]},
  {"id": "l_work", "speaker": "npc.stickup_man", "emotion": "grudging", "text": "Push the cart? All summer? In this heat? …Okay. Okay.", "goto": "l_end", "setFlags": ["flag.vito_works"]},
  {"id": "l_end", "speaker": "npc.stickup_man", "emotion": "low", "text": "Ten a week. That's all it ever was. Ten a week and a lie."})
s("dlg.side_cart_racket_3", "Mama Lucchese's ice cart. She already half knows.",
  (VL, "tired", "It was Vito. I knew it. A mother-in-law knows."),
  (VL, "softer", "Whatever you did, he came home quiet. Quiet is good. Rainbow ice, on the house. Forever."))
s("dlg.side_permit_fight_1", "Herald Square: two hot-dog carts nose to nose on one corner.",
  (VN, "furious", "My permit says this corner! Thirty years this corner!"),
  (VN, "furious", "Your permit says Thirty-Fifth! Learn to read, Dominick!"),
  ch(("Check the permit at the license office.", "l_permit", {"setFlags": ["flag.corner_cyrus"]}), ("Seniority wins. Thirty years is thirty.", "l_old", {"setFlags": ["flag.corner_cyrus"]}),
     ("Whoever pays me five bucks.", "l_cash", {"setFlags": ["flag.corner_dominick"], "money": 500}), ("Ask why they hate each other.", "l_pop")),
  {"id": "l_pop", "speaker": VN, "emotion": "bitter", "text": "Why? Ask him. He's my brother. Pop's corner. Pop's permit. Pop's dead.", "goto": "l_pop2"},
  {"id": "l_pop2", "speaker": VN, "emotion": "bitter", "text": "Pop had a permit from '51. Find it, and we'll see whose name is on it.", "goto": "l_end"},
  {"id": "l_permit", "speaker": VN, "emotion": "grudging", "text": "Fine. The clerk. He's a crook, but he's our crook.", "goto": "l_end", "setFlags": []},
  {"id": "l_old", "speaker": VN, "emotion": "triumphant", "text": "Thirty years! You hear that? Respect!", "goto": "l_end"},
  {"id": "l_cash", "speaker": VN, "emotion": "disgusted", "text": "Five bucks. You're worse than the cops.", "goto": "l_end"},
  {"id": "l_end", "speaker": VN, "emotion": "wry", "text": "Business is like the weather. Terrible, and here we are."})
s("dlg.side_permit_fight_3", "Herald Square, with Pop's old permit: both their names on it, in their father's hand.",
  (VN, "quiet", "Both names. He put both names. Thirty years we fought over a corner he gave us both."),
  {"id": "l2", "speaker": VN, "emotion": "gruff", "text": "Alright, Cyrus. One umbrella. Your franks, my kraut. Don't make me regret it.", "setFlags": ["flag.brothers_reunited"]})
s("dlg.side_permit_fight_2", "The corner, settled.",
  (VN, "satisfied", "Corner's mine. Frank's on me. Kraut too, I'm feeling generous."))

# Recurring follow-ups (oversight 2 Dec): Sully's weekly bench, Vito in Act 3, the brothers at the Labor Day finale.
SUL = "npc.off_duty_cop"
s("dlg.side_sully_week_1", "Sunday, Bryant Park bench. Sully and the sparrows.",
  (SUL, "dry", "Big Cyrus raised the frank a nickel. Forty cents. I remember when it was a dime."),
  (SUL, "low", "Watch the plainclothes on Forty-Second this week. New fella. Too eager."))
s("dlg.side_sully_week_2", "Sunday, Bryant Park bench. Sully has a crossword he isn't doing.",
  (SUL, "wistful", "My wife did these. Nine across, 'regret', six letters. I always knew that one."),
  (SUL, "low", "The roof on Forty-First? The door's locked now. Somebody talked. Use the fire escape."))
s("dlg.side_sully_week_3", "Sunday, Bryant Park bench. Sully is wearing his old badge on the inside of his cardigan.",
  (SUL, "proud", "Thirty years, no shots fired. Not once. They gave me a watch. It stopped in '69."),
  (SUL, "dry", "You're still alive. Good. The carts would miss you. So would I. Don't tell them."),
  {"id": "l3", "speaker": SUL, "emotion": "low", "text": "Same as always: Forty-Second after dark. Mind who's leaning on the lampposts.", "repeatOnly": True})
s("dlg.side_vito_again", "Act 3, Eighth & 23rd. Vito again, a summer later in his life than it looks.",
  {"id": "l_t", "speaker": "npc.stickup_man", "emotion": "steady", "text": "She told me to look you in the eye and say thanks. Thanks. I mean it.", "if": "flag.vito_told"},
  {"id": "l_p", "speaker": "npc.stickup_man", "emotion": "awkward", "text": "I've got forty of your two hundred. Forty more by Labor Day. I keep a list.", "if": "flag.vito_paid"},
  {"id": "l_w", "speaker": "npc.stickup_man", "emotion": "sunburned", "text": "Rainbow ice? On the house. I'm good at this. Don't tell her I said so.", "if": "flag.vito_works"},
  {"id": "l_end", "speaker": "npc.stickup_man", "emotion": "low", "text": "Lonnie's boys came round last week. I told 'em I'm out. They laughed. I'm still out."})
s("dlg.amb_brothers_finale", "Labor Day finale crowd, Herald Square: one cart, one sewn-together umbrella, DOMINICK & CYRUS.",
  (VN, "cheerful", "Franks! Kraut! Two brothers, one price! Forty cents, Labor Day special!"),
  (VN, "gruff", "He burned the onions. Thirty years and he still burns the onions."))

s("dlg.side_practice_chair_grade", "After the rhythm piece (gameplay f34b8b8: rhythmDone {grade}; lines with ifGrade play for that grade). Moss Barbers; Zeke judges Tina's work in the mirror.",
  {"id": "l_a", "speaker": ZEK, "emotion": "impressed", "text": "Clean neckline. Even sides. Kid, you just put me out of a job.", "ifGrade": "A"},
  {"id": "l_a2", "speaker": "char.tina_mercado", "emotion": "glowing", "text": "Del! Look at it! I did that! With scissors!", "ifGrade": "A"},
  {"id": "l_b", "speaker": ZEK, "emotion": "fair", "text": "Not bad. Left side's a quarter-inch proud. Tuesday, again.", "ifGrade": "B"},
  {"id": "l_b2", "speaker": "char.tina_mercado", "emotion": "determined", "text": "A quarter inch. I'll find it. I'll find that quarter inch.", "ifGrade": "B"},
  {"id": "l_c", "speaker": ZEK, "emotion": "kind", "text": "Hair grows back. That's the beauty of this trade. Sit again Thursday.", "ifGrade": "C"},
  {"id": "l_c2", "speaker": "npc.hotel_bar_regular", "emotion": "rueful", "text": "My wife's gonna ask what happened. I'll say the war.", "ifGrade": "C"},
  {"id": "l_end", "speaker": "char.delphine_moore", "emotion": "inner", "text": "Rule twenty: a skill is a door. Tina just found the handle."})

# ---------------- endings (24 Dec): jobs that used to stop without a word (narrative/STRANGER_READ_M15_M32.md)
s("dlg.side_numbers_runner_2", "Earl's stand; the slips are in.",
  ("char.earl_poole", "slow", "All here, and no news. That's a perfect day. Sit. One shoe's worse than the other."))
s("dlg.side_ticker_2", "The Ticker's midtown bureau, the prints on the desk (Delphine).",
  ("npc.ticker_editor", "rapid", "You beat the press car! Page four. How do you spell your name?"),
  ("char.delphine_moore", "dry", "I don't. Print it without."))
s("dlg.side_telegrams_2", "The telegraph office, the round finished.",
  ("npc.bank_teller", "brisk", "All delivered, and nobody hit you. The horse-race man tipped? Then he hasn't read it yet."))
s("dlg.side_own_business_3", "Hanyang House, the ledger closed after the first week.",
  ("char.mi_sook_baek", "sharp", "First week. The books balance. I checked them after you did. Twice. Now eat something."))
s("dlg.side_club_ious_2", "The mailbox at W 33rd & 8th (Delphine). It stays open on purpose.",
  ("char.delphine_moore", "inner", "That's five gone home. The sixth never left an address. Only her handwriting."),
  ("char.delphine_moore", "inner", "So the count isn't finished. I'll leave her line open."))
s("dlg.side_club_crisis_3", "The club table, afterwards.",
  ("char.rita_haines", "warm", "I heard already, sugar. Everybody heard. Her mama sent a cake. The cake did the stairs."))
s("dlg.side_wanted_1971_3", "The post office wall, W 33rd & 8th (Teddy).",
  ("char.teddy_arce", "inner", "They painted the wall over. You can still see where the faces were."))
s("dlg.enc_wrong_bag_3", "The laundromat, the right bag back.",
  ("npc.laundry_customer", "touched", "My shirts! And they're folded. Nobody's ever folded them."),
  ("npc.laundry_customer", "proud", "Here, take one. It says 'Murray.' Tonight you're Murray."))
s("dlg.side_buyers_banquet_4", "The ballroom, Kallis's man gone (Nick).",
  ("char.eleni_varelas", "dry", "Nobody noticed. That's the best thing anybody can say about a party."),
  ("char.nick_varelas", "dry", "Ohio noticed. Ohio liked the salt."))

for sid, d in S.items():
    (C / "dialogue" / f"{sid.split('.', 1)[1]}.json").write_text(json.dumps(d, ensure_ascii=False, indent=2) + "\n")
print(len(S), "scripts,", sum(len([l for l in d['lines'] if 'text' in l]) for d in S.values()), "lines;", len(CAST), "side givers")

