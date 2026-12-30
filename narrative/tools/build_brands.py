#!/usr/bin/env python3
"""content/brands.json: every company, product or trade name in the game (user decision 2 Dec 2026, docs/briefs/NAMING.md).
User: "Look at how GTA renames brands. It's a COMPLETE rip off. They are like 75% similar, not 95%."
Parodies are recognisable at a glance and distinct up close: keep the rhythm, first sound or trade-dress *feel*, change the
word and draw the logo fresh. similarity is narrative's self-rating (target 0.7-0.8). Originals (no single real
counterpart) are listed so other chats only ever use names from this file. Every parody is on the pre-ship trademark list."""
import json
import re
from pathlib import Path
C = Path(__file__).resolve().parents[2] / "content"

# (id, real, parody, category, similarity, joke, art, status)
P = [
 # in use
 ("brand.mercys", "Macy's", "Mercy's", "department store", 0.75, "'Mercy's: have mercy on your wallet.' Every Saturday is a sale; every sale is a stampede.",
  "Red, bold slab-serif caps; a red price ticket (arrow end, punched hole), never a star or any radial burst (the starburst read as Macy's star: Images001 fail). Rooftop letters with bulb outlines.", "revised (was Lacy's, a one-letter swap: oversight 2 Dec)"),
 ("brand.krumpettes", "Korvettes (E. J. Korvette)", "Krumpette's", "discount department store", 0.7, "'Krumpette's: a little stale, half the price.' Six floors of seconds, all sales final.",
  "Tall, narrow navy condensed caps on a plain cream band; under them SIX FLOORS OF LESS. Paper sale banners in the windows, orange on white. Never a script or italic logo, a ship or a crown.", "available (web check 23 Dec found no store, company or mark of that name; replaced Corsette's, a live trademark application by a bar on W 35th St)"),
 ("brand.pan_amity", "Pan Am (and the Pan Am Building)", "Pan Amity World Airways", "airline", 0.75, "Jet-age goodwill: 'Pan Amity: we'll get along up there.'",
  "Teal and cream; an open teal ring with one swept cream wing through it and an orange star at the tip. Never a globe, sphere or filled blue circle (the meridian globe read as Pan Am's: Images001 fail).", "in use"),
 ("brand.chrysalis", "Chrysler (the Chrysler Building)", "Chrysalis", "carmaker / building", 0.75, "A shell something beautiful hatches from. The motor company makes the 'Butterfly' sedan.",
  "Stainless Art Deco; sunburst crown; entrance letters only.", "in use"),
 ("brand.met_lifeline", "Metropolitan Life (MetLife)", "Megapolitan Life", "insurer / building", 0.75, "'Megapolitan Life: a big policy for a big city. Premiums due Tuesday.'",
  "Carved classical caps over the Madison Ave entrance; the clock faces plain.", "revised (was Metropolitan Lifeline: the real name verbatim plus a suffix; brand pass 3 Dec)"),
 ("brand.ny_lifelong", "New York Life", "New Yawk Life", "insurer / building", 0.75, "'New Yawk Life: we'll tawk you into it. Coverage for life, however long the policy says that is.'",
  "Bronze caps on grey limestone; the gold pyramid roof unchanged (architecture).", "revised (was New York Lifelong: the real name verbatim plus a suffix; brand pass 3 Dec)"),
 ("brand.amalgamated", "Allied Chemical (Allied Chemical Tower)", "Appalled Chemical", "chemical company / building", 0.75, "'Appalled Chemical: we were surprised too.'",
  "Plain white crown letters; the news zipper below runs the Ticker's headlines.", "in use"),
 ("brand.checkmate_cab", "Checker (Checker Motors cabs)", "Stalemate Cab", "taxi maker", 0.7, "'Stalemate: nobody's moving, Mac.' Named for crosstown at five o'clock.",
  "Yellow body; instead of a checkerboard band, a single black chess-knight roundel on the door. Rounded '50s-'60s boxy body (vehicles chat draws it fresh).", "revised (was Checkmate Cab: a real taxi firm; before that Garrity Fareway)"),
 ("brand.confused_edison", "Consolidated Edison (Con Ed)", "Confused Edison", "power and gas utility", 0.75, "'Confused Edison says an hour. Confused Edison always says an hour.' A brownout-era jab.",
  "Blue-and-white utility-truck type; a lightbulb with a question mark in it.", "revised (was Hudson Union)"),
 ("brand.komodo_color", "Kodak (the Grand Central Colorama)", "Kodger Color", "film and cameras", 0.7, "'Kodger Color: your memories, slightly faded.' A squinting old man on the film box.",
  "Burnt-orange and cream film box, drawn fresh: a squinting old man's head in a circle. Never yellow-and-red, never a K logo, no lizard. The giant backlit Grand Central photo.", "revised (was Komodo Color: KOMODO is a live camera name; before that Kodiak, a one-letter insert; before that Halcyon)"),
 ("brand.western_reunion", "Western Union", "Western Reunion", "telegrams and money orders", 0.75, "'Western Reunion: wire money home to people you'd rather not see.'",
  "Black and yellow; telegram-office lettering; two hands shaking over a lightning bolt.", "revised (was Western Onion, a one-letter swap; before that Atlas Wire)"),
 ("brand.daily_ticker", "New York Daily News", "The Daily Ticker", "morning tabloid", 0.7, "'The Daily Ticker: all the pictures, some of the facts.'",
  "Tabloid masthead in heavy grotesque; a ticker-tape strip under the name. Not the real masthead.", "in use (slogan revised)"),
 ("brand.evening_dispatch", "(evening paper: original)", "Manhattan Evening Dispatch", "evening paper", None, "'The Dispatch: All the news by suppertime.'",
  "Narrow masthead, eagle-free: a small clock at 5 o'clock.", "original (oversight 2 Dec: an original paper, not a parody of one mark)"),
 ("brand.unanimous_cigar", "United Cigar Stores (the chain's Flatiron prow store)", "Unanimous Cigar Stores", "cigar store chain", 0.7, "'Unanimous: everybody agrees on a good cigar.'",
  "Gold-leaf serif caps on black glass; a small seal of two crossed cigars, not the real shield.", "in use (interiors, Flatiron prow)"),
 ("brand.ambletrak", "Amtrak (National Railroad Passenger Corp., 1971)", "Ambletrak", "intercity passenger railroad", 0.7, "'Ambletrak: we'll get you there. Eventually.'",
  "Red, white and blue arrow-ish mark drawn fresh: a single chevron, never the real 'pointless arrow'.", "in use (interiors Penn m09; replaces AMTRAX, a one-letter swap)"),
 ("brand.long_isle_railway", "Long Island Rail Road (LIRR)", "Long Isle Railway", "commuter railroad", 0.75, "'Long Isle Railway: it's a long way to the Isle.' Boards abbreviate LI RWY.",
  "Plain sans caps on dark enamel; no MTA or LIRR keystone.", "in use (interiors Penn m09)"),
 ("brand.metroflyer", "Metroliner (Penn Central/Amtrak high-speed service)", "Metroflyer", "train service name", 0.7, "", "Lettering only.", "in use (interiors Penn m09)"),
 ("brand.penn_continental", "Penn Central Transportation (bankrupt 1970)", "Penn Continental", "railroad (Grand Central, the West Side Yard)", 0.7, "'Penn Continental: going broke in two directions.'",
  "PC-style worm logo avoided: interlocked P and C letters are out; a plain stencil wordmark.", "available (Grand Central signage if any; place names stay real)"),
 ("brand.standard_electrotime", "Standard Electric Time Co. (station clocks)", "Standard Electro-Time", "clock maker", 0.75, "", "Small maker's name on the dial.", "in use (interiors Penn clock)"),
("brand.old_crony", "Old Crow (Kentucky bourbon)", "Old Crony", "bourbon whiskey", 0.7, "'Old Crony: the friend who never leaves.'",
  "Black label, a seated old gent in a frock coat; no crow.", "in use (interiors goods atlas; replaces OLD CROWBAR, which contains the whole real mark)"),
 ("brand.glenfuddle", "Glenfiddich (single malt Scotch)", "Glenfuddle", "Scotch whisky", 0.7, "", "Triangular bottle allowed; a stag is out, a heron instead.", "in use (interiors goods atlas)"),
 ("brand.del_vista", "Del Monte (canned fruit and vegetables)", "Del Vista", "canned goods", 0.7, "", "Red shield-free label; a small hillside vista.", "in use (interiors goods atlas)"),
 ("brand.bustle_brogues", "Buster Brown (children's shoes)", "Bustle Brogues", "shoe store", 0.7, "", "Lettering only; no boy-and-dog mascot.", "in use (interiors goods atlas)"),
 ("brand.ketchwell", "(condiments: original)", "Ketchwell", "ketchup", None, "", "No keystone label.", "original"),
 ("brand.emberly", "(marshmallows: original)", "Emberly", "marshmallows / camp foods", None, "", "", "original (replaces CAMPFIRE, a real marshmallow brand)"),
 ("brand.corn_crunchies", "(cereal: original)", "Corn Crunchies", "breakfast cereal", None, "", "No captain mascot.", "original"),
 ("brand.zephyrtone", "(radios/TV: original)", "Zephyrtone", "radios and televisions", None, "", "", "original"),
 ("brand.radiolux", "(radios: original)", "Radiolux", "radios", None, "", "", "original"),
 ("brand.snapwell", "(cameras: original)", "Snapwell", "cameras and film", None, "", "", "original"),
 ("brand.fleetshoe", "(shoes: original)", "Fleetshoe", "shoes", None, "", "", "original"),
 ("brand.lucky_quarter", "(arcade: original)", "Lucky Quarter Amusements", "arcade", None, "", "Chasing bulbs, yellow sheet metal.", "original"),
 # vehicles chat's makes (originals)
 ("brand.ostrander", "(full-line Detroit maker: original)", "Ostrander Motor Car Co.", "carmaker", None, "", "Vehicles chat registry.", "original"),
 ("brand.delacorte", "(luxury division: original)", "Valmonde", "carmaker", None, "", "Vehicles chat registry.", "original, renamed (was Delacorte, shared with a live publisher; brand pass 3 Dec; web check found no live Valmonde carmaker)"),
 ("brand.whitcomb", "(economy division: original)", "Whitcomb", "carmaker", None, "", "Vehicles chat registry.", "original"),
 # vehicle makers (vehicles chat request, 2 Dec 2026)
 ("brand.harlan_davies", "Harley-Davidson", "Harlan-Davies Motor Co.", "motorcycles", 0.75, "'Harlan-Davies: loud enough to hear in Jersey.' The police Patrol 650 rides on it.",
  "Orange and black; a winged 'HD' monogram in a circle, not the bar-and-shield.", "available"),
 ("brand.trumpet", "Triumph", "Trumpet Motorcycles", "motorcycles", 0.7, "'Trumpet: you'll hear it coming.' British twins for men in leather.",
  "Cream tank badge, a brass trumpet under the script, not the real swept 'R'.", "available"),
 ("brand.swindle", "Schwinn", "Swindle Cycle Co.", "bicycles and carrier trikes", 0.7, "'Swindle: it's a steal.' Every messenger's roadster and the delis' carrier trikes.",
  "Red script on the down-tube, a chainring-and-feather head badge.", "available"),
 ("brand.interstellar", "International Harvester", "Interstellar Harvester", "trucks", 0.7, "'Interstellar: hauling since before the moon landing.'",
  "Red grille badge, a star over a stalk of wheat, never the real 'IH' person-on-tractor mark.", "available"),
 # available for ambient use (period consumer brands), not yet placed
 ("brand.cola_coma", "Coca-Cola", "Cola-Coma", "soda", 0.75, "'Cola-Coma: wake up later.'", "A red board or disc, cream block capitals drawn fresh, a sleepy eye in the O. Never a flowing script, a wave or ribbon, or the bottle's shape.", "available"),
 ("brand.tv_glued", "TV Guide", "TV Glued", "magazine (weekly TV listings)", 0.75, "'TV Glued: what's on, and why you're still on the couch.'",
  "Digest-size weekly, 25 cents. Logo is black rounded letters inside a drawn TV-screen outline on a mustard-yellow cover; never a red box logo, never a white-on-red nameplate.", "available"),
 ("brand.pep_up", "Pepsi-Cola", "Pep-Up Cola", "soda", 0.7, "'Pep-Up: sleep is for Tuesdays.'", "Orange-and-cream sunburst bottle cap with a white lightning stripe; clear glass bottle, orange painted label, 'EST. 1931'. Never red-white-blue, never a split circle, never a red bottle or a script logo (3 Dec trademark check).", "available"),
 ("brand.nudnicks", "Nedick's", "Nudnick's", "orange drink and franks stand", 0.7, "'Nudnick's: we'll still be here when you come back.'", "Fat brown block letters on orange tile, a cartoon orange with folded arms. Never the real lettering.", "available"),
 ("brand.muddles", "Modell's", "Muddle's", "sporting goods and army surplus", 0.7, "'Muddle's: it's in here somewhere.'", "Red brush script on cream over the shop, a tall upright sign in plain capitals; a tangled fishing line under the name. Never the real lettering.", "available"),
 ("brand.whelmed", "Whelan Drug Stores", "Whelmed Drugs", "drugstore chain", 0.65, "'Whelmed: neither over nor under.'", "Green capitals on white glass, a mortar with a flat line across it.", "available"),
 ("brand.hotel_dicey", "Hotel Dixie (Carter from 1976)", "Hotel Dicey", "hotel, W 43rd St with a passage from 42nd", 0.7, "'Hotel Dicey: most rooms.'", "Open red capitals on a roof frame, HOTEL small, DICEY large; one bulb in five is out.", "available"),
 ("brand.hotel_regional", "National Hotel (592 Seventh Ave)", "Hotel Regional", "hotel, Seventh Ave south of 42nd St", 0.7, "'Hotel Regional: it had bigger plans.'", "Faded pale paint on a bare brick wall: REGIONAL in an arc, HOTEL downward under it, a long arrow pointing down.", "available"),
 ("brand.bland_clothes", "Bond Clothes", "Bland Clothes", "men's clothier, Times Square", 0.65, "'Two pairs of pants, one regret.'", "Five big dark capitals on cream panels; TWO PAIRS OF PANTS / ONE REGRET in small capitals on the W 44th St side. The script on the roof lights word by word: TWO, PAIRS, ONE, REGRET.", "available"),
 ("brand.winceton", "Winston", "Winceton", "cigarettes", 0.7, "'Winceton: somebody had to.'", "A painted man with his mouth in an O. A steam box behind him blows a smoke ring now and then; about one in five is only a cough. Black, mustard and cream. Never red and white bands, never a real pack.", "available"),
 ("brand.seagrumps", "Seagram's", "Seagrump's Canadian", "Canadian whisky", 0.7, "'Seagrump's: north of sorry.'", "Dark green board, gold capitals, a moose in a bow tie looking away. Never a crest, a crown or a numeral.", "available"),
 ("brand.beefwaiter", "Beefeater", "Beefwaiter Gin", "gin", 0.7, "'Beefwaiter: dry. No, drier.'", "A tired waiter in black tie with a tray and one glass. Never a guard, a red uniform or a tower.", "available"),
 ("brand.johnny_loiter", "Johnnie Walker", "Johnny Loiter", "Scotch whisky", 0.7, "'Johnny Loiter: in no hurry.'", "A man in a brown raincoat leaning on a lamp post. Never a striding figure, top hat, cane, slanted label or square bottle.", "available"),
 ("brand.blinkon", "Nikon", "Blinkon", "cameras", 0.7, "'Blinkon: you blinked.'", "A camera made of bulbs whose shutter closes at the wrong moment. Blue and white. Never yellow and black.", "available"),
 ("brand.sanyawn", "Sanyo", "Sanyawn", "televisions and hi-fi", 0.75, "'Sanyawn: the late, late, late show.'", "Wide thin capitals in pale green; the A opens slowly like a yawn. Never the real lettering.", "available"),
 ("brand.allegony", "Allegheny Airlines", "Allegony Airlines", "domestic airline", 0.75, "'Allegony: short hops, long faces.'", "Brown and sky blue, a small propeller plane one size too small for its board. Never a red wing or arrow.", "available"),
 ("brand.air_frantic", "Air France", "Air Frantic", "foreign airline", 0.75, "'Air Frantic: Paris, eventually.'", "Lilac and cream, a clock with too many hands. Never a tricolor or a winged sea horse.", "available"),
 ("brand.heavys", "Levi's", "Heavy's", "jeans", 0.7, "'Heavy's: they shrink, you don't.'", "Indigo board with orange stitching round the edge, a pair of jeans standing up by itself. Never a red tab, a batwing shape, two horses or a stitched pocket.", "available"),
 ("brand.coppergroan", "Coppertone", "Coppergroan", "suntan lotion", 0.7, "'Coppergroan: you were warned.'", "A sunburned man of fifty in a deck chair, seen from behind, the white mark of his watch on his arm. Adults only. Never a child, never a dog.", "available"),
 ("brand.tardex", "Timex", "Tardex", "wristwatches", 0.65, "'Tardex: late, but exactly.'", "A giant watch that runs eleven minutes slow. Black, cream and steel.", "available"),
 ("brand.castaway_convertibles", "Castro Convertibles", "Castaway Convertibles", "sofa-bed showroom", 0.75, "'Castaway: company never leaves.'", "A sofa that opens with one adult still asleep in it; an island palm for the T. Adults only. Never a child opening the sofa.", "available"),
 ("brand.howard_yawnson", "Howard Johnson's", "Howard Yawnson's", "family restaurant chain", 0.75, "'Howard Yawnson's: one flavor, many colors.'", "Tomato and cream, a sleepy weathercock on top. Never orange with turquoise, never a count of flavors, a cupola or a pie-man figure.", "available"),
 ("brand.gold_squeal", "Gold Seal (New York State champagne)", "Gold Squeal", "pink New York champagne", 0.7, "'Gold Squeal: almost French.'", "Rose script tubes drawn fresh, a bottle and a saucer glass; the bubbles are bulbs and go down instead of up. Never a wax seal.", "available"),
 ("brand.grudges", "W. T. Grant", "Grudge's", "dime store chain", 0.65, "'Grudge's: a nickel, if we must.'", "Plain lit capitals, warm white. Never the real lettering, never initials in front.", "available"),
 ("brand.sheep_board", "The Wool Bureau", "Sheep Board of America", "wool makers' association", 0.6, "'It itches because it cares.'", "White capitals on black, one unamused sheep. Never a skein, a swirl or a striped ball.", "available"),
 ("brand.mono", "Sony", "Mono", "radios and hi-fi", 0.7, "'Mono: stereo next year.'", "Four white capitals on black, plain and even, drawn fresh without serifs. Never the real slab letters.", "available"),
 ("brand.marlbrawl", "Marlboro", "Marlbrawl", "cigarettes", 0.75, "'Marlbrawl: smoke first, swing later.' A cowboy with a black eye.", "Red chevron 'roof' pack feel, drawn fresh with a lasso.", "available"),
 ("brand.ghoul", "Kool", "Ghoul Menthols", "cigarettes", 0.7, "'Ghoul: colder than you'll ever be.' The ad shows a pale man smiling.", "Green and white, a penguin replaced by a crow.", "available"),
 ("brand.shafter", "Schaefer beer", "Shuffler Beer", "beer", 0.75, "'Shuffler: walk it off.'", "Gold and red label; a stein instead of the real seal.", "available, revised (was Shafter: a sound-alike; brand pass 3 Dec)"),
 ("brand.rhinegilt", "Rheingold", "Rhinegilt Extra Dry", "beer", 0.75, "'Rhinegilt: so dry the glass asks for water.' (Miss Rhinegilt contest posters)", "Gold script on white, a river line underneath.", "available"),
 ("brand.nadines", "Nathan's Famous", "Nadine's Infamous", "hot dogs (Coney Island chain)", 0.75, "'Nadine's Infamous: the frank they talk about.'", "Green and yellow sign, drawn fresh.", "available"),
 ("brand.hoarder_hart", "Horn & Hardart", "Hoarder & Hart Automat", "automat chain", 0.8, "'Hoarder & Hart: nickels in, pie out, no questions.'", "Art Deco chrome; a coin-slot window wall.", "available"),
 ("brand.chock_nerves", "Chock full o'Nuts", "Chock Full o' Nerves", "coffee shop chain", 0.8, "'Sit down. If you can.'", "Black and yellow, the city-skyline can feel drawn fresh.", "available"),
 ("brand.ny_tomes", "The New York Times", "The Manhattan Tomes", "newspaper", 0.7, "'Yesterday's news, first thing tomorrow.' It weighs six pounds on Sundays.", "Blackletter masthead feel, a fresh face.", "available, revised (was New York Tomes: a one-letter swap; brand pass 3 Dec)"),
 ("brand.fumbels", "Gimbels", "Fumbels", "department store", 0.75, "'Fumbels: we dropped the price.'", "Blue serif caps, a striped awning.", "available"),
 ("brand.choose_manhattan", "Chase Manhattan Bank", "Choose Manhattan Bank", "bank", 0.75, "'Choose wisely. We didn't.'", "Never the octagon: a pair of crossed arrows (a choice) in a square.", "available"),
 ("brand.moribund", "Mobil", "Moribund Oil", "gasoline", 0.7, "'Moribund: the gas crisis has never looked better.' (1973-74 shortages)", "Red Pegasus replaced by a tired horse; blue and red.", "available"),
 ("brand.ex_oh", "Esso / Exxon (renamed 1972)", "Ex-Oh Gas", "gasoline", 0.7, "'Ex-Oh: we changed our name, not our prices.'", "Oval sign, fresh type.", "available"),
]


# Gameplay ids each parody names (gameplay asks for `ids`; entries without ids resolve by their own id).
# House copy for liveries (vehicles chat reads `livery`). Slogans are ours; none echoes a real one.
LIVERY = {"brand.daily_ticker": "All the pictures. Some of the facts.", "brand.cola_coma": "Wake up later",
          "brand.shafter": "Have another. Then another.", "brand.mercys": "Have mercy on your wallet",
          "brand.confused_edison": "Back in an hour (probably)", "brand.komodo_color": "Your memories, slightly faded",
          "brand.western_reunion": "Wire home. They'll forgive you.", "brand.moribund": "Fill 'er up (odd days only)",
          "brand.ex_oh": "New name, same gas", "brand.checkmate_cab": "Nobody's moving, Mac", "brand.swindle": "It's a steal",
          "brand.interstellar": "Hauling since before the moon", "brand.harlan_davies": "Loud enough to hear in Jersey"}

IDS = {"brand.mercys": ["biz.baxter_lowe", "shop.baxter_lowe_menswear", "loc.lacys"],
       "brand.komodo_color": ["biz.kodiak"], "brand.unanimous_cigar": ["int.mad.prow_cigar_sign"], "brand.western_reunion": ["biz.gc_atlas_wire", "int.mad.telegraph_sign"],
       "brand.confused_edison": ["biz.hudson_union"], "brand.daily_ticker": ["biz.daily_ticker"],
       "brand.evening_dispatch": ["biz.evening_dispatch"], "brand.lucky_quarter": ["biz.lucky_quarter"]}


def slug(s):
    import re
    return re.sub(r"[^a-z0-9]+", "_", s.lower().replace("&", " ")).strip("_")


ALIAS = {"Western Reunion Telegrams": "Western Reunion", "Moretti & Sons": "Moretti & Sons Wholesale Florists", "Nadine's hot dogs": "Nadine's Infamous"}


KEEP_ID = {"Halvorsen": "brand.mercer"}   # renamed 3 Dec (was Mercer, a real defunct carmaker); id kept so references hold


def originals(have):
    """Every invented business, shop, vendor brand, gun maker and luxury seller, with the gameplay ids that name it."""
    J = lambda f: json.loads((C / f).read_text())
    out = {}
    def add(name, cat, ids, i=None):
        name = ALIAS.get(name, name)
        if name in out:
            out[name]["ids"] = sorted(set(out[name]["ids"]) | set(ids)); return
        if name in have: have[name]["ids"] = sorted(set(have[name].get("ids", [])) | set(ids)); return
        k = i or "brand." + slug(name)
        e = out.setdefault(name, {"id": k, "real": "(original)", "name": name, "category": cat, "similarity": None, "joke": "", "art": "", "status": "original", "ids": []})
        e["ids"] = sorted(set(e["ids"]) | set(ids))
    biz = {b["id"]: b for b in J("businesses.json")["businesses"]}
    for b in biz.values(): add(b["name"], b["trade"], [b["id"]])
    for s in J("shops.json")["shops"]:
        if s["id"].startswith("shop.city_"): continue  # kinds of shop, not names (city_shops.py)
        add(biz[s["biz"]]["name"] if s.get("biz") in biz else s["name"], s["type"], [s["id"]] + ([s["biz"]] if s.get("biz") else []))
    for b in J("vendors.json")["brands"]: add(b["name"], "street vendor", [], b["id"])
    # Penn newsstand mastheads (interiors 61427913/72697999, oversight check 17 Dec): invented 1974 magazines. Replaced as real
    # publications: PLAIN DEALER'S HOME (The Plain Dealer), WORKBENCH WEEKLY (Workbench), MONEYWISE (Moneywise).
    for t in ["Manhattan Now", "Prize Fight", "Tele-Week", "The Picture Monthly", "Gotham Nights", "Speed & Spark", "Casebook Detective",
              "Good Hearth", "Screen Whispers", "Ballpark", "Stargazer", "The Saturday Courier", "Shop & Bench", "Rod & Creel",
              "True Confidences", "Nest Egg", "Gloss", "Mechanix Monthly"]:
        add(t, "magazine (newsstand cover)", ["int.penn.newsstand_covers"])
    # International Toy Center lobby directory (interiors 43d78d49; oversight check 16 Dec): invented 1970s toy firms.
    # Replaced: Bluebird Plush (Bluebird Toys is a real toy maker), Comet Sporting Goods (Comet model kits; our Comet cinema),
    # Tin Soldier Toys (oversight flag; interiors renamed),
    # Hollis Hobby Kits (Hollis is a cast name).
    for t in ["Brightwell Novelty Co.", "Cottontail Plush Co.", "Gemini Model Rockets", "Maple Leaf Doll Corp.", "Merriweather Dolls",
              "Paragon Puzzle Co.", "Halyard Sporting Goods", "Pinwheel Games", "Ridgeway Hobby Kits", "Starling Trains Inc.",
              "Pewter Drum Toys", "Whirligig Mfg. Co."]:
        add(t, "toy firm (Toy Center directory)", ["int.mad.dir_toy"])
    w = J("items/weapons.json")
    for m in w["makers"]:
        n = m["name"]; first = n.split()[0].split("-")[0]
        add(n, "gun maker", [x["id"] for x in w["weapons"] if x["name"].startswith(first)], KEEP_ID.get(n))
    for g in J("luxury.json")["goods"]:
        SID = {"shop.lux.rivkin_buttons_trims": "Rivkin Buttons & Trims", "shop.krause_hardware": "Krause Hardware", "shop.lux.cobbler_w37": "Tomasic Custom Shoes"}
        if g.get("sellerId") in SID:
            add(SID[g["sellerId"]], "luxury seller", [g["sellerId"]]); continue
        s = g["seller"].split(",")[0].split(" (")[0].strip()
        s = re.split(r"['’]s? ", s)[0] if re.search(r"['’]s? (watch|camera|jewellery)", s) else s
        if s in ("A cobbler on W 37th St above the trims shops", "Rivkin Buttons & Trims sells the leather; a Seventh Ave cutter makes it", "Krause Hardware takes the order; delivery Thursday", "Varelas & Co. or Kallis Fur Salon"): continue
        add(s, "luxury seller", ["shop.lux." + slug(s)])
    return list(out.values())


def main():
    out = {"_note": "Brand registry (user decision 2 Dec 2026, docs/briefs/NAMING.md): GTA-style parodies, about 75% similar. Places keep their real names (content/landmarks.json); brands use only names from this file. 'similarity' is narrative's self-rating (target 0.7-0.8). Every parody is on the pre-ship trademark list (a lawyer reviews before release).",
           "brands": [{"id": i, "real": r, "name": n, "category": c, "similarity": s, "joke": j, "art": a, "status": st, "ids": IDS.get(i, []), **({"livery": LIVERY[i]} if i in LIVERY else {})}
                      for i, r, n, c, s, j, a, st in P]}
    have = {b["name"]: b for b in out["brands"]}
    out["brands"] += originals(have)
    ids = [b["id"] for b in out["brands"]]; assert len(ids) == len(set(ids)), [x for x in ids if ids.count(x) > 1]
    flagged = [b["id"] for b in out["brands"] if b["similarity"] is not None and not (0.7 <= b["similarity"] <= 0.8)]
    out["flagged"] = flagged
    # Pre-ship trademark list: every parody (real != original) plus renamed originals; a lawyer reviews before release.
    out["trademarkCheck"] = {
        "note": "Pre-ship trademark list (NAMING.md section 3). All parodies, plus originals renamed for clashing with a real mark. Re-check each individually (and USPTO) before ship.",
        "parodies": [b["name"] for b in out["brands"] if b["similarity"] is not None],
        "registrationNotes": [
            {"id": "brand.mercys", "name": "Mercy's", "decision": "keep (oversight, 23 Dec)", "note": "Mercy's Corporation held US reg. 3203149 (serial 78795416, retail discount store services), registered 23 Jan 2007, cancelled under Section 8 on 30 Aug 2013. Look again before release."},
            {"id": "brand.ny_lifelong", "name": "New Yawk Life", "decision": "keep (oversight, 23 Dec)", "note": "NEW YAWK is registered for bags and clothing (Vox Media); different goods. Look again before release."},
            {"id": "brand.pep_up", "name": "Pep-Up Cola", "decision": "keep, narrative's call", "note": "PEP-UP for soft drinks, US reg. 1319720 (1985), cancelled 1991; later PEP UP filings read as abandoned or cancelled. The status of PEP-UP & GO! (serial 77135278) was not established. Look again before release."},
            {"id": "brand.daily_ticker", "name": "The Daily Ticker", "decision": "keep, narrative's call", "note": "No newspaper or mark found. A past online finance show may have used the name; the search did not confirm it. Look again before release."}],
        "renamed3Dec": [
            {"id": "brand.amalgamated", "was": "Amalgamated Chemical", "now": "Appalled Chemical", "why": "Amalgamated Chemical, Inc. is a real firm (web check 23 Dec); the old slogan also echoed a real chemical company's"},
            {"id": "brand.checkmate_cab", "was": "Checkmate Cab", "now": "Stalemate Cab", "why": "Checkmate Cabs is a real taxi firm in British Columbia (web check 23 Dec); same trade"},
            {"id": "brand.komodo_color", "was": "Komodo Color", "now": "Kodger Color", "why": "KOMODO is a current digital cinema camera's name; same trade (web check 23 Dec)"},
            {"id": "brand.fumbels", "was": "Gambles", "now": "Fumbels", "why": "real retail chain (Gamble-Skogmo); independent Gambles stores still trade (web check 23 Dec)"},
  {"id": "brand.krumpettes", "was": "Corsette's", "now": "Krumpette's", "why": "live CORSETTE application by a bar on W 35th St (web check 23 Dec); never painted"},
  
            {"id": "brand.met_lifeline", "was": "Metropolitan Lifeline", "now": "Megapolitan Life", "why": "real name verbatim + suffix"},
            {"id": "brand.ny_lifelong", "was": "New York Lifelong", "now": "New Yawk Life", "why": "real name verbatim + suffix"},
            {"id": "brand.shafter", "was": "Shafter Beer", "now": "Shuffler Beer", "why": "sound-alike of Schaefer"},
            {"id": "brand.ny_tomes", "was": "The New York Tomes", "now": "The Manhattan Tomes", "why": "one-letter swap"},
            {"id": "brand.delacorte", "was": "Delacorte", "now": "Valmonde", "why": "original that shared a live publisher's name (Delacorte Press)"},
            {"id": "item.mercer_38_pocketbook (maker)", "was": "Mercer", "now": "Halvorsen", "why": "original that shared a defunct real carmaker's name; web check found no live Halvorsen Arms"}]}
    (C / "brands.json").write_text(json.dumps(out, ensure_ascii=False, indent=2) + "\n")
    print(len(out["brands"]), "brands (", len(P), "curated );", "flagged:", flagged)


if __name__ == "__main__":
    main()
