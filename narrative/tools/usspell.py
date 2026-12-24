#!/usr/bin/env python3
"""US-spelling lint for every player-facing string (oversight, 3 Dec: "In 1974 Manhattan it's theater, color and tire
everywhere the player can read it").

  python3 narrative/tools/usspell.py          # list hits, exit 1 on any
  python3 narrative/tools/usspell.py --fix    # rewrite hits in content JSON in place (generator sources: fix by hand)

Player-facing = string values under these keys anywhere in content/ (dialogue, barks, items, missions, side specs,
signs, newspapers, street text, loading tips, collectibles, brands, landmarks, UI) plus the prompt queue's exact
text (assets/prompts/sources/*.json "text" and the EXACT TEXT inside "prompt"). Scene directions ("context",
"note", "art", "wardrobe" and so on) are writer-facing and are not checked. content/radio.json is frozen and only reported.

WORDS is the shared list: UI, interiors and gameplay lint their HUD and menu strings with the same pairs."""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
C = ROOT / "content"
# British -> US. Whole words, case kept. Stems cover plurals and verb forms.
WORDS = {
    "theatre": "theater", "theatres": "theaters", "centre": "center", "centres": "centers", "metre": "meter", "metres": "meters",
    "litre": "liter", "litres": "liters", "fibre": "fiber", "calibre": "caliber", "sombre": "somber", "spectre": "specter",
    "colour": "color", "colours": "colors", "coloured": "colored", "favour": "favor", "favours": "favors", "favourite": "favorite",
    "favourites": "favorites", "honour": "honor", "honours": "honors", "honoured": "honored", "neighbour": "neighbor",
    "neighbours": "neighbors", "neighbourhood": "neighborhood", "neighbourhoods": "neighborhoods", "labour": "labor",
    "humour": "humor", "rumour": "rumor", "rumours": "rumors", "harbour": "harbor", "armour": "armor", "behaviour": "behavior",
    "flavour": "flavor", "flavours": "flavors", "odour": "odor", "parlour": "parlor", "vapour": "vapor", "valour": "valor",
    "endeavour": "endeavor", "saviour": "savior", "splendour": "splendor", "tumour": "tumor", "vigour": "vigor",
    "tyre": "tire", "tyres": "tires", "kerb": "curb", "kerbs": "curbs", "grey": "gray", "greys": "grays", "cheque": "check",
    "cheques": "checks", "jewellery": "jewelry", "jeweller": "jeweler", "jewellers": "jewelers", "pyjamas": "pajamas",
    "mould": "mold", "plough": "plow", "aluminium": "aluminum", "storey": "story", "storeys": "stories", "gaol": "jail",
    "defence": "defense", "offence": "offense", "licence": "license", "pretence": "pretense", "practise": "practice",
    "programme": "program", "catalogue": "catalog", "dialogue": "dialog", "travelled": "traveled", "travelling": "traveling",
    "traveller": "traveler", "cancelled": "canceled", "cancelling": "canceling", "labelled": "labeled", "modelled": "modeled",
    "signalled": "signaled", "levelled": "leveled", "fuelled": "fueled", "dialled": "dialed", "counsellor": "counselor",
    "jewelled": "jeweled", "marvellous": "marvelous", "woollen": "woolen", "apologise": "apologize", "apologised": "apologized",
    "realise": "realize", "realised": "realized", "recognise": "recognize", "recognised": "recognized", "organise": "organize",
    "organised": "organized", "organisation": "organization", "criticise": "criticize", "memorise": "memorize",
    "sympathise": "sympathize", "authorise": "authorize", "authorised": "authorized", "analyse": "analyze", "paralysed": "paralyzed",
    "whilst": "while", "amongst": "among", "lorry": "truck", "petrol": "gas",
    "arse": "ass",
}
# "dialogue" is the word in our own field names and docs; as player-facing text it is fine either way, so allow it.
ALLOW = {"dialogue"}
KEYS = {"text", "name", "title", "line", "lines", "livery", "joke", "tip", "tips", "label", "hiding", "short", "sign", "signs",
        "headline", "headlines", "subhead", "caption", "body", "copy", "slogan", "reward", "subtitle", "subtitles", "choices", "items",
        "menu", "item", "seller", "what", "posterLine", "greeting", "wallSign", "storefront", "window", "second", "keys", "pad", "touch", "hint", "hints", "toast", "objective", "lineText"}
SKIP_FILES = {"radio.json"}
# A British word followed by "St"/"Street" is a real street name (Centre Street, home of the criminal court): allowed.
RX = re.compile(r"\b(" + "|".join(sorted((w for w in WORDS if w not in ALLOW), key=len, reverse=True)) + r")\b(?!\.?\s+(?:st\b|street\b))", re.I)


def us(word):
    rep = WORDS[word.lower()]
    return rep.capitalize() if word[0].isupper() else rep


def fix_str(s):
    return RX.sub(lambda m: us(m.group(0)), s)


def walk(x, key=None, path=""):
    """Yield (path, string) for player-facing strings."""
    if isinstance(x, dict):
        for k, v in x.items():
            yield from walk(v, k, f"{path}.{k}")
    elif isinstance(x, list):
        for i, v in enumerate(x):
            yield from walk(v, key, f"{path}[{i}]")
    elif isinstance(x, str) and key in KEYS:
        yield path, x


def fix_tree(x, key=None):
    if isinstance(x, dict):
        return {k: fix_tree(v, k) for k, v in x.items()}
    if isinstance(x, list):
        return [fix_tree(v, key) for v in x]
    if isinstance(x, str) and key in KEYS:
        return fix_str(x)
    return x


def prompt_hits():
    for f in sorted((ROOT / "assets" / "prompts" / "sources").glob("*.json")):
        for e in json.loads(f.read_text()):
            for s in [e.get("text", "")] + re.findall(r'EXACT TEXT:(.*?)Render these', e.get("prompt", "")):
                for m in RX.finditer(s or ""):
                    yield f"{f.relative_to(ROOT)} {e.get('id')}", m.group(0), s


def run(fix=False):
    hits = []
    for f in sorted(C.rglob("*.json")):
        try:
            d = json.loads(f.read_text())
        except Exception:
            continue
        found = [(p, m.group(0), s) for p, s in walk(d) for m in RX.finditer(s)]
        for p, w, s in found:
            hits.append((f"{f.relative_to(ROOT)}{p}", w, s, f.name in SKIP_FILES))
        if fix and found and f.name not in SKIP_FILES:
            f.write_text(json.dumps(fix_tree(d), ensure_ascii=False, indent=2) + "\n")
    hits += [(w, word, s, False) for w, word, s in prompt_hits()]
    return hits


def main():
    hits = run("--fix" in sys.argv)
    real = [h for h in hits if not h[3]]
    for where, w, s, frozen in hits:
        print(("FROZEN" if frozen else "SPELL ") + f" {where}: '{w}' -> '{us(w)}' | {s[:80]}")
    print(f"US spelling: {len(real)} hits" + (f" (+{len(hits) - len(real)} in frozen radio.json)" if len(hits) > len(real) else ""))
    if real and "--fix" not in sys.argv:
        sys.exit(1)


if __name__ == "__main__":
    main()
