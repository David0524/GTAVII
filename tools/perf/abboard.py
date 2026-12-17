"""A/B quality board for the 15x program (oversight's quality guard: mean dE00 < 1, no visible artifacts).
python3 tools/perf/abboard.py <dirA> <dirB> <outDir> [--label-a=A] [--label-b=B]
Inputs are tools/perf/abshots.ts runs (same poses and hours). Per shot (frame 0 of each):
  mean dE00 (CIEDE2000, sRGB D65), p99 and max of 16x16-block mean dE00 (a local artifact shows there when the mean
  hides it), % of pixels over dE 3 and over 5; the noise floor is A frame 0 vs A frame 1 (and B's), same pose 1 s apart.
Writes <out>/board-<shot>.jpg (A | B | dE heat 0..10 | the worst block at 3x, A over B) and <out>/ab.md / ab.json.
Gate: PASS when every shot's mean < 1.0 and its p99 block < 5 (and no block over the floor's max + 5); else REVIEW."""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw

args = [a for a in sys.argv[1:] if not a.startswith('--')]
opt = dict(a[2:].split('=', 1) for a in sys.argv[1:] if a.startswith('--') and '=' in a)
A, B, OUT = args
LA, LB = opt.get('label-a', os.path.basename(A.rstrip('/'))), opt.get('label-b', os.path.basename(B.rstrip('/')))
os.makedirs(OUT, exist_ok=True)

def lab(img):
    c = np.asarray(img.convert('RGB'), dtype=np.float64) / 255.0
    c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    M = np.array([[0.4124564, 0.3575761, 0.1804375], [0.2126729, 0.7151522, 0.0721750], [0.0193339, 0.1191920, 0.9503041]])
    xyz = c @ M.T / np.array([0.95047, 1.0, 1.08883])
    f = np.where(xyz > 216 / 24389, np.cbrt(xyz), (24389 / 27 * xyz + 16) / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)

def de00(l1, l2):
    L1, a1, b1 = l1[..., 0], l1[..., 1], l1[..., 2]; L2, a2, b2 = l2[..., 0], l2[..., 1], l2[..., 2]
    C1, C2 = np.hypot(a1, b1), np.hypot(a2, b2); Cb = (C1 + C2) / 2
    G = 0.5 * (1 - np.sqrt(Cb ** 7 / (Cb ** 7 + 25 ** 7)))
    a1p, a2p = (1 + G) * a1, (1 + G) * a2
    C1p, C2p = np.hypot(a1p, b1), np.hypot(a2p, b2)
    h1p, h2p = np.degrees(np.arctan2(b1, a1p)) % 360, np.degrees(np.arctan2(b2, a2p)) % 360
    dLp, dCp = L2 - L1, C2p - C1p
    dh = h2p - h1p; dh = np.where(dh > 180, dh - 360, np.where(dh < -180, dh + 360, dh)); dh = np.where(C1p * C2p == 0, 0, dh)
    dHp = 2 * np.sqrt(C1p * C2p) * np.sin(np.radians(dh / 2))
    Lbp, Cbp = (L1 + L2) / 2, (C1p + C2p) / 2
    hs = h1p + h2p; hbp = np.where(np.abs(h1p - h2p) > 180, np.where(hs < 360, hs / 2 + 180, hs / 2 - 180), hs / 2); hbp = np.where(C1p * C2p == 0, hs, hbp)
    T = 1 - 0.17 * np.cos(np.radians(hbp - 30)) + 0.24 * np.cos(np.radians(2 * hbp)) + 0.32 * np.cos(np.radians(3 * hbp + 6)) - 0.20 * np.cos(np.radians(4 * hbp - 63))
    dth = 30 * np.exp(-(((hbp - 275) / 25) ** 2)); Rc = 2 * np.sqrt(Cbp ** 7 / (Cbp ** 7 + 25 ** 7))
    SL = 1 + 0.015 * (Lbp - 50) ** 2 / np.sqrt(20 + (Lbp - 50) ** 2); SC = 1 + 0.045 * Cbp; SH = 1 + 0.015 * Cbp * T
    RT = -np.sin(np.radians(2 * dth)) * Rc
    return np.sqrt((dLp / SL) ** 2 + (dCp / SC) ** 2 + (dHp / SH) ** 2 + RT * (dCp / SC) * (dHp / SH))

def stats(d, bs=16):
    h, w = d.shape[0] // bs * bs, d.shape[1] // bs * bs
    blk = d[:h, :w].reshape(h // bs, bs, w // bs, bs).mean((1, 3))
    iy, ix = np.unravel_index(np.argmax(blk), blk.shape)
    return {'mean': float(d.mean()), 'p99blk': float(np.percentile(blk, 99)), 'maxblk': float(blk.max()), 'gt3': float((d > 3).mean() * 100), 'gt5': float((d > 5).mean() * 100), 'worst': [int(ix * bs), int(iy * bs)]}

def heat(d):
    t = np.clip(d / 10, 0, 1)
    rgb = np.stack([np.clip(3 * t, 0, 1), np.clip(3 * t - 1, 0, 1), np.clip(3 * t - 2, 0, 1)], -1)
    return Image.fromarray((rgb * 255).astype(np.uint8))

rows = []
for f in sorted(x for x in os.listdir(A) if x.endswith('-0.png')):
    fb = os.path.join(B, f)
    if not os.path.exists(fb): continue
    ia, ib = Image.open(os.path.join(A, f)).convert('RGB'), Image.open(fb).convert('RGB')
    la, lb = lab(ia), lab(ib)
    d = de00(la, lb); s = stats(d)
    fl = {}
    for side, dir_, l0 in (('A', A, la), ('B', B, lb)):
        p1 = os.path.join(dir_, f.replace('-0.png', '-1.png'))
        if os.path.exists(p1): fl[side] = stats(de00(l0, lab(Image.open(p1))))
    floor_max = max([v['maxblk'] for v in fl.values()] or [0])
    ok = s['mean'] < 1.0 and s['p99blk'] < 5 and s['maxblk'] < floor_max + 5
    shot = f[:-6]
    rows.append({'shot': shot, **{k: round(v, 3) if isinstance(v, float) else v for k, v in s.items()}, 'floorA': round(fl.get('A', {}).get('mean', float('nan')), 3), 'floorB': round(fl.get('B', {}).get('mean', float('nan')), 3), 'floorMaxBlk': round(floor_max, 2), 'pass': ok})
    W, H = ia.size; x, y = s['worst']; cx, cy = max(0, min(W - 96, x - 40)), max(0, min(H - 64, y - 24))
    crop = lambda im: im.crop((cx, cy, cx + 96, cy + 64)).resize((288, 192), Image.NEAREST)
    sheet = Image.new('RGB', (W * 3 + 288, max(H, 384) + 20), 'black'); dr = ImageDraw.Draw(sheet)
    sheet.paste(ia, (0, 20)); sheet.paste(ib, (W, 20)); sheet.paste(heat(d), (2 * W, 20)); sheet.paste(crop(ia), (3 * W, 20)); sheet.paste(crop(ib), (3 * W, 212))
    dr.rectangle((2 * W + x, 20 + y, 2 * W + x + 16, 20 + y + 16), outline='cyan')
    dr.text((4, 4), f'{shot}  A={LA}  B={LB}  mean dE00 {s["mean"]:.2f}  p99 block {s["p99blk"]:.2f}  max block {s["maxblk"]:.2f}  floor {fl.get("A", {}).get("mean", float("nan")):.2f}/{fl.get("B", {}).get("mean", float("nan")):.2f}  {"PASS" if ok else "REVIEW"}', fill='yellow')
    sheet.save(os.path.join(OUT, f'board-{shot}.jpg'), quality=90)
json.dump({'a': A, 'b': B, 'rows': rows}, open(os.path.join(OUT, 'ab.json'), 'w'), indent=1)
md = [f'# A/B board: {LA} vs {LB}', '', 'mean dE00 (CIEDE2000) per shot; p99/max of 16 px block means; floor = same build, same pose, 1 s apart.', '',
      '| shot | mean dE00 | p99 block | max block | % > 3 | % > 5 | floor A | floor B | verdict |', '|---|---:|---:|---:|---:|---:|---:|---:|---|']
for r in rows: md.append(f"| {r['shot']} | {r['mean']:.2f} | {r['p99blk']:.2f} | {r['maxblk']:.2f} | {r['gt3']:.2f} | {r['gt5']:.2f} | {r['floorA']:.2f} | {r['floorB']:.2f} | {'PASS' if r['pass'] else 'REVIEW'} |")
allok = rows and all(r['pass'] for r in rows)
md += ['', f"**{'PASS' if allok else 'REVIEW'}**: {sum(r['pass'] for r in rows)}/{len(rows)} shots within mean < 1.0, p99 block < 5, max block < floor + 5."]
open(os.path.join(OUT, 'ab.md'), 'w').write('\n'.join(md) + '\n')
print('\n'.join(md))
sys.exit(0 if allok else 1)
