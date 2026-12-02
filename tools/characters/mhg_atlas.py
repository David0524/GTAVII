"""MakeHuman garment kits: restyle each piece's maps and compose them into one atlas per map.
   python3 -I mhg_atlas.py <job.json>
job: { size, grid: [cols, rows], out: <path prefix>, pieces: [{ maps: {c, n, r}, recolor: [...] }] }
Writes <out>_c.webp, _r.webp at `size` (normals at size/2) and the _lo set at half that (phone tier).
Missing maps: normal = flat (128,128,255); roughness = 0.8. Recolour as in rbg_tex.py (Lab shift
keeping each texel's offset from the region mean); specular -> roughness = 1 - 0.75*spec.
"""
import json, sys, os, importlib.util
import numpy as np
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__))
job = json.load(open(sys.argv[1]))
S = job['size']; gx, gy = job['grid']; cw, ch = S // gx, S // gy

def srgb_to_lab(rgb):
    c = rgb / 255.0
    c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    M = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]])
    xyz = c @ M.T / np.array([0.95047, 1.0, 1.08883])
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)
def lab_to_srgb(lab):
    L, a, b = lab[..., 0], lab[..., 1], lab[..., 2]
    fy = (L + 16) / 116; fx = fy + a / 500; fz = fy - b / 200
    f = np.stack([fx, fy, fz], -1)
    xyz = np.where(f ** 3 > 0.008856, f ** 3, (f - 16 / 116) / 7.787) * np.array([0.95047, 1.0, 1.08883])
    Mi = np.array([[3.2406, -1.5372, -0.4986], [-0.9689, 1.8758, 0.0415], [0.0557, -0.2040, 1.0570]])
    c = np.clip(xyz @ Mi.T, 0, 1)
    c = np.where(c <= 0.0031308, 12.92 * c, 1.055 * c ** (1 / 2.4) - 0.055)
    return np.clip(c * 255 + 0.5, 0, 255)
hexc = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], dtype=np.float64)

def recolor(img, rec):
    if not rec: return img
    W, H = img.size
    lab = srgb_to_lab(np.asarray(img).astype(np.float64)); out = lab.copy(); lum = lab[..., 0]
    yy, xx = np.mgrid[0:H, 0:W]; U = (xx + 0.5) / W; V = 1 - (yy + 0.5) / H
    for r in rec:
        if r['where'] == 'cloth':
            if r.get('fillGutter'): out[lum <= 12] = srgb_to_lab(hexc(r['target']))
            m = lum > 12 if r.get('fillGutter') else lum > 1.5
        else:
            m = np.zeros((H, W), bool)
            for u0, v0, u1, v1 in r['where']: m |= (U >= u0) & (U <= u1) & (V >= v0) & (V <= v1)
            if r.get('fillGutter'): out[m & (lum <= 1.5)] = srgb_to_lab(hexc(r['target']))
            m &= lum > 1.5
        if 'minL' in r: m &= lum >= r['minL']
        if 'maxL' in r: m &= lum <= r['maxL']
        if 'minC' in r: m &= np.hypot(lab[..., 1], lab[..., 2]) >= r['minC']
        for u0, v0, u1, v1 in r.get('except', []): m &= ~((U >= u0) & (U <= u1) & (V >= v0) & (V <= v1))
        if not m.any(): continue
        keep = r.get('keep', 1.0); tgt = srgb_to_lab(hexc(r['target'])); mean = lab[m].mean(0)
        new = np.stack([tgt[0] + (lab[..., 0] - mean[0]) * keep, tgt[1] + (lab[..., 1] - mean[1]) * keep * 0.35, tgt[2] + (lab[..., 2] - mean[2]) * keep * 0.35], -1)
        out[m] = new[m]
    return Image.fromarray(lab_to_srgb(out).astype(np.uint8), 'RGB')

atl = {k: Image.new('RGB' if k != 'r' else 'L', (S, S), {'c': (128, 128, 128), 'n': (128, 128, 255), 'r': 204}[k]) for k in 'cnr'}
for k, p in enumerate(job['pieces']):
    x0, y0 = (k % gx) * cw, (k // gx) * ch
    m = p['maps']
    if m.get('c'): atl['c'].paste(recolor(Image.open(m['c']).convert('RGB').resize((cw, ch), Image.LANCZOS), p['recolor']), (x0, y0))
    if m.get('n'): atl['n'].paste(Image.open(m['n']).convert('RGB').resize((cw, ch), Image.LANCZOS), (x0, y0))
    elif m.get('b'):
        # bump (height) -> tangent-space normal (OpenGL +Y), Sobel gradient
        h = np.asarray(Image.open(m['b']).convert('L').resize((cw, ch), Image.LANCZOS)).astype(np.float64) / 255
        gx_ = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * 0.5; gy_ = (np.roll(h, 1, 0) - np.roll(h, -1, 0)) * 0.5
        k = 6.0; nx, ny, nz = -gx_ * k, -gy_ * k, np.ones_like(h); l = np.sqrt(nx * nx + ny * ny + nz * nz)
        atl['n'].paste(Image.fromarray((np.stack([nx / l, ny / l, nz / l], -1) * 127.5 + 127.5).astype(np.uint8), 'RGB'), (x0, y0))
    if m.get('r'):
        g = np.asarray(Image.open(m['r']).convert('L').resize((cw, ch), Image.LANCZOS)).astype(np.float64) / 255
        atl['r'].paste(Image.fromarray((np.clip(1 - 0.75 * g, 0.2, 1) * 255).astype(np.uint8), 'L'), (x0, y0))
for k, im in atl.items():
    q = 90 if k == 'n' else 86
    # normal maps one size down: the garments' own normals are mostly weave, which the runtime's fabric
    # micro-relief layer supplies at any resolution; at full size they were 60-80% of the download
    d = 2 if k == 'n' else 1
    im.resize((S // d, S // d), Image.LANCZOS).save(job['out'] + f'_{k}.webp', quality=q)
    im.resize((S // (2 * d), S // (2 * d)), Image.LANCZOS).save(job['out'] + f'_{k}_lo.webp', quality=q)
