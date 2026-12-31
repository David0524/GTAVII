#!/usr/bin/env python3
"""Authoring source for Act 2 mission dialogue (N5): missions 10-21.
Lines are 90 characters or fewer; choices are 4 or fewer and 40 characters or fewer; no timed choices."""
import json
from pathlib import Path
OUT = Path(__file__).resolve().parents[2] / "content" / "dialogue"
T, D, N = "char.teddy_arce", "char.delphine_moore", "char.nick_varelas"
c = lambda n: f"char.{n}"
MAY, MOR, BAE, MIS, RIT, TIN, LON, BAU, CAL, NAV = map(c, ["carl_mayhew", "anna_moretti", "jung_ho_baek", "mi_sook_baek", "rita_haines",
                                                         "tina_mercado", "lonnie_gage", "ray_bauer", "ruth_calloway", "luis_navarro"])
EAR, RIC, WUR, BRA, KAL, YIA, ELE, WHI, LIS, MAR = map(c, ["earl_poole", "ricky_vail", "dennis_wurtz", "jimmy_brannock", "stavros_kallis",
                                                         "yiannis_doukas", "eleni_varelas", "gordon_whitlock", "howard_lisle", "marjorie_kell"])
ODE, GUS, HOL, CAR, MCH, PRE, INE, MAN, BER, DEL, AUG = map(c, ["odessa_pruitt", "gus_wilkie", "walter_hollis", "carmen_arce", "mei_lin_chow",
                                                              "vic_prentiss", "inez_rivera", "manny_soto", "bernard_ostrow", "delroy_tate", "augie_lomax"])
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


def L(i, spk, emo, text, **k):
    d = {"id": i, "speaker": spk, "emotion": emo, "text": text}
    d.update(k)
    return d


def C(*choices, cid="c1", **k):
    d = {"id": cid, "choices": list(choices)}
    d.update(k)
    return d


def ch(text, goto, **k):
    d = {"text": text, "goto": goto}
    d.update(k)
    return d


def r(*t):
    return {f"{a}/{b}": n for a, b, n in t}

# ---------------- M10 Five A.M.
S("dlg.m10_mayhew", "M10 o0. Outside the Corwin, half past four in the morning. Mayhew with two coffees.",
  (MAY, "warm", "First round, kid. Flowers, then wigs. Envelopes come in full, the Corwin stays open."),
  (T, "tired", "It's four-thirty in the morning, Carl."),
  (MAY, "wry", "Flower people get up at three. Bring it to the Rail when you're done. I'll buy the eggs."))
S("dlg.m10_walk_flowers", "M10 o1, on the way to W 28th St before dawn. It plays while he walks. Teddy's inner voice.",
  (T, "inner", "Five in the morning, and Twenty-Eighth Street smells like somebody's wedding."),
  (T, "inner", "By nine it'll smell like trucks again. You have to be up for it."))
S("dlg.m10_moretti", "M10 o2. W 28th St at 04:50. Moretti hoses palms on the sidewalk. Her truck sits on two flat tyres.",
  (MOR, "loud", "Five a.m. I've got gladiolus, roses and a cop who wants two hundred. One of those wilts."),
  (T, "flat", "I'm not a cop, Mrs. Moretti. I'm the guy they send instead."),
  (MOR, "angry", "My father paid nobody in 1931. I'm not paying in 1974."),
  (MOR, "angry", "And look at my truck. Two tires, slashed. Third time since June. Who does that?"),
  C(ch("Press her. It's the job.", "l_press", setRelationships=r((T, MOR, -1), (T, MAY, 1))),
    ch("Let it slide this week.", "l_slide", setFlags=["flag.moretti_let_slide"], setRelationships=r((T, MOR, 2), (T, MAY, -1)))),
  L("l_press", T, "tired", "Two hundred, Mrs. Moretti. Or next week they send somebody who isn't polite."),
  L("l_press2", MOR, "cold", "Take it. Choke on it. Mind the fronds on your way out.", goto="l_end"),
  L("l_slide", T, "quiet", "I'll tell them you weren't open yet. Get your tires fixed."),
  L("l_slide2", MOR, "surprised", "…Huh. You want to help? Grab a palm. Mind the fronds.", goto="l_end"),
  L("l_end", MOR, "low", "Ask the Carriers' boys about my tires. Ask the one with the radio voice."),
  L("l_end2", MOR, "urgent", "There goes their truck, after my cash box! Sixth and Thirty-Eighth. Take the van. Go!"))
S("dlg.m10_baek", "M10 o4. Seoul Star Imports, W 29th. Mr. Baek at the counter, pocket calculator out. Mrs. Baek in back.",
  (BAE, "dry", "Again you. Last month a truck. This month a gentleman. Next month, what? A dog?"),
  (MIS, "sharp", "My husband talks. I count. Today we counted wrong."),
  (BAE, "calm", "Two hundred dollars. I give you two hundred dollars. I want a receipt."),
  (T, "flat", "There's no receipt, Mr. Baek."),
  (BAE, "dry", "Then I make one. 'Two hundred dollars, for nothing.' Sign here, please."),
  (MIS, "sharp", "Protection from what? The only thing I fear is the landlord."))
S("dlg.m10_walk_rail", "M10 o5, from the Baeks' to the Shamrock Rail. Baek's own receipt is in his pocket. It plays while he walks. Teddy's inner voice.",
  (T, "inner", "'Two hundred dollars, for nothing.' And he dated it."),
  (T, "inner", "Only honest piece of paper I'm carrying."))
S("dlg.m10_count", "M10 o6. The Shamrock Rail at 07:30, chairs still on tables. Mayhew counts envelopes on the bar.",
  L("l1", MAY, "pleased", "Flowers. Wigs. All before breakfast. Look at you, kid. A natural.", **{"if": "!flag.moretti_let_slide"}),
  L("l1s", MAY, "suspicious", "Wigs. Where's flowers? They open at five. They always open at five.", **{"if": "flag.moretti_let_slide"}),
  L("l1s2", T, "flat", "Somebody cut her tires, Carl. She can't pay you and a mechanic.", **{"if": "flag.moretti_let_slide"}),
  L("l2a", MAY, "suspicious", "Hold on. July Fourth. The Moore woman. Fifty short.", **{"if": "flag.teddy_returned_tax"}),
  L("l2b", T, "flat", "I told you. I lost it running. Lonnie's boys.", **{"if": "flag.teddy_returned_tax"}),
  L("l2c", MAY, "cold", "Lost it. Sure. I'll make it up out of your next week. Like a bank.", **{"if": "flag.teddy_returned_tax"}),
  L("l2", MAY, "warm", "Fifteen hundred, yours. Here's next week's list. The furs are on it. Easy people."),
  L("l3", MAY, "serious", "And kid? Wurtz asked about you. By name. Lieutenants don't usually know names."))
# ---------------- M11 Tax Day
S("dlg.m11_rounds", "M11 o1. Rita's bar, afternoon. Delphine sets out her day.",
  (RIT, "low", "Brannock's car's been on Thirty-Eighth since noon. Watching the door."),
  (D, "brisk", "Then we move it today, while he watches the wrong door. Every dollar, counted twice."),
  (RIT, "dry", "Where to? Under the bed? Under my bed?"),
  (D, "brisk", "Boiler room. Marcus's boiler room. Nobody steals from a boiler."),
  (RIT, "warm", "It's under my bar. Take it. And collect the Royal first. Tina's always late."))
S("dlg.m11_tina", "M11 o3. Royal Cafeteria. Tina picks at pie and won't look up.",
  (TIN, "funny", "Del! Rule twelve: there is no rule twelve. I'm tired of rules."),
  L("l1p", D, "noticing", "You haven't touched your pie. Most nights you finish mine."),
  (D, "quiet", "Two weeks behind, Tina. That isn't like you. Look at me."),
  (TIN, "deflecting", "Family stuff. My cousin. Lawyers cost money. I'll catch up."),
  (D, "noticing", "Lonnie's at the window, Tina. Waving like somebody in here owes him."),
  (LON, "smooth", "Del, baby. A bank needs a guard. I'm offering to be the guard."),
  (D, "cold", "Rule seven: nobody guards my money but me. Excuse me."),
  (D, "inner", "Lose him in the crowd at Seventh, then double back. Ray Bauer has an arcade."))
S("dlg.m11_bauer", "M11 o5. The arcade's doorway on 42nd Street, pinball and cold air behind him. Bauer sweats.",
  (BAU, "nervous", "Del! Ha! Running from Lonnie? Everybody runs from Lonnie. In the doorway, quick."),
  (BAU, "nervous", "I sell quarters. What people watch for a quarter is between them and God."),
  (D, "cool", "You're sweating, Ray. The cold air's right behind you. I count two drops. Three."),
  (BAU, "low", "Somebody downtown keeps asking about Wurtz. Asking me. Why me?"),
  (D, "cool", "Maybe because you answer, Ray. Every time. I've kept count."),
  (BAU, "nervous", "Legit. That's the word. I'm gonna be so legit you'll be bored."))
S("dlg.m11_walk_home", "M11 o6, carrying the club's money from 42nd St to the Arden. Nobody is behind her. It plays while she walks. Delphine's inner voice.",
  (D, "inner", "Nobody behind me. I'll look again at Fortieth. Looking's free."))
S("dlg.m11_marcus", "M11 o7. The Arden's boiler room. Marcus holds a lamp while Delphine hides the box.",
  ("char.marcus_teague", "formal", "Behind the old coal door, Miss Moore. Nobody's opened it since they went to oil."),
  (D, "low", "It's eleven hundred light. Somebody got to it first. I'll tell the women I can't count."),
  ("char.marcus_teague", "gentle", "Nobody will believe that, Miss Moore."),
  (D, "brisk", "They'll be polite about it. Don't tell Rita where it is. Don't tell Tina."),
  ("char.marcus_teague", "gentle", "That's everybody you trust."),
  (D, "quiet", "Lonnie knew what day we'd move it, Marcus. He heard it from somebody I trust."))
# ---------------- M12 Lunch Counter
S("dlg.m12_note", "M12 o0. The Corwin, morning. A note was slid under Teddy's door. His inner voice.",
  (T, "inner", "'Mercy's lunch counter. Twelve-thirty. Come alone. R.C.' I don't know any R.C."),
  (T, "inner", "R.C. knows my door. Better I see a face over lunch than hear a knock at night."))
S("dlg.m12_calloway", "M12 o2. Herald Square lunch counter. Calloway two stools from the end, accordion file at her elbow. **Branch A.**",
  (CAL, "crisp", "Mr. Arce. I've watched you walk past my car four times. Tuna or egg salad?"),
  (T, "flat", "You're the woman in the parked car on Fifth."),
  (CAL, "crisp", "Ruth Calloway. Special Prosecutor's office. Don't look around. Eat."),
  L("l3b", "npc.counterwoman", "brisk", "Eat what, hon? Let it get here first. Tuna down, hold the lecture!"),
  (CAL, "crisp", "You collect for Carl Mayhew. Mayhew collects for a lieutenant. Who collects for a lawyer."),
  (CAL, "crisp", "I'm not asking you to be brave, Mr. Arce. I'm asking you to be audible."),
  L("l5b", "npc.counterwoman", "warm", "Coffee? Don't get up. You weren't going to."),
  (CAL, "crisp", "Wear a wire on your rounds. Your record goes away. And I protect you."),
  (T, "flat", "Protect me how long?"),
  (CAL, "evasive", "As long as it takes."),
  L("l8b", "npc.counterwoman", "dry", "That's what they told me about this job. Pickle?"),
  C(ch("Wear the wire.", "l_wire", confirm="This choice can't be undone.",
       setFlags=["flag.branch_a_wire"], setRelationships=r((T, CAL, 2), (T, NAV, 1))),
    ch("Burn it. I'm not a rat.", "l_burn", confirm="This choice can't be undone.",
       setFlags=["flag.branch_a_burned"], setRelationships=r((T, CAL, -3), (T, MAY, 1), (T, WUR, 1)))),
  L("l_wire", T, "quiet", "Give me the thing. Before I finish this sandwich and change my mind."),
  L("l_wire2", CAL, "relieved", "A thousand, for expenses. It goes under the undershirt. You'll sweat. Everybody sweats.", goto="l_end"),
  L("l_burn", T, "cold", "I waited in a car once and said nothing. I'm good at it. Find another man."),
  L("l_burn2", CAL, "cold", "Then you're a witness I'll subpoena instead of a witness I protect. Your choice.", goto="l_end"),
  L("l_end", CAL, "dry", "I have a budget for coffee and a budget for you. Guess which is bigger."))
S("dlg.m12_monte", "M12 o5, early on. A three-card monte game on a cardboard box folds up as Calloway comes along the sidewalk. The lookout shouts; then Delphine's inner voice. It plays while she walks.",
  ("npc.deuce_crowd", "shouting", "Law! Box up, box up!"),
  (D, "inner", "A whole monte game folded for her, and she never turned her head."),
  (D, "inner", "Those men make their living knowing who's who."))
S("dlg.m12_follow", "M12 o5, half way. Delphine a little behind Calloway on the way to Fifth. It plays while she walks. Her inner voice.",
  (D, "inner", "All this way, and she hasn't looked in one window. Nobody does that on a lunch hour."),
  (D, "inner", "That's a woman on somebody's clock. I'd like to know whose."))
S("dlg.m12_delphine_calloway", "M12 o6. Fifth Ave & W 36th. Calloway stands by her parked sedan, straightening her jacket.",
  L("l0", CAL, "shaken", "Those two had badges. I know both their names. Thank you, whoever you are."),
  (D, "cool", "You bought a man lunch. I'd like to know what's on his bill."),
  (CAL, "crisp", "And you are the woman two stools down with a camera in her bag."),
  (D, "cool", "Rule eight: if you see me, I've already seen you."),
  (CAL, "interested", "Brannock. Wurtz. The tax on Eighth. You've been taking pictures."),
  (D, "cool", "Maybe. They're mine. Not evidence. Not yet."),
  (CAL, "crisp", "Everybody in that district is a witness. Most just don't know it yet."))
# ---------------- M13 Contact Prints
S("dlg.m12_watching", "M12 o3b. Delphine two stools down, a camera in her bag. Why she is here. Her inner voice.",
  (D, "inner", "There's my new collector. Lunch with a lady who hasn't touched her sandwich."),
  (D, "inner", "Rule five: know where my money's going. And who it's eating with."))
S("dlg.m13_earl", "M13 o2. Earl's stand in the rain under an awning. He opens a small cloth-bound book.",
  (EAR, "slow", "Rain's good for business. Nobody looks up from under an umbrella."),
  (EAR, "slow", "Thirty years I've written down who I pay. Dates. Amounts. Badge numbers."),
  (D, "careful", "Why show me, Earl? Nobody gives a woman anything free on this corner."),
  (EAR, "slow", "State's got a lottery and I'm still here. I want to be here when they're not."),
  (EAR, "slow", "Brannock never comes before eleven. His face or his lieutenant's, twelve hundred."),
  (EAR, "slow", "After that the lieutenant sees a Ricky. Bryant Park, west terrace. I pay for both."))
S("dlg.m13_ricky", "M13 o5. Bryant Park, west terrace, rain on the leaves. Ricky shakes.",
  (RIC, "jittery", "Fifteen to life, man. For a bag. So yeah, I talk to cops. You would too."),
  (D, "gentle", "Who do you talk to, Ricky? Names. One at a time. I'll keep the count."),
  (RIC, "jittery", "The big one. Sneakers. He wants to know where the women keep their money."),
  (D, "cold", "And you told him. Lord, Ricky."),
  L("l4b", RIC, "jittery", "See the library? Cleaners do the top row last. It goes dark, he comes."),
  (RIC, "ashamed", "Not yet. I'm not a rat. I'm a guy with a calendar. Here comes his boss now. Hide."))
S("dlg.m13_rita_prints", "M13 o8. Rita's bar after close. Prints laid out on the bar under a lamp.",
  (RIT, "low", "Brannock with his hand out. Wurtz with the park dealer. You've got a file, sugar."),
  (D, "tired", "Three faces. Three men who'd lose everything if I mailed these anywhere."),
  (RIT, "warning", "Or three men who'd make you disappear first. Mail them nowhere. Yet."),
  (D, "dry", "Rule nine: a picture you've never shown is worth more than one you have."))
# ---------------- M14 Cold Room
S("dlg.m14_mayhew_list", "M14 o0. Outside the Corwin, late morning. Mayhew, toothpick, sunglasses.",
  (MAY, "warm", "Furs today. Kallis, then Varelas. It's the fattest stop on the list."),
  (T, "flat", "If it's so fat, why aren't you going?"),
  (MAY, "evasive", "Somebody's been sticking up envelope men. You look like you'd hit back."),
  (MAY, "low", "And look around Varelas's vault for me. The lieutenant's curious what's in it."))
S("dlg.m14_kallis", "M14 o2. Kallis Fur Salon. White suit, panama hat on the desk. He pays in an envelope already sealed.",
  (KAL, "courtly", "Ah, the new collector. In a hot summer every furrier becomes a philosopher."),
  (KAL, "courtly", "Tell your sergeant Kallis pays early. Unlike some on Thirtieth Street."),
  (T, "flat", "Who's on Thirtieth?"),
  (KAL, "cutting", "Varelas. A great man. Ask his bank how great. Good afternoon."))
S("dlg.m14_yiannis", "M14 o4. Varelas & Co. vaults, the cold room. Breath shows. Racks of stored coats in garment bags.",
  (YIA, "blunt", "Mr. Varelas is at the bank. Again. I pay you. Like every month."),
  (YIA, "blunt", "Four hundred coats from uptown sleep here till October. Mink, fox, Persian lamb."),
  (T, "curious", "Lot of money behind one door."),
  (YIA, "blunt", "And one compressor. When the power goes, the coats go. Nobody thinks of that."),
  (YIA, "low", "A skin tells you where it was cut. So does a man. You were police, yes?"))
S("dlg.m14_after", "M14 o4c. The cold room after the stick-up. Garment bags on the floor. Yiannis picks one up and brushes it off.",
  (YIA, "blunt", "They came for the coats. They found a policeman."),
  (T, "winded", "Used to be."),
  (YIA, "low", "The way you stood in front of my door? That isn't 'used to be.' Take the envelope."))
S("dlg.m14_mayhew", "M14 o6. Kafeneio Kastoria, W 29th & 8th. Backgammon clacks. Mayhew sweats over Greek coffee.",
  (MAY, "warm", "Furs paid? Good. Kallis is a gentleman. Varelas is a gentleman with a bank problem."),
  L("l1b", T, "flat", "One door. One compressor. Four hundred coats. Tell your lieutenant."),
  (T, "flat", "Carl. What was in H. Lisle's briefcase?"),
  (MAY, "shaken", "What brief— He's a lawyer. Lawyers have briefcases.", {"setRelationships": r((T, MAY, -1))}),
  L("l3b", MAY, "cold", "You showed me his picture once already, kid. Don't make it a habit.", **{"if": "flag.mayhew_saw_photo"}),
  (T, "inner", "You dropped your toothpick, Carl. You haven't dropped a toothpick since sixty-four."),
  (MAY, "forced", "Here's your two thousand. Drink your coffee. Greeks make it like mud. Good mud."),
  L("l6", T, "inner", "Two thousand dollars and he can't look at me. That was some briefcase."))
# ---------------- M15 Brownout (Nick's introduction)
S("dlg.m15_ballroom", "M15 o1. Hotel Pennsylvania ballroom, a furriers' trade dinner. Chandeliers flicker. Nick at the head table.",
  (N, "expansive", "Gentlemen. In Kastoria we say the beaver doesn't ask who wears the coat."),
  (N, "expansive", "I am a beaver. You are all beavers. We work. Somebody else gets warm."),
  (KAL, "cutting", "Niko, the lights. Even the hotel is losing faith in you."),
  (N, "joking", "The lights are applauding, Stavros. In Morse code."),
  (N, "alarmed", "…The lights are applauding all over Thirtieth Street. Excuse me."),
  (KAL, "cutting", "Go, Niko. I'll finish your chicken. One of us should get something out of tonight."))
S("dlg.m15_compressors", "M15 o4. Varelas vaults, emergency lantern. Yiannis with a thermometer. Silence where the hum should be.",
  (YIA, "urgent", "Compressors stopped twenty minutes ago. Forty-one degrees. Climbing."),
  (N, "urgent", "How long before damage?"),
  (YIA, "blunt", "Mink, six hours. Fox, less. Customers' coats, Niko. Not ours."),
  (N, "deciding", "Ice. Every block in the city. Money melts too, only slower. The ice house on Ninth."),
  (YIA, "blunt", "Ice house wants cash. In a brownout everybody wants cash."),
  C(ch("Double pay for the crew tonight.", "l6", setRelationships=r((N, YIA, 1))),
    ch("Straight time. It's been a bad year.", "l_str")),
  L("l6", N, "grim", "Everybody gets paid. That's not corruption. That's payroll.", goto="l_end"),
  L("l_str", YIA, "blunt", "Straight time. In the dark, wet to the neck. I'll tell them it's an honor."),
  L("l_end", N, "urgent", "Come on. It's melting while we talk."))
S("dlg.m15_ice_house", "M15 o6. The ice house, W 37th St & Ninth. Steam off the blocks. A foreman with a ledger and a smile.",
  (N, "charming", "My friend, my brother. All the ice you have. In Kastoria we'd call this a dowry."),
  (N, "charming", "Three thousand, cash, and your wife gets a fox stole in October. Wholesale."),
  (N, "low", "Five minutes ago I was at a banquet. Now I'm buying ice. America."))
S("dlg.m15_ice_drive", "M15 o7, half way. Nick alone in his car on Ninth Avenue, the ice truck behind him. It plays while he drives.",
  (N, "low", "Slowly, my friend. Every hole in this street costs me a block of ice."),
  (N, "low", "There. The lights stop, like somebody drew a line with a pencil. We live under the line."),
  (N, "grim", "Three thousand dollars, dripping down Ninth Avenue. I can hear it from here."),
  (N, "inner", "They gave me their coats and I promised them winter. In July. So. I bring it by truck."))
S("dlg.m15_teddy_at_door", "M15 o8. Vault loading dock, W 30th St, after midnight. Ice steaming. A man in a tan sport coat at the door.",
  (T, "flat", "Mr. Varelas? Mayhew sent me. The lieutenant wants a second envelope this month."),
  (N, "incredulous", "Tonight? Look around you. I'm wet to the elbow, I'm buying ice by the ton."),
  (T, "tired", "Everybody's got a bad night, sir. The envelope doesn't."),
  (N, "weary", "…Yiannis, pay the man. What's your name, collector?"),
  (T, "flat", "Arce. I work nights at the Corwin. On Thirty-First."),
  (N, "startled", "The Corwin. I… I own the Corwin. On paper."),
  (T, "cold", "Then you own two hundred people in a hot building. Good night, Mr. Varelas."),
  (N, "inner", "I bought a building. Nobody told me there were people in it."))
# ---------------- M16 Margin Call
S("dlg.m16_eleni", "M16 o0. The Varelas loft, morning after the ice. Eleni with the adding machine tape.",
  (ELE, "dry", "Ice, trucks, crew. Six thousand dollars, Nikos. The account has two hundred and six."),
  (N, "charming", "It's July. In October we'll laugh about it."),
  (ELE, "cold", "Payroll is Friday. Go see Whitlock. If he says no, see everyone who isn't Whitlock."))
S("dlg.m16_whitlock", "M16 o2. Ashgrove Trust, corner office. Whitlock taps a pen on a file.",
  (WHI, "smooth", "Nick, the bank loves you. The bank simply loves you less in July."),
  (N, "charming", "Gordon. Love is seasonal. Fur is seasonal. October, you'll love me again."),
  (WHI, "smooth", "We're not calling the loan. We're inviting it home. By September."),
  (WHI, "cool", "And Nick? Someone suggested your vault is… popular collateral. Rumors."),
  (N, "cold", "Rumors from a man in a white suit, I'd guess."),
  L("l6", WHI, "smooth", "Take a toaster on your way out. They're for new accounts, but take one."),
  L("l7", N, "dry", "I come for bread, Gordon. You give me the toaster."))
S("dlg.m16_kallis", "M16 o4. Kallis Fur Salon. Kallis pours two coffees. Neither drinks.",
  (KAL, "courtly", "Niko. I offer you a fair price. Fair for July."),
  (N, "proud", "You want my firm for the price of a winter coat."),
  (KAL, "cutting", "I want your crew. Yiannis especially. The firm comes with them, sadly."),
  (N, "cold", "I nailed skins for your uncle in forty-eight. I remember your prices."))
S("dlg.m16_baeks", "M16 o6. Seoul Star Imports. The Baeks behind the counter. Mrs. Baek holds an envelope.",
  L("l0a", MIS, "brisk", "You came at lunch, Mr. Varelas. So you eat. Hold this."),
  L("l0b", N, "touched", "I was at my bank an hour ago. They didn't offer me water."),
  (BAE, "formal", "Mr. Varelas. You own our building. We would like to own it instead."),
  (MIS, "sharp", "Kye is twelve families, one pot. The pot is here. Cash, today."),
  (N, "surprised", "You'd buy a building in this city, now? Everyone else is leaving."),
  (BAE, "dry", "Everyone else is leaving. Prices are good."),
  C(ch("Sell them the building.", "l_sell", setFlags=["flag.baek_bought_building"], setRelationships=r((N, BAE, 2), (N, MIS, 2))),
    ch("Not yet. Ask me in August.", "l_wait")),
  L("l_sell", N, "warm", "Sold. To the only optimists in Manhattan. Eleni will draw the papers."),
  L("l_sell2", MIS, "satisfied", "Good. Now the only landlord we fear is us.", goto="l_end"),
  L("l_wait", N, "evasive", "Ask me in August. In July, money and weather both lie. I have… other paper first."),
  L("l_wait2", BAE, "dry", "August. Fine. We will still be optimists in August. Probably.", goto="l_end"),
  L("l_end", N, "inner", "Twelve families and one envelope. More honest than my bank."))
S("dlg.m16_lisle", "M16 o8. Lisle's office, 11th floor. Marjorie brings papers. Lisle never touches them.",
  (LIS, "soft", "Nicholas. A bridge loan, from admirers. Four thousand today. The rest in ninety days."),
  (LIS, "soft", "In exchange, a few more signatures. The hotels on Broadway. Routine."),
  (N, "tired", "What am I signing, Howard?"),
  (LIS, "soft", "Notwithstanding the foregoing, your future. Sign where Marjorie marks."),
  (MAR, "flat", "Here. And here. And here."),
  (N, "inner", "I signed without reading. Like always. Marjorie looked away. That's new."))
# ---------------- M17 The Lease (midpoint)
S("dlg.m17_tina", "M17 o0. Outside the Arden, morning. Delphine in her good dress. Tina with coffee.",
  (TIN, "teasing", "Look at you. Who died?"),
  (D, "bright", "There's a shop empty on Thirty-Seventh. Two chairs, a sink, and a door that locks."),
  (TIN, "worried", "And Brannock?"),
  (D, "brisk", "He taxes women for standing on the sidewalk. Let him tax me for standing in my shop."))
S("dlg.m17_agent", "M17 o2. The papered window on W 37th. A rental agent with a key ring, smiling too much.",
  (D, "brisk", "Two chairs, a sink, a window. I can pay six months in advance. Cash."),
  ("npc.rental_agent", "smooth", "The owner prefers… established tenants. Bank references."),
  (D, "cool", "I have twenty references. They're women. None of them have banks."),
  ("npc.rental_agent", "smooth", "Then I'm afraid it's no. Have a nice day, miss."),
  (D, "inner", "Rule ten: when the clerk says no, find the man who owns the clerk."))
S("dlg.m17_two_bankers", "M17 o4. Nick's penthouse office. Delphine across the desk. Two bankers, one table.",
  (N, "charming", "Miss Moore. My agent says you work on Eighth Avenue."),
  (D, "brisk", "I do. Your agent knows the way. Twenty women, five a week, seven years. Not one default."),
  (N, "impressed", "Seven years without a default. My bank should hire you."),
  (D, "cool", "Your bank wouldn't let me in the door, Mr. Varelas. Neither would your agent."),
  (N, "honest", "Then we have something in common. My bank won't let me in the door either."))
S("dlg.m17_eleni", "M17 o6. (Nick.) Eleni steps out of her glass office with the club's figures, written on a napkin.",
  (ELE, "dry", "Nikos, I read her numbers. They balance. Ours don't."),
  (N, "low", "Eleni, she's a… she works on Eighth Avenue."),
  (ELE, "cold", "And you work on Thirtieth Street and owe the bank nine hundred coats."),
  (ELE, "dry", "In this family I'm the one who reads. Give her the lease after the season."),
  (N, "warm", "After the season. If there's a season."))
S("dlg.m17_shop", "M17 o8. The empty shop, W 37th. Dust, two old chairs, light through the paper.",
  (D, "quiet", "Two chairs. Tina on one. Me on the other. Women on Eighth getting their hair done."),
  (N, "warm", "My first shop on Twenty-Ninth was smaller. I slept under the table."),
  (D, "dry", "You slept under a table. I pressed dresses six years. Two chairs will do me fine."),
  L("l3b", N, "honest", "Somebody broke your mirror before you owned it. Fifteen hundred. Buy a better one."),
  (N, "honest", "I own paper. Paper owns me. Get your shop, Miss Moore. Own something real."),
  (D, "inner", "Rule eleven: don't like the landlord. Too late."))
# ---------------- M18 Cold Storage
S("dlg.m18_plan", "M18 o1. Nick's dark office, second brownout. Eleni, Yiannis and a lantern. Nick explains.",
  (N, "low", "Power's out until three. The compressors stop. We had a failure. Terrible failure."),
  (ELE, "cold", "Half the pledged coats go out the dock. The claim says spoiled. Twenty-five thousand."),
  (YIA, "blunt", "And the lieutenant's men watch the street. For a cut."),
  (N, "low", "Everybody gets paid, Yiannis. Tonight, everybody gets paid twice."),
  (YIA, "blunt", "No. That's theft with a payroll. I'll load the truck. Don't ask me to count."))
S("dlg.m18_teddy", "M18 o5. (Teddy.) W 30th St in the dark. A box truck at the Varelas dock. Plainclothes on the corner.",
  L("l0", T, "inner", "Mayhew's note said Thirtieth Street, midnight. It didn't say why."),
  (T, "inner", "Nobody loads furs at midnight in a blackout. Unless the furs aren't the point."),
  (T, "inner", "Wurtz's green sedan on the corner. Brannock smoking. Watching the dock, not the street."),
  (BRA, "flat", "Collector. Envelope's at the car tonight. Lieutenant's collecting personal."),
  (T, "inner", "Wurtz never collects personal. Unless it's big."))
S("dlg.m18_after", "M18 o6b. The Varelas dock after the hijack. Yiannis comes out with the lantern.",
  L("l0", YIA, "blunt", "Villalba's men. He runs the truckers' radio. Nights, he robs their trucks."),
  (YIA, "blunt", "You saved a truck that was never here."),
  (T, "winded", "I noticed. What was never in it?"),
  (YIA, "low", "Five thousand dollars. That's what he'll pay you not to ask me twice."),
  (T, "inner", "Everybody on this block is getting paid tonight. That's how you know it's bad."))
S("dlg.m18_delphine", "M18 o7b. (Delphine.) Across the dark street from the Varelas dock, camera out. Her inner voice.",
  (D, "inner", "I followed the green sedan to see who feeds Wurtz. I figured a pimp. I figured a bookie."),
  (D, "inner", "It's Nick Varelas. The man who's holding my lease, holding out an envelope."),
  (D, "inner", "Rule eleven. I knew there was a reason for rule eleven."))
S("dlg.m18_count", "M18 o10. (Nick.) Back in the vault, 3 a.m. Yiannis holds a clipboard. The ice is melting.",
  L("l1t", YIA, "honest", "You want the true count, Niko? Four hundred and twelve. Not nine hundred. Never nine.",
    ifRelationship={f"{N}/{YIA}": ">=3"}),
  L("l2t", YIA, "honest", "Pledged twice. Bank and lawyer. Now half are 'spoiled.' You're finished either way.",
    ifRelationship={f"{N}/{YIA}": ">=3"}),
  L("l1f", YIA, "flat", "Count is what you want it to be, boss. I didn't see anything.",
    ifRelationship={f"{N}/{YIA}": "<3"}),
  (N, "shaken", "A skin tells you where it was cut. So does a man. I know, Yiannis."),
  (ELE, "quiet", "Summer is when furriers go broke politely. We're not being polite anymore."))
# ---------------- M19 Rewiring
S("dlg.m19_heat", "M19 o1. Corwin lobby, 98 degrees. Residents in chairs with wet towels. The elevator is dead.",
  (ODE, "urgent", "Mr. Arce. No power since six this morning. Ninety-eight degrees. Rewiring, they say."),
  (MAN, "ashamed", "Prentiss's order, Teddy. Gus threw the switch. I just hand out the notices."),
  (INE, "angry", "Mama's at my sister's in the Bronx, thank God. The old men upstairs aren't."),
  (ODE, "worried", "Mr. Hollis hasn't come down. He always comes down for the shipping news."))
S("dlg.m19_gus", "M19 o3. Corwin basement, boiler room. Gus beside the main panel. A letterhead order taped to it.",
  (GUS, "defensive", "Orders come on letterhead. I don't argue with letterhead."),
  (T, "cold", "Turn it back on, Gus."),
  (GUS, "defensive", "Boiler's from 1911. I'm not a super, I'm a priest. I do last rites."),
  (GUS, "breaking", "Prentiss said two days. Upgrade. I turned the switch. That's all."),
  C(ch("Go easy on him.", "l_easy", setRelationships=r((T, "char.gus_wilkie", 1))),
    ch("Tell him you'll remember this.", "l5")),
  L("l5", T, "cold", "Then turn it the other way. Ahora, Gus. And I'll remember this.", goto="l_end"),
  L("l_easy", T, "quiet", "You didn't know, Gus. Now you do. Turn it back."),
  L("l_end", "char.gus_wilkie", "breaking", "The switch is half of it. The breaker's in the machine room, up top. Take the shaft."))
S("dlg.m19_hollis", "M19 o5. 11th floor, Room 1112. Camera holds on Teddy's face and Odessa behind him. Nothing else is shown.",
  (T, "quiet", "Mr. Hollis? Soy yo, Teddy. I'm coming in, viejo."),
  (ODE, "quiet", "…Oh. Oh, Walter."),
  (T, "inner", "His radio's still on. Shipping news. Ships leaving for everywhere."),
  (ODE, "steady", "Close his eyes, Mr. Arce. Then call somebody. Then come back and sit with me."))
S("dlg.m19_wake", "M19 o7. Lobby, evening. Folding chairs. Hollis's radio on the desk. Carmen arrives with food. Prentiss arrives with flowers.",
  (ODE, "grieving", "Forty years at sea, and he died in a hotel. He said he wouldn't. He was a liar."),
  (CAR, "gentle", "Mijo. I brought rice. And… Feld left. Last night. The machines are gone."),
  (MCH, "flat", "Cutting table sold. He owes us severance. He left a note. One word. 'Ponce.'"),
  L("l3a", ODE, "quiet", "Walter cooked for ships. He'd say this rice needs salt."),
  L("l3b", CAR, "gentle", "It does need salt. Somebody pass it."),
  (PRE, "friendly", "Folks. Terrible thing. Terrible. The owners send their condolences. And flowers."),
  (ODE, "cold", "Take your flowers outside, Mr. Prentiss. This room is full."),
  (T, "quiet", "Hollis's radio stays on the desk. Nobody turns it off."))
# ---------------- M20 Partners' Meeting
S("dlg.m18_negatives", "M18 o10b. (Nick.) The Varelas dock before dawn. Delphine already leans in the dock door with her bag as he comes down.",
  (D, "cool", "You pay your cops in the street, Mr. Varelas. The light's bad, but I manage."),
  (N, "tired", "How much for the negatives?"),
  (D, "cool", "Thirty-five hundred. You're buying film. You're not buying me."),
  (N, "wry", "Naturally. And that's everything? The whole business?"),
  (D, "dry", "You didn't ask about prints."))
S("dlg.m20_eleni_note", "M20 o0. The Varelas loft, morning. Eleni reads a note off cream paper, holding it by one corner.",
  (ELE, "dry", "From Mr. Lisle. 'Partners' meeting, eleven o'clock.' You have partners, Nikos?"),
  (N, "evasive", "Investors. It's a word. Howard likes words."),
  (ELE, "cold", "Then ask him one for me. Ask him which hotels."))
S("dlg.m20_meeting", "M20 o3. Lisle's conference room. Augie, Villalba, Wurtz in a borrowed suit, Nick. Lisle at the head.",
  (LIS, "soft", "Gentlemen. Our arrangement is simple. Nobody touches cash. Everything is a fee."),
  (AUG, "gruff", "Surcharge comes in, your cut goes out. Same as always. What's new?"),
  (LIS, "soft", "What's new is that it's legal. Nicholas's name is on every hotel. Very clean."),
  (N, "startled", "Every hotel?"),
  (WUR, "amused", "The Commission was weather. Weather passes. Paperwork's climate. Right, counselor?"),
  (LIS, "soft", "Notwithstanding the lieutenant's metaphors. Yes. Every hotel."),
  {"id": "l6b", "speaker": LIS, "emotion": "soft", "text": "And two theaters on Forty-Second. They pay best. We don't discuss what's playing."},
  L("l7", LIS, "soft", "And your fee, Nicholas. Six thousand. For the use of the name."))
S("dlg.m20_washroom", "M20 gated stealth variant (o4s/o5s bluff). Nick, caught in Lisle's corridor. The choice decides resolveBluff(ok): 'washroom' or 'Marjorie' pass; 'wandering' fails.",
  ("npc.office_lunch_crowd", "suspicious", "Mr. Varelas? The meeting's that way. Can I help you find something?"),
  C(ch("The washroom. This building is a maze.", "l_wash", bluffOk=True),
    ch("Marjorie asked me to fetch a file.", "l_mar", bluffOk=True),
    ch("Just stretching my legs.", "l_leg", bluffOk=False)),
  L("l_wash", N, "sheepish", "A man my age, these meetings. You understand.", goto="l_end"),
  L("l_mar", N, "smooth", "Miss Kell. The Kastoria file. She said the gray cabinet.", goto="l_end"),
  L("l_leg", N, "unconvincing", "My doctor says walk. So I walk. Into offices. Ha."),
  L("l_leg2", "npc.office_lunch_crowd", "cold", "I'll walk you back, Mr. Varelas. All the way back.", goto="l_end2"),
  L("l_end", "npc.office_lunch_crowd", "relenting", "Second door on the left. Don't be long, they're voting."),
  L("l_end2", N, "inner", "No photographs today. Lisle will remember this corridor."))
S("dlg.m20_marjorie", "M20 o4. After the meeting. Marjorie leaves the ledger open on her desk and goes to get coffee. She looks back once.",
  (N, "inner", "My name. My name. My name. Howard writes a beautiful hand."),
  (N, "inner", "And the first page. October 1971. 'Consideration, case 71-4402. C.M.'"),
  (MAR, "flat", "Mr. Lisle is in conference. Mr. Lisle is always in conference."),
  L("l3b", MAR, "flat", "I put his letters in that mail chute every day at five. I watch them fall."),
  (MAR, "low", "I typed every word of it, Mr. Varelas. Nobody ever asks the typist."),
  (N, "quiet", "Miss Kell. I'm asking."),
  (MAR, "low", "Carbons. Nothing in this office happens only once. Good afternoon."))
S("dlg.m20_waiter", "M20 o5a. The Iron Gate, after lunch alone. The waiter takes the plate and brings no bill. (Plants Lisle's 7:15 dinner for M21.)",
  ("npc.chop_house_waiter", "polite", "No check, Mr. Varelas. It goes on your account, same as Mr. Lisle's dinners."),
  (N, "puzzled", "I don't have an account here."),
  ("npc.chop_house_waiter", "polite", "Since March, sir. Seven-fifteen, every night. He never takes dessert."),
  (N, "dry", "So I own his hotels and I buy his steak. Bring him a dessert. On me. It's all on me."))
S("dlg.m20_eleni_call", "M20 o6. A street phone booth, after the tail is lost. Nick on the payphone.",
  L("l0a", N, "low", "Eleni. I've been buying Howard's steaks since March. I just had one too."),
  L("l0b", ELE, "dry", "Steak, Nikos? It's the first day of the fast."),
  (N, "low", "Eleni. In Kastoria we say a signature is a small fence. I signed a whole city."),
  (ELE, "dry", "Of course you did, Nikos. You sign. That's what you're for."),
  (N, "low", "What do I do?"),
  (ELE, "cold", "Read, for once. Then decide what kind of man owns a building with people in it."))
# ---------------- M21 Carbon Copy
S("dlg.m21_plan", "M21 o1. Corwin lobby table. Bernard with a stopwatch and a floor plan he drew from memory.",
  L("l0", BER, "grave", "A switch killed Mr. Hollis. A signature threw the switch. Signatures are filed."),
  (BER, "precise", "Mr. Lisle dines at seven-fifteen. He returns for his briefcase at nine-forty. Always."),
  (BER, "dry", "That gives us two hours and twenty-five minutes. Comma. Then disaster. Period."),
  (T, "flat", "And if he doesn't go to dinner?"),
  (BER, "dry", "Then someone must take him to dinner. Someone he can't refuse."),
  (T, "quiet", "Varelas."),
  L("l6", BER, "dry", "The man whose name is on our eviction. You'd ask him?"),
  L("l7", T, "flat", "I asked. He said he'd like to know what he signed. Carl's last envelope pays the cab."))
S("dlg.m21_marjorie", "M21 o3 (wire branch). Lisle's building lobby. Marjorie Kell, coat on, keys in hand.",
  (MAR, "low", "Mr. Arce. Miss Calloway said you'd come. Nobody asks the typist. She asked."),
  (MAR, "low", "Office key. Cabinet key. Put everything back exactly. He measures the gaps."),
  (MAR, "low", "And take these. My carbons. Fifteen years. In a laundry bag. Don't ask why laundry.",
   {"setFlags": ["flag.have_marjorie_carbons"]}),
  (T, "grateful", "Why help, Miss Kell?"),
  (MAR, "flat", "He never set up my pension. People forget the people who type."))
S("dlg.m21_delroy", "M21 o3b (burned branch). Delroy's cab idling on W 37th.",
  (DEL, "easy", "Night man's a drinker. Nine-oh-five he goes to the deli for 'coffee.' Twenty minutes."),
  (DEL, "easy", "Freight stairs come out on Thirty-Sixth. I'll be here. Meter off."),
  (T, "warm", "How do you know his habits?"),
  (DEL, "wry", "I drive Lisle weekends. I wait out front a lot. Man tips like a tax collector."))
S("dlg.m21_dinner", "M21 o5. (Nick.) The Iron Gate. Lisle checks his watch. Nick orders another course.",
  (N, "charming", "Howard, sit. The cheesecake here is a legal document. Binding."),
  (LIS, "soft", "Nicholas, I have a briefcase waiting. And principles about dessert."),
  (N, "charming", "Principles. Let me tell you about my first shop. Under a table. Nineteen forty-nine…"),
  (LIS, "patient", "You've told me. Twice."),
  (N, "charming", "Then I'll tell it better. Waiter! Two coffees. Greek. It takes a long time."),
  L("l6", LIS, "patient", "August's fee, Nicholas. Fifteen hundred. Now may I stand?"),
  L("l7", N, "charming", "With this? Now I'm buying. Waiter! The cheesecake!"))
S("dlg.m21_copy", "M21 o8 (wire branch). Lisle's office in lamplight. The ledger on a photocopier in the hall.",
  (T, "inner", "Forty pages. The machine is slow. They can hear every page in Jersey."),
  (T, "inner", "First page. October, seventy-one. 'C.M.' …The radio was on. I remember the song."),
  (T, "inner", "Back in the cabinet, exactly. He measures the gaps. Marjorie said so."),
  (T, "inner", "Calloway's wire is hot under my shirt. Everybody sweats."))
S("dlg.m21_steal", "M21 o8b (burned branch). Lisle's office, lamplight. Teddy lifts the whole ledger.",
  (T, "inner", "No copies. No wire. Just the book. He'll know by morning."),
  (T, "inner", "First page. October, seventy-one. 'C.M.' …The radio was on. I remember the song."),
  (T, "inner", "Whoever holds this owns the Tenderloin. Tonight that's me."))
S("dlg.m21_bernard", "M21 o10. Corwin lobby, midnight. Bernard reads with a magnifying glass. Hollis's radio plays softly.",
  (BER, "precise", "Notwithstanding. Heretofore. Consideration. It's him. Every page is his voice."),
  {"id": "l1b", "speaker": BER, "emotion": "dry", "text": "Twenty hotels. Two theaters. One massage parlor. He filed it under Health."},
  (BER, "grave", "Ours is page nine, Mr. Arce. Mrs. Pruitt is a 'unit'."),
  (ODE, "steady", "Then we're not a unit. We're a page. Pages can be read in court."),
  (T, "quiet", "And the first page is Carl's. And mine. I was in the car."))

for s in SCRIPTS:
    (OUT / f"{s['id'].split('.', 1)[1]}.json").write_text(json.dumps(s, ensure_ascii=False, indent=2) + "\n")
print(len(SCRIPTS), "scripts,", sum(len([l for l in s['lines'] if 'text' in l]) for s in SCRIPTS), "lines")
