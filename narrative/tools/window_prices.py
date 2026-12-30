#!/usr/bin/env python3
"""Small hand-lettered price cards for shop windows, 17 trades (oversight, 30 Dec), after building research 2 (SHOP_WINDOWS_1974.md on claude/building-research-74-west). The bigger single cards are window_cards.py.
Writes content/window_prices.json.   --check
Row: item | price | small line under it, optional. A leading * marks a card twice as wide, for the middle of the window."""
import json, re, sys
from pathlib import Path
C = Path(__file__).resolve().parents[2] / "content"; F = C / "window_prices.json"
KIND = dict(bar=1, barber=2, pawn=14, pizza=None, cleaners=None, hats=None, fabric=None, records=None, bodega=4, clothing=5, coffee_shop=6, deli=7, liquor=11, newsstand=12, shoe_repair=16, hardware=21, drugstore=23)
LOOK = {"bar": "few cards, propped on the sill among dead plants and a beer light", "bodega": "cards everywhere, stuck to the glass between stacked cans, black and red marker on white and yellow",
        "clothing": "a card pinned on each garment, red on white", "coffee_shop": "a column of cards down each side of the glass, brush, black with red prices", "deli": "rows across the top third of the glass, brush, red and black on white butcher paper",
        "liquor": "INSIDE ONLY: tags on the shelves. No price may be read from the street", "newsstand": "hand-sized cards in rows, one to each box, the figure large and the cent sign small", "shoe_repair": "one column by the door, faded, corners curled",
        "hardware": "a card wired to each thing, marker on brown cardboard", "drugstore": "printed cards on easels among faded boxes, a few in pen",
        "barber": "framed cards on the ledge under a half curtain", "pawn": "tiny tags on strings, the price in pen", "pizza": "a board over the counter hatch, one card on the glass", "cleaners": "one printed list by the door, one card over it",
        "hats": "postcard-sized cards in small handwriting on the hat stands", "fabric": "a card pinned to each bolt, a stick with a card in the bin outside", "records": "cards between the covers, marker, one word underlined"}
MANY = {"newsstand", "hardware", "clothing", "liquor", "pawn", "fabric"}  # a card or tag on each thing; the other windows show few
TEXT = """
# coffee_shop
*SPECIAL TODAY|$1.75|SAME AS YESTERDAY
2 EGGS ANY STYLE|75¢|
HAM & EGGS|$1.25|
PANCAKES|85¢|STACK OF THREE
FRENCH TOAST|90¢|
ENGLISH MUFFIN|30¢|
BUTTERED ROLL|25¢|
DOUGHNUT|15¢|
GRILLED CHEESE|75¢|WITH TOMATO 85¢
EGG SALAD|80¢|
B.L.T.|$1.10|TOASTED IF ASKED
HAMBURGER|80¢|DELUXE $1.35
SOUP OF THE DAY|50¢|IT'S PEA
RICE PUDDING|45¢|
PIE|40¢|A LA MODE 60¢
EGG CREAM|35¢|NO EGG. NO CREAM
ICED TEA|30¢|LEMON 0¢
# bar
*HAPPY HOUR|4 TO 6|RESULTS VARY
BEER|50¢|
PITCHER|$2.25|
SHOT & A BEER|$1.40|SAVES A TRIP
HIGHBALL|$1.25|
PICKLED EGG|20¢|YOUR IDEA
PEANUTS|15¢|
HOT ROAST BEEF|$1.45|NOON TO 3
CORNED BEEF|$1.50|THURSDAYS
KNOCKWURST|95¢|
# deli
*WE CATER|$2.50 A HEAD|HATS NOT INCLUDED
PASTRAMI ON RYE|$1.60|
CORNED BEEF|$1.60|
BRISKET|$1.75|GRAVY 15¢
TONGUE|$1.65|IT TALKED BACK
TURKEY|$1.55|
HAM ON RYE|95¢|WE DON'T JUDGE
CHOPPED LIVER|$1.10|
EGG SALAD|85¢|
SALAMI & EGGS|$1.70|
CHICKEN SOUP|65¢|MATZO BALL 25¢
COLE SLAW|69¢ LB|
MACARONI SALAD|65¢ LB|
HALF SOURS|15¢|BARREL IS INSIDE
KNISH|40¢|
COFFEE|20¢|
RYE, SLICED|60¢|
# bodega
*ABIERTO|HASTA TARDE|OPEN TILL LATE
RICE 5 LB|$1.89|ARROZ
BLACK BEANS|39¢|HABICHUELAS NEGRAS
EGGS|79¢ DOZ|HUEVOS
MILK QT|42¢|LECHE
COFFEE 1 LB|$1.29|CAFÉ
SUGAR 5 LB|$1.79|DON'T LOOK AT ME
GREEN BANANAS|19¢ LB|GUINEOS
YUCA|29¢ LB|
AVOCADO|35¢|SOFT ONES 25¢
CODFISH|$1.59 LB|BACALAO
CORN OIL|$1.15|
GUAVA PASTE|59¢|
PLANTAIN CHIPS|20¢|
COLD BEER|50¢|TO GO
BREAD|45¢|PAN
TOILET PAPER|4 FOR 69¢|
# liquor
*THIS WEEK ONLY|SINCE MARCH|10% OFF THE CASE
RYE, QUART|$4.50|
RYE, PINT|$2.75|
GIN|$4.40|
VODKA|$4.25|
RUM, LIGHT|$4.75|
RUM, DARK|$4.95|
SCOTCH|$6.95|
BRANDY|$5.25|
CHIANTI|$2.50|BASKET INCLUDED
BURGUNDY, GALLON|$4.95|
SHERRY|$1.95|COOKING? SURE
VERMOUTH|$1.85|
CHAMPAGNE|$5.95|GOOD NEWS ONLY
ICE, 5 LB|40¢|
# drugstore
*PRESCRIPTIONS|WHILE YOU WAIT|AND YOU WILL
ASPIRIN, 100|79¢|
COUGH SYRUP|$1.29|
FOOT POWDER|89¢|
CORN PADS|49¢|
BANDAGES|69¢|
IODINE|45¢|
SHAVE CREAM|79¢|
RAZOR BLADES|99¢|
TOOTHPASTE|69¢|
SHAMPOO|$1.19|
SUNGLASSES|$2.98|
HAIR SPRAY|88¢|HOLDS IN WIND
SLEEP MASK|$1.00|CITY SIZE
EAR PLUGS|39¢|SAME AISLE
ANTACID|59¢|BY THE CASE $6
FILM DEVELOPED|$2.49|WE DON'T LOOK
# clothing
*FINAL SALE|UP TO 1/2 OFF|DOWN TO US
SPORT SHIRT|$7.95|
DRESS SHIRT|$8.00|
DOUBLE-KNIT PANTS|$14|NEVER WRINKLE
JEANS|$11|FLARED
T-SHIRT|$3|
WINDBREAKER|$9|
SPORT COAT|$38|
LEISURE SUIT|$45|NO TIE NEEDED
SUIT, 2 PANTS|$65|
RAINCOAT|$30|
NECKTIE|$3.50|WIDE. WIDER $4
BELT|$4|
SOCKS|3 PR $2|
HALTER TOP|$5|
SUN DRESS|$13|
SCARF|$2.50|
# hardware
*WE HAVE IT|SOMEWHERE|ASK
PADLOCK|$2.25|SECOND LOCK $2
DOOR CHAIN|$1.95|
POLICE LOCK|$24|PUT IN $10
HAMMER|$4.50|
SCREWDRIVER|$1.25|
FLASHLIGHT|$3|
BATTERIES|60¢|A PAIR
EXTENSION CORD|$1.49|
FUSES|5 FOR 75¢|BUY TEN
LIGHT BULBS|2 FOR 79¢|
MOUSETRAP|15¢|LARGE 35¢
ROACH POWDER|89¢|GOOD LUCK
WHITE PAINT, GAL|$6.95|
ROLLER & PAN|$1.99|
WINDOW SCREEN|$2.75|
FAN|$16|LAST ONE. AGAIN
# newsstand
*PAPERS|FROM ALL OVER|NEWS IS THE SAME
MAGAZINES|60¢ & UP|
PAPERBACKS|95¢|
STREET MAP|50¢|
SUBWAY MAP|FREE|IT'S UPTOWN
CIGARS|25¢|
PIPE TOBACCO|60¢|
CHEWING GUM|10¢|
CANDY BAR|15¢|
ROLL OF MINTS|15¢|
SODA|25¢|
RACING FORM|75¢|NO REFUNDS
CROSSWORDS|50¢|PEN EXTRA
MATCHES|1¢|
COMB|15¢|
SHOELACES|35¢|
# shoe_repair
*WHILE YOU WAIT|OR WALK|IN SOCKS
HEELS, MEN'S|$2.25|
HEELS, LADIES'|$1.25|
HALF SOLES|$3.50|
FULL SOLES|$6.50|
TAPS|50¢|
PLATFORMS CUT DOWN|$4|SAFER
SHOES DYED|$2.50|
STRETCHED|$1.50|ONE NIGHT
ZIPPER IN BOOT|$3.75|
BAG STRAP SEWN|$1.25|
SHINE|50¢|
POLISH|45¢|
LACES|35¢|
SHOES LEFT 90 DAYS|$5|YOUR SIZE?
# barber
*OPEN|COME IN!|SIT. WE START
LADIES' HAIRCUT|$3.50|
RAZOR HAIRCUT|$4.00|
SHAVE|$1.75|HOT TOWEL
MUSTACHE TRIM|75¢|BOTH SIDES
SIDEBURNS|50¢|EVEN: 75¢
# pawn
WATCH|$9|RUNS
WATCH, GOLD FILL|$22|RUNS FAST
WEDDING RING|$18|SLIGHTLY MARRIED
GUITAR|$25|FIVE STRINGS
TRUMPET|$40|
RADIO|$7|AM ONLY
CAMERA|$30|LAST ROLL INSIDE
TOASTER|$4|BOTH SLOTS
CUFF LINKS|$6|INITIALS NOT YOURS
# pizza
*SLICE|40¢|FOLD IT
PIE, LARGE|$2.75|
SICILIAN|50¢|THE SQUARE ONE
CALZONE|85¢|
EXTRA CHEESE|10¢|
SODA|25¢|
ICES|25¢|
# cleaners
*IN BY 9|OUT BY 5|SOME DAY
PANTS|85¢|
SUIT|$1.90|
DRESS, PLAIN|$1.95|PLEATS BY COUNT
SHIRT|30¢|
RAINCOAT|$2.75|
NECKTIE|50¢|WE KNOW IT'S SOUP
# hats
*TO THE TRADE|AND TO YOU|IF YOU BUY SIX
STRAW BODY|$1.25|
FELT BODY|$2.10|
VEILING, YARD|60¢|
CLOTH ROSES|45¢|SMELL LIKE GLUE
FEATHER, PLAIN|20¢|THE BIRD IS FINE
HAT PINS|3 FOR 25¢|
# fabric
*REMNANTS|3 YDS $2|DIG
DOUBLE-KNIT|$1.98 YD|
COTTON PRINT|89¢ YD|
LINING|59¢ YD|
CORDUROY|$1.79 YD|YOU'LL HEAR IT
VELVET|$4.95 YD|DON'T TOUCH
ZIPPERS|15¢|
PATTERNS|75¢|TRUST THEM
# records
*NEW THIS WEEK|$5.19|OLD NEXT WEEK
LPS|$5.19|LIST $5.98
DOUBLE ALBUMS|$6.99|
45S|79¢|
CUTOUTS|99¢|DESERVE BETTER
8-TRACKS|$5.95|
NEEDLES|$2.50|
"""
trades, k, err, prices = {}, None, [], {}
for row in TEXT.strip().split("\n"):
    if row.startswith("# "): k = row[2:]; trades[k] = []; continue
    item, price, small = row.split("|"); wide = item[0] == "*"; item = item.lstrip("*")
    c = {"id": f"price.{k}.{len(trades[k]) + 1}", "item": item, "price": price}
    if small: c["small"] = small
    if wide: c["wide"] = True
    if [x for x in trades[k] if x["item"] == item]: err.append(f"{k}: twice {item}")
    if len(item) > 18 or len(price) > 14 or len(small) > 18: err.append(f"{k}: long: {item} / {price} / {small}")
    if re.search(r"[^A-Z0-9 ¢$&'.,!:?%/É-]", item + price + small): err.append(f"{k}: odd character: {row}")
    trades[k].append(c)
err += [f"{t}: no kind or look" for t in trades if t not in KIND or t not in LOOK] + ([] if len(trades) == 17 else [f"{len(trades)} trades"])
doc = {"_note": "Small price cards for shop windows, summer 1974. Built by narrative/tools/window_prices.py; edit there. No brands. Prices match content/shops.json and content/window_cards.json where the same thing is sold there; all others are our estimates, not read from an ad.",
       "_use": "`kindId` is interiors' SHOP_KIND_ID where the trade has one. Where `many` is true, each thing has its own small card or tag. Everywhere else a window shows three to six cards in all, scattered and a little crooked, stuck inside the glass: one `wide` card and two to five others, from a start chosen per shop, so two shops of a trade don't match. Capitals, marker or brush, white or yellowed card, one word underlined. `inside`: the cards hang in the shop and must not be readable from the street. Read in a source for these years: the 15¢ candy bar and, less surely, LPs at $5.19 to $6.99 and a slice near 35¢. All other prices are our invention.",
       "trades": [{"trade": t, **({"kindId": KIND[t]} if KIND[t] else {}), "look": LOOK[t], **({"many": True} if t in MANY else {}), **({"inside": True} if t == "liquor" else {}), "cards": cs} for t, cs in trades.items()]}
s = json.dumps(doc, ensure_ascii=False, indent=1) + "\n"
if "--check" in sys.argv: err += [] if F.exists() and F.read_text() == s else ["window_prices.json is out of date"]
elif not err: F.write_text(s)
print(*err, sep="\n"); print(f"{sum(map(len, trades.values()))} price cards, {len(trades)} trades, {len(err)} errors"); sys.exit(bool(err))
