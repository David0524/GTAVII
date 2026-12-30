"""content/relationship_seeds.json: how each lead feels about everyone when a new game starts (N3 section 5).

Seed = the lead's own edge weight in content/cast; without one, the other character's edge weight to that lead. No entry
means 0. A new game copies `seeds` into the save's `relationships`; without them the loyalty branches can't be reached."""
import json
from pathlib import Path

C = Path(__file__).resolve().parents[2] / "content"


def build():
    cast = [c for f in ("leads", "principals", "secondary", "side") for c in json.loads((C / "cast" / f"{f}.json").read_text())]
    out = {}
    for lead in (c["id"] for c in cast if c["tier"] == "lead"):
        for c in cast:
            for e in c["edges"]:
                if e["to"] == lead and c["id"] != lead:
                    out.setdefault(f"{lead}/{c['id']}", e["weight"])
        for e in next(c for c in cast if c["id"] == lead)["edges"]:
            out[f"{lead}/{e['to']}"] = e["weight"]
    return dict(sorted((k, v) for k, v in out.items() if v))


if __name__ == "__main__":
    seeds = build()
    note = ("A new game copies `seeds` into the save's `relationships`. Values stay between -5 and 5. "
            "Generated from content/cast by narrative/tools/relationship_seeds.py.")
    (C / "relationship_seeds.json").write_text(json.dumps({"_note": note, "min": -5, "max": 5, "seeds": seeds}, indent=2) + "\n")
    print(len(seeds), "seeds")
