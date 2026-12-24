#!/usr/bin/env python3
"""Aspirational goods ($100-$1,500, 1974 prices) and a home step-up ladder per lead (oversight 2 Dec 2026, for Gameplay's
economy depth pass). Invented brands and businesses only; adults only. Prices are dollars (like rewards.money).
Writes content/luxury.json. Interiors builds the apartments later."""
import json
from pathlib import Path
C = Path(__file__).resolve().parents[2] / "content"
T, D, N = "char.teddy_arce", "char.delphine_moore", "char.nick_varelas"

GOODS = [
 # id, name, price, seller, slot, hook/perk
 ("lux.suit_abramowitz", "Bespoke three-piece suit, Abramowitz & Son", 420, "Abramowitz & Son, Bespoke (W 38th St, 5th floor, Garment District)", "outfit",
  "Old Sol Abramowitz measures you twice and says nothing. Three fittings over a week. Perk: doormen and maître d's treat you as known (respect +1 in hotels and restaurants)."),
 ("lux.suit_summer", "Tropical-weight suit, Abramowitz & Son", 260, "Abramowitz & Son, Bespoke", "outfit",
  "Cut for July. Perk: no sweat-stain penalty to Nick's or Teddy's 'composed' look in the heat."),
 ("lux.coat_camel", "Camel-hair overcoat", 380, "Kallis Fur Salon (cloth coats on the second floor)", "outfit",
  "Kallis sells you a coat with a smile. If Nick buys it, Kallis remembers (a line in M24)."),
 ("lux.coat_leather", "Black leather car coat", 290, "Rivkin Buttons & Trims sells the leather; a Seventh Ave cutter makes it", "outfit",
  "A cutter on Seventh makes it after hours, cash. Perk: rain no longer soaks the lead (no wet barks)."),
 ("lux.watch_steel", "Steel wristwatch, Halvorsen Chronometer", 180, "Ludwick Opticians' watch counter (Madison & E 25th)", "accessory",
  "A real watch, not a Deuce 'gold' one. Perk: the HUD clock shows minutes, not just the hour."),
 ("lux.watch_gold", "Gold dress watch, Halvorsen Royale", 650, "Ludwick Opticians' watch counter", "accessory",
  "Engraving included: the shop asks what to write. Delphine's choice reads 'Rule one'."),
 ("lux.pinkie_ring", "Gold pinkie ring with an onyx stone", 240, "Eighth Avenue Loan Office (pawned, unredeemed)", "accessory",
  "Somebody else's ring. The pawnbroker tells you whose if you ask (a side tip). Perk: intimidation +1 in collections."),
 ("lux.cufflinks", "Enamel cufflinks, Kastorian blue", 120, "Kallis Fur Salon's jewellery case", "accessory",
  "Nick only: Eleni notices them (a warm line in M30)."),
 ("lux.hifi", "Hi-fi console: turntable, receiver, two walnut speakers", 540, "Marlowe Import House (Broadway & W 30th)", "home",
  "Delivered by two men who argue about the stairs. Placed in your home; plays records (when radio returns, the home radio too). Perk: sleeping at home restores mood faster."),
 ("lux.tv_color", "Color television, 19-inch, walnut cabinet", 460, "Krause Hardware takes the order; delivery Thursday", "home",
  "The news in color. Perk: the home TV shows the evening news bulletin (newspaper headlines) before bed."),
 ("lux.typewriter", "Electric typewriter", 310, "Marlowe Import House", "home",
  "Delphine only: she types the club's ledger clean. Perk: the club's books can't be faked against her (M27 option)."),
 ("lux.camera_pro", "A professional 35mm camera body and portrait lens", 720, "Ludwick Opticians' camera counter", "tool",
  "Delphine: sharper photographs (photo objectives accept 30% smaller subjects)."),
 ("lux.fur_partner", "A mink stole, for someone else", 1400, "Kallis Fur Salon (retail)", "gift",
  "Full price, and Kallis asks who it's for. A gift for Carmen, Rita or Eleni changes a line. Same flag family as lux.fur_partner_wholesale."),
 ("lux.fur_partner_wholesale", "A mink stole, for someone else (wholesale, from Nick)", 900, "Varelas & Co. (wholesale, Nick's own vault)", "gift",
  "Teddy or Delphine only, once they know Nick. He asks who it's for and remembers the answer. Same gift effect as lux.fur_partner."),
 ("lux.flowers_standing", "A standing order of flowers, every Friday", 150, "Moretti & Sons (W 28th St)", "gift",
  "Anna Moretti delivers to whoever you name. A relationship +1 every week for a month."),
 ("lux.dinner_irongate", "Dinner for four at the Iron Gate, private room", 220, "The Iron Gate Chop House", "experience",
  "Book it and invite three people (a lead pair or contacts). A short dinner scene with a relationship +1 each."),
 ("lux.luggage", "A matched set of luggage", 340, "Silverglass Luggage (Broadway & W 26th)", "tool",
  "Perk: stash capacity on the move. A bigger carried inventory, not a bigger home stash."),
 ("lux.shoes_custom", "Custom shoes, made to last", 160, "Tomasic Custom Shoes, a cobbler on W 37th St above the trims shops", "outfit",
  "Perk: sprint stamina +10% (they don't pinch)."),
 ("lux.hat_panama", "A good Panama hat", 110, "Abramowitz & Son, Bespoke (they know a man)", "outfit",
  "Perk: the heat-stroke timer runs slower in August."),
]

HOMES = {
 T: [
  {"id": "home.teddy_corwin_11", "step": 1, "name": "Corwin 11C, a corner room with two windows", "address": "Hotel Corwin, W 31st St, 11th floor",
   "rent": "$45 a week", "buy": None, "stash": 12, "garage": None,
   "beat": "Mr. Hollis's floor. Moving up means walking past 1112 every night; after M19 Odessa gives you his barometer for the wall.",
   "requires": {"missionsDone": ["mission.rewiring"]}},
  {"id": "home.teddy_floorthrough", "step": 2, "name": "A floor-through on W 22nd St, Chelsea", "address": "W 22nd St between 8th and 9th Aves, third floor of a brownstone",
   "rent": "$310 a month", "buy": None, "stash": 24, "garage": "a rented space in the garage on W 22nd St, $40 a month",
   "beat": "The landlady is a retired schoolteacher who asks for two references. Carmen writes one; Kearney writes the other, and it's the first nice thing he's done in years.",
   "requires": {"act": 3}}],
 D: [
  {"id": "home.delphine_penn_2br", "step": 1, "name": "A two-bedroom at Penn South", "address": "Penn South, W 26th St, 14th floor, river view",
   "rent": "$190 a month (co-op carrying charge)", "buy": "$2,100 equity share", "stash": 18, "garage": "Penn South's garage, $35 a month",
   "beat": "The co-op board interview: three retired cutters ask about her 'line of work'. Her ledger answers for her.",
   "requires": {"missionsDone": ["mission.the_lease"]}},
  {"id": "home.delphine_loft", "step": 2, "name": "The loft over her shop", "address": "W 37th St, above the shop Delphine leases (if she gets it)",
   "rent": "$275 a month", "buy": None, "stash": 30, "garage": None,
   "beat": "Only if flag.delphine_shop. The first night, the club comes up the stairs with a cake from Royal Cafeteria and a bottle from the Arden.",
   "requires": {"flags": ["flag.delphine_shop"]}}],
 N: [
  {"id": "home.nick_murray_hill", "step": 1, "name": "A Murray Hill townhouse", "address": "E 36th St between Madison and Park Aves",
   "rent": "$1,250 a month", "buy": "$145,000", "stash": 40, "garage": "the townhouse's own carriage-house garage (two cars)",
   "beat": "Eleni chooses it. Nick only signs. If he sells the Corwin on in M30, the money pays for it; if he keeps it, he can't afford both.",
   "requires": {"act": 3}},
  {"id": "home.nick_kelsey_studio", "step": 2, "name": "A top-floor studio at the Hotel Chelsea (the hideaway)", "address": "Hotel Chelsea, W 23rd St, top floor",
   "rent": "$400 a month", "buy": None, "stash": 20, "garage": None,
   "beat": "Not a step up in money: a place nobody knows about. Nick takes it after a bad night with Eleni; the hotel's painters and poets don't care who he is.",
   "requires": {"missionsDone": ["mission.flip"]}}],
}


EXTRA = {
 "lux.suit_abramowitz": {"days": 7, "colours": ["charcoal", "navy", "brown chalk-stripe"]},
 "lux.suit_summer": {"days": 7, "colours": ["tan", "pale grey"]},
 "lux.coat_camel": {"colours": ["camel"]},
 "lux.coat_leather": {"days": 3, "colours": ["black", "oxblood"], "sellerId": "shop.lux.rivkin_buttons_trims"},
 "lux.tv_color": {"sellerId": "shop.krause_hardware"},
 "lux.shoes_custom": {"days": 5, "sellerId": "shop.lux.cobbler_w37"},
 "lux.cufflinks": {"leads": ["char.nick_varelas"]},
 "lux.typewriter": {"leads": ["char.delphine_moore"]},
 "lux.camera_pro": {"leads": ["char.delphine_moore"]},
 "lux.fur_partner_wholesale": {"leads": ["char.teddy_arce", "char.delphine_moore"], "giftOf": "lux.fur_partner"},
}

# Landlord lines for gameplay's home notices (movedIn, rentPaid, rentMissed, evicted). Speaker, line (<=90 chars).
LANDLORD = {
 "home.teddy_corwin_11": ("the Corwin's night clerk", {
   "movedIn": "Eleven-C. Two windows, one works. Welcome up in the world, Arce.",
   "rentPaid": "Forty-five. You're the only one on eleven pays on a Friday.",
   "rentMissed": "Rent's late, Arce. Mr. Hollis paid his, and he's eighty-one.",
   "evicted": "Your bag's behind the desk. I'm sorry. The owners count the keys."}),
 "home.teddy_floorthrough": ("Mrs. Oberholt, the landlady", {
   "movedIn": "Shoes off on the stairs, please. The tenant below is a light sleeper.",
   "rentPaid": "Thank you, Mr. Arce. Punctual. I'd have given you an A.",
   "rentMissed": "The first of the month comes every month, Mr. Arce. Even this one.",
   "evicted": "I'm changing the lock Monday. Your references were very kind. Pity."}),
 "home.delphine_penn_2br": ("the Penn South co-op office", {
   "movedIn": "Fourteen-F. The board says welcome. The board says no hot plates.",
   "rentPaid": "Carrying charge received. Mrs. Lipsky says your hallway is spotless.",
   "rentMissed": "Second notice, Miss Moore. The board meets Thursday. They talk.",
   "evicted": "The board voted. Your share is refunded, less what you owe."}),
 "home.delphine_loft": ("Mr. Fink, who owns the building", {
   "movedIn": "Freight elevator's yours after six. Don't let the club ride it drunk.",
   "rentPaid": "Two seventy-five. You run a tighter book than the last three tenants.",
   "rentMissed": "Miss Moore. The loft's late. The shop's not, so I know you've got it.",
   "evicted": "I've got a sewing contractor wants the whole floor. I'm sorry, Delphine."}),
 "home.nick_murray_hill": ("the managing agent, Mr. Thornbury", {
   "movedIn": "The carriage house sticks in the cold, Mr. Varelas. Lift, then pull.",
   "rentPaid": "Received with thanks. Mrs. Varelas asked about the garden wall.",
   "rentMissed": "A gentle reminder, Mr. Varelas. The owners are less gentle.",
   "evicted": "The owners have instructed me to change the locks. I'm terribly sorry."}),
 "home.nick_kelsey_studio": ("the Hotel Chelsea front desk", {
   "movedIn": "Top floor. The painter next door works nights. Earplugs are in the drawer.",
   "rentPaid": "Paid in cash again. Nobody here asks, Mr. V. We just notice.",
   "rentMissed": "The manager takes paintings for rent. You don't paint, do you?",
   "evicted": "We had to let the room go. Your things are in the basement, mostly."}),
}


def main():
    for _, (_, l) in LANDLORD.items():
        assert all(len(x) <= 90 for x in l.values()), l
    for g in GOODS:
        assert 100 <= g[2] <= 1500, g
    out = {"_note": "Aspirational goods ($100-$1,500, 1974 prices, dollars) and a home step-up ladder per lead (oversight 2 Dec 2026, for Gameplay's economy pass). Invented brands and businesses; adults only. Interiors builds the apartments later.",
           "goods": [dict({"id": i, "name": n, "price": p, "seller": s, "slot": sl, "hook": h, "tier": "luxury" if p >= 600 else ("tailored" if "Abramowitz" in s or "Custom" in n or "Bespoke" in n else "good")},
                          **EXTRA.get(i, {})) for i, n, p, s, sl, h in GOODS],
           "homes": HOMES,
           "landlordLines": {h: {"speaker": s, "lines": l} for h, (s, l) in LANDLORD.items()},
           "newBrands": [{"name": "Abramowitz & Son, Bespoke", "check": "cleared: exact-name search (Dec 2026), no tailor found"},
                         {"name": "Halvorsen Chronometer / Halvorsen Royale", "check": "cleared: exact-name search (Dec 2026), no watch brand found (near names: Haldimann, Halda)"}]}
    (C / "luxury.json").write_text(json.dumps(out, ensure_ascii=False, indent=2) + "\n")
    print(len(GOODS), "goods;", sum(len(v) for v in HOMES.values()), "home steps")


if __name__ == "__main__":
    main()
