#!/usr/bin/env python3
"""No note to ourselves may reach the player's screen (oversight, 25 Dec). Looks through every field of content/ that the game can show.   --check"""
import json, re, sys
from pathlib import Path
C = Path(__file__).resolve().parents[2] / "content"
SHOW = {"text", "name", "label", "title", "head", "body", "sign", "small", "caption", "disabledText", "greeting", "greetings", "subtitle", "hint", "done", "board",
        "face", "line", "lines", "prompt", "description", "desc", "blurb", "menu", "items", "names", "display", "headline", "heading", "tip", "tips", "help", "keeper", "options", "captions", "summary", "tagline", "slogan"}
WORD = re.compile(r"\b(invented|placeholder|TODO:|tbd|fixme|parody|parodies|fictional|fictitious|made[- ]up brand|lorem|wip|narrative team|content rule|unlabell?ed|see N\d)\b", re.I)
ID = re.compile(r"\b(?:flag|item|char|npc|loc|biz|brand|mission|dlg|interior|vehicle_role)\.[a-z_0-9]+")
PAREN = re.compile(r"[(\[]([^)\]]*)[)\]]")
# "note" is on the screen in the notebook and beside an item; elsewhere it is ours
NOTE_FILES = ("ui/pocketbook.json", "items/")
# never shown: the design remark of a side job's reward, summaries for the teams, a face's description, a radio host's cast note
HIDDEN = re.compile(r"rewards\.text$|\.summary$|appearance\.|witness\.head$|\._note$|credits\.json|radio\.json .*dj\.name")
# brackets a person of 1974 would write or say, or a joke of ours that is meant to be read
FINE = re.compile(r"^\((Payphone|Radio|Phone|PATH|[“\"]Mr\. Baek[”\"]|THEY CAN'T|it won't help|again|HAIR|P\. \d+|I AM UP ANYWAY|LOOK FOR ME ON 11)\)$")
hits, par = [], []
def walk(o, key, f, path, shown):
    if isinstance(o, dict):
        for k, v in o.items(): walk(v, k, f, f"{path}.{k}", k in SHOW or k == "note" and f.startswith(NOTE_FILES))
    elif isinstance(o, list):
        for i, v in enumerate(o): walk(v, key, f, f"{path}[{i}]", shown)
    elif isinstance(o, str) and shown and not HIDDEN.search(f"{f} {path}"):
        if WORD.search(o) or ID.search(o) and " " in o: hits.append(f"{f} {path}: {o[:170]}")
        for m in PAREN.finditer(o):
            if not FINE.match(m[0]): par.append((m[1], f"{f} {path}: {o[:150]}"))
for p in sorted(C.rglob("*.json")):
    walk(json.loads(p.read_text()), "", str(p.relative_to(C)), "", False)
if par: print("\n".join(x[1] for x in par))
print("\n".join(hits)); print(f"notes on screen: {len(hits)} notes, {len(par)} brackets")
if "--check" in sys.argv: sys.exit(bool(hits or par))
