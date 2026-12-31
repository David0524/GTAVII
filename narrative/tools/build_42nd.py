#!/usr/bin/env python3
"""Names for the shops on 42nd Street and Eighth Avenue that carried only a trade (exteriors 4's list, docs/exteriors/signs_without_names.tsv on claude/exteriors-42nd-74, 30 Dec).
About one in two gets a name; the rest stay plain on purpose. Writes content/signs_42nd.json.   --check
house | address | the trade word it replaces | sign (14; 22 where two shops wide, marked *) | small second line (26)"""
import difflib, json, re, sys
from pathlib import Path
C = Path(__file__).resolve().parents[2] / "content"; F = C / "signs_42nd.json"
ROWS = '''
2876|218 West 42nd Street|LOCKS|TRY THE KNOB|LOCKS · GATES · OPINIONS
920028|233 West 42nd Street|HATS|BIG HEAD HATS|ALL SIZES, UP
920028|233 West 42nd Street|BAR|SLOW ELEVATOR|BAR · THERE'S NO ELEVATOR
920028|233 West 42nd Street|CAMERAS|BLINKED AGAIN|CAMERAS · FILM
920028|233 West 42nd Street|PIZZA|SAUCE ON TIE|PIZZA BY THE SLICE
920028|233 West 42nd Street|RADIOS|MOSTLY STATIC|RADIOS · REPAIRS
920031|245 West 42nd Street|LUGGAGE|PACK & REGRET|SUITCASES · TRUNKS
920031|245 West 42nd Street|SHOES|HALF A SIZE UP|MEN'S SHOES $9.95
920036|660 Eighth Avenue|MEN'S WEAR|PLAID ON PLAID|MEN'S WEAR · NO RETURNS
920036|660 Eighth Avenue|CAMERAS|LENS CAP ON|CAMERAS · LIGHTERS
920036|660 Eighth Avenue|SOUVENIRS|WISH I WASN'T|SOUVENIRS · POSTCARDS
5126|220 West 42nd Street|TAILOR|LET IT OUT|TAILOR · SEATS REWOVEN
5126|220 West 42nd Street|LIQUORS|BROWN BAG|WINES & LIQUORS
5126|220 West 42nd Street|BOOKS|PAGE MISSING|BOOKS · USED, BARELY
3960|89 East 42nd Street|FLOWERS|SORRY, DEAR|FLOWERS FOR THE LATE TRAIN
3960|89 East 42nd Street|SHOE REPAIR|DOWN AT HEEL|SHOE REPAIR WHILE YOU RUN
3960|89 East 42nd Street|LUGGAGE|THE OTHER BAG|LUGGAGE · TRUNKS
3960|89 East 42nd Street|BARBER|CLOSE ENOUGH|A SHAVE BEFORE THE 5:29
3960|89 East 42nd Street|TIES|FRESH TIE|FOR THE SAME OLD SUIT
3960|89 East 42nd Street|BOOKS|TWO-STOP NOVEL|BOOKS FOR THE LOCAL
3842|625 Eighth Avenue|COFFEE SHOP|NINTH REFILL|COFFEE SHOP
6130|641-649 Eighth Avenue|MEN'S WEAR|CUFFED|MEN'S WEAR · HEMS
6132|655-661 Eighth Avenue|LUNCHEONETTE|STOOL PIGEON|LUNCHEONETTE
6132|655-661 Eighth Avenue|HATS|WIND'S FAULT|HATS · REPLACED
6132|655-661 Eighth Avenue|TAILOR|ONE LEG FIRST|TAILOR · PANTS A SPECIALTY
416|200-204 West 42nd Street|PIZZA|ROUND & SQUARE|PIZZA · HOT
416|200-204 West 42nd Street|STEAKS|STILL MOOING|STEAK, POTATO $1.89
920143|206-212 West 42nd Street|SHOE REPAIR|NEW BOTTOMS|SHOE REPAIR
920143|206-212 West 42nd Street|SOUVENIRS|GREETINGS FROM|SOUVENIRS · FILL IT IN
3845|676 Eighth Avenue|LUGGAGE|ONE STRAP LEFT|LUGGAGE · CHEAP
920148|668 Eighth Avenue|PIZZA|BURNT ROOF|OF YOUR MOUTH · PIZZA
920002|636 Eighth Avenue|LIQUOR STORE|EIGHTY PROOF|LIQUOR STORE
920002|636 Eighth Avenue|FOOD SHOP|EAT IT WALKING|HEROES · COLD DRINKS
920002|636 Eighth Avenue|BAR  CAFE|SAINT NOBODY'S|BAR · CAFE
920001|620 Eighth Avenue|EMPLOYMENT AGENCY|*SOMETHING TEMPORARY|EMPLOYMENT AGENCY
920001|620 Eighth Avenue|MEN'S WEAR|CHURCH PANTS|MEN'S WEAR
920001|620 Eighth Avenue|PARCELS|BACK BY SIX|PARCELS CHECKED 25¢
900054|24 East 42nd Street|HABERDASHER|SPARE COLLAR|HABERDASHER
984|566 Ninth Avenue|LUNCH|LUNCH, PERIOD|NO SUBSTITUTIONS
-|Sixth Avenue, W 42nd to W 43rd St|STEAK AND BREW|RARE TO NEVER|STEAK · BEER · MOSTLY BEER
-|Sixth Avenue, W 42nd to W 43rd St|STATE OF MIND|*INK ON YOUR HANDS|NEWS · MAGAZINES
-|Sixth Avenue, W 42nd to W 43rd St|BARGAIN SPOT|ONE SMALL FLAW|EVERYTHING REDUCED
-|Sixth Avenue, W 42nd to W 43rd St|WORTH A LOOK|WORTH A LOOK|NOT MUCH MORE
-|West 42nd Street, between 319 and 361|EAGLE EYE SUPPLY CO|*TWO LEFT GLOVES|WORK CLOTHES · TOOLS
-|West 42nd Street, corner of Ninth Avenue|THE LAST STOP|MISSED MY BUS|BAR · NEXT ONE'S AT SIX
'''
have, err, L = {}, [], []
def walk(o, f):
    if isinstance(o, dict):
        for k in ("name", "sign"):
            if isinstance(o.get(k), str): have[o[k].split(" · ")[0].lower()] = f
        for v in o.values(): walk(v, f)
    elif isinstance(o, list):
        for v in o: walk(v, f)
for f in [*C.glob("signs_*.json"), C / "brands.json", C / "businesses.json", C / "shops.json"]:
    if f != F: walk(json.loads(f.read_text()), f.stem)
for l in ROWS.strip().split("\n"):
    h, a, t, s, w = l.split("|"); wide = s[0] == "*"; s = s.lstrip("*")
    if len(s) > (22 if wide else 14) or len(w) > 26: err.append(f"long: {s} / {w}")
    if s.lower() in have or s in [x["sign"] for x in L]: err.append(f"used: {s} ({have.get(s.lower())})")
    m = difflib.get_close_matches(s.lower(), have, 1, 0.82)
    if m: err.append(f"like: {s} / {m[0]} ({have[m[0]]})")
    L.append({"id": "shopsign.42_" + re.sub(r"[^a-z0-9]+", "_", s.lower().replace("'", "")).strip("_"), "mapIds": [] if h == "-" else [int(h)], "address": a, "replaces": t, "sign": s, "small": w})
out = json.dumps({"_note": "Built by narrative/tools/build_42nd.py; edit there. Invented names for shops that carried only a trade. `replaces` is the trade word on that house's front today. Trades are guesses except at 636 and 660 Eighth Avenue, where exteriors 4 found them on photographs. Every other trade-only sign of the list stays plain.", "shops": L}, ensure_ascii=False, indent=1) + "\n"
if "--check" in sys.argv: err += [f"{F.name} is out of date"] * (not F.exists() or F.read_text() != out)
elif not err: F.write_text(out)
print(*err, sep="\n"); print(f"42nd: {len(L)} names, {len(err)} errors"); sys.exit(bool(err))
