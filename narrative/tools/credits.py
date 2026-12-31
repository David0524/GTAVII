#!/usr/bin/env python3
"""The credits (oversight, 24 Dec): content/credits.json (what the credits screen shows, and the closing page) and
narrative/CREDITS_AUDIT.md (what is unclear, and whose it is).
  credits.py            write both
  credits.py --check    up to date, lengths, every flag real, every required notice present
  credits.py --scan     every file under public/ and art/ on every fetched origin branch is covered by COVER below
Rule: a real person is named only where a license or its copyright notice requires it. CC0 work is credited to its library.
Nobody who works on the game is named here; that is the owner's to decide."""
import json, re, subprocess, sys
from pathlib import Path
R = Path(__file__).resolve().parents[2]; C = R / "content"
BY3, BY4 = "https://creativecommons.org/licenses/by/3.0/", "https://creativecommons.org/licenses/by/4.0/"
def L(text, role=None, href=None, must=None):
    return {k: v for k, v in (("role", role), ("text", text), ("href", href), ("required", must)) if v}
# `required`: the license asks for this line; do not shorten or drop it
SECTIONS = [
 ("Tenderloin '74", [L("A story of Manhattan's Tenderloin, summer 1974."),
  L("The people, businesses, brands, newspapers and car makes in this game are invented. The streets are real. They have been moved a little, and forgiven a lot.")]),
 ("Map and city", [
  L("Map data © OpenStreetMap contributors, available under the Open Database License (ODbL 1.0).", "Streets, landmarks, subway entrances", "https://www.openstreetmap.org/copyright", "ODbL 1.0"),
  L("Building Footprints, PLUTO and Borough Boundaries: City of New York, NYC Open Data. Changed for this game.", "Buildings and shorelines", "https://opendata.cityofnewyork.us/"),
  L("U.S. Census Bureau cartographic boundary files. Public domain.", "New Jersey shore"),
  L("DOCUMERICA, U.S. Environmental Protection Agency, U.S. National Archives. Public domain. Used for reference.", "Period photographs", "https://catalog.archives.gov/")]),
 ("Characters", [
  L("Microsoft Rocketbox. Copyright (c) 2020 Microsoft. MIT License.", "Faces, clothes and movement", "https://github.com/microsoft/Microsoft-Rocketbox", "MIT"),
  L("ICT-FaceKit. Copyright (c) 2020 USC Institute for Creative Technologies. MIT License.", "Faces and expressions", "https://github.com/ICT-VGL/ICT-FaceKit", "MIT"),
  L("MakeHuman system and community assets. CC0, except the work named below.", "Bodies, clothes and hair", "http://www.makehumancommunity.org"),
  L("\"Winter coat\" by punkduck. CC BY 3.0. Modified: refitted and recolored.", None, BY3, "CC BY 3.0"),
  L("Poly Haven fabric scans. CC0.", "Cloth"),
  L("The authors of these works do not endorse this game.", None, None, "CC BY")]),
 ("Movement", [
  L("The 100STYLE Dataset - Ian Mason. CC BY 4.0. Modified: retargeted and edited.", "Captured walks", BY4, "CC BY 4.0"),
  L("Open Motion Project by ACCAD/The Ohio State University. CC BY 3.0. Modified: retargeted and edited.", "Captured movement", BY3, "CC BY 3.0"),
  L("Quaternius Universal Animation Library. CC0.", "Animation", "https://quaternius.com")]),
 ("Streets, rooms and cars", [
  L("ambientCG and Poly Haven. CC0.", "Surfaces, skies, leaves and furniture", "https://polyhaven.com")]),
 ("Food", [
  L("\"Michael's Deli Reuben Sandwich\" by michaelkanyongolo, sketchfab.com. CC BY 4.0. Modified: plates removed, recolored, thinned and baked.", "Scans of real food", BY4, "CC BY 4.0"),
  L("\"Sliced Bread\" by SmallpolyArt, sketchfab.com. CC BY 4.0. Modified: plates removed, recolored, thinned and baked.", None, BY4, "CC BY 4.0"),
  L("\"Florence Steak - Fiorentina bistecca\" by Shahriar Shahrabi, sketchfab.com. CC BY 4.0. Modified: plates removed, recolored, thinned and baked.", None, BY4, "CC BY 4.0"),
  L("\"Kimchi\" by Donghee_Kim, sketchfab.com. CC BY 4.0. Modified: plates removed, recolored, thinned and baked.", None, BY4, "CC BY 4.0"),
  L("\"Beef for sukiyaki\" by seirogan, sketchfab.com. CC BY 4.0. Modified: plates removed, recolored, thinned and baked.", None, BY4, "CC BY 4.0")]),
 ("Sound", [
  L("Most of what you hear is made by code written for this game."),
  L("Freesound recordings. CC0.", "Engines, birds, dogs, rain and rooms", "https://freesound.org"),
  L("Spoken by the Kokoro-82M speech model (Apache License 2.0) and eSpeak NG, from our own script. No real person's voice was copied.", "Voices")]),
 ("Type", [
  L("TeX Gyre Heros, Heros Cn, Schola and Cursor. Copyright 2006, 2009 B. Jackowski and J. M. Nowacki, on behalf of TeX users groups. GUST Font License. Shipped as subsets renamed T74.", None, None, "GUST Font License"),
  L("Libre Franklin. Copyright 2020 The Libre Franklin Project Authors. SIL Open Font License 1.1.", None, None, "OFL 1.1"),
  L("Patrick Hand. Copyright (c) 2010-2012 Patrick Wagesreiter. SIL Open Font License 1.1.", None, None, "OFL 1.1"),
  L("Caveat. Copyright 2014 The Caveat Project Authors. SIL Open Font License 1.1.", None, None, "OFL 1.1"),
  L("Cedarville Cursive. Copyright (c) 2010, Kimberly Geswein. SIL Open Font License 1.1.", None, None, "OFL 1.1"),
  L("Letter shapes from Liberation Sans Bold. SIL Open Font License 1.1.", "Penn Station's sign", None, "OFL 1.1")]),
 ("Software", [
  L("three.js. Copyright © 2010-2026 three.js authors. MIT License.", None, "https://threejs.org", "MIT"),
  L("Rapier physics by Dimforge. Apache License 2.0.", None, "https://rapier.rs", "Apache-2.0"),
  L("Basis Universal transcoder. Copyright Binomial LLC. Apache License 2.0.", None, None, "Apache-2.0"),
  L("meshoptimizer. MIT License. Earcut, by Mapbox. ISC License.", None, None, "MIT, ISC")]),
 ("With thanks", [L("To the people who measure, scan, record and draw things and then give them away.")]),
]
# full license texts the screen must be able to open: name | where the text is
TEXTS = """
three | the npm package's LICENSE
@dimforge/rapier3d-compat | the npm package's LICENSE
earcut | the npm package's LICENSE (runs in the game: src/world/meshBuilder.ts)
meshoptimizer | the npm package's LICENSE, or LICENSE.md in its repository (runs in the game: src/characters/crowd/)
Basis Universal transcoder | Apache License 2.0, full text
TeX Gyre fonts | public/fonts/GUST-FONT-LICENSE.txt
Libre Franklin | public/fonts/OFL-LibreFranklin.txt
Patrick Hand | public/fonts/OFL-PatrickHand.txt
Caveat | public/fonts/OFL-Caveat.txt
Cedarville Cursive | public/fonts/OFL-Cedarville.txt
Liberation Sans | SIL Open Font License 1.1 with Liberation's own copyright lines (not in the repository yet)
Microsoft Rocketbox | public/characters/rb/LICENSE-Rocketbox.md
ICT-FaceKit | public/characters/rb/LICENSE-ICT-FaceKit.md
MakeHuman community works | public/characters/rbg/CREDITS-MakeHuman.md
"""
# ------------------------------------------------------------------ the closing page: `if` as in the dialogue files; first match in a card shows
P, W, K, B = "flag.ledger_to_prosecutor", "flag.ledger_to_press", "flag.ledger_kept", "flag.ledger_burned"
def card(who, *v): return {"who": who, "lines": [dict(text=t, **({"if": c} if c else {})) for c, t in v]}
CLOSING = [
 card("The Corwin", ("flag.corwin_to_council", "Still housing. The council meets Thursdays in the lobby. The minutes run to nine pages, mostly about the elevator."),
  ("flag.corwin_kept", "Still open. The wiring was done by Thanksgiving. The hot water took longer."),
  ("flag.corwin_sold_on", "Emptied that October. The new owners ran out of money at the fourth floor.")),
 card("Odessa Pruitt", ("flag.corwin_sold_on", "Moved nine blocks north with her chair. Within a year she was president of that building, too."), (None, "Kept her chair by the door. Raised no one's rent and everyone's standards.")),
 card("Teddy Arce", (P, "Testified for eleven days. Was asked about the car on the first. Answered."), (W, "Still works nights, at a desk. Bought a chair with arms."),
  (K, "Took the stool, then the office, then the back seat. Nobody calls him Teddy now."), (B, "Drives nights. Knows every address in the ledger by heart. Has never written one down.")),
 card("Delphine Moore", ("flag.delphine_shop", "The shop did well enough to need a third chair. There is a photograph of twenty women by the register."),
  ("flag.club_merged_kye", "One pot, two ledgers. In four years they disagreed by six cents. They are still looking for it."), (None, "The club still meets on Sundays. Nobody has been short since, or nobody has been asked.")),
 card("Nick Varelas", ("flag.corwin_sold_on", "Kept the firm. Does his own books now. The seven still sticks."), (None, "Sold fewer furs each year and slept better each night. Still visits the Corwin on Tuesdays. The cookies are improving.")),
 card("Howard Lisle", (P, "Indicted that fall. Asked for one more postponement than the judge had."), (W, "Was not indicted. Was not seated, either, in any restaurant where people read."),
  (K, "Gave up his stool at the lunch counter. He says he prefers a table."), (B, "Still in practice.")),
 card("Lieutenant Wurtz", (P, "Indicted. The boat was sold at auction. It leaked."), (W, "His unit was disbanded. He tells people it was his idea."), (K, "Kept his rank. Lost his afternoons."), (B, "Promoted in the spring.")),
 card("Carl Mayhew", ("flag.teddy_spared_mayhew", "Lives in Florida. Has not learned to like fish. Calls collect."), (None, "Told it all, twice. They had to send out for more tape. Went home to a quiet phone.")),
 card("Tina Mercado", ("flag.tina_stays", "Cuts hair. The left side is even."), (None, "Philadelphia. She sends a postcard every month, and never a return address. Then, one month, a return address.")),
 card("The Baeks", ("flag.baek_bought_building", "Own the building. Have not raised their own rent."), (None, "Still tenants. Still optimistic.")),
 card("Walter Hollis", (None, "The reunion has met every October since. They leave him a chair.")),
 card("The ledger", (P, "In a box, in a courthouse, in Manhattan. Exhibit nine."), (W, "Out of print."), (K, "In use."), (B, "Forty pages. For one night, the boiler ran beautifully.")),
 card("The Tenderloin", (None, "Changed its name, its rents and its mind. If you stand at the point of the Flatiron at dusk, facing uptown, you can still pick out most of it.")),
]
# ------------------------------------------------------------------ the audit
AUDIT = """
characters | "Elvs Male Shirt w/tie tucked1" by Elvaerwyn (old patrol uniform) | Settled 30 Dec: the license named no version, so the shirt was taken out. In the characters, crowd and integration branches no garment comes from it (index.json read 31 Dec); police and guards wear our own. The credit line went with it. | Never release a build older than the crowd step (integration 4ce397cad): it still holds the shirt.
characters, movement | 100STYLE (CC BY 4.0) and ACCAD (CC BY 3.0) walks in public/characters/moves.bin | They ship on the characters, crowd and movement branches. The credits screen names 100STYLE on one branch only and ACCAD on none; ASSETS.md still lists both as "approved to adopt". | Move both rows to "In use". UI: read content/credits.json. Do not release a build with moves.bin before the screen names them.
engine | earcut (ISC) and meshoptimizer (MIT) | Both run in the game, but sit in devDependencies, so tools/ui/credits.ts leaves their notices out. | UI adds the two license texts to licences.json.
interiors, exteriors | Liberation Sans Bold outlines in src/world/exteriors/glyphs.ts (OFL 1.1) | The letter shapes ship as code. The license text does not ship. | Add the OFL text with Liberation's copyright lines under public/fonts.
engine | Street data in public/data, built from OpenStreetMap | ODbL asks that a changed database be offered under the same license if it is used publicly. The credit is there; the offer is not. | Say in DATA_SOURCES.md and on the credits screen where the changed street data can be had. A question for counsel, not urgent before release.
engine | NYC Open Data (footprints, PLUTO, boroughs) | Settled 25 Dec: the city's FAQ says "There are no restrictions on the use of Open Data" (nyc.gov/opendata/get-started/FAQs). | Save a dated copy of that page in docs/licenses.
owner | Pictures in art/ (signs, notices, vendor carts) made with ChatGPT by the project owner | Not CC0 or MIT: the owner holds them under OpenAI's terms. The vendor carts and umbrellas ship; the rest are swapped in only on a test page, as far as the code shows. docs/ART_SOURCES.md has no entry for them, though the brief asks for one. | Engine adds the entry. Whether the credits mention image generation is the owner's decision; nothing says so now.
audio | Kokoro-82M voices (Apache-2.0) | The model's card says some training audio came from commercial speech services. Oversight accepted this on 9 Dec. | Nothing now; counsel should know. docs/AUDIO_SOURCES.md still says no voice model is used: correct it.
characters | Quaternius animations | Our copies say CC0. The site's license, dated 28 Aug 2026, is now its own and bars redistribution as a stand-alone pack; use inside a finished game is allowed. | Keep the license file that came with our download. Do not download newer packs as CC0.
exteriors | Lettering drawn with DejaVu, Liberation and FreeFont typefaces | Only pictures of text ship, not the fonts. | Nothing.
exteriors | Four newer wall and ground sets (brick_painted, limestone_ashlar, asphalt_patched, terracotta_glazed_buff) | CC0, but docs/CREDITS.md calls them "planned". | Move them to the table.
"""
COVER = [  # (path pattern, the words of the credit line that covers it) or (pattern, "ours: why"). First match counts. A new library, font or data file
 # that no row names fails tests/credits-cover.test.ts; add its credit above, then its row here. Fonts and data are named one by one on purpose.
 (r"public/audio/", "Freesound"), (r"public/food/", "Michael's Deli Reuben"), (r"public/(basis|characters/basis)/", "Basis Universal"),
 (r"public/characters/(rb|rbg|rbh|crowd|hair)/", "Microsoft Rocketbox"), (r"public/characters/moves\.bin", "100STYLE"), (r"public/characters/anims\w*\.bin", "Quaternius"),
 (r"public/characters/fabric_", "Poly Haven fabric scans"), (r"public/characters/body\w*\.bin|public/characters/hair_(locks|clumps)", "MakeHuman"), (r"public/characters/(skins_|hair_strands|[^/]+\.(json|md|txt)$)", "ours: made by our own tools"),
 (r"public/characters/", "MakeHuman"),
 (r"public/data/(chunks/|streets\.json|world\.json|skyline\.bin|parks\.json|furniture\.json|lanes\.bin|busstops\.json|curbtrash\.json|shopwork\.json|ui/places\.json|roadnoise\.bin|interiors/)", "OpenStreetMap"),
 (r"public/data/terrain\.bin", "NYC Open Data"), (r"public/data/(gi/|ui/licences\.json)", "ours: light baked from our own scene; the license texts themselves"), (r"public/map/", "OpenStreetMap"),
 (r"public/fonts/T74(Heros|HerosCn|Schola|Cursor)-", "TeX Gyre"), (r"public/fonts/LibreFranklin-", "Libre Franklin"), (r"public/fonts/PatrickHand-", "Patrick Hand"), (r"public/fonts/Caveat-", "Caveat"), (r"public/fonts/CedarvilleCursive-", "Cedarville Cursive"),
 (r"public/fonts/[^/]+\.(txt|md|css)$", "ours: license texts and our own style sheet"),
 (r"public/fonts/(Archivo|CourierPrime|Fraunces|LeagueGothic)-", "ours: old branches only, removed from the game"),
 (r"public/fonts/T74Line\.woff2$", "ours: our own headline letters, drawn by tools/ui/design/type/build.py"), (r"public/ui/line/(asphalt|brick|concrete)\.webp$", "ambientCG and Poly Haven"),
 (r"public/(icons/|ui/|art/|[^/]+$)", "ours: icons, wordmark and pictures made for the game"), (r"public/models/interiors/", "ambientCG and Poly Haven"),
 (r"public/textures/exteriors/(signs|window_variants)/", "ours: drawn by our own tools"), (r"public/textures/interiors/views/", "ours: pictures of our own city"), (r"public/textures/interiors/salon", "Microsoft Rocketbox"),
 (r"public/textures/(materials|exteriors|interiors|sky|streets)/", "ambientCG and Poly Haven"), (r"public/(vegetation|vehicles)/", "ambientCG and Poly Haven"), (r"art/", "ours: made with ChatGPT by the owner; see CREDITS_AUDIT.md")]
LIBS = {"three": "three.js", "@dimforge/rapier3d-compat": "Rapier", "meshoptimizer": "meshoptimizer", "earcut": "Earcut"}

def scan():
    g = lambda *a: subprocess.run(["git", *a], cwd=R, capture_output=True, text=True).stdout
    seen = {}
    for b in g("for-each-ref", "--format=%(refname:short)", "refs/remotes/origin").split():
        for f in g("ls-tree", "-r", "--name-only", b, "public", "art").splitlines(): seen.setdefault(f, b)
    bad = {}
    for f, b in seen.items():
        if not any(re.match(p, f) for p, _ in COVER): bad.setdefault(str(Path(f).parent), (f, b))
    for d, (f, b) in sorted(bad.items()): print(f"  not covered: {d}  e.g. {f} on {b}")
    print(f"scan: {len(seen)} shipped files, {len(bad)} folders not covered"); sys.exit(bool(bad))

def main():
    if "--scan" in sys.argv: scan()
    check, err = "--check" in sys.argv, []
    flags = {f["id"] for f in json.loads((C / "flags.json").read_text())["flags"]}
    texts = [dict(zip(("name", "text"), (y.strip() for y in x.split(" | ", 1)))) for x in TEXTS.strip().splitlines()]
    for c in CLOSING:
        if c["lines"][-1].get("if") and not {P, W, K, B} <= {l.get("if") for l in c["lines"]} and c["who"] != "The Corwin": err.append(f"{c['who']}: may show nothing")
        for l in c["lines"]:
            if l.get("if") and l["if"] not in flags: err.append(f"{c['who']}: no flag {l['if']}")
            if len(l["text"]) > 170: err.append(f"{c['who']}: {len(l['text'])} characters")
    al = " ".join(l["text"] for _, s in SECTIONS for l in s)
    for need in ("OpenStreetMap", "punkduck", "100STYLE", "ACCAD", "Microsoft", "USC Institute", "Binomial", "Dimforge", "GUST", "Kokoro", "do not endorse", "Modified"):
        if need not in al: err.append(f"missing: {need}")
    for w, l in [*COVER, *LIBS.items()]:
        if not l.startswith("ours: ") and l not in al: err.append(f"covers {w}: no credit line says {l}")
    doc = {"_note": "Built by narrative/tools/credits.py; edit there. `sections` has the shape of CREDITS in src/ui/data/credits.ts. `required` names the license that asks for the line: never shorten or drop those. `texts` lists the full license texts the screen must open. `covers`: which line stands for which shipped file or library, read by tests/credits-cover.test.ts. `closing` is the page after the last October visit, before the credits roll: one card at a time, the first line whose `if` holds.",
           "covers": {"files": [{"path": p, "line": l} for p, l in COVER], "libraries": LIBS},
           "closing": CLOSING, "sections": [{"title": t, "lines": s} for t, s in SECTIONS], "texts": texts}
    rows = [[y.strip() for y in x.split(" | ")] for x in AUDIT.strip().splitlines()]
    assert all(len(r) == 4 for r in rows), [r for r in rows if len(r) != 4]
    md = "# Credits audit (24 Dec 2026)\n\nBuilt by `narrative/tools/credits.py`. Every branch's license notes and shipped files were compared. Everything not listed here is CC0, public domain, CC BY, MIT, ISC, Apache-2.0, OFL or the GUST Font License, by the teams' own notes; 100STYLE, ACCAD, Quaternius and ICT-FaceKit were read again at the source on 24 Dec. This is not legal advice.\n\n| Whose | What | What is unclear or missing | What to do |\n|---|---|---|---|\n" + "\n".join("| " + " | ".join(r) + " |" for r in rows) + "\n"
    for f, s in ((C / "credits.json", json.dumps(doc, ensure_ascii=False, indent=2) + "\n"), (R / "narrative/CREDITS_AUDIT.md", md)):
        if check and (not f.exists() or f.read_text() != s): err.append(f"{f.name}: out of date")
        elif not check and not err: f.write_text(s)
    print(*err, sep="\n"); print(f"credits: {len(SECTIONS)} sections, {sum(len(s) for _, s in SECTIONS)} lines, {len(CLOSING)} closing cards, {len(rows)} audit rows; {len(err)} errors"); sys.exit(bool(err))
main()
