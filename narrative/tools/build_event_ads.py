#!/usr/bin/env python3
"""Garden event posters and painted wall ads. Writes content/event_posters.json and content/wall_ads.json.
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
shuffler_hk|Shuffler Beer|fresh|W 38th St, 8th-9th Aves|west party wall, high|SHUFFLER BEER/WHEN YOU'RE HAVING MORE THAN YOU SAID|Red and cream, a crowded bar tray.
marlbrawl_herald|Marlbrawl|fresh|W 35th St, 7th-8th Aves|blank side wall over a low roof|MARLBRAWL/COME TO WHERE THE FIGHT IS|A cowboy with a black eye, red and white.
ghoul_deuce|Ghoul Menthols|fresh|W 41st St, 7th-8th Aves|back wall of a theater|GHOUL MENTHOLS/COOL AS THE GRAVE|Mint green, a smiling skeleton in a sport coat.
panamity_penn|Pan Amity World Airways|fresh|W 33rd St, 8th-9th Aves|high side wall facing the Garden|PAN AMITY/LEAVE NEW YORK. EVERYBODY'S DOING IT|Sky blue, a jet leaving the frame.
kodger_broadway|Kodger Color|fresh|W 30th St, Broadway-6th Ave|side wall above the rooftops|KODGER COLOR/LOOKS BETTER THAN IT WAS|Yellow and red, one enormous snapshot of a nicer street.
confused_ed|Confused Edison|fresh|W 28th St, 7th-8th Aves|wall beside a substation|CONFUSED EDISON/DIG WE MIGHT|Blue and white. After a blackout, someone adds in chalk: WE NOTICED.
zephyrtone_garment|Zephyrtone|faded|W 36th St, 7th-8th Aves|loft side wall|ZEPHYRTONE COLOR TV/SEE THE NEWS IN FULL RED|Sun-bleached 1960s lettering, a big round-cornered screen.
crony_chelsea|Old Crony|faded|W 24th St, 7th-8th Aves|tenement side wall|OLD CRONY BOURBON/IT KNOWS SOMEBODY DOWNTOWN|Brown and cream, a fat man's handshake.
pepup_ninth|Pep-Up Cola|ghost|W 40th St, 8th-9th Aves|brick over a garage|PEP-UP COLA 5¢/HITS THE SPOT YOU MISSED|1930s blue and red, mostly gone.
fumbels_ghost|Fumbels|ghost|W 32nd St, 6th-7th Aves|brick above a loading dock|FUMBELS/MERCY'S DOESN'T TELL US EITHER|1920s white block capitals on bare brick.
cigar_ghost|Unanimous Cigar Stores|ghost|W 27th St, 6th-7th Aves|loft side wall|UNANIMOUS CIGARS/NOBODY OBJECTED. 5¢|1910s, white and ocher, broken by newer windows.
kallis_salon|Kallis Fur Salon|fresh|W 30th St, 7th-8th Aves|wall facing Varelas & Co.|KALLIS FURS/YOUR WIFE ALREADY KNOWS|Black and silver. Painted where Nick can see it from his desk.
crunchies_ghost|Corn Crunchies|ghost|W 39th St, 7th-8th Aves|water-tower wall|CORN CRUNCHIES/LOUDER THAN THE SEWING MACHINES|1940s, one giant bowl and spoon.
'''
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
OUT = {'event_posters.json': dict(_note=NOTE + 'Printed about 0.7 x 1.0 m and pasted in rows. `fight`: show the poster whose `issue` is the newspaper now on sale; when the issue changes, paste the new one over the old. `requires` as in newspapers.json. Shows are invented; performers are adults.', posters=fights + shows),
       'wall_ads.json': dict(_note=NOTE + 'Painted on brick, three to six stories up. condition: fresh, faded (1950s-60s) or ghost (before 1950). `brand` is a name in brands.json.', ads=walls)}
err = []
brands = {b['name'] for b in load('brands.json')['brands']}
artists = set(re.findall(r'"artist": "([^"]+)"', json.dumps(load('radio.json'), ensure_ascii=False)))
for a in ('Calvin Rook & the Midnights', 'Gloria Mae Trent', 'Orquesta Brisa Nueva', 'Celia Rubio', 'The Glass Elevators'):
    if a not in artists: err.append(f'not on the radio: {a}')
for x in walls:
    if x['brand'] not in brands: err.append(f"unknown brand: {x['brand']}")
    if len(x['text'][0]) > 26: err.append(f"headline long: {x['text'][0]}")
for x in fights + shows + walls: err += [f'line long: {l}' for l in x['text'] if len(l) > 42]
ids = [x['id'] for x in fights + shows + walls]
err += [f'id used twice: {i}' for i in set(ids) if ids.count(i) > 1]
for f, d in OUT.items():
    s = json.dumps(d, ensure_ascii=False, indent=2) + '\n'
    if '--check' in sys.argv:
        if not (C / f).exists() or (C / f).read_text() != s: err.append(f'{f} is out of date; rerun')
    elif not err: (C / f).write_text(s)
for e in err: print('  !', e)
print(f'event ads: {len(fights)} fight posters, {len(shows)} show posters, {len(walls)} wall ads; {len(err)} errors')
sys.exit(1 if err else 0)
