#!/usr/bin/env python3
"""Hand-lettered cards taped inside shop windows, by trade (oversight, 24 Dec: more trades, so no two windows in a block say
the same). Writes content/window_cards.json for exteriors' window sheet (tools/exteriors/winsigns.py). --check validates.
Row: words, lines split by '/' | style-stock-ink.   m marker, p poster paint, t printed card.
Stock: W white, B buff, Y yellow, O orange, P pink, G green. Ink: k black, r red, b blue, g green.
In each trade the first two cards are the plain ones; the most useful come first, so a smaller sheet can take the first few."""
import json, re, sys
from pathlib import Path
C = Path(__file__).resolve().parents[2] / "content"
STYLE = {"m": "marker", "p": "paint", "t": "print"}
STOCK = {"W": "white", "B": "buff", "Y": "yellow", "O": "orange", "P": "pink", "G": "green"}
INK = {"k": "black", "r": "red", "b": "blue", "g": "green"}
# SHOP_KIND_ID in interiors' windowRooms.ts; trades without a number yet have none
KIND = dict(any=0, bar=1, barber=2, beauty=3, bodega=4, clothing=5, coffee_shop=6, deli=7, diner=8, florist=9, laundromat=10, liquor=11, newsstand=12, office_lobby=13,
            pawn=14, pool_hall=15, shoe_repair=16, tailor=17, hardware=21, jewelry=22, drugstore=23)
TEXT = """
# any
OPEN|t-W-r
BACK IN/10 MINUTES|m-W-k
AIR CONDITIONED/COME IN AND/STAND THERE|p-W-b
NO CHECKS/NOT EVEN/YOURS|m-B-k
STORE FOR RENT/INQUIRE SUPER|t-W-k
HELP WANTED/MUST SHOW UP|m-W-k
PLEASE CLOSE/THE DOOR/COOL AIR COSTS|m-Y-k
YES WE'RE OPEN/THE GATE/IS STUCK|m-O-k
# furniture
AUGUST SALE/BEGINS IN JULY|t-W-k
THIS SOFA/IS SOLD/PLEASE STAND|t-B-k
DELIVERY IN/SIX TO/SIXTEEN WEEKS|t-W-k
RUGS/THIRD FLOOR/SHOES OPTIONAL|t-B-b
# bar
COLD BEER/50¢|p-G-k
OPENS 8 A.M.|t-W-k
HOT LUNCH/12 TO 2|m-B-r
BALLGAME/IN COLOR|p-Y-b
NO CREDIT/DON'T ASK/FRANK|m-W-k
LADIES WELCOME/GENTS TOLERATED|p-P-k
SHUFFLEBOARD/IN BACK|m-W-b
WE CASH/PAYCHECKS|p-Y-k
# barber
HAIRCUT $2.75|p-W-r
WALK-INS WELCOME|m-P-k
SHAVE $1.75/HOT TOWEL|m-W-b
2 CHAIRS/NO WAITING/MUCH|m-Y-k
LONG HAIR/ALSO CUT|p-O-k
UNION SHOP|t-B-b
WE FIX WHAT/YOUR WIFE DID|m-W-k
# beauty
PERMANENT WAVES/$12.50|m-W-r
WASH AND SET/$4.50|p-P-k
MANICURE $2|m-W-b
FROSTING/TIPPING/STREAKING/HAIR ONLY|p-Y-r
SENIORS/HALF PRICE/TUESDAYS|m-B-k
SIT UNDER/THE DRYER/HEAR EVERYTHING|m-P-b
AFROS SHAPED/$5|p-O-k
# bodega
COLD SODA/25¢|p-G-k
LOTTERY TICKETS|t-Y-r
PLANTAINS/6 FOR $1|p-Y-g
ICE 5 LB/40¢|m-W-b
CAFE CON LECHE/20¢|p-W-r
CANDLES 60¢/IN CASE|m-W-k
FRESH BREAD/7 A.M./GONE BY 9|m-B-k
SE HABLA/DE TODO|p-O-k
# clothing
SLACKS $14|p-Y-k
FINAL REDUCTIONS/ON THE RACK|p-O-k
LEISURE SUITS/NO TIE NEEDED|m-W-b
BELL BOTTOMS/STILL|p-P-k
SPORT SHIRTS/2 FOR $15|m-W-r
IRREGULARS/SO ARE WE|m-B-k
LOST OUR LEASE/AGAIN|p-Y-r
EVERYTHING GOES/EXCEPT THE CAT|m-P-b
# coffee_shop
HOT COFFEE/20¢|m-W-k
2 EGGS TOAST/COFFEE 85¢|m-B-r
ICED COFFEE/30¢|p-W-b
TUNA MELT/$1.10|m-Y-k
BOTTOMLESS CUP/WITHIN REASON|m-W-r
COUNTER ONLY/12 TO 2|t-B-k
PIE LIKE MOTHER/BOUGHT|p-P-k
WE DELIVER/TO YOUR DESK|m-W-b
# deli
HERO/ALL COLD CUTS/$1.35|p-W-r
POTATO SALAD/79¢ LB|m-W-k
CORNED BEEF/LEAN $1.60/NOT LEAN $1.50|m-B-k
PICKLES/FROM THE BARREL|p-G-k
PLATTERS/FOR ANY/OCCASION|t-W-b
ASK ABOUT/THE SOUP/OR DON'T|m-Y-k
FRANKS & BEANS/95¢|p-O-k
# diner
BREAKFAST/SPECIAL 99¢|m-B-r
BLUE PLATE/$1.75|p-W-b
OPEN LATE|t-W-r
MEAT LOAF/TODAY|m-W-k
LIVER & ONIONS/SOMEBODY/ORDERS IT|m-Y-k
MILK SHAKES/THICK 65¢|p-P-k
BOOTHS FOR 2/OR MORE|m-W-b
SOUP CHANGES/DAILY. MOSTLY.|m-B-k
# florist
ROSES/$3 A DOZEN|p-W-r
FERNS $2|m-W-g
WEDDINGS/FUNERALS/SAME DAY|t-W-k
FORGOT?/WE DIDN'T|p-P-k
GLADIOLUS/99¢ BUNCH|p-Y-r
ORCHID/CORSAGES|m-W-b
WATER ME/THE PLANT SAYS|m-G-k
# laundromat
WASH 25¢/DRY 10¢|m-W-b
DROP OFF/SAME DAY|p-Y-k
LAST WASH/9 P.M.|m-W-r
NO DYEING/WE CAN TELL|m-W-k
SOAP 10¢/BLEACH 15¢|m-B-b
SHIRTS 30¢/ON HANGERS|p-W-k
UNCLAIMED SOCKS/IN THE BOX|m-P-k
# liquor
RYE $4.50 QT|p-W-r
WINE $2.50/GALLON $4.95|p-Y-k
CLOSED SUNDAYS/IT'S THE LAW|t-W-k
CHILLED WINE/NO CHARGE/FOR THE CHILL|m-W-b
CASE DISCOUNT|p-O-k
IMPORTED/FROM JERSEY|m-B-k
GIFT WRAPPED/IN A BAG|m-P-k
# newsstand
LATE EDITION/HERE|p-W-r
EGG CREAMS/30¢|m-Y-k
CIGARS 25¢/AND UP|m-B-k
MAGAZINES/THIS IS NOT/A LIBRARY|m-W-k
OUT OF TOWN/PAPERS|t-W-b
RACING FORMS|p-Y-r
CHANGE/WITH PURCHASE|m-W-r
STREET MAPS 50¢/DIRECTIONS 60¢|m-O-k
# office_lobby
OFFICES TO LET|t-W-k
FLOORS 4 AND 9/AVAILABLE|t-B-k
MESSENGERS/USE FREIGHT CAR|t-W-r
NO SOLICITING/THIS MEANS YOU|t-W-k
# pawn
LOANS ON/ANYTHING|m-W-b
WE BUY GOLD|p-Y-k
UNREDEEMED/WATCHES $9 UP|p-W-r
GUITARS $25/BLUES EXTRA|m-O-k
CAMERAS/BOUGHT & SOLD|m-W-k
WEDDING RINGS/LIKE NEW|m-P-k
TRUMPET $40/ONE OWNER/GAVE UP|m-B-k
NO QUESTIONS/2 FORMS OF I.D.|m-W-r
# pool_hall
TABLES $1.50/AN HOUR|p-W-g
UPSTAIRS|t-Y-k
CUES RETIPPED/75¢|m-W-k
NO GAMBLING/HA|m-B-r
BRING A FRIEND/OR MEET ONE|m-Y-k
# shoe_repair
SHOE SHINE/50¢|p-Y-k
HALF SOLES/$3.50|m-W-b
HEELS/WHILE YOU WAIT|p-W-r
PLATFORMS/MADE SAFER|m-P-k
ZIPPERS BAGS/BELTS FIXED|m-B-k
SHOES LEFT/30 DAYS SOLD/ASK HAROLD|m-W-k
# tailor
ALTERATIONS|m-B-k
CUFFS $1.25|m-W-b
LAPELS NARROWED/OR WIDENED|p-Y-k
SUITS PRESSED/WHILE YOU HIDE|m-W-r
INVISIBLE/WEAVING/SEE SAMPLE|m-W-k
LET OUT/OR TAKEN IN/WE DON'T JUDGE|m-P-k
TUXEDOS/FOR HIRE|t-W-k
# hardware
KEYS MADE/50¢|t-W-b
FANS $16/WHILE THEY LAST|p-O-k
POLICE LOCKS/INSTALLED|p-Y-r
CANDLES/FLASHLIGHTS/YOU KNOW WHY|m-W-k
PAINT/ANY COLOR/LANDLORDS WHITE|m-W-g
ROACH POWDER/WE USE IT TOO|m-G-k
PLUNGERS $2/CHEAPER THAN HIM|m-W-r
WINDOW GATES/MEASURED FREE|m-B-k
# jewelry
WATCHES/REPAIRED|t-W-k
RINGS SIZED/TODAY|m-W-b
WE BUY/OLD SILVER|p-Y-k
EARS PIERCED/$4 THE PAIR|m-P-k
ENGRAVING/SPELL IT FIRST|m-B-k
EASY PAYMENTS/LONG MEMORY|p-W-r
# drugstore
PRESCRIPTIONS|t-W-g
ASPIRIN 79¢|p-W-r
SUNTAN LOTION/$1.49|p-O-k
FILM DEVELOPED/3 DAYS|m-Y-k
CORN PLASTERS/NEW YORK SIZE|m-W-k
COLD CREAM/2 JARS $1|m-P-b
FANS SOLD OUT/TRY TALCUM|m-W-b
# bakery
RYE BREAD 55¢/SLICED FREE|m-B-k
BIRTHDAY CAKES/NAMES EXTRA|p-P-k
CRULLERS 15¢|p-W-r
YESTERDAY'S/HALF PRICE|m-W-k
CANNOLI/FILLED NOW|m-W-r
# butcher
CHUCK STEAK/99¢ LB|p-W-r
SOUP BONES|m-W-k
PORK CHOPS/$1.39 LB|p-W-b
LAMB SHOULDER/ASK THE OLD MAN|m-B-r
BEEF IS UP/DON'T LOOK/AT ME|m-W-k
# fish
FLOUNDER/$1.29 LB|p-W-b
CLAMS/DOZEN $1|m-W-k
BLUEFISH/THIS MORNING'S|p-W-r
HEADS FREE/FOR SOUP|m-B-k
# produce
TOMATOES/39¢ LB|p-W-r
CORN 10 EARS/79¢|p-Y-g
CANTALOUPE/2 FOR $1|p-O-k
DON'T SQUEEZE/I'LL SQUEEZE|m-W-k
# pizza
SLICE 40¢|p-W-r
WHOLE PIE/$2.75|m-W-k
FOLD IT|p-Y-r
CALZONE 85¢/NAPKINS FREE|m-B-r
# restaurant
LUNCH $1.95/SOUP TO NUTS|m-B-k
TABLES/IN THE REAR|t-W-k
NEW CHEF|p-W-r
NEW CHEF/BACK AGAIN|m-Y-k
PRIVATE PARTIES/NOT TOO PRIVATE|m-W-b
# cleaners
SUITS $1.90/2 PIECE|p-W-b
IN BY 9/OUT BY 5|t-Y-k
DRAPES/BY THE PLEAT|m-W-k
SPOTS OUT/OR WE SAY SORRY|m-P-k
FURS STORED/TILL FALL|m-B-k
# shoes
PUMPS $11.95|p-W-r
MEN'S OXFORDS/$14.95|m-W-k
PLATFORMS $16/SEE THE PARADE|p-Y-k
SECOND PAIR/HALF PRICE|p-O-k
NARROW TO/EXTRA WIDE|t-W-b
# hats
STRAWS $6|p-Y-k
HATS CLEANED/& BLOCKED|m-W-b
MEN USED TO/WEAR THESE|m-B-k
FELTS/WAIT TILL FALL|m-W-k
# wigs
WIGS $15 UP|p-P-k
STYLED FREE|m-W-r
WASHABLE/YOU ASKED|m-W-k
BE A REDHEAD/TILL SIX|p-O-k
TOUPEES/SIDE ENTRANCE|m-W-b
# luggage
2-SUITER $24|p-W-r
HANDLES FIXED|m-W-k
TRUNKS/FOR LONG STORIES|m-B-k
LEAVING TOWN?/20% OFF|p-Y-b
# furs
STORAGE/COLD VAULT|t-W-b
REMODELING/JULY PRICES|m-W-k
WHOLESALE ONLY/OR NEARLY|m-B-k
TRY IT ON/IT'S 90 DEGREES|m-Y-k
# fabric
DOUBLE-KNITS/$1.98 YD|p-O-k
REMNANTS/3 YDS $2|m-W-r
CUT TO ORDER/NOT BY EYE|m-W-k
SILK/ASK TO SEE IT|m-P-k
# notions
ZIPPERS/5¢ AND UP|p-W-b
BUTTONS/BY THE POUND|m-B-k
ONE BUTTON?/SURE|m-W-k
SEQUINS SWEPT/DAILY|p-P-k
# cameras
FILM $4.50/THE PACK|m-Y-k
WE REPAIR|t-W-k
PASSPORT PHOTOS/LOOK HONEST|p-W-r
LENSES TRADED|m-W-b
TOURIST PRICE/ASK FOR OTHER|m-O-k
# radio_tv
PORTABLES $19|p-Y-k
TUBES TESTED/FREE|m-W-b
COLOR SETS/$20 DOWN|p-O-r
REPAIRS/WE KNOW/YOU KICKED IT|m-W-k
CALCULATORS/$39.95/WAS $79|p-W-r
# records
LPs $4.44|p-Y-k
45s 79¢|p-P-k
SALSA/IN THE REAR|m-O-k
CUTOUTS 99¢|m-W-r
YES WE KNOW/THE ONE THAT/GOES LA LA|m-W-k
# books
USED BOOKS/39¢ EACH|m-B-k
WE BUY/LIBRARIES|t-W-k
MYSTERIES/ENDING INTACT|m-W-b
NO COFFEE/NEAR HISTORY|m-Y-k
# souvenirs
POSTCARDS/10 FOR 49¢|p-Y-b
PENNANTS|p-W-r
STATUES/3 SIZES|m-W-g
SENT YOU HERE?/TELL THEM HI|m-P-k
T-SHIRTS/$3 PRINTED|p-O-k
# novelty
MASKS/ALL FACES|p-O-k
MAGIC TRICKS/SHOWN ONCE|m-W-k
FAKE NOSES 35¢|p-Y-r
HAND BUZZERS/NO SAMPLES|m-W-r
# printer
CARDS 1000/$7.95|t-W-k
RESUMES/WHILE U WAIT|m-Y-k
MENUS FLYERS/STATIONERY|t-B-b
TYPOS FREE|m-W-r
# typewriters
RENTALS/$8 A MONTH|t-W-k
RIBBONS/ALL MAKES|m-W-b
THE E STICKS/$20 AS IS|m-B-k
# music
GUITAR STRINGS|t-W-k
LESSONS UPSTAIRS/SORRY|m-W-b
DRUMS/TRY SOFTLY|m-Y-k
SAXOPHONE/RENT TO OWN|p-O-k
# optician
EYES EXAMINED|t-W-k
FRAMES $12 UP|m-W-b
2ND FLOOR/IF YOU CAN/READ THIS|m-W-k
SUNGLASSES/PRESCRIPTION|p-Y-k
# furniture
DINETTES $79|p-O-k
MATTRESSES/FULL $49|p-W-r
FLOOR MODELS/SAT ON|m-B-k
CARRIED UP/TO 5 FLIGHTS|m-W-k
# travel
MIAMI $99|p-Y-b
SAN JUAN/NIGHT FLIGHT|p-O-k
PASSPORTS VISAS|t-W-k
ANYWHERE BUT/AUGUST HERE|m-W-r
# tickets
SEATS TONIGHT|t-Y-k
2 ON THE AISLE|m-W-r
SOLD OUT/ASK ANYWAY|m-W-k
# guns
LICENSED DEALER|t-W-k
PERMITS CHECKED/EVERY TIME|m-W-r
CLEANING KITS|m-B-k
# hotel
ROOMS/DAY WEEK MONTH|t-W-k
VACANCY|t-Y-r
HOT PLATES/NO|m-W-k
FANS AT DESK/$1 A NIGHT|m-B-k
"""
MAXLINE, MAXLINES = 16, 4
trades, k = {}, None
for row in TEXT.strip().split("\n"):
    if row.startswith("# "): k = row[2:]; assert k not in trades, k; trades[k] = []; continue
    words, code = row.split("|"); st, sk, ink = code.split("-"); lines = words.split("/")
    trades[k].append({"id": f"card.{k}.{len(trades[k]) + 1}", "lines": lines, "style": STYLE[st], "stock": STOCK[sk], "ink": INK[ink]})
err, seen = [], {}
for t, cs in trades.items():
    if len(cs) < 3: err.append(f"{t}: fewer than 3 cards")
    for c in cs:
        w = " ".join(c["lines"])
        if w in seen: err.append(f"{c['id']}: same words as {seen[w]}")
        seen[w] = c["id"]
        if len(c["lines"]) > MAXLINES: err.append(f"{c['id']}: {len(c['lines'])} lines")
        for l in c["lines"]:
            if len(l) > MAXLINE: err.append(f"{c['id']}: '{l}' is {len(l)} characters")
            if re.search(r"[^A-Z0-9 ¢$&'.,?%-]", l.replace("LPs", "LPS").replace("45s", "45S")): err.append(f"{c['id']}: odd character in '{l}'")
n = sum(map(len, trades.values()))
doc = {"_note": "Cards taped inside shop windows, summer 1974, by trade. Built by narrative/tools/window_cards.py; edit there. No two cards have the same words. All text is ours: no brand, no telephone number. "
       "Prices follow content/shops.json and content/items where the thing is sold in the game (coffee 20¢, beer 50¢, blue plate $1.75, rye $4.50, film $4.50, fan $16); the others are estimates.",
       "_use": "`kindId` is interiors' SHOP_KIND_ID; a trade without one has no number yet. To keep a block from repeating: go along the block front in order, both sides of a corner, and give each window the next card of its trade "
       "that this block has not used; when a trade runs out, take one from `any`. Start each block at a different card (hash of the block). A window shows one card, a third of them two. "
       "In each trade the cards stand in order of use, so a smaller sheet takes the first ones.",
       "trades": [{"trade": t, **({"kindId": KIND[t]} if t in KIND else {}), "cards": cs} for t, cs in trades.items()]}
s = json.dumps(doc, ensure_ascii=False, indent=1) + "\n"; p = C / "window_cards.json"
if "--check" in sys.argv: err += [] if p.exists() and p.read_text() == s else ["window_cards.json is out of date"]
elif not err: p.write_text(s)
print(*err, sep="\n"); print(f"{n} cards, {len(trades)} trades, {len(err)} errors"); sys.exit(bool(err))
