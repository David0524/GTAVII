#!/usr/bin/env python3
"""Every piece of Korean or Greek lettering in content/ must stand on narrative/NATIVE_READERS.md, the page for the native
readers before release. Letters only: words written in Latin letters are listed there by hand. Use: native_readers.py --check"""
import glob, re, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
RUN = re.compile(r"[\uac00-\ud7af\u1100-\u11ff\u3130-\u318f]+|[\u0370-\u03ff\u1f00-\u1fff]+")

page = (ROOT / "narrative/NATIVE_READERS.md").read_text()
found, missing = 0, []
for f in sorted(glob.glob(str(ROOT / "content/**/*.json"), recursive=True)):
    for w in RUN.findall(Path(f).read_text()):
        found += 1
        if w not in page:
            missing.append(f"{Path(f).relative_to(ROOT)}: {w}")
for m in sorted(set(missing)):
    print("not on the readers' page:", m)
print(f"native readers: {found} pieces of Korean and Greek lettering, {len(set(missing))} missing")
sys.exit(1 if missing else 0)
