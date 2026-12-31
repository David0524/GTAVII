#!/usr/bin/env python3
"""Invented shops for the new and redrawn houses east of Broadway (oversight, 25 Dec), house by house, after docs/research/buildings/NEW_HOUSES_EAST.md on
claude/building-research-74. Writes content/signs_east.json and narrative/SHOPS_EAST.md.   --check
map ids | address | trade | sure (assumed = our guess after the block's trade; later = the trade is on a photograph of the 1980s) | sign | one line for the window | hours | days | food: avenue and cross street"""
import difflib, json, re, sys
from pathlib import Path
R = Path(__file__).resolve().parents[2]; C = R / "content"; F = C / "signs_east.json"; P = R / "narrative/SHOPS_EAST.md"
A = {"exteriors 1": '''
3109|168 Fifth Avenue|handbags, wholesale|assumed|CLASP & HANDLE|NOTHING IN THEM YET|09:00-17:30|mon-fri|
2560|1115 Broadway, W 25th St|novelties, wholesale|assumed|GAG ORDER NOVELTY|TWELVE LAUGHS MINIMUM|09:00-17:30|mon-fri|
4355|1107 Broadway, W 24th St|cigars and papers, under the toy showrooms|assumed|THE SHOWROOM SMOKE|FOR BUYERS WHO NEED A MINUTE|07:30-18:30|mon-fri|
2852|1141-1143 Broadway, W 26th St|luncheonette|assumed|ELBOWS IN LUNCH|FOURTEEN STOOLS. TWELVE ELBOWS|06:30-17:00|mon-sat|Fifth 26
357|20 East 23rd Street|stationery and artists' supplies|assumed|BLOT & BLOTTER|INK · PENS · SECOND THOUGHTS|09:00-18:00|mon-sat|
358|22 East 23rd Street|coffee shop|later|CHOCK FULL O' NERVES|COFFEE. SLEEP LATER|06:30-20:00|mon-sat|Fifth 23
245|21 East 26th Street|tailor|assumed|HEM & HAW TAILORS|HEMS TODAY · HAWS TOMORROW|08:30-18:00|mon-sat|
2371|16 West 21st Street|parking garage|assumed|LAST ONE IN GARAGE|FIRST ONE OUT. SORRY|07:00-22:00|daily|
3825|41 West 21st Street|plumber's shop|later|DRIP DEFERRED|PLUMBING · WE'LL BE THERE TUESDAY|08:00-17:00|mon-fri|
3587|18 West 23rd Street|fabric remnants|assumed|THE ODD YARD|ENDS OF BOLTS · ENDS OF ENDS|09:30-18:00|mon-sat|
987|67 West 23rd Street (may still be a building site)|shoe repair|assumed|LEFT SHOE FIRST|RIGHT ONE THURSDAY|08:00-18:00|mon-sat|
3029|41 East 21st Street|printer|assumed|PROOF & REPROOF|TYPOS FIXED. SOME ADDED|08:30-17:00|mon-fri|
3972 900052 900053|41-45 East 22nd Street|photographers' supplies|assumed|THE DIM ROOM|FILM · PAPER · KNOCK FIRST|09:00-18:00|mon-sat|
900103|48 West 27th Street|florists' supplies|assumed|WIRE & MOSS|EVERYTHING BUT THE FLOWER|05:30-14:00|mon-sat|
''', "exteriors 4": '''
2623|14 East 39th Street|eyeglasses|assumed|BETTER ONE OR TWO|EYES EXAMINED · TAKE YOUR TIME|09:00-18:00|mon-sat|
115|26 East 42nd Street|roast beef sandwiches|later|HOT & SLICED|ROAST BEEF ON A ROLL $1.10|07:00-21:00|daily|Madison 42
216|5 East 44th Street|neckties|assumed|KNOT TOO TIGHT|TIES $3 · KNOTS SHOWN FREE|09:30-18:00|mon-sat|
5002|340 Madison Avenue, E 43rd St|luncheonette|assumed|HOLD MY CALLS|LUNCH. WE SEND IT UP|06:30-18:00|mon-fri|Madison 43
900088|425-429 Fifth Avenue, E 38th St|sandwich shop|assumed|THE POLITE SANDWICH|NO CRUSTS. NO COMMENTS|07:30-18:30|mon-sat|Fifth 38
900072|136 West 42nd Street|wigs and mustaches|assumed|WIG & WHISKER|TRY IT ON. ASK A FRIEND|10:00-20:00|mon-sat|
900056|516 Fifth Avenue, W 43rd St|travel agency|assumed|CLOUD NINE-FIFTEEN|LEAVES AT 9:15, MORE OR LESS|09:00-17:30|mon-fri|
900057|518 Fifth Avenue|jewelry|assumed|ALMOST GOLD|FILLED · PLATED · HONEST ABOUT IT|10:00-18:00|mon-sat|
900058|520 Fifth Avenue|cafeteria|assumed|TRAY NUMBER NINE|POINT. SLIDE. PAY|07:00-20:00|daily|Fifth 43
900054|24 East 42nd Street|tobacconist|assumed|THE QUIET PIPE|TOBACCO · LIGHTERS · PEACE|08:00-19:00|mon-sat|
900055|22 East 42nd Street|lunch counter|later|SEVEN MINUTE LUNCH|YOUR TRAIN'S AT 12:52|06:30-20:00|mon-sat|Madison 42
900007|51 East 42nd Street, Vanderbilt Ave|drugstore|assumed|COMMUTER'S HEADACHE|ASPIRIN · PAPERS · FILM|07:00-20:30|mon-sat|
900113|7 West 44th Street|barber|assumed|A LITTLE OFF|JUST THE SIDES. WE HEARD YOU|08:00-18:00|mon-sat|
900114|8 West 45th Street|restaurant|later|THE EARLY CURTAIN|DINNER AT FIVE · OUT BY EIGHT|11:30-22:00|mon-sat|Fifth 45
900115|12 West 45th Street|secondhand books|assumed|SLIGHTLY READ|SOME PAGES TURNED DOWN|10:00-18:30|mon-sat|
900117|16 West 45th Street|men's jackets|later|HALF PAST TWEED|JACKETS FOR AFTER LUNCH|09:30-18:00|mon-sat|
900105|347 Madison Avenue, E 45th St|briefcases|assumed|BRIEF & CASE|LOCKS TWICE. OPENS ONCE|09:00-18:00|mon-fri|
900106|343-345 Madison Avenue|bar and grill|assumed|THE LONG LUNCH|IT'S A MEETING IF SOMEBODY PAYS|11:30-23:00|mon-fri|Madison 44
900107|341 Madison Avenue, E 44th St|bank branch|assumed|PENNYWEIGHT TRUST|WE COUNT IT TWICE|09:00-15:00|mon-fri|
any front, E 38th-40th St|Madison Avenue, a front without a sign|delicatessen|assumed|SOLID RYE DELI|IT STANDS UP BY ITSELF|06:30-18:30|mon-fri|Madison 39
''', "exteriors 6": '''
5619|250-252 Fifth Avenue, W 28th St|bank|later|THRIFT & VAULT|TEN TO THREE. DON'T RUN|10:00-15:00|mon-fri|
900032|264 Fifth Avenue, W 29th St|coffee shop|assumed|THE BOTTOM CUP|REFILLS TILL YOU SAY WHEN|06:30-19:00|mon-sat|Fifth 29
3981|292 Fifth Avenue|linens|assumed|HOSPITAL CORNERS|SHEETS, FOLDED BY AN EXPERT|09:00-17:30|mon-sat|
900035|294 Fifth Avenue|brassware|assumed|BRASS TACT|CANDLESTICKS IN PAIRS, LIKE PEOPLE|09:00-17:30|mon-sat|
900036|296 Fifth Avenue|china figures|assumed|THE CHINA SPANIEL|HE SITS. HE STAYS. $6|09:00-17:30|mon-sat|
900038|314 Fifth Avenue|pizza|later|THE LEANING SLICE|SLICE 40¢ · EAT IT STANDING|10:00-21:00|daily|Fifth 32
2835|321 Fifth Avenue|umbrellas|assumed|THE DRY SPELL|BUY IT BEFORE IT RAINS|09:30-18:00|mon-sat|
2834|323-325 Fifth Avenue, first of three fronts|sweaters|assumed|MOTH DIVIDENDS|WOOL IN AUGUST / YOU'LL SEE|09:30-18:00|mon-sat|
2834|323-325 Fifth Avenue, second of three fronts|shoes|assumed|HALF SIZE OFF|THEY STRETCH / SO DO WE|09:30-18:00|mon-sat|
2834|323-325 Fifth Avenue, third of three fronts|notions|assumed|NO BIG IDEAS|BUTTONS · PINS / SMALL THINGS|09:00-17:30|mon-sat|
900068|329 Fifth Avenue|Oriental rugs|assumed|THE COMBED FRINGE|WE COMB THEM. EVERY MORNING|09:30-18:00|mon-sat|
4130|335-339 Fifth Avenue, E 33rd St|souvenirs|assumed|LOOK UP GIFTS|THE BUILDING, IN EIGHT SIZES|09:00-21:00|daily|
190|1-3 East 35th Street|buttons and trimmings|assumed|POPPED OFF BUTTONS|ONE MISSING? WE HAVE IT|09:00-17:30|mon-sat|
3137|373 Fifth Avenue, E 35th St|coffee shop|assumed|THE ELEVEN O'CLOCK|COFFEE 20¢ · SOMETHING WITH IT 35¢|06:30-19:00|mon-sat|Fifth 35
1556|375 Fifth Avenue|shirts|assumed|OFF HIS BACK|SHIRTS / HE HAS OTHERS|09:30-18:00|mon-sat|
1925|377 Fifth Avenue|handbags|assumed|NOTHING IN IT|HANDBAGS / LOOK INSIDE|09:30-18:00|mon-sat|
662|379 Fifth Avenue|fabrics, by the yard and remnants|assumed|SHORT MEASURE|BY THE YARD / OR NEARLY|09:30-18:00|mon-sat|
1441|384 Fifth Avenue, black band two stories up|records and tapes|assumed|SKIPS A LITTLE|RECORDS · TAPES / SO DOES LIFE|10:00-19:00|mon-sat|
940064|406 Fifth Avenue, W 37th St, white corner store|curtains|assumed|NO PEEKING|CURTAINS / ALL LENGTHS|09:30-18:00|mon-sat|
1364|385 Fifth Avenue, E 36th St, the corner|luggage|assumed|LOST IN TRENTON|BAGS THAT GET THERE / YOU MIGHT NOT|09:30-18:00|mon-sat|
1623|381-385 Fifth Avenue, white modern front|umbrellas|assumed|LEFT IN CAB|BUY TWO / LEAVE ONE|09:30-18:00|mon-sat|
1036|381-385 Fifth Avenue, dark iron front|lamps and shades|assumed|ONE BULB SHORT|LAMPS · SHADES / BULBS EXTRA|09:30-18:00|mon-sat|
1364|385 Fifth Avenue, over the bronze house door|office building (Lisle & Associates, 11th floor)|assumed|PROBITY BLDG|OFFICES|08:00-18:00|mon-fri|
4102|6-8 East 37th Street|lamps|assumed|SHADES STRAIGHTENED|WHILE YOU HOLD THE LAMP|09:30-18:00|mon-sat|
3947|16-18 East 30th Street|giftware importer|assumed|CRATE OF BELLS|TO THE TRADE · EVERY ONE RINGS|09:00-17:00|mon-fri|
4080|273 Fifth Avenue|silverplate|assumed|SILVER PLATITUDES|TRAYS · CUPS · CONGRATULATIONS|09:30-17:30|mon-sat|
900005|279 Fifth Avenue|towels|assumed|FLUFF & NAP TOWELS|SOFTER ON ONE SIDE|09:00-17:30|mon-fri|
900006|277 Fifth Avenue|cutlery|assumed|SALAD FORKS ONLY|KNIVES IN THE BACK. OF THE SHOP|09:00-17:30|mon-sat|
152|285-299 Fifth Avenue|handkerchiefs|assumed|A DOZEN HANKIES|SOLD DRY|09:00-17:30|mon-fri|
4067|9 East 30th Street|old Oriental rugs|later|THREADBARE & PROUD|THEY'RE OLD. THAT'S THE PRICE|10:00-17:30|mon-sat|
3516|48 East 29th Street|locksmith|assumed|THE EXTRA KEY|KEYS 35¢ · WE WON'T ASK|08:00-18:00|mon-sat|
900040|46 East 29th Street|luncheonette|assumed|SOUP THEN PIE|IN THAT ORDER|07:00-16:00|mon-fri|Madison 29
900041|44 East 29th Street|sign painter|later|THE SMALL SIGN SHOP|WE MEANT TO MAKE OURS BIGGER|08:30-17:00|mon-fri|
900042|36 East 29th Street|rubber stamps and seals|later|PAID IN FULL STAMPS|ALSO: VOID · RUSH · SORRY|08:30-17:00|mon-fri|
900043|34 East 29th Street|carpets|later|WALL TO ALMOST WALL|REMNANTS, MEASURED TWICE|09:00-18:00|mon-sat|
900044|30 East 29th Street|small hotel|later|HOTEL TIPTOE|ROOMS · QUIET AFTER TEN|00:00-23:59|daily|
3517|414 Park Avenue South|used office furniture|assumed|DESKS BY THE POUND|DRAWERS CHECKED FOR LETTERS|09:00-17:30|mon-fri|
3518|416 Park Avenue South|typewriter repairs|assumed|THE STUCK KEY|TYPEWRITERS M NDED|08:30-17:30|mon-fri|
900039|418 Park Avenue South|delicatessen|assumed|PAPER PLATE DELI|HEAVY SANDWICH? TAKE TWO PLATES|06:30-18:00|mon-sat|
3475|110 Madison Avenue|copying and carbon supplies|assumed|THE FOURTH COPY|YOU CAN NEARLY READ IT|08:30-17:30|mon-fri|
900047|126 Madison Avenue|delicatessen|later|THE WIDE PICKLE|HALF SOURS 10¢ · WHOLE ONES ARGUE|06:30-18:30|mon-sat|Madison 31
900048|132 Madison Avenue, E 31st St|lighting showroom|assumed|THE TALL LAMP|PLEASE MIND THE CORD|09:00-17:30|mon-fri|
900060|143 Madison Avenue|office chairs|assumed|THEY SWIVEL|TRY ONE. NOT ALL DAY|09:00-17:30|mon-fri|
319|145 Madison Avenue|portrait studio|later|LOOK NATURAL STUDIO|PASSPORTS · PORTRAITS · CHINS|09:30-17:30|mon-sat|
913|32 East 32nd Street|clock repairs|assumed|SPRING FORWARD CLOCKS|WE ALSO FALL BACK|09:00-17:00|mon-fri|
900069|21 East 33rd Street|picture frames|assumed|HOLD STILL FRAMES|HANG IT STRAIGHT YOURSELF|09:30-18:00|mon-sat|
900070|172 Madison Avenue, E 33rd St|coffee shop|assumed|TWO BOOTHS LEFT|ONE, IF YOU'RE ALONE|06:30-19:00|mon-sat|Madison 33
900071|176 Madison Avenue|pens|assumed|NOT FOR LENDING|FINE PENS · REPAIRS · REVENGE|09:30-17:30|mon-fri|
5268|178 Madison Avenue, E 34th St|cigar stand|assumed|CORNER OFFICE CIGARS|PROMOTED? TWO FOR 50¢|07:30-19:00|mon-fri|
3856|47 East 34th Street|cards and gifts|later|SOMEBODY'S BIRTHDAY|CARDS · GIFTS · LAST-MINUTE HELP|09:00-19:00|mon-sat|
900084|49 East 34th Street|drugstore|assumed|THE OTHER ASPIRIN|WORKS ABOUT THE SAME|08:00-20:00|mon-sat|
900087|218 Madison Avenue, E 36th St|tearoom|assumed|THE SMALL TEAPOT|SANDWICHES CUT IN FOUR|08:00-17:00|mon-sat|Madison 36
''', "exteriors 1, W 23rd Street from Fifth to Sixth": '''
3742|186 Fifth Avenue, W 23rd St, the corner|frankfurter and juice counter|later|FRANKLY ORANGE|EAT IT HERE. HERE IS THE SIDEWALK|07:00-01:00|daily|Fifth 23
669|12 West 23rd Street|marbles and small toys, wholesale|assumed|LOSE YOUR MARBLES|BY THE SACK · BY THE GROSS|09:00-17:30|mon-fri|
1197|14 West 23rd Street|upholstery cloth|assumed|THE PLUMP CUSHION|SPRINGS TIED WHILE YOU SIT|09:00-18:00|mon-sat|
2442|16 West 23rd Street|copying and printing|later|SAME THING AGAIN|COPIES 10¢ · COPIES 10¢|08:30-18:00|mon-fri|
1923|20 West 23rd Street|trusses and canes|assumed|STAND UP STRAIGHT|CANES · BRACES · ENCOURAGEMENT|09:00-17:30|mon-sat|
3409|22 West 23rd Street|hamburgers|later|SQUASHED & SERVED|BURGER 45¢ · PRESSED WHILE YOU WAIT|07:00-22:00|daily|
3651|24 West 23rd Street|pianos, secondhand|assumed|MOST OF THE KEYS|UPRIGHTS FROM $90 · STOOLS EXTRA|10:00-18:00|mon-sat|
3242|26 West 23rd Street|dance and theater shoes|assumed|TAP TWICE|TAPS PUT ON · TAPS TAKEN OFF|10:00-18:00|mon-sat|
1462|28-30 West 23rd Street|office paper, wholesale|assumed|REAM & REASON|FIVE HUNDRED SHEETS. COUNT THEM|09:00-17:00|mon-fri|
2395|32-46 West 23rd Street, one of its shops|bargain housewares|assumed|LIDS WITHOUT POTS|POTS WITHOUT LIDS: IN BACK|09:00-19:00|mon-sat|
3715|23 West 23rd Street|stamps and coins|assumed|LICKED ONCE STAMPS|STAMPS · COINS · PLEASE DON'T BLOW|10:00-17:30|mon-sat|
3272|25 West 23rd Street|bar|assumed|DOWN FOR NINE|BEER 50¢ · FIGHTS ON FRIDAY|11:00-03:00|daily|
3782|27-33 West 23rd Street, one of its shops|luggage|assumed|SIT ON IT LUGGAGE|IT CLOSES. SIT HARDER|09:30-18:30|mon-sat|
3675|43-47 West 23rd Street|artificial flowers|assumed|NEVER NEEDS WATER|ROSES 15¢ · DUST THEM SUNDAYS|09:00-17:30|mon-fri|
1287|61-65 West 23rd Street|sewing machines|assumed|BOBBIN'S ON BACKWARD|REPAIRED · RENTED · FORGIVEN|09:00-18:00|mon-sat|
3330|69 West 23rd Street|coffee shop|assumed|THE SECOND BREAKFAST|EGGS ANY WAY. PICK ONE|06:00-20:00|daily|
''', "exteriors 6, fourteen more on Fifth": '''
900109|446 Fifth Avenue|radios, records and stereo|assumed|WOOFER & SON|HEAR IT HERE. NEIGHBORS LATER|09:30-19:00|mon-sat|
900110|448 Fifth Avenue|leather goods|assumed|TANNED INDOORS|BELTS · WALLETS · CASES|09:30-18:00|mon-sat|
494|275 Fifth Avenue|cloth, by the yard and the bolt|assumed|SELVAGE RIGHTS|WOOLENS · LININGS · FINDERS KEEPERS|09:00-17:30|mon-fri|
2066|271 Fifth Avenue|Oriental rugs|assumed|PULLED FROM UNDER|RUGS · PLEASE STEP OFF FIRST|09:30-17:30|mon-sat|
536|386-390 Fifth Avenue, W 36th St|ladies' coats and suits|assumed|DART & LAPEL|LADIES' COATS · JULY PRICES|09:30-18:00|mon-sat|
3317|282 Fifth Avenue, W 30th St; one name over two boards: FULL SET and LESS ONE|china and crystal|assumed|FULL SET LESS ONE|SERVICE FOR ELEVEN, $48|09:00-17:30|mon-sat|
2655|290 Fifth Avenue|handbags|assumed|KEYS IN THERE|SOMEWHERE. KEEP LOOKING|09:30-18:00|mon-sat|
3325|255-257 Fifth Avenue, left shop|trophies and cups|assumed|SECOND PLACE|ENGRAVED: YOU NEARLY HAD IT|09:00-17:30|mon-fri|
no id, see SECOND PLACE|255-257 Fifth Avenue, right shop|small gifts and novelties|assumed|SHOULDN'T HAVE|GIFTS · NOVELTIES · RECEIPTS|09:30-18:00|mon-sat|
no id, see SECOND PLACE|255-257 Fifth Avenue, second floor, gold on the glass|bookkeepers|assumed|TALLY & TALLY|BOOKKEEPERS|09:00-17:00|mon-fri|
free|389 Fifth Avenue|stationery|assumed|DEAR SIR OR|STATIONERY / MADAM, TOO|09:30-18:00|mon-sat|
free|391 Fifth Avenue|gifts|assumed|SHE HAS ONE|GIFTS / GET TWO|09:30-18:00|mon-sat|
947|392 Fifth Avenue, W 36th St|ladies' sportswear|assumed|NEVER SWEATS|SPORTSWEAR FOR SITTING|09:30-18:00|mon-sat|
no id, one door up from W 36th St|394 Fifth Avenue, a very narrow house|hosiery|assumed|LEG ROOM|STOCKINGS · 3 PAIRS $2|09:30-18:00|mon-sat|
no id, two doors up from W 36th St|396 Fifth Avenue|cameras|assumed|HEADS CUT OFF|CAMERAS · FILM · ADVICE|09:30-18:30|mon-sat|
no id, three doors up from W 36th St|398 Fifth Avenue|ladies' shoes|assumed|BREAK THEM IN|LADIES' SHOES · BANDAGES|09:30-18:00|mon-sat|
free|420 Lexington Avenue, E 43rd to E 44th St|hats|assumed|HAT IN HAND|HATS|09:30-18:00|mon-sat|
free|254 Fifth Avenue, black front, white letters|sun hats|assumed|ALL BRIM|SUN HATS / ROOM FOR ONE UNDER|09:30-18:00|mon-sat|
free|306 Fifth Avenue|lamps|assumed|DIM VIEW|LAMPS / BRIGHTER AT HOME|09:30-18:00|mon-sat|
any front, E 40th-46th St|Madison or Fifth Avenue, E 40th to E 46th St, a front without a sign|office stationery|assumed|CC EVERYBODY|CARBONS · ENVELOPES / ALIBIS|08:30-17:30|mon-fri|
any front, E 40th-46th St|Madison or Fifth Avenue, E 40th to E 46th St, a front without a sign|shoeshine and heels|assumed|STAND STILL|SHINES 50¢ / OTHER FOOT|07:30-18:00|mon-fri|
any front, E 40th-46th St|Madison or Fifth Avenue, E 40th to E 46th St, a front without a sign|coffee, takeout|assumed|TO GO ALREADY|COFFEE 20¢ / LID EXTRA|06:30-17:00|mon-fri|Madison 42
any front, E 40th-46th St|Madison or Fifth Avenue, E 40th to E 46th St, a front without a sign|watches and repairs|assumed|TEN TO FIVE|WATCHES / STILL TEN TO FIVE|09:00-17:30|mon-fri|
any front, E 40th-46th St|Madison or Fifth Avenue, E 40th to E 46th St, a front without a sign|optician|assumed|LINE FOUR|EYEGLASSES / TRY LINE THREE|09:00-18:00|mon-sat|
free|122 East 42nd Street, Lexington side|shoes|assumed|OTHER SHOE|SHOES / SOLD IN PAIRS|09:30-18:00|mon-sat|
free|122 East 42nd Street, 42nd St side|pipes and tobacco|assumed|ALMOST QUIT|PIPES / TOBACCO|09:30-18:00|mon-sat|
free|60 East 42nd Street, 42nd St side|shirtmaker|assumed|NEARLY YOURS|SHIRTMAKER / TWO FITTINGS|09:30-18:00|mon-sat|
free|60 East 42nd Street, 42nd St side|travel agency|assumed|GO ON THEN|TRAVEL / ONE WAY OR BOTH|09:30-18:00|mon-sat|
'''}
NONE = {"exteriors 6, fourteen more on Fifth": "the two five-and-tens at E 39th and W 39th Street are brands, WOOLGATHER'S (2433) and EGRESS (900111), in content/brands.json. The small shops beside LOOK UP GIFTS (4130) keep plain trade boards: LUGGAGE, NECKTIES, CHINA, STATIONERY",
        "exteriors 1, W 23rd Street from Fifth to Sixth": "39-41 (3432) and 56-62 (3863, 3864): parking lots, by building research; 35-37 (3905), 48-54 (263), 49-51 (1408), 53-57 (2951) and 71 West 23rd Street (1722): office lobbies, a plain door; 18 and 67 West 23rd Street are named above",
        "exteriors 1": "25 East 22nd Street (2837): offices, a plain door",
        "exteriors 4": "424-434 Fifth Avenue (1850): LORDLING & TAILOR, already named; 5 East 42nd Street (165): offices; 23 East 39th Street (3405): a house; 136-138 West 44th Street (4115): a club or hotel; 14 West 45th Street (900116): no photograph; Lexington and Third Avenue (3950, 5748, 5818, 900120): outside the playable map",
        "exteriors 6": "281 Fifth Avenue (4030): NOSHMAN, already named; 15-19 East 30th Street (3934, 900046), 43-45 East 30th Street (237), 30 East 31st Street (3943), 20 and 22 East 31st Street (900050, 900049): offices or not known; East 35th Street houses (4090, 4091, 900085, 900086, 4092) and 56-58 Park Avenue (3835, 900108): no shops"}
BOARD = {"FRANKLY ORANGE": {"band": "FRANKLY ORANGE · FRANKFURTERS · HAMBURGERS · COLD DRINKS", "prices": ["FRANK 35¢", "WITH KRAUT 40¢", "HAMBURGER 45¢", "ORANGE DRINK 20¢", "LARGE 30¢", "GRAPE, SAME PRICE", "COFFEE 20¢"], "cards": ["THE FRANK IS FRANK", "THE ORANGE IS MOSTLY ORANGE", "NO STOOLS. NO WAITING"],
  "look": "A light box band runs round the corner, orange letters on cream; bulbs over an open counter, two drink tanks turning, a roller grill in the window. Its own colors: never orange with white and green, never a checkered band."}}  # a light band with Frankfurter and Hamburger ran round this corner in 1979 (building research, block 824)
FIXED = [("Fifth", 30, "NOSHMAN")]; END = {"Fifth": (23, 43), "Madison": (26, 43)}; BLOCK = 80.5  # metres from street to street
shops, err, food = [], [], list(FIXED)
for who, rows in A.items():
    for l in rows.strip().split("\n"):
        ids, a, t, s, sign, win, h, days, f = l.split("|")
        x = {"id": "shopsign.east_" + re.sub(r"[^a-z0-9]+", "_", sign.lower().replace("'", "")).strip("_"), "builder": who.split(",")[0], "mapIds": [int(i) for i in ids.split()] if ids[0].isdigit() else [], "address": a, "trade": t, "sure": s,
             "group": who, "sign": sign, "window": win, "hours": h.split("-"), "days": days}
        if sign in BOARD: x["board"] = BOARD[sign]
        if f: av, st = f.split(); x["food"] = True; food.append((av, int(st), sign))
        elif re.search(r"deli|coffee|lunch|pizza|restaurant|burger", t): x["food"] = True
        shops.append(x)
have = {str(x.get(k, "")).lower(): f for f in ("garment", "tenderloin", "fifth", "avenues") for x in json.loads((C / f"signs_{f}.json").read_text())["shops"] for k in ("name", "sign")}
have |= {b["name"].lower(): "brands" for b in json.loads((C / "brands.json").read_text())["brands"]}
seen = [x["sign"] for x in shops]; ids = [i for x in shops for i in x["mapIds"]]
err += [f"used: {n} ({have.get(n.lower(), 'twice')})" for n in seen if (n.lower() in have and n != "CHOCK FULL O' NERVES") or seen.count(n) > 1]
words = lambda n: " ".join(re.findall(r"[a-z0-9]+", n.lower())[:3])
near = {words(n): n for n in have if len(words(n).split()) > 1}
err += [f"too near: {n} / {near[words(n)]}" for n in seen if n != "CHOCK FULL O' NERVES" and words(n) in near]
err += [f"like: {n} / {m[0]}" for n in seen if n != "CHOCK FULL O' NERVES" for m in [difflib.get_close_matches(n.lower(), have, 1, 0.8)] if m]
TWICE = {2834, 1364}  # one house, several fronts (exteriors 6, 30 Dec)
err += [f"map id twice: {i}" for i in set(ids) - TWICE if ids.count(i) > 1]
err += [f"long: {x['sign']} / {x['window']}" for x in shops if len(x["sign"]) > 21 or len(x["window"]) > 36]
gaps = []
for av, (a, b) in END.items():
    st = sorted({s for v, s, _ in food if v == av})
    far = max([(st[0] - a) * BLOCK, (b - st[-1]) * BLOCK] + [(q - p) * BLOCK / 2 for p, q in zip(st, st[1:])]); gaps.append((av, a, b, st, round(far)))
out = json.dumps({"_note": "Built by narrative/tools/build_east.py; edit there. Invented shops for the new houses east of Broadway. `sure`: assumed = our guess after the block's trade; later = the trade is seen on a photograph of the 1980s. None is proven for 1974. `sign` goes over the shop, `window` is one line in the window.", "shops": [{k: v for k, v in x.items() if k != "group"} for x in shops]}, ensure_ascii=False, indent=1) + "\n"
md = ["# Shops for the new houses east of Broadway, and W 23rd Street to Sixth", "", "> Built by `narrative/tools/build_east.py`; don't edit by hand. For programs: `content/signs_east.json`.", "",
      "Every name is invented and every shop is assumed; where it says *later*, the trade (not the name) is seen on a photograph of the 1980s. Hours and prices are our estimates.", ""]
for who in A:
    md += [f"## {who}", "", "| Map id | Address | Trade | Sign | In the window | Open |", "|---|---|---|---|---|---|"]
    md += [f"| {' '.join(map(str, x['mapIds'])) or 'free'} | {x['address']} | {x['trade']}{' *(later)*' if x['sure'] == 'later' else ''} | **{x['sign']}** | {x['window']} | {'-'.join(x['hours'])}, {x['days']} |" for x in shops if x["group"] == who]
    md += [""] + [z for x in shops if x["group"] == who and "board" in x for z in (f"**{x['sign']}**, light band: {x['board']['band']}. Price board: {' · '.join(x['board']['prices'])}. Cards: {' · '.join(x['board']['cards'])}. {x['board']['look']}", "")] + [f"No shop: {NONE[who]}.", ""]
md += ["## Something to eat", ""] + [f"- **{av} Avenue, {a}th to {b}th Street:** food at {', '.join(map(str, st))}. Farthest point from food: about {far} m, counting only these houses and Noshman." .replace("23th", "23rd").replace("43th", "43rd") for av, a, b, st, far in gaps] + [""]
md = "\n".join(md)
if "--check" in sys.argv: err += [f"{p.name} is out of date" for p, t in ((F, out), (P, md)) if not p.exists() or p.read_text() != t]
elif not err: F.write_text(out); P.write_text(md)
print(*err, sep="\n"); print(f"east: {len(shops)} shops for {len(set(ids))} houses, {sum(bool(x.get('food')) for x in shops)} with food; {gaps}; {len(err)} errors"); sys.exit(bool(err))
