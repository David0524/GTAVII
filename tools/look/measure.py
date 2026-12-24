"""Numbers for the look critic: python3 -I tools/look/measure.py <picture or folder> ... [--json out.json]
Display values are taken back to linear light (sRGB). Per picture:
  p1 p50 p99    linear luminance percentiles x100 (a photograph of a sunny street: p1 near 0.5, p99 near 80 to 100)
  stops         log2(p99 / p1), the brightness spread
  black clip    share of pixels under 3/255 and over 252/255
  chroma        mean HSV-like saturation of the mid tones
  edge          90th percentile of the pixel to pixel step at strong edges over the step two pixels apart: 1 = one-pixel
                hard edges (computer), about 0.6 to 0.75 = a lens
  detail        median local contrast (std/mean) in 16 px tiles: flat, empty surfaces pull it down; flat = share under 0.02
  repeat        strongest horizontal self-match 24 to 320 px away of the high-pass picture (1 = an exact copy)"""
import json, os, sys
import numpy as np
from PIL import Image

def measure(path):
    im = Image.open(path).convert('RGB'); im = im.resize((1280, round(im.height * 1280 / im.width)), Image.LANCZOS) if im.width != 1280 else im
    s = np.asarray(im, np.float32) / 255; lin = np.where(s <= .04045, s / 12.92, ((s + .055) / 1.055) ** 2.4); L = lin @ np.array([.2126, .7152, .0722], np.float32); d = s.mean(2)
    p1, p5, p50, p95, p99 = np.percentile(L, [1, 5, 50, 95, 99]); mx, mn = s.max(2), s.min(2); mid = (d > .15) & (d < .85)
    g = np.abs(np.diff(d, axis=1)); g2 = np.abs(d[:, 2:] - d[:, :-2]); a = np.maximum(g[:, 1:], g[:, :-1]); m = g2 > .25; edge = float(np.median(a[m] / g2[m])) if m.sum() > 200 else None
    h, w = (d.shape[0] // 16) * 16, (d.shape[1] // 16) * 16; t = d[:h, :w].reshape(h // 16, 16, w // 16, 16).swapaxes(1, 2).reshape(-1, 256); cv = t.std(1) / np.maximum(t.mean(1), .02)
    hp = d - np.asarray(Image.fromarray((d * 255).astype(np.uint8)).resize((d.shape[1] // 16, d.shape[0] // 16), Image.BOX).resize((d.shape[1], d.shape[0]), Image.BILINEAR), np.float32) / 255
    rep = 0
    for y in range(0, hp.shape[0] - 48, 48):
        b = hp[y:y + 48]; b = b - b.mean(); f = np.fft.rfft(b, 2 * b.shape[1], axis=1); ac = np.fft.irfft((np.abs(f) ** 2).sum(0))[:321]
        if ac[0] > 2: rep = max(rep, float((ac[24:321] * b.shape[1] / (b.shape[1] - np.arange(24, 321))).max() / ac[0]))
    r = lambda v, n=2: None if v is None else round(float(v), n)
    return dict(p1=r(p1 * 100), p5=r(p5 * 100), p50=r(p50 * 100, 1), p95=r(p95 * 100, 1), p99=r(p99 * 100, 1), stops=r(np.log2(max(p99, 1e-4) / max(p1, 1e-4)), 1), black=r((d < 3 / 255).mean() * 100, 1), clip=r((d > 252 / 255).mean() * 100, 1), chroma=r(((mx - mn) / np.maximum(mx, .01))[mid].mean() if mid.any() else 0), edge=r(edge), detail=r(np.median(cv), 3), flat=r((cv < .02).mean() * 100, 1), repeat=r(rep))

if __name__ == '__main__':
    a = sys.argv[1:]; out = a[a.index('--json') + 1] if '--json' in a else None; a = a[:a.index('--json')] if out else a
    files = [q for p in a for q in ([os.path.join(p, f) for f in sorted(os.listdir(p)) if f.endswith(('.png', '.jpg'))] if os.path.isdir(p) else [p])]
    res = {}
    for f in files:
        k = os.path.basename(f); res[k] = m = measure(f); 
        if len(res) == 1: print(f"{'':28}" + ''.join(f'{x:>8}' for x in m))
        print(f'{k[:27]:28}' + ''.join(f'{"-" if v is None else v:>8}' for v in m.values()))
    if out: json.dump(res, open(out, 'w'), indent=1)
