#!/usr/bin/env python3
"""Shop names for Eighth and Ninth Avenues, and a few houses near Penn Station and on W 23rd, address by address, after the real trades (building research 2, SHOPS_1974.md, ac5a3f12b on
claude/building-research-74-west). Writes content/signs_avenues.json.  --check; --real FILE compares with the research.
address | trade | how sure (firm, likely, later = seen in the 1980s only) | sign over the shop | small line on the window or awning"""
import difflib, json, re, sys
from pathlib import Path
C = Path(__file__).resolve().parents[2] / "content"; F = C / "signs_avenues.json"
A = {"8th Ave": '''
208-210|thrift store|later|THIRD OWNER THRIFT|SOMEBODY LOVED THIS ONCE
244|dry cleaner|later|OUT BY FIVE CLEANERS|IN BY NINE, NO PROMISES BY TEN
246-248|drugstore and candy|later|LINDEMUTH DRUGS|PRESCRIPTIONS · CANDY · IN THAT ORDER
280-284|supermarket|likely|FOOD UNFAIR|DOUBLE STAMPS TUESDAY · ALL CARTS PULL LEFT
286|hardware|later|HINGE & LADDER|PAINT · KEYS · ROPE
288|Chinese restaurant|later|NINE LANTERNS|LUNCH $1.35 · SOUP COMES WITH
292|dry cleaner|later|PERMANENT CREASE|PANTS WHILE YOU HIDE
304|pizza|later|CORNER OF THE PIE|SLICE 35¢ · FOLD IT YOURSELF
318|drugstore|later|KATZENBACH-ROSE DRUGS|WE DELIVER. WE DON'T DISCUSS
374|delicatessen and grocery|later|HEEL OF THE LOAF|COLD CUTS · BEER · MILK
383-385|grocery and fruit|later|TWO CRATES FRUIT|PLEASE SQUEEZE SOMETHING ELSE
387|restaurant|later|THE BLUE PLATE SPECIAL|IT'S A WHITE PLATE. IT'S STILL SPECIAL
390|bodega|later|BODEGA MI PRIMO|CAFE · CERVEZA · VELAS
403|small hotel|likely|HOTEL ORLEY|ROOMS · DAY · WEEK · A WHILE
402|bar and restaurant|likely|DUNLEARY'S CORNER|STEAKS · CHOPS · OPINIONS
410|bar with a steam table|later|THE CARVED ROAST|HOT BEEF ON ROLL $1.10
412|restaurant|later|MRS. ANASTOS|SHE COOKS. YOU EAT. NO MENU
414|Irish bar|later|FINBAR TULLY'S|SINCE WHENEVER
490-492|hamburgers|later|FLAT TOP BURGER|35¢ · TWO FOR 65¢ · DO THE SUM
521|cigar stand and delicatessen|later|ASH & RYE|CIGARS LEFT · SANDWICHES RIGHT
557|pizza and coffee|later|TRIPLE CHEESE CHARLIE|COFFEE 20¢ · SLICE 40¢
610|bar|later|THE LATE CONNECTION|YOUR BUS LEFT. SIT DOWN
611|clothes and beauty aids|later|ALL SIZES ALMOST|MEN'S WEAR · HAIR TONIC
630-634|clothes shops|later|LEAVING TOWN CLOTHES|SHIRTS · BAGS · FAST ALTERATIONS
671-677|grocery, stationery, fish|later|PAPER & FLOUNDER|TWO SHOPS. ONE RENT
691|adult entertainment|later|ROOM FOR ONE MORE|25¢ · ADULTS ONLY · MIND THE STEP
699|cameras|later|BLURRED VISION CAMERA|BOUGHT · SOLD · NO QUESTIONS DEVELOPED
701|corner bar and restaurant|firm|THE WRAPAROUND|red and green neon round the corner
709-715|pizza and hardware|later|PIPE & PEPPERONI|WE KEEP THEM APART
727|delicatessen and discount|later|MATINEE DELI|SANDWICHES IN ONE ACT
46th St NE corner|stagehands' bar and grill|firm|THE FLY LOFT|BURGERS AFTER THE CURTAIN
41st St NE corner|rough corner bar|firm|THE END OF THE LINE|OPEN AT 8 A.M. SO ARE THEY
''', "9th Ave": '''
191|paint and hardware|later|FIRST COAT PAINT|SECOND COAT EXTRA
W 24th St|one-story bank branch|later|OLD GUILDER SAVINGS|A DIME FOR EVERY DOLLAR. EVENTUALLY
235|pizza|later|THREE SALVATORES|THREE BROTHERS, ONE OVEN
332|neighborhood bar|firm|THE SOFT SHOULDER|TRUCKERS PARK ON 29TH
352-358|tires and mufflers|later|QUIET AGAIN MUFFLERS|YOU'LL HEAR THE DIFFERENCE. YOU WON'T
419|hardware and paint|later|THREE PENNY NAIL|SOLD LOOSE, LIKE THE ADVICE
464|dry cleaner|later|SPOTLESS REPUTATION|SHIRTS 30¢ ON HANGERS
472|bar|later|KINSELLA'S LAST STOP|THE TUNNEL CAN WAIT
474|wine and liquor|later|CORK & CONSEQUENCE|WINES FOR THE TABLE · RYE FOR THE COOK
476|Italian bakery|likely|FORNO SANTORELLA|BREAD AT 5 · GONE AT 11
478|delicatessen|later|THIN SLICED DELI|HAM SO THIN IT HAS ONE SIDE
484|Italian fresh cheese|firm|LATTICINI MARZOLINA|MOZZARELLA MADE WHILE YOU TALK
486|coffee and tea merchant|likely|DOWNWIND COFFEE & TEA|ROASTED TODAY · SMELL IS FREE
488|Italian grocery, hero sandwiches|firm|SALUMERIA BONACORTE|HEROS BY THE FOOT · BRING A FRIEND
500|pork butcher|firm|TRE SALSICCE PORK STORE|SWEET · HOT · DON'T ASK FOR MILD
502-504|plant nursery|later|NINTH AVENUE JUNGLE|FERNS · FIGS · GOOD LUCK
515|butcher|later|THUMB & CLEAVER|WE KNOW YOUR SUNDAY
518|housewares|later|POTS WITHOUT LIDS|LIDS ACROSS THE AISLE
522|bakery|firm|POPPY & CRUMB|ROLLS · RYE · DAY-OLD HALF PRICE
523|fruit and vegetables|firm|PEPPER ALLEY PRODUCE|RIPE TODAY. TODAY ONLY
524|grocery|later|DRY BEANS & SONS|LENTILS · RICE · FLOUR FROM THE SACK
527|fish market|firm|THE COLD SCALE|IF IT SMELLS, IT'S THE STREET
528|grocery with beer|later|SIX COLD ONES|ALSO BREAD
529|Greek grocery and butcher|firm|THALASSINOS & NEPHEW|FETA IN THE BARREL · LAMB ON THE HOOK
531|fruit store|firm|PLUM CORNER|THREE FOR A QUARTER, MIXED
532|Philippine grocery|later|TINDAHAN NI ALING NENA|RICE · DRIED FISH · CALAMANSI WHEN WE CAN
533|butcher, Filipino trade|firm|LONG KNIFE MEATS|PORK CUT THE WAY YOUR MOTHER SAID
538-542|Chinese restaurant, donuts|later|JADE CRULLER|CHOW MEIN & DONUTS. IT WORKS
541|fish market|firm|TIDEWATER NINTH|PORGIES · SQUID · EELS FRIDAYS
541-547|outdoor fruit stand|firm|THE LONG STAND|twenty feet of crates under a striped awning
543|butcher|firm|BLOCK & TACKLEY MEATS|SOUP BONES 10¢ · FOR SOUP
545|Italian bakery|firm|PANETTERIA ALBADORO|SFOGLIATELLE SATURDAYS · LINE FORMS LEFT
547|plain fruit market|firm|BRUISED BUT SWEET|NO SIGNS. NO SONG. JUST FRUIT
573|wholesale meat|open|PRIME RUMORS BEEF CO|SIDES. HALVES. LEFTOVERS
577-579|taxi owners' hall|open|HACK OWNERS HALL|MEMBERS PARK ELSEWHERE
594|pizza|later|THE SECOND SLICE|NOBODY STOPS AT ONE
596|delicatessen|later|STAGEHANDS' DELI|SOUP BEFORE EIGHT
614-616|furniture|later|SPRING BACK SOFAS|SPRINGS TESTED BY COUSINS
619|health and beauty aids|later|PINS & POWDER|EVERYTHING FOR THE FACE YOU HAVE
629|Greek pastry|likely|FILO & FATHER|SHEETS PULLED BY HAND SINCE 6 A.M.
644|pizza|later|OVEN ON NINTH|WHOLE PIES $2.25
646|shoe repair|later|BETTER LATE HEELS|HEELS WHILE YOU STAND ON ONE LEG
647|hardware|later|THE RIGHT WRENCH|WRONG ONES ON THE LEFT
659|dry cleaner|later|HANGER NINE|COSTUMES · UNIFORMS · REGRETS
44th-45th St|neighborhood bar and grill|firm|HOUND & BARREL|EVERY BEER COMES WITH A FRIEND
''', # the rows below: TRADES_BY_BLOCK_WEST.md, 0d69d2a2b, only trades proven or likely for 1974 that no shop of ours had yet
"7th Ave": '''
461|cigar store with a soda counter|firm|SECOND BEST HUMIDOR|CIGARS · EGG CREAMS · NOT TOGETHER
''', "6th Ave": '''
816|wholesale florist|firm|DEAD BY SUNDAY|CUT FLOWERS · BUY THEM FRIDAY
838|pleating and stitching|firm|EVERY PLEAT COUNTED|PLEATING · STITCHING · TWICE IF ASKED
''', "W 23rd St": '''
165|used office furniture|likely|THE BOSS'S OLD DESK|DESKS · FILES · CHAIRS THAT STILL TURN
167|cafe|likely|STIR IT YOURSELF|COFFEE 20¢ · SPOON ON REQUEST
169|shoe repair|likely|ONE MORE WINTER|SOLES · HEELS · HONEST OPINIONS
''', "W 29th St": '''
143|furriers' supplies|firm|THE FOX'S BUTTONS|HOOKS · LININGS · FURRIERS' NEEDLES
''', "W 32nd St": '''
110-114|large camera store|firm|LONG EXPOSURE & SON|CAMERAS · FILM · THE SON IS SIXTY
130-132|camera shop|likely|WHOSE ELBOW IS THAT|CAMERAS · REPAIRS
134-136|used cameras, photo finishing|likely|THUMB IN THE PICTURE|WE BUY CAMERAS · PRINTS BY THURSDAY
138|Irish pub|likely|ONE FOR THE LOCAL|TWO FOR THE EXPRESS
140-142|Chinese restaurant|likely|PHOENIX ON TRACK TWO|LUNCH $1.45 · OUT IN TEN MINUTES
''', "W 33rd St": '''
137|Irish bar with food|firm|MISSED THE 5:49|HOT PLATES · THERE'S A 6:12
'''}
CINEMA = {"id": "shopsign.the_good_seat", "address": "W 23rd St, 8th-9th Aves (the co-op houses' cinema)", "name": "THE GOOD SEAT", "sure": "a cinema stood there; its 1974 name isn't known",
          "marquee": [["LOVE IN A", "WALK-UP"], ["THE ELEVATOR", "WALTZ"], ["MY LANDLORD'S", "OTHER HAT"]], "small": "NEIGHBORS $1.50 · STRANGERS $1.50",
          "note": "Two films at a time, black letters on white, up to 16 to a line; the third takes over in August."}
shops, err = [], []
for st, rows in A.items():
    for l in rows.strip().split("\n"):
        a, t, s, sign, small = l.split("|")
        shops.append({"id": ("shopsign.ninth_" if a == "W 24th St" else "shopsign.") + re.sub(r"[^a-z0-9]+", "_", sign.lower().replace("'", "")).strip("_"), "street": st, "address": a, "trade": t, "sure": s, "sign": sign, "small": small})
have = {str(x.get(k, "")).lower() for f in ("garment", "tenderloin", "fifth") for x in json.loads((C / f"signs_{f}.json").read_text())["shops"] for k in ("name", "sign")} | {b["name"].lower() for b in json.loads((C / "brands.json").read_text())["brands"]}
seen = [x["sign"] for x in shops]
err += [f"used: {n}" for n in seen if n.lower() in have or seen.count(n) > 1]
err += [f"marquee long: {t}" for m in CINEMA["marquee"] for t in m if len(t) > 16]
err += [f"long: {x['sign']} / {x['small']}" for x in shops if len(x["sign"]) > 24 or len(x["small"]) > 44]
if "--real" in sys.argv:
    text = Path(sys.argv[2]).read_text().upper(); W = set(re.findall(r"[A-ZÀ-Ý]{5,}", re.sub(r"HTTPS?://\S+", lambda m: m.group().replace("-", " "), text)))
    print("  words also in the research:", sorted({w for n in seen for w in re.findall(r"[A-ZÀ-Ý]{5,}", n)} & W))
out = json.dumps({"_note": "Built by narrative/tools/build_avenues.py; edit there. One shop for each address whose trade the research knows. All names invented. `sure`: firm = proven for 1974, likely, later = the trade is known from the 1980s only, open = our guess. `sign` goes over the shop, `small` on glass or awning; a `small` in lower case describes the look and isn't lettered. Where a story place already stands, the story place wins.", "shops": shops, "cinema": CINEMA}, ensure_ascii=False, indent=1) + "\n"
if "--check" in sys.argv: err += ["signs_avenues.json is out of date"] if not F.exists() or F.read_text() != out else []
elif not err: F.write_text(out)
print(*err, sep="\n"); print(f"avenues: {len(shops)} shops; {len(err)} errors"); sys.exit(bool(err))
