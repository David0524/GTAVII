/** What the signs on 42nd Street say: narrative's content/signs_deuce.json (632e30c8a; the south side 2f4e24070), copied here because facades are built in a worker without
 *  the content files. Stroke letters know A to Z, 0 to 9, & $ ¢ ' . - and ?; a middle dot in the source is a break between two parts. */
export interface Bill { name: string; blade: string; lines: string[]; over: string }
export const BILLS = {
  moon: {"name": "VELVET MOON", "blade": "MOON", "lines": ["FIST OF THE PAPER TIGER", "HOUSE OF THE WAX SAINT", "THUNDER OF SILVER FIST"], "over": "3 FEATURES  CONTINUOUS  $1"},
  cormorant: {"name": "CORMORANT", "blade": "CORMORANT", "lines": ["SEVEN FISTS OVER HOBOKEN", "THING IN THE GOWANUS", "MANTIS KNEE COBRA ELBOW"], "over": "KUNG FU  HORROR  CONTINUOUS"},
  lyre: {"name": "GILDED LYRE", "blade": "LYRE", "lines": ["BIG LEON PAYS THE RENT", "DEATH TAKES THE LOCAL", "COP WITH TWO BADGES"], "over": "2 HITS  AIR COOLED"},
  pharaoh: {"name": "PHARAOH", "blade": "PHARAOH", "lines": ["SWEDISH FILING CLERKS", "STOCKHOLM NIGHT SCHOOL", "THE LODGER FROM MALMO"], "over": "24 HRS  99¢  NO ONE UNDER 18"},
  daphne: {"name": "DAPHNE", "blade": "DAPHNE", "lines": ["BLOOD MOON OVER BAYONNE", "WIDOW OF WEEHAWKEN", "THE CRAWLING LAUNDRY"], "over": "3 HORROR HITS  NURSE ON DUTY"},
  madrigal: {"name": "MADRIGAL", "blade": "", "lines": ["THE BRASS FIST", "THE 37TH BUCKET", "DRAGON MEETS DENTIST"], "over": "3 KUNG FU HITS  CONTINUOUS"},
  valor: {"name": "LITTLE VALOR", "blade": "VALOR", "lines": ["HELL HAS NO HUBCAPS", "RENALDO COLLECTS", "A COFFIN FULL OF LIRA"], "over": "ACTION  WESTERNS  ALL SEATS $1"},
  rotterdam: {"name": "NEW ROTTERDAM", "blade": "ROTTERDAM", "lines": ["SHERIFF OF PARAMUS", "TURNPIKE NUNS", "THE TOLL COLLECTOR"], "over": "BALCONY OPEN  MOSTLY"},
  palisade: {"name": "PALISADE", "blade": "PALISADE", "lines": ["THE GIANT CLAM", "BRAIN WON'T MOVE OUT", "ACCOUNTANT WITH ONE FIST"], "over": "3 FEATURES  SLEEP AT OWN RISK"},
  equality: {"name": "EQUALITY", "blade": "", "lines": ["ONE-LUNG BOXER OF NYACK", "BULLETS DON'T TIP", "NO PARKING ON SUNDAY"], "over": "SECOND RUN  SAME BULLETS"},
  glee: {"name": "", "blade": "", "lines": ["THE NIGHT PLUMBER", "OVERTIME AT THE OFFICE", "HOUSE CALLS ONLY"], "over": "ADULTS ONLY  NO REFUNDS"},
  ballyhoo: {"name": "BALLYHOO", "blade": "BALLYHOO", "lines": ["HOT ASPHALT", "SWITCHYARD", "MOTORCYCLE WIDOWS"], "over": "FIRST RUN  SECOND THOUGHTS"},
} satisfies Record<string, Bill>;
/** shop signs: name, second line */
export const SHOP_SIGNS = {
  tilt_city: ["TILT CITY", "PINBALL  24 HRS"],
  silver_flipper: ["SILVER FLIPPER", "AMUSEMENTS"],
  sharpshooters: ["DEAD-EYE", "SHOOTING GALLERY"],
  playtorium: ["PLAYTORIUM", "SKILL GAMES"],
  hobarts_museum: ["HOBART'S MUSEUM", "WONDERS BELOW"],
  rococo: ["ROCOCO BURLESK", "5 SHOWS DAILY"],
  glee: ["GLEE 42ND", "ADULTS ONLY"],
  teletrack: ["TELETRACK", "42ND ST BRANCH"],
  back_issue: ["BACK ISSUE BOOKS", "MAGAZINES"],
  photo_booth_row: ["FOUR FOR A QUARTER", "PHOTOS"],
  empire_skeeball: ["LUCKY ALLEY", "ROLL A BALL"],
  grandee_cafeteria: ["GRANDEE CAFETERIA", "ALL NIGHT"],
  steam_table: ["STEAM TABLE SAM'S", "HOT MEALS"],
  deuce_donut: ["DUNKMORE DONUTS", "COFFEE"],
  papaya_pete: ["PAPAYA PETE'S", "FRANKS 35¢"],
  slice_heaven: ["SLICE OF NAPLES", "PIZZA"],
  chop_suey_loft: ["GOLDEN LADLE", "CHOW MEIN  2ND FL."],
  wax_drawer: ["THE WAX DRAWER", "45S  LPS"],
  soul_shelf: ["SOUL SHELF", "R&B  GOSPEL"],
  ritmo_discos: ["DISCOS RITMO ALTO", "SALSA"],
  scratch_n_save: ["SCRATCH 'N' SAVE", "USED RECORDS"],
  spindle_hole: ["THE SPINDLE", "8-TRACKS  TAPES"],
} satisfies Record<string, [string, string]>;
