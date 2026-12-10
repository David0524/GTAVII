#!/usr/bin/env python3
"""Ingest a batch of generated PNG masters into game-size assets.

    python3 narrative/tools/ingest_images.py <dir-of-masters> [--review <dir>]

For every queue entry in assets/prompts/prompts.json whose `file` is in the folder:
  1. trim a plain border (studio white/black/grey the generator added around the object);
  2. fit to the entry's target size:
       - aspect within ±20% of the target (the engine's stretch-u tolerance): resize to the exact target;
       - otherwise keep the native aspect at the target width (height capped at the target height
         for tall slots), never upscaling, and flag it `aspect` for the owner;
  3. write an optimised PNG to the entry's ingest path (`ingest to art/...` in `use`, else
     art/<class>/<file minus prefix>).
The masters are not committed; the GitHub release holds them. Writes narrative/INGEST.md as the report.
Text checks are done by eye (see INGEST.md); statuses are set from assets/prompts/ingest_review.json.
"""
import json, os, re, sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
Q = ROOT / "assets/prompts/prompts.json"
REVIEW = ROOT / "assets/prompts/ingest_review.json"
TOL = 0.20

CLASS_DIR = {"sign": "art/signs", "lm": "art/landmarks", "vendor": "art/vendors", "ui": "art/ui", "int": "art/interiors"}


def ingest_path(e):
    m = re.search(r"ingest to (art/\S+?\.png)", e["use"])
    if m:
        return m.group(1)
    cls = e["id"].split(".")[0]
    name = e["file"]
    for p in ("int_gc_", "int_", "sign_", "lm_", "vendor_", "ui_"):
        if name.startswith(p):
            name = name[len(p):]
            break
    sub = "art/interiors/gc" if e["id"].startswith("int.gc.") else CLASS_DIR[cls]
    return f"{sub}/{name}"


def trim_toward(im, tar, tol=18, frac=0.985):
    """Cut plain border (the corner colour) only as far as needed to approach the target aspect.
    Black canvases around blades and window decals are kept unless the slot needs them gone."""
    rgb = im.convert("RGB")
    w, h = rgb.size
    px = rgb.load()
    bg = px[0, 0]
    if any(max(abs(a - b) for a, b in zip(c, bg)) > tol for c in (px[w - 1, 0], px[0, h - 1], px[w - 1, h - 1])):
        return im, None
    step = max(1, max(w, h) // 400)
    near = lambda p: max(abs(a - b) for a, b in zip(p, bg)) <= tol
    plain_row = lambda y: sum(near(px[x, y]) for x in range(0, w, step)) >= frac * len(range(0, w, step))
    plain_col = lambda x: sum(near(px[x, y]) for y in range(0, h, step)) >= frac * len(range(0, h, step))
    l, t, r, b = 0, 0, w, h
    if w / h > tar:   # too wide: drop plain columns from the wider side first
        while (r - l) / h > tar:
            if plain_col(l) and (l <= w - r or not plain_col(r - 1)): l += 1
            elif plain_col(r - 1): r -= 1
            else: break
    else:             # too tall: drop plain rows
        while w / (b - t) < tar:
            if plain_row(t) and (t <= h - b or not plain_row(b - 1)): t += 1
            elif plain_row(b - 1): b -= 1
            else: break
    if (l, t, r, b) == (0, 0, w, h):
        return im, None
    return im.crop((l, t, r, b)), (l, t, r, b)


def fit(im, tw, th):
    w, h = im.size
    ar, tar = w / h, tw / th
    dev = ar / tar - 1
    if abs(dev) <= TOL:
        return im.resize((tw, th), Image.LANCZOS), None
    k = min(1.0, max(tw / w, th / h))   # keep the slot's long side; never upscale
    nw, nh = round(w * k), round(h * k)
    return im.resize((nw, nh), Image.LANCZOS), f"aspect {ar:.2f}:1 vs slot {tar:.2f}:1 ({dev:+.0%}); shipped {nw}×{nh}"


def main():
    src = Path(sys.argv[1])
    rev = Path(sys.argv[sys.argv.index("--review") + 1]) if "--review" in sys.argv else None
    q = json.load(open(Q))["queue"]
    files = {p.name: p for p in src.glob("*.png")}
    rows, manifest = [], []
    for i, e in enumerate(q, 1):
        if e["file"] not in files:
            continue
        im = Image.open(files[e["file"]])
        im.load()
        mode = "RGBA" if im.mode in ("RGBA", "LA") else "RGB"
        im = im.convert(mode)
        w0, h0 = im.size
        tw, th = map(int, re.split("[×x]", e["size"]))
        t, box = trim_toward(im, tw / th)
        out, flag = fit(t, tw, th)
        dst = ROOT / ingest_path(e)
        if out.mode == "RGB":   # opaque photographic texture: JPEG, as interiors ship albedo
            dst = dst.with_suffix(".jpg")
        dst.parent.mkdir(parents=True, exist_ok=True)
        if dst.suffix == ".jpg":
            out.save(dst, quality=88, optimize=True, progressive=True)
        else:
            out.save(dst, optimize=True)
        if rev:
            rev.mkdir(parents=True, exist_ok=True)
            v = out if out.width <= 1400 and out.height <= 1400 else out.copy()
            if v is not out:
                v.thumbnail((1400, 1400), Image.LANCZOS)
            if v.mode == "RGBA":   # show decals over window-glass grey, as in game
                v = Image.alpha_composite(Image.new("RGBA", v.size, (90, 100, 105, 255)), v)
            v.convert("RGB").save(rev / f"{i:03d}_{e['file'][:-4]}.jpg", quality=88)
        rows.append((i, e, (w0, h0), box, out.size, flag, str(dst.relative_to(ROOT)), dst.stat().st_size))
        manifest.append({"n": i, "id": e["id"], "owner": e["owner"], "review": f"{i:03d}_{e['file'][:-4]}.jpg",
                         "textPolicy": e["textPolicy"], "text": e["text"], "accept": e["accept"],
                         "subject": e["prompt"][:400], "flag": flag, "path": str(dst.relative_to(ROOT))})
    if rev:
        json.dump(manifest, open(rev / "manifest.json", "w"), indent=1, ensure_ascii=False)
    tot = sum(r[-1] for r in rows)
    print(f"{len(rows)} ingested, {tot/1e6:.1f} MB; {sum(1 for r in rows if r[5])} aspect flags")
    for r in rows:
        if r[5]:
            print(f"  {r[0]:03d} {r[1]['id']}: {r[5]}")
    return rows


if __name__ == "__main__":
    main()
