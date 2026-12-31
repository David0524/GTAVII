#!/usr/bin/env python3
"""Names for Chelsea's stand-in shop fronts (exteriors 7's list, docs/exteriors/CHELSEA_STANDINS.md on claude/exteriors-chelsea-74, 30 Dec).
One shop to two bays, some bays kept as plain trade boards (sign starts with =). Every trade is a guess. Writes content/signs_chelsea.json.   --check
# game id | address | wall:bay width x bays ...        then   wall | bays | sign | small line"""
import difflib, json, re, sys
from pathlib import Path
C = Path(__file__).resolve().parents[2] / "content"; F = C / "signs_chelsea.json"
ROWS = '''
# 713|206 West 23rd Street|0:3.6x2
0|1-2|BLOWN INSIDE OUT|UMBRELLAS · CANES
# 2676|208-214 West 23rd Street|0:3.6x6
0|1-2|BRING YOUR OWN PAINT|UNPAINTED FURNITURE
0|3-4|STUCK ON THE E|TYPEWRITERS SOLD, RENTED, HIT
0|5-6|DIM VIEW LAMPS|LAMPS · SHADES · REWIRING
# 800|240-242 West 23rd Street|0:3.8x3
0|1|HOLD STILL|BARBER
0|2-3|TWO COATS SHORT|PAINT · WALLPAPER · LADDERS
# 1231|244-246 West 23rd Street|0:3.4x3
0|1-3|WRONG SIDE OF THE BED|MATTRESSES · FOLDING COTS
# 1730|248 West 23rd Street|0:3.4x2
0|1-2|ONE SOCK HOME|COIN LAUNDRY · LAST WASH 9 PM
# 2625|264 West 23rd Street|0:3.0x2
0|1-2|WET PETS|TROPICAL FISH · TANKS · FOOD
# 95|266 West 23rd Street|0:3.3x2
0|1-2|DAY-OLD AND PROUD|BREAD · ROLLS · PIE BY THE SLICE
# 936|294 Eighth Avenue|1:3.6x5
1|2-3|NO SPRINGS ATTACHED|UPHOLSTERY · SLIPCOVERS
1|4-5|TWO WHEELS, MOSTLY|BICYCLES · TUBES · PATCHES
# 2069|300 Eighth Avenue|1:3.6x8
1|1-2|JUST THE ONE|BAR & GRILL
1|3-4|VERTICAL HOLD|TV REPAIR · TUBES TESTED FREE
1|5-6|DRIP & SON|PLUMBING · SINKS · WASHERS
1|7-8|=STORAGE|
# 791|255-263 West 23rd Street|0:3.6x5
0|1-2|FORGOT THE DATE|FLOWERS · WIRED ANYWHERE
0|3|LAST PUFF|CIGARS · CANDY
0|4-5|TASTES LIKE BARK|HEALTH FOODS · VITAMINS
# 1857|255-263 West 23rd Street|1:3.4x2 2:3.7x5
1|1-2|SOUP'S A GUESS|LUNCHEONETTE
2|1-2|MOSTLY KNOTS|YARN · NEEDLES · PATTERNS
2|4-5|=PRINTING|
# 86|243 West 23rd Street|0:3.9x3
0|1-2|SLIGHTLY FLAT|HORNS & FIDDLES REPAIRED
0|3|=KEYS|
# 1914|235-239 West 23rd Street|0:3.5x5
0|1-2|YESTERDAY'S CHAIRS|USED FURNITURE · ESTATES BOUGHT
0|3|=TAILOR|
0|4-5|PRICE ON THE BOTTOM|CHINA & GLASS · SECONDS
# 1732|225 West 23rd Street|0:3.6x11
0|1-2|ODDS AND NO ENDS|5¢ · 10¢ · UP TO $1
0|4-5|HALF A POUND OVER|DELICATESSEN · CUT THICK
0|7-8|THE BLUNT PENCIL|STATIONERY · OFFICE FORMS
0|10-11|TWO AT BEDTIME|DRUGS · PRESCRIPTIONS
# 270|213-215 West 23rd Street|0:3.7x6
0|1-2|OUT OF BREATH|GYM SHOES · SWEATSHIRTS
0|4|=BARBER|
0|5-6|NO LIFEGUARD|SWIM TRUNKS · GOGGLES
# 889|224 Seventh Avenue|0:4.0x2 1:3.9x4
0|1-2|CORNER OF THE MOUTH|CIGARS · PIPES · CANDY
1|1-2|SQUINT NO MORE|EYEGLASSES · REPAIRS
1|3-4|=SHOE REPAIR|
# 1177|315 West 23rd Street|0:4.4x11 2:4.6x4
0|1-2|MIND THE PIANO|MOVING · STORAGE · REGRETS
0|4-5|FITS IF PUSHED|AUTO PARTS · BATTERIES
0|7-8|GUTTER & SONS|BOWLING BALLS DRILLED
0|10-11|=PARTY GOODS|
2|1-2|COLD FEET CARPETS|CARPET · LINOLEUM · REMNANTS
2|3-4|=PLUMBING|
# 2041|101-111 West 23rd Street|0:4.7x8 1:4.6x8 2:4.2x4
0|1|NEXT WINDOW|CHECKS CASHED
0|2-3|SHIRTS WITH HISTORY|MEN'S CLOSEOUTS
0|4-5|ANY TWO FOR A BUCK|BARGAIN STORE · COME IN ANYWAY
0|6|=WIGS|
0|7-8|SIT FOR A SECOND|COFFEE SHOP · COUNTER ONLY
1|1-2|LEFT THE TAGS ON|DRESSES · COATS · LAYAWAY
1|3-4|LOUDER IN BACK|STEREOS · SPEAKERS
1|5-6|=SHOES|
1|7-8|HOLD THE MUSTARD|FRANKS · HEROES · ORANGE DRINK
2|1-2|TWENTY-THIRD OPINION|PALMS & CARDS READ · ONE FLIGHT UP
# 1039|729 Sixth Avenue|0:3.6x2 1:4.8x4
0|1-2|WATER ME|HOUSE PLANTS · POTS · DIRT
1|1-2|SOMEBODY'S ATTIC|ANTIQUES · JUNK · SAME THING
1|3-4|=SIGNS|
# 1722|71 West 23rd Street|0:5.9x7 1:5.7x5 2:3.2x8
0|1|TYPED TWICE|OFFICE MACHINES · RIBBONS
0|2-3|FILED UNDER LOST|OFFICE FURNITURE · SAFES
0|4|APRONS & ALIBIS|UNIFORMS FOR EVERY TRADE
0|6-7|TAKE A TRAY|CAFETERIA · 7 TO 4
1|1-2|HUNG CROOKED|PICTURE FRAMES WHILE YOU WAIT
1|3|=NEWS|
1|4-5|CAUGHT IN MY ZIPPER|ZIPPERS · BUTTONS · SNAPS
2|1-2|=LUNCH|
# 1001|196-208 Seventh Avenue|0:4.7x4 1:4.3x4 2:4.1x8
0|1-2|SEVENTH HEAVENLY HAM|DELICATESSEN · BEER · ICE
0|3-4|WASHED UP|APPLIANCES · PARTS · SERVICE
1|1-2|NOTHING TO WEAR|LADIES' WEAR · HALF SIZES
1|3-4|=LAUNDROMAT|
2|1-2|HEAVY ON THE ONIONS|HEROES · HOT PLATES
2|5-6|=RADIATORS|
2|7-8|UNDER THE SINK|HARDWARE · PIPE CUT
# 1445|210 Seventh Avenue|0:2.2x2 1:3.8x4
0|1-2|NO SPARE KEY|LOCKSMITH · DAY & NIGHT
1|1-2|A YARD AND CHANGE|FABRICS · TRIMMINGS
1|3-4|=SHOE REPAIR|
# 1252|214-216 Seventh Avenue|0:3.3x2
0|1-2|HOME BY MIDNIGHT|BAR · TELEVISION
# 3036|226 Seventh Avenue|0:3.6x2
0|1-2|MILK, EGGS, GOSSIP|GROCERY · COLD BEER
# 2773|189 Seventh Avenue|0:3.1x2
0|1-2|DARK MEAT ONLY|POULTRY · FRESH KILLED
# 1946|191-199 Seventh Avenue|0:4.3x4
0|1-2|THE SAGGING SHELF|USED BOOKS · PULP · MAPS
0|3-4|STEAMED AGAIN|FRENCH CLEANERS · SHIRTS
# 3058|209 Seventh Avenue|0:1.9x2 1:4.3x4
0|1-2|OUCH DRUGS|PRESCRIPTIONS
1|1-2|GROUNDED|ELECTRICAL SUPPLIES · FUSES
1|3-4|=TAILOR|
# 1692|211 Seventh Avenue|0:2.3x2
0|1-2|THE SHORT END|LUMBER CUT TO SIZE
# 238|245-251 Seventh Avenue|0:4.2x6 1:3.8x5
0|1-2|BORROWED MINK|FURS · REMODELED · STORED
0|3|BUTTER FIRST|ROLLS · COFFEE TO GO
0|4-5|ONE BUTTON MISSING|BUTTONS · BUCKLES · THREAD
0|6|=CIGARS|
1|1-2|HEAVY HANGERS|RACKS · HANGERS · HAND TRUCKS
1|4-5|LAST YEAR'S COLLAR|FUR SCRAPS BOUGHT
# 3189|257 Seventh Avenue|0:3.1x2
0|1-2|POINTY END DOWN|SCISSORS · KNIVES SHARPENED
# 3112|259 Seventh Avenue|0:2.9x2
0|1-2|EAT OVER THE BAG|SANDWICHES · SODA
# 3104|261 Seventh Avenue|0:3.8x2
0|1-2|TREADLE LIGHTLY|SEWING MACHINES · PARTS
# 739|283-285 Seventh Avenue|0:4.3x3 1:4.2x7
0|1|=LININGS|
0|2-3|THE TICKLISH NECK|FUR COLLARS · CUFFS · TAILS
1|1-2|PAID ON FRIDAY|BAR & GRILL · HOT LUNCH
1|4-5|CEDAR AND MOTHBALLS|COLD STORAGE FOR FURS
1|7|=LUNCH|
# 244|291-293 Seventh Avenue|0:3.7x3
0|1-2|WHOSE FOX IS THIS|FURS · WHOLESALE ONLY
0|3|=THREAD|
# 2349|297 Seventh Avenue|0:3.1x2
0|1-2|SHEARED TWICE|LAMBSKINS · SHEARLING
# 1301|299 Seventh Avenue|0:4.0x5 1:3.4x2
0|1-2|BOLT FROM THE BACK|WOOLENS · JOB LOTS
0|3|=NEWS|
0|4-5|THIRD CUP'S COLD|COFFEE SHOP · DELIVERIES UP
1|1-2|=FREIGHT|
# 920061|207 Seventh Avenue|0:2.4x2 1:3.5x4
0|1-2|STALE JOKES|TRICKS · NOVELTIES · MASKS
1|1-2|=AWNINGS|
# 920063|205 Seventh Avenue|0:2.4x2
0|1-2|STILL TACKY|PAINTS · BRUSHES
# 920062|203 Seventh Avenue|0:2.5x2
0|1-2|WITH BEANS|RICE PLATES · COFFEE
# 920064|201 Seventh Avenue|0:2.5x2
0|1-2|COME AGAIN?|HEARING AIDS · BATTERIES
# 934|165 West 23rd Street|0:7.0x1
0|1|THE BOSS'S OLD DESK|DESKS · FILES · CHAIRS THAT STILL TURN
# 1950|167 West 23rd Street|
-|-|STIR IT YOURSELF|COFFEE 20¢ · SPOON ON REQUEST
# 1983|169 West 23rd Street|
-|-|ONE MORE WINTER|SOLES · HEELS · HONEST OPINIONS
# 925|163 West 23rd Street|
-|-|WOBBLES A LITTLE|TABLES · STOOLS · RESTAURANT SUPPLY
# 4108|256-262 West 23rd Street|
-|-|BOX IS DENTED|APPLIANCES · THE REST IS FINE
# 1099|328-334 Eighth Avenue|
-|-|ONE BAD WHEEL|GROCERIES · CARTS PULL LEFT
# 3071|183 Ninth Avenue|
-|-|WEIGH MY THUMB|MEATS · POULTRY · IT'S FREE
# 3740|187 Ninth Avenue|
-|-|=LAUNDRY|
# 920055|306 Eighth Avenue|
-|-|EVERY OTHER LAMP|LIGHTING FIXTURES
# 920056|320 Eighth Avenue|
-|-|STANDING ROOM CHAIRS|CHAIRS & TABLES FOR HIRE
# 920060|112-118 West 25th Street|
-|-|BOXED IN|CARTONS · TWINE · TAPE
'''
have, err, L, W = {}, [], [], {}
def walk(o, f):
    if isinstance(o, dict):
        for k in ("name", "sign"):
            if isinstance(o.get(k), str): have[o[k].split(" · ")[0].lower()] = f
        for v in o.values(): walk(v, f)
    elif isinstance(o, list):
        for v in o: walk(v, f)
for f in [*C.glob("signs_*.json"), C / "brands.json", C / "businesses.json", C / "shops.json"]:
    if f != F: walk(json.loads(f.read_text()), f.stem)
plain = []
for l in ROWS.strip().split("\n"):
    if l[0] == "#":
        h, a, w = l[2:].split("|"); taken = set()
        W = {x[0]: (float(x[2:].split("x")[0]), int(x.split("x")[1])) for x in w.split()}; continue
    f, b, s, w = l.split("|"); key = {"mapIds": [int(h)], "address": a}
    if f != "-":
        n = [int(x) for x in b.split("-")]; n = list(range(n[0], n[-1] + 1)); m = W[f][0] * len(n); fit = int((m - .5) * 3 + 1)
        if n[-1] > W[f][1] or taken & {(f, x) for x in n}: err.append(f"bays: {h} {f} {b}")
        taken |= {(f, x) for x in n}; key |= {"wall": int(f), "firstBay": n[0], "bays": len(n)}
        if len(s.lstrip("=")) > fit or len(w) > 2 * fit: err.append(f"too long for {m:.1f} m ({fit}): {s} / {w}")
    if s[0] == "=": plain.append({**key, "trade": s[1:]}); continue
    if s.lower() in have or s in [x["sign"] for x in L]: err.append(f"used: {s} ({have.get(s.lower())})")
    m = difflib.get_close_matches(s.lower(), have, 1, 0.82)
    if m: err.append(f"like: {s} / {m[0]} ({have[m[0]]})")
    L.append({"id": "shopsign.chelsea_" + re.sub(r"[^a-z0-9]+", "_", s.lower().replace("'", "")).strip("_"), **key, "sign": s, "small": w})
out = json.dumps({"_note": "Built by narrative/tools/build_chelsea.py; edit there. Invented names for Chelsea shop fronts that were stand-ins. `wall` is the face in exteriors 7's list, `firstBay` counts from 1, left to right for somebody standing in front; rows without a wall are fronts drawn by hand. Every trade is a guess. `plain`: bays that keep a board with only the trade. Bays named nowhere stay as they are: dark, or somebody's back room.", "shops": L, "plain": plain}, ensure_ascii=False, indent=1) + "\n"
if "--check" in sys.argv: err += [f"{F.name} is out of date"] * (not F.exists() or F.read_text() != out)
elif not err: F.write_text(out)
print(*err, sep="\n"); print(f"chelsea: {len(L)} names, {len(plain)} plain boards, {len(err)} errors"); sys.exit(bool(err))
