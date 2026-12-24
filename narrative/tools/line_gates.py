"""Branch-gated dialogue lines (23 Dec). The runtime reads a line's `if` ("flag.a && !flag.b"), not `requires`, so a line
with only `requires` always plays. Writes the matching `if` beside every all/none `requires`. content.py checks they agree."""
import json
from pathlib import Path


PAUSE = {"m07_revolver#l5": 1, "m32_call#l4e": 2}   # `pause`: seconds of silence after the line, only when no voice clip played (the clip has its own)


def expr(rq):
    """The `if` string for an all/none `requires`; None when `if` can't say it."""
    if set(rq) - {"all", "none"}:
        return None
    return " && ".join([*rq.get("all", []), *("!" + f for f in rq.get("none", []))])


if __name__ == "__main__":
    for f in sorted((Path(__file__).resolve().parents[2] / "content" / "dialogue").glob("*.json")):
        old = f.read_text()
        d = json.loads(old)
        for l in d["lines"]:
            if "requires" in l and expr(l["requires"]):
                l["if"] = expr(l["requires"])
            if f"{f.stem}#{l['id']}" in PAUSE:
                l["pause"] = PAUSE[f"{f.stem}#{l['id']}"]
        new = json.dumps(d, ensure_ascii=False, indent=2) + "\n"
        if new != old and any("requires" in l or "pause" in l for l in d["lines"]):
            f.write_text(new)
            print("gated", f.name)
