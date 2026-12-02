"""Rocketbox garment textures -> WebP, restyled (called by build-rb-garments.ts).
   python3 -I rbg_tex.py <job.json>
job: { src, dst, size, kind: 'c' | 'n' | 'r', recolor: [{ where: 'cloth' | [[u0,v0,u1,v1],..], target: '#rrggbb', keep, minL?, maxL? (source lightness filter), except?: [[u0,v0,u1,v1],..] }], pts }
Colour ('c'): each recolour region moves to the target in CIELAB keeping every texel's offset from
the region's mean (scaled by keep), so the baked folds, seams and weave survive while the hue and
value become the 1974 cloth. 'cloth' means every texel that is not skin (skin = within ~16 dE of
the hand colour, sampled from the hand triangles listed in pts). Rectangles are applied after the
cloth pass, so a tie or a shirt can take its own colour.
Specular ('r'): Rocketbox specular (grey) -> roughness = 1 - 0.75 * spec, single channel.
"""
import json, sys
import numpy as np
from PIL import Image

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

job = json.load(open(sys.argv[1]))
S = job['size']
im = Image.open(job['src'])
if job['kind'] == 'r':
    g = np.asarray(im.convert('L').resize((S, S), Image.LANCZOS)).astype(np.float64) / 255
    Image.fromarray((np.clip(1 - 0.75 * g, 0.2, 1) * 255).astype(np.uint8), 'L').save(job['dst'], quality=88)
    sys.exit(0)
im = im.convert('RGB').resize((S, S), Image.LANCZOS)
if job['kind'] == 'n' or not job['recolor']:
    im.save(job['dst'], quality=90 if job['kind'] == 'n' else 86)
    sys.exit(0)
rgb = np.asarray(im).astype(np.float64)
lab = srgb_to_lab(rgb)
# skin reference from the hand triangles' centroids
pts = json.load(open(job['pts']))
hs = [lab[min(S - 1, max(0, int((1 - v) * S))), min(S - 1, max(0, int(u * S)))] for u, v, h in pts if h]
ref = np.median(np.array(hs), 0) if hs else np.array([65, 15, 20])
skin = np.linalg.norm((lab - ref) * np.array([0.5, 1, 1]), axis=-1) < 16
if job.get('noSkin'):
    skin = np.zeros_like(skin)
lum = lab[..., 0]
out = lab.copy()
yy, xx = np.mgrid[0:S, 0:S]
U = (xx + 0.5) / S; V = 1 - (yy + 0.5) / S
for r in job['recolor']:
    if r['where'] == 'cloth':
        m = ~skin & (lum > 1.5)  # not skin, not the black gutter between islands
    else:
        m = np.zeros((S, S), bool)
        for u0, v0, u1, v1 in r['where']:
            m |= (U >= u0) & (U <= u1) & (V >= v0) & (V <= v1)
        if r.get('fillGutter'):
            g = m & (lum <= 1.5)
            out[g] = srgb_to_lab(hexc(r['target']))
        m &= lum > 1.5
    srcL = lab[..., 0]
    if 'minL' in r: m &= srcL >= r['minL']
    if 'maxL' in r: m &= srcL <= r['maxL']
    if 'minC' in r: m &= np.hypot(lab[..., 1], lab[..., 2]) >= r['minC']
    for u0, v0, u1, v1 in r.get('except', []):
        m &= ~((U >= u0) & (U <= u1) & (V >= v0) & (V <= v1))
    if not m.any():
        continue
    keep = r.get('keep', 1.0)
    tgt = srgb_to_lab(hexc(r['target']))
    mean = lab[m].mean(0)
    dl = (lab[..., 0] - mean[0]) * keep
    # chroma detail is mostly noise once the hue changes; keep a little of it
    da = (lab[..., 1] - mean[1]) * keep * 0.35
    db = (lab[..., 2] - mean[2]) * keep * 0.35
    new = np.stack([tgt[0] + dl, tgt[1] + da, tgt[2] + db], -1)
    out[m] = new[m]
Image.fromarray(lab_to_srgb(out).astype(np.uint8), 'RGB').save(job['dst'], quality=86)
