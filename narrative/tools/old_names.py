#!/usr/bin/env python3
"""tests/oldNames.json: every name given up after the name search, for tests/oldNames.test.ts. --check: up to date.
`whole`: an everyday word that counts only when it is a text of its own."""
import json, sys
from pathlib import Path
R = Path(__file__).resolve().parents[2]
OUT = R / "tests" / "oldNames.json"
EVERYDAY = {"chess", "boone", "small change", "wet paint", "two wheels", "the refill", "stitch", "ballpark", "snapshot", "marigold", "just fruit", "lockjaw", "elsewhere travel",
            "the standing room", "garden gate", "extra butter", "the b side", "well heeled", "the spare button", "just one more row", "jazz notes", "stargazer", "smirkers",
            "plain goods", "the long pour", "fire & rescue", "bellwether", "sunday pants"}


def main():
    N = [n for n in json.loads((R / "narrative" / "name_checks.json").read_text())["names"] if n.get("was")]
    L = [{"was": n["was"], "now": n["name"], "whole": n["was"].lower() in EVERYDAY} for n in N]
    lost = EVERYDAY - {x["was"].lower() for x in L}; assert not lost, lost
    s = json.dumps({"_note": "Built by narrative/tools/old_names.py", "names": L}, ensure_ascii=False, indent=1) + "\n"
    if "--check" in sys.argv: ok = OUT.exists() and OUT.read_text() == s; print(f"old names: {len(L)}{'' if ok else ', out of date'}"); sys.exit(not ok)
    OUT.write_text(s); print(f"old names: {len(L)}")


if __name__ == "__main__":
    main()
