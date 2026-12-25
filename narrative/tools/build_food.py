#!/usr/bin/env python3
"""Food (oversight, 24 Dec; plan in narrative/FOOD.md): eight side stories, the dish worth crossing town for in each district, the
people who send the player there, the place to sit, regulars, daily specials and short reviews.
Writes content/food.json, content/side/<story>.json and content/dialogue/{side_<story>_N,food_tip_*,food_talk_*}.json.
  build_food.py          build        build_food.py --check  nothing out of date, every line and place in bounds
The player never has to eat. Prices are estimates unless a source is named."""
import json, sys
from pathlib import Path
C = Path(__file__).resolve().parents[2] / "content"
T = "char.teddy_arce"
ART, PEL, NOH, TAK, DUN = "char.artie_quill", "char.franklin_pell", "char.noh_bok_soon", "char.takis_lekas", "char.walter_dunphy"
MIS, JUN, CAR, ODE, INE = (f"char.{x}" for x in ("mi_sook_baek", "jung_ho_baek", "carmen_arce", "odessa_pruitt", "inez_rivera"))
ABE, TAC, FEL = "char.abe_melnick", "char.royce_tackett", "char.sam_feld"
FER, RAM, IRM, MAN = "char.fermin_lau", "char.ramon_achon", "char.irma_voss", "char.manny_soto"
DWA, EAR = "char.dwayne_little", "char.earl_poole"
CUT, HAT = "npc.garment_cutter", "npc.milliner"
CAB, GRO = "npc.cab_driver", "npc.hk_market"
FILES = {}


def talk(sid, ctx, *rows, **extra):
    lines, n = [], 0
    for r in rows:
        if isinstance(r, dict): lines.append(r); continue
        if len(r) == 4: i, s, e, t = r
        else: n += 1; i = f"l{n}"; s, e, t = r
        x = {"id": i, "speaker": s, "emotion": e, "text": t}
        lines.append(x)
    FILES[C / "dialogue" / f"{sid}.json"] = {"id": f"dlg.{sid}", "context": ctx, **extra, "lines": lines}


def dl(i, text, n, story, place): return {"id": i, "type": "dialogue", "text": text, "script": f"dlg.side_{story}_{n}", "place": place}
def go(i, text, to, radius=20): return {"id": i, "type": "goto", "text": text, "to": to, "radius": radius}


def side(key, title, leads, acts, objectives, start, where, reward, money, mins, rank, twist, mobile, systems, requires=None, checkpoints=()):
    d = {"id": f"mission.side_{key}", "kind": "side", "title": title, "number": None, "leads": leads, "acts": acts}
    if leads != ["any"]: d["playAs"] = leads[0]
    if requires: d["requires"] = requires
    d.update(objectives=objectives, fail=[], checkpoints=list(checkpoints), rewards={"text": reward, "money": money, "payNote": reward}, where=where,
             systems=systems, mobile=mobile, rank=rank, slice=False, twist=twist, durationMin=mins, heat=0, discoveryNotify="toast", start=start)
    FILES[C / "side" / f"{key}.json"] = d


# ---------------- 1. The Last Pan Roast (Oyster Room; the real room shut on 31 July 1974 at 4 p.m., "with little notice")
OY = "interior.grand_central_lower"
talk("side_last_pan_roast_1", "The Concourse Oyster Room, end of July. Artie Quill wipes an empty counter under a fresh paper sign.",
     (ART, "flat", "They hung the sign this week. The thirty-first, four o'clock, and that's that."),
     (ART, "warm", "Thirty-one years. One man, every Wednesday. Pan roast, end stool. Mr. Pell."),
     (ART, "worried", "He quit coming in March. Didn't say why. I hear he sits in Bryant Park now."),
     (ART, "low", "Tell him it's the last one. Tell him the stool's still his."))
talk("side_last_pan_roast_2", "Bryant Park. Franklin Pell on a bench, a tie, polished shoes, a folded newspaper.",
     (PEL, "wry", "Artie sent you. He would."),
     (PEL, "plain", "I punched tickets for the railroad for forty years. Then the railroad went broke."),
     (PEL, "quiet", "I can't pay for a pan roast now. And a man doesn't sit there and order water."),
     (PEL, "softening", "The last one? …Is my tie straight?"))
talk("side_last_pan_roast_3", "The Oyster Room. Mr. Pell on the end stool. Artie lights the last burner.",
     (PEL, "formal", "Artie. What do I owe you?"),
     (ART, "careful", "What did you pay the first time?"),
     (PEL, "remembering", "Ninety cents. Nineteen forty-three."),
     (ART, "firm", "Then it's ninety cents."),
     (PEL, "quiet", "It's good, Artie."),
     (ART, "quiet", "It was always good. Eat. Nobody gets up till four."))
side("last_pan_roast", "The Last Pan Roast", ["any"], [1, 2],
     [dl("o1", "Talk to Artie, the Oyster Room counter", 1, "last_pan_roast", OY),
      go("o2", "Find Mr. Pell in Bryant Park", "loc.bryant_park", 25),
      dl("o3", "Talk to Mr. Pell on his bench", 2, "last_pan_roast", "loc.bryant_park"),
      go("o4", "Back to the Oyster Room, Grand Central", OY, 12),
      dl("o5", "See Mr. Pell to his stool", 3, "last_pan_roast", OY)],
     {"type": "talk", "at": OY, "who": ART}, "The Oyster Room, Grand Central lower level", "A seat at the counter until it closes. No money.", 0, 12, 58,
     "Mr. Pell didn't stop liking the food. He stopped being able to pay, and was too proud to say so. Artie charges him the 1943 price.",
     "Walk or drive; nothing to aim at. The date is the only clock.", ["calendar", "dialogue"],
     {"dateRange": ["1974-07-24", "1974-07-31"], "timeWindow": ["11:00", "16:00"]}, ["o2"])

# ---------------- 2. Buckwheat (Hanyang House; the one that hurts)
HY = "interior.hanyang_house"
talk("side_buckwheat_1", "Hanyang House, the kitchen door. Mrs. Noh, flour to the elbows, a pot of broth cooling in ice.",
     (NOH, "brisk", "You. You walk all over this city. Where is there buckwheat?"),
     (NOH, "scornful", "Cold noodles need buckwheat. Here they sell me spaghetti."),
     (NOH, "plain", "My mother made them, in Pyongyang. I left in December, 1950. I said, back in spring."),
     (NOH, "brisk", "Dark flour. If it's white, it's a lie."))
talk("side_buckwheat_2", "W 39th St & 9th Ave. A grocer among barrels and sacks.",
     (GRO, "amused", "Buckwheat? That's kasha. My mother raised six of us on kasha."),
     (GRO, "doubtful", "For noodles? Cold? In soup? …In this heat, that's not crazy."),
     (GRO, "warm", "Two pounds, dark. No charge. Tell her my mother came from Minsk. She'll understand."))
talk("side_buckwheat_3", "Hanyang House. Three bowls with ice in the broth. Mi-sook Baek at the table, Mrs. Noh standing.",
     (NOH, "firm", "Sit. A little vinegar. Not like that. Like this."),
     (MIS, "low", "She's been three years in this kitchen. I've never seen her taste her own food."),
     (NOH, "still", "Yes."),
     (NOH, "quiet", "No. It was colder there. We ate it in winter, on the warm floor, with the door open."),
     (MIS, "gentle", "Sit with us, Mrs. Noh."),
     (NOH, "quiet", "Later. There are four more tables."))
side("buckwheat", "Buckwheat", ["any"], [1, 2, 3],
     [dl("o1", "Talk to Mrs. Noh, Hanyang House", 1, "buckwheat", HY),
      go("o2", "Try the grocer, 39th & Ninth", "W 39th St & 9th Ave"),
      dl("o3", "Ask the grocer for buckwheat", 2, "buckwheat", "W 39th St & 9th Ave"),
      {"id": "o4", "type": "deliver", "text": "Flour to Hanyang House, W 32nd St", "item": "item.buckwheat_flour", "to": HY, "radius": 8},
      dl("o5", "Taste it with Mrs. Noh", 3, "buckwheat", HY)],
     {"type": "talk", "at": HY, "who": NOH}, "Hanyang House, W 32nd St", "Cold noodles at Hanyang House from now on. No money.", 0, 12, 56,
     "The noodles come out right and it doesn't help. She was going home in the spring of 1951. Nobody says so.",
     "No timers; carrying never drops the bag.", ["carrying", "dialogue"], {"timeWindow": ["11:00", "22:00"]}, ["o2"])

# ---------------- 4. The Pot (after the wake in M19)
talk("side_the_pot_1", "Carmen's kitchen, Penn South. An empty place on the stove.",
     (CAR, "accusing", "Mijo. My caldero. I took it to the wake and it never came home."),
     (T, "patient", "It's a pot, Ma."),
     (CAR, "firm", "It came from Mayagüez on my lap. In an airplane. Find it."))
talk("side_the_pot_2", "The Corwin lobby. Mrs. Pruitt in her chair, Inez Rivera on the stairs with a bag of piecework.",
     (ODE, "helpful", "The rice pot? I scrubbed it and gave it to Inez, for her mother's soup."),
     (T, "alarmed", "You scrubbed it?"),
     (ODE, "alarmed", "With steel wool, Mr. Arce. Why? What did I do?"),
     (INE, "wincing", "Mama cried. Then she cooked in it for four days. The whole fourth floor ate."),
     (INE, "sheepish", "Then Mrs. Baek brought me sewing, and saw it. She asked so nicely."))
talk("side_the_pot_3", "Seoul Star Imports, the shop door. Behind them a hot plate among the wig stands, and the pot.",
     (JUN, "amused", "She heard your voice and hid it under a wig."),
     (MIS, "dignified", "It makes the best crust. Bottom of the rice, hot water on it. That's for family."),
     (T, "surprised", "My mother calls it pegao. We used to fight over it."),
     (MIS, "stern", "Fight? You share it."),
     (JUN, "dry", "We also fight."),
     (MIS, "sincere", "Take it to her. Tell her I know what I'm giving back."))
talk("side_the_pot_4", "Carmen's kitchen. The pot back on its burner. She runs a thumb around the inside.",
     (CAR, "suspicious", "Somebody scrubbed it. And somebody fixed it after. Who?"),
     (T, "warm", "A lady on Twenty-Ninth. She says the crust is for family. And you share it."),
     (CAR, "interested", "She said that? Bring her Sunday. With her own spoon."))
side("the_pot", "The Pot", [T], [2, 3],
     [dl("o1", "Talk to Ma in her kitchen, Penn South", 1, "the_pot", "interior.carmen_apartment"),
      go("o1b", "The pot was last at the Corwin, W 31st", "interior.corwin_lobby", 12),
      dl("o2", "Ask Mrs. Pruitt about the pot", 2, "the_pot", "interior.corwin_lobby"),
      go("o2b", "The Baeks' shop, W 29th St", "loc.baek_wholesale", 15),
      dl("o3", "Ask Mrs. Baek about the pot", 3, "the_pot", "loc.baek_wholesale"),
      {"id": "o4", "type": "deliver", "text": "Take the pot home to Ma, Penn South", "item": "item.rice_pot", "to": "interior.carmen_apartment", "radius": 8},
      dl("o5", "Give Ma her pot back", 4, "the_pot", "interior.carmen_apartment")],
     {"type": "talk", "at": "interior.carmen_apartment", "who": CAR}, "Penn South, the Corwin and W 29th St", "A place at Ma's table. No money.", 0, 15, 57,
     "Three kitchens each did something to the pot. Carmen and Mrs. Baek have never met and prize the same burnt spoonful.",
     "No timers; carrying never drops the pot.", ["carrying", "dialogue"],
     {"missionsDone": ["mission.rewiring"], "timeWindow": ["09:00", "19:00"]}, ["o2"])

# ---------------- 6. Night Owl Special (Penny Lantern; the terrible one)
PL, UP = "W 23rd St & 9th Ave", "W 26th St & 9th Ave"
talk("side_night_owl_special_1", "The Penny Lantern, past midnight. Takis Lekas at the grill. A cab driver over a gray plate.",
     (TAK, "weary", "Night owl special, till four. Don't ask what's in it. I stopped asking."),
     (TAK, "low", "A man comes from the Health Department. Fifty a week, or I go on the list."),
     (CAB, "dry", "There's a list? I thought this was the list."),
     (TAK, "tense", "He's always on time. That's him."))
talk("side_night_owl_special_2", "The Penny Lantern. Walter Dunphy, a clipboard, a hat a size too big.",
     (DUN, "official", "Evening. What's that color? Is that a color?"),
     (DUN, "official", "Fifty dollars, and on paper it's the cleanest kitchen in the city."),
     {"id": "c1", "choices": [{"text": "Ask to see his badge.", "goto": "l_badge"}, {"text": "Offer him the special.", "goto": "l_eat"}]},
     {"id": "l_badge", "speaker": DUN, "emotion": "caught", "text": "My badge? It's being cleaned. I'll come back.", "goto": "l_end"},
     {"id": "l_eat", "speaker": DUN, "emotion": "afraid", "text": "You want me to eat that? …I'll come back.", "goto": "l_end"},
     {"id": "l_end", "speaker": CAB, "emotion": "dry", "text": "What kind of inspector goes home on foot?"})
talk("side_night_owl_special_3", "W 26th St & 9th Ave. Dunphy under a street light, the hat in his hands.",
     (DUN, "deflated", "All right. I sold aprons. They let me go in May."),
     (DUN, "ashamed", "He fed me a whole month on credit. That's how I know about the kitchen."),
     (DUN, "quiet", "Here's his money. Tell him the eggs are all right. The eggs were always all right."))
talk("side_night_owl_special_4", "The Penny Lantern. The envelope on the counter.",
     (TAK, "outraged", "Aprons? I painted the kitchen for that man!"),
     (CAB, "fond", "It was gray. Now it's a newer gray."),
     (TAK, "resolved", "Tomorrow I clean the grill."),
     (CAB, "alarmed", "Don't touch that grill. That's where the flavor is."))
side("night_owl_special", "Night Owl Special", ["any"], [1, 2, 3],
     [dl("o1", "Talk to Takis, the Penny Lantern", 1, "night_owl_special", PL),
      dl("o2", "Meet the inspector, the Penny Lantern", 2, "night_owl_special", PL),
      {"id": "o3", "type": "follow", "text": "Follow the inspector up Ninth Avenue", "target": DUN, "keepWithinM": 60, "to": UP},
      dl("o4", "Talk to the inspector, 26th & Ninth", 3, "night_owl_special", UP),
      go("o5", "Back to the Penny Lantern, 23rd & 9th", PL),
      dl("o6", "Give Takis his money back", 4, "night_owl_special", PL)],
     {"type": "talk", "at": PL, "who": TAK}, "The Penny Lantern, W 23rd St & 9th Ave", "Free eggs at the Penny Lantern. The special is also free.", 20, 12, 59,
     "The inspector is a fake and the food really is that bad. He knows the kitchen because Takis fed him when he was broke.",
     "A slow follow on foot; losing him only starts it again.", ["follow", "dialogue choice"], {"timeWindow": ["00:00", "05:00"]}, ["o3"])

# ---------------- 5. Mayonnaise (Zelnick's; before Feld leaves in M19)
ZE, FL = "W 38th St & 7th Ave", "interior.feld_loft"
talk("side_mayonnaise_1", "The sidewalk outside Zelnick's, lunch hour. Sam Feld with his hat in both hands.",
     (FEL, "panicked", "Four hundred dresses are sitting in there, and he asked for mayonnaise."),
     (FEL, "horrified", "On pastrami. On white bread. Abe put the pencil back behind his ear."),
     (FEL, "pleading", "I've eaten there thirty years, I can't go in. You talk to them."))
talk("side_mayonnaise_2", "Zelnick's open front. Abe Melnick, arms folded. Royce Tackett at the first table, no plate.",
     (ABE, "grave", "Forty-one years. Bankers, boxers, one bishop. Nobody needed mayonnaise."),
     (TAC, "polite", "In Dallas a man gets what he orders."),
     (ABE, "curious", "And what does he order?"),
     {"id": "c1", "choices": [{"text": "Ask Abe to bend, just once.", "goto": "l_bend"}, {"text": "Ask Tackett for one bite.", "goto": "l_bite"}, {"text": "Swap the plates.", "goto": "l_swap"}]},
     {"id": "l_bend", "speaker": ABE, "emotion": "generous", "text": "For you, I'll bring it. On the side. On the side of another table.", "goto": "l_end"},
     {"id": "l_bite", "speaker": TAC, "emotion": "stubborn", "text": "One bite. Then I want my mayonnaise.", "goto": "l_end"},
     {"id": "l_swap", "speaker": ABE, "emotion": "dry", "text": "I saw that. I'm old, I'm not a coat rack. …Leave it.", "goto": "l_end"},
     {"id": "l_end", "speaker": TAC, "emotion": "stunned", "text": "Hold on. What is this? What did you do to this?"},
     {"id": "l_end2", "speaker": ABE, "emotion": "satisfied", "text": "Nothing. That's the secret."},
     {"id": "l_end3", "speaker": TAC, "emotion": "chewing", "text": "Give your man Feld his paper. I can't get up. I'm busy."})
talk("side_mayonnaise_3", "Feld's glass office on the ninth floor. The machines are running. He holds the order up to the light.",
     (FEL, "relieved", "Four hundred, signed. That's everybody paid into August. …Is that mustard?"),
     (FEL, "puzzled", "He added a line. Twelve pounds of pastrami, to Dallas. Every month. From me."),
     (FEL, "resigned", "What do I know about shipping meat? I'll ask Abe. He'll say no. Then he'll wrap it."))
side("mayonnaise", "Mayonnaise", ["any"], [1, 2],
     [dl("o1", "Talk to Sam Feld outside Zelnick's", 1, "mayonnaise", ZE),
      dl("o2", "Settle it at the table, Zelnick's", 2, "mayonnaise", ZE),
      {"id": "o3", "type": "deliver", "text": "Take the order up to Feld, W 37th St", "item": "item.dress_order", "to": FL, "radius": 8},
      dl("o4", "Give Feld his order", 3, "mayonnaise", FL)],
     {"type": "talk", "at": ZE, "who": FEL}, "Zelnick's, W 38th St & 7th Ave", "Forty dollars from Feld, and a sandwich if you never say the word.", 40, 10, 60,
     "The Texan never gets his mayonnaise and never mentions it again. Feld's order now includes twelve pounds of pastrami a month.",
     "No timers; carrying never drops the paper.", ["dialogue choice", "carrying"],
     {"notFlags": ["flag.feld_left"], "timeWindow": ["12:00", "15:00"]}, ["o2"])

# ---------------- 3. Two Sides to the Menu (La Perla de Canton)
LP, PR = "W 25th St & 8th Ave", "W 27th St & 7th Ave"
talk("side_two_sides_1", "The sidewalk by La Perla's open window. Manny Soto, low. Behind him two old cooks back to back at one grill.",
     (MAN, "low", "Thirty years at one grill, since Havana. A week now, and not a word."),
     (MAN, "sighing", "New menus. The printer asked which side the fried rice goes on. That's all she did."),
     (MAN, "apologetic", "They want me to be the umpire. I eat here. You do it."))
talk("side_two_sides_2", "La Perla's counter. Fermín Lau left, Ramón Achón right. Each talks as if the other weren't there.",
     (FER, "firm", "It's made in a wok. It goes on the Chinese side. Tell him."),
     (RAM, "firm", "There's ham in it, and plantains next to it. My mother's, from Zanja Street. Tell him."),
     (FER, "sharp", "His mother learned it from my uncle."),
     (RAM, "sharp", "His uncle burned it."),
     (MAN, "tired", "The printer's on Twenty-Seventh. She stops the press at six. Tell her something."))
talk("side_two_sides_3", "Voss Printing, a shop door on W 27th St. Irma Voss, ink on her glasses, the press running behind her.",
     (IRM, "brisk", "The fried rice people. Left, right or out the window?"),
     {"id": "c1", "choices": [{"text": "Put it on the Cuban side.", "goto": "l_left"}, {"text": "Put it on the Chinese side.", "goto": "l_right"}, {"text": "Put it across the middle.", "goto": "l_mid"}]},
     {"id": "l_left", "speaker": IRM, "emotion": "dry", "text": "Left. One of them will never forgive you. Sign here.", "goto": "l_end"},
     {"id": "l_right", "speaker": IRM, "emotion": "dry", "text": "Right. One of them will never forgive you. Sign here.", "goto": "l_end"},
     {"id": "l_mid", "speaker": IRM, "emotion": "dry", "text": "The middle. So neither will forgive you. Sign here.", "goto": "l_end"},
     {"id": "l_end", "speaker": IRM, "emotion": "proud", "text": "Two hundred menus. Thirty years, and I've never misspelled a word."})
talk("side_two_sides_4", "La Perla's counter. The two cooks bend over one menu, heads together.",
     (FER, "reading", "It says fired rice."),
     (RAM, "outraged", "Fired? Who fired it? It's the best thing we make!"),
     (FER, "quiet", "The best thing, you said."),
     (RAM, "caught", "…I said it to the menu."),
     (MAN, "relieved", "Two hundred of them. And not one of you looks which side it's on."),
     (FER, "warm", "Sit. Fired rice. On the house."))
side("two_sides", "Two Sides to the Menu", ["any"], [1, 2, 3],
     [dl("o1", "Talk to Manny Soto by the lunch window", 1, "two_sides", LP),
      dl("o2", "Hear both cooks at La Perla", 2, "two_sides", LP),
      go("o3", "Find the printer, W 27th & 7th", PR),
      dl("o4", "Tell the printer which side", 3, "two_sides", PR),
      {"id": "o5", "type": "deliver", "text": "Take the menus to La Perla, 25th & 8th", "item": "item.menus", "to": LP, "radius": 12},
      dl("o6", "Show the cooks their menus", 4, "two_sides", LP)],
     {"type": "talk", "at": LP, "who": MAN}, "La Perla de Cantón, W 25th St & 8th Ave", "A stool at La Perla. The fried rice is always on the house.", 0, 12, 61,
     "The verdict never matters. The printer misspells it as 'fired rice', and the two are friends again because somebody insulted their rice.",
     "No timers; carrying never drops the menus.", ["dialogue choice", "carrying"], {"timeWindow": ["15:30", "18:00"]}, ["o2"])

# ---------------- 7. Eleven Minutes (the Garment District's lunch)
DW, CU, HT = "W 37th St & 7th Ave", "W 36th St & 8th Ave", "W 38th St & 8th Ave"
talk("side_eleven_minutes_1", "The curb on Seventh Avenue, noon. Dwayne Little beside a dress rack hung with paper bags instead of dresses.",
     (DWA, "fast", "Fourteen lunches. The machines stop at noon, and eleven minutes later they start."),
     (DWA, "calculating", "Eleven minutes, three lofts. I can make two. Then somebody sews hungry."),
     (DWA, "grinning", "Cutters on Thirty-Sixth, hats on Thirty-Eighth. Go by the grease, not the names."))
talk("side_eleven_minutes_2", "The freight door of a hat loft, W 38th St. A milliner with pins in her collar and an open bag.",
     (HAT, "puzzled", "This isn't my rice. This is boiled chicken. Somebody's wife loves him."),
     (HAT, "blissful", "It tastes like nothing at all. After my sister's peppers, it's a week at the beach."),
     (HAT, "practical", "Go see who's got mine. If he's crying, that's the one."))
talk("side_eleven_minutes_3", "The cutters' stairs, W 36th St. A cutter with chalk on his vest, eating fast, eyes streaming.",
     (CUT, "weeping", "Rice, little green peas, and a pepper that hates me. Look at me. I'm crying."),
     (CUT, "happy", "Thirty years, boiled chicken. Don't tell my wife."),
     (CUT, "urgent", "Tell the lady: tomorrow, same mistake."))
talk("side_eleven_minutes_4", "Seventh Avenue, ten past twelve. Dwayne on the empty rack, sketching. Above him the machines start, floor by floor.",
     (DWA, "offended", "Switched? I don't switch lunches."),
     (DWA, "thoughtful", "They both want it again? So tomorrow I switch them on purpose. Dime extra."),
     (DWA, "content", "Hear that? All three lofts. Nobody's sewing hungry."))
side("eleven_minutes", "Eleven Minutes", ["any"], [1, 2],
     [dl("o1", "Talk to Dwayne at the curb, 37th & 7th", 1, "eleven_minutes", DW),
      {"id": "o2", "type": "deliver", "text": "Lunches to the cutters, 36th & 8th", "item": "item.lunch_bags", "to": CU, "radius": 12, "softTimerS": 240},
      {"id": "o3", "type": "deliver", "text": "Lunches to the hat loft, 38th & 8th", "item": "item.lunch_bags", "to": HT, "radius": 12, "softTimerS": 240},
      dl("o4", "Ask the hat maker what's wrong", 2, "eleven_minutes", HT),
      go("o5", "Find the switched lunch, 36th & 8th", CU),
      dl("o6", "Talk to the crying cutter", 3, "eleven_minutes", CU),
      go("o7", "Back to Dwayne, 37th & 7th", DW),
      dl("o8", "Tell Dwayne about the mix-up", 4, "eleven_minutes", DW)],
     {"type": "talk", "at": DW, "who": DWA}, "Seventh Avenue, the Garment District", "Fifteen dollars and whatever's left on the rack.", 15, 10, 62,
     "Two lunches are switched and both people want the mistake again tomorrow.",
     "The clock is soft: late lunches cost nothing but a remark. Carrying never drops the bags.", ["carrying", "dialogue"],
     {"notFlags": ["flag.feld_left"], "timeWindow": ["11:30", "12:30"]}, ["o3"])

# ---------------- 8. Red Rice (the Corwin; no right answer)
CO, PO = "interior.corwin_lobby", "loc.poole_shine"
talk("side_red_rice_1", "The Corwin lobby, evening. Mrs. Pruitt in her chair, a covered pot on the desk where the register should be.",
     (ODE, "proud", "Red rice. Bacon, onion, tomato, and then you leave it alone. That's Savannah."),
     (ODE, "offended", "Mr. Poole on Forty-Second says we put sugar in it. Sugar!"),
     (ODE, "decided", "Go and get him. And his pot. He'll know what for."))
talk("side_red_rice_2", "Earl's shoeshine stand, 42nd & Seventh. Earl Poole folding his cloths for the night, a pot in a towel on the chair.",
     (EAR, "amused", "She wants to settle it? That woman never settled a thing. She wins."),
     (EAR, "lofty", "Charleston rice stands up by itself. Savannah rice lies down."),
     (EAR, "sly", "How'd I have it ready? I've been bringing it every night since Sunday. You carry."))
talk("side_red_rice_3", "The Corwin lobby. Two pots, two spoons. The radio is off. Even the elevator is quiet.",
     (ODE, "formal", "Two spoons. No names on the pots. We'll know."),
     (EAR, "mild", "Take your time. It's only my mother."),
     {"id": "c1", "choices": [{"text": "Mrs. Pruitt's.", "goto": "l_ode"}, {"text": "Mr. Poole's.", "goto": "l_ear"}, {"text": "I'd need another plate of each.", "goto": "l_more"}]},
     {"id": "l_ode", "speaker": EAR, "emotion": "wounded", "text": "I'll remember that. Every shoe I shine for you, I'll remember that.", "goto": "l_end"},
     {"id": "l_ear", "speaker": ODE, "emotion": "icy", "text": "Well. Some people were raised on wet rice, and it isn't their fault.", "goto": "l_end"},
     {"id": "l_more", "speaker": ODE, "emotion": "warm", "text": "That's not a verdict. That's an appetite. Sit down.", "goto": "l_end"},
     {"id": "l_end", "speaker": EAR, "emotion": "tasting", "text": "Odessa. There's sugar in this."},
     {"id": "l_end2", "speaker": ODE, "emotion": "caught", "text": "A pinch. My mother did it. …Is there sugar in yours?"},
     {"id": "l_end3", "speaker": EAR, "emotion": "low", "text": "A pinch. Don't you tell a soul on Forty-Second."})
side("red_rice", "Red Rice", ["any"], [1, 2, 3],
     [dl("o1", "Talk to Mrs. Pruitt in the Corwin lobby", 1, "red_rice", CO),
      go("o2", "Earl Poole's stand, 42nd & Seventh", PO, 12),
      dl("o3", "Talk to Earl Poole at his stand", 2, "red_rice", PO),
      {"id": "o4", "type": "deliver", "text": "Carry Earl's pot to the Corwin, W 31st", "item": "item.red_rice", "to": CO, "radius": 8},
      dl("o5", "Judge the rice in the Corwin lobby", 3, "red_rice", CO)],
     {"type": "talk", "at": CO, "who": ODE}, "The Corwin, W 31st St, and 42nd & Seventh", "Supper at the Corwin, two kinds. No money.", 0, 12, 63,
     "Savannah and Charleston each accuse the other of sugar. Both use a pinch, and both are ashamed of it.",
     "No timers; carrying never drops the pot.", ["dialogue choice", "carrying"],
     {"missionsDone": ["mission.dusk_on_broadway"], "timeWindow": ["18:00", "22:00"]}, ["o3"])

# ---------------- worth crossing town for: one proud dish per district (id, district, dish, place, where, price, hours, why; tip lines)
ANY = ["00:00", "24:00"]
WORTH = [
 ("perla", "Chelsea", "Ropa vieja with fried rice", "La Perla de Cantón", "W 25th St & 8th Ave", "$1.95", ["11:00", "23:00"],
  "Havana on the left of the menu, Canton on the right. He cooks both in one pan and won't discuss it.",
  "npc.garment_cutter", "W 37th St & 7th Ave", "Twenty-Fifth and Eighth. Ropa vieja and fried rice, one plate.", "Is it Cuban or Chinese?", "It's two o'clock and I'm still thinking about it. That's what it is."),
 ("pretzel", "Madison Square", "The first pretzel of the morning", "Peppy's cart", "W 23rd St & Broadway", "25¢", ["09:00", "10:30"],
  "Before ten they are still soft. After that they are for the pigeons.",
  "npc.office_lunch_crowd", "W 34th St & 6th Ave", "You want a pretzel, you go to Madison Square at nine.", "They've got pretzels here.", "Those are doorstops."),
 ("spinach_pie", "The Fur District", "Spinach pie, Thursdays only", "Kafeneio Kastoria", "W 29th St & 8th Ave", "60¢", ["10:00", "14:00"],
  "Somebody's mother makes one tray. When it's gone, the men go back to playing cards.",
  "npc.fur_worker", "W 30th St & 7th Ave", "Thursday. The spinach pie. Be there by noon.", "And Friday?", "Friday you hear about it from the people who came Thursday."),
 ("cold_noodles", "W 32nd Street", "Cold noodles in iced broth", "Hanyang House", "W 32nd St & Broadway", "$2.25", ["11:30", "22:00"],
  "Mrs. Noh makes twenty bowls a day in the heat. She counts them.",
  "npc.importer", "W 29th St & Broadway", "In this heat? Hanyang House. Noodles with ice in the soup.", "Ice. In soup.", "Go once. Then come and apologize to me."),
 ("pastrami", "The Garment District", "Pastrami on rye, cut by hand", "Zelnick's", "W 38th St & 7th Ave", "$1.85", ["10:00", "20:00"],
  "No mayonnaise. There is a sign. The sign is polite; the waiter isn't.",
  "npc.gc_commuter", "E 42nd St & Vanderbilt Ave", "Zelnick's, on Thirty-Eighth. The pastrami. Don't ask for it lean.", "Why, what happens?", "Nothing happens. He just looks at you."),
 ("coconut_cake", "Herald Square", "Coconut cake at the lunch counter", "Mercy's", "W 34th St & Broadway", "55¢", ["11:00", "17:30"],
  "Five layers. Shoppers come in for gloves and leave with cake on their gloves.",
  "npc.penn_south_neighbor", "W 26th St & 8th Ave", "Mercy's has a coconut cake. Right there at the lunch counter.", "I thought you went for shoes.", "I came home with cake. I regret the shoes."),
 ("sausage", "Ninth Avenue", "Sausage and peppers on a roll", "The pork store", "W 40th St & 9th Ave", "90¢", ["11:00", "16:00"],
  "He makes the sausage in the back and the argument in the front. Fennel, he says. Always fennel.",
  "npc.truck_driver", "W 38th St & 9th Ave", "Pork store on Fortieth. Sausage and peppers. Stand up, lean forward.", "Why lean forward?", "You'll know by the second bite."),
 ("papaya", "The Deuce", "Two franks and a papaya drink", "Mr. Lucky's Lunch", "W 41st St & 8th Ave", "95¢", ANY,
  "The franks snap. The drink is orange, and nobody has ever asked further.",
  "npc.arcade_patron", "W 42nd St & 7th Ave", "Two franks and a papaya at Mr. Lucky's. Under a dollar.", "What's papaya?", "It's what you have with the franks."),
 ("pan_roast", "Grand Central", "Oyster pan roast", "The Concourse Oyster Room", "E 42nd St & Vanderbilt Ave", "$3.50", ["11:00", "16:00"],
  "Butter, cream, a little chili, toast underneath. Gone after 31 July.",
  "npc.gc_commuter", "E 42nd St & Vanderbilt Ave", "Downstairs, the end counter. Get the pan roast while there's a downstairs.", "They're closing?", "Everything I like is closing. Eat first."),
]
for k, *_x in WORTH:
    who, at, a, b, c = _x[7:]
    talk(f"food_tip_{k}", f"{at}. Two people talk about lunch; the player can hear where it is.", (who, "certain", a), (who, "doubtful", b), (who, "certain", c), channel="ambient", priority="ambient")
TALK = [
 ("frank", "W 34th St & 7th Ave", "npc.shopper", "outraged", "Forty cents for a frank with kraut. My first apartment had less in it.", "dry", "It was cheaper, too."),
 ("soup", "W 23rd St & 9th Ave", "npc.chelsea_resident", "hopeful", "How's the soup there?", "careful", "Hot."),
 ("empty", "W 42nd St & 8th Ave", "npc.arcade_patron", "firm", "Never eat in a place that's empty.", "dry", "It's four in the morning."),
 ("pan", "W 28th St & 9th Ave", "npc.chelsea_stoop", "low", "She left him. Took the good pan.", "grave", "Then she really left him."),
 ("fork", "W 32nd St & Broadway", "npc.importer", "amused", "Somebody came in and ate a pretzel with a knife and fork.", "certain", "Connecticut."),
 ("porterhouse", "W 36th St & 7th Ave", "npc.office_lunch_crowd", "impressed", "It says porterhouse for two. He ate it alone.", "dry", "Then it's for one. The bill's for two."),
 ("diet", "W 38th St & 7th Ave", "npc.garment_cutter", "proud", "I'm on a diet. Just the half sandwich.", "dry", "That's my half."),
]
for k, at, who, e1, a, e2, b in TALK:
    talk(f"food_talk_{k}", f"{at}. Two people pass, talking about food.", (who, e1, a), (who, e2, b), channel="ambient", priority="ambient")

# ---------------- the place to sit
SIT = {
 "id": "food.perla_stool", "place": "La Perla de Cantón", "biz": "biz.perla_canton", "at": "W 25th St & 8th Ave",
 "world": {"stool": [-862.89, -159.54], "seatHeight": 0.74, "sits": "+x (east, to the counter)", "camera": "-x (west, from behind the counter over the plate to the avenue)",
           "stools": 5, "firstZ": -161.49, "spacing": 0.975, "counterTop": 1.02, "source": "claude/exteriors-chelsea-74, 288 Eighth Avenue"},
 "hours": ["11:00", "23:00"],
 "what": "Five stools on the sidewalk at an open counter window on Eighth Avenue. Ropa vieja, fried rice, a small coffee. The city goes by.",
 "how": ["The player takes a stool. The plate comes; the camera settles low behind the counter: the plate, the face, the avenue behind.",
         "Nothing starts: no goal, no call, no toast, no police interest. The clock and the traffic run on.",
         "Leaving is any movement. Staying has no limit.",
         "The plate empties by itself, slowly. Nothing is asked and nothing is pressed.",
         "It gives what a good meal gives (health), and nothing on top. No score, no collectible, no line about it."],
 "sound": "A pan, a radio in Spanish through the kitchen hatch, traffic. The cook hums and doesn't finish the tune.",
 "lines": ["Sit, sit. The avenue's free.", "No rush. The rice isn't going anywhere.", "Rain's coming. You've got the good stool."],
 "linesNote": "At most one line per sitting, the first minute only; often none. The rain line only before rain. Speaker: the cook.",
 "by": {"rain": "The awning drips; people run past and nobody at the counter moves.", "night": "The sign lights the plate red, then green.", "heat": "A fan turns on the counter; the coffee comes over ice."},
}
# ---------------- regulars (needs visits per place from Gameplay)
REG = [
 ("biz.royal_cafeteria", "The usual? Tray's already out.", "I gave you the end piece. Don't tell the line.", "We thought you moved."),
 ("biz.penny_lantern", "Eggs. I know. Everybody who comes back has the eggs.", "That's the clean fork.", "You were sick? Not from here."),
 ("biz.fifth_ave_luncheonette", "Same stool, same thing. I like that in a person.", "Extra pickle. Don't make a speech.", "I gave your stool to nobody."),
 ("biz.shamrock_rail", "What you had?", "That one's on the house. It happens twice a year.", "Look who's not dead."),
 ("biz.hanyang_house", "You again. Good. Sit there.", "This isn't on the menu. This is what we eat.", "You got thin."),
]
# ---------------- one line as the plate lands (dishes the Food team has finished, src/food/places.ts; oversight, 25 Dec)
SERVES = [  # dish, room, who says it, lines
 ("eggs", "interior.herald_lunch_counter", "the counterwoman, 50s", "Two over easy. Break them yourself, it's the best part.", "Rye toast. White's for people who've given up."),
 ("reuben", "interior.herald_lunch_counter", "the counterwoman, 50s", "Both hands. And don't wear that shirt again.", "The pickle's half-sour. So am I, till three."),
 ("tuna", "interior.herald_lunch_counter", "the counterwoman, 50s", "Tuna on rye. The pickle's for your health.", "He doesn't measure the mayonnaise. He feels it."),
 ("pie", "interior.royal_cafeteria", "the counterman, 60s", "Apple. The point's the best bite, so save it or don't.", "Coffee comes with. Fork's in the coffee. Long day."),
 ("pastrami", "biz.zelnicks", "the carver, 60s", "By hand. The machine's for ham, and we don't have ham.", "Mustard's on the table. Ask for mayonnaise and I sit down."),
 ("coffee", "interior.herald_lunch_counter", "the counterwoman, 50s", "It's fresh. That's why it's late.", "I'll fill it till you put your hand over it."),
 ("porterhouse", "interior.iron_gate", "the waiter, 60s", "Medium rare. The chef doesn't take other opinions.", "The bone is yours. Nobody here is looking."),
 ("hanyang", "interior.hanyang_house", "the owner's sister, 40s", "The small dishes are free. Finish one, another comes. That's the trap.", "Turn the meat once. Once. Talk less, watch it."),
 ("frank", "interior.penn_station_concourse", "Nadine, 50s", "Kraut's hot, mustard's hotter. Your train's on nine.", "Lean forward. Everybody forgets to lean forward."),
]
CLEARS = [  # dish, who says it, when the plate is empty, when half is left
 ("eggs", "the counterwoman, 50s", "You did the plate with the toast. Good.", "You left the yolk. That's the egg, hon."),
 ("tuna", "the counterwoman, 50s", "Even the pickle. I'll tell him.", "Wrap that? It's still lunch at four."),
 ("reuben", "the counterwoman, 50s", "Nobody finishes that. Stand up slow.", "Half's respectable. Half's what I do."),
 ("coffee", "the counterwoman, 50s", "That's the bottom of the cup. Here's another top.", "Cold? Give it. I'll start you over."),
 ("pie", "the counterman, 60s", "Clean plate. My wife should see this.", "Who hurt you? It's pie."),
 ("pastrami", "the carver, 60s", "Look at that. Not a seed left.", "I'll wrap it. You'll want it at midnight. Everybody does."),
 ("porterhouse", "the waiter, 60s", "I'll tell the chef. He'll say he knew.", "For the dog? We never ask the dog's name."),
 ("hanyang", "the owner's sister, 40s", "All the small dishes too. You were hungry since last week.", "You talk too much. The meat waited for you."),
 ("ricepot", "Carmen Arce, 60s", "Good. Now you can tell me what's wrong.", "Half? Who fed you? Who is she?"),
]
DAYS = {"mon": ("Meat loaf", "Ask me Tuesday what was in it."), "tue": ("Chicken à la king", "It was chicken on Sunday."), "wed": ("Beef stew", "The stew's honest. It's been on since six."),
        "thu": ("Corned beef and cabbage", "Get it. It's the one day he tries."), "fri": ("Fried fish", "Fish came this morning. I saw it."), "sat": ("Reuben on rye", "Thursday's corned beef. It's had time to think."), "sun": ("Pot roast", "His mother's recipe. She'd say it's dry.")}
WEATHER = {"heat": ("Cold plate and iced coffee", "It's too hot to cook, so he didn't."), "rain": ("Soup, whatever it is", "It's hot. That's the special."), "brownout": ("Everything in the icebox, half price", "Eat fast. So is the ice cream.")}
HONEST = ["Not the fish. It's Monday.", "Cook's off today. That's his brother-in-law.", "I'd have the toast.", "It's fresh. I didn't say from when.", "You're brave. I'll bring water."]
REVIEWS = [
 ("oyster_room", ["1974-06-21", "1974-07-31"], "THE CONCOURSE OYSTER ROOM", "Half the tables are empty and the pan roast is as good as ever. Go this month."),
 ("oyster_recipe", ["1974-08-01", "1974-08-14"], "HOW TO MAKE A PAN ROAST", "The Oyster Room is dark. Its cook has let this paper print the recipe. It will not taste the same."),
 ("hanyang", ["1974-07-08", "1974-09-02"], "HANYANG HOUSE", "Order the noodles in iced broth and forgive the city. The small dishes are free and keep coming."),
 ("penny_lantern", ["1974-06-28", "1974-09-02"], "THE PENNY LANTERN", "The special was brown on Tuesday and brown on Thursday. Open all night, which is no small thing."),
 ("iron_gate", ["1974-06-21", "1974-09-02"], "THE IRON GATE", "The porterhouse for two is excellent. So is everyone's memory of who paid for it."),
 ("perla", ["1974-07-15", "1974-09-02"], "LA PERLA DE CANTÓN", "Five stools and no door. This critic stayed two hours and wrote nothing down until now."),
]
FILES[C / "food.json"] = {
 "_note": "Built by narrative/tools/build_food.py; edit there. Plan: narrative/FOOD.md. The player never has to eat. All prices are 1974 estimates. Nothing here is announced or marked on the map; `tip` talk is how the player hears of a place.",
 "worthCrossingTownFor": [{"id": f"food.{k}", "district": d, "dish": dish, "place": pl, "at": at, "price": pr, "hours": h, **({"days": ["thu"]} if k == "spinach_pie" else {}), **({"until": "1974-07-31"} if k == "pan_roast" else {}),
                           "why": why, "tip": {"script": f"dlg.food_tip_{k}", "at": ta}} for k, d, dish, pl, at, pr, h, why, _w, ta, *_ in WORTH],
 "overheard": [{"script": f"dlg.food_talk_{k}", "at": at} for k, at, *_ in TALK],
 "sit": SIT,
 "regulars": {"how": "Counted per place in visits (a new day or 6 hours apart). `third` from the 3rd visit, `tenth` once at the 10th, `away` once after 10 days without one. Otherwise the shop's own greeting.",
              "places": [{"biz": b, "third": a, "tenth": t, "away": w} for b, a, t, w in REG]},
 "serves": {"how": "Said as the plate is set down in front of the player, or of somebody beside them; one line, taking turns; never both at one sitting, never over a story line. Nadine names a track only when a train is about to leave. A regular's line (`regulars`) goes first.",
            "dishes": [{"dish": d, "room": r, "speaker": w, "lines": ls} for d, r, w, *ls in SERVES]},
 "clears": {"how": "Said when the plate is taken away: `end` with the finished plate (name_end), `half` if some is left (name_half). About every other plate; never over a story line, and not in a mission unless its own talk is over. The ricepot is at Ma's table, only for Teddy. In M11 Tina's pie stands whole and untouched: no line.",
            "dishes": [{"dish": d, "speaker": w, "end": e, "half": h} for d, w, e, h in CLEARS]},
 "specials": {"how": "One special a day at the diners and lunch counters. Weather beats the weekday. `say` is what the counter answers when it's looked at.",
              "byDay": {k: {"dish": a, "say": b} for k, (a, b) in DAYS.items()}, "byWeather": {k: {"dish": a, "say": b} for k, (a, b) in WEATHER.items()}, "whenBad": HONEST},
 "reviews": [{"id": f"review.{k}", "dateRange": r, "masthead": "biz.evening_dispatch", "head": h, "text": t} for k, r, h, t in REVIEWS]}


def main():
    check, err = "--check" in sys.argv, []
    texts = [t for _, a, t, w in REG for t in (a, t, w)] + [x for v in (*DAYS.values(), *WEATHER.values()) for x in v] + HONEST + SIT["lines"] + [x for r in SERVES for x in r[3:]] + [x for r in CLEARS for x in r[2:]]
    for f, d in FILES.items():
        for l in d.get("lines", []) if isinstance(d.get("lines"), list) else []:
            texts += [l["text"]] if "text" in l else []
            err += [f"{d['id']}: choice over 40: {c['text']}" for c in l.get("choices", []) if len(c["text"]) > 40]
        for o in d.get("objectives", []):
            if len(o["text"]) > 40: err.append(f"{d['id']} {o['id']}: {len(o['text'])} characters")
    err += [f"{len(t)} characters: {t}" for t in texts if len(t) > 90]
    err += [f"said twice: {t}" for t in sorted(set(texts)) if texts.count(t) > 1]
    biz = {b["id"] for b in json.loads((C / "businesses.json").read_text())["businesses"]}
    err += [f"unknown {b}" for b in [SIT["biz"], *(r[0] for r in REG)] if b not in biz]
    if not check and not err:
        for f, d in FILES.items(): f.write_text(json.dumps(d, ensure_ascii=False, indent=2) + "\n")
    if check:   # later passes add places and staging to the stories, so those are compared by their own fields
        for f, d in FILES.items():
            have = json.loads(f.read_text()) if f.exists() else {}
            if f.parent.name == "side": ok = have.get("title") == d["title"] and [o["text"] for o in have["objectives"]] == [o["text"] for o in d["objectives"]]
            elif f.parent.name == "dialogue": ok = [(l.get("speaker"), l.get("text")) for l in have.get("lines", [])] == [(l.get("speaker"), l.get("text")) for l in d["lines"]]
            else: ok = have == d
            if not ok: err.append(f"{f.name}: out of date")
    print(*err, sep="\n"); print(f"food: {len(WORTH)} dishes, {len(FILES)} files, {len(texts)} lines; {len(err)} errors"); sys.exit(bool(err))


if __name__ == "__main__": main()
