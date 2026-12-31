#!/usr/bin/env python3
"""The next picture round, Images003: assets/prompts/IMAGES003.md (runbook and prompts) and images003.json. At most 45 on the page, what players see most comes first.
Eight painted boards for Times Square (exteriors 8), then the open rows of Images002 (narrative/tools/images002_rows.py), word for word.
The owner works from oversight's docs/IMAGES003_HANDOFF.md (claude/awesome-keller-i9tmmu, 31 Dec): these 45 and five more boards, numbers 9 to 13. The five are in
images003.json under the handoff's numbers; the page of 45 stays as it was handed out. LETTERS is what the game writes on the 13 boards.   --check"""
import json, re, sys
from pathlib import Path
import build_images002 as I2
OUT = I2.OUT; MAX = 45
BOARD = ("Create the artwork of a huge hand-painted outdoor billboard of 1974: a studio photograph enlarged with the brush by a master sign painter.",
         "Light and shade are modeled as in a photograph, but it is clearly paint: long visible brush strokes, slightly simplified shapes, soft edges. Every person is an invented adult well over 30, fully dressed, and looks like nobody: no actor, musician, politician or model, living or dead. Do not imitate any existing poster, record cover or advertisement.",
         "Freshly painted, full-strength color, evenly lit, with no wear, stains or fading. Flat front view of the artwork only, filling the whole frame edge to edge: no billboard frame, street, wall, lamps, cast shadows or perspective. Everything in it is invented: no real brand, logo, product, person or work. NO TEXT AT ALL: no letters, numbers or anything that reads as writing.")
ACC = ["no letters or numbers anywhere", "looks painted with a brush, not like a photograph and not like a flat cartoon", "any person is clearly an adult over 30, dressed, and doesn't look like anybody famous", "the quiet areas are really empty", "fills the frame; no billboard, street or frame around it", "clean and new, strong color"]
B = """
winceton | the Winceton sign, clothier's roof, W 44th St, 23 m high | 864x1536 | Head and shoulders of a man of about 45 against a near-black brown background: sandy hair graying at the sides, tired eyes, a plain blue work shirt. His mouth makes a small round O, as if to blow a smoke ring, but there is no smoke at all. He holds a cigarette in his raised right hand and looks slightly embarrassed. The top fifth and the bottom eighth are plain background.
bridge | "The Bridge That Left Town", Broadway from W 45th to 46th St, 57 m wide | 1536x512 | Dusk in orange, brown and river blue. A steel suspension bridge has got up and walks off to the right along a river on its own bent steel legs; small 1970s cars cling to its deck, tiny grown-ups wave from the car windows. Painted in earnest, like a disaster picture. The bridge is in the right half; the left 45 percent is only evening sky and water. Keep everything that matters away from the top and bottom edges, which will be trimmed.
gin | the Beefwaiter gin sign, clothier's roof, cut out along its edge | 1024x1365 | A clear, round-shouldered glass bottle with a tall neck and no label, tipped steeply, pours into a tall tumbler with three ice cubes. Painted glass with silver-gray highlights, on one plain flat mid-gray background, so that it can be cut out.
badge | "Badge in His Boot", the portrait at the W 45th St corner, 15 m high | 1024x1365 | Black and white only. A heavy, clean-shaven, balding man of about 55 in a work jacket sits on a locker-room bench and pulls on an old boot. He glances up at us, caught, and the rim of a plain metal shield shows at the top of the boot. Hard light from one side. The bottom sixth is plain black.
elevators | the Glass Elevators' record board, Seventh Ave & W 47th St, 20 m square | 1254x1254 | A rock guitarist of about 35 in a dark velvet shirt, bent low over an electric guitar of an invented shape. Long hair falls forward and hides the whole face. One amber light from behind, black background. The top eighth and the bottom eighth are plain black.
tremont | "Mister Tremont", 1501 Broadway, 15 m wide | 1536x768 | A Black man of about 45 stands on a tenement roof at sunset with the city behind him: a long brown leather coat over a shirt and tie, bareheaded, calm, a thick receipt book under his arm. No weapon. He stands in the right third; the left 55 percent is only sky and low rooftops.
willa | "Willa Storm Collects", the board and the posters by the doors | 1254x1254 | A woman of about 40 in a white trouser suit holds a telephone receiver out toward us like a verdict. Behind her large plain shapes in orange and purple. The top fifth is plain orange.
zephyrtone | the Zephyrtone color television board | 1365x1024 | A woman singer of about 40 in a sequined green dress stands at a microphone in a television studio, big studio lights behind her. The colors are a little too strong and lean toward orange, as on a badly tuned color set.
"""
# five more, only on oversight's handoff; the last column is the file name it asks for
B2 = """
big_tipper | "The Big Tipper", tall board in Times Square | 1024x1536 | From the upper right comes a man's hand in a white cotton glove, folds and seams in the cloth, black sleeve and white cuff. It has just let go of a plain silver coin, which falls toward an upturned black silk top hat at the foot of the picture. Blank green bank notes with no markings drift down. Deep red background with soft gold rays rising out of the hat. A band across the middle, a quarter of the height, is only plain red background. | ts_01_big_tipper.png
eleven_cousins | "Eleven Angry Cousins", wide board in Times Square | 1536x768 | After a wedding: a long table with a white cloth, a leaning cake, green bottles without labels, and in the middle a long blank strip of paper, the bill, that nobody looks at. Eleven grown cousins of 35 to 70 in party clothes, seen from behind or turned away, some with a hand raised in argument. Warm lamp from above. The top third is only plain dark red wallpaper. | ts_07_eleven_angry_cousins.png
ferry | "Ferry to Nowhere", tall board in Times Square | 1024x1280 | A disaster picture: an orange harbor ferry with lit windows climbs a dark green wave as high as the board, foam breaking over its bow, a red and orange evening sky, one plain cork life ring in the foreground. The top fifth is only sky and the bottom fifth is only dark water. | ts_08_ferry_to_nowhere.png
swell | "Swell", tall board in Times Square | 1024x1280 | A nostalgia musical set in 1934, silver and peach: a chorus line of adult male dancers from the knee down, black evening trousers with a satin stripe, spats and patent tap shoes on a polished stage. One shoe is missing and shows a red sock with a hole. Three soft spotlights. The upper half is only plain soft peach background. | ts_06_swell.png
jeans_ice_cream | two tall boards beside the Palace, cut apart by the game | 1254x1254 | Two motifs side by side on two plain grounds, divided exactly in the middle. Left half on faded yellow: a pair of blue jeans on a clothesline beside the same pair after the wash, now a third as long. Right half on cream: a waffle cone with four scoops in four colors, melting a little. Nothing crosses the middle line. | ts_10_jeans_and_ice_cream.png
"""
# what the game letters on each board, line by line, and where the picture leaves room. Checked by name search 24 and 31 Dec (name_checks.json)
LETTERS = {
 "winceton": ("top fifth; bottom eighth", "WINCETON / SOMEBODY HAD TO"),
 "bridge": ("left 45 percent", "THE BRIDGE / THAT LEFT TOWN / 5:15 P.M. EVERYONE WAS ON IT."),
 "gin": ("beside the bottle, on the board behind it", "BEEFWAITER GIN / DRY. NO, DRIER"),
 "badge": ("bottom sixth", "BADGE IN HIS BOOT / NOBODY AT THE STATION KNOWS HIM. GOOD."),
 "elevators": ("top eighth; bottom eighth", "THE GLASS ELEVATORS / TWO FLOORS DOWN / THE NEW LONG PLAYER"),
 "tremont": ("left 55 percent", "MISTER TREMONT / HE OWES NOBODY. HE'S COLLECTING."),
 "willa": ("top fifth", "WILLA STORM COLLECTS / THE BLOCK CALLED. SHE PICKED UP."),
 "zephyrtone": ("a plain band the game puts under the picture", "ZEPHYRTONE COLOR TV / MORE COLOR THAN THERE WAS"),
 "big_tipper": ("band across the middle, a quarter of the height", "BIG TIPPER / SHE LEAVES THEM TWENTY PER CENT"),
 "eleven_cousins": ("top third", "ELEVEN ANGRY COUSINS / THE WEDDING IS OVER. THE BILL IS NOT."),
 "ferry": ("top fifth; bottom fifth", "FERRY TO NOWHERE / FIVE HUNDRED ABOARD. ONE LIFEJACKET."),
 "swell": ("upper half", "SWELL, SWELL, SWELL / 1934. NOBODY EATS. EVERYBODY TAPS."),
 "jeans_ice_cream": ("on plain board above each half, after the cut", "HEAVY'S / BOUGHT LONG. / WASHED ONCE. / WORN SHORT. // HOWARD YAWNSON'S / ONE FLAVOR, MANY COLORS")}  # never 'shrink to fit': that is Levi Strauss's own mark
# the open rows of Images002: how often a player passes them, and who hangs them
OPEN = {"every bus and subway car": "card.mercys card.cola_coma card.fleetshoe card.choose_manhattan card.corn_crunchies card.zephyrtone card.pep_up card.del_vista",
        "big walls with a street address": "wall.marlbrawl wall.kallis wall.kodger wall.panamity wall.rhinegilt wall.ghoul wall.confused_edison",
        "pasted up all over": "poster.fight_blank poster.conserve poster.operators_meeting poster.rock poster.soul poster.ice poster.block_party poster.open_call poster.horses poster.psychic poster.circus",
        "42nd Street and the Velvet Moon": "poster.hot_asphalt poster.brass_fist poster.blood_moon poster.switchyard",
        "newsstands": "cover.counter_stool cover.gotham_nights cover.cornice cover.screen_whispers",
        "tables and counters": "menu.la_perla menu.diner_menu menu.royal_placemat"}


def build():
    E = []
    for r in (B.strip() + "\n" + B2.strip()).splitlines():
        i, use, px, look, *file = [x.strip() for x in r.split(" | ")]
        w, h = map(int, px.split("x"))
        E.append({"id": f"board.{i}", "file": file[0] if file else f"board_{i}.png", "kind": "board", "owner": "exteriors 8", "group": "Times Square's painted boards", "use": use, "ingest": f"art/boards/board_{i}", "size": px,
                  "usedBy": "docs/exteriors/TIMESSQ_BOARD_ART.md, the Times Square sign sheet", "text": None, "letterZone": LETTERS[i][0], "lettering": [[l.strip() for l in b.split(" / ")] for b in LETTERS[i][1].split(" // ")], "extra": bool(file),
                  "prompt": " ".join((BOARD[0], look, *BOARD[1:], f"Image size {w} by {h} pixels ({'square' if w == h else 'wide' if w > h else 'upright'}).")), "accept": ACC})
    old = {e["id"]: e for e in I2.build()}
    for g, ids in OPEN.items():
        for i in ids.split():
            e = dict(old[i]); assert not e["usedBy"], f"{i} was already made"
            e["group"] = g; e["usedBy"] = "src/vehicles/gen/busInterior.ts, card" if e["kind"] == "card" else f"{e['owner']}: {e['use']}"; E.append(e)
    for n, e in enumerate(E, 1): e["n"] = n
    return [{"n": e["n"], **{k: v for k, v in e.items() if k != "n"}} for e in E]


def page(E):
    E = [{**e, "n": n} for n, e in enumerate((e for e in E if not e.get("extra")), 1)]
    run = I2.RUN.format(n=len(E)).replace("Images002", "Images003").replace("images002", "images003")
    extra = ("**Order.** The most visible pictures come first, so stopping early is fine. Entries 1 to 8 carry no lettering at all: the game writes on them. "
             "They should look painted with a brush, so don't reject visible strokes.\n\n")
    a = "**When you can't go on.**"; assert run.count(a) == 1
    L = [run.replace(a, extra + a)]; g = None
    for e in E:
        if e["group"] != g: g = e["group"]; L += [f"## {g[0].upper() + g[1:]}", ""]
        L += [f"### {e['n']}. {e['id']}", f"- **file:** `{e['file']}`", f"- **size:** {e['size'].replace('x', ' × ')}", f"- **seen:** {e['use']}",
              f"- **text:** {'`' + e['text'] + '`' if e['text'] else 'none'}", "- **accept:** " + "; ".join(e["accept"]), "- **prompt:**", "", "```text", e["prompt"], "```", ""]
    return "\n".join(L)


E = build(); bad = []
if (n45 := sum(not e.get("extra") for e in E)) > MAX: bad.append(f"{n45} entries, at most {MAX}")
if len({e["file"] for e in E}) != len(E): bad.append("a file name twice")
for e in E:
    w, h = map(int, e["size"].split("x"))
    if max(w / h, h / w) > 3.01: bad.append(f"{e['id']}: wider than 3:1")
    if re.search(r"\b(child|children|kid|kids|boy|girl|girls|soot|muted|weathered)\b", e["prompt"].replace(I2.STYLE, ""), re.I): bad.append(f"{e['id']}: word")
if "DONE" in page(E) or "Images002" in page(E): bad.append("the page carries something of the last round")
# Where each finished picture hangs, as the teams answered (25 Dec). Written to images003.json only: the handed-out page never changes.
_W = "public/textures/exteriors/signs/wallads.png, slot "; _N = "newsstand sheet papers.png (cells from 0, eight across), slot "
PLACE = {f"wall.{k}": f"{_W}{n}; {w}" for k, n, w in [("marlbrawl", 13, "W 35th St"), ("kallis", 14, "east wall of 144-154 W 30th St (game house 1348), 39 to 45 m up, facing the Varelas loft's door (exteriors 3)"), ("kodger", 15, "W 30th St between Broadway and Sixth, west wall of game house 365, 19 to 43 m up (exteriors 3)"), ("panamity", 16, "east side of 330 W 34th St, toward W 33rd, 46 to 55 m up (exteriors 2)"), ("rhinegilt", 17, "west wall of 207 W 28th St (game house 2528), by W 29th, 0 to 22 m up (exteriors 3)"), ("ghoul", 18, "W 41st St"), ("confused_edison", 19, "W 28th St between Seventh and Eighth, west wall of game house 4059, 22 to 50 m up, until engine 9.4.7 removes that house (exteriors 3)")]}
PLACE |= {f"poster.{k}": f"{_W}{n}; pasted in rows on hoardings and empty shops" for n, k in enumerate("operators_meeting rock soul ice block_party open_call horses psychic circus fight_blank".split(), 7)}
PLACE |= {f"cover.{k}": f"{_N}{n}" for k, n in [("counter_stool", 8), ("gotham_nights", 0), ("cornice", 11), ("screen_whispers", 9)]}
PLACE |= {"menu.la_perla": "La Perla de Cantón, 288 Eighth Ave, on the open counter", "menu.royal_placemat": "interior.royal_cafeteria, under the plates", "menu.diner_menu": "Penny Lantern Diner, 400-402 W 23rd St, inside the window beside the door; front not built yet"}
PLACE |= {f"poster.{k}": f"public/textures/exteriors/signs/posters42.png column {n}, 1024x1536; frames at the doors of the {t}, W 42nd St (exteriors 4)" for n, (k, t) in enumerate([("hot_asphalt", "Ballyhoo"), ("switchyard", "Ballyhoo"), ("brass_fist", "Madrigal"), ("blood_moon", "Daphne")])}
assert set(PLACE) <= {e["id"] for e in E}, set(PLACE) - {e["id"] for e in E}
for e in E: e["usedBy"] = PLACE.get(e["id"], e["usedBy"])
js = json.dumps({"_note": "Built by narrative/tools/build_images003.py. Release: Images003.", "entries": E}, ensure_ascii=False, indent=1) + "\n"
for p, t in ((OUT / "IMAGES003.md", page(E)), (OUT / "images003.json", js)):
    if "--check" in sys.argv: bad += [] if p.exists() and p.read_text() == t else [f"{p.name} is out of date"]
    elif not bad: p.write_text(t)
print(*bad, sep="\n"); left = [e["id"] for e in I2.build() if not e["usedBy"] and e["id"] not in {x["id"] for x in E}]
print(f"images003: {len(E)} pictures; {len(left)} open rows wait for a later round: {' '.join(left)}; {len(bad)} faults"); sys.exit(bool(bad))
