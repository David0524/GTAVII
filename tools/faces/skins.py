"""Real skin for the common head: colour variation, relief and shine of the Rocketbox photo heads (MIT, Microsoft) laid onto the ICT face map.
   python -I skins.py <Rocketbox Adults dir> <out dir> [names...]
What is kept is free of the person's own tone and of the light in the photograph, so a skin serves any tone and any head:
  col    log ratio of the colour to the wide local mean (pores, stubble, capillaries, spots), plus the wide redness and shade, reduced
  nrm    the relief finer than ~8 mm (x, y slopes)
  gloss  log ratio of the shine map to its median (nose, forehead, lips against cheeks and neck)
  ok     where the photo shows skin (no hair, brows, eyes, nostrils); holes are filled with the same person's cheek
Out: <name>.npz, float16, 1024 x 1024, image rows down. Not in the repo (rebuilt from here); landmarks: skin_landmarks.py."""
import sys, os, json, glob, numpy as np
from PIL import Image
from scipy.interpolate import CloughTocher2DInterpolator
from scipy.ndimage import gaussian_filter as G, map_coordinates, binary_dilation, binary_opening
RD, OUT = sys.argv[1:3]; N = 1024
BEARD = {'Male_Adult_04': .56, 'Male_Adult_05': .56, 'Male_Adult_12': .30, 'Male_Adult_18': .30}
LM = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'skin_landmarks.json')))
names = sys.argv[3:] or [n for n in LM if n != 'ict']
os.makedirs(OUT, exist_ok=True)
MESH = None
OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109]
IN_UP = [191, 80, 81, 82, 13, 312, 311, 310, 415]; IN_LO = [95, 88, 178, 87, 14, 317, 402, 318, 324]; EYES = [[33, 246, 161, 160, 159, 158, 157, 173, 133, 155, 154, 153, 145, 144, 163, 7], [263, 466, 388, 387, 386, 385, 384, 398, 362, 382, 381, 380, 374, 373, 390, 249]]
BROWS = [[70, 63, 105, 66, 107, 55, 65, 52, 53, 46], [300, 293, 334, 296, 336, 285, 295, 282, 283, 276]]; NOSTRIL = [[98, 97, 2, 94, 19, 1, 44, 45, 220, 115, 48, 64], [327, 326, 2, 94, 19, 1, 274, 275, 440, 344, 278, 294]]
lum = lambda c: c[..., 0] * 0.3 + c[..., 1] * 0.6 + c[..., 2] * 0.1
def lin(a): a = a / 255.; return np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
# --- the common head's points, evened left to right; the lips meet at v .464 above and .3965 below on this map (ict_tex.py)
I = [None if q is None else np.array(q) for q in LM['ict'][:468]]
# (the pairs from the photo heads' mean, which is even; the found points on our own render are not quite)
_m = np.mean([np.array(LM[n])[:468] for n in LM if n != 'ict'], 0); _x = _m[[33, 263], 0].mean(); PAIR = [int(np.hypot(_m[:, 0] - (2 * _x - q[0]), _m[:, 1] - q[1]).argmin()) for q in _m]; _I = list(I)
for i in range(468):
    if _I[i] is not None and _I[PAIR[i]] is not None: I[i] = np.array([.5 + (_I[i][0] - _I[PAIR[i]][0]) / 2, (_I[i][1] + _I[PAIR[i]][1]) / 2])
def lip_v(u, up): x = abs(u - 0.5); X = [0, .02, .03, .04, .05, .06, .07, .08, .092]; return np.interp(x, X, [.464, .4639, .4635, .462, .4605, .459, .4565, .4555, .461] if up else [.3965, .3965, .397, .405, .415, .425, .435, .445, .457])
for i in IN_UP: I[i] = np.array([I[i][0], lip_v(I[i][0], True)])
for i in IN_LO: I[i] = np.array([I[i][0], lip_v(I[i][0], False)])
I[78] = I[61] = np.array([0.408, 0.459]); I[308] = I[291] = np.array([0.592, 0.459])
use = [i for i in range(468) if I[i] is not None]
def spread(P, minD):  # drop points that crowd (their order can flip between the two maps and fold the warp)
    keep = []; pri = IN_UP + IN_LO + EYES[0] + EYES[1] + OVAL + use
    for i in dict.fromkeys(pri):
        if I[i] is not None and all(np.hypot(*(I[i] - I[j])) > minD for j in keep): keep.append(i)
    return keep
def poly(L, idx, n=N, grow=1.0):
    from PIL import ImageDraw
    P = np.array([L[i] for i in idx if L[i] is not None]); c = P.mean(0); a = np.arctan2(P[:, 1] - c[1], P[:, 0] - c[0]); P = c + (P[np.argsort(a)] - c) * grow
    im = Image.new('L', (n, n)); ImageDraw.Draw(im).polygon([tuple(q * n) for q in P], fill=255); return np.asarray(im) > 0
yy, xx = np.mgrid[0:N, 0:N]; Uq = (xx + .5) / N; Vq = 1 - (yy + .5) / N
KEEP = spread(I, 0.009)
def warp(rb):
    src = np.array([I[i] for i in KEEP]); dst = np.array([rb[i] for i in KEEP])
    for up, lo in zip(IN_UP, IN_LO):          # the two lips meet: one line in the photo
        m = (rb[up] + rb[lo]) / 2
        if up in KEEP: dst[KEEP.index(up)] = m - [0, 0.0006]
        if lo in KEEP: dst[KEEP.index(lo)] = m + [0, 0.0006]
    # beyond the found points (neck, temples, scalp edge): the rim carried on outward, both maps being laid out alike
    ci, cr = np.array([0.503, 0.58]), rb[[1, 4, 5]].mean(0) if isinstance(rb, np.ndarray) else None
    es, ed = [], []
    for k in (1.18, 1.4, 1.75, 2.3):
        for i in OVAL:
            if I[i] is None: continue
            es.append(ci + (I[i] - ci) * k); ed.append(cr + (rb[i] - cr) * k)
    src = np.vstack([src, es]); dst = np.vstack([dst, ed])
    return CloughTocher2DInterpolator(src, dst)(np.stack([Uq, Vq], -1))
def blurM(a, w, s):   # masked mean
    W = G(w, s) + 1e-4; return np.stack([G(a[..., k] * w, s) for k in range(a.shape[-1])], -1) / W[..., None]
_xa = np.abs(Uq - .5); _X = [0, .02, .03, .04, .05, .06, .07, .08, .092]
lips = (_xa < .092) & (Vq < np.interp(_xa, _X, [.5075, .512, .511, .509, .5065, .503, .498, .490, .466])) & (Vq > np.interp(_xa, _X, [.349, .350, .3515, .354, .359, .366, .378, .397, .452]))
inside = (_xa < .092) & (Vq < np.interp(_xa, _X, [.464, .4639, .4635, .462, .4605, .459, .4565, .4555, .461])) & (Vq > np.interp(_xa, _X, [.3965, .3965, .397, .405, .415, .425, .435, .445, .457]))
for name in names:
    f = glob.glob(f'{RD}/{name}/Textures/*head_color.tga')[0]
    if not os.path.exists(f.replace('color', 'specular')): continue
    rb = np.array(LM[name])[:468]; M = warp(rb); M = np.where(np.isfinite(M), M, 0.5); rc = [M[..., 1] * 2048 - .5, M[..., 0] * 2048 - .5]
    im = lin(np.asarray(Image.open(f).convert('RGB')).astype(np.float64)); T = im.shape[0]
    nr = np.asarray(Image.open(f.replace('color', 'normal')).convert('RGB')).astype(np.float64) / 127.5 - 1
    sp = lum(np.asarray(Image.open(f.replace('color', 'specular')).convert('RGB')).astype(np.float64)) / 255
    S_ = lambda a: np.stack([map_coordinates(a[..., k], rc, order=1, mode='nearest') for k in range(a.shape[-1])], -1)
    c = S_(im); n_ = S_(nr[..., :2]); g = S_(sp[..., None])[..., 0]
    # skin only
    oval = poly([None if q is None else np.array([q[0], 1 - q[1]]) for q in I], OVAL); cheek = np.zeros((N, N), bool); oval = binary_dilation(oval, iterations=8)
    CV, CR = (.625, .028) if name in ('Male_Adult_04', 'Male_Adult_05') else (.55, .06)   # (above a full beard)
    for u0 in (.31, .69): cheek |= ((Uq - u0) / CR) ** 2 + ((Vq - CV) / CR) ** 2 < 1
    L_ = np.log(lum(c) + 2e-3); med = np.median(L_[cheek]); chroma = np.log(c + 2e-3) - L_[..., None]; cm = np.median(chroma[cheek], 0)
    ls = G(L_, 5); deep = np.exp(med) < .09
    bad = (ls < med - np.where(Vq > .47, .75, 1.5)) | (ls > med + (1.0 if deep else .6)) | (np.abs(G(chroma[..., 2], 5) - cm[2]) > (1.2 if deep else .75))
    if name in BEARD: bad |= (Vq < BEARD[name] + .10 * np.clip((_xa - .1) / .2, 0, 1)) & ~lips    # a beard is not skin
    for e in EYES: bad |= binary_dilation(poly([None if q is None else np.array([q[0], 1 - q[1]]) for q in I], e, grow=1.28), iterations=18)
    for e in BROWS: bad |= binary_dilation(poly([None if q is None else np.array([q[0], 1 - q[1]]) for q in I], e, grow=1.12), iterations=9)
    bad |= (_xa > .335) & (Vq > .40) & ~oval                                    # the photo's ears and sideburns
    bad |= (_xa > .30) & (Vq > .62) & (ls < med - .3)
    bad |= ((np.abs(np.abs(Uq - .5) - .028) < .02) & (np.abs(Vq - .553) < .012))   # nostrils
    bad |= (rc[0] < 4) | (rc[0] > 2040) | (rc[1] < 4) | (rc[1] > 2040) | (lum(c) < 0.004)
    f1 = L_ - G(L_, 2.5); sd = np.sqrt(G(f1 * f1, 5)); bad |= (_xa > .27) & (sd > 2.0 * np.median(sd[cheek]))     # hair ends at the sideburns
    bad = binary_dilation(binary_opening(bad, iterations=2), iterations=6) & ~lips; ok = (~bad).astype(np.float64)
    lc = np.log(c + 2e-3)
    # the brows as photographed: how much hair stands before the skin (0..1), against the skin just round them
    bz = np.zeros((N, N), bool)
    for e in BROWS: bz |= binary_dilation(poly([None if q is None else np.array([q[0], 1 - q[1]]) for q in I], e, grow=1.1), iterations=12)
    eyeZ = np.zeros((N, N), bool)
    for e in EYES: eyeZ |= binary_dilation(poly([None if q is None else np.array([q[0], 1 - q[1]]) for q in I], e, grow=1.05), iterations=9)
    ringB = binary_dilation(bz, iterations=26) & ~bz & ~eyeZ & (rc[0] > 4) & (L_ > med - .75); skinL = G(np.where(ringB, L_, 0), 22) / np.maximum(G(ringB.astype(float), 22), 1e-3)
    dk = skinL - G(L_, .6); brow = np.clip((dk - .16) / max(.45, np.percentile(dk[bz], 97) - .16), 0, 1) * np.clip(G((bz & ~eyeZ).astype(float), 4) * 1.6 - .3, 0, 1)
    def split(region, s):
        w = ok * region; lo = blurM(lc, w, s); return lc - lo, lo
    hi, lo = split(~lips, 26)
    # of the light and dark only what is finer: the wider steps at the chin, the nose's sides and the lids are the photo's light
    nk = np.clip((.33 - Vq) / .05, 0, 1); fl = split(~lips, 7)[0]; hi = hi - lum(hi)[..., None] + (lum(split(~lips, 13)[0]) * (1 - nk) + lum(fl) * nk)[..., None]
    hiL, loL = split(lips, 9); hiL = np.repeat(np.clip(lum(hiL), -.25, .15)[..., None], 3, -1) * (1 - G(inside.astype(float), 2)[..., None])
    lw = G(lips.astype(float), 3)[..., None]; hi = hi * (1 - lw) + hiL * lw
    # wide part: the redness and the yellow kept; of the shade only a third (it is mostly the photograph's light)
    w = ok * ~lips; m0 = (lo * w[..., None]).sum((0, 1)) / w.sum(); d = lo - m0; dl = lum(d); wide = (d - dl[..., None]) * 0.6 + np.clip(dl, -.35, .25)[..., None] * 0.3
    reach = np.clip(G(w, 26) * 2.2 - .3, 0, 1) * np.clip(1.5 - np.maximum(np.abs(Uq - .5) / .36, 0) ** 6, 0, 1) * (1 - lw[..., 0]); wide *= reach[..., None]
    # holes: the same person's cheek, repeated mirrored
    n_ = n_ - blurM(n_, ok, 8); g0 = np.log(g + .01); gm = np.median(g0[cheek]); g1 = g0 - gm; gl = blurM(g1[..., None], ok, 20)[..., 0]; gh = g1 - gl
    cx, cy, h = int(.31 * N), int((1 - CV) * N), int(CR * 767); ty = np.abs((yy % (4 * h - 4)) - (2 * h - 2)); tx = np.abs((xx % (4 * h - 4)) - (2 * h - 2)); ty, tx = np.minimum(ty, 2 * h - 1), np.minimum(tx, 2 * h - 1)
    tile = lambda a: a[cy - h:cy + h, cx - h:cx + h][ty, tx]
    o = G(ok, 2.5)[..., None]; o = np.clip(o * 1.6 - .6, 0, 1)
    hi = np.clip(hi, -.8, .6) * o + np.clip(tile(fl), -.4, .4) * (1 - o); n_ = n_ * o + tile(n_) * (1 - o); gl = np.where(G(ok, 20) > .2, gl, 0); gh = gh * o[..., 0] + tile(gh) * (1 - o[..., 0])
    # the fine colour noise of the compressed photo: the marks keep their hue, the speckle does not
    hl = lum(hi)[..., None]; hc = hi - hl; hs = np.stack([G(hc[..., k], 1.6) for k in range(3)], -1); hi = hl + hs * .85 + (hc - hs) * .3
    np.savez_compressed(f'{OUT}/{name}.npz', hi=hi.astype(np.float16), wide=wide.astype(np.float16), nrm=n_.astype(np.float16), brow=brow.astype(np.float16), gloss=np.clip(gl + gh, -1.5, 1.8).astype(np.float16), ok=(ok * 255).astype(np.uint8), tone=np.exp(m0))
    v = np.exp(np.log(np.array([.42, .23, .15])) + hi + wide); v = np.where(v <= .0031308, 12.92 * v, 1.055 * np.clip(v, 0, 1) ** (1 / 2.4) - .055)
    Image.fromarray(np.hstack([np.clip(v * 255, 0, 255), np.clip(np.stack([n_[..., 0] * 200 + 128, n_[..., 1] * 200 + 128, np.exp(gl + gh) * 80], -1), 0, 255)]).astype(np.uint8)).save(f'{OUT}/{name}.jpg', quality=88)
    print(name, 'skin %.2f' % ok[oval].mean(), 'fine sd %.3f' % hi[cheek].std(), 'wide sd %.3f' % wide[cheek | oval].std(), flush=True)
