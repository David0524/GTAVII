#!/usr/bin/env python3
"""Orders every invented name by how much a player meets it -> prints rank, score, name, trade, where.   rank_names.py [count]
Spoken or read in a mission counts most, then a brand or story shop, then a sign on a main avenue, then side streets, old painted walls, films."""
import json, re, string, sys
from pathlib import Path
C = Path(__file__).resolve().parents[2] / "content"; J = lambda f: json.loads((C / f).read_text())
norm = lambda s: re.sub(r"\s+", " ", re.sub(r"[^a-z0-9&' ]", " ", s.lower().replace("’", "'"))).strip()
def text(o):
    if isinstance(o, str): yield o
    elif isinstance(o, dict):
        for k, v in o.items():
            if not k.startswith("_") and k not in ("id", "note", "notes"): yield from text(v)
    elif isinstance(o, list):
        for v in o: yield from text(v)
def corpus(*globs):
    return " | ".join(norm(t) for g in globs for f in sorted(C.glob(g)) for t in text(json.loads(f.read_text())))
SPOKEN = corpus("dialogue/*.json", "barks/*.json", "radio.json", "cutscenes/*.json"); MISSION = corpus("missions/*.json", "side/*.json"); READ = corpus("items/*.json", "ui/*.json", "newspapers.json", "places.json", "interiors.json")
N = {}
def add(name, trade, where, base):
    k = norm(name)
    if len(k) < 3: return
    if k not in N or base > N[k][3]: N[k] = (name, trade or "", where or "", base)
def rows(o, base, src):
    if isinstance(o, dict):
        n = o.get("name") if isinstance(o.get("name"), str) else o.get("sign") if isinstance(o.get("sign"), str) else None
        t = next((o[k] for k in ("trade", "category", "small", "sells", "kind", "type") if isinstance(o.get(k), str)), "")
        w = next((o[k] for k in ("address", "at", "street", "block", "where") if isinstance(o.get(k), str)), "")
        if n: add(n.split(" · ")[0], t or " ".join(n.split(" · ")[1:]), w, base + (8 if re.search(r"Seventh|Eighth|Broadway|7th|8th|34th|42nd|Fifth", w) else 0))
        for k, v in o.items():
            if not k.startswith("_"): rows(v, base, src)
    elif isinstance(o, list):
        for v in o: rows(v, base, src)
for b in J("brands.json")["brands"]: add(b["name"], b["category"], "brand" + (f", parody of {b['real']}" if b.get("real") and b["similarity"] is not None else ""), 26)
for b in J("businesses.json").get("businesses", []): add(b["name"], b.get("type") or b.get("kind") or "", b.get("address", "") if isinstance(b.get("address"), str) else "", 24)
for f, base in (("deuce", 16), ("times_square", 14), ("garment", 10), ("tenderloin", 10), ("avenues", 10), ("fifth", 8), ("east", 6), ("42nd", 6), ("chelsea", 6), ("trade", 6)): rows(J(f"signs_{f}.json"), base, f)
for x in J("signs_times_square.json")["signs"] + J("signs_times_square.json")["northOf43rd"]:
    if isinstance(x.get("text"), list) and x["text"]: add(string.capwords(x["text"][0]), " ".join(x["text"][1:2]) or x["kind"], "Times Square", 2 if "film" in x["kind"] else 18)
# plain descriptions and trade words: nothing to search. "stage": real theaters kept on purpose
GENERIC = re.compile(r"newsstand|token booth|concession|drugstore$|cigar counter|coffee shop$|lobby bar|^(bar|hotel|pianos|keys|booth|bijou|billiards|wigs|dancing|steaks|chops|drugs|cold drinks|gents' hats|furnished rooms|palace|lunch|dancers wanted.*)$", re.I)
SMALL = re.compile(r"magazine|toy firm")  # seen at postage-stamp size: a cover on a rack, a line on a directory
for x in J("signs_deuce.json")["films"]: add(string.capwords(x["title"]), "movie title", "films", 5)
for x in J("signs_avenues.json")["cinema"]["marquee"]: add(string.capwords(" ".join(x)), "movie title", "films", 5)
for x in J("signs_trade.json")["shops"]:
    for m in x.get("marquee", []): add(string.capwords(m if isinstance(m, str) else " ".join(m)), "movie title", "films", 5)
for w in J("signs_walls.json")["walls"]:
    for z in w["stack"]:
        if z[0] != "LOFTS · STORES": add(string.capwords(z[0]), " ".join(z[1:2]), "old painted wall, " + w["address"], 4)
def score(k, base):
    c = lambda t: len(re.findall(r"(?<![a-z0-9])" + re.escape(k) + r"(?![a-z0-9])", t)); s, m, r = c(SPOKEN), c(MISSION), c(READ)
    one = " " not in k  # a single common word is found everywhere by accident
    return base + min(s, 3 if one else 12) * 4 + min(m, 3 if one else 10) * 4 + min(r, 5), s, m, r
out = sorted(((*score(k, v[3] - (10 if SMALL.search(v[1]) else 0)), v) for k, v in N.items() if not GENERIC.search(v[0]) and v[1] != "stage"), key=lambda x: (-x[0], x[4][0]))
if __name__ == "__main__":
    for i, (sc, s, m, r, v) in enumerate(out[:int(sys.argv[1]) if len(sys.argv) > 1 else None], 1): print(f"{i}\t{sc}\ts{s} m{m} r{r}\t{v[0]}\t{v[1][:60]}\t{v[2][:70]}")
