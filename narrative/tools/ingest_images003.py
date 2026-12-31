#!/usr/bin/env python3
"""Brings the pictures of release Images003 (fifty, 31 Dec; made with ChatGPT) into art/: one JPEG at full size and one at half size (`_low`, for the Low tier).
    python3 narrative/tools/ingest_images003.py <folder of the unzipped release>        --check: every file is there, in the right size
The masters stay in the release. Never enlarged, never stretched: a team that needs another shape crops it itself."""
import json, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]; J = ROOT / "assets/prompts/images003.json"
# cut to the board's own shape, as shares of the picture (left, top, right, bottom). The bridge's board is 57 by 14.6 m, the picture came 3:1
CROP = {"board.bridge": {"": (0, 0.13, 1, 0.88)}, "board.jeans_ice_cream": {"_jeans": (0, 0, 0.5, 1), "_ice_cream": (0.505, 0, 1, 1)}}
Q, LOW = 88, 82


def parts(e):
    for tail, box in CROP.get(e["id"], {"": (0, 0, 1, 1)}).items(): yield ROOT / (e["ingest"] + tail), box


def main():
    from PIL import Image
    E = json.loads(J.read_text())["entries"]; bad = []; n = size = 0
    if "--check" in sys.argv:
        for e in E:
            for p, _ in parts(e):
                a, b = p.with_suffix(".jpg"), p.with_name(p.name + "_low.jpg")
                if not (a.exists() and b.exists()): bad.append(f"{e['id']}: {a.name} or its low version is missing"); continue
                wa, wb = Image.open(a).size, Image.open(b).size; n += 1
                if abs(wa[0] / 2 - wb[0]) > 1 or abs(wa[1] / 2 - wb[1]) > 1: bad.append(f"{e['id']}: low is not half")
    else:
        src = {p.name: p for p in Path(sys.argv[1]).rglob("*.png")}
        for e in E:
            if e["file"] not in src: bad.append(f"{e['id']}: {e['file']} not in the folder"); continue
            im = Image.open(src[e["file"]]).convert("RGB"); w, h = im.size
            for p, (l, t, r, b) in parts(e):
                c = im.crop((round(l * w), round(t * h), round(r * w), round(b * h))); p.parent.mkdir(parents=True, exist_ok=True)
                c.save(p.with_suffix(".jpg"), quality=Q, optimize=True, progressive=True)
                q = p.with_name(p.name + "_low.jpg"); c.resize((c.width // 2, c.height // 2), Image.LANCZOS).save(q, quality=LOW, optimize=True, progressive=True)
                n += 1; size += p.with_suffix(".jpg").stat().st_size + q.stat().st_size
    print(*bad, sep="\n"); print(f"images003 in art/: {n} pictures{f', {size / 1e6:.1f} MB' if size else ''}, {len(bad)} faults"); sys.exit(bool(bad))


if __name__ == "__main__": main()
