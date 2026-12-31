#!/usr/bin/env python3
"""Street names, 42nd Street bills and room papers. Writes content/signs_tenderloin.json, content/signs_deuce.json,
content/room_papers.json. --check validates without writing. Every name is invented; see each file's _note."""
import json, re, sys, os
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))

# id | name | trade | block | storefront | wall sign lines, '/' between | style
SHOPS = '''
W 27th St
bloomquist_ribbon|Bloomquist Ribbon|ribbon|6th-7th|BLOOMQUIST RIBBON · BY THE BOLT|BLOOMQUIST/RIBBON/SATIN · VELVET · GROSGRAIN|wall
harkavy_fox|Harkavy & Fuchs|furs|7th-8th|HARKAVY & FUCHS · FURS|HARKAVY & FUCHS/FOX · RACCOON/THE FOX KNEW THE RISKS|wall
tzimas_brothers|Tzimas Brothers|furs|7th-8th|TZIMAS BROS. · MINK PLATES|TZIMAS BROS./MINK PLATES/4TH FLOOR · RING TWICE|wall
lapidow_linings|Lapidow Linings|fur supplies|7th-8th|LAPIDOW LININGS · FOR FURRIERS|LAPIDOW/FUR LININGS/THE PART YOU DON'T SEE|wall
delmonte_foliage|Delvento Foliage|flowers|6th-7th|DELVENTO FOLIAGE · FERNS · PALMS|DELVENTO/FERNS · PALMS · MOSS|awning
quincey_boxes|Quinceley Paper Box|boxes|6th-7th|QUINCELEY PAPER BOX CO.|QUINCELEY/HAT BOXES · SUIT BOXES/BOXES FOR BOXES|ghost
wolfe_tone_press|Tannenholz Press|printer|8th-9th|TANNENHOLZ PRESS · JOB PRINTING|TANNENHOLZ/PRINTING/YESTERDAY IF YOU CALLED TODAY|wall
adler_sinks|Mandrake Sewing Machines|machines|6th-7th|MANDRAKE · MACHINES BOUGHT & SOLD|MANDRAKE/SEWING MACHINES/BOUGHT · SOLD · FORGIVEN|wall
hotel_tilford|Hotel Tilford|hotel|Broadway-6th|HOTEL TILFORD · ROOMS|HOTEL TILFORD/200 ROOMS/140 BATHS|ghost
gracie_beads|Osterweil & Pell Beads|beads|5th-Broadway|OSTERWEIL & PELL · BEADS|OSTERWEIL & PELL/BEADS · PEARLS/BY THE POUND|wall
imperatore_coffee|Imperatore's|lunch counter|7th-8th|IMPERATORE'S · COFFEE · HEROS|HEROS/HOT & COLD|awning
sutphen_scales|Sutphin Scale Repair|scales|8th-9th|SUTPHIN SCALE REPAIR|SUTPHIN SCALES/HONEST SINCE 1931/ASK ABOUT BEFORE|ghost
W 28th St
marchetti_roses|Marchesano Roses|flowers|6th-7th|MARCHESANO ROSES · OPEN 4 A.M.|MARCHESANO/ROSES/LONG STEM · SHORT TEMPER|awning
vandersluis_bulb|Vanderveldt Bulb Co.|flowers|6th-7th|VANDERVELDT BULB CO.|VANDERVELDT/BULBS FROM HOLLAND/PLANT POINTY SIDE UP|wall
katsaros_orchids|Kapsalis Orchids|flowers|6th-7th|KAPSALIS ORCHIDS · CORSAGES|KAPSALIS/ORCHIDS/WE REMEMBERED. DID YOU?|awning
rosen_and_thorne|Rosen & Thorn|flowers|6th-7th|ROSEN & THORN · CUT FLOWERS|ROSEN & THORN/CUT FLOWERS/YES, THOSE ARE OUR NAMES|wall
everlast_wreath|Evermourn Wreath Co.|flowers|6th-7th|EVERMOURN WREATHS · SPRAYS|EVERMOURN/FUNERAL WREATHS/SAME-DAY SORROW|wall
lucchini_plants|Lucchesano Plants|flowers|6th-7th|LUCCHESANO · POTTED PLANTS|LUCCHESANO/OFFICE PLANTS/IF IT DIES WE NEVER MET|awning
pell_street_vase|Quillfeather Vase & Basket|flower supplies|6th-7th|QUILLFEATHER · VASES · BASKETS|QUILLFEATHER/VASES · WIRE · FOAM/WHOLESALE|wall
greek_fur_school|Doulis Fur School|furs|7th-8th|DOULIS SCHOOL OF FUR CUTTING|LEARN FUR CUTTING/DOULIS SCHOOL/EVENINGS · BRING A THUMB|wall
sable_king|Sable King|furs|7th-8th|SABLE KING · 3RD FL.|SABLE KING/THE KING IS IN/3RD FLOOR|wall
pincus_glaze|Pinkasovitz Glazing|fur cleaning|7th-8th|PINKASOVITZ · FUR GLAZING|PINKASOVITZ/FURS CLEANED · GLAZED/FORGIVEN BY OCTOBER|wall
moonan_bar|Moonahan's|bar|8th-9th|MOONAHAN'S · BAR · GRILL|MOONAHAN'S/STEAKS · CHOPS · SILENCE|neon
hotel_quillan|Hotel Quillan|hotel|Broadway-6th|HOTEL QUILLAN · DAY · WEEK|HOTEL QUILLAN/FIREPROOF/SO FAR|ghost
tin_pan_pianos|Schoenbrod Pianos|pianos|Broadway-6th|SCHOENBROD PIANOS · MOVING|SCHOENBROD/PIANOS TUNED · MOVED/WE DO STAIRS. WE HATE STAIRS|ghost
W 29th St
anagnos_mink|Anagnos & Sons|furs|7th-8th|ANAGNOS & SONS · MINK|ANAGNOS & SONS/MINK/THE SONS ARE UPSTAIRS|wall
kossoff_persian|Kossovitz Persian Lamb|furs|7th-8th|KOSSOVITZ · PERSIAN LAMB|KOSSOVITZ/PERSIAN LAMB/COLLARS · CUFFS · HATS|wall
beaver_hall|Beaver Hall Trimmings|furs|7th-8th|BEAVER HALL · FUR TRIMMINGS|BEAVER HALL/TRIMMINGS/A LITTLE GOES ON EVERYTHING|wall
karras_scraps|Karalis Fur Pieces|furs|7th-8th|KARALIS · SCRAPS BOUGHT|WE BUY FUR SCRAPS/KARALIS/PAWS · TAILS · REGRETS|wall
lady_vivienne|Lady Vivianne Wigs|wigs|Broadway-6th|LADY VIVIANNE WIGS · WHOLESALE|LADY VIVIANNE/WIGS · FALLS · WIGLETS/BE SOMEBODY BY FIVE|wall
crowning_touch|Topside Hair Goods|wigs|Broadway-6th|TOPSIDE HAIR GOODS|TOPSIDE/WIGS · TOUPEES/HE'LL NEVER ASK|wall
hangang_trading|Haemaru Trading|handbags|Broadway-6th|해마루 HAEMARU TRADING · BAGS|해마루/HAEMARU TRADING/HANDBAGS · BELTS|awning
gelb_pocketbook|Gelbfisch Pocketbooks|handbags|5th-Broadway|GELBFISCH POCKETBOOKS|GELBFISCH/POCKETBOOKS/ROOM FOR THE WHOLE STORY|wall
abernathy_litho|Aberdour Lithographers|printer|8th-9th|ABERDOUR LITHO · 5TH FL.|ABERDOUR LITHO/POSTERS · LABELS/FOUR COLORS, SOMETIMES FIVE|wall
union_linotype|Slugline Typesetters|printer|8th-9th|SLUGLINE TYPESETTERS · DAY & NIGHT|SLUGLINE/TYPESETTING/WE CAN SPEL|wall
hotel_ormsley|Hotel Ormsley|hotel|5th-Broadway|HOTEL ORMSLEY · TRANSIENT|HOTEL ORMSLEY/STEAM HEAT/MOSTLY IN JULY|ghost
church_candle|Lumen Candle Works|candles|6th-7th|LUMEN CANDLE WORKS|LUMEN/CANDLES/CHURCH · TABLE · BLACKOUT|wall
W 30th St
pelican_novelty|Pelican Joke & Novelty|novelties|Broadway-6th|PELICAN JOKE & NOVELTY|PELICAN/JOKES · MASKS · TRICKS/NO REFUNDS, NO KIDDING|wall
baumel_balloon|Baumeltier Balloon|novelties|Broadway-6th|BAUMELTIER BALLOON CO.|BAUMELTIER/BALLOONS PRINTED/PRICES INFLATED|wall
grand_union_flags|Old Halyard Flag Co.|flags|5th-Broadway|OLD HALYARD FLAGS · PENNANTS|OLD HALYARD/FLAGS OF ALL NATIONS/SOME DISCONTINUED|wall
zippy_souvenir|Liberty's Cousin Souvenirs|souvenirs|5th-Broadway|LIBERTY'S COUSIN · SOUVENIRS|LIBERTY'S COUSIN/SOUVENIRS WHOLESALE/STATUES BY THE GROSS|wall
hartung_costume|Hartnagel Costume|costumes|6th-7th|HARTNAGEL COSTUME RENTAL|HARTNAGEL/COSTUMES RENTED/GORILLA IS OUT TILL FRIDAY|wall
steiner_skins|Papazian Skins|furs|7th-8th|PAPAZIAN SKINS · RAW & DRESSED|PAPAZIAN/SKINS/RAW · DRESSED · SHOCKED|wall
vafiadis_mink|Vafiadou & Daughter|furs|7th-8th|VAFIADOU & DAUGHTER · FURS|VAFIADOU/& DAUGHTER/THE SONS WENT TO LAW|wall
needle_exchange|Pressman's Needle Co.|fur supplies|7th-8th|PRESSMAN'S · FURRIERS' NEEDLES|PRESSMAN'S/NEEDLES · KNIVES · THREAD/WE GET THE POINT|wall
castle_card|Castellane Card & Tag|printer|8th-9th|CASTELLANE CARD & TAG|CASTELLANE/TAGS · CARDS · TICKETS/PRICED TO MOVE. SO ARE WE|wall
ben_day_press|Inkwell & Daughters|printer|8th-9th|INKWELL & DAUGHTERS · PRINTERS|INKWELL/& DAUGHTERS/MENUS · FLYERS · APOLOGIES|wall
black_tulip_bar|Black Tulip|bar|6th-7th|BLACK TULIP · BAR · OPENS 8 A.M.|BLACK TULIP/THE FLOWER MEN DRINK HERE|neon
hotel_vandeleur|Hotel Vandeleur|hotel|5th-Broadway|HOTEL VANDELEUR|HOTEL VANDELEUR/A MAN IN THE LOBBY/AT ALL HOURS|ghost
W 31st St
ziegelman_trophy|Ziegelbaum Trophies|trophies|5th-Broadway|ZIEGELBAUM TROPHIES · PLAQUES|ZIEGELBAUM/TROPHIES/SECOND PLACE HALF PRICE|wall
silk_rose|Neverfade Flowers|artificial flowers|Broadway-6th|NEVERFADE · SILK FLOWERS|NEVERFADE/ARTIFICIAL FLOWERS/28TH ST HATES US|wall
magda_wigs|Madame Orlanda Wigs|wigs|Broadway-6th|MADAME ORLANDA · WIGS|MADAME ORLANDA/HUMAN HAIR WIGS/DON'T ASK WHICH HUMAN|wall
hub_umbrella|Drizzleman Umbrellas|umbrellas|Broadway-6th|DRIZZLEMAN UMBRELLAS|DRIZZLEMAN/UMBRELLAS · CANES/PRAY FOR US|ghost
sixth_ave_locks|Locks & Gates|locks|6th-7th|LOCKS & GATES · SAME DAY|LOCKS/WINDOW GATES/YOU'LL BE BACK|wall
perlow_party|Perlowitz Party Goods|novelties|5th-Broadway|PERLOWITZ PARTY GOODS|PERLOWITZ/HATS · HORNS · CONFETTI/SWEEP UP YOURSELF|wall
hotel_marlin|Hotel Merrow|hotel|5th-Broadway|HOTEL MERROW · WEEKLY RATES|HOTEL MERROW/WE HAVE RADIO/IN SOME ROOMS|ghost
W 32nd St
sangster_perfume|Fontanelle Perfume Oils|perfume|Broadway-6th|FONTANELLE PERFUME OILS|FONTANELLE/PERFUME OILS/SMELLS LIKE THE REAL ONE|wall
wee_men_shoes|Big Enough Shoes|shoes|Broadway-6th|BIG ENOUGH SHOES · SIZES 12-16|BIG ENOUGH SHOES/SIZES 12 TO 16/WE KNOW. WE KNOW.|wall
commuter_hats|Bannermoor Hats|hats|Broadway-6th|BANNERMOOR HATS · CLEANED|BANNERMOOR/HATS BLOCKED/MEN STILL WEAR THEM|ghost
penn_luggage|Track Nine Luggage|luggage|6th-7th|TRACK NINE LUGGAGE · REPAIRS|TRACK NINE LUGGAGE/HANDLES · LOCKS · STRAPS/YOU HAVE SIX MINUTES|wall
korean_ginseng|Baekdusan Ginseng|ginseng|5th-Broadway|BAEKDUSAN GINSENG · 인삼|인삼/BAEKDUSAN GINSENG/ASK MY MOTHER-IN-LAW|awning
hosiery_row|Legwork Hosiery|hosiery|Broadway-6th|LEGWORK HOSIERY · IRREGULARS|LEGWORK/STOCKINGS · IRREGULARS/ONE LEG LONGER? SO ARE YOU|wall
terminal_barber|Trim Before Train|barber|6th-7th|TRIM BEFORE TRAIN · 6 CHAIRS|TRIM BEFORE TRAIN/SHAVE · HAIRCUT · SHINE/WE KNOW THE TIMETABLE|wall
sleepwell|The Dunhaven|hotel|5th-Broadway|THE DUNHAVEN · MEN ONLY|THE DUNHAVEN/BEDS · LOCKERS/BRING A LOCK|ghost
costume_jewel|Glitterbaum Jewelry|costume jewelry|5th-Broadway|GLITTERBAUM · COSTUME JEWELRY|GLITTERBAUM/COSTUME JEWELRY/WHO'S GOING TO CHECK?|wall
W 33rd St
radio_salvage|Static & Son Radio Repair|radio repair|5th-Broadway|STATIC & SON · RADIO · TV|STATIC & SON/RADIO · TV REPAIR/HIT IT FIRST|wall
rosetti_uniform|Buttonwood Uniforms|uniforms|6th-7th|BUTTONWOOD UNIFORMS|BUTTONWOOD/UNIFORMS/WAITER · MAID · ADMIRAL|wall
matchbook_ad|Strikewell Matchbooks|advertising|Broadway-6th|STRIKEWELL MATCHBOOKS|STRIKEWELL/YOUR NAME ON A MATCH/CLOSE COVER, OPEN BUSINESS|wall
colossal_toy|Midway Mike|novelties|5th-Broadway|MIDWAY MIKE · CARNIVAL SUPPLY|MIDWAY MIKE/PRIZES · PLASTER DOGS/EVERY ONE A WINNER, ALMOST|wall
steak_brew|Tin Platter|restaurant|6th-7th|TIN PLATTER · STEAK $3.95|TIN PLATTER/STEAK · POTATO · SALAD/PLEASE DON'T ASK WHAT CUT|neon
hotel_corsair|Hotel Corsham|hotel|5th-Broadway|HOTEL CORSHAM · SINGLES $8|HOTEL CORSHAM/SINGLES · DOUBLES/PEOPLE WITH QUESTIONS|ghost
typewriter_row|Carriage Return Typewriters|typewriters|5th-Broadway|CARRIAGE RETURN · TYPEWRITERS|CARRIAGE RETURN/TYPEWRITERS RENTED/QWICK REPAIRS|wall
Broadway
lampkin_lamps|Lampkowitz Lamps|lamps|27th-28th|LAMPKOWITZ LAMPS & SHADES|LAMPKOWITZ/LAMPS · SHADES/COME IN, WE'RE ON|wall
rex_watch|Slow by Five Watches|watches|28th-29th|SLOW BY FIVE · WATCHES WHOLESALE|SLOW BY FIVE/WATCHES BY THE DOZEN/RIGHT TWICE A DAY|wall
oriental_brass|Caravanette Imports|imports|29th-30th|CARAVANETTE IMPORTS · RATTAN|CARAVANETTE/RATTAN · BRASS · BAMBOO/FELL OFF A BOAT, LEGALLY|wall
dollar_doll|Madigan Dolls|dolls|30th-31st|MADIGAN DOLLS · WHOLESALE|MADIGAN DOLLS/SHELF DOLLS · GLASS EYES/THEY SEE YOU SAVING|wall
sunglass_sam|Shady Sam|sunglasses|31st-32nd|SHADY SAM · SUNGLASSES|SHADY SAM/SUNGLASSES/WHOLESALE. MOSTLY|wall
W 28th St
fur_workers_lunch|Skinners' Lunch|lunch counter|7th-8th|SKINNERS' LUNCH · SOUP · KASHA|SKINNERS' LUNCH/SOUP · KASHA/EAT, THEN CUT|awning
W 23rd St
thrown_back_tackle|Thrown Back Tackle|fishing tackle|7th-8th|THROWN BACK TACKLE · KNIVES|THROWN BACK/FISHING TACKLE · KNIVES/THE FISH ARE ELSEWHERE|neon
'''

# Garment Center, W 35th to W 40th, 6th to 9th: same fields as SHOPS. Wall line 1 = name, 2 = trade, 3 = the painter's extra line
GARMENT = '''
7th Ave
abelmar_dress|Abelmar Dress Co.|dresses|36th-37th|ABELMAR DRESS CO.|ABELMAR/DRESSES/SIZES 8 TO HOPEFUL|wall
miss_priscilla|Miss Prudence Juniors|dresses|36th-37th|MISS PRUDENCE JUNIORS|MISS PRUDENCE/JUNIOR DRESSES/SHE'S FORTY-ONE|wall
lustgarden_coats|Lustgarden Coats|coats|36th-37th|LUSTGARDEN COATS|LUSTGARDEN/COATS/MADE IN JULY. THINK ABOUT IT|wall
three_cousins|Three Cousins Suits|suits|36th-37th|THREE COUSINS SUITS|THREE COUSINS/LADIES' SUITS/TWO ARE SPEAKING|wall
regalette|Regalette Gowns|evening gowns|36th-37th|REGALETTE GOWNS|REGALETTE/EVENING GOWNS/WORN ONCE, PAID FOR TWICE|wall
fishbein_mode|Fischbaum Modes|dresses|36th-37th|FISCHBAUM MODES|FISCHBAUM/HALF SIZES/THE OTHER HALF IS UPSTAIRS|wall
carousel_casuals|Carousella Casuals|sportswear|36th-37th|CAROUSELLA CASUALS|CAROUSELLA/SPORTSWEAR/NO SPORT REQUIRED|wall
wexelman|Wexelblum & Wexelblum|coats|36th-37th|WEXELBLUM & WEXELBLUM|WEXELBLUM/& WEXELBLUM/COATS · WANT THE OTHER ONE?|wall
bridal_tower|Happily Ever Bridal|bridal gowns|36th-37th|HAPPILY EVER BRIDAL|HAPPILY EVER/BRIDAL GOWNS/ALTERATIONS. NO ANNULMENTS|wall
sample_king|Model's Own Samples|sample dresses|36th-37th|MODEL'S OWN SAMPLES · 2ND FL.|MODEL'S OWN/SAMPLE DRESSES/ONE SIZE. HERS|wall
gottesfeld_blouse|Gottesblum Blouse|blouses|37th-38th|GOTTESBLUM BLOUSE|GOTTESBLUM/BLOUSES/BOWS ARE BACK. WE NEVER LEFT|wall
knockoff_house|Paris by Tuesday|dresses|37th-38th|PARIS BY TUESDAY|PARIS BY TUESDAY/DRESSES/WE SAW IT MONDAY|wall
rosalba_knits|Rosalba Knitwear|knitwear|37th-38th|ROSALBA KNITWEAR|ROSALBA/KNITWEAR/PULL A THREAD, YOU BOUGHT IT|wall
manny_moe_suits|Plotnitsky Suits|suits|37th-38th|PLOTNITSKY SUITS|PLOTNITSKY/SUITS & SEPARATES/SEPARATED SINCE 1958|wall
duchess_robes|Duchess of Canarsie|robes|37th-38th|DUCHESS OF CANARSIE · ROBES|DUCHESS OF CANARSIE/ROBES · HOUSECOATS|wall
sweetbriar|Sweet Spite Dresses|dresses|37th-38th|SWEET SPITE DRESSES|SWEET SPITE/PARTY DRESSES/HE SHOULD SEE YOU NOW|wall
polyester_palace|Polyester Pavilion|double-knits|37th-38th|POLYESTER PAVILION|POLYESTER PAVILION/DOUBLE-KNITS/KEEP FROM OPEN FLAME|wall
raincoat_co|Mackinlow Rainwear|raincoats|37th-38th|MACKINLOW RAINWEAR|MACKINLOW/RAINWEAR/SAMPLES NOT WATERPROOF|wall
uptown_uplift|Grand Illusion Foundations|girdles|37th-38th|GRAND ILLUSION FOUNDATIONS|GRAND ILLUSION/GIRDLES · FOUNDATIONS/ENGINEERS ON STAFF|ghost
buyers_office|Tri-State Buying Office|buyers' office|37th-38th|TRI-STATE BUYING OFFICE · 11TH FL.|TRI-STATE BUYERS/ALL LINES SEEN/NO FREE LUNCH AFTER ONE|wall
selvage_trust|Selvage Trust Company|textile bank|39th-40th|SELVAGE TRUST COMPANY|SELVAGE TRUST/BANKERS TO THE TRADE/WE HOLD THE EDGE|wall
net_thirty|Net Thirty Factors|factor|39th-40th|NET THIRTY FACTORS|NET THIRTY/ACCOUNTS FACTORED/MAKE IT SIXTY|wall
last_aria|The Last Aria|luncheonette|39th-40th|THE LAST ARIA · LUNCH|THE LAST ARIA/LUNCHEONETTE/THE OPERA STOOD HERE|neon
forty_regular|Forty Regular|men's shop|39th-40th|FORTY REGULAR · MEN'S|FORTY REGULAR/SUITS · SLACKS/NOBODY IS|wall
bolt_bolton|Bolt & Bolton Textiles|textiles|39th-40th|BOLT & BOLTON TEXTILES|BOLT & BOLTON/WOVENS · KNITS/ASK FOR EITHER|wall
box_five|Box Five Cigars|cigar store|39th-40th|BOX FIVE CIGARS · PAPERS|BOX FIVE/CIGARS · PAPERS/BEST SEAT GONE SINCE '67|awning
second_act|Second Act Shoes|women's shoes|39th-40th|SECOND ACT SHOES|SECOND ACT/LADIES' SHOES/THE FIRST ACT PINCHED|awning
W 35th St
buttonhole_ben|Buttonhole Benny|buttonholes|7th-8th|BUTTONHOLE BENNY|BUTTONHOLE BENNY/BUTTONHOLES WHILE YOU WAIT/BUTTONS NEXT DOOR|wall
next_door_buttons|Next Door Buttons|buttons|7th-8th|NEXT DOOR BUTTONS|NEXT DOOR/BUTTONS · BUCKLES/WHOLESALE ONLY|wall
pressing_matter|Pressing Matters|pressing equipment|8th-9th|PRESSING MATTERS|PRESSING MATTERS/STEAM IRONS · BOILERS/STAND BACK|wall
W 36th St
zipperman|Zuckerbraun Zippers|zippers|7th-8th|ZUCKERBRAUN ZIPPERS|ZUCKERBRAUN/ZIPPERS/UPS AND DOWNS SINCE 1939|wall
spool_house|Spoolman Thread|thread|7th-8th|SPOOLMAN THREAD|SPOOLMAN/THREAD/900 COLORS. 40 ARE BEIGE|wall
belt_buckle|Belkowitz Belts|belts|6th-7th|BELKOWITZ BELTS|BELKOWITZ/BELTS · BUCKLES/ONE MORE HOLE, NO CHARGE|wall
W 37th St
lace_place|Valenciano Lace|lace|7th-8th|VALENCIANO LACE|VALENCIANO/LACE · VEILING/PRICED BY THE HOLE|wall
pattern_makers|Tracewell Patterns|patterns|7th-8th|TRACEWELL PATTERNS · 4TH FL.|TRACEWELL/PATTERNS · GRADING/CUT ONCE. PRAY TWICE|wall
machine_mart|Bobbin & Sons|sewing machines|8th-9th|BOBBIN & SONS · MACHINES|BOBBIN & SONS/SEWING MACHINES/REPAIRED BY EAR|wall
W 38th St
lining_man|Nobody Sees It Co.|linings|7th-8th|NOBODY SEES IT CO.|NOBODY SEES IT/LININGS · INTERFACING/EVERY COAT HAS ONE|wall
wool_exchange|Baaker Woolens|woolens|7th-8th|BAAKER WOOLENS|BAAKER/WOOLENS/NO SHEEP WAS CONSULTED|wall
sequin_mile|Dazzelman Sequins|sequins|6th-7th|DAZZELMAN SEQUINS|DAZZELMAN/SEQUINS · RHINESTONES/YOU'LL FIND THEM FOR YEARS|wall
shoulder_pads|Broadshoulder Pads|shoulder pads|7th-8th|BROADSHOULDER PADS|BROADSHOULDER/PADS/THEY'LL BE BACK|ghost
W 39th St
remnant_ridge|Remnant Rabinoff|fabric|7th-8th|REMNANT RABINOFF · FABRIC|REMNANT RABINOFF/FABRIC BY THE YARD/ENOUGH FOR ONE SLEEVE|wall
label_maker|Labelle Label Co.|labels|8th-9th|LABELLE LABELS · WOVEN|LABELLE/WOVEN LABELS/BE PARISIAN BY NOON|wall
W 36th St
steam_iron_lunch|The Hot Iron|luncheonette|7th-8th|THE HOT IRON · LUNCHEONETTE|HOT IRON/EGGS · FRANKS · COFFEE|awning
pushboys_lunch|Pushboys' Lunch|luncheonette|8th-9th|PUSHBOYS' LUNCH · NO RACKS INSIDE|PUSHBOYS' LUNCH/SOUP 45¢|awning
W 37th St
pastrami_loft|Mendelbloom's Deli|deli|7th-8th|MENDELBLOOM'S DELI · PASTRAMI|MENDELBLOOM'S/PASTRAMI $1.60/LEAN COSTS EXTRA, SO DOES FAT|neon
bobbin_coffee|The Dropped Stitch|coffee shop|6th-7th|THE DROPPED STITCH · COFFEE|DROPPED STITCH/COFFEE 20¢/SIT DOWN BEFORE YOU FALL DOWN|awning
W 38th St
models_salad|The Thin Model|coffee shop|6th-7th|THE THIN MODEL · SALADS|THE THIN MODEL/SALADS · BLACK COFFEE/PIE FOR EVERYONE ELSE|awning
czars_dairy|Blintz Brothers|dairy restaurant|7th-8th|BLINTZ BROTHERS · DAIRY|BLINTZ BROTHERS/BLINTZES · SOUR CREAM/THE THIRD ONE IS A MISTAKE|awning
W 39th St
cutters_counter|Cutters' Counter|luncheonette|7th-8th|CUTTERS' COUNTER · 6 A.M.|CUTTERS' COUNTER/HAM & EGG 65¢/NINE FINGERS, TEN PERCENT OFF|awning
W 40th St
salesman_grill|The Expense Account|grill|7th-8th|THE EXPENSE ACCOUNT · GRILL|EXPENSE ACCOUNT/STEAKS · CHOPS/RECEIPTS WITH ANY NUMBER|neon
W 35th St
two_shift|Two Shift Taxi|taxi fleet garage|8th-9th|TWO SHIFT TAXI · GARAGE|TWO SHIFT TAXI/FLEET GARAGE/DRIVERS WANTED. ALWAYS|wall
hernias_trucking|Lift & Lament Trucking|trucking|8th-9th|LIFT & LAMENT TRUCKING|LIFT & LAMENT/GARMENT TRUCKING/YOU POINT, WE GROAN|wall
hangar_garage|Rack & Van Rentals|van rental|8th-9th|RACK & VAN · RENTALS|RACK & VAN/BY THE HOUR/BRING IT BACK WITH THE DOORS|wall
W 36th St
overnight_freight|Tomorrow Freight|freight|8th-9th|TOMORROW FREIGHT|TOMORROW FREIGHT/OVERNIGHT TO BOSTON/THE NAME IS THE PROMISE|wall
W 38th St
park_and_pray|Park & Pray Garage|garage|8th-9th|PARK & PRAY · $2 A DAY|PARK & PRAY/$2 ALL DAY/NOT RESPONSIBLE. NEVER WERE|wall
W 39th St
axle_brothers|Achselrod Truck Repair|truck repair|8th-9th|ACHSELROD TRUCK REPAIR|ACHSELROD/TRUCKS REPAIRED/IT WAS LIKE THAT|wall
9th Ave
prime_cut|Scaramella Prime Meats|butcher|37th-38th|SCARAMELLA PRIME MEATS|SCARAMELLA/VEAL · LAMB · TRIPE/POINT, DON'T TOUCH|awning
fish_hook|Baccalaro Fish|fish|38th-39th|BACCALARO FISH|BACCALARO/FISH · CLAMS · EELS/IT WAS SWIMMING WHEN WE MET|awning
produce_king|Tomato Tommasino|produce|38th-39th|TOMATO TOMMASINO · PRODUCE|TOMATO TOMMASINO/3 LBS. $1/SQUEEZE YOUR OWN HUSBAND|awning
spice_house|Paprikas & Daughters|spices|39th-40th|PAPRIKAS & DAUGHTERS · SPICES|PAPRIKAS/& DAUGHTERS/SPICES · OLIVES · FETA|awning
bread_street|Crostarella Bakery|bakery|38th-39th|CROSTARELLA BAKERY|CROSTARELLA/BREAD · RINGS · BISCOTTI/SOLD OUT BY TEN|awning
longshore_bar|The Eighth Hour|bar|36th-37th|THE EIGHTH HOUR · BAR|EIGHTH HOUR/BAR · GRILL/OPENS AT EIGHT. A.M.|neon
nuts_bolts|Nutzbaum Hardware|hardware|36th-37th|NUTZBAUM HARDWARE · KEYS|NUTZBAUM/KEYS · PAINT · ROPE/WE DON'T ASK ABOUT THE ROPE|awning
wash_wring|Wash & Wring Laundry|laundry|35th-36th|WASH & WRING LAUNDRY|WASH & WRING/SHIRTS 30¢/WE RETURN MOST BUTTONS|awning
cheese_cave|Provolini Cheese|cheese|39th-40th|PROVOLINI CHEESE|PROVOLINI/CHEESE · SALAMI/FOLLOW YOUR NOSE|awning
live_poultry|Chickarelli Poultry|poultry|37th-38th|CHICKARELLI POULTRY|CHICKARELLI/POULTRY · EGGS/THEY KNEW NOTHING|awning
pasta_shop|Zitella Macaroni|macaroni|39th-40th|ZITELLA MACARONI|ZITELLA/FRESH MACARONI/41 SHAPES. ONE TASTE|awning
flophouse_shoes|Heel & Farewell|shoe repair|35th-36th|HEEL & FAREWELL · SHOE REPAIR|HEEL & FAREWELL/SHOES REPAIRED/30 DAYS, THEN THEY'RE MINE|awning
W 35th St
grosgrain_gus|Grosgrain Gus|ribbons|7th-8th|GROSGRAIN GUS · RIBBONS|GROSGRAIN GUS/RIBBONS/TIED UP TILL THURSDAY|wall
stitchkowitz|Stitchkowitz Embroidery|embroidery|7th-8th|STITCHKOWITZ EMBROIDERY|STITCHKOWITZ/EMBROIDERY/WE SPELL WHAT YOU WRITE|wall
snipkin_shears|Snipkin Shears|cutting tools|7th-8th|SNIPKIN SHEARS · TABLES|SNIPKIN/SHEARS · CUTTING TABLES/COUNT YOUR FINGERS|wall
ostrichman|Ostrichman Feathers|feathers|7th-8th|OSTRICHMAN FEATHERS|OSTRICHMAN/PLUMES · BOAS/THE BIRD GOT AWAY|wall
close_enough|Close Enough Barbers|barber|7th-8th|CLOSE ENOUGH · BARBER|CLOSE ENOUGH/HAIRCUT $2.50/EARS EXTRA|awning
W 36th St
skinflinter|Skinflinter & Co.|skins|7th-8th|SKINFLINTER · SKINS|SKINFLINTER/LEATHER · SKINS/NO, THAT'S THE PRICE|wall
headless_helen|Headless Helen|dress forms|7th-8th|HEADLESS HELEN DRESS FORMS|HEADLESS HELEN/DRESS FORMS/SHE NEVER COMPLAINS|wall
odds_edelstein|Odds & Edelstein|notions|7th-8th|ODDS & EDELSTEIN · NOTIONS|ODDS & EDELSTEIN/NOTIONS/THE ODDS RETIRED|wall
stogieman|Stogieman Cigars|cigar store|7th-8th|STOGIEMAN CIGARS · PAPERS|STOGIEMAN/CIGARS · PAPERS · CANDY|awning
crosshatchett|Crosshatchett Embroidery|embroidery|7th-8th|CROSSHATCHETT · MONOGRAMS|CROSSHATCHETT/MONOGRAMS/MARRY SOMEONE WITH AN I|wall
W 38th St
bindelbaumer|Bindelbaumer Trim|trimmings|7th-8th|BINDELBAUMER · BIAS TAPE|BINDELBAUMER/BIAS TAPE · PIPING/WE ADMIT THE BIAS|wall
petalovsky|Petalovsky Silk Flowers|silk flowers|7th-8th|PETALOVSKY · SILK FLOWERS|PETALOVSKY/SILK FLOWERS/NEVER ALIVE. NEVER WILTS|wall
half_yard_harry|Half-Yard Harry|remnants|7th-8th|HALF-YARD HARRY · REMNANTS|HALF-YARD HARRY/REMNANTS/MAKE A SMALLER DRESS|wall
tongue_tied|Tongue Tied Shine|shoe shine|7th-8th|TONGUE TIED · SHOE SHINE|TONGUE TIED/SHINE 50¢ · LACES|awning
short_sleeve|The Short Sleeve|luncheonette|7th-8th|THE SHORT SLEEVE · LUNCH|SHORT SLEEVE/SOUP · FRANKS · PIE|awning
W 39th St
moultman|Moultman Feathers|feathers|7th-8th|MOULTMAN · FEATHERS|MOULTMAN/FEATHERS · DOWN/SNEEZE OUTSIDE|wall
sharplessly|Sharplessly Grinding|scissors|7th-8th|SHARPLESSLY · KNIVES GROUND|SHARPLESSLY/SCISSORS GROUND/YES, HE'S HEARD IT|wall
kreplovsky|Kreplovsky Beading|beading|7th-8th|KREPLOVSKY BEADING|KREPLOVSKY/BEADING BY HAND/WHOSE HAND, DON'T ASK|wall
mostly_wool|Mostly Wool|remnants|7th-8th|MOSTLY WOOL · REMNANTS|MOSTLY WOOL/REMNANTS · ENDS|wall
bownott_bros|Bownott Brothers|ribbons|7th-8th|BOWNOTT BROS. · RIBBON|BOWNOTT BROS./RIBBON · CORD · BRAID/BOW? NOT US. JUST RIBBON|wall
W 40th St
levelmann|Levelmann Tables|cutting tables|7th-8th|LEVELMANN CUTTING TABLES|LEVELMANN/CUTTING TABLES/THE FLOOR IS CROOKED|wall
muskratsky|Muskratsky Skins|skins|7th-8th|MUSKRATSKY · FURS & SKINS|MUSKRATSKY/FURS · SKINS/SEAL. MOSTLY|wall
pincushion_pearl|Pincushion Pearl|notions|7th-8th|PINCUSHION PEARL · NOTIONS|PINCUSHION PEARL/PINS · NEEDLES · OPINIONS|wall
figure_ate|Figure Ate Forms|dress forms|7th-8th|FIGURE ATE · DRESS FORMS|FIGURE ATE/DRESS FORMS/ADJUSTABLE AFTER LUNCH|wall
standing_room|Eat Upright|lunch counter|7th-8th|EAT UPRIGHT · LUNCH|EAT UPRIGHT/LUNCH 95¢/STOOLS ARE FOR CLOSERS|awning
ash_wednesday|Ash Wednesday Cigars|cigar store|7th-8th|ASH WEDNESDAY · CIGARS|ASH WEDNESDAY/CIGARS · PIPES/OPEN THURSDAYS TOO|awning
'''

# title | poster line | genre | theater
FILMS = '''
FIST OF THE PAPER TIGER|Fold him once and he folds you twice.|kung fu|velvet_moon
HOUSE OF THE WAX SAINT|Pray she doesn't melt.|horror|velvet_moon
THUNDER OF SILVER FIST|You hear it after it hits you.|kung fu|velvet_moon
THE LODGER FROM MALMO|He came for a week. He stayed for the sauna.|foreign|pharaoh
SHERIFF OF PARAMUS|The law ends at the mall.|western|new_rotterdam
WIDOW OF WEEHAWKEN|She buried three husbands. The fourth is digging.|horror|daphne
SEVEN FISTS OVER HOBOKEN|One ferry. Seven fists. No refunds.|kung fu|cormorant
THING IN THE GOWANUS|They dumped it there in '38. It remembers.|monster|cormorant
ONE-LUNG BOXER OF NYACK|He can't breathe. Neither will they.|kung fu|equality
THE 37TH BUCKET|Thirty-six buckets made him strong. This one's personal.|kung fu|madrigal
DRAGON MEETS DENTIST|Open wide. Fight dirty.|kung fu|madrigal
THE CRAWLING LAUNDRY|You left it too long.|monster|daphne
DEATH TAKES THE LOCAL|Next stop: nobody.|thriller|gilded_lyre
BIG LEON PAYS THE RENT|They wanted it on the first. He brought it on the roof.|action|gilded_lyre
COP WITH TWO BADGES|One was real. Neither was clean.|crime|gilded_lyre
TURNPIKE NUNS|Exact change. No mercy.|biker|new_rotterdam
HELL HAS NO HUBCAPS|He went to Newark for parts. He came back in them.|car chase|little_valor
RENALDO COLLECTS|God forgives. Renaldo has a list.|western|little_valor
A COFFIN FULL OF LIRA|Everybody digs for something.|western|little_valor
EXACT CHANGE ONLY|Fifty cents. Or else.|thriller|new_rotterdam
SWEDISH FILING CLERKS|They put everything in order. Slowly.|foreign|pharaoh
STOCKHOLM NIGHT SCHOOL|The class nobody cuts.|foreign|pharaoh
THE MUMMY'S LANDLORD|Three thousand years behind on the rent.|horror|comet
BRAIN WON'T MOVE OUT|It pays nothing. It wants everything.|horror|palisade
GRAVEDIGGERS LOCAL 12|On strike. And now so are the dead.|horror|comet
ATLANTIC CITY VAMPIRES|The house always drinks.|horror|comet
THE GIANT CLAM|It opened. Brooklyn closed.|monster|palisade
MANTIS KNEE COBRA ELBOW|Two masters. Four joints. One bus station.|kung fu|cormorant
ACCOUNTANT WITH ONE FIST|He was good with figures. He broke most of them.|kung fu|palisade
MOTORCYCLE WIDOWS|They got the insurance. They bought the bikes.|biker|ballyhoo
BULLETS DON'T TIP|He waited tables. Then he quit waiting.|action|equality
NO PARKING ON SUNDAY|They towed the wrong man's car.|action|equality
THE NIGHT PLUMBER|He charges by the hour. He is very slow.|adult|glee
OVERTIME AT THE OFFICE|Nobody files anything.|adult|glee
HOUSE CALLS ONLY|The doctor is out. Way out.|adult|glee
THE WRONG ROBE|It was hanging there.|adult|boudoir
ROOM WITH A DRAFT|Somebody should shut that.|adult|boudoir
THE LANDLADY KNOWS|She always knew.|adult|boudoir
THIRD COP FROM THE LEFT|He had one line. He said it with a gun.|crime|bit_part
WAITER NUMBER TWO|He took their orders. Now he gives them.|thriller|bit_part
'''
# theater | marquee face (at most 24 characters a row: capitals, digits, ' & - . only) | small board
MARQUEES = '''
velvet_moon|FIST OF THE PAPER TIGER/HOUSE OF THE WAX SAINT/THUNDER OF SILVER FIST|3 FEATURES · CONTINUOUS · $1
cormorant|SEVEN FISTS OVER HOBOKEN/THING IN THE GOWANUS/MANTIS KNEE COBRA ELBOW|KUNG FU · HORROR · CONTINUOUS
gilded_lyre|BIG LEON PAYS THE RENT/DEATH TAKES THE LOCAL/COP WITH TWO BADGES|2 HITS · AIR COOLED
pharaoh|SWEDISH FILING CLERKS/STOCKHOLM NIGHT SCHOOL/THE LODGER FROM MALMO|24 HRS · 99¢ · NO ONE UNDER 18
comet|THE MUMMY'S LANDLORD/ATLANTIC CITY VAMPIRES/GRAVEDIGGERS LOCAL 12|LATE SHOW · 3 FEATURES
ballyhoo|HOT ASPHALT/SWITCHYARD/MOTORCYCLE WIDOWS|FIRST RUN · SECOND THOUGHTS
little_valor|HELL HAS NO HUBCAPS/RENALDO COLLECTS/A COFFIN FULL OF LIRA|ACTION · WESTERNS · ALL SEATS $1
madrigal|THE BRASS FIST/THE 37TH BUCKET/DRAGON MEETS DENTIST|3 KUNG FU HITS · CONTINUOUS
daphne|BLOOD MOON OVER BAYONNE/WIDOW OF WEEHAWKEN/THE CRAWLING LAUNDRY|3 HORROR HITS · NURSE ON DUTY
new_rotterdam|SHERIFF OF PARAMUS/TURNPIKE NUNS/EXACT CHANGE ONLY|BALCONY OPEN · MOSTLY
palisade|THE GIANT CLAM/BRAIN WON'T MOVE OUT/ACCOUNTANT WITH ONE FIST|3 FEATURES · SLEEP AT OWN RISK
equality|ONE-LUNG BOXER OF NYACK/BULLETS DON'T TIP/NO PARKING ON SUNDAY|SECOND RUN · SAME BULLETS
glee|THE NIGHT PLUMBER/OVERTIME AT THE OFFICE/HOUSE CALLS ONLY|ADULTS ONLY · NO REFUNDS
boudoir|THE WRONG ROBE/ROOM WITH A DRAFT/THE LANDLADY KNOWS|ADULTS ONLY · MIND THE STEP
bit_part|THIRD COP FROM THE LEFT/WAITER NUMBER TWO|2 HITS · NOBODY YOU KNOW
'''
# ten more houses: id | name | sign | where
HOUSES = '''
ballyhoo|The Ballyhoo|BALLYHOO|north side, corner of 7th Ave (plain 1930s front)
little_valor|The Little Valor|LITTLE VALOR|north side, no. 207 (narrow)
madrigal|The Madrigal|MADRIGAL|north side, no. 213 (narrow)
daphne|The Daphne|DAPHNE|north side, nos. 215 to 223, sharing the limestone front with The Cormorant
new_rotterdam|The New Rotterdam|NEW ROTTERDAM|south side, no. 214 (grand 1903 house)
palisade|The Palisade|PALISADE|south side, no. 254, near 8th Ave
equality|The Equality|EQUALITY|south side, no. 234 (one bay, a gabled picture board over the marquee)
glee|The Glee 42nd|GLEE 42ND|south side, nos. 244 to 248, one double marquee with the Rococo Burlesk; text only, no pictures
boudoir|The Boudoir|BOUDOIR|north side, no. 249 (4 stories, arched windows; white on a black band); text only, no pictures
bit_part|The Bit Part|THE BIT PART|8th Ave, west side, nos. 693 to 697, north of W 43rd St (a low house with one great arch); not on the 42nd St block and not counted on its painted sign
'''
# side.marquee_letters: the message the player picks | menu text | rows
MESSAGES = '''
live_here|"We live here"|WE LIVE HERE/THIS IS NOT A DETOUR
mother|"Call your mother"|CALL YOUR MOTHER/THEN COME IN
for_rent|"City for rent"|FOR RENT/ONE CITY/SOME WATER DAMAGE
clock|"The clock is wrong"|THE CLOCK IS WRONG/THE BEER IS COLD
heat|"Hot out, cool in"|HOT OUT THERE/LESS HOT IN HERE/WE ARE NOT MONSTERS
thief|"To the thief"|TO THE THIEF/YOU MISSED AN APOSTROPHE/IT'S HERE
myrna|"Let Myrna pick"|MYRNA WAS RIGHT/ABOUT EVERYTHING/SINCE 1944
blank|"Leave it blank"|.
'''
# buildings on 42nd St and Fifth Ave: real | in game | sign | note
STORES = '''
Hotel Commodore, E 42nd St|Hotel Commodore|HOTEL COMMODORE|place name kept; the hotel closed in 1976 and no longer trades
Lord and Taylor, 424 Fifth Ave|Lordling & Tailor|LORDLING & TAILOR|motto: Clothes above your station
Arnold Constable, Fifth Ave at 40th St|Arnold Cummerbund|ARNOLD CUMMERBUND & CO.|still open in summer 1974 on the lower floors, a public library branch above; window card: OLDEST STORE IN TOWN. ASK THE CARPET
Hotel Dixie, 241 W 42nd St and W 43rd St|Hotel Dicey|HOTEL DICEY|brand.hotel_dicey; small sign over the 42nd St entrance, name in lights on the roof of the tower on 43rd
Horn and Hardart, W 42nd St|Hoarder & Hart|HOARDER & HART|existing brand.hoarder_hart
'''
# id | name | kind | sign | window lines
DEUCE = '''
tilt_city|Tilt City|arcade|TILT CITY · PINBALL · 24 HRS|3 PLAYS 25¢/KICK THE MACHINE, MEET EDDIE
silver_flipper|The Silver Flipper|arcade|SILVER FLIPPER · AMUSEMENTS|NO ONE UNDER 18/NO ONE OVER IT EITHER
sharpshooters|Dead-Eye Gallery|arcade|DEAD-EYE · SHOOTING GALLERY|10 SHOTS 25¢/RIFLES PULL LEFT. SO DO WE
playtorium|The Playtorium|arcade|PLAYTORIUM · SKILL GAMES|CHANGE MADE/NOT ADVICE
photo_booth_row|Four for a Quarter|arcade|FOUR FOR A QUARTER · PHOTOS|ONE FOR HIM, ONE FOR HER/TWO FOR THE LAWYERS
empire_skeeball|Lucky Alley|arcade|LUCKY ALLEY · ROLL A BALL|WIN A LAMP/EVERYBODY GETS THE LAMP
grandee_cafeteria|The Grandee Cafeteria|cafeteria|GRANDEE CAFETERIA · ALL NIGHT|FRANKS & BEANS 85¢/ONE HOUR PER COFFEE
steam_table|Steam Table Sam's|cafeteria|STEAM TABLE SAM'S · HOT MEALS|ROAST BEEF $1.65/IT WAS WARM AT NOON
deuce_donut|Dunkmore Donuts|cafeteria|DUNKMORE DONUTS · COFFEE|COFFEE 20¢/HOLES FREE WITH ATTITUDE
papaya_pete|Papaya Pete's|cafeteria|PAPAYA PETE'S · FRANKS 35¢|GOOD FOR THE STOMACH/WHOSE, WE DON'T SAY
slice_heaven|Mount Mozzarella|cafeteria|MOUNT MOZZARELLA · PIZZA|SLICE 35¢/FOLD IT LIKE AN ADULT
chop_suey_loft|Golden Ladle|cafeteria|GOLDEN LADLE · CHOW MEIN · 2ND FL.|LUNCH $1.35/STAIRS ARE THE APPETIZER
wax_drawer|The Wax Drawer|record shop|THE WAX DRAWER · 45s · LPs|45s 79¢/NO, WE WON'T HUM IT
soul_shelf|Soul Shelf|record shop|SOUL SHELF · R&B · GOSPEL|SPEAKER'S OUTSIDE/CASH IS INSIDE
ritmo_discos|Discos Ritmo Alto|record shop|DISCOS RITMO ALTO · SALSA|LO ÚLTIMO DE LA ISLA/IF YOU DANCE, YOU BUY
scratch_n_save|Scratch 'n' Save|record shop|SCRATCH 'N' SAVE · USED RECORDS|LPs $1.50/B SIDES ARE NOBODY'S FAULT
spindle_hole|The Spindle|record shop|THE SPINDLE · 8-TRACKS · TAPES|8-TRACKS $4.95/THEY CLICK. THEY ALL CLICK
hotel_fennimont|Hotel Fennimont|hotel|HOTEL FENNIMONT · ROOMS|WEEKLY RATES/HOURLY REGRETS
hobarts_museum|Humdinger's Museum|museum|HUMDINGER'S MUSEUM · WONDERS BELOW|THE FLEAS HAVE RETIRED/THE SIGN HAS NOT
rococo_burlesk|Rococo Burlesk|burlesque house|ROCOCO BURLESK · 5 SHOWS DAILY|LIVE ON STAGE/THE BAND IS ON TAPE
teletrack_42nd|Telehoof, 42nd Street|betting office|TELEHOOF · 42ND ST BRANCH|HORSES BY WIRE/REGRETS IN PERSON
back_issue_books|Back Issue Books|bookshop|BACK ISSUE BOOKS · MAGAZINES|BROWSING 50¢/MEANING TO IS FREE
frugal_savings|Frugal Savings Bank|closed bank|FRUGAL SAVINGS BANK|THIS OFFICE IS CLOSED/THE MONEY LEFT FIRST
muddles|Muddle's|sporting goods|MUDDLE'S · SPORTING GOODS|ARMY SURPLUS/IT'S IN HERE SOMEWHERE
singed_steak|Singed Steak|grill|PEP-UP COLA · SINGED STEAK|STEAK, POTATO, ROLL $1.79/ALL THREE ARE BROWN
plain_brown_books|Plain Brown Books|bookshop|PLAIN BROWN BOOKS|WE WRAP EVERYTHING/EVEN THE COOKBOOKS
overexposed|Overexposed Cameras|camera shop|OVEREXPOSED · CAMERAS|FILM · FLASHBULBS/LAST PRICE IS NOT THE LAST PRICE
west_soochow|West Soochow|restaurant and bar|WEST SOOCHOW · CHOW MEIN|CHINESE-AMERICAN · COCKTAILS/ONE FROM A, TWO FROM THE BAR
nudnicks|Nudnick's|orange drink stand|NUDNICK'S · ORANGE DRINK|FRANKS 35¢/STILL HERE?
whelmed|Whelmed Drugs|drugstore|WHELMED DRUGS|PRESCRIPTIONS · SUNDRIES/NEITHER OVER NOR UNDER
gristlocks_grill|Gristlock's Grill|grill|GRISTLOCK'S GRILL · STEAKS|SIRLOIN $2.95/KNIFE ON REQUEST
'''
# id | room | kind | where | w x h m | lines | when | hand
PAPERS = '''
corwin.notice_sale|interior.corwin_lobby|legal notice|taped over the mailboxes|0.22x0.36|NOTICE/TO ALL RESIDENTS OF/THE CORWIN HOTEL/THE PREMISES HAVE BEEN ACQUIRED BY/CORWIN RESIDENTIAL ASSOCIATES./NOTWITHSTANDING ANY PRIOR ARRANGEMENT,/ALL TENANCIES ARE UNDER REVIEW./INQUIRIES TO H. LISLE, COUNSEL.|M1 o4 to M7|typed
corwin.notice_30days|interior.corwin_lobby|legal notice|yellow; under every door and in Prentiss's stack|0.22x0.36|THIRTY-DAY NOTICE/THE OCCUPANT IS REQUESTED TO/VACATE BY JULY 31, 1974./RELOCATION ASSISTANCE: $500/FOR EARLY DEPARTURE./CORWIN RESIDENTIAL ASSOCIATES/H. LISLE, COUNSEL|M7|typed on yellow
corwin.notice_mail|interior.corwin_lobby|house notice|beside the mailboxes|0.22x0.28|MAIL/COMES AT TEN. OR IT DOESN'T./WE DO NOT READ IT./WE DO NOT HOLD IT FOR THE DEAD./— MGMT.|always|typed card
corwin.notice_water|interior.corwin_floor11|house notice|corridor wall|0.22x0.28|HOT WATER/6 TO 9 A.M./RUN IT TWO MINUTES./BROWN IS NORMAL. GREEN, TELL GUS.|always|typed card
corwin.notice_fans|interior.corwin_lobby|house notice|corridor by the stairs|0.22x0.28|FANS/ONE PER ROOM./NO AIR CONDITIONERS WITHOUT PERMISSION./NOBODY HAS EVER HAD PERMISSION.|always|typed card
corwin.notice_fire|interior.corwin_floor11|house notice|stair door|0.22x0.28|IN CASE OF FIRE/WALK DOWN. DO NOT RUN./KNOCK ON EVERY DOOR YOU PASS.|always|typed card; Odessa underlined the last line
corwin.notice_chairs|interior.corwin_lobby|house notice|over the lobby chairs|0.22x0.28|LOBBY CHAIRS/ARE FOR RESIDENTS./SLEEPING IS DONE UPSTAIRS./THE ONE BY THE RADIATOR IS TAKEN.|always|typed card
corwin.counter_sign|interior.corwin_lobby|handwritten sign|on the counter|0.18x0.12|BACK IN 5 MIN./(LOOK FOR ME ON 11)|always|Teddy, pen
corwin.photo_opening|interior.corwin_lobby|photo caption|framed photograph behind the desk|0.14x0.03|OPENING NIGHT, 1911. BOTH ELEVATORS WORKING.|always|brass plate; staff on the front steps, faces small
corwin.photo_band|interior.corwin_lobby|photo caption|framed photograph behind the desk|0.14x0.03|THE CORWIN ROOF BAND, 1926|always|brass plate; six invented musicians by the roof tank
corwin.photo_snow|interior.corwin_lobby|photo caption|framed photograph behind the desk|0.14x0.03|W 31ST ST, THE BIG SNOW, 1947|always|brass plate; the street buried, nobody recognizable
corwin.photo_staff|interior.corwin_lobby|photo caption|framed photograph behind the desk|0.14x0.03|STAFF PICNIC, 1953. IT RAINED.|always|brass plate; adults under a tarpaulin
corwin.desk_rates|interior.corwin_lobby|rate card|behind the desk glass|0.25x0.30|ROOMS/DAY $6 · WEEK $28/MONTH $95/KEY DEPOSIT $1/LOST KEY $2/LOST GUEST, ASK DESK|always|painted card
corwin.desk_bell|interior.corwin_lobby|card|beside the desk bell|0.12x0.08|RING ONCE./HE HEARD YOU.|always|Teddy, pen
corwin.phone_card|interior.corwin_lobby|card|on the pay phone|0.12x0.16|3 MINUTES./OTHERS HAVE FAMILIES TOO./— O. PRUITT, 1104|always|Odessa, careful capitals
corwin.mail_tags|interior.corwin_lobby|name tags|on the mailboxes|0.06x0.02|OSTROW 703/PRUITT 1104/HOLLIS 1112/RIVERA 612/ARCE 9F/WILKIE BSMT/OCCUPANT/DECEASED — RETURN|always|mixed hands, one per box
corwin.radio_note|interior.corwin_lobby|note|on the lobby radio|0.12x0.10|DO NOT TOUCH THE DIAL./SHIPPING NEWS AT 11:05./— W. HOLLIS|always|Hollis, shaky
corwin.manny_note|interior.corwin_lobby|shift note|desk blotter|0.14x0.20|TEDDY —/614 SAYS WATER. 902 SAYS NO WATER./I THINK IS THE SAME WATER./FAN IS FOR HOLLIS. — MANNY|M2|Manny, ballpoint
corwin.calendar|interior.corwin_lobby|calendar|wall behind the desk|0.30x0.45|KRAUSE HARDWARE/JUNE 1974/SMTWTFS · 1-30 · THE 1ST IS A SATURDAY/MONDAYS CIRCLED: RENT|June|printed, red circles
corwin.f11_window|interior.corwin_floor11|notice|by the hall window|0.20x0.14|THIS WINDOW OPENS./DO NOT PROVE IT.|always|Gus, marker
corwin.f11_ladies|interior.corwin_floor11|sign-up sheet|shared bathroom door|0.20x0.28|BATH — SATURDAY/6:00 PRUITT/6:20 PRUITT (HAIR)/6:40 HOLLIS/7:00 WHOEVER IS LEFT|always|Odessa
corwin.hollis_pension|interior.corwin_floor11|letter|1112, propped on the radio|0.21x0.28|MERCHANT SEAMEN'S PENSION FUND/DEAR MR. HOLLIS:/OUR RECORDS SHOW YOU DECEASED/AS OF MARCH 1971./PLEASE CONFIRM IN WRITING.|always|typed; Hollis has written STILL AFLOAT across it
corwin.hollis_menu|interior.corwin_floor11|old ship's menu|1112, framed|0.18x0.26|S.S. ALMA THORNE/CHRISTMAS DINNER, 1951/ROAST HAM · YAMS/PLUM DUFF/COOK: W. HOLLIS|always|printed
corwin.gus_boiler|interior.corwin_basement|card|on the boiler|0.24x0.18|BOILER, 1911./TALK NICE TO HER./IF SHE KNOCKS TWICE, LEAVE.|always|Gus, marker
corwin.gus_panel|interior.corwin_basement|label|main panel door|0.20x0.12|FUSE 7 IS ALL OF 7./DO NOT BE CLEVER.|always|Gus, marker
corwin.teddy_letter|interior.corwin_9f|letter|under the St. Christopher|0.21x0.28|TAXI COMMISSION, LICENSE DIVISION/YOUR HACK LICENSE HAS EXPIRED./RENEWAL FEE $20./BRING FORMS 1 THROUGH 7./FORM 5 IS NO LONGER ISSUED.|always|typed form letter
corwin.teddy_carmen|interior.corwin_9f|note|taped on the tupperware lid|0.10x0.08|MIJO, WASH IT./BRING IT BACK./SUNDAY AT TWO. — MA|M2 on|Carmen
hack.rates|loc.penn_hack_stand|cab door and dash card|Stalemate cab, both rear doors|0.20x0.14|60¢ FIRST 1/5 MILE/10¢ EACH ADDITIONAL 1/5/WAITING 10¢ PER 72 SECONDS|always|decal
hack.delroy_dash|loc.penn_hack_stand|dash card|Delroy's cab|0.12x0.08|DRIVER HAS CHANGE FOR A FIVE./DRIVER HAS HEARD THE JOKE.|M3|Delroy
hack.stand_sign|loc.penn_hack_stand|street sign|cab line at Penn|0.45x0.60|TAXI STAND/6 CABS/FORM ONE LINE/THIS MEANS YOU|always|enamel
hack.trip_sheet|loc.penn_hack_stand|trip sheet|clipboard on the seat|0.20x0.30|TRIP SHEET · JUNE 24 1974/PENN TO 23RD & 7TH/23RD TO HERALD SQ/34TH & 6TH TO 42ND & 8TH/TOTAL ______|M3|Delroy, pencil
feld.time_clock|interior.feld_loft|notice|over the time clock|0.30x0.22|PUNCH YOUR OWN CARD./I KNOW YOUR HANDWRITING./AND YOUR COUSIN'S. — S. FELD|always|typed, signed
feld.piece_rates|interior.feld_loft|rate sheet|by the cutting table|0.28x0.40|PIECE RATES — WEEK OF JUNE 24/SET SLEEVE, PAIR . . . 14¢/ZIPPER . . . 11¢/SIDE SEAMS . . . 9¢/COLLAR . . . 16¢/HEM . . . 8¢|always|typed
feld.shop_steward|interior.feld_loft|union notice|cork board|0.22x0.28|THE LOCAL/OPERATORS' MEETING/THURSDAY, AFTER THE BELL/BRING YOUR CARD AND A COMPLAINT/SEE C. ARCE, ROW 3|always|mimeograph
feld.freight|interior.feld_loft|notice|freight elevator|0.30x0.20|FREIGHT CLOSES 5:30./RACKS FIRST. PEOPLE SECOND./DRESSES BEFORE PEOPLE.|always|stencil
feld.orders|interior.feld_loft|order slip|clipped to the first rack|0.14x0.22|FELD FROCKS INC./6/26/74 · RUSH/2 RACKS — STORE DOCK, W 35TH/1 BOX SAMPLE BAGS — W 29TH/BUYERS LEAVE TODAY!!|M4|Feld, pencil
feld.lunch|interior.feld_loft|collection tin|Mei-lin's table|0.10x0.10|COFFEE 10¢/HONOR SYSTEM/WE ARE COUNTING|always|ballpoint
baek.price_list|loc.baek_wholesale|price list|inside the door|0.30x0.45|SEOUL STAR IMPORTS/WHOLESALE ONLY · 도매/SHAG WIG . . . $48 DOZ./LONG FALL . . . $60 DOZ./EVENING BAG . . . $30 DOZ./MINIMUM ONE DOZEN/NOBODY HAS TWELVE HEADS. PLAN AHEAD|always|typed
baek.receipt|loc.baek_wholesale|receipt|counter pad|0.10x0.16|RECEIPT/RECEIVED: $20/FOR: PROTECTION/FROM: ______/PLEASE EXPLAIN|M4|Mr. Baek, very neat
baek.calendar|loc.baek_wholesale|calendar|behind the counter|0.30x0.45|달빛은행 · 서울/1974년 6월/MOONLIGHT BANK · SEOUL|June|printed
baek.kye_note|loc.baek_wholesale|note|by the phone|0.10x0.12|계 — 일요일/KYE — SUNDAY/HANYANG HOUSE|always|Mi-sook
baek.truck_log|loc.baek_wholesale|list|taped inside the gate|0.14x0.20|TRUCKS THAT ASKED FOR MONEY/JUNE 3 · JUNE 10 · JUNE 17/UNIT 4. ALWAYS UNIT 4.|M4|Mr. Baek
lunch.menu|loc.lisle_luncheonette|menu board|over the counter|1.60x0.60|TUNA ON RYE . . . 85¢/EGG SALAD . . . 75¢/GRILLED CHEESE . . . 70¢/BLT . . . 95¢/SOUP OF THE DAY . . . 45¢/EGG CREAM . . . 35¢/COFFEE . . . 20¢ · PIE . . . 40¢|always|slot letters
lunch.special|loc.lisle_luncheonette|chalkboard|by the register|0.40x0.60|FRIDAY/TUNA CASSEROLE $1.35/YES IT IS THE SAME TUNA|M5|chalk
lunch.counter|loc.lisle_luncheonette|notice|counter mirror|0.30x0.14|12 TO 2: EAT. PAY. GRIEVE OUTSIDE.|always|Mrs. Halloran
lunch.check|loc.lisle_luncheonette|guest check|beside Lisle's plate|0.09x0.16|TUNA RYE  .85/COFFEE  .20/TAX  .07/TOTAL  1.12/WANTED A RECEIPT|M5|waitress, pencil
penn.events|loc.hotel_pennsylvania|events board|lobby|0.60x0.80|TODAY — FRIDAY, JUNE 28/BUTTON & BUCKLE MEN — PARLOR A/LADIES' BRIDGE, OHIO — PARLOR C/ALUMINUM SIDING — BALLROOM/PLEASE DO NOT MIX|M5|slot letters
penn.menu|loc.hotel_pennsylvania|menu|Carmine Room tables|0.22x0.34|THE CARMINE ROOM/SHRIMP COCKTAIL . . . $2.25/CHICKEN À LA KING . . . $4.50/SIRLOIN . . . $6.95/COFFEE . . . 50¢/DANCING NIGHTLY · LEW DARROW ORCH.|always|printed
penn.tent_card|loc.hotel_pennsylvania|table card|lobby tables|0.12x0.16|THIS TABLE IS RESERVED/FOR GUESTS OF THE HOTEL./WE CAN TELL.|always|printed
penn.staff_door|loc.hotel_pennsylvania|notice|staff entrance, W 33rd|0.30x0.40|EMPLOYEES ONLY/BAGS WILL BE LOOKED IN/SMILE BEGINS AT THIS DOOR|M6|stencil
penn.staff_rota|loc.hotel_pennsylvania|rota|inside the staff entrance|0.28x0.40|HOUSEKEEPING — SUN. JUNE 30/FL. 6 . . . CLAUDETTE/FL. 7 . . . BERNICE/FL. 8 . . . CLAUDETTE/FL. 9 . . . SEE CLAUDETTE|M6|typed
arden.car_list|interior.arden_lobby|handwritten card|behind the bar, beside the register|0.13x0.20|DON'T GET IN/BLUE SEDAN, JERSEY, SMILES/GREEN WAGON, NO BACK HANDLES/TAN COUPE, SAYS HE'S A COP/ASK RITA|always|many hands, two pens
arden.prices|interior.arden_lobby|bar prices|behind the bar|0.40x0.50|BEER 50¢/WHISKEY $1/HIGHBALL $1.25/CLUB SODA 50¢/OPINIONS EXTRA|always|chalk, Rita
arden.no_credit|interior.arden_lobby|sign|over the register|0.30x0.14|NO CREDIT — RITA/NOT YOU EITHER|always|Rita, lipstick pencil
arden.back_table|interior.arden_lobby|reserved card|the back table|0.12x0.08|RESERVED/SUNDAYS/SEWING CIRCLE|M6|Rita
arden.jukebox|interior.arden_lobby|notice|on the jukebox|0.16x0.10|3 PLAYS 25¢/NO SAD ONES BEFORE NINE|always|Rita
arden.service_door|interior.arden_lobby|sign|service door|0.30x0.12|PORTER ONLY/KNOCK AND WAIT. — M. TEAGUE|M6|Marcus, neat brush
arden.calendar|interior.arden_lobby|calendar|beside the till|0.30x0.45|LAST TRAIN LIQUORS/JUNE 1974/EVERY SUNDAY CIRCLED, NO NOTE|June|printed, pencil circles
arden.house_rules|interior.arden_lobby|notice|front desk|0.24x0.32|HOTEL ARDEN/PAY FIRST./CHECKOUT 11 A.M. SHARP./THE ELEVATOR IS AN OPINION./NO COOKING, NO PETS, NO FIRES.|always|typed
form.sixth|interior.teletrack|racing form|tacked by the windows, copies on the floor|0.29x0.40|THE ALSO-RAN/DAILY RACING PAPER · 35¢/SIXTH RACE · AQUEDUCT · SIX FURLONGS/1  SECOND THOUGHTS . . . HAS THEM LATE/2  NINTH AVENUE LADY . . . LIKES A CROWD/3  BROWNOUT BABY . . . FADES AT NIGHT/4  KASTORIA ROSE . . . WELL DRESSED/5  UNION CARD . . . WALKED OFF LAST TIME/6  BAD PENNY . . . TURNS UP/OUR PICK: 2 - 4 - 6/OUR RECORD: DO NOT ASK|always|printed; someone has circled number 1, twice
form.eighth|interior.teletrack|racing form|on the ledge with the chained pencils|0.29x0.40|THE ALSO-RAN/EIGHTH RACE · BELMONT · ONE MILE/1  LUCKY QUARTER . . . HEADS OR TAILS/2  GILDED LYRE . . . PLAYS THE SAME TUNE/3  HOT CO WIN . . . COLD SINCE MAY/4  RAINY THURSDAY . . . NEEDS RAIN/5  POP'S CORNER . . . NEVER LEAVES IT/THE TRACK IS FAST. THE HORSES VARY|always|printed
form.how_to|interior.teletrack|notice|beside window 3|0.30x0.40|HOW TO BET/1. PICK A HORSE./2. TELL THE WINDOW, NOT THE HORSE./3. KEEP YOUR TICKET./4. STOP KEEPING YOUR TICKET./MINIMUM $2|always|typed
form.pencils|interior.teletrack|notice|over the pencil ledge|0.24x0.10|THE CHAIN IS FOR THE PENCIL./THE PENCIL IS FOR EVERYBODY.|always|marker
form.shamrock|interior.shamrock_rail|racing form|folded on the bar by the last stool|0.29x0.20|THE ALSO-RAN/YESTERDAY'S LOSERS, TODAY'S FAVORITES/INSIDE: A SYSTEM THAT WORKS (P. 6)/CORRECTION TO THE SYSTEM (P. 7)|always|printed; beer ring
page.classified|interior.royal_cafeteria|newspaper page|left on a window table|0.29x0.38|THE DAILY TICKER · CLASSIFIED/ROOMS/W 40S. SUNNY. SOME WALLS. $28 WK./W 31. QUIET MAN PREFERRED. WAS LOUD MAN'S./HELP WANTED/WAITER, NIGHTS. MUST CARRY FOUR PLATES./COUNTERMAN. MUST CARRY A TUNE. NO TENORS./LOST/GREEN PARROT, VIC. NINTH AVE. SWEARS./FOUND/GREEN PARROT. PLEASE. ANYBODY.|always|printed
page.advice|interior.corwin_lobby|newspaper page|on the lobby table|0.29x0.38|THE DAILY TICKER · DEAR MRS. BLUNT/DEAR MRS. BLUNT:/MY HUSBAND HAS NOT SPOKEN SINCE MARCH./— PEACEFUL IN QUEENS/DEAR PEACEFUL:/DO NOTHING. TOUCH NOTHING./DEAR MRS. BLUNT:/IS IT RUDE TO CORRECT MY LANDLORD?/— COLD IN CHELSEA/DEAR COLD: IN WRITING. KEEP A COPY.|always|printed; Bernard has fixed a comma in red
page.weather|interior.shamrock_rail|newspaper page|under the bar's short leg|0.29x0.20|THE DAILY TICKER · WEATHER/TODAY: HOT. TONIGHT: HOT, BUT DARK./TOMORROW: SEE TODAY./AIR: VISIBLE|June to August|printed
page.lineup|interior.corwin_floor11|newspaper page|taped inside 1112's closet door|0.29x0.38|MANHATTAN EVENING DISPATCH · SHIPPING/ARRIVED: NOBODY YOU KNOW/SAILED: THE LAST OF THE GOOD COOKS/PIER 88 . . . EMPTY/PIER 90 . . . EMPTY/PIER 92 . . . FISHING, UNOFFICIAL|always|printed; Hollis has underlined PIER 90
corwin.water_off|interior.corwin_lobby|house notice|beside the elevator|0.22x0.28|WATER WILL BE OFF/TUESDAY 9 TO 12./HOT WATER WILL BE OFF/AS USUAL.|M9 to M18|Gus, marker
corwin.power_order|interior.corwin_basement|letter|taped to the main panel|0.21x0.28|CORWIN RESIDENTIAL ASSOCIATES/JULY 29, 1974/TO: BUILDING SUPERINTENDENT/ELECTRICAL UPGRADE, TWO DAYS./SHUT DOWN ALL FLOORS AND THE LOBBY./NO NOTICE TO TENANTS IS REQUIRED./V. PRENTISS|M19|typed on letterhead
corwin.wake|interior.corwin_lobby|card|on the desk beside the radio|0.20x0.14|WALTER HOLLIS/COOK, MERCHANT MARINE/COFFEE IS ON. SIT DOWN./LEAVE THE RADIO PLAYING.|M19 o7 to the end|Odessa, church hand
corwin.radio_night|interior.corwin_lobby|house notice|on the desk|0.22x0.16|THE PRESIDENT AT NINE./BRING YOUR OWN CHAIR./NO CHEERING BEFORE HE FINISHES.|M22|Bernard, typed
corwin.fire_watch|interior.corwin_lobby|sign-up sheet|over the mailboxes|0.22x0.36|FIRE WATCH/10 TO 12 . . . B. OSTROW/12 TO 2 . . . M. SOTO/2 TO 4 . . . T. ARCE/4 TO 6 . . . O. PRUITT (I AM UP ANYWAY)/SEE SMOKE? YELL FIRST, WRITE LATER|M26 on|four different pens
corwin.march|interior.corwin_lobby|notice|street door, inside|0.28x0.40|WE LIVE HERE/WALK WITH US/FRIDAY, AUGUST 23 · 10 A.M./THIS DOOR TO HERALD SQUARE/COMFORTABLE SHOES. CLEAN LANGUAGE.|M27 to M28|mimeograph, Bernard
corwin.after_march|interior.corwin_lobby|card|where the thirty-day notice hung|0.20x0.10|THIS SPACE AVAILABLE.|M28 on|Odessa, church hand
arden.linen|interior.arden_lobby|house notice|front desk|0.22x0.28|CLEAN SHEETS MONDAY./CLEAN TOWELS THURSDAY./CLEAN GETAWAYS ARE EXTRA.|always|typed
arden.phone|interior.arden_lobby|notice|over the pay phone|0.20x0.14|THREE MINUTES./HE IS NOT GOING TO CHANGE./HANG UP.|always|Rita, lipstick pencil
arden.lightbill|interior.arden_lobby|house notice|by the switch plate|0.20x0.14|CANDLES ARE UNDER THE BAR./MATCHES ARE A NICKEL.|M15 on|Marcus, neat brush
hotel.banquet|interior.pennsylvania_ballroom|events board|by the ballroom doors|0.60x0.80|TONIGHT — FRIDAY, JULY 19/FUR TRADES SUMMER DINNER/HEAD TABLE: MR. S. KALLIS/PLEASE CHECK ALL COATS./YES, IN JULY.|M15|slot letters
hotel.seating|interior.pennsylvania_ballroom|list|easel inside the door|0.40x0.60|TABLE 1 . . . MINK/TABLE 2 . . . PERSIAN LAMB/TABLE 3 . . . FOX/TABLE 9 . . . RABBIT/TABLE 9 IS NOT NEAR THE KITCHEN./TABLE 9 IS IN THE KITCHEN.|M15|hand-lettered
hotel.brownout|loc.hotel_pennsylvania|card|elevator call plates|0.18x0.12|ELEVATORS REST TONIGHT./SO MAY YOU, ON ANY LANDING.|M15 to M16|printed in a hurry
hotel.key_drop|loc.hotel_pennsylvania|notice|front desk|0.22x0.16|LEAVE YOUR KEY./LEAVE THE LAMP./WE COUNT BOTH.|always|printed
shamrock.tab|interior.shamrock_rail|list|behind the bar|0.20x0.30|TABS/DOLAN . . . $14/THE 4 TO 12 . . . $61/C. MAYHEW . . . PAID/C. MAYHEW . . . PAID/C. MAYHEW . . . WHO KEEPS PAYING?|M7 to M22|bartender, pencil
shamrock.rules|interior.shamrock_rail|sign|over the till|0.40x0.16|NO BADGES ON THE BAR./NO GUNS ON THE BAR./ELBOWS ARE FINE.|always|painted board
royal.trays|interior.royal_cafeteria|notice|over the tray rail|0.40x0.20|TAKE A TRAY. TAKE A TICKET./LOSE THE TICKET, PAY $5./NOBODY EATS $5.|always|enamel
bank.brownout|interior.bank_branch|notice|brass stand at the door|0.28x0.36|YOUR MONEY WAS SAFE/DURING FRIDAY'S BROWNOUT./OUR CLOCKS WERE NOT./PLEASE DISREGARD THE TIME.|M16|typed
kallis.card|interior.kallis_salon|card|on the fitting mirror|0.16x0.12|MADAM IS NEVER WARM./MADAM IS WELL DRESSED.|always|engraved
varelas.vault_rules|interior.varelas_vault|notice|inside the vault door|0.30x0.40|40 DEGREES. ALWAYS./SHUT THE DOOR./COUNT THE COATS IN./COUNT YOURSELF OUT. — Y.D.|always|stencil
varelas.calendar|interior.varelas_office|calendar|Eleni's side of the glass|0.30x0.45|ASHGROVE TRUST COMPANY/AUGUST 1974/COMPLIMENTS OF YOUR BANK|August|printed; Eleni has written THIS IS ALL WE GET FREE
varelas.napkin|interior.varelas_office|note|pinned to Eleni's lamp|0.12x0.12|20 WOMEN × $5 × 52 WEEKS/× 7 YEARS/NOT ONE LATE./ASK NIKOS WHEN WE WERE LAST NOT LATE.|M17 on|Eleni, on a napkin
lisle.visitors|interior.lisle_office|card|on Marjorie's desk|0.16x0.10|MR. LISLE IS IN CONFERENCE./MR. LISLE IS ALWAYS IN CONFERENCE.|M16 to M21|typed, M. Kell
gate.dress|interior.iron_gate|card|coat check|0.20x0.14|GENTLEMEN WILL WEAR JACKETS./WE LEND JACKETS./WE REMEMBER WHO BORROWED.|always|printed
hanyang.kye|interior.hanyang_house|card|back room door|0.16x0.12|계 — 일요일/PRIVATE PARTY/TWELVE FAMILIES. ONE POT./NOT THE SOUP POT|always|Mi-sook, neat
garage.dispatch|interior.carriers_garage|notice|on the dispatch booth|0.30x0.40|UNIT 1 . . . ROLLING/UNIT 2 . . . ROLLING/UNIT 3 . . . LUNCH/UNIT 4 . . . DO NOT PUT ON THE RADIO|M24|chalk, Augie
clock.lost|interior.grand_central_concourse|notice|by the information booth|0.30x0.36|LOST ARTICLES, LOWER LEVEL/UMBRELLAS . . . 212/TEETH . . . 4 SETS/TUBA . . . 1/PLEASE COME FOR THE TUBA|always|typed
penn.track_card|interior.penn_station_concourse|notice|on a column|0.30x0.40|TRACK NUMBERS ARE POSTED/TEN MINUTES BEFORE DEPARTURE./RUNNING IS PERMITTED/NINE MINUTES BEFORE.|always|printed
station.token|interior.herald_sq_station|notice|on the token booth glass|0.28x0.14|TOKENS 35¢/NO BILLS OVER $5. NO STORIES.|always|marker
'''
FIFTH = '''
Fifth Ave, 27th to 34th
FINAL DAYS|cameras|GOING OUT OF BUSINESS SINCE 1961
LASTCHANCE AUDIO|radios, hi-fi|ABSOLUTELY THE LAST WEEK. AGAIN
SHUTTERMONGER|cameras|IF THE PRICE IS SMUDGED, ASK
VOLTAGERIA|radios, calculators|POCKET CALCULATOR $49. IT ADDS
MUST GO RADIO|radios, televisions|EVERYTHING MUST GO. NOTHING HAS
PERPETUAL SALE|cameras, watches|LOST OUR LEASE. FOUND IT. SALE STANDS
UNDERFOOT RUGS|Oriental rugs|HAND-KNOTTED. SO ARE THE PRICES
KNOTSFAR RUGS|Oriental rugs|BY APPOINTMENT OR BY WALKING IN
MAGIC ENOUGH|Oriental rugs|THEY DO NOT FLY. DON'T ASK
THREADCOUNTESS|linens|IRISH LINEN, NEW YORK MANNERS
DAMPWORTH LINENS|linens|TABLECLOTHS FOR EVERY SPILL
THE COLD SHEET|linens|PERCALE FOR AUGUST
WHOOPS NOVELTY|novelties, wholesale|WHOLESALE ONLY. LAUGHS RETAIL
JACK & NO BOX|toys, wholesale|BOX SOLD SEPARATELY
OVERWOUND TOYS|toys, wholesale|TO THE TRADE. PLEASE STOP WINDING
BAGGAGE CLAIMED|luggage|NOBODY CAME BACK FOR THESE
HANDLES & SONS|luggage|GUARANTEED TO THE AIRPORT
TINY LIBERTY|souvenirs|SHE'S BIGGER IN PERSON
SNOW GLOBE KING|souvenirs|THE ONLY SNOW TILL DECEMBER
WISH YOU WERE|souvenirs, cards|10 CARDS $1. STAMPS ARE YOUR PROBLEM
STOGIEWORTH|cigars|SMOKE IT OUTSIDE, SAYS YOUR WIFE
THIRD REFILL|coffee shop|COFFEE 20¢. SIT TILL NOON
NEARLY PARIS|perfume|SMELLS LIKE IT FROM HERE
TWO HAND GLOVES|gloves|SINGLES IN THE BASEMENT
SETTLE & DOWNE|furniture house, southwest corner of W 38th (short form on the awnings: SETTLE)|OUR DECORATOR HAS SEEN YOUR SOFA
NOSHMAN|delicatessen and restaurant, 281 Fifth, southeast corner of E 30th|CORNED BEEF SINCE BREAKFAST
Madison Ave, 27th to 35th
CARBON & CLIP|office supplies|IN TRIPLICATE, BY FRIDAY
TRIPLICATE|office supplies|TRIPLICATE. TRIPLICATE. TRIPLICATE
TWEEDLEBAUM'S|men's wear|SUITS FOR MEN WITH MEETINGS
COLLARSBY'S|men's shirts|WE REMEMBER YOUR NECK
PICKLEBAUM DELI|delicatessen|LEAN ON REQUEST
SORRY AGAIN|florist|A DOZEN ROSES SAYS SOME OF IT
CHOOSE MANHATTAN|bank branch (brand Choose Manhattan Bank)|SAVE HERE. WE ALREADY DID
HOTEL PELLAMORE|small hotel|TRANSIENT, BUT POLITE
HOTEL ASHWICK|small hotel|ROOMS WITH A VIEW OF OFFICES
LOOMQUIST CLOTH|textile showroom|TO THE TRADE. TOUCH WITH YOUR EYES
BOLT UPRIGHT|textile showroom|WOOLENS, UPSTAIRS
SWATCHWELL|textile showroom|TAKE ONE. ONE
E 31st St, 5th to Madison
KWON TIN TOY CO.|toy importer (Mrs. Kwon, side story Tin Birds)|BIRDS THAT WALK. FROGS THAT DON'T
TICKING TIGER|wind-up toy importer|MINIMUM ORDER: ONE GROSS
LUCKY FROG CO.|novelty importer|ALL FROGS LUCKY. NO REFUNDS
ONE GROSS ONLY|novelty importer|144. THAT'S A GROSS. DON'T ASK FOR 12
PAPER MOONRISE|lanterns, paper goods|FOLDS FLAT. SO DO WE IN AUGUST
SQUEAK & SONS|rubber novelties|YES, THEY ALL SQUEAK
'''
# W 42nd to W 47th (exteriors 8, 25 Dec). brand id | sign lines, first largest | how it looks and moves
SPECTACULAR = '''
grudges|GRUDGE'S/A NICKEL, IF WE MUST|Roof of 1515 Broadway: lit capitals 6 m high on all four sides. The name alone up there; the second line only on a street board, if at all.
mono|MONO/STEREO NEXT YEAR|Roof of 1600 Broadway, behind the north end: four white capitals on black, again upright on both sides. The second line only small.
gold_squeal|GOLD SQUEAL/ALMOST FRENCH|Seventh Ave at W 46th, over the shoe store: rose script tubes, bottle, saucer glass. The bubbles go down.
sheep_board|SHEEP BOARD OF AMERICA/IT ITCHES BECAUSE IT CARES|Broadway at W 46th, beside the Victoria: black board, white capitals, one unamused sheep.
winceton|WINCETON/SOMEBODY HAD TO|A painted face 9 m high, mouth in an O. A steam box behind it blows a ragged white ring about once a minute, which drifts off over the square; one in five is only a cough. Over the clothier, W 44th St: a real smoking sign still worked there around 1974 (building research 2).
marlbrawl|MARLBRAWL/SMOKE FIRST, SWING LATER|A cowboy with a black eye, cut out against the sky. The hat brim is outlined in bulbs, four of them dead.
ghoul|GHOUL MENTHOLS/COLDER THAN YOU|Pale green neon round a pale man, smiling. The smile flickers.
seagrumps|SEAGRUMP'S CANADIAN/NORTH OF SORRY|Top of the north end at W 47th: script tubes drawn fresh on blue-gray. A moose looks away; every minute its eye moves back.
beefwaiter|BEEFWAITER GIN/DRY. NO, DRIER|The waiter's tray tips a little, the glass slides, he catches it. Three positions in neon.
johnny_loiter|JOHNNY LOITER SCOTCH/IN NO HURRY|A lamp post in neon that switches on; the man leaning on it doesn't move.
blinkon|BLINKON/YOU BLINKED|A camera in 2,000 bulbs. The flash goes off, and only then does the shutter close.
sanyawn|SANYAWN/THE LATE, LATE, LATE SHOW|Spare; Mono has the north roof. The second A opens slowly over ten seconds and shuts fast.
allegony|ALLEGONY AIRLINES/SHORT HOPS. LONG FACES|A small cut-out plane on a rail: it goes 4 m, waits, comes back.
air_frantic|AIR FRANTIC/PARIS, EVENTUALLY|A clock with five hands, all at different speeds.
heavys|HEAVY'S JEANS/THEY SHRINK. YOU DON'T|A pair of jeans 11 m high standing by itself, stitched in orange bulbs.
coppergroan|COPPERGROAN/YOU WERE WARNED|The deck chair man from behind. His back goes from cream to pink to red in four steps.
tardex|TARDEX/LATE, BUT EXACTLY|Seventh Ave at W 46th, under the champagne: black lamp field, white rim, running clock, eleven minutes slow. It never shows the right time.
castaway_convertibles|CASTAWAY CONVERTIBLES/COMPANY NEVER LEAVES|Showroom at the foot of the north end: red letters on white. The sofa opens in three steps of neon. The sleeper stays asleep.
cola_coma|COLA-COMA/WAKE UP LATER|North end at W 47th, under the whisky: an almost square red board, cream block capitals, the eye in the O closing, small lamps below for time and temperature. No flowing script and no wave.
'''
# id | sign lines | small line | look
SQUARE2 = '''
film board
the_bridge_that_left_town|THE BRIDGE THAT LEFT TOWN|5:15 P.M. Everyone was on it.|disaster: the block-long board, Broadway from 45th to 46th; a bridge walking off to the right on its own legs, cars holding on
five_bows_of_the_mantis|FIVE BOWS OF THE MANTIS|He bows. You fall.|kung fu, yellow, one adult fighter bowing very politely
the_long_invoice|THE LONG INVOICE|Forty a day. Hats extra.|private eye, brown and rain blue, a hat on a desk
swell_swell_swell|SWELL, SWELL, SWELL|1934. Nobody eats. Everybody taps.|nostalgia musical, silver and peach, forty legs and one shoe missing
the_basement_knows_latin|THE BASEMENT KNOWS LATIN|So does the furnace.|devil picture, black, a cellar door with light under it; adults only in the picture
willa_storm_collects|WILLA STORM COLLECTS|The block called. She picked up.|action, orange and purple, a woman of forty in a white suit with a telephone
badge_in_his_boot|BADGE IN HIS BOOT|Nobody at the station knows him. Good.|undercover policeman, the tall black and white portrait at the 45th Street end; a heavy, clean-shaven man of fifty-five on a locker-room bench, pulling on a boot with a shield in it, no actor's likeness
seven_slow_punches|SEVEN SLOW PUNCHES|He told you they were coming.|kung fu, Embassy double bill, first line
crane_owes_tiger|CRANE OWES TIGER|With interest.|kung fu, Embassy double bill, second line
record board
two_floors_down|THE GLASS ELEVATORS/TWO FLOORS DOWN|THE NEW LONG PLAYER|two boards round the corner of Seventh and W 47th, five stories high: the band of our radio; a guitarist in his thirties bent over the guitar, face behind his hair, no real person's likeness
street front
howard_yawnson|HOWARD YAWNSON'S|ONE FLAVOR, MANY COLORS|the big sign at 46th: tomato and cream, not orange and turquoise (brands.json)
flapjack_flats|FLAPJACK FLATS|STACK OF 3, $1.10. OF 9, YOUR FAULT|pancake house, open all night, brown and butter yellow
papaya_baron|PAPAYA BARON|FRANK AND A JUICE 65¢. NO CHAIRS|stand open to the sidewalk, yellow and green tile
two_left_feet|STEP ON MINE BALLROOM|WE LEAD. YOU APOLOGIZE|dance hall, second floor, pink neon couple; ADULTS on the door
b_side|FLIP IT OVER|WE HAVE THE OTHER ONE|record store, black and orange, sleeves in the window from our own artists
last_gasp|LAST GASP CAMERAS|EVERYTHING MUST GO. ASK HOW LONG|cameras and electronics, paper banners over older paper banners
grand_finale|GRAND FINALE RADIO|FINAL WEEK · 11TH YEAR|cameras and electronics, a clock counting nothing
movies_25|MOVIES 25¢|ADULTS ONLY · CHANGE INSIDE|arcade by its letters only: red on white, painted-out glass, no picture and no figure
warm_wax|HALL OF WARM WAX|40 PRESIDENTS AND A FAN|wax museum, stairs down, a stiff gentleman in the window with a paper fan
flea_circuit|THE FLEA CIRCUIT|60 STALLS. NOBODY'S WARRANTY|flea market in a former movie house, hand-painted boards
official booth
half_price|TODAY'S SHOWS/HALF PRICE|THE LINE IS FULL PRICE|the ticket booth on Duffy Square, open since June 1973: pipes and white canvas, plain red capitals. Never its real four-letter name; that is a mark
recruiting|U.S. ARMED FORCES/RECRUITING|.|booth on the 43rd Street island: plain capitals only; no seal, no emblem, no poster and no joke
'''
# real houses keep their names (user, 2 Dec 2026: iconic places stay). name | kind | sign | summer 1974 | rule
REALHOUSES = '''
Palace|stage|PALACE|BIG TIPPER (invented; the real show ran January 27 to November 3)|big board: BIG TIPPER · SHE LEAVES THEM TWENTY PER CENT; painted picture, see the note on shows
Astor|movie house, closed|ASTOR|closed since May 30, 1972; FLEA MARKET on the old marquee, in photographs|the block-long board stands above it
Victoria|movie house|VICTORIA|open, in photographs|invented films only
Criterion|movie house|CRITERION|not researched|invented films only
Loew's State|movie house|STATE|not researched|only STATE on the sign: the first word is a company
Embassy|movie house|EMBASSY|a kung fu double bill, in photographs|ours: Seven Slow Punches and Crane Owes Tiger
DeMille|movie house|DEMILLE|not researched|name of a real person: plain letters, no picture, no joke
Morosco|stage|MOROSCO|THE SILENT SUPPER (invented); dark July 13 to September 3 like the real one|.
Bijou|stage|BIJOU|not found|.
Helen Hayes|stage|HELEN HAYES|not found|name of a real person, living in 1974: plain letters, no picture, no joke
Music Box|stage|MUSIC BOX|nothing listed February to October 1974|dark
Imperial|stage|IMPERIAL|NEPHEW! (invented)|.
Plymouth Theater|stage|PLYMOUTH|MIND THE DOORS (invented)|.
Royale|stage|ROYALE|DUCKTAIL (invented)|.
Booth|stage|BOOTH|not researched|.
Shubert|stage|SHUBERT|not researched|the theater's name only, never the company's
46th Street|stage|46TH STREET|SIX IN TWO ROOMS (invented)|.
Hotel Piccadilly|hotel|HOTEL PICCADILLY|not researched|plain letters, no crest
'''
# Broadway and Seventh Ave round Times Square, sidewalk to roof (oversight, 24 Dec). kind lines have one field.
# id | sign lines | small print or window card | look
SQUARE = '''
theater
the_solitaire|SOLITAIRE|LOGE SEATS $3 · BRING A SWEATER|1920s palace, vertical sign with chaser bulbs, wide canopy
the_marigold|BRASS TULIP|FIRST RUN · FIRST TWELVE ROWS CLOSED|gold sheet metal, half the bulbs out
the_bellwether|CHINA SWAN|RESERVED SEATS · RESERVED STAFF|white porcelain, red script, the cleanest front here
the_little_encore|LITTLE ENCORE|ART FILMS · ACTUAL ART IN LOBBY|small black glass front, white letters
film
the_man_from_the_ninth_floor|THE MAN FROM FLOOR NINE|He took the stairs. They took the elevator.|thriller, blue and black
dynamite_in_d_minor|DYNAMITE IN D MINOR|The last note is loud.|crime, brass section in silhouette
the_ferry_to_nowhere|FERRY TO NOWHERE|Five hundred aboard. One lifejacket.|disaster, big painted wave
my_aunt_the_getaway|MY AUNT THE GETAWAY|She drives at one speed: gone.|comedy, yellow, a woman of seventy at the wheel
eleven_angry_cousins|ELEVEN ANGRY COUSINS|The wedding is over. The bill is not.|crime, a long dinner table
the_senator_is_asleep|THE SENATOR IS ASLEEP|Do not wake him. Do not let him talk.|political thriller, a lamp and a phone
snow_on_the_parkway|SNOW ON THE PARKWAY|Two strangers. One heater.|romance, soft white, needs a handkerchief
mister_tremont|MISTER TREMONT|He owes nobody. He's collecting.|action, a man in a long leather coat, uptown roofs
the_lizard_was_innocent|LIZARD WAS INNOCENT|The people were not.|monster, courtroom sketch style
intermission_for_murder|INTERMISSION FOR MURDER|Popcorn. Scream. Popcorn.|mystery, theater curtain
blade
sirloin_lane|STEAKS|SIRLOIN LANE · $1.89 WITH POTATO|red neon, a flame that flickers in two steps
night_owl_drugs|DRUGS|OPEN ALL NIGHT · SO ARE YOU|green neon, white rim
hotel_tremaine|HOTEL|TREMAINE · 200 ROOMS · 90 BATHS|red neon, the T stays dark
dance_hall|DANCING|THE BALLROOM LOFT · ADULTS · 2ND FLOOR|pink neon, two shoes that trade places
billiards|BILLIARDS|THREE FLIGHTS UP · WORTH TWO|blue neon, one white ball
orange_drink|COLD DRINKS|THE ORANGE HOUR · 25¢|orange bulbs, a glass that fills in four steps
chop_house|CHOPS|DELANCEY'S OTHER BROTHER|amber neon, 1940s script
bar_sign|BAR|THE UNDERSTUDY · ACTORS SERVED LAST|plain red neon, BAR only
wigs_sign|WIGS|TOP OF THE HEAD · 2ND FLOOR|painted sheet metal, a hatbox shape
passport_sign|PASSPORTS|PHOTOS WHILE YOU REGRET IT|yellow painted board, black letters
locksmith_sign|KEYS|LOCKED OUT? SO WAS THE BURGLAR|painted sheet metal key, one tooth missing
roof sign
moribund_oil|MORIBUND OIL/WE'RE NOT OUT|roof frame, about 14 x 6 m|a red lamp over the last word; on alternate weeks it reads WE'RE OUT
ambletrak_roof|AMBLETRAK/IT GETS THERE|roof frame, about 16 x 6 m|a train of white bulbs crosses, stops halfway, goes on
crony_roof|OLD CRONY BOURBON/YOU KNOW A GUY|roof frame, about 12 x 9 m|amber glass, a bulb bottle that pours for six seconds
pepup_roof|PEP-UP COLA/SIT DOWN LATER|roof frame, about 12 x 8 m|red and white, a bottle cap that spins
painted wall
furnished_rooms|FURNISHED ROOMS/HOT WATER/BY APPOINTMENT|ghost, 1930s|white on brown brick
gents_hats|GENTS' HATS/BLOCKED WHILE YOU WAIT/BAREHEADED|ghost, 1920s|black shadow letters
vaudeville|VAUDEVILLE/12 ACTS/8 OF THEM GOOD|ghost, 1910s|only the first line still reads from the street
scenery|HARGREAVE SCENERY CO./CASTLES · FORESTS/PARLORS TO LET|faded, 1940s|blue ground, white block letters
costume|ROUNDTREE COSTUME/KINGS, MAIDS, BEARS/2 DAY RENTAL|faded, 1950s|a crown over the first line
dance_studio|LEARN TO TAP/ADULT CLASSES/DOWNSTAIRS HAS ASKED/US TO STOP|second floor, W 46th St, west side|red on cream
piano_wall|PIANOS/TUNED · MOVED/MOVED AGAIN|faded, 1940s|cream letters, a keyboard along the bottom
second floor window
agent_window|SID LOWENTHAL · THEATRICAL AGENT|DON'T CALL HIM. HE MEANS IT|gold leaf on glass, two letters gone
voice_window|MADAME ORLOVA · VOICE|FROM THE DIAPHRAGM. NOT FROM THE NOSE|black paint, neat hand
sheet_music_window|FLATTED FIFTH · SHEET MUSIC|TRANSPOSED WHILE YOU HUM|painted staff across three windows
karate_window|IRON SLIPPER KARATE|FIRST LESSON FREE. FIRST FALL TOO|red letters, a bare foot
tailor_window|QUICK CHANGE TAILOR|PANTS PRESSED WHILE YOU HIDE|white letters, a paper screen behind
palm_window|SISTER ODESSA · READINGS|SHE KNEW YOU'D LOOK UP|red bulb in the window, a painted palm
answering_window|STAGE DOOR ANSWERING SERVICE|NOBODY CALLED. SORRY|small gold letters
print_window|HEADLINE JOB PRINTING|YOUR NAME IN A HEADLINE, 75¢|wood type, black and red
dubbing_window|TWO TONGUES DUBBING|LIPS STOP. WORDS DON'T|white letters, a film strip painted round the glass
shop front
souvenir|BIG APPLESAUCE GIFTS|LIBERTY, 6 SIZES. ALL LEAN|crowded window, pennants, snow globes
luggage|ONE WAY LUGGAGE|LEAVING SALE. WHO ISN'T|cases stacked to the ceiling
tickets|ROW ZZ TICKETS|TWO ON THE AISLE. WHICH SHOW?|a booth, chalkboard of shows
novelties|SNEEZE & SONS NOVELTIES|RUBBER CHICKEN 79¢. FRESH|masks, card tricks, whoopee cushions
newspapers|OUT OF TOWN PAPERS|YOUR HOMETOWN. STILL THERE|racks to the curb, one bare bulb
shirts|COLLAR & HOLLER|LOUD, LOUDER, FINAL SALE|wide collars on headless forms
cameras|FLASH IN THE PAN|IF IT'S IN THE WINDOW, IT WORKED|price cards on every camera
nuts|HOT CASHEW HARRIET|SHE ROASTS. YOU PAY|copper kettle in the window, steam
records|SKIP & REPEAT|NOW PLAYING: TOO LOUD|speaker over the door
books|BACK ROOM BOOKS|ADULTS ONLY. THE FRONT IS COOKBOOKS|painted-over glass, a plain card
juice_stand|THE LONG STRAW|COCONUT 30¢. NO COCONUTS SEEN|a counter open to the street, paper palm trees
burlesk_house|LAST GLOVE|LIVE ON STAGE · IT TAKES HOURS|1555 Broadway (game house 920210), live burlesque; upright sign BURLESK. Bulbs round the name, letters and a long glove in neon, no figure
five_and_ten_square|NICKELS & SENSE|5 · 10 · 25 · IT ADDS UP|1514 Broadway (game house 1440), under the clothier's wall, a five-and-ten
dead_shoe_store|LACED & LOST|GONE. LETTERS STAYED|game house 1440, W 44th St end: a shoe store long closed, old black letters never taken down, the E fallen off
shoe_corner|LOOSE LACES|PAIRS $9.95. SINGLES, ASK|1552 Broadway, W 46th St corner, under the champagne sign (game house 920203), blue neon
savings_corner|MATTRESS SAVINGS BANK|NOW WITHOUT THE LUMPS. 5 1/4%|1568 Broadway, W 47th St corner (game house 920214), bronze capitals on stone
cuckoo_house|HALF PAST VEAL|SCHNITZEL · BEER · CLOCK|Broadway, beside the Embassy (exteriors 8, after a picture of 1975): dark red front, a gable in yellow neon, a big carved cuckoo clock. The bird comes out ten minutes late
bumpers_arcade|BUMPERS|SOUVENIRS · SKILL · CHANGE|1565 Broadway (game house 920216), amusement arcade; the name three times side by side in outlined letters with bulbs
heel_thyself|HEEL THYSELF|TWO FLOORS OF SHOES|1567 Broadway, W 47th St corner (game house 920212), a shoe shop, the name on two dark bands
wall poster
lost_dog_act|MISSING: ONE DOG ACT/4 POODLES, 1 LADDER/ASK AT STAGE DOOR|hand-lettered, taped|on hoardings and stage doors
revival_bill|THE BUTLER'S OTHER WIFE/A PLAY IN THREE ACTS/STAY FOR TWO|two-color window card|on hoardings
wrestling_bill|WRESTLING/THE DENTIST VS. BIG MERCY/NO TEETH PULLED|red and yellow block print|in rows of four
audition_bill|DANCERS WANTED, 25 AND UP/BRING SHOES/WE HAVE NO SHOES|typed, tacked|by the loft stairs
'''
# Plain neighborhood shops for the Garment District that may stand more than once (exteriors 5, 24 Dec), in place of stock signs.
# name | trade | storefront (24 characters at most) | wall sign lines | style | window cards' trade
PLAIN = '''
side streets 6th-9th
Cuppa & Crust|coffee, sandwiches|CUPPA & CRUST|CUPPA & CRUST/COFFEE · SANDWICHES/SIT IF YOU MUST|awning|coffee_shop
Nine Stools Lunch|coffee, sandwiches|NINE STOOLS LUNCH|NINE STOOLS/LUNCH COUNTER/THE TENTH MAN STANDS|awning|diner
Margin Stationers|stationery|MARGIN STATIONERS|MARGIN/PENS · PADS · LEDGERS/WE RULE PAPER|wall|any
Inseam Tailor|tailor|INSEAM TAILOR|INSEAM/ALTERATIONS/IN BY 9, OUT AN INCH|wall|tailor
Zip It Again|zipper repair|ZIP IT AGAIN · REPAIRS|ZIP IT AGAIN/ZIPPERS FIXED/BRING THE PANTS|wall|notions
Sprocketman Parts|machine parts|SPROCKETMAN PARTS|SPROCKETMAN/SEWING MACHINE PARTS/IT'S NEVER THE BELT|ghost|any
Eye of the Needle|thread, needles|EYE OF THE NEEDLE|EYE OF THE NEEDLE/THREAD · NEEDLES/CAMELS ASK INSIDE|wall|notions
Dull & Durable|dry goods|DULL & DURABLE · LINENS|DULL & DURABLE/SHEETS · TOWELS · TICKING/NOTHING FANCY|ghost|fabric
Double Time Messengers|messenger service|DOUBLE TIME MESSENGERS|DOUBLE TIME/MESSENGERS/HE JUST LEFT|wall|any
Smudge & Co. Printers|printer|SMUDGE & CO. PRINTERS|SMUDGE & CO./FORMS · CARDS · TAGS/LET IT DRY|ghost|printer
Second Key Locksmith|locksmith|SECOND KEY LOCKSMITH|SECOND KEY/LOCKS · KEYS/YOUR WIFE HAS THE FIRST|wall|hardware
Last & Tongue|shoe repair|LAST & TONGUE · SHOES|LAST & TONGUE/HEELS WHILE YOU WAIT/SOLES BY FRIDAY|awning|shoe_repair
The Crooked Hem|bar|THE CROOKED HEM · BAR|THE CROOKED HEM/BEER · WHISKEY/NOBODY'S MEASURING|neon|bar
Mulhoolihan's|bar|MULHOOLIHAN'S BAR|MULHOOLIHAN'S/BAR · STEAM BEEF/DARK BY DESIGN|neon|bar
Hotel Overnight|hotel, transients|HOTEL OVERNIGHT · ROOMS|HOTEL OVERNIGHT/TRANSIENTS WELCOME/SO ARE GOODBYES|ghost|hotel
8th Ave
Bottom Shelf Liquors|liquor|BOTTOM SHELF LIQUORS|BOTTOM SHELF/WINES · LIQUORS/THE TOP SHELF IS LOCKED|neon|liquor
Nevermind Pawnbroker|pawnshop|NEVERMIND PAWNBROKER|NEVERMIND/MONEY LOANED/WE DON'T ASK EITHER|neon|pawn
Two Slice Sal's|pizza|TWO SLICE SAL'S PIZZA|TWO SLICE SAL'S/PIZZA/NOBODY HAS ONE|awning|pizza
Surplus of Surplus|army and navy goods|SURPLUS OF SURPLUS|SURPLUS OF SURPLUS/ARMY & NAVY GOODS/WE WON TOO MUCH|wall|clothing
Strapped Luggage|luggage|STRAPPED LUGGAGE|STRAPPED/TRUNKS · CASES/THE BUSES ARE THAT WAY|wall|luggage
Lobby Card Larry|movie posters|LOBBY CARD LARRY|LOBBY CARD LARRY/MOVIE POSTERS · STILLS/HE'S SEEN THEM ALL|wall|souvenirs
Cup & Complaint|coffee shop|CUP & COMPLAINT · COFFEE|CUP & COMPLAINT/COFFEE SHOP/THE FIRST CUP IS PRACTICE|neon|coffee_shop
The Heavy Hand|bar|THE HEAVY HAND · BAR|THE HEAVY HAND/COCKTAILS/SHORT CONVERSATION|neon|bar
7th Ave / Broadway
Thriftwood Savings|savings and loan|THRIFTWOOD SAVINGS|THRIFTWOOD/SAVINGS & LOAN/WE KEEP IT. YOU VISIT IT|wall|any
Lapel & Nephew|men's shop|LAPEL & NEPHEW · MEN'S|LAPEL & NEPHEW/SUITS · SHIRTS · TIES/WIDER EVERY YEAR|wall|clothing
Tipped Brim Millinery|millinery|TIPPED BRIM MILLINERY|TIPPED BRIM/LADIES' HATS/FOR THOSE WHO STILL DO|awning|hats
Run Stopper Hosiery|hosiery|RUN STOPPER HOSIERY|RUN STOPPER/STOCKINGS · TIGHTS/NAIL POLISH IN BACK|awning|clothing
The Steam Table|cafeteria|THE STEAM TABLE|THE STEAM TABLE/CAFETERIA/POINT AND PAY|neon|diner
Page Missing Books|bookstall|PAGE MISSING BOOKS|PAGE MISSING/USED BOOKS · MAPS/ENDINGS EXTRA|awning|books
Not Here Travel|travel agent|NOT HERE TRAVEL|NOT HERE/AIR · STEAMSHIP · BUS/ANYWHERE BUT HERE|wall|travel
Second Look Opticians|optician|SECOND LOOK OPTICIANS|SECOND LOOK/EYES EXAMINED/READ THIS LINE|neon|optician
6th Ave
Fern & Frond|flowers, plants|FERN & FROND · PLANTS|FERN & FROND/CUT FLOWERS · PLANTS/TALK TO THEM OUTSIDE|awning|florist
Frill Seeker Trimmings|trimmings|FRILL SEEKER TRIMMINGS|FRILL SEEKER/LACE · RIBBON · BRAID/BY THE YARD|wall|notions
Steady Work Agency|employment agency|STEADY WORK AGENCY|STEADY WORK/EMPLOYMENT/THIS WEEK ONLY|wall|any
Joy Buzzard Novelties|novelties|JOY BUZZARD NOVELTIES|JOY BUZZARD/JOKES · MASKS · TRICKS/NO REFUNDS. HA|wall|novelty
Eggs Any Way|luncheonette|EGGS ANY WAY · LUNCH|EGGS ANY WAY/LUNCHEONETTE/EXCEPT POACHED|awning|diner
9th Ave
Spin & Sit|laundromat|SPIN & SIT LAUNDROMAT|SPIN & SIT/COIN LAUNDRY/ONE SOCK COMES HOME|wall|laundromat
La Buena Hora|bodega|LA BUENA HORA GROCERY|LA BUENA HORA/BODEGA · CERVEZA FRIA/THE CAT IS STAFF|awning|bodega
Third Thumb Hardware|hardware|THIRD THUMB HARDWARE|THIRD THUMB/PAINT · PIPE · KEYS/WE SELL GLOVES TOO|wall|hardware
Mind the Ears Barbers|barber|MIND THE EARS BARBERS|MIND THE EARS/HAIRCUTS · SHAVES/WE DO, MOSTLY|wall|barber
San Olvido Social Club|social club|SAN OLVIDO SOCIAL CLUB|SAN OLVIDO/SOCIAL CLUB/MEMBERS AND THEIR COUSINS|wall|any
'''
def rows(s, n):
    out = []
    for l in s.strip().splitlines():
        p = l.split('|')
        if len(p) == n: out.append(p)
        elif len(p) == 1: out.append(p[0])
        else: raise SystemExit(f'bad row ({len(p)} fields, want {n}): {l}')
    return out

NOTE = 'Built by narrative/tools/build_sign_packs.py; edit there. Every name is invented. '
shops, garment = [], []
for out, r in [(shops, r) for r in rows(SHOPS, 7)] + [(garment, r) for r in rows(GARMENT, 7)]:
    if isinstance(r, str): street = r; continue
    i, name, trade, block, front, wall, style = r
    # the painted name is the display name; keep them the same
    out.append(dict(id='shopsign.' + re.sub(r'[^a-z0-9]+', '_', name.lower()).strip('_'), name=name, trade=trade, street=street, block=block,
                      storefront=front, wallSign=wall.split('/'), style=style))
for r in rows(PLAIN, 6):
    if isinstance(r, str): street = r; continue
    name, trade, front, wall, style, cards = r
    garment.append(dict(id='shopsign.' + re.sub(r'[^a-z0-9]+', '_', name.lower().replace("'", '')).strip('_'), name=name, trade=trade, street=street, block='',
                        storefront=front, wallSign=wall.split('/'), style=style, repeat=True, windowCards=cards))
OLD = {'velvet_moon', 'cormorant', 'gilded_lyre', 'pharaoh', 'comet'}
theater = lambda t: None if t == 'spare' else ('biz.' if t in OLD else 'house.') + t
POSTER_ONLY = {'HOT ASPHALT', 'SWITCHYARD', 'THE BRASS FIST', 'BLOOD MOON OVER BAYONNE'}  # finished one-sheets exist
films = [dict(id='film.' + re.sub(r'[^a-z0-9]+', '_', t.lower().replace("'", '')).strip('_'), title=t, posterLine=p, genre=g, theater=theater(th)) for t, p, g, th in rows(FILMS, 4)]
marq = [dict(theater=theater(t), face=f.split('/'), board=b) for t, f, b in rows(MARQUEES, 3)]
houses = [dict(id='house.' + i, name=n, sign=g, where=w) for i, n, g, w in rows(HOUSES, 4)]
messages = [dict(id='marqueeMessage.' + i, choice=c.strip('"'), rows=[] if r == '.' else r.split('/')) for i, c, r in rows(MESSAGES, 3)]
BLOCK = dict(id='sign.deuce_block', kind='tall painted sign', where='east side wall of the New Rotterdam, 214 W 42nd St', text=['42ND STREET', f"{sum(m['theater'] != 'house.bit_part' for m in marq)} THEATERS", '100 FISTS', 'NO WAITING', 'NO SLEEPING'],
             look='1950s paint, dark and red on a pale wall, first line largest, one line under another. The number is the count of working marquees.')
stores = [dict(real=r, name=n, sign=g, note=w) for r, n, g, w in rows(STORES, 4)]
deuce = [dict(id='shopsign.' + i, name=n, kind=k, sign=s, window=w.split('/')) for i, n, k, s, w in rows(DEUCE, 5)]
papers = []
for i, room, kind, where, size, text, when, hand in rows(PAPERS, 8):
    w, h = map(float, size.split('x'))
    papers.append(dict(id='paper.' + i, room=room, kind=kind, where=where, sizeM=[w, h], text=[t.replace('1∕', '1/') for t in re.split(r'(?<!\d)/|/(?!\d)', text)], when=when, hand=hand))

fifth, st = [], None
for l in FIFTH.strip().split('\n'):
    p = l.split('|')
    if len(p) == 1: st = l; continue
    fifth.append(dict(id='shopsign.' + re.sub(r'[^a-z0-9]+', '_', p[0].lower().replace("'", '')).strip('_'), sign=p[0], trade=p[1], street=st, window=p[2]))

square, kd = [], None
BAND = {'theater': 'marquee and vertical sign', 'film': 'marquee face and one-sheet', 'blade': 'second to fourth floor, hung over the sidewalk', 'roof sign': 'roof', 'painted wall': 'upper side wall',
        'second floor window': 'second and third floor glass', 'shop front': 'sidewalk to the first cornice', 'wall poster': 'hoardings, doors and boarded fronts'}
for r in rows(SQUARE, 4):
    if isinstance(r, str): kd = r; continue
    square.append(dict(id='square.' + r[0], kind=kd, height=BAND[kd], text=r[1].split('/'), small=r[2], look=r[3]))

spect = [dict(id='spectacular.' + b, brand='brand.' + b, text=t.split('/'), look=k) for b, t, k in rows(SPECTACULAR, 3)]
north, kd = [], None
for r in rows(SQUARE2, 4):
    if isinstance(r, str): kd = r; continue
    north.append(dict(id='square.' + r[0], kind=kd, text=r[1].split('/'), small='' if r[2] == '.' else r[2], look=r[3]))
realhouses = [dict(name=n, kind=k, sign=g, summer1974=w, rule='' if u == '.' else u) for n, k, g, w, u in rows(REALHOUSES, 5)]
NORTH_RULES = ['Real theaters and the hotel keep their names, in plain letters drawn fresh: no copied logo, marquee design or photograph. Movie house chains and film companies are never named.',
               'Shows have invented titles, like films: BIG TIPPER at the Palace, NEPHEW! at the Imperial, DUCKTAIL at the Royale, SIX IN TWO ROOMS at the 46th Street, MIND THE DOORS at the Plymouth Theater, THE SILENT SUPPER at the Morosco. The houses keep their real names. No names of people, no quotes from reviews, no prizes, no lettering or picture after a real show.',
               'Movie houses show our invented films only, each on one house. No adult film at a house with a real name.',
               'A house marked `not found` or `not researched`: name and lights only, no title and no claim that it is closed.',
               'Slogans and jokes stand on our own brands only.']

OUT = {
 'signs_times_square.json': dict(_note=NOTE + 'Broadway and Seventh Ave round Times Square, sidewalk to roof; add to signs_deuce.json and the three giant signs in times_square.json. Sorted by `kind`; `height` is where on a front that kind belongs. `text`: sign lines, first largest. `small`: the marquee board, poster line, window card or, for roof signs, walls and posters, the size or the age and make. Which building carries which sign is the exteriors team\'s choice. A film goes on one marquee only.', signs=square, spectaculars=spect, northOf43rd=north, realHouses=realhouses, realHouseRules=NORTH_RULES),
 'signs_fifth.json': dict(_note=NOTE + 'Fifth and Madison Aves and E 31st St. `sign` is the name over the shop, 16 characters or fewer; `window` is a small card in the window. The department store from Fifth to Madison, 34th to 35th, is B. Alderman & Co. (brands.json).', shops=fifth),
 'signs_tenderloin.json': dict(_note=NOTE + 'W 27th to W 33rd, and the tackle shop by the Chelsea Hotel on W 23rd (a tall upright neon sign). `storefront` goes over the window; `wallSign` is painted high on brick, first line largest. style: wall (fresh paint), ghost (faded, 1920s to 1940s), awning, neon. Exact building is the exteriors team\'s choice within `block` (avenues; streets for Broadway). Joke lines are small print.', shops=shops),
 'signs_garment.json': dict(_note=NOTE + 'W 35th to W 40th, 6th to 9th Aves. Same fields as signs_tenderloin.json. Upper-floor houses go on windows, door directories and walls. The wall sign\'s last line is the sign painter\'s joke; set it small. `repeat`: a plain neighborhood shop that may stand more than once, at least three blocks from its twin; `block` is empty, `street` is an area, and the exteriors of other districts may use it too. `windowCards`: its trade in window_cards.json.', shops=garment),
 'signs_deuce.json': dict(_note=NOTE + 'W 42nd St, 7th to 8th Aves. Films are for marquees and one-sheets; nothing explicit, posters show no nudity. The six existing titles (Hot Asphalt, The Brass Fist of Canal Street, Blood Moon Over Bayonne, Switchyard, Pier Seventeen, Night Rate) stay. `houses`: ten more theaters. `marqueeMessages`: the player\'s choice at the end of side.marquee_letters (`choice` is the menu text; empty `rows` = a blank board). Never put PIER SEVENTEEN on the Velvet Moon before side_screening.', films=films, blockSign=BLOCK, houses=houses, marquees=marq, marqueeMessages=messages, buildings=stores, storefronts=deuce),
 'room_papers.json': dict(_note=NOTE + 'Papers for the Corwin and the other story rooms: notices, racing forms and newspaper inside pages. A front page belongs to newspapers.json; the inside pages here fit any issue. Finished art in assets/prompts/sources/interiors.json keeps its own text; these add to it. `when`: mission window, or always. `hand`: who wrote it or how it is printed. Korean lines need a native reader before release. Prices are 1974 estimates.', papers=papers),
}
err = []
for x in spect:
    if len(x['text']) != 2 or not 2 <= len(x['text'][1].split()) <= 5: err.append(f"spectacular: {x['text']}")
def load(p): return json.load(open(os.path.join(ROOT, p)))
known = {b['name'].lower() for b in load('content/businesses.json')['businesses']}
names = [s['name'] for s in shops + garment + deuce] + [x['sign'] for x in fifth]
err += [f"sign long: {x['sign']}" for x in fifth if len(x['sign']) > 16] + [f"window long: {x['window']}" for x in fifth if len(x['window']) > 40]
err += [f"name used twice: {x['sign']}" for x in fifth if x['sign'].lower() in {s['name'].lower() for s in shops + garment + deuce}]
for n in names:
    if names.count(n) > 1 or n.lower() in known: err.append(f'name used twice: {n}')
ids = [x['id'] for x in fifth + shops + garment + deuce + films + papers]
err += [f'id used twice: {i}' for i in set(ids) if ids.count(i) > 1]
for s in shops + garment:
    if len(s['storefront']) > 36: err.append(f"storefront long: {s['storefront']}")
    err += [f'wall line long: {l}' for l in s['wallSign'] if len(l) > 30]
    key = re.sub(r"[^A-Z]", '', s['name'].upper())[:5]
    if key not in re.sub(r'[^A-Z]', '', s['storefront'].upper()): err.append(f"name not on storefront: {s['name']} / {s['storefront']}")
cardTrades = {t.get('trade') or t.get('id') for t in load('content/window_cards.json')['trades']}
fronts = [s['storefront'] for s in shops + garment]
for s in garment:
    if s.get('repeat'):
        if len(s['storefront']) > 24: err.append(f"plain storefront long: {s['storefront']}")
        if s['windowCards'] not in cardTrades: err.append(f"no window cards for: {s['windowCards']}")
        if fronts.count(s['storefront']) > 1: err.append(f"storefront used twice: {s['storefront']}")
for m in marq:
    for f in m['face']:
        if f not in {x['title'] for x in films} | POSTER_ONLY: err.append(f'marquee title unknown: {f}')
faces = [f for m in marq for f in m['face']]
err += [f'marquee row will not fit: {f}' for f in faces + [r for m in messages for r in m['rows']] if len(f) > 24 or re.search(r"[^A-Z0-9'&. -]", f)]
err += [f'on two marquees: {f}' for f in set(faces) if faces.count(f) > 1]
err += [f"menu text long: {m['choice']}" for m in messages if len(m['choice']) > 40]
rooms = {x['id'] for x in load('content/interiors.json')['interiors']}
places = json.dumps(load('content/places.json')) + json.dumps(load('content/landmarks.json'))
for p in papers:
    if p['room'] not in rooms and p['room'] not in places: err.append(f"room unknown: {p['room']}")
    err += [f"paper line long: {l}" for l in p['text'] if len(l) > 44]
    err += [f'two lines run together: {l}' for l in p['text'] if re.search(r'\d/\d', l) and not re.search(r'1/5|6/26/74', l)]
old = {x['title'] for x in films} | {l for x in load('content/wall_ads.json')['ads'] for l in x['text'][1:]} | {n.upper() for n in names}
LIM = {'theater': 14, 'film': 24, 'blade': 12, 'roof sign': 20, 'painted wall': 24, 'second floor window': 34, 'shop front': 24, 'wall poster': 28}
err += [f"square line long: {l}" for x in square for l in x['text'] if len(l) > LIM[x['kind']]] + [f"square small long: {x['small']}" for x in square if len(x['small']) > 44]
err += [f"square repeats: {l}" for x in square for l in x['text'] + [x['small']] if l in old]
sq = [x['id'] for x in square]; err += [f'id used twice: {i}' for i in set(sq) if sq.count(i) > 1]
err += [f"square marquee will not fit: {l}" for x in square if x['kind'] == 'film' for l in x['text'] if re.search(r"[^A-Z0-9'&. -]", l)]
for e in err: print('  !', e)
print(f'sign packs: {len(shops)} street names, {len(garment)} Garment Center names, {len(films)} films, {len(marq)} marquees, {len(houses)} new houses, {len(messages)} messages, {len(deuce)} Deuce storefronts, {len(papers)} papers, {len(square)} Times Square signs; {len(err)} errors')
if '--check' not in sys.argv and not err:
    for f, d in OUT.items():
        with open(os.path.join(ROOT, 'content', f), 'w') as h: json.dump(d, h, ensure_ascii=False, indent=2); h.write('\n')
sys.exit(1 if err else 0)
