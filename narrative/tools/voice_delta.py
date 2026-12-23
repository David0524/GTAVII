#!/usr/bin/env python3
"""narrative/VOICE_DELTA.json: the one list of spoken lines to voice, and lines to drop, since a base commit.
Run with a new base commit when audio has caught up: python3 narrative/tools/voice_delta.py [base]"""
import json
import re
import subprocess
import sys
from pathlib import Path

R = Path(__file__).resolve().parents[2]
P = R / "narrative" / "VOICE_DELTA.json"
git = lambda *a: subprocess.run(["git", "-C", str(R), *a], capture_output=True, text=True)


LEADS = {"teddy": "char.teddy_arce", "delphine": "char.delphine_moore", "nick": "char.nick_varelas"}   # a lead's own line in a crowd pool


def pull(d):
    """{(speaker, text): line} for every spoken line in a file, whichever of the three shapes it uses."""
    out = {}

    def walk(x, at):
        if isinstance(x, dict):
            who = x.get("speaker") or x.get("who") or d.get("speaker")
            if not who and x.get("context") and d.get("id", "").startswith("barks."):   # a pool speaks for its archetype; shop roles for themselves
                pool = d["id"][6:]
                who = LEADS.get(x["context"]) or ("npc.occupant." + x["context"].split(".")[0] if pool == "shops" else f"npc.{pool}")
            if not who and "patter" in at and "patter" not in x:
                who = "dj." + x.get("station", at.split("#")[1].split(".patter")[0].removeprefix("radio."))
            if isinstance(x.get("text"), str) and isinstance(who, str):
                out[who, x["text"]] = {"id": x.get("id") or at, "at": at, "context": x.get("context"), "emotion": x.get("emotion")}
            for k, v in x.items():
                walk(v, f"{at}.{k}" if at else k)
        elif isinstance(x, list):
            for i, v in enumerate(x):
                walk(v, f"{at}[{i}]" if not (at == "stations" and isinstance(v, dict)) else f"stations#{v['id']}")
    walk(d, "")
    return out


ORDER = ["M1 to M9", "fail and retry lines", "the endings, M29 to M32", "M10 to M28", "side pieces and calls", "shops", "crowd"]


def priority(f):
    m = re.search(r"/m(\d\d)_", f)
    if m:
        n = int(m[1])
        return 1 if n <= 9 else 3 if n >= 29 else 4
    return 2 if f.endswith("fails.json") else 5 if "/dialogue/" in f else 6 if f.endswith("shops.json") else 7


def main():
    base = sys.argv[1] if len(sys.argv) > 1 else json.loads(P.read_text())["base"]
    paths = ["content/dialogue", "content/barks", "content/fails.json", "content/radio.json"]
    files = set(git("diff", "--name-only", base, "--", *paths).stdout.split()) | set(git("ls-files", "-o", "--exclude-standard", "--", *paths).stdout.split())
    say, drop = [], []
    for f in sorted(files):
        old = git("show", f"{base}:{f}")
        a = pull(json.loads(old.stdout)) if old.returncode == 0 else {}
        b = pull(json.loads((R / f).read_text())) if (R / f).exists() else {}
        say += [{"file": f, **{k: v for k, v in b[x].items() if v and not (k == "at" and v == b[x]["id"])}, "speaker": x[0], "text": x[1]} for x in b if x not in a]
        drop += [{"file": f, "id": a[x]["id"], "speaker": x[0], "text": x[1]} for x in a if x not in b]
    N = json.loads((R / "narrative" / "voice_notes.json").read_text())
    pace = {e: float(v) for v, es in N["pace"].items() for e in es}
    used = set()
    for r in say:
        k = f"{Path(r['file']).stem}#{r['id']}"
        r["priority"] = priority(r["file"])
        if r.get("emotion") in pace:
            r["pace"] = pace[r["emotion"]]
        if k in N["notes"]:
            r["note"] = N["notes"][k]
            used.add(k)
    say.sort(key=lambda r: r["priority"])   # stable: script order holds inside each group
    print("notes for lines not in the list:", sorted(set(N["notes"]) - used) or "none")
    print({ORDER[p - 1]: sum(r["priority"] == p for r in say) for p in range(1, 8)})
    P.write_text(json.dumps({"base": git("rev-parse", "--short=9", base).stdout.strip(), "order": ORDER, "voice": say, "drop": drop}, ensure_ascii=False, indent=1) + "\n")
    print(f"{len(say)} to voice, {len(drop)} to drop, since {base}")


if __name__ == "__main__":
    main()
