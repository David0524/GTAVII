#!/usr/bin/env python3
"""The Images002 picture batch: assets/prompts/IMAGES002.md (runbook + prompts) and images002.json (same, machine-readable).
Edit here, then rerun. --check: the files on disk are up to date and every entry keeps the rules.
Rules: flat artwork only; no photographs, real people, real brands or children; printed as new (the game adds the wear); full color.
Rows are in running order: what the player sees most comes first. Row: id | where it's seen | px | text (" / " = new line, "-" = none) | picture"""
import json, re, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "assets" / "prompts"
STYLE = ("Flat printed artwork only, seen straight on, filling the whole frame edge to edge. Even, neutral, bright light. "
         "Printed as new: clean, crisp, full-strength color, with no wear, stains, creases, yellowing or fading. "
         "Not a photograph of an object: no mockup, table, wall, hands, shadows or perspective. "
         "American commercial design of the early 1970s. Everything in it is invented: no real brand, logo, person or work.")
KINDS = {
 "wall": ("Create the artwork of a painted wall advertisement, as a sign painter's finished design: huge, simple lettering readable from far away.",
          "The background is one single flat color that appears nowhere in the lettering or the picture. No bricks and no wall.",
          ["background one flat color, not used in the lettering", "no brick or wall texture"]),
 "ghost": ("Create the artwork of a painted wall advertisement from about 1900 to 1930, as a sign painter's finished design, in one or two colors, with lettering of that time.",
           "Paint it fresh, not faded. The background is one single flat color that appears nowhere in the lettering. No bricks and no wall.",
           ["background one flat color, not used in the lettering", "looks freshly painted", "no brick or wall texture"]),
 "gold": ("Create gold-leaf lettering for an upstairs loft window, as a sign painter of the 1930s would letter it: flat gold with a thin black shadow line.",
          "The background is one single flat mid-green, with no glass and no reflections.",
          ["background one flat green", "gold letters with a thin black shadow"]),
 "poster": ("Create a printed street poster.", "Any people are drawn or painted adults with invented faces. Large title, thick simple lines; it must stay readable when shrunk to 200 pixels wide.", ["drawn or printed look, not a photograph", "any people are clearly adults"]),
 "cover": ("Create the front cover of an invented American magazine, summer 1974, with a bold masthead across the top and one illustrated picture.",
           "The picture is a painted or drawn illustration with thick, simple shapes. The masthead must stay readable when the cover is shrunk to 250 pixels wide. No bar code.", ["masthead first and largest", "illustration, not a photograph", "no bar code"]),
 "front": ("Create the upper half of an invented New York newspaper's front page, folded once, summer 1974: black ink on clean off-white newsprint.",
           "The headline must stay readable when the page is shrunk to 250 pixels wide. The columns of small type are only thin gray horizontal bars, never letters. The picture is a pen drawing; no people in it.", ["headline largest", "columns are plain gray bars, no small lettering", "drawing, not a photograph", "no people"]),
 "card": ("Create a printed advertising card for the side of a bus or the inside of a subway car, long and low.", "", ["readable at a glance"]),
 "sleeve": ("Create the front of an LP record sleeve, square.", "", ["no real record label or artist"]),
 "label": ("Create the flat, unrolled front of a product label.", "", ["the label fills the frame; no bottle, can or box around it"]),
 "menu": ("Create a printed restaurant menu page or eating-house paper.", "", ["every price and dish spelled exactly"]),
 "gore": ("Create one triangular panel of a street cart's umbrella, laid flat: a tall narrow triangle with its point at the top center and its wide edge along the bottom of the frame.",
          "The area outside the triangle is plain black. The lettering sits in the lower third, inside the triangle.", ["point at the top center, wide edge along the bottom", "outside the triangle plain black"]),
 "cart": ("Create the flat painted side panel of a street food cart.", "Keep the lettering clear of the left and right edges.", ["lettering clear of the edges"]),
 "tile": ("Create a wallpaper pattern as a repeating tile: the left edge continues into the right edge and the top into the bottom.", "", ["pattern repeats at the edges", "even all over, no single center"]),
}
ROWS = {}
def rows(kind, owner, folder, text): ROWS.setdefault("all", []).extend((kind, owner, folder, r) for r in text.strip().splitlines())


exec((Path(__file__).with_name("images002_rows.py")).read_text())


def used_by(eid):
    """The exact place in the game where its owner will hang it, or None: such entries wait and don't go on the page."""
    return next((v for k, v in USED.items() if eid == k or (k.endswith("*") and eid.startswith(k[:-1]))), None)


def build():
    E = []
    for n, (kind, owner, folder, r) in enumerate(ROWS["all"], 1):
        f = [x.strip() for x in r.split(" | ")]
        assert len(f) == 5, r
        i, use, px, text, look = f
        w, h = (int(x) for x in px.split("x"))
        lead, extra, acc = KINDS[kind]
        text = None if text == "-" else text
        t = (f'EXACT TEXT, one line for each part between the slashes, without the slashes: "{text}". Spell it exactly and add no other words, letters or numbers anywhere.'
             if text else "NO TEXT AT ALL: no letters, numbers or anything that reads as writing.")
        shape = "square" if w == h else f"{'wide' if w > h else 'upright'}, {w}:{h}" if False else f"{w} by {h} pixels ({'square' if w == h else 'wide' if w > h else 'upright'})"
        E.append({"n": n, "id": f"{kind}.{i}", "file": f"{kind}_{i}.png", "kind": kind, "owner": owner, "use": use, "ingest": f"{folder}/{kind}_{i}",
                  "size": px, "usedBy": used_by(f"{kind}.{i}"), "text": text, "prompt": " ".join(x for x in (lead, look, extra, t, STYLE, f"Image size {shape}.") if x),
                  "done": "release Images002" if used_by(f"{kind}.{i}") else None, "accept": (["every letter, number and accent matches the text; nothing added"] if text else ["no letters or numbers anywhere"]) + acc + ["flat, straight on, fills the frame", "clean and new, strong color", "no real brand, no real person, no child"]})
    return E


RUN = """# Images002: {n} pictures

> Built by `narrative/tools/build_images002.py`. Don't edit by hand. The same list for programs: `assets/prompts/images002.json`.

## What to do (for Claude in Chrome, working in ChatGPT)

You are making {n} flat pictures for a computer game set in New York in 1974, one after another, and then putting them in one GitHub release. This page is all you need.

**Before you start.** Two sites must be signed in: https://chatgpt.com with image generation, and https://github.com with the right to make releases in the repository this page is in. If one isn't, stop and ask the person at the computer. Never type a password.

**For each entry, from 1 to {n}:**

1. Paste the entry's **prompt** into ChatGPT as the whole message. Don't change or combine prompts. One prompt per message. Start a new chat every 10 entries.
2. Look at the picture at full size and check it against **accept**. Compare the lettering with **text** letter by letter; the slashes there only mark new lines.
3. If something is wrong, send: `Make it again. Follow the prompt exactly: <what is wrong>.` At most 2 more tries. After that, skip the entry and write it down as failed.
4. If it's right, download it and give it exactly the name in **file**. The pixel size may differ a little; the shape should match.

**When you can't go on.** If ChatGPT says you've reached a limit, stop there, upload what you have (below) and note the next number. You can go on later from that number. If it refuses a prompt, don't argue or reword: skip it and write it down.

**Uploading.** On the repository's GitHub page choose Releases, then "Draft a new release". Make a new tag named `Images002` and use the same title. Attach the picture files, either one by one or as zip files of up to 50 pictures. In the description write one line for each entry that failed or was skipped: `number, id, why`. If you stopped early, also write "Stopped before number …". Then publish it. If the release Images002 already exists, edit it and add the new files. Change nothing else in the repository.

**Report back:** how many pictures are done, which failed, and the number to go on from if you stopped early.

## Entries
"""

DONE = "> **DONE: all {n} are in the release Images002 (25 December). Nothing on this page is left to make. The next round is `IMAGES003.md`.**\n>\n"


def md(E):
    E = [e for e in E if e["usedBy"]]
    for n, e in enumerate(E, 1): e["n"] = n
    L = [RUN.format(n=len(E)).replace("\n> Built by", "\n" + DONE.format(n=len(E)) + "> Built by", 1)]
    for e in E:
        L += [f"### {e['n']}. {e['id']}", f"- **file:** `{e['file']}`", f"- **size:** {e['size'].replace('x', ' × ')}", f"- **seen:** {e['use']}", f"- **used by:** {e['usedBy']}",
              f"- **text:** {'`' + e['text'] + '`' if e['text'] else 'none'}", "- **accept:** " + "; ".join(e["accept"]), "- **prompt:**", "", "```text", e["prompt"], "```", ""]
    return "\n".join(L)


def faults(E):
    out, seen = [], set()
    for e in E:
        w, h = (int(x) for x in e["size"].split("x"))
        if e["file"] in seen: out.append(f"{e['id']}: file name twice")
        seen.add(e["file"])
        if not re.fullmatch(r"[a-z0-9_]+\.png", e["file"]): out.append(f"{e['id']}: bad file name")
        if max(w / h, h / w) > 3.01: out.append(f"{e['id']}: wider than 3:1, ChatGPT can't make it")
        if re.search(r"soot|muted|faded 1970|weathered", e["prompt"], re.I): out.append(f"{e['id']}: old dull-color wording")
        for p in re.findall(r"5-\d{4}", e["text"] or ""):
            if not "5-0100" <= p <= "5-0199": out.append(f"{e['id']}: phone {p}")
        if re.search(r"\b(child|children|kid|kids|boy|girl)\b", (e["text"] or "") + e["prompt"].replace(STYLE, ""), re.I): out.append(f"{e['id']}: child word")
    for k in USED:
        if not any(e["usedBy"] == USED[k] for e in E): out.append(f"USED row without a picture: {k}")
    if sum(bool(e["usedBy"]) for e in E) > 105: out.append("more than about 100 entries")
    return out


if __name__ == "__main__":
    E = build()
    page = md(E)
    for e in E:
        if not e["usedBy"]: e["n"] = None
    js = json.dumps({"_note": "Built by narrative/tools/build_images002.py. Release: Images002.", "entries": E}, ensure_ascii=False, indent=1) + "\n"
    bad = faults(E)
    for p, t in ((OUT / "IMAGES002.md", page), (OUT / "images002.json", js)):
        if "--check" in sys.argv:
            if not p.exists() or p.read_text() != t: bad.append(f"{p.name} is out of date")
        else: p.write_text(t)
    print("\n".join(bad)); print(sum(bool(e["usedBy"]) for e in E), "on the page,", sum(not e["usedBy"] for e in E), "waiting for a place;", len(bad), "faults")
    sys.exit(bool(bad))
