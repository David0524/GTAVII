"""
Bake the sky keyframes in content/sky.json (look step 2b).

For each Poly Haven CC0 'pure sky' HDRI:
  1. fetch the 2K .hdr into tools/textures/masters/hdri/ (gitignored) with curl
  2. read RGBE (with the scanline RLE), find the sun (brightest blurred spot), record its azimuth/elevation
  3. remove the sun disc and clamp the aureole (the engine draws its own sun where the clock puts it)
  4. keep the upper hemisphere (2048x512), divide by a robust scale (99.7th percentile luminance), encode
     sRGB-ish (gamma 2.2) into a JPEG at public/textures/sky/<id>.jpg
  5. write public/textures/sky/index.json: per keyframe scale, mean radiance (linear, upper hemisphere,
     cosine-weighted), zenith colour, sun direction, licence

Usage: python3 tools/textures/hdri.py            (all keyframes)
       python3 tools/textures/hdri.py <id> ...   (some)
"""
import json, os, subprocess, sys
import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
MASTERS = os.path.join(ROOT, 'tools', 'textures', 'masters', 'hdri')
OUT = os.path.join(ROOT, 'public', 'textures', 'sky')
W, H = 2048, 512  # output: upper hemisphere, equirect


def fetch(asset):
    os.makedirs(MASTERS, exist_ok=True)
    p = os.path.join(MASTERS, f'{asset}_2k.hdr')
    if not os.path.exists(p) or os.path.getsize(p) < 100_000:
        url = f'https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/2k/{asset}_2k.hdr'
        subprocess.run(['curl', '-sSfL', '--max-time', '300', '-o', p, url], check=True)
    return p


def read_rgbe(path):
    with open(path, 'rb') as f:
        data = f.read()
    # header
    i = 0
    while True:
        j = data.index(b'\n', i)
        line = data[i:j]
        i = j + 1
        if line.startswith(b'-Y') or line.startswith(b'+Y'):
            parts = line.split()
            h, w = int(parts[1]), int(parts[3])
            break
    buf = np.frombuffer(data, dtype=np.uint8, offset=i)
    img = np.zeros((h, w, 4), dtype=np.uint8)
    pos = 0
    for y in range(h):
        if buf[pos] == 2 and buf[pos + 1] == 2 and (int(buf[pos + 2]) << 8 | int(buf[pos + 3])) == w:
            pos += 4
            for c in range(4):
                x = 0
                row = img[y, :, c]
                while x < w:
                    n = int(buf[pos]); pos += 1
                    if n > 128:
                        n -= 128
                        row[x:x + n] = buf[pos]; pos += 1
                    else:
                        row[x:x + n] = buf[pos:pos + n]; pos += n
                    x += n
        else:  # flat
            img[y] = buf[pos:pos + w * 4].reshape(w, 4); pos += w * 4
    e = img[..., 3].astype(np.int32)
    f = np.where(e > 0, np.ldexp(1.0, e - 136), 0.0).astype(np.float32)
    return img[..., :3].astype(np.float32) * f[..., None]


def lum(a):
    return a[..., 0] * 0.2126 + a[..., 1] * 0.7152 + a[..., 2] * 0.0722


def box_blur(a, r):
    k = 2 * r + 1
    c = np.cumsum(np.pad(a, ((r + 1, r), (0, 0)), mode='edge'), axis=0)
    a = (c[k:] - c[:-k]) / k
    c = np.cumsum(np.pad(a, ((0, 0), (r + 1, r)), mode='wrap'), axis=1)
    return (c[:, k:] - c[:, :-k]) / k


def bake(asset, cloudy=False):
    src = read_rgbe(fetch(asset))
    h, w = src.shape[:2]
    up = src[: h // 2]  # upper hemisphere (row 0 = zenith, last row = horizon)
    # sun: brightest spot of the blurred luminance (ignores single hot pixels)
    L = box_blur(lum(up), 3)
    sy, sx = np.unravel_index(np.argmax(L), L.shape)
    el = 90.0 * (1 - (sy + 0.5) / (h / 2))
    az = 360.0 * (sx + 0.5) / w  # equirect u (0 = -X in three's mapping; the runtime rotates relative to this)
    peak = float(L[sy, sx])
    # angular distance of every pixel to the sun
    yy, xx = np.mgrid[0:h // 2, 0:w]
    theta = np.pi * (yy + 0.5) / h            # polar angle from zenith
    phi = 2 * np.pi * (xx + 0.5) / w
    st, sp = np.pi * (sy + 0.5) / h, 2 * np.pi * (sx + 0.5) / w
    cosd = np.cos(theta) * np.cos(st) + np.sin(theta) * np.sin(st) * np.cos(phi - sp)
    d = np.degrees(np.arccos(np.clip(cosd, -1, 1)))
    # the sun: inpaint everything within R (disc, aureole, the lens starburst the HDRI recorded) from the sky around it
    # by normalized convolution (blur(sky * mask) / blur(mask), the sun region masked out), feathered out to R + 4 deg.
    ring = (d > 18) & (d < 24)
    ring_l = float(np.median(lum(up)[ring])) if ring.any() else float(np.median(lum(up)))
    has_sun = peak > 30 * ring_l
    out = up.copy()
    if has_sun and cloudy:
        # clouds round the sun: the radial fill below would smear them into a starburst. Keep the photograph and roll its
        # luminance off under a cap a little above the brightest cloud edges: a soft glare where the disc was.
        near = np.clip((20.0 - d) / 5.0, 0, 1)[..., None]
        cap = 1.6 * float(np.percentile(lum(up)[(d > 12) & (d < 30)], 98))
        lu = lum(up)
        k = (cap * (1 - np.exp(-lu / cap)) / np.maximum(lu, 1e-9))[..., None]
        out = up * (1 - near) + up * k * near
        out = np.where(near > 0, np.minimum(out, cap * 1.15), out)
    elif has_sun:
        # radial fill: inside R, each pixel takes the sky just outside R along the great circle from the sun through it,
        # faded towards the ring's mean at the centre. Continuous at the edge (the aureole's brightening is kept, its
        # gradient flattened), smooth at the middle, no hole and no seam.
        R = 14.0
        Rr = np.radians(R + 1.5)
        s_v = np.array([np.sin(st) * np.cos(sp), np.cos(st), np.sin(st) * np.sin(sp)])
        P = np.stack([np.sin(theta) * np.cos(phi), np.cos(theta), np.sin(theta) * np.sin(phi)], axis=-1)
        inside = d < R + 2
        Pi = P[inside]
        t = Pi - np.outer(Pi @ s_v, s_v)
        tn = np.linalg.norm(t, axis=1, keepdims=True)
        t = np.where(tn > 1e-6, t / np.maximum(tn, 1e-9), 0)
        q = s_v[None] * np.cos(Rr) + t * np.sin(Rr)
        qt = np.arccos(np.clip(q[:, 1], -1, 1))
        qp = np.mod(np.arctan2(q[:, 2], q[:, 0]), 2 * np.pi)
        qy = np.clip((qt / np.pi * h - 0.5).astype(int), 0, h // 2 - 1)
        qx = np.mod((qp / (2 * np.pi) * w - 0.5).astype(int), w)
        sm = np.stack([box_blur(up[..., c], 4) for c in range(3)], axis=-1)  # tame stray rays on the ring
        edge = sm[qy, qx]
        ringm = sm[(d > R + 1) & (d < R + 2.5)].mean(axis=0)
        di = d[inside][:, None]
        a = np.clip(di / (R + 1.5), 0, 1) ** 1.5
        # keep the aureole's slope across the edge (a flat plateau reads as a ring): extend the log-luminance slope found
        # just outside R inwards, easing to zero at the centre (glow there ~exp(k R / 2), ~1.3x, under our own sun disc)
        Lr = lum(up)
        l1 = float(np.median(Lr[(d > R + 1) & (d < R + 2)])); l2 = float(np.median(Lr[(d > R + 5) & (d < R + 6)]))
        k = max(0.0, np.log(max(l1, 1e-9) / max(l2, 1e-9)) / 4.0)
        x = np.clip(R + 1.5 - di, 0, None)
        boost = np.exp(k * (x - x * x / (2 * (R + 1.5))))
        fill = (edge * a + ringm[None] * (1 - a)) * boost
        wgt = np.clip((di - R) / 2.0, 0, 1)  # blend to the real sky over R..R+2
        out = up.copy()
        out[inside] = up[inside] * wgt + fill * (1 - wgt)
    Lo = lum(out)
    scale = float(np.percentile(Lo, 99.7))
    enc = np.clip(out / scale, 0, 1) ** (1 / 2.2)
    os.makedirs(OUT, exist_ok=True)
    Image.fromarray((enc * 255 + 0.5).astype(np.uint8)).save(os.path.join(OUT, f'{asset}.jpg'), quality=90, optimize=True)
    # cosine-weighted mean radiance (irradiance / pi from the upper hemisphere), and the zenith colour
    wgt = (np.cos(theta) * np.sin(theta))[..., None]
    mean = (out * wgt).sum(axis=(0, 1)) / wgt.sum()
    zen = out[: max(2, H // 32)].reshape(-1, 3).mean(axis=0)
    hor = out[-max(2, H // 32):].reshape(-1, 3).mean(axis=0)
    return {
        'id': asset, 'file': f'{asset}.jpg', 'scale': round(scale, 5),
        'mean': [round(float(v), 5) for v in mean], 'zenith': [round(float(v), 5) for v in zen], 'horizon': [round(float(v), 5) for v in hor],
        'sun': {'found': bool(has_sun), 'el': round(el, 2), 'u': round(sx / w, 5), 'az': round(az, 2), 'peakOverRing': round(peak / max(ring_l, 1e-9), 1)},
        'source': f'https://polyhaven.com/a/{asset}', 'licence': 'CC0 1.0',
    }


def main():
    cfg = json.load(open(os.path.join(ROOT, 'content', 'sky.json')))
    ids = [k['id'] for s in cfg['sets'].values() for k in s]
    want = sys.argv[1:] or ids
    cloudy = {k['id'] for n in ('broken', 'high') for k in cfg['sets'].get(n, [])} - {k['id'] for n in ('clear', 'overcast') for k in cfg['sets'][n]}
    idx_path = os.path.join(OUT, 'index.json')
    index = json.load(open(idx_path)) if os.path.exists(idx_path) else {'keyframes': {}}
    for a in want:
        print('bake', a, flush=True)
        index['keyframes'][a] = bake(a, a in cloudy)
    index['sets'] = cfg['sets']
    index['note'] = 'Generated by tools/textures/hdri.py from content/sky.json. Poly Haven CC0 pure-sky HDRIs, sun removed, upper hemisphere, value = (jpg/255)^2.2 * scale.'
    json.dump(index, open(idx_path, 'w'), indent=1)
    print('wrote', idx_path)
    import skyRim; skyRim.main()  # the haze's two colours


if __name__ == '__main__':
    main()
