#!/usr/bin/env python3
"""Old painted wall signs for the walls that really carried them (building research 2, docs/research/buildings/STREET_1974.md, 36d521ed7
on claude/building-research-74-west). Size, stacking and trades follow the real walls; every firm is invented. Writes content/signs_walls.json.
Each wall reads from the top down. Mostly straight-faced: these men were not joking when they paid the painter.  --check."""
import json, re, sys
from pathlib import Path
C = Path(__file__).resolve().parents[2] / "content"; F = C / "signs_walls.json"
W = '''
36 W 26th St||HALFPENCE & TUPPENCE/BUTTONS · BUCKLES/AND NOVELTIES
38 W 26th St||KAMINFEGER, WEISS & STICH/COSTUMES & DRESSES;PERLMUTTER-ZWEIG & HUBERTUS/WAISTS & DRESSES;SILBERFADEN & NAHT/SUITS & COATS;O. HERRINGBONE & SON/COATS & SUITS/IMMEDIATE DELIVERY;SONNTAGSKLEID BROS./MFRS. OF LADIES' DRESSES
109 W 26th St||WALDORFIAN DRESS CO.;FRIEDSAM & RAPUNSKY/COATS · CLOTH & PILE;SEIDENBAUM MORAVIA & CO./SILKS
127 W 26th St||P. J. DROBNER & KANTORSKY/WAISTS
134-140 W 26th St||LEOPOLD GANSEVORTH/SONS & CO.;ALBERT R. BOOTHBAY/& SON/SKIRTS;EMIL GOLDFADEN & SONS/WAISTS
146-150 W 26th St|narrow strips of dark brick|IRKUTSKY CO./RAW FURS;MORRIS TUNDRASKY/FURS & SKINS;GROSSVATER & ENKEL/FUR;NINE WINTERS FUR CO.;HANDSCHUH BROS.
151-163 W 26th St|the largest stack on the street|ISIDORE PROPPER/& SONS/LADIES' PLUSH & CLOTH COATS;BLAUGAS & LITTMANN;R. DOMBROVITZ & SONS;HABICHT & HABICHT;STRAIGHT EDGE PLEATING/STITCHING & PLEATING;M & N QUITTENBAUM/KIMONOS · DRESSES · ETC.;TWO WINDS CLOAK CO./PLUSH COATS;EVERYDAY CLOAK CO./LADIES' COATS;F. MORGENROT CO./CLOAKS & SUITS
40 W 27th St|top of the wall|MOLESWORTH & KLEE/FURRIERS
104 W 27th St|painted over later; may be dim|SIXTH FLOOR CLOAK & SUIT;BILLIG & TEUER/FURRIERS
109 W 27th St||N. TANZHAUS/MFG. FURRIER;F. DAUNENFELD/MUFF BED CO.;FADENSCHEIN & LUX;E. L. SORGENFREI/FUR LININGS/AND TRIMMINGS;NACHTIGALL & CO./FURS
115-117 W 27th St|one sign close over a window|OTTO HUNDERTMARK/LADIES' DRESSES;KRISTELLER GLENVIL & CO./FURS;SABLEMAN & ERMINSKY/FURRIERS;PFENNIG GROSCHEN/& CO./LADIES' FURS;GROSCHEN ENGELHAUPT/& CO./FURS & SKINS;GROSCHEN ENGELHAUPT/& CO./FURRIERS' SUPPLIES
144-152 W 27th St|a clearer copy of the fourth on the west wall|B. HAIMISCH/FURS & SKINS;N. SILBERZAHN & CO./PLUSH COATS;NUSSKERN & HERBST/FURS;FEIERABEND & RUHE/BATH ROBES;BIBERKOPF & NERTZ/FURRIERS
153 W 27th St|the full height of the wall|L. ETTINGHAUS & CO./CLOAKS & SUITS;S. GUTMACHER & CO./WAISTS & DRESSES;WINTERFELDT & BRO./CLOAKS & SUITS;H. ROTHMANTEL & SONS/MFG. FURRIERS;HALBMOND & STERNLICHT/LADIES' COATS;KREIDE & FERTIG/FURS READY TO DELIVER;STORCH;WELL-TO-DO SKIRT CO.
158-164 W 27th St||PHOTO AUGENBLICK;SIMON BLAUSTIFT & BRO./RAW FURS · GINSENG;FEDERATED WAIST MFG. CO./SILK BLOUSES;FOUR RIVERS TRADING CORP./COMMISSION MERCHANTS/RAW FURS & SKINS
37-39 W 28th St|east wall|LOUIS HERZBLATT & SON/FURS;KNOPFLOCH & BRANDEL/CLOAKS & SUITS;PHINEAS OLDROOT NURSERIES/ORCHIDS
37-39 W 28th St|west wall|K. ABENDSCHEIN & CO./DRESSES;VLADIVOSTOK & HARBINGER/MANCHURIAN FURS;OLSHEVITZ, PINSKER & TROY/DRESSES & COSTUMES
44 W 28th St|east wall|W. B. FELDSTECHER/COATS & SUITS;OTTERBEIN & ZOBEL/FURRIERS;PERFECTLY FINE PLEATING;CONWAY PLACE LADIES' APPAREL/MFG. CO.;ROSENDORN BROS. CO.
44 W 28th St|west wall|M. GLUCKLICH & WEINKELLER/FURRIERS;TULIP & LACE CO./LADIES' UNDERWEAR;PERFECTLY FINE PLEATING
141-143 W 28th St|the last at the bottom left|BOUTARIS-VLACHOS BROS./FURRIERS;MINKOVSKY BROS./FURRIERS;SAUMWEBER BROS./HEMSTITCHING · WAISTS
229 W 28th St|west wall, mirrored on the east wall|LETTERMORE & PLATTNER;CANDLEWICK LANE PRESS;THE WIDE MARGIN PRESS;G. KEHLKOPF CO.;ARTHUR P. NEWCOMER & CO.;KONRAD OBERHAUPT/PRINTERS;CHROMOGLOSS COMPANY/OF THE AMERICAS
45 W 29th St|top, middle and bottom|READY BY NOON DRESS CO.;CLEMENS GULDENER BLOUSES;SAUMFREY & TROTT/SUITS & COATS
46-50 W 29th St||HIGHER GROUND/SUSPENDERS · GARTERS · BELTS
115-123 W 29th St|the first is newer than the rest|HOLLOWAY-STAHL & CO./REAL ESTATE;DORNBUSCH & SON/CLOAKS;T. LINDENAU & WALLACH/FURS & SKINS;M. TAUBENSCHLAG/FURS & SKINS;N. SILBERZAHN & PODOLSKY/FURRIERS' SUPPLIES/AND SILKS;CHERNIGOV BROS./SHOWROOM;OSCAR LOFFELHOLZ/& BRO. INC./FUR DRESSERS · BLEACHERS
130-132 W 29th St|the first is the clearest|SOLLY DANNENBAUMER/FURRIERS;THEODORE K. BRAUNFELS/EXCLUSIVE FURS;MOROZNIK & FEUERSTEIN/MFG. FURRIERS;LUCHS & GELBWASSER/MFG. FUR;C. ANISETTE/MFG. FUR
134-140 W 29th St|cut through by newer brick|ODESSKY BROS. & PELZ/FURRIERS;TWEEDY & FLAHERTY;FELIX GOLDAMMER;LAST MONTH'S LITERATURE;GEO. W. HINKELDEY/GOOD ENOUGH WAIST
143 W 29th St|the second runs down the wall with an arrow|ZOBELMANN/& CO./FURRIERS;NADELOHR'S;SCHLEPPER/&/LANTERNER/MFG. FURRIERS;SILBERFUCHS/MFG. FURRIER;WIESEL/VOGELSANG/FURS
158 W 29th St||C & D MINOR FUR CO.;NATHAN BENJAMINOFF/FURS & SKINS;D & H BERGAMOT/MFG. FURRIERS;MARDER & ILTIS;KIESEL & FELDSPAR
110-112 W 30th St|very faded|DROMEDARY FUR TRADING;THE LEVELSON BROTHERS/PICTURE FRAMES;BUCHSTAB & LILIENDUFT/DRESSES;FREDERICK S. GOTTLOB/COATS;H. M. ROCKABILT/SILVERSMITH
120 W 31st St|with painted sample cases and their numbers|NOW WITH BRASS CORNERS/SPECIALS MADE TO ORDER/SUIT CASES · TELESCOPE CASES/FIBER GOODS MFG. CO./KLONDIKE 5-0166
132-134 W 32nd St|two signs side by side|A. GLASAUGE/GLASS EYES/TAXIDERMISTS' SUPPLIES;PORCH SWING RESTAURANT
370 W 35th St|rear wall, facing W 34th|LOFTS · STORES/FOR RENT/1000 TO 20,000 SQ. FEET/KLONDIKE 5-0147;SHOWALTER & PANE/WINDOW DISPLAY/SIGNS & SHOW CARDS
134 W 37th St|the third runs down the wall|PIEDMONTESE DRESSES;COCO PAMPLEMOUSSE;MIMI PIROUETTE;BETTER HALF WAIST & DRESS CO.
240 W 37th St||W. SONNTAG & CO./COATS & SUITS
209-219 W 38th St|lettered around the windows|LODESTAR ELECTROTYPE CO./GENERAL PRINTERS/EIGHTH FLOOR;EDGAR N. STILLWATER CO./COLOR PRINTERS
330 W 38th St||UP-TO-DATE PLEATING CO./EMBROIDERY · STITCHING/NAILHEADS/KLONDIKE 5-0129;U. S. WRAPPING & SHIPPING;SELF-RELIANT QUILTING
318-320 W 39th St|east wall|DEADLINE PRINTING;SEYMOUR LEINWEBER TEXTILES;INKSTER HOLLIS PRINTERS/DAY AND NIGHT/KLONDIKE 5-0184;SAME AGAIN COPY CORP.
318-320 W 39th St|west wall|FINE DOT PHOTO ENGRAVING;TREFOLIO PAPER & CARD;BOOMERANG PRESS;SPIEGELSCHRIFT BROTHERS
263-267 W 40th St|the handsomest sign in the district|UPRIGHT PADS & SHAPES
112 W 24th St||LEAFWORTH PAPER COMPANY/FINE PRINTING PAPER/KLONDIKE 5-0112;ALPHONSE/OF MADISON AVENUE/COATS AND ONLY COATS;STEAMER & TRUNKETT INC./MFRS. OF MEN'S LUGGAGE
146-150 W 34th St|side wall facing east, seen from W 33rd; script over capitals|STRAPPE & CLASPE/THE LARGEST HANDBAG/SELECTION WE KNOW OF
156-160 W 34th St|both side walls|ARCTIC CIRCLE FURS/FURRIERS FOR/THREE GENERATIONS
250 W 26th St|old express building|STAGE & STRONGBOX CO.
311 W 34th St|dark capitals|WEST SIDE BALLROOMS/BANQUETS · MEETINGS/CONVENTIONS · DANCES
403 Eighth Ave|gold capitals under the cornice, both fronts|HOTEL ORLEY
405-407 Eighth Ave|dark capitals across the top of the white front|D'AMBROSETTI
315-321 W 39th St|white on tan brick; the same at 346-354 W 40th St|PARK SURE
322-326 Eighth Ave|side wall facing north|KEYSTONE & SWAP BANK/8TH AVENUE AT 26TH STREET
'''
walls, err = [], []
for l in W.strip().split("\n"):
    a, where, stack = l.split("|")
    walls.append({"address": a, "wall": where, "stack": [x.split("/") for x in stack.split(";")]})
signs = [s for w in walls for s in w["stack"]]
err += [f"line long: {t}" for s in signs for t in s if len(t) > 32]
err += [f"phone outside the fictional range: {t}" for s in signs for t in s if re.search(r"\d-\d{4}", t) and not re.search(r"KLONDIKE 5-01\d\d$", t)]
err += [f"children: {t}" for s in signs for t in s if re.search(r"\b(child|infant|boy|girl|juvenile|kid)", t, re.I)]
names = {s[0] for s in signs}
have = {x.get("name", x.get("sign", "")).lower() for f in ("garment", "tenderloin", "fifth") for x in json.loads((C / f"signs_{f}.json").read_text())["shops"]} | {b["name"].lower() for b in json.loads((C / "brands.json").read_text())["brands"]}
err += [f"name in use: {n}" for n in names if n.lower() in have]
if len(sys.argv) > 2 and sys.argv[1] == "--real":   # compare with the research: no invented surname may be a real one on these walls
    real = set(re.findall(r"[a-z]{4,}", re.sub(r"https?://\S+", "", Path(sys.argv[2]).read_text()).lower()))
    import difflib
    text = Path(sys.argv[2]).read_text().upper(); quoted = {re.sub(r"\s*/\s*", " ", q).strip() for q in re.findall(r"'([^'|]{5,60})'", text)} | {q.strip() for q in re.split(r"[;,|/'\"()]", text) if 5 < len(q.strip()) < 45}
    for n in sorted(names):
        m = difflib.get_close_matches(n, quoted, 1, .72)
        if m: print("  close:", n, "~", m[0])
    hits = {n: h for n in sorted(names) if (h := [w for w in re.findall(r"[a-z]{4,}", n.lower()) if w in real])}
    for n, h in hits.items(): print("  also in the research:", n, h)
out = json.dumps({"_note": "Built by narrative/tools/build_wall_stacks.py; edit there. Old painted wall signs, one entry for each real wall, `stack` from the top down, each sign as its lines. All firms invented; address, stacking and trades after building research 2 (STREET_1974.md). Look: pale lettering on bare or dark brick, faded; the research rarely gives a color or the exact wall.", "walls": walls}, ensure_ascii=False, indent=1) + "\n"
if "--check" in sys.argv: err += ["signs_walls.json is out of date"] if not F.exists() or F.read_text() != out else []
elif not err: F.write_text(out)
print(*err, sep="\n"); print(f"wall stacks: {len(walls)} walls, {len(signs)} signs, {len(names)} names; {len(err)} errors"); sys.exit(bool(err))
