#!/usr/bin/env python3
"""Authoring source for Act 1 mission dialogue (N5): missions 2-9. M1 is in content/dialogue already.
Each line is 90 characters or fewer; choices are 4 or fewer and 40 characters or fewer.
Run, then validate with content.py."""
import json
from pathlib import Path
OUT = Path(__file__).resolve().parents[2] / "content" / "dialogue"

T, D, N = "char.teddy_arce", "char.delphine_moore", "char.nick_varelas"
MAY, ODE, BER, PRE, HOL, INE, GUS, CAR = ("char.carl_mayhew", "char.odessa_pruitt", "char.bernard_ostrow", "char.vic_prentiss",
                                          "char.walter_hollis", "char.inez_rivera", "char.gus_wilkie", "char.carmen_arce")
DEL, NAV, FEL, DWA, BAE, AUG, VIL = ("char.delroy_tate", "char.luis_navarro", "char.sam_feld", "char.dwayne_little",
                                     "char.jung_ho_baek", "char.augie_lomax", "char.hector_villalba")
RIT, TIN, CLA, BRA, LON, MAR, KEA, EAR = ("char.rita_haines", "char.tina_mercado", "char.claudette_bijou", "char.jimmy_brannock",
                                          "char.lonnie_gage", "char.marcus_teague", "char.pat_kearney", "char.earl_poole")
SCRIPTS = []


def S(sid, context, *lines):
    out, n = [], 0
    for x in lines:
        if isinstance(x, dict):
            out.append(x)
            continue
        n += 1
        spk, emo, text, *rest = x
        d = {"id": f"l{n}", "speaker": spk, "emotion": emo, "text": text}
        if rest:
            d.update(rest[0])
        out.append(d)
    SCRIPTS.append({"id": sid, "context": context, "lines": out})


def C(*choices):
    return {"id": "c1", "choices": list(choices)}


def ch(text, goto, **k):
    d = {"text": text, "goto": goto}
    d.update(k)
    return d


def rel(lead, who, n):
    return {f"{lead}/{who}": n}

# ------------------------------------------------------------------ M2 Night Desk
S("dlg.m02_notice", "M2 o1. Corwin lobby, Saturday evening. Bernard reads the notice taped over the mailboxes.",
  (BER, "dry", "Mr. Arce. Come, hear literature. 'Notice to all residents of the Corwin Hotel.'"),
  (BER, "dry", "'The premises have been acquired by Corwin Residential Associates.' Capital A."),
  (BER, "wry", "'Inquiries to H. Lisle, counsel.' Counsel. A lawyer who signs with an initial."),
  (ODE, "worried", "I've paid by the week for eighteen years. What does it mean, in words a person uses?"),
  (BER, "grave", "It means we've been bought, Mrs. Pruitt. Like a sofa. Nobody asks the sofa."),
  (T, "flat", "Lisle. Who's Lisle?"),
  (BER, "dry", "A man who writes 'notwithstanding.' Men like that don't come in person."))
S("dlg.m02_prentiss", "M2 o2. A man in a plaid sport coat comes through the door with a box of doughnuts.",
  (PRE, "friendly", "Folks! Vic Prentiss. New management. I brought crullers. Who's the desk man?"),
  (T, "flat", "I am. Desk opens at eleven."),
  (PRE, "friendly", "Teddy, right? Can I call you Teddy? Manny told me all about you."),
  (PRE, "friendly", "Big changes. Good changes. Anybody here ever dream about Florida? We help. Cash help."),
  (ODE, "cold", "I've seen Florida, Mr. Prentiss. It's where they send you to die."),
  (PRE, "friendly", "Odessa! Can I call you Odessa? Everybody wants something. Here's my card."),
  C(ch("Take his card.", "l_take"),
    ch("Tell him where to put it.", "l_tell", setRelationships=rel(T, PRE, -1))),
  {"id": "l_take", "speaker": T, "emotion": "flat", "text": "I'll keep it by the phone. In case of fire.", "goto": "l_end"},
  {"id": "l_tell", "speaker": T, "emotion": "cold", "text": "Put it with the crullers, Mr. Prentiss. Somewhere you can find it.", "goto": "l_end"},
  {"id": "l_end", "speaker": PRE, "emotion": "friendly", "text": "Ha! I like him. I like you, Teddy. We're gonna be friends."})
S("dlg.m02_hollis", "M2 o4. Room 1112. Hollis in his undershirt, a radio on his knee, the window jammed shut.",
  (HOL, "cheerful", "Shipmate! Close the door, you're letting the heat in. Ha."),
  (T, "warm", "Window still stuck, Mr. Hollis?"),
  (HOL, "cheerful", "Fan's broke. Window's stuck. Otherwise it's a palace."),
  (HOL, "serious", "Odessa says somebody bought the boat. That right?"),
  (T, "honest", "Somebody bought it. I don't know who's steering."),
  (HOL, "cheerful", "Forty years at sea and I die in a hotel? Not this hotel, shipmate."),
  (T, "warm", "I'll bring a fan up from the basement. Gus owes me."),
  (HOL, "puzzled", "Say, shipmate. Who are those two fellas carrying off my chair?"))
S("dlg.m02_carmen_phone", "M2 o6. The desk phone rings at 22:50.",
  (CAR, "scolding", "Mijo. It's your mother. Short lady, worries a lot, fed you for thirty years?"),
  (T, "warm", "Hola, Ma. I'm working."),
  (CAR, "warm", "Sunday, two o'clock. Arroz con pollo. You come in a clean shirt."),
  (CAR, "probing", "And you tell me why Carl Mayhew was looking for you at the bodega."),
  (T, "evasive", "Old times, Ma. He's lonely."),
  (CAR, "dry", "Lonely men don't buy cigars for the whole counter. Two o'clock."))
# ------------------------------------------------------------------ M3 Hack
S("dlg.m03_delroy", "M3 o1. Penn Station cab line, Seventh Ave side. Delroy leans on his cab.",
  (DEL, "easy", "There he is. The man with no license and all the streets in his head."),
  (T, "dry", "License lapsed, Delroy. The streets didn't."),
  (DEL, "easy", "I got a date with a plate of ribs. Three hours. You drive, you split the meter."),
  (DEL, "teaching", "Rules. Sixth goes up, Seventh comes down, Broadway does what it wants."),
  (DEL, "teaching", "Twenty-Third, Thirty-Fourth, Forty-Second, two-way. Everything else, read the arrows."),
  (DEL, "easy", "Wrong way, the fare yells and the tip dies. Right way, you're a genius."),
  (T, "warm", "Go eat. A man offered me easy money Friday. I'd rather drive."),
  (T, "low", "And I owe the hardware store for a floor of locks. By this Friday."))
S("dlg.m03_navarro", "M3 o5. Herald Square. Ptl. Navarro steps off the curb and waves the cab down.",
  (NAV, "surprised", "Teddy? In a cab? You can't drive a cab, you don't have a hack license."),
  (T, "dry", "I'm parking it, Luis. Very slowly."),
  (NAV, "earnest", "You taught me never take the coffee, Teddy. I don't even drink coffee now."),
  (NAV, "earnest", "Paperwork is a weapon. Everybody forgets that but me."),
  (T, "warm", "You'll make detective, kid. Wave me through before Sarge sees."),
  (NAV, "earnest", "Go. And get a license. I'm serious. I'll check."))
S("dlg.m03_payout", "M3 o8. Back at the cab line. Delroy counts the meter money on the fender.",
  (DEL, "easy", "Three fares, no dents, and the lady from Chelsea tipped a dollar? You're hired."),
  (DEL, "easy", "That's half my week's meter. I ate ribs, you earned it. Cab don't sleep, neither do you."),
  (T, "warm", "Thanks, Delroy. That's half my locks."),
  (DEL, "wry", "Hey. Saw Carl Mayhew at the stand Friday. Asking who drives nights. Funny, huh?"))
# ------------------------------------------------------------------ M4 Surcharge
S("dlg.m04_feld", "M4 o1. Feld Frocks, 9th floor, W 37th St. Machines roaring. Carmen waves from row three.",
  (FEL, "weary", "Arce. Your mother says you can carry. My truck didn't come. Can you carry?"),
  (T, "flat", "Why didn't the truck come?"),
  (FEL, "weary", "The Carriers own every truck. Now it's a surcharge. My grandfather paid the czar less."),
  (FEL, "weary", "My buyers leave today. I miss them, I lose the season. Two deliveries, four hundred."),
  {"id": "l4b", "speaker": T, "emotion": "decided", "text": "Four hundred pays off my locks. Where are the racks?"},
  (DWA, "cocky", "Mister, I push forty racks a day. You ain't fast, you're in my way."),
  (CAR, "proud", "That's my son! Be nice to him, Dwayne, he used to be police."),
  (DWA, "cocky", "Used to be. Okay. Keep up, used-to-be."))
S("dlg.m04_baek_envelope", "M4 o5. W 29th St. A Carriers' truck idles outside Seoul Star Imports. The driver waits.",
  (VIL, "radio", "Unit four. Collect at twenty-nine and Broadway. Don't take no for an answer."),
  (BAE, "calm", "You want twenty dollars a truck. For protection. From what? Please, show me."),
  (BAE, "calm", "I pay for delivery. I pay rent. I pay tax. What is this, the weather?"),
  C(ch("Step in.", "l_in", setFlags=["flag.teddy_stepped_in_baek"], setRelationships={f"{T}/{BAE}": 1, f"{T}/{AUG}": -1}),
    ch("Walk on.", "l_on", setRelationships=rel(T, BAE, -1))),
  {"id": "l_in", "speaker": T, "emotion": "firm", "text": "For the record, pal, the man asked a question. What's the twenty for?"},
  {"id": "l_in2", "speaker": BAE, "emotion": "dry", "text": "Thank you. Now two of us are confused. Better.", "goto": "l_end"},
  {"id": "l_on", "speaker": BAE, "emotion": "cold", "text": "You see? Nobody sees. Fine. I pay. Give me a receipt."},
  {"id": "l_end", "speaker": DWA, "emotion": "low", "text": "Every truck on Thirty-Seventh got a little envelope on the dash. I see 'em."})
S("dlg.m04_augie", "M4 o7. 37th & Seventh, the morning jam. Augie Lomax steps out of the crowd, cigar in his teeth.",
  {"id": "l1", "speaker": "char.augie_lomax", "emotion": "gruff", "text": "You're the guy leaned on my boys on Twenty-Ninth. Hold on. I know you.", "if": "flag.teddy_stepped_in_baek"},
  {"id": "l1w", "speaker": "char.augie_lomax", "emotion": "gruff", "text": "You're pushing Feld's racks. They say you mind your business. Hold on. I know you.", "if": "!flag.teddy_stepped_in_baek"},
  (AUG, "gruff", "Arce. You were on our Christmas list for cops. Turkey and a fifty, in sixty-nine.", {"id": "l2"}),
  (T, "flat", "Seventy. And it was a ham.", {"id": "l3"}),
  (AUG, "gruff", "Thirty-Seventh's a parking lot seven to ten. That's not traffic. That's my office.", {"id": "l4"}),
  (AUG, "warning", "You carry for Feld, fine. You carry opinions, you carry 'em someplace else.", {"id": "l5"}),
  {"id": "l6", "speaker": AUG, "emotion": "gruff", "text": "Here's fifty. For your eyesight. You didn't see any envelopes on any trucks."})
# ------------------------------------------------------------------ M5 Contact Sheet
S("dlg.m05_recognition", "M5 o5. Through the luncheonette window, telephoto, Lisle at the counter. Teddy's inner voice.",
  (T, "inner", "Tall. Gray suit. Eats like he's being graded."),
  (T, "inner", "I know that face. Not from a notice. From a back seat."),
  (T, "inner", "Carl's car, Thirty-Fifth Street, fall of seventy-one. I kept the motor running."),
  (T, "inner", "He got in the back with a briefcase. He got out without it."),
  (T, "inner", "H. Lisle, counsel. Okay, counsel. Let's see who you eat with."),
  (T, "inner", "He's paying. He'll go west on Thirty-Fourth. I can beat him to Sixth."))
S("dlg.m05_herald", "M5 o5d. 34th & Sixth, the lunch crowd. Lisle comes along the block. Teddy's inner voice.",
  (T, "inner", "There. Gray suit, no hurry. The whole square steps aside for him."),
  (T, "inner", "Not one look back. Nobody's ever followed him before."))
# ------------------------------------------------------------------ M6 The Club
S("dlg.m06_payout_table", "M6 o1. Sunday, the Arden's lobby bar. Rita behind the bar. Four women at the back table.",
  (RIT, "warm", "Sit down, sugar. Nobody makes a good decision standing up."),
  (D, "brisk", "Rule one: I don't hold money I can't count. Rule two: I count everything."),
  (D, "brisk", "Six make beds, four carry trays, ten work the avenue. One pot. Tonight it's Claudette's."),
  (TIN, "funny", "Del, that cop's so cheap he tips in subway tokens. I'm short this week."),
  (D, "noticing", "Two dollars short, and powder on your cheek in this heat. Who did that, honey?"),
  (TIN, "deflecting", "The door. The door did it. Big mean door. Can we do the money?"),
  (D, "brisk", "We do the money. Then we talk about the door."))
S("dlg.m06_walk_down", "M6 o2, on the way down Eighth to the hotel, a Sunday evening. The club's money is in her bag. It plays while she walks. Delphine's inner voice.",
  (D, "inner", "Sunday night on Eighth. Church shoes going home, work shoes going out. Everybody nods."),
  (D, "inner", "Twenty women in this bag, in ones and fives. Heaviest thing I own."))
S("dlg.m06_claudette", "M6 o3. Hotel Pennsylvania staff entrance, W 33rd St. Claudette in her uniform.",
  (CLA, "formal", "Delphine. You walked all this way with my turn in your bag?"),
  (D, "warm", "Ninety-eight. Tina's good for the two. Count it. I'd be insulted if you didn't."),
  (CLA, "formal", "I send forty dollars home each week. The club is how I keep the other ten."),
  (CLA, "formal", "Delphine, I trust your head. I don't trust your shoebox."),
  (D, "dry", "Nobody trusts the shoebox. That's why it works."),
  (CLA, "curious", "And what do you want, Delphine? When it's your turn?"),
  (D, "quiet", "A room with our name on the lease. A door that locks from our side."))
S("dlg.m06_walk_back", "M6 o4, on the way back up Eighth, after Claudette. It plays while she walks. Delphine's inner voice.",
  (D, "inner", "A room with our name on the lease. I never said it out loud before."),
  (D, "inner", "Well. Now it's a job."))
S("dlg.m06_the_tax", "M6 o5. 8th Ave & W 38th St. Brannock's car at the curb, Lonnie leaning on it.",
  (LON, "smooth", "Del, baby. Sunday best. Jimmy wants a word about the new rates."),
  (BRA, "flat", "Tax is due, sweetheart. City's broke, didn't you hear?"),
  (BRA, "flat", "Fifty a week, each of you. Not twenty-five. Inflation. Read the papers."),
  C(ch("Pay the fifty.", "l_pay"),
    ch("Pay. And read his badge.", "l_read")),
  {"id": "l_pay", "speaker": D, "emotion": "cold", "text": "Here. Count it. I know you can count to fifty.", "goto": "l_end"},
  {"id": "l_read", "speaker": D, "emotion": "cold", "text": "Here. Your badge says Brannock and your ring says married. I read both, honey."},
  {"id": "l_read2", "speaker": BRA, "emotion": "amused", "text": "Read all you want, sweetheart. The precinct don't take book reports.", "goto": "l_end"},
  {"id": "l_end", "speaker": LON, "emotion": "smooth", "text": "Everybody on this avenue works for somebody. You just don't know who."},
  {"id": "l_end2", "speaker": LON, "emotion": "cold", "text": "That was Jimmy's. The rest of the roll is mine. Get her bag, fellas."})
S("dlg.m06_marcus_stairs", "M6 o7. The Arden's service corridor. Marcus opens a grey door.",
  (MAR, "formal", "Miss Moore. A minute. I want to show you something you won't need."),
  (MAR, "formal", "Service stairs. Basement to roof. Door on Thirty-Ninth. Door to Rita's bar."),
  (MAR, "formal", "Nobody uses them but me. And now you. I hope you never do."),
  (D, "warm", "Marcus, are you courting me or protecting me?"),
  (MAR, "formal", "Carried luggage thirty years. I know what's heavy and what's money. Good night."))
# ------------------------------------------------------------------ M7 Yes
S("dlg.m07_notices", "M7 o1. Corwin lobby. Prentiss has a stack of yellow notices; his man has done the doors. Hollis watches.",
  (HOL, "angry", "Shipmate! He's mailing us out! Thirty days, it says. Thirty days!"),
  (PRE, "friendly", "Teddy! Just paperwork. Standard. Nobody's evicting anybody."),
  (PRE, "friendly", "Thirty days is a conversation, not a deadline. Five hundred if you go early."),
  (T, "cold", "Take your paper out of my lobby."),
  (PRE, "friendly", "I'm in the moving business, Teddy. Moving's healthy. Ask Inez. She's thinking."))
S("dlg.m07_walk_to_ma", "M7 o2, on the way to Penn South, the yellow notices behind him. It plays while he walks. Teddy's inner voice.",
  (T, "inner", "A radio, a hot plate, a Navy blanket. Hollis could pack in ten minutes. And go where?"),
  (T, "inner", "I won't tell Ma till we've eaten. She'll know before I sit down."))
S("dlg.m07_dinner_sideways", "M7 o2b. Comedy beat (variety pass, 2 Dec). Carmen's Penn South flat: she has invited company. Teddy did not know.",
  (CAR, "bright", "Teodoro! You remember Gloria Ortiz? From the fourth floor? She's a nurse. A nurse!"),
  ("npc.penn_south_neighbor", "polite", "Your mother told me you were tall. She lies about everything else, too?"),
  (T, "dry", "Ma. It's ninety-four degrees. Why is the oven on?"),
  (CAR, "alarmed", "The pernil! Ay, the pernil! Open a window! Open all the windows!"),
  ("npc.penn_south_neighbor", "amused", "I'll get the fire escape. You get the smoke alarm. Oh, you don't have one."),
  (T, "deadpan", "Ma, the cousins are at the door. With a fur coat. In July."),
  (CAR, "triumphant", "Rafi got it wholesale! Sit, everybody sit! We eat it burnt, it's crispy!"),
  # she and the cousins leave: the talk about Carl's money (o3) is for Teddy and Ma alone
  ("npc.penn_south_neighbor", "warm", "I'm on nights, Mrs. Arce. He's tall. Wrap me a crispy piece."),
  (CAR, "bossy", "Rafi! Walk the nurse to the elevator! And take that coat, it's sweating!"))
S("dlg.m07_carmen", "M7 o3. Carmen's table, Penn South. Rice, beans, the fan on high. She sees everything.",
  (CAR, "warm", "Mijo, you look like a man who hasn't eaten since the Korean War. Sit."),
  (T, "tired", "Notices under the doors, Ma. Thirty days. To viejitos."),
  (CAR, "firm", "The union built this building. Nobody sells it while I live in it."),
  (CAR, "probing", "Your hotel has no union. So who are you going to ask? Carl?"),
  (T, "quiet", "Carl's offering work. A thousand a week. Carrying."),
  (CAR, "quiet", "For a thousand a week? Carrying what, Teodoro?"),
  (T, "quiet", "Paper, Ma. Just paper."),
  (CAR, "sad", "In nineteen seventy-one you also told me paper. Eat. You'll do what you do."))
S("dlg.m07_walk_to_station", "M7 o4, on the way to the station house with Ma's plate, wrapped in foil. It plays while he walks. Teddy's inner voice.",
  (T, "inner", "Rice, beans, the burnt end. She wrapped it twice, so she's mad."),
  (T, "inner", "Carl wants a yes. Ma wants the plate back."))
S("dlg.m07_kearney", "M7 o5. Midtown Central front desk. Sgt. Kearney behind the blotter.",
  (KEA, "gruff", "Arce. Front desk is for complaints, son. Yours I've heard. Next."),
  (T, "flat", "Looking for Carl."),
  (KEA, "contempt", "Mayhew? Try the Rail. He drinks there like he's paying rent."),
  (KEA, "gruff", "Took a turkey every Christmas for twenty years. Never a dollar. Write that."),
  {"id": "l4a", "speaker": T, "emotion": "dry", "text": "My mother's pernil. I can't walk into the Rail with it. You want it?"},
  {"id": "l4b", "speaker": KEA, "emotion": "gruff", "text": "That the crispy end? That's no bribe, that's supper. Put it down. She gets her plate back."},
  (KEA, "quiet", "Whatever he's selling you, son, check the bottom of the box."))
S("dlg.m07_yes", "M7 o7. The Shamrock Rail, end of the bar. Mayhew alone with a beer and a racing form.",
  (MAY, "warm", "Kid. Sit. Knew you'd come. Nobody says no in July."),
  {"id": "l1b", "speaker": MAY, "emotion": "warm", "text": "Hear that knock? Every third one's on the house. That's church, kid."},
  (T, "flat", "The Corwin. They're giving old men thirty days."),
  (MAY, "serious", "So say yes, and I make a call, and the Corwin stays open through Labor Day."),
  C(ch("Yes. The Corwin stays open.", "l_yes"),
    ch("Yes. For the thousand a week.", "l_money"),
    ch("Show him the photograph.", "l_photo", **{"if": "flag.saw_lisle_mayhew"}, setFlags=["flag.mayhew_saw_photo"])),
  {"id": "l_photo", "speaker": T, "emotion": "cold", "text": "Before I say anything. You and H. Lisle, counsel. The Pennsylvania. Lunchtime."},
  {"id": "l_photo2", "speaker": MAY, "emotion": "shaken", "text": "Where'd you get a camera? Put that away. Put it away, Teddy."},
  {"id": "l_photo3", "speaker": MAY, "emotion": "shaken", "text": "He's a lawyer. I know lawyers. Everybody knows lawyers. Yes or no?"},
  {"id": "l_photo4", "speaker": T, "emotion": "flat", "text": "Yes. And the Corwin stays open.", "goto": "l_end"},
  {"id": "l_yes", "speaker": T, "emotion": "flat", "text": "Yes. And the Corwin stays open. Every room.", "goto": "l_end"},
  {"id": "l_money", "speaker": T, "emotion": "flat", "text": "Yes. A thousand. Half of it now, Carl. Cash, not coffee.", "goto": "l_end"},
  {"id": "l_end", "speaker": MAY, "emotion": "relieved", "text": "Here's half the week, and the list. Collect Thursday. Fourth of July, nice and quiet."})
# ------------------------------------------------------------------ M8 Back Stairs
S("dlg.m08_spotted", "M8 o3. 8th & W 38th. The flash goes off. Brannock turns.",
  (BRA, "angry", "Hey! Hey, you with the bag! What was that?"),
  (LON, "alarmed", "That's Del! She's got a camera, Jimmy!"),
  (D, "inner", "Rule three."),
  (BRA, "angry", "Stop right there! Police!"),
  {"id": "l4b", "speaker": BRA, "emotion": "angry", "text": "Get the cars! Everybody on this block goes in! Everybody!"})
S("dlg.m08_lonnie_shirt", "M8 o3b, between two exchanges of the fight. Lonnie steps back and looks at his shirt.",
  (LON, "alarmed", "That's silk, Del! Silk! Forty dollars! Can't we do this like business people?"))
S("dlg.m08_roofs", "M8 o4, on the roofs of W 39th. Below, on Eighth, three patrol cars at the curb and six women walking to them. It plays while she climbs. Delphine's inner voice.",
  (D, "inner", "Three cars. They're walking them out. Coats on, heads up."),
  (D, "inner", "Four, five, six. For one picture. Six."),
  (D, "inner", "Look at her. Still arguing. Good."))
S("dlg.m08_rita", "M8 o6. Rita's bar. Delphine slides onto a stool, breathing hard. Brannock bursts in a beat later.",
  (RIT, "calm", "Sugar, you've been on that stool an hour. Haven't you?"),
  {"id": "l1b", "speaker": RIT, "emotion": "calm", "text": "Your ashtray's full and your egg's half gone. Look at the mess you made."},
  (D, "breathless", "Hour and a half. Gin and tonic, no gin."),
  (BRA, "angry", "Rita. A woman came in here. Tall. Red dress. Bag."),
  (RIT, "dry", "Officer, every woman in here is tall in the right light. You drinking or leaving?"),
  (BRA, "flat", "I'll find the camera, Delphine. I'll find the film."),
  (D, "cold", "Film? Honey, I can't work a toaster."),
  {"id": "l6b", "speaker": RIT, "emotion": "low", "text": "They took six of ours, sugar. For your picture. Night court. Fifteen dollars each, or sit."},
  {"id": "l6c", "speaker": D, "emotion": "cold", "text": "Ninety. The club pays. Count it out before I change my mind and go myself."},
  (RIT, "low", "Ten years behind this bar, sugar. I don't see a thing till you show me."),
  (RIT, "warm", "The club passed a hat. Those six put in first. Six hundred, for film. Don't stop at one."))
# ------------------------------------------------------------------ M9 Independence Day
S("dlg.m09_earl", "M9 o2. 42nd & Seventh, July 4th night, the street nearly empty. Earl closes up his shine stand.",
  (EAR, "slow", "Shine's a dollar. Advice is free. The number today is seven-four-one."),
  (EAR, "slow", "So Carl's got himself a civilian. You know what you are now, Mr. Arce?"),
  (T, "flat", "A courier."),
  (EAR, "slow", "A tax with legs. Every man on this street plays a number. Cops play the biggest."),
  (EAR, "slow", "Here's the envelope. Count it. I already know you won't. You're that kind."),
  (DWA, "cocky", "Used-to-be! You collecting now? That's cold, man. That's cold."))
S("dlg.m09_envelope", "M9 o4. Royal Cafeteria, Eighth & 41st. The woman in the oxblood dress, coffee and pie, waiting.",
  (D, "cool", "You're new. The old collector smelled like aftershave and debt."),
  (T, "flat", "Mayhew sent me. I don't like it any more than you do."),
  (D, "cool", "I have something for whoever Mayhew sends. Tonight, apparently, a gentleman."),
  {"id": "l3b", "speaker": D, "emotion": "wry", "text": "Let me finish. It's the Fourth, and it's apple. I'm being patriotic."},
  (D, "cool", "Fifty. In an envelope I'd like back. Rule four: never give them the envelope."),
  C(ch("Count it in front of her.", "l_count", setRelationships=rel(T, D, -1)),
    ch("Take it without counting.", "l_trust", setRelationships=rel(T, D, 1))),
  {"id": "l_count", "speaker": D, "emotion": "cold", "text": "Go ahead. Count. I'll time you.", "goto": "l_end"},
  {"id": "l_trust", "speaker": D, "emotion": "surprised", "text": "You didn't count. Lord. Either you're a fool or something I haven't met yet.", "goto": "l_end"},
  {"id": "l_end", "speaker": T, "emotion": "tired", "text": "Happy Fourth of July, Miss…"},
  {"id": "l_end2", "speaker": D, "emotion": "cool", "text": "Moore. Delphine Moore. Go on. Your sergeant's waiting."})
S("dlg.m09_tail_shoes", "M9 o6, the first stretch down Eighth on the night of the Fourth. It plays while she follows. Delphine's inner voice.",
  (D, "inner", "Eighth Avenue with no trucks on it. I can hear his shoes from here."),
  (D, "inner", "Left heel's going. Somebody ought to tell him."))
S("dlg.m09_tail_roofs", "M9 o6, about half way. People sit up on the roofs of Eighth Avenue, waiting for fireworks. It plays while she follows. Delphine's inner voice.",
  (D, "inner", "Everybody's up on the tar tonight. Folding chairs, cold beer, waiting on the sky."),
  (D, "inner", "Best seats in New York, and nobody's selling them."))
S("dlg.m09_tail_bangs", "M9 o6, the last stretch before W 35th St. It plays while she follows. Delphine's inner voice.",
  (D, "inner", "Firecrackers since Monday. By Tuesday I'd quit jumping."),
  (D, "inner", "Bad night to need help. One more bang, and who'd look up?"))
S("dlg.m09_ambush", "M9 o7. 8th Ave & W 35th St. Delphine, tailing, sees two men step out of a doorway at Teddy.",
  (D, "inner", "Rule five: know where your money's going. Mine's going to Thirty-First and Eighth."),
  (D, "inner", "Lonnie's boys, two, in the doorway. Cops don't stand like that, honey."),
  (LON, "offscreen", "Make it look bad, fellas. Jimmy says the new man's soft."),
  (D, "shouting", "Collector! Behind you! Run!"),
  (T, "startled", "Penn Station. Eighth Avenue doors. Go!"))
S("dlg.m09_concourse", "M9 o10. Penn Station concourse, under the Garden. Fireworks thud far away. They catch their breath.",
  (T, "breathless", "They came for the envelopes. Your fifty's in here."),
  (D, "breathless", "Lonnie wants your job, Brannock wants you weak. Two men, one of you. Congratulations."),
  {"id": "l2b", "speaker": D, "emotion": "wry", "text": "One of his boys dropped a roll. Six hundred. He's welcome to come and ask me for it."},
  {"id": "l3", "speaker": D, "emotion": "dry", "text": "I followed you six blocks. I wanted to see where my fifty sleeps."},
  {"id": "l4", "speaker": T, "emotion": "dry", "text": "Now you know. Thirty-First and Eighth, in a sergeant's glove box."},
  {"id": "l4b", "speaker": T, "emotion": "flat", "text": "He's paying two thousand for tonight. I should've asked why so much."},
  C(ch("Give her back her fifty.", "l_give", setFlags=["flag.teddy_returned_tax"], setRelationships=rel(T, D, 2)),
    ch("Keep it. It's not mine to give.", "l_keep")),
  {"id": "l_give", "speaker": T, "emotion": "quiet", "text": "Here. Tell Mayhew I lost it running. He'll believe it."},
  {"id": "l_give2", "speaker": D, "emotion": "moved", "text": "Rule six: nobody gives money back. You're breaking all my rules, Mr. Arce.", "goto": "l_end"},
  {"id": "l_keep", "speaker": T, "emotion": "flat", "text": "It's not mine. That's the whole job. It's never mine."},
  {"id": "l_keep2", "speaker": D, "emotion": "cool", "text": "Honest. Lord. In a way that doesn't help a single soul. Okay, then.", "goto": "l_end"},
  {"id": "l_end", "speaker": D, "emotion": "warm", "text": "It's Delphine. To people I've been shot at with."},
  {"id": "l_end2", "speaker": T, "emotion": "warm", "text": "Teddy. Happy Fourth, Delphine."})

# ---------------- COMBAT REWORK additions (26 Nov 2026)
# The walk up Broadway, 30 Dec 2026 (playtest: a minute and a half without a word). Four short pieces between the older walk_a, _b and _c, one per block.
S("dlg.m01_walk_start", "M1 o2, as the walk begins at the prow. The badge.",
  (MAY, "warm", "Your first week on this corner, that badge was so clean I could see me in it."),
  (T, "dry", "My mother shined it. Sundays. With toothpaste."),
  (MAY, "careful", "She still got it?"),
  (T, "flat", "They kept the badge, Carl. She kept the shirt."))
S("dlg.m01_walk_desk", "M1 o2, W 25th St. What Mayhew got for talking.",
  (MAY, "wry", "Know what I got for keeping mine? A desk by the toilet."),
  (MAY, "low", "I walk in, the room goes quiet. Like church. Only nobody's praying for me."),
  (T, "even", "You got a pension, Carl."),
  (MAY, "tired", "Two more years. I count 'em like a guy upstate."))
S("dlg.m01_walk_songs", "M1 o2, W 26th St. The block ahead where the songs were written once.",
  (MAY, "sentimental", "Up at Twenty-Eighth they used to write songs. A piano in every window."),
  (T, "dry", "Now it's wigs."),
  (MAY, "wry", "Nobody ever hummed a wig, kid."))
S("dlg.m01_walk_asked", "M1 o2, W 29th St. Somebody has asked about Teddy.",
  (MAY, "casual", "Fella asked me about you last week. Nice manners. Clean desk."),
  (T, "wary", "Asked what?"),
  (MAY, "casual", "If you can still keep your mouth shut. I said it's your one talent."),
  (T, "flat", "What fella, Carl?"),
  (MAY, "evasive", "The kind that doesn't walk. That's why he's got me. Two more blocks."))
S("dlg.m01_stray", "M1 o2. The player has left the walk. One line at a time, each a while after the one before; with the last he goes on alone.",
  {"id": "l1", "speaker": "char.carl_mayhew", "emotion": "dry", "text": "Take your time. It's only my evening."},
  {"id": "l2", "speaker": "char.carl_mayhew", "emotion": "gruff", "text": "Broadway's this way, kid. It hasn't moved."},
  {"id": "l3", "speaker": "char.carl_mayhew", "emotion": "irritated", "text": "I'm sixty feet from a bar and I'm waiting for you."},
  {"id": "l4", "speaker": "char.carl_mayhew", "emotion": "flat", "text": "Fine. Thirty-First and Broadway. I'll be the one who got there."})
S("dlg.m01_stickup_after", "M1 o8. After the stick-up and the witness run (o7b). Branches on whether Lefkowitz reached the call box.",
  {"id": "l1", "speaker": ODE, "emotion": "shaken", "text": "Mr. Lefkowitz made the call box. In his slippers. He's proud of himself.", "if": "!flag.m01_witness_stopped"},
  {"id": "l2", "speaker": T, "emotion": "inner", "text": "Call box means a description. Description means a report. With my name in it.", "if": "!flag.m01_witness_stopped"},
  {"id": "l1s", "speaker": ODE, "emotion": "dry", "text": "You caught Mr. Lefkowitz in his slippers. He'll tell it at breakfast instead.", "if": "flag.m01_witness_stopped"},
  {"id": "l2s", "speaker": T, "emotion": "inner", "text": "No call box, no description, no report. For the record, there is no record.", "if": "flag.m01_witness_stopped"},
  {"id": "l3", "speaker": T, "emotion": "flat", "text": "He was a trucker out of work, Mrs. Pruitt. He'll sleep it off at Midtown Central.", "if": "!flag.m01_witness_stopped"},
  {"id": "l3s", "speaker": T, "emotion": "flat", "text": "He was a trucker out of work, Mrs. Pruitt. I put him on the crosstown bus. Minus the gun.", "if": "flag.m01_witness_stopped"},
  {"id": "l4", "speaker": ODE, "emotion": "dry", "text": "And you'll sleep it off behind the glass. Master keys. Manny has days, and no memory."},
  # the night off (30 Dec): the hours till Mission 2 are a gift, and three people's worth of places to spend them
  {"id": "l5", "speaker": ODE, "emotion": "firm", "text": "Starting tomorrow. Tonight Mr. Lefkowitz and I mind the desk. We're awake now."},
  # the first pay (30 Dec): he refused Mayhew's thousand; this is small, clean, and spent on supper
  {"id": "l5b", "speaker": ODE, "emotion": "gruff", "text": "The third floor passed a hat. Eight dollars and a button. Get yourself some supper."},
  {"id": "l5c", "speaker": T, "emotion": "moved", "text": "I turned down a thousand tonight, Mrs. Pruitt."},
  {"id": "l5d", "speaker": ODE, "emotion": "dry", "text": "That was his money. This is ours. The button is Mr. Lefkowitz's."},
  {"id": "l6", "speaker": ODE, "emotion": "warm", "text": "Your mother rang at nine. She says eat something. She didn't say please."},
  {"id": "l7", "speaker": "char.mr_lefkowitz", "emotion": "eager", "text": "Takis is open, Ninth and Twenty-Third. Some fella squeezes him nights. Help him, you eat."},
  {"id": "l8", "speaker": ODE, "emotion": "firm", "text": "Or your own bed, nine floors up. Be at this desk by nine tomorrow night. Go."},
  {"id": "l9", "speaker": T, "emotion": "inner", "text": "Twenty hours with nobody's name on them. I forgot they made those."})
S("dlg.m02_movers_after", "M2 o4c. The 11th-floor corridor after Prentiss's two 'movers' have been thrown down the stairs.",
  (HOL, "cheerful", "Shipmate! Two of 'em! Like the old days in Marseille!"),
  (T, "breathless", "They said they were moving your furniture, Mr. Hollis."),
  (HOL, "cheerful", "My furniture is a chair and a radio. I'm keeping both."),
  (T, "low", "They walked right in. Everybody on eleven gets a new lock, Mr. Hollis."),
  (HOL, "cheerful", "Who's paying for that, shipmate?"),
  (T, "dry", "Krause's Hardware. On credit. I've got till Friday."))
S("dlg.m03_fare", "M3 o6. The last fare, in the back of Delroy's cab, going up Eighth. It plays while Teddy drives.",
  ("npc.fare_runner", "friendly", "Eighth? At this hour? Tenth. The lights are timed."),
  (T, "dry", "You drive one of these?"),
  ("npc.fare_runner", "sly", "Two years. We kept the cash box under the seat. Yours is right out front."),
  (T, "flat", "It's my friend's box. He likes to see it."))
S("dlg.m03_runner_caught", "M3 o6c. The fare who ran with Delroy's cash box, caught on W 41st St.",
  ("npc.fare_runner", "panicked", "Okay! Okay! It's all there! I got laid off Tuesday, man!"),
  (T, "tired", "So did half the city. Give me the box. Go home."),
  (T, "inner", "Somebody on that corner saw my shirt. Good. I always hated this shirt."))
S("dlg.m04_brawl_after", "M4 o5c. The Carriers' men are gone. Baek is down among his spilled wigs, his glasses cracked.",
  (BAE, "dry", "Thank you. Now two of us are bruised. Better than one."),
  (DWA, "cocky", "Used-to-be! You hit like a cop! I mean that nice!"),
  (T, "flat", "Guys like that don't lose, Mr. Baek. They come back with friends."),
  (BAE, "calm", "Then I'll need more wigs to sit on."),
  (DWA, "low", "Augie Lomax runs those trucks. Thirty-Seventh and Seventh. He'll want a look at you."))
S("dlg.m06_after_fight", "M6 o5c. W 38th St. Lonnie's boys are on the pavement. Delphine counts the envelope.",
  (D, "breathless", "Rule three: when they see you, you're already gone. Three and a half: unless they grab."),
  (TIN, "awed", "Del. You cut his sleeve off. His whole sleeve."),
  {"id": "l2b", "speaker": D, "emotion": "cold", "text": "Fifty off each of us, every week. That's our room, Tina, going into his pocket."},
  {"id": "l3", "speaker": D, "emotion": "brisk", "text": "Four-fifty, still here. My whole week, after his fifty. Walk me back, Tina."})
S("dlg.m07_revolver", "M7 o8. The Shamrock Rail, after the yes. Mayhew slides a paper bag along the bar.",
  (MAY, "low", "Your old service piece. I kept it when they took your shield. Kept it oiled."),
  (T, "cold", "I gave that up, Carl."),
  (MAY, "serious", "You gave up the badge. The streets didn't give up anything. Take it."),
  (T, "quiet", "It's heavier than I remember."),
  {"id": "l5", "speaker": MAY, "emotion": "wry", "text": "That's not the gun, kid.", "pause": 1})
S("dlg.m08_stairwell", "M8 o3a. 8th & W 38th. Lonnie steps into her path, one hand out for the camera. The fight starts when they finish.",
  (LON, "smooth", "Del, baby. Give me the film and we're square."),
  (D, "cold", "Rule two, Lonnie. I count everything. Including what you owe."))

# ---------------- PLAYER READ-THROUGH additions (23 Dec 2026): why the job starts, what the photograph means
S("dlg.m05_bernard", "M5 o0. Outside the Corwin, mid-morning. Bernard has a camera around his neck and a plan.",
  {"id": "l0", "speaker": BER, "emotion": "dry", "text": "Krause's man hung the last lock last night. The whole floor. Four hundred and eighty."},
  {"id": "c0", "choices": [ch("Pay him: $480.", "l_paid", money=-48000, requires={"money": 48000}, disabledText="You need $480"),
                           ch("Ask him to wait till tonight.", "l_owe", setFlags=["flag.locks_owed"])]},
  {"id": "l_paid", "speaker": T, "emotion": "dry", "text": "Here. Have him count it. I did, twice.", "goto": "l1"},
  {"id": "l_owe", "speaker": T, "emotion": "flat", "text": "Tell him tonight. I'm good for it.", "goto": "l1"},
  (BER, "dry", "H. Lisle, counsel, has an office at Fifth and Thirty-Sixth. He eats at twelve-forty."),
  (T, "flat", "How do you know when he eats?"),
  (BER, "wry", "I called and asked. Nobody suspects a man with manners."),
  {"id": "l3b", "speaker": BER, "emotion": "grave", "text": "Your locks are good, Mr. Arce. A lock doesn't stop a lawyer. A photograph might."},
  (BER, "dry", "My brother's wedding camera. The Dispatch pays five hundred for the right two faces."),
  (BER, "grave", "We know who bought us. Go see who he eats with."))
S("dlg.m05_follow", "M5 o6, past half way, 34th & Seventh. Teddy behind Lisle. It plays while they walk. Teddy's inner voice.",
  (T, "inner", "He could take a cab. He could buy the cab. He walks like he's pricing the block."),
  (T, "inner", "The hotel, then. And he's already had his lunch."))
S("dlg.m05_mayhew", "M5 o7b. Hotel Pennsylvania, through the lens. Teddy's inner voice.",
  (T, "inner", "Carl. Buying lunch for the man who bought my hotel."),
  (T, "inner", "He offered me the job the same night the notice went up. That's not luck. That's Carl."))
S("dlg.m05_close", "M5 o9. Herald Square, the driver shaken off. Teddy's inner voice.",
  (T, "inner", "The Dispatch gets Lisle. Carl's picture stays in my pocket. For now."))
S("dlg.m08_tina", "M8 o0. Outside the Arden, night. Tina, the bruise showing under the streetlight.",
  (TIN, "low", "It wasn't the door, Del. I told Brannock fifty was too much. He disagreed."),
  (D, "cold", "Thank you, honey. That's all I needed to hear."),
  (TIN, "scared", "You can't hit a cop."),
  (D, "brisk", "No. But I can take his picture. He'll be at his car, getting paid."),
  (TIN, "doubtful", "And then what? Who do you show it to?"),
  (D, "cold", "Him, first. A man with something to lose keeps his hands in his pockets."))

for s in SCRIPTS:
    (OUT / f"{s['id'].split('.', 1)[1]}.json").write_text(json.dumps(s, ensure_ascii=False, indent=2) + "\n")
print(len(SCRIPTS), "scripts,", sum(len([l for l in s['lines'] if 'text' in l]) for s in SCRIPTS), "lines")
