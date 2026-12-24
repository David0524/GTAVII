#!/usr/bin/env python3
"""Which accepted ChatGPT pictures does the game load? python3 narrative/tools/picture_use.py [git ref, default origin/claude/integration-74]
A picture counts as loaded when game code (src, without tests and test viewers) loads its folder with a glob or names its file.
Being loaded doesn't prove it is seen: look at it in the game. Reports only; always exits 0 unless a file is missing here."""
import json, re, subprocess, sys
from collections import defaultdict
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
REF = next((a for a in sys.argv[1:] if not a.startswith("-")), "origin/claude/integration-74")
def grep(*args): return subprocess.run(["git", "grep", *args], cwd=ROOT, capture_output=True, text=True).stdout.splitlines()
SKIP = re.compile(r"/tests?/|\.test\.|/fixtures/")
pics = [Path(p) for p in subprocess.run(["git", "ls-files", "art"], cwd=ROOT, capture_output=True, text=True).stdout.split("\n") if re.search(r"\.(png|jpe?g|webp)$", p)]
lines = [l for l in grep("-nE", r"art/[a-z]", REF, "--", "src") if not SKIP.search(l)]
code = "\n".join(lines)
by, used = defaultdict(list), defaultdict(int)
for p in pics:
    d = p.parent.as_posix()
    if re.search(re.escape(d) + r"/(\*\*/)?\*", code) or p.name in code or p.with_suffix("").as_posix() in code: used[d] += 1
    else: by[d].append(p.name)
for d in sorted(set(by) | set(used)): print(f"{d}: {used[d]} loaded, {len(by[d])} not loaded" + (f" ({', '.join(by[d][:6])}{' ...' if len(by[d]) > 6 else ''})" if by[d] else ""))
print(f"{REF}: {sum(used.values())} of {len(pics)} pictures loaded by game code")
