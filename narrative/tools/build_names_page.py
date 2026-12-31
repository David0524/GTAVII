#!/usr/bin/env python3
"""Every invented business and product name on one page, for a lawyer to read before release -> narrative/NAMES_FOR_COUNSEL.md.
Built from content/brands.json and the sign packs, so it is never out of date. Rerun after adding a name."""
import json
from pathlib import Path
R = Path(__file__).resolve().parents[2]; C = R / "content"
J = lambda f: json.loads((C / f).read_text())
B = J("brands.json"); L = B["brands"]
par = [b for b in L if b["similarity"] is not None]; orig = [b for b in L if b["similarity"] is None]
notes = {n["id"]: n["note"] for n in B["trademarkCheck"]["registrationNotes"]}
FIRST = {  # narrative's own worry list: closest in look or sound, or in a trade whose owner is known to watch it
 "McGroan-Dull": "same rhythm and first three letters, same trade, on the real company's own former building; a live publisher",
 "Woolgather's": "same first four letters, same trade, on the real store's own corner",
 "Egress": "rhymes with the real name, same trade, on the real store's own corner",
 "Snorters": "starts and ends like the real name, same product", "Life Sentence": "same first word as the real name, same product",
 "Chock Full o' Nerves": "shares its first three words with the real name", "Hoarder & Hart Automat": "same rhythm, one half nearly the same",
 "Cola-Coma": "the real word reversed; a famous mark", "Pep-Up Cola": "same first syllable, same product", "Marlbrawl": "same first syllable; tobacco",
 "TV Glued": "same first word, same product", "Harlan-Davies Motor Co.": "same shape of name, same product", "Mercy's": "rhymes, on the real store's own corner",
 "Sanyawn": "same first four letters, same product", "Allegony Airlines": "sounds close, same trade", "Coppergroan": "same first word, same product",
 "Howard Yawnson's": "same first name and rhythm, same trade", "Mono": "half the real letters, same product; also a common word", "Johnny Loiter": "near the same first name, same product", "Castaway Convertibles": "same second word, same product",
 "The Gotham Tomes": "a live newspaper", "Choose Manhattan Bank": "shares 'Manhattan Bank' with the real name", "Confused Edison": "shares 'Edison'; a live utility",
 "New Yawk Life": "shares 'Life'; a live insurer", "Megapolitan Life": "shares 'politan Life'; a live insurer", "Trumpet Motorcycles": "same product, similar sound"}
CH = {}
for n in json.loads((R / "narrative" / "name_checks.json").read_text())["names"]: CH[n["name"].lower()] = n
MK = lambda s: s + {"clear": " ✓", "near": " ≈"}.get(CH.get(s.lower(), {}).get("verdict"), "")
import string
T = lambda s: string.capwords(s)  # str.title() breaks "Won't"
o = ["# Invented names, for a lawyer to read before release", "",
 "*Working list from the narrative team, not legal advice. \"Why it should be safe\" is our reasoning. **It does not replace a lawyer.** Our checks were quick web searches; nobody has searched the trademark registers.*", "",
 f"**Searched or not.** ✓ = one web search in the last days of 2026 (name, trade, New York) showed no real firm of that name. ≈ = searched, and a real firm comes close; see section 5. **No mark = not searched.** {len(CH)} names were searched. Without a mark are only plain words such as BAR or HOTEL, and real places. Every name was searched twice, the second time without New York; names that replaced an earlier one were searched once. A last test of 40 random names found no real firm. A clear web search is not proof: small or closed firms often don't show up.", "",
 f"**Our rules.** A joke name must be plainly a parody, must not contain a whole real mark, must not be a one-letter swap, and must use its own colors, lettering and slogan. When we found that an original name matched a real business, we changed it. **Read first:** the {len(FIRST)} rows marked ▲, then the real places at the end.", "",
 f"## 1. Parodies of real companies ({len(par)})", "", "Why these should be safe: each jokes on the real name in different words, does not contain it whole, and has its own artwork.", "", "| Our name | Plays on | Used for | What to look at |", "|---|---|---|---|"]
for b in sorted(par, key=lambda b: (b["name"] not in FIRST, b["name"])):
    risk = FIRST.get(b["name"]); n = notes.get(b["id"], "")
    o.append(f"| {'▲ ' if risk else ''}{MK(b['name'])} | {b['real']} | {b['category']} | {risk[0].upper() + risk[1:] + '. ' if risk else ''}{n} |".replace("  ", " "))
groups = {}
for b in orig: groups.setdefault("Newsstand magazines" if "magazine" in b["category"] else "Toys and games" if any(w in b["category"] for w in ("toy", "doll", "puzzle", "train", "game", "rocket", "hobby", "plush", "novelt")) else "Makers and products" if not any(i.startswith("biz.") for i in b["ids"]) else "Shops, hotels, theaters, firms", []).append(b["name"])
o += ["", f"## 2. Names made up from nothing ({len(orig)})", "", "None was written to refer to a real business. Why they should be safe: they are invented surnames or plain descriptive words. One can still match a real firm by chance, so each needs a register search. Good Hearth, True Confidences and Tele-Week are the nearest in feel to real magazine titles.", ""]
o += [f"- **{g}:** {', '.join(MK(x) for x in sorted(n)).rstrip('.')}." for g, n in groups.items()]
g, d, f, t = (J(f"signs_{x}.json") for x in ("garment", "deuce", "fifth", "tenderloin"))
nm = lambda xs: ", ".join(MK(y) for y in sorted({x.get("name") or T(x.get("sign")) for x in xs}))
sec = [("Garment District shops", g["shops"]), ("Fifth Avenue shops", f["shops"]), ("Shops from W 27th to W 33rd", t["shops"]), ("42nd Street shops", d["storefronts"]), ("42nd Street theaters", d["houses"])]
q = J("signs_times_square.json"); two = q["signs"] + q["northOf43rd"]
st = lambda *k: [{"name": T(x["text"][0])} for x in two if x["kind"] in k]
sec += [("Times Square shops and signs", st("blade", "painted wall", "second floor window", "shop front", "street front")), ("Times Square theaters", st("theater"))]
av = J("signs_avenues.json"); sec += [("Eighth and Ninth Avenue, W 23rd and Penn Station shops", av["shops"] + [{"name": T(av["cinema"]["name"])}])]
sec += [("New houses east of Broadway", [x for x in J("signs_east.json")["shops"] if x["sign"] != "CHOCK FULL O' NERVES"])]
sec += [("42nd Street and Eighth Avenue, small shops", J("signs_42nd.json")["shops"])]
sec += [("Chelsea, small shops", J("signs_chelsea.json")["shops"])]
tr = J("signs_trade.json")["shops"]; sec += [("Times Square adult houses, parlors and bars", tr)]
sec += [("Old painted wall signs", [{"name": T(z[0])} for w in J("signs_walls.json")["walls"] for z in w["stack"] if z[0] != "LOFTS · STORES"])]
tsf = [T(x["text"][0]) for x in two if x["kind"] in ("film", "film board")] + [T(" ".join(m)) for m in av["cinema"]["marquee"]] + [T(m) for x in tr for m in x.get("marquee", [])]
o += ["", f"## 3. Shop signs and films ({sum(len(x) for _, x in sec) + len(d['films']) + len(tsf)})", "", "Seen on storefronts only. Why they should be safe: made-up surnames, or jokes on a trade. The New Rotterdam, The Little Valor, The Equality and The Glee 42nd nod to four real theaters on the street. ▲ Food Unfair plays on the supermarket chain Food Fair: only two letters added, same trade; not searched, look at it before release. Checked in bulk against our own list of real marks, not one by one.", ""]
o += [f"- **{k} ({len(x)}):** {nm(x)}." for k, x in sec]
o += [f"- **Films ({len(d['films']) + len(tsf)}):** {', '.join(sorted([T(x['title']) for x in d['films']] + tsf))}."]
real = [l["name"] for l in J("landmarks.json")["landmarks"] if l["name"] == l["real"]]
o += ["", "## 4. Real names we kept on purpose", "", f"Buildings and places, kept as part of the 1974 street: {', '.join(real)}, and Hotel Commodore. Theaters and a hotel north of 43rd Street: {", ".join(x["name"] for x in q["realHouses"])} (DeMille and Helen Hayes are also names of real people; Shubert and Loew's are also companies, and the sign of the second reads only STATE). The shows on their marquees are invented: Big Tipper, Nephew!, Ducktail, Six in Two Rooms, Mind the Doors, The Silent Supper. **Please check these too:** some owners license their building's name or picture, the Empire State Building and Madison Square Garden above all.", ""]
o += ["## Painted faces", "", "Pictures made with ChatGPT from our own descriptions; the prompts ask for invented people who look like nobody, and none names a real person. **Please look at each for a chance likeness before release** (files in art/, release Images003):", "",
      "| Picture | Type of face |", "|---|---|"]
o += [f"| `{f}` | {t} |" for f, t in (("boards/board_badge", "Badge in His Boot: heavy, balding man of 55, black and white; a police film of the time comes to mind"), ("boards/board_tremont", "Mister Tremont: Black man of 45, mustache, long brown leather coat; the type of the early seventies' detective films"),
      ("boards/board_willa", "Willa Storm Collects: woman of 40, white trouser suit"), ("boards/board_zephyrtone", "singer of 40, red hair, green sequins, and three musicians"), ("boards/board_winceton", "sandy-haired man of 45 with a cigarette, on a smoking sign"),
      ("boards/board_elevators", "guitarist, face hidden by his hair; also the guitar's shape"), ("walls/wall_marlbrawl", "cowboy with a black eye, white letters on red: also look at how near the whole wall comes to the cigarette brand it makes fun of"),
      ("posters/poster_brass_fist", "karate fighter in white, dark hair"), ("posters/poster_hot_asphalt", "two men and a woman; also the orange coupe, no maker's name on it"), ("posters/poster_psychic", "The Astounding Lazlo: mind reader in a dinner jacket"), ("posters/poster_ice", "skaters, drawn as a cartoon"))] + [""]
near = [n for n in CH.values() if n["verdict"] == "near"]; was = [n for n in CH.values() if n.get("was")]
o += [f"## 5. What the web searches met", "", f"Every search with its result is in narrative/name_checks.json. **Kept, but a real firm comes close ({len(near)}):**", "", "| Our name | Real firm found | Link |", "|---|---|---|"]
o += [f"| {n['name']} | {n.get('found', '')} | {n.get('link', '')} |" for n in sorted(near, key=lambda n: n["name"])]
o += ["", f"**Renamed because the old name was real or too close ({len(was)}):**", "", "| Old name | New name | What the old one met |", "|---|---|---|"]
o += [f"| {n['was']} | {n['name']} | {n.get('found', '')} |" for n in was] + [""]
(R / "narrative" / "NAMES_FOR_COUNSEL.md").write_text("\n".join(o)); miss = set(FIRST) - {b["name"] for b in par}
print(f"names page: {len(par)} parodies, {len(orig)} originals, {sum(len(x) for _, x in sec)} signs, {len(d['films']) + len(tsf)} films; not found: {miss or 'none'}")
