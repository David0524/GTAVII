/**
 * Exact text for interiors' bespoke art slots (ArtSlotOut.art ids). This is the copy the art pack must render letter for
 * letter; it is sent to narrative for the prompt queue (assets/prompts/sources/interiors.json, textPolicy "exact"), and
 * the gallery draws it as a legible stand-in until the generated textures land. US English, Manhattan, June 1974.
 * Names are invented; places follow content/interiors.json.
 */
export interface ArtText {
  /** layout the stand-in uses: typed notice, WANTED/MISSING sheet with a photo, union flyer, wall map with pins */
  kind: 'typed' | 'wanted' | 'flyer' | 'map' | 'letterboard';
  title: string;
  lines?: string[];
  /** paper tone */
  paper?: string;
  /** WANTED / MISSING portrait, matching the sheet's description */
  face?: { sex: 'f' | 'm'; tone: 'light' | 'medium' | 'dark'; mustache?: boolean };
}

export const ART_TEXT: Record<string, ArtText> = {
  // ------------------------------------------------ Hanyang House (interior.hanyang_house): one board, two languages, 1974 prices
  'int.hanyang.menu': { kind: 'letterboard', title: 'HANYANG HOUSE', lines: ['BUL KO KI  (BEEF, YOUR TABLE)  3.75', 'KAL BI  (SHORT RIBS)  4.25', 'BI BIM BAP  2.25', 'MANDU KUK  1.95', 'NAENG MYUN  (COLD NOODLES)  2.50', 'KIM CHEE  .50', 'SPAGHETTI  1.75', 'BARLEY TEA  NO CHARGE'] },
  'int.hanyang.hours': { kind: 'typed', title: 'OPEN ALL NIGHT', lines: ['PLEASE PAY MRS. BAEK'] },
  'int.hanyang.calendar': { kind: 'flyer', title: 'JUNE 1974', lines: ['HAN RIVER BANK — SEOUL', '6월'], paper: '#e6ecea' },
  'int.hanyang.kye': { kind: 'typed', title: '계 — 일요일', lines: ['KYE MEETING', 'SUNDAY 2 P.M.', 'BACK ROOM. BE ON TIME.'] },
  'int.hanyang.spaghetti': { kind: 'typed', title: 'SPAGHETTI NO. 8', lines: ['20 LBS NET'], paper: '#c8a268' },
  'int.hanyang.soy': { kind: 'typed', title: 'SOY SAUCE', lines: ['4 / 1 GALLON'], paper: '#c8a268' },
  // ------------------------------------------------ Midtown Central station house (interior.station_house_desk)
  'int.precinct_duty_roster': { kind: 'typed', title: 'MIDTOWN CENTRAL — DUTY ROSTER', lines: ['WEEK OF JUNE 17, 1974', 'DAY TOUR 0800-1600 . . SGT. KEARNEY (DESK)', 'SECTOR A . . PTL. OSTROWSKI / PTL. NAVARRO', 'SECTOR B . . PTL. HALLORAN / PTL. WEBB', '4 TO 12 . . . . . LT. MARCHETTI', 'MIDNIGHTS . . . . SGT. RUIZ', 'NO SWAPS WITHOUT C.O. APPROVAL'] },
  'int.precinct_bail_schedule': { kind: 'typed', title: 'STATION HOUSE BAIL', lines: ['SET BY THE DESK OFFICER', 'DISORDERLY CONDUCT . . . . . $25', 'LOITERING . . . . . . . . . $25', 'CRIM. TRESPASS 3RD DEG. . . . $50', 'PETIT LARCENY . . . . . . . $100', 'ASSAULT 3RD DEG. . . . . . . $250', 'FELONIES: NO BAIL AT THE DESK'], paper: '#e8e2cc' },
  'int.precinct_wanted_1': { kind: 'wanted', title: 'WANTED', lines: ['ARMED ROBBERY', 'RAYMOND "RAY" COLTON', 'M/W 34  5\'10"  170 LBS', 'CALL MIDTOWN CENTRAL'], face: { sex: 'm', tone: 'light' } },
  'int.precinct_wanted_2': { kind: 'wanted', title: 'MISSING', lines: ['DENISE WALCOTT, 27', 'LAST SEEN 8 AVE & W 34 ST', 'MAY 30, 1974', 'ANY INFORMATION: KLONDIKE 5-0100'], paper: '#f0ecd8', face: { sex: 'f', tone: 'medium' } },
  'int.precinct_wanted_3': { kind: 'wanted', title: 'WANTED', lines: ['FOR QUESTIONING', 'HOMICIDE — W 29 ST', 'M/B 25-30, THIN, MUSTACHE', 'DO NOT APPROACH'], face: { sex: 'm', tone: 'dark', mustache: true } },
  'int.precinct_pba_flyer': { kind: 'flyer', title: 'P.B.A. MEETING', lines: ['THURSDAY 7 P.M.', 'CONTRACT TALK — ALL TOURS', 'HALL OVER THE SHAMROCK RAIL, W 31 ST', 'COFFEE AND DONUTS'], paper: '#e8d860' },
  'int.precinct_notice_desk': { kind: 'typed', title: 'ALL COMPLAINTS TO THE DESK OFFICER', lines: ['STATE YOUR BUSINESS', 'WAIT BEHIND THE RAIL'] },
  'int.precinct_notice_loiter': { kind: 'typed', title: 'NO LOITERING', lines: ['IN THE PUBLIC ROOM', 'BY ORDER OF THE', 'COMMANDING OFFICER'] },
  'int.precinct_notice_property': { kind: 'typed', title: 'PROPERTY CLERK', lines: ['CLAIMS 9 A.M. - 4 P.M.', 'MONDAY - FRIDAY', 'BRING YOUR VOUCHER AND I.D.'] },
  'int.precinct_notice_booking': { kind: 'typed', title: 'PRISONERS', lines: ['EMPTY ALL POCKETS', 'BELTS AND LACES TO THE DESK', 'ONE PHONE CALL'] },
  'int.precinct_memo_1': { kind: 'typed', title: 'LOST AND FOUND', lines: ['BLACK UMBRELLA, BROWN SATCHEL', 'SEE PROPERTY CLERK'], paper: '#f4f2ea' },
  'int.precinct_memo_2': { kind: 'flyer', title: 'SOFTBALL', lines: ['MIDTOWN CENTRAL vs. MADISON SQ.', 'SAT 10 A.M.', 'RANDALL\'S ISLAND'], paper: '#c8d8e8' },
  'int.precinct_memo_3': { kind: 'flyer', title: 'RETIREMENT RACKET', lines: ['SGT. F. DOLAN — 22 YEARS', 'FRI. AFTER THE 4 TO 12', '$5 A HEAD'], paper: '#ecc8d0' },
  'int.precinct_memo_4': { kind: 'typed', title: 'REMINDER', lines: ['MEMO BOOKS SIGNED BY THE', 'DESK OFFICER EVERY TOUR'], paper: '#f0ecdc' },
  'int.precinct_memo_5': { kind: 'typed', title: 'CAR 1104', lines: ['BRAKES PULL LEFT', 'DO NOT ASSIGN', '— MOTOR POOL'], paper: '#d8c08a' },
  'int.precinct_memo_6': { kind: 'flyer', title: 'BLOOD DRIVE', lines: ['JUNE 26', 'BASEMENT GYM', 'GIVE ONE PINT'], paper: '#f0ecdc' },
  'int.precinct_memo_7': { kind: 'typed', title: 'PLAINCLOTHES DETAIL', lines: ['REPORTS TO LT. WURTZ ONLY', 'NO QUESTIONS AT THE DESK'], paper: '#f0ecdc' },
  'int.precinct_memo_8': { kind: 'typed', title: 'FOR SALE', lines: ['\'68 OSTRANDER, 41,000 MI.', '$900 OR BEST', 'SEE PTL. WEBB'], paper: '#eef0f4' },
  'int.precinct_pin_map': { kind: 'map', title: 'MIDTOWN CENTRAL — SECTORS', lines: ['W 34', 'W 31', 'W 28', '8 AV', '7 AV', '6 AV'] },
  // ------------------------------------------------ Pennington General emergency room (interior.pennington_er)
  'int.er_triage_sign': { kind: 'typed', title: 'REGISTER HERE', lines: ['EMERGENCIES SEEN FIRST — PLEASE BE SEATED'] },
  'int.er_poster_bp': { kind: 'flyer', title: 'HIGH BLOOD PRESSURE', lines: ['THE SILENT KILLER', 'FREE SCREENING', 'TUESDAYS — CLINIC B'], paper: '#d8e4ec' },
  'int.er_poster_vd': { kind: 'flyer', title: 'V.D. IS NO JOKE', lines: ['FREE, CONFIDENTIAL', 'CLINIC MON-FRI 9-5', 'ASK AT THE DESK'], paper: '#f0e0b0' },
  'int.er_memo_1': { kind: 'typed', title: 'CASHIER', lines: ['CLOSES 9 P.M.', 'PAYMENT DUE', 'AT DISCHARGE'] },
  'int.er_memo_2': { kind: 'typed', title: 'WE ACCEPT', lines: ['MEDICAID', 'MEDICARE', 'MOST INSURANCE PLANS'] },
  'int.er_memo_3': { kind: 'typed', title: 'VISITING HOURS', lines: ['2-4 P.M.', '7-8 P.M.'] },
  'int.er_memo_4': { kind: 'typed', title: 'NO SMOKING', lines: ['NEAR OXYGEN'], paper: '#f0d8d0' },
  'int.er_memo_5': { kind: 'typed', title: 'LOST PROPERTY', lines: ['AT SECURITY', 'GROUND FLOOR'] },
  'int.er_doors': { kind: 'typed', title: 'TREATMENT AREA', lines: ['PATIENTS AND STAFF ONLY'] },
  'int.er_take_number': { kind: 'flyer', title: 'TAKE A NUMBER', lines: ['WAIT TO BE CALLED'], paper: '#e8d860' },
  'int.er_nursing_schedule': { kind: 'typed', title: 'NURSING SCHEDULE — JUNE 1974', lines: ["7-3 . . . . RN O'HARA / RN BAPTISTE", '3-11 . . . RN KOWALSKI / LPN ADEYEMI', '11-7 . . . RN FERRER', 'CHARGE: MRS. LINDQVIST'] },
  'int.er_clinic': { kind: 'typed', title: 'OUTPATIENT CLINIC', lines: ['2ND FLOOR — ELEVATOR B', 'MON-FRI 9 A.M. - 5 P.M.', 'BRING YOUR CLINIC CARD'] },
  'int.er_oxygen': { kind: 'typed', title: 'OXYGEN IN USE', lines: ['NO SMOKING', 'NO OPEN FLAMES'], paper: '#f0d8d0' },
  // ------------------------------------------------ Fifth Avenue savings bank (interior.bank_branch)
  'int.bank_rates': { kind: 'typed', title: 'INTEREST RATES', lines: ['REGULAR SAVINGS . . . . . . 5%', '90-DAY NOTICE . . . . . . . 5 1/2%', '1-YEAR CERTIFICATE . . . . 6%', '4-YEAR CERTIFICATE . . . . 7 1/4%', 'CHRISTMAS CLUB . . . ASK INSIDE'], paper: '#1e1e1c' },
  'int.bank_wait_here': { kind: 'typed', title: 'PLEASE WAIT HERE', lines: ['FOR THE NEXT', 'AVAILABLE TELLER'] },
  'int.bank_next_window': { kind: 'typed', title: 'NEXT WINDOW', lines: ['PLEASE'] },
  'int.bank_notice_id': { kind: 'typed', title: 'NO CHECKS CASHED', lines: ['WITHOUT PROPER I.D.', 'THE MANAGEMENT'] },
  'int.bank_fdic': { kind: 'typed', title: 'F.D.I.C.', lines: ['EACH DEPOSITOR INSURED', 'TO $20,000'], paper: '#d8c890' },
  'int.bank_hours': { kind: 'typed', title: 'BANKING HOURS', lines: ['MON - THU 9 A.M. - 3 P.M.', 'FRIDAY 9 A.M. - 6 P.M.', 'CLOSED SATURDAY'] },
  'int.bank_xmas_club': { kind: 'flyer', title: 'CHRISTMAS CLUB', lines: ['$2 A WEEK', 'OPEN YOURS TODAY', 'ASK ANY TELLER'], paper: '#c83a2a' },
  // ------------------------------------------------ Carmen's flat, 5D (interior.carmen_apartment)
  'int.carmen_calendar': { kind: 'typed', title: 'JUNE 1974', lines: ['ST. JUDE OF THE PIERS', 'SUN 23 — RUMMAGE SALE', 'AFTER THE 10:30', 'FRI 28 — NOVENA 7 P.M.'] },
  // Corwin house notices (narrative e5d0729b; " / " = line break)
  'int.corwin_notice_rules': { kind: 'typed', title: 'CORWIN HOTEL', lines: ['HOUSE RULES', 'NO COOKING IN ROOMS', 'NO HOT PLATES', 'NO VISITORS AFTER 11 P.M.', 'RADIOS OFF BY 10 P.M.', 'NOTHING ON THE WINDOW LEDGES', 'RENT DUE MONDAY BY NOON', '— THE MANAGEMENT'], paper: '#c8a878' },
  'int.corwin_notice_bath': { kind: 'typed', title: 'BATH IS FOR ALL ON THIS FLOOR', lines: ['20 MIN. — KNOCK FIRST', 'CLEAN THE TUB AFTER YOU', 'HOT WATER 6 TO 9 A.M.', 'WHAT HOT WATER?'], paper: '#d8d0bc' },
  'int.carmen_fridge': { kind: 'typed', title: 'TEDDY —', lines: ['LLAMA A TU MADRE.', '— MAMÁ'], paper: '#f4f0e0' },
  'int.carmen_mail': { kind: 'typed', title: 'CONFUSED EDISON', lines: ['FINAL NOTICE'], paper: '#e8e0f0' },
  'int.carmen_tv': { kind: 'flyer', title: 'TV GLUED', lines: ['JUNE 22-28', '25¢'], paper: '#d8b030' },
  // ------------------------------------------------ Delphine's flat, 7C (interior.penn_south_delphine)
  'int.delphine_calendar': { kind: 'typed', title: 'JUNE 1974', lines: ['COMPLIMENTS OF HANYANG HOUSE', 'THURS 27 — MONEY ORDER HOME', 'SAT 29 — CALL WILMINGTON', 'SUN 30 — R.'] },
  'int.delphine_fridge': { kind: 'typed', title: 'TO GET', lines: ['1. MONEY ORDERS (3)', '2. STOCKINGS', '3. RICE, BEANS', '4. STAMPS'], paper: '#f4f0e0' },
  'int.delphine_mail': { kind: 'typed', title: 'MUTUAL REDEVELOPMENT HOUSES', lines: ['WATER OFF THURS 9-12'], paper: '#e0e8f0' },
  // diner menu letter boards (oversight 10 Dec): white plastic push-in letters on black grooved felt, slightly crooked, a
  // letter or two missing; Manhattan coffee-shop prices, June 1974
  'int.diner_menu_breakfast': { kind: 'letterboard', title: 'BREAKFAST', paper: '#141412', lines: ['2 EGGS ANY STYLE ........ .85', 'W/ HAM BACON OR SAUSAGE . 1.35', 'PANCAKES (3) ............ .75', 'FRENCH TOAST ............ .80', 'HOME FRIES .............. .35', 'TOAST & JELLY ........... .25', 'COFFEE .................. .25', 'TEA ..................... .20', 'ORANGE JUICE ....... .35  .50'] },
  // Zelnick's (Seventh Ave): what the board says is what there is
  'int.zelnicks_menu_sandwiches': { kind: 'letterboard', title: 'SANDWICHES ON RYE', paper: '#141412', lines: ['PASTRAMI ............... 1.65', 'CORNED BEEF ............ 1.65', 'BRISKET ................ 1.75', 'TONGUE ................. 1.85', 'SALAMI ................. 1.25', 'ROLLED BEEF ............ 1.75', 'CHOPPED LIVER .......... 1.10', 'ON CLUB BREAD ....... .10 MORE', 'EXTRA PLATE ............. .35', 'NO MAYONNAISE. DO NOT ASK'] },
  'int.zelnicks_menu_plates': { kind: 'letterboard', title: 'PLATES AND SIDES', paper: '#141412', lines: ['CHICKEN IN THE POT ..... 2.95', 'STUFFED CABBAGE ........ 2.45', 'FRANKS AND BEANS ....... 1.60', 'MATZO BALL SOUP ......... .75', 'KNISH ................... .45', 'KASHA ................... .50', 'COLE SLAW ............... .30', 'CREAM SODA .............. .30', 'CELERY SODA ............. .30', 'TEA IN A GLASS .......... .20'] },
  'int.diner_menu_lunch': { kind: 'letterboard', title: 'LUNCH', paper: '#141412', lines: ['HAMBURGER ............... .95', 'CHEESEBURGER ........... 1.10', 'B.L.T. .................. .95', 'TUNA SALAD SANDWICH ..... .90', 'GRILLED CHEESE .......... .70', 'HOT TURKEY PLATTER ..... 2.25', 'SOUP OF THE DAY ......... .45', 'FRENCH FRIES ............ .40', 'EGG CREAM ............... .35', 'HOMEMADE PIE .45  A LA MODE .65'] },
};
