#!/usr/bin/env python3
"""Garden event posters and painted wall ads. Writes content/event_posters.json, content/wall_ads.json
and content/times_square.json (giant signs, the running news band, Grand Central).
Fight posters are built from content/newspapers.json, so a poster always matches that issue's fight card.
Wall ads use only names already in content/brands.json. Check only: --check."""
import json, re, sys
from pathlib import Path
C = Path(__file__).resolve().parents[2] / "content"
load = lambda p: json.load(open(C / p))
AREAS = ["Penn Station", "8th Ave, W 30th-34th Sts", "7th Ave, W 31st-34th Sts", "plywood hoardings, W 33rd St"]
# id | acts | condition | text, first line largest | look
SHOWS = '''
ice|1,2|new|ICE FOIBLES OF 1974/40 SKATERS · ONE LARGE PUDDLE/AIR-CONDITIONED BY NECESSITY|Skaters in feather headdresses, one already falling. Pale blue and pink.
circus|1,2,3|old|TUMBLEDOWN BROS. CIRCUS/APRIL ONLY · THREE RINGS, TWO WORKING/THE ELEPHANTS KNOW THE WAY OUT|A spring poster, half torn. Red and yellow, an elephant looking at the exit.
wrestling|1,2|new|WRASSLING! TUESDAY NIGHT/THE TAX ASSESSOR vs. BARON VON HERNIA/LOSER BUYS A NEW CHAIR|Two huge men in trunks, black photos on yellow stock.
roller|2,3|new|ROLLER MAYHEM/QUEENS CRUSHERS vs. JERSEY TOLLS/ELBOWS INCLUDED WITH TICKET|Adult skaters in helmets, mid-shove. Orange and brown.
dogs|1,2,3|old|THE UPPER CRUST DOG SHOW/2,900 DOGS · ONE HYDRANT/FEBRUARY. STILL AIRING OUT|A winter poster, sun-faded. A poodle in profile on dark green.
horses|1,2|new|SUMMER HORSE SHOW/JUMPING · DRESSAGE · SHOVELING/PLEASE HOLD THE RAMP DOOR SHUT|A chestnut horse in midair. The joke pays off in the side job The Runaway from the Garden.
soul|2,3|new|CALVIN ROOK & THE MIDNIGHTS/WITH GLORIA MAE TRENT/ONE NIGHT · TWO SHOWS · THREE ENCORES|Purple and gold, the band in silhouette. Artists heard on the game's radio.
salsa|1,2,3|new|NOCHE DE SALSA/ORQUESTA BRISA NUEVA · CELIA RUBIO/TRAIGA ZAPATOS. LOS VA A PERDER|Hot red and turquoise, a trumpet and conga. Artists heard on the game's radio.
rock|2,3|new|THE GLASS ELEVATORS/LOUDER THAN THE TRAINS UNDERNEATH/EAR COTTON 10¢ IN LOBBY|Swirling hand lettering, orange on black. Artists heard on the game's radio.
psychic|3|new|THE ASTOUNDING LAZLO/HE READS MINDS. BRING ONE/CANCELED DUE TO UNFORESEEN EVENTS|A mentalist in a tuxedo, fingers to temples. The CANCELED line is a pasted strip.
'''
# id | brand | condition | street and block | wall | text, first line largest | look
WALLS = '''
rhinegilt_fur|Rhinegilt Extra Dry|fresh|W 29th St, 7th-8th Aves|east party wall, above a parking lot|RHINEGILT EXTRA DRY/THE GLASS ASKS FOR WATER|Gold on deep green, a tilted glass two stories high.
shuffler_hk|Shuffler Beer|fresh|W 38th St, 8th-9th Aves|west party wall, high|SHUFFLER BEER/WALK IT OFF|Red and cream, a crowded bar tray.
marlbrawl_herald|Marlbrawl|fresh|W 35th St, 7th-8th Aves|blank side wall over a low roof|MARLBRAWL/SMOKE FIRST. SWING LATER|A cowboy with a black eye, red and white.
ghoul_deuce|Ghoul Menthols|fresh|W 41st St, 7th-8th Aves|back wall of a theater|GHOUL MENTHOLS/COOL AS THE GRAVE|Mint green, a smiling skeleton in a sport coat.
panamity_penn|Pan Amity World Airways|fresh|W 33rd St, 8th-9th Aves|high side wall facing the Garden|PAN AMITY/LEAVE NEW YORK. EVERYBODY'S DOING IT|Sky blue, a jet leaving the frame.
kodger_broadway|Kodger Color|fresh|W 30th St, Broadway-6th Ave|side wall above the rooftops|KODGER COLOR/LOOKS BETTER THAN IT WAS|Burnt orange and cream, one enormous snapshot of a nicer street.
confused_ed|Confused Edison|fresh|W 28th St, 7th-8th Aves|wall beside a substation|CONFUSED EDISON/AN HOUR. WE ALWAYS SAY AN HOUR|Blue and white. After a blackout, someone adds in chalk: WE NOTICED.
zephyrtone_garment|Zephyrtone|faded|W 36th St, 7th-8th Aves|loft side wall|ZEPHYRTONE COLOR TV/SEE THE NEWS IN FULL RED|Sun-bleached 1960s lettering, a big round-cornered screen.
crony_chelsea|Old Crony|faded|W 24th St, 7th-8th Aves|tenement side wall|OLD CRONY BOURBON/IT KNOWS SOMEBODY DOWNTOWN|Brown and cream, a fat man's handshake.
pepup_ninth|Pep-Up Cola|ghost|W 40th St, 8th-9th Aves|brick over a garage|PEP-UP COLA 5¢/SLEEP IS FOR TUESDAYS|1930s orange and cream, mostly gone.
fumbels_ghost|Fumbels|ghost|W 32nd St, 6th-7th Aves|brick above a loading dock|FUMBELS/WE DROPPED THE PRICE|1920s white block capitals on bare brick.
cigar_ghost|Unanimous Cigar Stores|ghost|W 27th St, 6th-7th Aves|loft side wall|UNANIMOUS CIGARS/NOBODY OBJECTED. 5¢|1910s, white and ocher, broken by newer windows.
kallis_salon|Kallis Fur Salon|fresh|W 30th St, 7th-8th Aves|wall facing Varelas & Co.|KALLIS FURS/YOUR WIFE ALREADY KNOWS|Black and silver. Painted where Nick can see it from his desk.
crunchies_ghost|Corn Crunchies|ghost|W 39th St, 7th-8th Aves|water-tower wall|CORN CRUNCHIES/LOUDER THAN THE SEWING MACHINES|1940s, one giant bowl and spoon.
'''
# id | brand | where | lines, 20 characters at most | the one thing that moves
GIANTS = '''
confused_ed|Confused Edison|a roof on the west side of the square, seen from W 42nd St; not on the tower, whose walls carried no large boards in 1974|CONFUSED EDISON/USE LESS POWER|4,000 bulbs. Every 40 seconds the lower line and the word EDISON go dark, leaving CONFUSED; five seconds later all of it comes back with a flicker. In a brownout it stays on CONFUSED.
nerves|Chock Full o' Nerves|a roof on the west side of Broadway, facing the square|CHOCK FULL O' NERVES/SLEEP IS FOR JERSEY|A giant coffee cup in a giant hand. The hand trembles and the cup rattles on its saucer. No steam, no smoke.
zephyrtone|Zephyrtone|a roof on the east side of Seventh Ave, facing the square|ZEPHYRTONE COLOR TV/IT'S NOT YOUR EYES|A giant television set. The picture, a sunset made of bulbs, slowly rolls upward like a set that needs a smack.
'''
# headline | shown once this mission is finished | hidden once this mission is finished | flag, if any. "-" = none. The news.w11 endings wait for M32.
BAND = '''
CITY FACES $1.5 BILLION GAP|-|-|-
SUBWAY STILL 35¢ - MAYOR WON'T SAY MORE|-|-|-
GRAFFITI ARRESTS UP - SO IS GRAFFITI|-|-|-
HOT TODAY - HOT TONIGHT - HOT TOMORROW|-|32|-
CONFUSED EDISON SAYS CONSERVE|-|15|-
THIS SIGN NOW SHOWS GOOD NEWS ONLY|-|-|-
GOOD NEWS - BAD NEWS IS ON PAGE 2|-|-|-
GOOD NEWS - NOTHING FELL TODAY|-|-|-
CLERK FOILS STICK-UP AT W 31 ST HOTEL|1|7|-
SRO ROW - 3 BROADWAY HOTELS SOLD|2|14|-
TENANTS GET 30 DAYS ON W 31 ST|7|19|-
SHOTS ON EIGHTH AVE ON THE FOURTH|9|14|-
FLOWER TRUCKS SLASHED ON 28TH|10|15|-
WHO OWNS THE OLD HOTELS?|14|21|-
LIGHTS OUT - BROWNOUT IN FUR DISTRICT|15|19|-
CONFUSED EDISON - IT WAS NOT A SHORTAGE|15|21|-
FURRIER'S TRUCK HIJACKED - SHOTS FIRED|18|21|-
OLD SEAMAN DIES IN HOTEL HEAT|19|22|-
DRESS HOUSE QUITS 37TH ST OVERNIGHT|19|23|-
CAPITAL ON THE BRINK|20|22|-
MAN WALKS WIRE BETWEEN TWIN TOWERS|21|23|-
WIRE WALKER ARRESTED - CITY APPLAUDS|21|23|-
PRESIDENT RESIGNS|22|26|-
NEW PRESIDENT SWORN IN AT NOON|22|25|-
FIRE SCARE EMPTIES W 31 ST HOTEL|26|28|-
TENANTS MARCH ON HERALD SQ|28|32|-
WHO OWNS THE TENDERLOIN?|28|-|-
PROSECUTOR WIDENS HOTEL PROBE|32|-|flag.ledger_to_prosecutor
THE LEDGER - READ IT ON PAGE ONE|32|-|flag.ledger_to_press
HEAT WAVE BREAKS|32|-|flag.ledger_kept
HOTELS SOLD FOR CONVERSION|32|-|flag.ledger_burned
'''
GC = [dict(id='gc.air_rights', kind='painted board', where='scaffold fence at the 42nd St curb, west of the main doors', text=['AIR RIGHTS AVAILABLE', '55 STORIES OF OPPORTUNITY', 'PENN CONTINENTAL · AIR NOT INCLUDED'], note='The railroad wants an office tower on top of the station; the courts are deciding. Clean, new and much too big.'),
      dict(id='gc.air_rights_chalk', kind='chalk on the same fence', where='under the board', text=['IT HAS A ROOF ALREADY'], note='One hand, neat capitals.'),
      dict(id='gc.petition', kind='handbill, pasted in a row', where='columns by the main doors', text=['SAVE THE STATION', 'WE ALREADY LOST ONE', 'SIGN INSIDE, UNDER THE CLOCK'], note='The one they lost is the old Penn Station.'),
      dict(id='gc.clock_card', kind='small card', where='inside the glass of the main doors', text=['MEET ME UNDER THE CLOCK', 'BE SPECIFIC. THERE ARE MANY'], note='Railroad lettering on cream card.')]
rows = lambda s, n: [r for r in (l.split('|') for l in s.strip().split('\n')) if len(r) == n or sys.exit(f'bad row: {r}')]
fights = []
for p in load('newspapers.json')['pages']:
    a, b = p['economy']['fightCard'].removeprefix('Garden: ').split(' vs ')
    fights.append(dict(id='poster.' + p['id'].replace('news.', 'fight_'), kind='fight', issue=p['id'], requires=p.get('requires'),
                       text=['FRIDAY · TEN ROUNDS', a.upper(), 'vs.', b.upper(), 'MADISON SQUARE GARDEN'], areas=AREAS))
shows = [dict(id='poster.show_' + i, kind='show', acts=[int(x) for x in a.split(',')], condition=c, text=t.split('/') + ['MADISON SQUARE GARDEN'], look=k, areas=AREAS)
         for i, a, c, t, k in rows(SHOWS, 5)]
walls = [dict(id='wallad.' + i, brand=b, condition=c, street=s, wall=w, text=t.split('/'), look=k) for i, b, c, s, w, t, k in rows(WALLS, 7)]
NOTE = 'Built by narrative/tools/build_event_ads.py; edit there. First line largest. The exact wall is the exteriors teams\' choice. '
giants = [dict(id='giantsign.' + i, brand=b, where=w, text=t.split('/'), moves=m) for i, b, w, t, m in rows(GIANTS, 5)]
import glob
NUM = {m['number']: m['id'] for m in (load(f) for f in glob.glob(str(C / 'missions/*.json'))) if m.get('number')}
band = [dict(text=t, after=None if a == '-' else NUM[int(a)], until=None if u == '-' else NUM[int(u)], requires=None if q == '-' else {'all': [q]})
        for t, a, u, q in rows(BAND, 4)]
OUT = {'event_posters.json': dict(_note=NOTE + 'Printed about 0.7 x 1.0 m and pasted in rows. `fight`: show the poster whose `issue` is the newspaper now on sale; when the issue changes, paste the new one over the old. `requires` as in newspapers.json. Shows are invented; performers are adults.', posters=fights + shows),
       'wall_ads.json': dict(_note=NOTE + 'Painted on brick, three to six stories up. condition: fresh, faded (1950s-60s) or ghost (before 1950). `brand` is a name in brands.json.', ads=walls),
       'times_square.json': dict(_note='Built by narrative/tools/build_event_ads.py; edit there. newsBand: show a headline once mission `after` is finished and until mission `until` is finished (null = no limit), and only if `requires` holds. Never show HEAT WAVE BREAKS earlier: it is the paper of one ending.', giantSigns=giants, newsBand=band, grandCentral=GC)}
err = []
brands = {b['name'] for b in load('brands.json')['brands']}
artists = set(re.findall(r'"artist": "([^"]+)"', json.dumps(load('radio.json'), ensure_ascii=False)))
for a in ('Calvin Rook & the Midnights', 'Gloria Mae Trent', 'Orquesta Brisa Nueva', 'Celia Rubio', 'The Glass Elevators'):
    if a not in artists: err.append(f'not on the radio: {a}')
for x in walls:
    if x['brand'] not in brands: err.append(f"unknown brand: {x['brand']}")
    if len(x['text'][0]) > 26: err.append(f"headline long: {x['text'][0]}")
for x in fights + shows + walls: err += [f'line long: {l}' for l in x['text'] if len(l) > 42]
for x in giants:
    if x['brand'] not in brands: err.append(f"unknown brand: {x['brand']}")
    err += [f'giant line long: {l}' for l in x['text'] if len(l) > 20]
flags = {f['id'] for f in load('flags.json')['flags']}
for (t, a, u, q) in rows(BAND, 4):
    if len(t) > 40 or re.search(r"[^A-Z0-9&$¢'.\-? ]", t): err.append(f'headline will not run: {t}')
    if a != '-' and u != '-' and int(a) >= int(u): err.append(f'headline never shows: {t}')
    if q != '-' and q not in flags: err.append(f'flag unknown: {q}')
ids = [x['id'] for x in fights + shows + walls + giants + GC]
err += [f'id used twice: {i}' for i in set(ids) if ids.count(i) > 1]
for f, d in OUT.items():
    s = json.dumps(d, ensure_ascii=False, indent=2) + '\n'
    if '--check' in sys.argv:
        if not (C / f).exists() or (C / f).read_text() != s: err.append(f'{f} is out of date; rerun')
    elif not err: (C / f).write_text(s)
for e in err: print('  !', e)
print(f'event ads: {len(fights)} fight posters, {len(shows)} show posters, {len(walls)} wall ads, {len(giants)} giant signs, {len(band)} headlines; {len(err)} errors')
sys.exit(1 if err else 0)
