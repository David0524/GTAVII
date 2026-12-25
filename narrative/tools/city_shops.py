#!/usr/bin/env python3
"""The twelve ordinary kinds of shop, each standing for hundreds of counters (interiors' request, 25 Dec; types and ids are theirs,
docs/interiors/city_shops.json). Writes the draft narrative/CITY_SHOPS.json; with --live, adds or replaces the entries in content/shops.json, last in the list.
Live only together with gameplay's change: tests/shopDoors.test.ts wants an address for every shop, and these have none (`everywhere`).  --check.
Several greetings each, for one is heard too often: they name no hour, no weather, no owner, and never say who the customer is."""
import json, re, sys
from pathlib import Path
R = Path(__file__).resolve().parents[2]; F = R / "content/shops.json"; DRAFT = R / "narrative/CITY_SHOPS.json"
S = [  # id, name, type, keeper, goods, greetings
 ("bodega", "Bodega", "food_counter", "the owner's cousin", ["soda 25¢", "item.beer", "item.cigarettes", "chewing gum 10¢", "candy bar 15¢", "bag of plantain chips 20¢", "item.candles", "item.newspaper"],
  ["Beer's cold, the cat's friendly, don't lean on the plantains.", "Mind the cat. She works here. I just help.", "If it's dusty, it's on sale. Everything's a little dusty.", "You need a bag? The bag's free. The advice is extra."]),
 ("deli", "Delicatessen", "food_counter", "the counterman", ["item.coffee", "buttered roll 25¢", "ham on rye 95¢", "potato salad 45¢", "dill pickle 15¢", "soda 25¢", "item.beer"],
  ["Next. What'll it be?", "Don't look at the board. Tell me what you're hungry for.", "Rye, roll or white? There's no wrong answer. White's wrong.", "Ham's good. The potato salad's better than it looks."]),
 ("coffee_shop", "Coffee shop", "diner", "the counterman", ["item.coffee", "item.diner_meal", "buttered roll 25¢", "doughnut 15¢", "egg cream 35¢"],
  ["Counter's open. Coffee?", "Pick a stool. The third one wobbles.", "Egg cream's got no egg and no cream. People still ask.", "Coffee's on. It's been on."]),
 ("diner", "Diner", "diner", "the waitress", ["item.coffee", "item.diner_meal", "slice of pie 40¢", "grilled cheese 75¢", "soda 25¢"],
  ["Sit anywhere, hon.", "Menu's twelve pages. He can cook four of them.", "Booths are for two. You look like you'd want one anyway.", "Pie's in the case. It's been watching you."]),
 ("bar", "Bar", "bar", "the bartender", ["item.beer", "item.whiskey", "bag of peanuts 15¢", "pickled egg 20¢"],
  ["What are you having?", "Beer's fifty cents. Sympathy's a quarter.", "Nobody's touched the eggs since Easter. Your call.", "Leave the jukebox. It knows what it's doing."]),
 ("liquor", "Liquor store", "liquor", "the clerk behind the glass", ["pint of rye $2.75", "bottle of wine $2.50", "bottle of rye $4.50", "item.ice"],
  ["Everything's behind me. Point.", "Talk into the hole. Louder.", "Red, white or brown?", "The glass isn't about you. It's about the last one."]),
 ("newsstand", "Newsstand", "newsstand", "the newsdealer", ["item.newspaper", "item.cigarettes", "chewing gum 10¢", "candy bar 15¢", "soda 25¢", "street map 50¢"],
  ["You reading or buying?", "Fifteen cents. The headline you can have for free.", "Looking for a street? The map's fifty cents. So's asking.", "Don't fold it till it's yours."]),
 ("cigar_stand", "Cigar stand", "newsstand", "the man at the stand", ["cigar 25¢", "item.cigarettes", "item.newspaper", "chewing gum 10¢", "candy bar 15¢", "roll of mints 15¢"],
  ["Good cigars on the left. The others are cheaper.", "Mints are for after the cigars.", "I know every floor in this building. Nobody asks.", "Elevator's slow. Buy something to read."]),
 ("concession", "Concession", "concession", "the attendant", ["popcorn 35¢", "soda 30¢", "candy bar 25¢"],
  ["Butter's extra. It isn't butter.", "It's started. You'll catch up. There isn't much.", "Popcorn's loud. Eat it in the loud parts.", "Straws are by the napkins. Napkins are by request."]),
 ("pool_hall", "Pool hall counter", "food_counter", "the rack man", ["soda 25¢", "item.beer", "bag of peanuts 15¢", "item.cigarettes"],
  ["Beer's by the bottle. No bottles on the felt.", "Table six leans. Everybody blames table six.", "Chalk's free. Lessons happen by themselves.", "Peanuts at the counter, not in the pockets."]),
 ("hardware", "Hardware store", "hardware", "the clerk", ["flashlight $3", "batteries 60¢", "item.candles", "item.crowbar"],
  ["If we don't have it, it's in the back and I can't find it.", "Tell me what broke. Start with who told you to fix it.", "Batteries aren't in the flashlight. Everybody finds out at home.", "Candles move fast in this town. I don't ask. I order."]),
 ("florist", "Florist", "newsstand", "the florist", ["carnation 25¢", "bunch of daisies $1.50", "dozen roses $6"],
  ["For love, or for forgiveness?", "Roses are six dollars. Sorry costs more later.", "Daisies don't promise anything. That's what people like.", "One carnation's plenty, if you mean it."]),
]
d = json.loads(F.read_text()); old = [s for s in d["shops"] if not s["id"].startswith("shop.city_")]; err = []
seen = [s.get("greeting") for s in old]
for k, _n, _t, _w, goods, gs in S:
    for g in gs:
        if len(g) > 90: err.append(f"{k}: {len(g)} characters: {g}")
        if g in seen: err.append(f"{k}: said twice: {g}")
        if re.search(r"\b(sir|ma'am|mister|miss|lady|pal|buddy|her|him)\b|\b(morning|afternoon|evening|tonight|today|hot out|raining)\b", g, re.I): err.append(f"{k}: names the customer, the hour or the weather: {g}")
        seen.append(g)
    err += [f"{k}: no price: {x}" for x in goods if not x.startswith("item.") and not re.search(r" (\d+¢|\$\d+(\.\d\d)?)$", x)]
new = [{"id": "shop.city_" + k, "name": n, "everywhere": True, "type": t, "sells": goods, "keeper": w, "greeting": gs[0], "greetings": gs,
                     "note": "Stands for every ordinary shop of its kind; no address. Draw a greeting from `greetings`, never the same twice in a row; `greeting` is the first of them."} for k, n, t, w, goods, gs in S]
live = "--live" in sys.argv or len(old) < len(d["shops"])  # once live, it stays live
d["shops"] = old + (new if live else [])
dump = lambda x: json.dumps(x, ensure_ascii=False, indent=2) + "\n"
if "--check" in sys.argv: err += [f"{f.name} is out of date" for f, x in ((F, d), (DRAFT, new)) if not f.exists() or f.read_text() != dump(x)]
elif not err: F.write_text(dump(d)); DRAFT.write_text(dump(new))
print("\n".join(err)); print(f"city shops: {len(S)} kinds, {sum(len(s[5]) for s in S)} greetings, {'live' if live else 'draft only'}; {len(err)} errors"); sys.exit(bool(err))
