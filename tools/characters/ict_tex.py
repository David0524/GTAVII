"""Procedural textures for a baked ICT-FaceKit head (called by bake-ict.ts).
   python3 -I ict_tex.py <job.json>
Writes <out>_c.webp (albedo, sRGB) and <out>_n.webp (tangent-space normal, OpenGL +Y).

ICT Light ships no textures, so every texel here is ours: the mesh is rasterised into the atlas,
carrying each texel's 3D position (noise is sampled in 3D, so it runs continuously across UV
seams) and its original ICT UV (the face tile is a frontal layout, so regional masks such as lips,
brows, eye surrounds, cheeks and the hairline are drawn as shapes in that space).
Atlas cells (u0, v0, size): face 0,.5,.5 | scalp+sockets .5,.5,.5 | eye 0,.25,.25 |
teeth .25,.25,.25 | gums .5,.25,.25 | lashes .75,.25,.25.
"""
import json, os, sys
import numpy as np
from PIL import Image

job = json.load(open(sys.argv[1]))
W = job['size']
uv = np.array(job['uv'], np.float64).reshape(-1, 2)
orig = np.array(job['orig'], np.float64).reshape(-1, 2)
reg = np.array(job['region'], np.int16)
pos = np.array(job['pos'], np.float64).reshape(-1, 3)
tris = np.array(job['tris'], np.int64).reshape(-1, 3)
FACE, SCALP, EYE, TEETH, GUMS, LASH, MOUTH, SOCKET = range(8)

def lin(h):
    c = np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float64) / 255
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)

# --- rasterise: every triangle's box of texels at once, in batches of like size ----------------
R = np.full((W, W), -1, np.int16)
P3 = np.zeros((W, W, 3), np.float32); O2 = np.zeros((W, W, 2), np.float32)
px = np.stack([uv[:, 0] * W - 0.5, (1 - uv[:, 1]) * W - 0.5], 1)
A_, B_, C_ = px[tris[:, 0]], px[tris[:, 1]], px[tris[:, 2]]
lo = np.maximum(np.floor(np.minimum(np.minimum(A_, B_), C_)), 0).astype(np.int64); hi = np.minimum(np.ceil(np.maximum(np.maximum(A_, B_), C_)), W - 1).astype(np.int64)
det_ = (B_[:, 1] - C_[:, 1]) * (A_[:, 0] - C_[:, 0]) + (C_[:, 0] - B_[:, 0]) * (A_[:, 1] - C_[:, 1])
ok_ = np.abs(det_) > 1e-12; size_ = np.maximum(hi - lo + 1, 0).max(1); order_ = np.argsort(size_, kind='stable'); order_ = order_[ok_[order_] & (size_[order_] > 0)]
k_ = 0
while k_ < len(order_):
    n_ = int(size_[order_[k_]]); lim = max(n_, int(n_ * 1.3)); e_ = k_ + int(np.searchsorted(size_[order_[k_:]], lim, 'right')); e_ = min(e_, k_ + max(1, 1500000 // (lim * lim))); q = order_[k_:e_]; k_ = e_
    g_ = np.arange(lim); yy, xx = np.meshgrid(g_, g_, indexing='ij'); X = lo[q, 0][:, None] + xx.ravel()[None]; Y = lo[q, 1][:, None] + yy.ravel()[None]
    a, b, c, d = A_[q], B_[q], C_[q], det_[q][:, None]
    l0 = ((b[:, 1] - c[:, 1])[:, None] * (X - c[:, 0][:, None]) + (c[:, 0] - b[:, 0])[:, None] * (Y - c[:, 1][:, None])) / d
    l1 = ((c[:, 1] - a[:, 1])[:, None] * (X - c[:, 0][:, None]) + (a[:, 0] - c[:, 0])[:, None] * (Y - c[:, 1][:, None])) / d
    l2 = 1 - l0 - l1; m = (l0 >= -0.02) & (l1 >= -0.02) & (l2 >= -0.02) & (X < W) & (Y < W)
    t_, s_ = np.nonzero(m); y_, x_ = Y[t_, s_], X[t_, s_]; L = np.stack([l0[t_, s_], l1[t_, s_], l2[t_, s_]], 1)[:, :, None]; tq = tris[q[t_]]
    R[y_, x_] = reg[tq[:, 0]]; P3[y_, x_] = (L * pos[tq]).sum(1); O2[y_, x_] = (L * orig[tq]).sum(1)

filled = R >= 0
ii = np.nonzero(filled)
p = P3[ii]; o = O2[ii]; r = R[ii]
N = len(r)
print(f'texels {N} ({N / W / W:.0%} of the atlas)')

# --- noise -----------------------------------------------------------------------------------
rng_seed = float(job.get('seed', 7))
def hash3(ix, iy, iz):
    h = np.sin(ix * 127.1 + iy * 311.7 + iz * 74.7 + rng_seed * 17.13) * 43758.5453
    return h - np.floor(h)
def vnoise(q):
    i = np.floor(q); f = q - i; f = f * f * (3 - 2 * f)
    x, y, z = i[:, 0], i[:, 1], i[:, 2]
    def c(dx, dy, dz): return hash3(x + dx, y + dy, z + dz)
    a = c(0, 0, 0) * (1 - f[:, 0]) + c(1, 0, 0) * f[:, 0]
    b = c(0, 1, 0) * (1 - f[:, 0]) + c(1, 1, 0) * f[:, 0]
    cc = c(0, 0, 1) * (1 - f[:, 0]) + c(1, 0, 1) * f[:, 0]
    d = c(0, 1, 1) * (1 - f[:, 0]) + c(1, 1, 1) * f[:, 0]
    e = a * (1 - f[:, 1]) + b * f[:, 1]; g = cc * (1 - f[:, 1]) + d * f[:, 1]
    return e * (1 - f[:, 2]) + g * f[:, 2]
def fbm(q, freq, oct=3):
    s, amp, tot = 0, 1, 0
    for k in range(oct):
        s = s + amp * vnoise(q * freq * (2 ** k) + k * 13.7); tot += amp; amp *= 0.5
    return s / tot
def ss(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def blob(u, v, cu, cv, ru, rv): return np.exp(-(((u - cu) / ru) ** 2 + ((v - cv) / rv) ** 2))

u, v = o[:, 0], o[:, 1]
isF = r == FACE; isS = r == SCALP
skinMask = isF | isS

# --- face-tile masks (ICT frontal UV) --------------------------------------------------------
EYE_V = 0.7175
eyeM = np.maximum(blob(u, v, 0.35, EYE_V + 0.004, 0.068, 0.042), blob(u, v, 0.65, EYE_V + 0.004, 0.068, 0.042)) * isF
# brows: arcs above each eye, thick at the inner end, tapering to the tail
def brow(side):
    cu = 0.3475 if side < 0 else 0.6525
    t = ((cu - u) if side < 0 else (u - cu)) / 0.0775
    vb = 0.769 + 0.011 * (1 - np.clip(t, -1, 1) ** 2) - 0.004 * np.clip(-t, 0, 1)
    th = 0.012 + 0.006 * np.clip(-t, 0, 1) - 0.005 * np.clip(t, 0, 1)
    along = ss(-1.08, -0.92, t) * (1 - ss(0.9, 1.05, t))
    return along * (1 - ss(th * 0.6, th, np.abs(v - vb))), t, vb
bL, tL, vbL = brow(-1); bR, tR, vbR = brow(1)
browM = np.maximum(bL, bR) * isF
# lips, where they are on this map (measured on the mesh, tools/faces: the closed lips meet at v 0.464 above and 0.397 below; what lies
# between is inside the mouth). They were painted about 0.431, on the inside, so every head had lips the colour of its cheeks
MV = 0.4313
XC = 0.108   # (the corner itself: they ended at 0.092, and the lower one's colour broke off steeply three quarters of the way out, like a tongue)
xa = np.abs(u - 0.5); xl = xa / XC; inX = xl < 1; T_ = lambda *k: np.interp(xa, [0, 0.02, 0.03, 0.04, 0.05, 0.06, 0.07, 0.08, 0.092, 0.1, XC], k)
cU = T_(0.464, 0.4639, 0.4635, 0.462, 0.4605, 0.459, 0.4565, 0.4555, 0.457, 0.452, 0.446); cL = T_(0.3965, 0.3965, 0.397, 0.405, 0.415, 0.425, 0.435, 0.445, 0.447, 0.447, 0.446)
jit = 0.003 * (fbm(p, 900, 2) - 0.5)                               # the border is not a drawn line
full = float(job.get('lipFull', 1.0))
bU = cU + (T_(0.5075, 0.512, 0.511, 0.509, 0.5065, 0.503, 0.498, 0.489, 0.472, 0.459, 0.446) - cU) * full + jit
bL = cL - (cL - T_(0.349, 0.350, 0.3515, 0.354, 0.3575, 0.361, 0.366, 0.374, 0.390, 0.409, 0.438)) * full + jit
lipU = ss(bU + 0.0036, bU - 0.0032, v) * (v > cU - 0.001); lipL = ss(bL - 0.0046, bL + 0.004, v) * (v < cL + 0.001)
inner = (v <= cU) & (v >= cL)
lipM = np.where(inner, 1.0, np.maximum(lipU, lipL)) * isF * inX * (1 - .75 * ss(.074, .104, xa))   # (toward the corners the red fades into skin)
dv = np.where(v > 0.43, v - cU, cL - v)                             # 0 where the lips meet, growing outward
lipInner = np.where(inner, 1.0, np.exp(-(np.maximum(dv, 0) / 0.007) ** 2)) * lipM  # wet, pinker
perioral = blob(u, v, 0.5, 0.43, 0.125, 0.115) * (1 - lipM) * isF
cheekM = np.maximum(blob(u, v, 0.33, 0.58, 0.08, 0.07), blob(u, v, 0.67, 0.58, 0.08, 0.07)) * isF
noseM = blob(u, v, 0.5, 0.6, 0.04, 0.04) * isF
alarM = np.maximum(blob(u, v, 0.452, 0.566, 0.014, 0.012), blob(u, v, 0.548, 0.566, 0.014, 0.012)) * isF
earM = ss(0.12, 0.09, np.minimum(u, 1 - u)) * ss(0.44, 0.48, v) * ss(0.71, 0.67, v) * isF
# hairline on the face tile (close crop): forehead line, receding at the temples, down to the sideburns
au = np.abs(u - 0.5)
hl_v = np.where(au < 0.3, 0.912 - 0.028 * (au / 0.2) ** 2, 0.849 - (au - 0.3) * 1.35)
hairF = ss(hl_v - 0.004, hl_v + 0.008, v + 0.004 * (fbm(p, 400, 2) - 0.5)) * isF
hairF *= 1 - earM
# scalp tile: hair above the nape line (3D, head space)
eyeY = job['eyeY']
nape = eyeY - 0.072 + 0.006 * (fbm(p, 300, 2) - 0.5)
hairS = ss(nape - 0.004, nape + 0.008, p[:, 1]) * isS
hairM = np.maximum(hairF, hairS)
# male-pattern baldness (job pattern 'horseshoe'): no hair over the crown; a fringe stays around the
# sides and back. The line rises from the temples (just above the eye line) towards the back.
def crownCut(pp):
    zf = np.clip((job['eyes']['L'][2] - pp[:, 2]) / 0.12, 0, 1)
    return eyeY + 0.035 + 0.03 * zf
if job.get('pattern') == 'horseshoe':
    hairM = hairM * (1 - ss(crownCut(p) - 0.006, crownCut(p) + 0.01, p[:, 1]))

# --- real skin (tools/faces/skins.py: the Rocketbox photo heads, MIT, laid on this map, free of their own tone and light) ---------
# job 'skin': [main, second, mirror, amount]; the second lends a third of its marks, both shifted a little by the seed, so nobody shares spots
SK_ = None
if job.get('skin') and all(os.path.exists(os.path.join(job['skins'], f'{n}.npz')) for n in job['skin'][:2]):
    amt = float(job['skin'][3]) if len(job['skin']) > 3 else 1.0; rs = np.random.default_rng(int(rng_seed) * 31 + 5); SK_ = {}
    age_ = float(job.get('lines', 1.0))
    for w_, (nm, mir) in zip((1.0, 0.35), ((job['skin'][0], bool(job['skin'][2])), (job['skin'][1], not job['skin'][2]))):
        z_ = np.load(os.path.join(job['skins'], f'{nm}.npz')); a_, b_ = rs.uniform(-.004, .004, 2); keepL = 1 - np.exp(-(np.maximum(np.abs(v - .43) - .09, 0) / .03) ** 2)   # (the lips and nose stay put)
        su = np.clip(((1 - u) if mir else u) + a_ * keepL, 0, 1) * 1024 - .5; sv = (1 - np.clip(v + b_ * keepL, 0, 1)) * 1024 - .5
        x0 = np.clip(np.floor(su).astype(int), 0, 1022); y0 = np.clip(np.floor(sv).astype(int), 0, 1022); fx_ = np.clip(su - x0, 0, 1); fy_ = np.clip(sv - y0, 0, 1)
        def S2(k):
            m_ = z_[k].astype(np.float32); f_ = lambda q: q.reshape(-1, *([1] * (m_.ndim - 2)))
            return (m_[y0, x0] * f_(1 - fx_) + m_[y0, x0 + 1] * f_(fx_)) * f_(1 - fy_) + (m_[y0 + 1, x0] * f_(1 - fx_) + m_[y0 + 1, x0 + 1] * f_(fx_)) * f_(fy_)
        for k in ('hi', 'wide', 'nrm', 'gloss', 'brow'):
            q_ = S2(k).astype(np.float64)
            if k == 'nrm' and mir: q_[:, 0] *= -1
            if k == 'brow' and w_ < 1: continue
            q_ = q_ * w_ * (amt if k not in ('gloss', 'brow') else 1) * (isF if q_.ndim == 1 else isF[:, None]); SK_[k] = SK_.get(k, 0) + q_
    print('real skin', job['skin'])
# --- albedo (linear) -------------------------------------------------------------------------
base = lin(job['tone'])
col = np.tile(base, (N, 1))
# large-scale and mid mottling (luminance and a little hue), sampled in 3D
m1 = fbm(p, 22, 3) - 0.5; m2 = fbm(p + 3.1, 80, 3) - 0.5; m3 = fbm(p + 7.3, 260, 2) - 0.5
mk = np.where(isF, 0.45, 1.0) if SK_ else 1.0   # (the real skin brings its own unevenness)
col *= (1 + mk * (0.16 * m1 + 0.09 * m2 + 0.05 * m3))[:, None]
col *= np.stack([1 + 0.05 * m2, 1 - 0.01 * m2, 1 - 0.04 * m2], 1)
def mulc(mask, c): return col * (1 + mask[:, None] * (np.array(c) - 1))
col = mulc(eyeM, (0.9, 0.87, 0.92))
col = mulc(perioral, (0.88, 0.86, 0.88))
col = mulc(alarM, (0.82, 0.78, 0.78))
col = mulc(ss(0.15, 0.07, np.minimum(u, 1 - u)) * ss(0.42, 0.5, v) * ss(0.73, 0.65, v), (0.95, 0.91, 0.91))
# lips
bl = float(base @ np.array([0.3, 0.6, 0.1])); fair = ss(0.06, 0.3, np.array([bl]))[0]
lipOuter = base * (np.array([0.66, 0.58, 0.62]) * (1 - fair) + np.array([0.86, 0.55, 0.57]) * fair)
if job.get('lip'): lipOuter = 0.35 * lipOuter + 0.65 * lin(job['lip'])
lipIn = base * (np.array([0.84, 0.58, 0.60]) * (1 - fair) + np.array([0.64, 0.31, 0.33]) * fair)
# (real lips are only a little redder than the skin round them, a man's less than a woman's; docs/refs/faces.md 1.1)
lk_ = float(job.get('lipSat', 1.0)); lipOuter = base * (lipOuter / base) ** lk_ * (1 - .04 * (1 - lk_)); lipIn = base * (lipIn / base) ** (0.5 + 0.5 * lk_)
lipC = lipOuter[None] * (1 - lipInner[:, None]) + lipIn[None] * lipInner[:, None]
lipC *= (1 + 0.12 * (fbm(p + 1.7, 900, 2) - 0.5))[:, None]
if SK_: # the upper lip darker (it faces down), the colour uneven along both, the lower one's middle paler
    lipC *= (1 - (.10 + .10 * (1 - fair)) * lipU + .06 * blob(u, v, .5, .43, .05, .02) + .22 * (fbm(p + 13, 190, 2) - .5))[:, None]
# a drier, lighter rim and fine upright lines
lipC *= (1 - float(job.get('lipLine', .10)) * np.clip(np.sin(2 * np.pi * (u - 0.5) / 0.0026 + 3 * vnoise(p * 600)), 0, 1) * (0.4 + 0.6 * vnoise(p * 300)))[:, None]
# blood under the skin: cheeks, nose, chin, ears, round the eyes; broken up, uneven from side to side; less seen on deep skin
fl = float(job.get('flush', 0.35)); sideK = 1 + 0.25 * (fbm(p * np.array([1, 0, 0]) + rng_seed, 6, 1) - 0.5)
bloodM = np.clip(0.9 * np.maximum(blob(u, v, 0.31, 0.6, 0.09, 0.075), blob(u, v, 0.69, 0.6, 0.09, 0.075)) + 0.62 * blob(u, v, 0.5, 0.6, 0.062, 0.062) + 0.45 * blob(u, v, 0.5, 0.3, 0.07, 0.04) + (1.0 if SK_ else 0.55) * ss(0.15, 0.06, np.minimum(u, 1 - u)) * ss(0.42, 0.5, v) * ss(0.73, 0.65, v) + (0.5 * noseM if SK_ else 0) + 0.3 * eyeM, 0, 1.4)
bloodM *= (0.55 + 0.9 * fbm(p + 5.5, 90, 3)) * sideK * (isF)
if SK_: # never one even patch: islands a few millimetres wide, fine broken vessels, one cheek more than the other
    bloodM *= np.clip(.58 + .8 * ss(.25, .8, fbm(p + 61, 210, 4)), 0, 1.4) * (1 + .35 * np.clip(1 - np.abs(vnoise(p * np.array([700, 520, 700]) + 90) - .5) * 14, 0, 1)) * (1 + .3 * np.sign(u - .5) * np.sin(rng_seed))
kb = (0.35 + fl) * (0.45 + 0.55 * fair) * (0.62 if SK_ else 1)
col *= 1 - (bloodM * kb * (.12 + .88 * fair if SK_ else 1))[:, None] * np.array([0.06, 0.40, 0.36])[None]
if SK_:
    # a face has zones (oversight on F7: "even over the whole face"): the forehead paler, the sockets darker and cooler, the jaw's edge and the
    # skin round the mouth duller; on deep skin the high planes (brow, bridge, cheekbones, chin) are lighter and warmer than the hollows
    up_ = blob(u, v, 0.5, 0.84, 0.2, 0.075) * (1 - hairM); ridge = np.maximum(blob(u, v, 0.5, 0.66, 0.02, 0.07), np.maximum(blob(u, v, 0.3, 0.63, 0.055, 0.03), blob(u, v, 0.7, 0.63, 0.055, 0.03))) + .6 * blob(u, v, .5, .36, .05, .03)
    low_ = ss(.2, .32, np.abs(u - .5)) * ss(.62, .5, v); z_ = 1 + .25 * (fbm(p + 41, 55, 2) - .5); d_ = 1 - fair
    zone = np.log1p((.05 + .06 * d_) * up_ + .13 * d_ * ridge) - (.10 + .08 * d_) * eyeM - (.05 + .07 * d_) * perioral - (.03 + .08 * d_) * low_
    col = col * np.exp((zone * z_ * isF)[:, None] * np.array([1, 1.06, 1.12])[None])
    col *= 1 - ((ridge * d_ * .5 + up_ * .15) * isF)[:, None] * np.array([0, .02, .06])[None]
# the forehead a little yellower, the beard's area a little cooler on men; freckles and moles where asked
col *= 1 - (blob(u, v, 0.5, 0.86, 0.22, 0.07) * isF)[:, None] * np.array([0, 0.015, 0.06])[None]
if job.get('freckles'):
    fk = ss(0.72, 0.84, vnoise(p * 420 + 3)) * (0.4 + 0.6 * vnoise(p * 60)) * np.clip(bloodM * 1.6, 0, 1); col *= 1 - (float(job['freckles']) * fk)[:, None] * np.array([0.25, 0.42, 0.5])[None]
# lines that come with the years (job 'old', 0 at 30, 1 at about 65), in head space: the forehead, between the brows, beside the
# eyes, under them, round the mouth. None straight, none even, each side its own; the furrow's floor a little darker
oldL = None; old = float(job.get('old') or 0)
if old > .05:
    eL_, eR_ = np.array(job['eyes']['L'][:3]), np.array(job['eyes']['R'][:3]); mx_ = (eL_[0] + eR_[0]) / 2; ey_ = (eL_[1] + eR_[1]) / 2; X_ = p[:, 0] - mx_; Y_ = p[:, 1] - ey_; m_ = np.abs(X_); half = abs(eL_[0] - eR_[0]) / 2
    ro = np.random.default_rng(int(rng_seed) * 17 + 3); G = lambda d, w: np.exp(-(d / w) ** 2); wob = (fbm(p + 21, 45, 2) - .5); L_ = np.zeros(N); brk = lambda f, o: np.clip(1.9 * vnoise(p * f + o) - .25, 0, 1); front = ss(0, .012, p[:, 2] - eL_[2])
    fh_, fw_, fp_, wp_ = ro.uniform(.45, 1.1), ro.uniform(.2, 1.1), ro.uniform(-1.3, 1.3), ro.uniform(.015, .03)      # (how much this one raises the brows, and frowns)
    for i_ in range(int(ro.integers(2, 6))):
        y0_ = .033 + .0088 * i_ + ro.uniform(-.0025, .0025); wv2 = .0045 * np.cos(X_ / wp_ + fp_ + ro.uniform(-.4, .4)) * (.4 + .6 * ro.random()) + .011 * wob
        L_ += fh_ * ro.uniform(.45, 1) * G(Y_ - y0_ - wv2, .0009) * ss(.05, .026, np.abs(X_ - ro.uniform(-.008, .008)) + .012 * wob) * brk(38, i_ * 9)
    for s_ in (-1, 1):
        x0_, top_, tilt_ = ro.uniform(.006, .011), ro.uniform(.02, .033), ro.uniform(-.15, .3); L_ += fw_ * ro.uniform(.2, .95) * G(X_ - s_ * (x0_ + tilt_ * np.clip(Y_ - .012, 0, 1) - 9 * np.clip(Y_ - .012, 0, 1) ** 2) - .008 * wob, .0011) * ss(.008, .014, Y_) * ss(top_, top_ - .011, Y_)
    lat_ = m_ - half; r_ = np.hypot(lat_ - .009, Y_ + .001); an = np.arctan2(Y_ + .001 + .003 * wob, lat_ - .009); side_ = np.where(X_ > 0, 0, 5.)
    for i_ in range(4):
        a0 = -.72 + .42 * i_ + .1 * np.sin(side_ + i_ * 2.1); L_ += (.55 + .4 * np.sin(side_ + i_ * 1.7) ** 2) * G(r_ * (an - a0 + .12 * np.sin(r_ * 260 + i_)), .0008) * ss(.007, .011, r_) * ss(.034 - .003 * i_, .016, r_) * (lat_ > .004)
    for i_, (d_, k_) in enumerate(((.0125, .55), (.0165, .7), (.0205, .35))): L_ += k_ * G(Y_ + d_ + .0022 * np.cos(lat_ / .011) - .0025 * wob, .0007) * ss(-.017, -.009, lat_) * ss(.017, .008, lat_) * brk(70, 40 + i_)
    q_ = np.clip((-.044 - Y_) / .03, 0, 1.2); L_ += .6 * G(m_ - (.0175 + .0105 * q_ ** 1.2) - .004 * wob, .0017) * ss(-.04, -.047, Y_) * ss(-.08, -.062, Y_)
    L_ += .4 * G(m_ - (.027 + .003 * np.clip((-.077 - Y_) / .02, 0, 1)) - .004 * wob, .0017) * ss(-.075, -.08, Y_) * ss(-.1, -.084, Y_)
    L_ += .35 * np.clip(np.sin(X_ / .0042 * 2 * np.pi * .5 + 3 * wob) * 3 - 2, 0, 1) * ss(-.056, -.06, Y_) * ss(-.0695, -.066, Y_) * ss(.02, .012, m_) * brk(120, 3)
    crep = np.clip(1 - np.abs(vnoise(p * np.array([420, 900, 420]) + 7) - .5) * 9, 0, 1) * (G(lat_, .02) * G(Y_ + .018, .012) + .6 * ss(-.05, -.07, Y_) * ss(.02, .045, m_)); L_ += .25 * crep
    oldL = np.clip(L_ * front, 0, 1.2) * isF * (1 - lipM) * (1 - hairM) * min(old, 1.3) ** .8
    col *= 1 - np.clip(oldL, 0, 1)[:, None] * np.array([.23, .26, .27])
    spots = ss(.8, .87, vnoise(p * 210 + 31)) * ss(.45, .7, vnoise(p * 40 + 2)) * max(0, old - .7) * isF * (1 - lipM); col *= 1 - (spots * (.4 + .6 * fair))[:, None] * np.array([.3, .4, .46])
if SK_:
    # deep skin: redness shows less, light and dark marks as much
    wv_ = SK_['wide']; wl_ = (wv_ @ np.array([.3, .6, .1]))[:, None]; wd = wl_ * (1.5 - .5 * fair) + (wv_ - wl_) * np.array([1, .8, .7]) * (0.07 + 0.93 * fair); hv_ = SK_['hi']; hl2 = (hv_ @ np.array([.3, .6, .1]))[:, None]; hv_ = hl2 + (hv_ - hl2) * (.12 + .88 * fair)   # (a fair skin's red and violet flecks do not show through a deep one)
    col = col * np.exp(np.clip(wd, -.5, .4) + np.clip(hv_, -.9, .6) * (1 - 0.0 * lipM[:, None]) * (1 - .5 * hairM[:, None]))
    lipC = lipC * np.exp(np.clip(SK_['hi'], -.5, .4))
lipC *= (1 - (.28 * np.where(inner, .6, np.exp(-(np.maximum(dv, 0) / .0022) ** 2)) if SK_ else 0 * dv))[:, None]
col = col * (1 - lipM[:, None]) + lipC * lipM[:, None]
# brows: strands along the arc
sl = np.where(u < 0.5, tL, tR)
strand = vnoise(np.stack([sl * 70 + v * 900, (v - np.where(u < 0.5, vbL, vbR)) * 260 + sl * 6, np.zeros_like(u)], 1))
bd = browM * np.clip(0.45 + 0.75 * strand, 0, 1)
if SK_: bd = np.clip(SK_['brow'], 0, 1) ** .8 * isF; browM = np.maximum(browM * 0, np.clip(bd * 2, 0, 1))
lt_ = float(np.clip((lin(job['brow']) @ np.array([.3, .6, .1]) - .1) / .12, 0, 1))     # (white or gray brows)
bh_ = float(job.get('browHair') or .85 * (lt_ > .3))
if SK_ and bh_: # a photographed brow that came out as one smear: parted into hairs lying outward and up, a few beside it, its hooked end gone
    sd_ = np.where(u < .5, -1.0, 1.0); s1_ = (np.abs(u - .5) - .075) ; q1_ = s1_ * .62 - (v - .76) * 1.0; q2_ = s1_ + (v - .76) * .62   # (across the hairs, along them)
    hr_ = vnoise(np.stack([q1_ * 900 + sd_ * 7, q2_ * 70, np.zeros_like(u)], 1)); hr2_ = vnoise(np.stack([q1_ * 1500 + 31, q2_ * 90, sd_ * 3], 1))
    near_ = np.clip(SK_['brow'] * 1.0, 0, 1) ** .35 * isF
    k_ = bh_; bd = np.clip(bd * (1 - k_ * .75 * ss(.62, .3, hr_)) + k_ * .5 * near_ * ss(.62, .78, hr2_), 0, 1) * ss(.216, .204, np.abs(u - .5)); browM = np.clip(bd * 2, 0, 1)
if SK_ and lt_ > 0: # the photo's own dark hairs lay under them as a black core: lifted to the skin first
    cl_ = np.clip(bd * 1.5, 0, 1) * lt_; ll_ = col @ np.array([.3, .6, .1]); lb_ = float(base @ np.array([.3, .6, .1])) if np.ndim(base) == 1 else base @ np.array([.3, .6, .1]); col = col * (1 + cl_ * np.clip(lb_ / np.maximum(ll_, 1e-3) - 1, 0, 6))[:, None]
BK = float(job.get('browK', .9 - .3 * lt_)) if SK_ else 0.4 if job.get('grown', True) else 0.92  # (the brows are grown, face/groom.ts: this is the shade under them)
col = col * (1 - BK * bd[:, None]) + (lin(job['brow']) * (1.5 - .4 * lt_ if SK_ else 1))[None] * BK * bd[:, None]
# stubble (job 'stubble' 0..1): a shadow over the beard area of the face tile (upper lip, chin,
# jaw, up to the sideburns at the sides; the lips left clear) with a fine stipple of hair tips
if job.get('stubble'):
    top = 0.535 + 0.13 * ss(0.17, 0.33, au) + 0.03 * (fbm(p + 8.8, 45, 2) - 0.5)
    bm = isF * ss(top + 0.03, top - 0.075, v) * ss(0.09, 0.24, v) * ss(0.47, 0.30, au + 0.03 * (fbm(p + 3.3, 40, 2) - 0.5)) * (1 - lipM) * (1 - earM)
    bm *= 0.75 + 0.25 * fbm(p + 4.2, 60, 2)
    tips = np.clip((vnoise(p * 2600) - 0.45) * 2.2, 0, 1)
    k = float(job['stubble'])
    col = col * (1 - (0.22 * k * bm)[:, None]) * np.array([1.0, 1.0, 1.04])[None] ** bm[:, None]
    col = col * (1 - (0.5 * k * bm * tips)[:, None]) + lin(job['brow'])[None] * (0.5 * k * bm * tips)[:, None]
# close-cropped hair: dark stipple over a shadowed scalp
stip = vnoise(p * 1800)
SK = 0.55 if job.get('grown', True) else 1.0  # (the scalp under a grown cut: its roots, not a cap)
hd = SK * hairM * np.clip(0.55 + 0.6 * (stip - 0.4), 0, 1)
col = col * (1 - hairM[:, None] * 0.35 * SK) * (1 - hd[:, None]) + lin(job['brow'])[None] * hd[:, None]

# scars: [u0, v0, u1, v1, half width]: pale, hairless, a little shiny, slightly sunk
scarM = np.zeros(N)
for u0_, v0_, u1_, v1_, w_ in job.get('scars') or []:
    t_ = np.clip(((u - u0_) * (u1_ - u0_) + (v - v0_) * (v1_ - v0_)) / ((u1_ - u0_) ** 2 + (v1_ - v0_) ** 2), 0, 1)
    d_ = np.hypot(u - u0_ - t_ * (u1_ - u0_), v - v0_ - t_ * (v1_ - v0_)); scarM = np.maximum(scarM, ss(w_ * 1.3, w_ * 0.4, d_ + 0.0012 * (fbm(p, 700, 2) - 0.5)) * isF)
col = col * (1 - scarM[:, None]) + (base * np.array([1.12, 1.06, 1.08]))[None] * scarM[:, None]

# pore-level albedo (pits read slightly darker), uneven pigmentation (darker forehead band and
# temples, lighter cheek centres), a few small dark macules
pr_ = vnoise(p * 1100)
col *= (1 - 0.1 * np.maximum(0, pr_ - 0.62) / 0.38 * (skinMask & ~isF if SK_ else skinMask) * (1 - lipM))[:, None]
fh = blob(u, v, 0.5, 0.875, 0.24, 0.035) * isF + np.maximum(blob(u, v, 0.2, 0.75, 0.06, 0.08), blob(u, v, 0.8, 0.75, 0.06, 0.08)) * isF
col *= (1 - 0.1 * fh)[:, None]
col *= (1 + 0.05 * np.maximum(blob(u, v, 0.36, 0.6, 0.05, 0.04), blob(u, v, 0.64, 0.6, 0.05, 0.04)) * isF)[:, None]
# deep skin is no more even than fair: it varies in depth over a few millimetres, darker in the pores (it came out smooth beside Nick's)
if SK_ and fair < .45:
    dp_ = (1 - fair / .45) * skinMask * (1 - lipM) * (1 - hairM); col *= np.exp(dp_ * (.34 * (fbm(p + 41, 330, 3) - .5) + .20 * (fbm(p + 53, 120, 2) - .5) - .22 * np.maximum(0, vnoise(p * 1050 + 17) - .66) / .34))[:, None]
# a few small round moles, each a point on the skin (thresholded noise drew them as streaks)
rm = np.random.default_rng(int(rng_seed) * 7919 + len(tris)); fi = np.nonzero(isF & (hairM < 0.1) & (lipM < 0.1) & (v > 0.2))[0]; mac = np.zeros(N)
for c_ in p[rm.choice(fi, int(job.get('moles', 9)))]:
    r_ = rm.uniform(0.0006, 0.0013); d_ = ((p - c_) ** 2).sum(1); mac = np.maximum(mac, np.exp(-(d_ / (r_ * r_)) ** 2) * rm.uniform(0.25, 0.8))
col *= 1 - mac[:, None] * np.array([0.35, 0.5, 0.55])[None]

# photographic micro-detail from a CC0 MakeHuman skin (job['detail']: the diffuse PNG and three
# landmarks of its face after rotating upright). Only the high-pass luminance ratio is used (pores,
# fine creases, uneven tone at the mm scale); our tone and regional colour stay. The MakeHuman map's
# hair and eye openings are masked out. ICT face UV -> MakeHuman pixel by a 3-point affine.
det = None if SK_ else job.get('detail')
if det:
    from PIL import ImageFilter
    src = Image.open(det['png']).convert('RGB')
    cx0, cy0, cw, ch = det['crop']                     # crop box in the source (before rotating upright)
    face = src.crop((cx0, cy0, cx0 + cw, cy0 + ch)).rotate(det.get('rotate', -90), expand=True)
    fa = np.asarray(face).astype(np.float64)
    lum = fa @ np.array([0.3, 0.59, 0.11])
    blur = np.asarray(Image.fromarray(np.clip(lum, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(det.get('sigma', 6)))).astype(np.float64)
    ratio = np.clip((lum + 2) / (blur + 2), 0.6, 1.4)
    med = np.median(blur)
    okm = np.clip((blur - 0.55 * med) / (0.2 * med), 0, 1)     # hair (dark) excluded
    for ex, ey in det['eyes']:
        yy, xx = np.mgrid[0:ratio.shape[0], 0:ratio.shape[1]]
        okm *= np.clip((np.hypot((xx - ex) / 1.6, yy - ey) - 14) / 8, 0, 1)   # eye openings excluded
    # affine: ICT face (u, v) -> upright crop pixel, from eyes and the mouth line
    (e1x, e1y), (e2x, e2y) = det['eyes']; mx, my = det['mouth']
    A = np.array([[0.35, 0.7175, 1], [0.65, 0.7175, 1], [0.5, 0.4313, 1]])
    cxv = np.linalg.solve(A, [e1x, e2x, mx]); cyv = np.linalg.solve(A, [e1y, e2y, my])
    fx = cxv[0] * u + cxv[1] * v + cxv[2]; fy = cyv[0] * u + cyv[1] * v + cyv[2]
    inside = (fx >= 0) & (fx < ratio.shape[1] - 1) & (fy >= 0) & (fy < ratio.shape[0] - 1) & isF
    xi = np.clip(fx.astype(int), 0, ratio.shape[1] - 1); yi = np.clip(fy.astype(int), 0, ratio.shape[0] - 1)
    r_s = ratio[yi, xi]; m_s = okm[yi, xi] * inside * (1 - hairM)
    strength = det.get('strength', 0.85)
    col *= (1 + (r_s - 1) * strength * m_s)[:, None]
    H_detail = (r_s - 1) * m_s
    print('photo detail texels', int(inside.sum()))
else:
    H_detail = np.zeros(N)

# the lids' rims (within 1.3 mm of the eye's opening): pink and wet, a bright thread where the tears stand; the nostrils' mouths dark
rimM = np.zeros(N)
if SK_:
    near_ = np.nonzero(isF & (v > .66) & (v < .77) & (np.abs(np.abs(u - .5) - .15) < .1))[0]
    for side_ in 'LR':
        q_ = np.array(job['lids'][side_], np.float64).reshape(-1, 3)
        if not len(q_): continue
        c_ = q_.mean(0); q_ = q_[np.argsort(np.arctan2(q_[:, 1] - c_[1], q_[:, 0] - c_[0]))]; q_ = np.concatenate([q_ + (np.roll(q_, -1, 0) - q_) * t_ for t_ in np.linspace(0, 1, 8, endpoint=False)])
        dd_ = np.full(len(near_), 9.0)
        for a_ in range(0, len(near_), 4000): dd_[a_:a_ + 4000] = np.sqrt(((p[near_[a_:a_ + 4000], None] - q_[None]) ** 2).sum(-1)).min(1)
        rimM[near_] = np.maximum(rimM[near_], ss(.0019, .0007, dd_))
    col = col * (1 - rimM[:, None]) + (base * np.array([1.12, .78, .76]) * .55 + lin('#c98a7c') * .45 * (.35 + .65 * fair))[None] * rimM[:, None]
    upM = rimM * (v > .7176); col = col * (1 - .8 * upM[:, None]) + (lin('#1d1310') * (1 if fair > .3 else .6))[None] * .8 * upM[:, None]   # (the upper rim carries the lash roots: dark)
# other regions
def setc(mask, c, var=0.08, f=300):
    global col
    k = np.nonzero(mask)[0]
    if len(k): col[k] = np.array(c)[None] * (1 + var * (fbm(p[k], f, 2) - 0.5))[:, None]
setc(r == SOCKET, lin('#5e2e2c'))
setc(r == MOUTH, lin('#3a1614'), 0.2)
setc(r == GUMS, base * np.array([1.25, 0.62, 0.62]) * 0.9 + lin('#5a1e1e') * 0.25, 0.25, 500)
setc(r == LASH, lin('#0e0b0a'), 0.1)
k = np.nonzero(r == TEETH)[0]
if len(k):
    t = np.abs(p[k, 1] - job['mouthY'])
    # one set per person: ivory, yellower with the years, no tooth quite the next one's colour, yellower toward the gum, a thin grey edge (they
    # were one even white)
    yr = min(1.2, float(job.get('old') or 0)); so_ = rng_seed * .37; vt = (vnoise(p[k] * 135 + so_) - .5) * 2; ye = (vnoise(p[k] * 120 + so_ + 30) - .5) * 2      # (areas the size of a tooth)
    ivory = lin('#c9bc9f') * (1 - np.array([.10, .20, .38]) * yr * .8)
    col[k] = ivory[None] * (1 + .11 * vt)[:, None] * (1 - np.array([0, .04, .12])[None] * np.clip(.5 + .8 * ye, 0, 2)[:, None]) * (1 - np.array([.30, .36, .48])[None] * ss(.0045, .0105, t)[:, None]) * (1 - np.array([.10, .07, .02])[None] * ss(.0016, .0004, t)[:, None])
    col[k] *= (1 + .10 * (fbm(p[k], 500, 2) - .5))[:, None]
# eyes: sclera, limbus, iris fibres, pupil (the ICT shell's UV is polar about the cornea pole)
k = np.nonzero(r == EYE)[0]
if len(k):
    eu, ev = o[k, 0] - 0.5, o[k, 1] - 0.5
    rr = np.hypot(eu, ev) / (1.13 if SK_ else 1); ang = np.arctan2(ev, eu)   # (the coloured ring is 11.8 mm across in life; ours stood at 10.4)
    scl = lin('#bfb4a4')[None] * np.ones((len(k), 1))
    red = ss(0.135, 0.235, rr)
    scl *= (1 - red[:, None] * (1 - np.array([0.66, 0.49, 0.45])[None]))   # (toward the corners the white is redder and darker)
    vein = vnoise(np.stack([ang * 9, rr * 40, np.zeros_like(rr)], 1))
    scl *= 1 - (0.12 * red * ss(0.62, 0.8, vein))[:, None] * np.array([0, 1, 1])[None]
    v2_ = vnoise(np.stack([ang * 16 + 2.2 * vnoise(np.stack([ang * 5, rr * 26, np.full_like(rr, 9.0)], 1)), rr * 9, np.full_like(rr, 2.0)], 1)); scl *= 1 - (.5 * np.clip(red + .15, 0, 1) * np.clip(1 - np.abs(v2_ - .5) * 16, 0, 1))[:, None] * np.array([.25, 1, .95])[None]   # (fine vessels from the corners in)
    ic_ = lin(job['iris']); il_ = float(ic_ @ np.array([.3, .6, .1])); ic_ = ic_ * max(1.0, 0.042 / max(il_, 1e-4)) # (the darkest brown still parts from the pupil)
    if SK_: hu_ = np.random.default_rng(int(rng_seed) * 7 + 11).uniform(-1, 1, 3); ic_ = ic_ * (1 + .28 * hu_[0]) * (1 + np.array([.10, .02, -.12]) * hu_[1])   # (no two pairs the same brown)
    if SK_: gl_ = float(ic_ @ np.array([.3, .6, .1])); ic_ = gl_ + (ic_ - gl_) * .68   # (a brown iris is a dull brown: at full strength it stood orange)
    iris = ic_[None] * np.ones((len(k), 1))
    fib = vnoise(np.stack([ang * 38, rr * 18, np.zeros_like(rr)], 1)) - 0.5
    fib2 = vnoise(np.stack([ang * 90, rr * 6 + 3, np.zeros_like(rr)], 1)) - 0.5
    iris *= (1 + 0.55 * fib + 0.3 * fib2)[:, None]
    iris *= (1 + 0.45 * np.exp(-((rr - 0.052) / 0.011) ** 2))[:, None]  # lighter collarette
    iris *= (1 - 0.65 * ss(0.102, 0.125, rr))[:, None]  # limbal ring
    if SK_:   # the fibres: light spokes over a darker ground, a paler ring half way out, no two sectors alike
        f3 = vnoise(np.stack([ang * 24 + 3 * vnoise(np.stack([rr * 60, ang * 3, np.zeros_like(rr)], 1)), rr * 9, np.full_like(rr, 4.0)], 1)); iris *= (.72 + .75 * ss(.35, .8, f3) * ss(.03, .06, rr) + .35 * np.exp(-((rr - .085) / .02) ** 2))[:, None] * np.array([1.0, .97, .92])[None]
    if SK_: iris *= (1 - .42 * ss(-.03, .09, ev) + .3 * ss(.01, -.085, ev))[:, None]   # (the lid and lashes shade its top; light bent through the cornea falls on the bottom)
    pupil = 1 - ss(0.034, 0.04, rr)
    iris = iris * (1 - pupil[:, None]) + np.array([0.006, 0.005, 0.005])[None] * pupil[:, None]
    wI = 1 - ss(0.1225, 0.131, rr)  # (the iris 11.7 mm across: it filled half the opening)
    col[k] = scl * (1 - wI[:, None]) + iris * wI[:, None]
    # lid contact shadow (what ICT's occlusion film does): darken the eye under the upper lid
    # margin (~3 mm) and, less, above the lower one; lid heights by x from the lid contour
    ek = p[k]
    shade = np.ones(len(k))
    for side, ec in (('L', job['eyes']['L']), ('R', job['eyes']['R'])):
        pts = np.array(job['lids'][side])
        if not len(pts): continue
        sel = (np.abs(ek[:, 0] - ec[0]) < 0.02) & (ek[:, 2] > ec[2])
        up = pts[pts[:, 1] > ec[1] - 0.002]; lo = pts[pts[:, 1] <= ec[1] - 0.002]
        def lidY(src, x, pick):
            o = np.argsort(src[:, 0]); return np.interp(x, src[o, 0], src[o, 1])
        x = ek[sel, 0]
        uY = lidY(up, x, max) if len(up) > 1 else np.full(len(x), ec[1] + 0.01)
        lY = lidY(lo, x, min) if len(lo) > 1 else np.full(len(x), ec[1] - 0.01)
        y = ek[sel, 1]
        sh = 1 - 0.72 * ss(0.0045, 0.0, uY - y) - 0.35 * ss(0.0028, 0.0, y - lY)
        # corners: the canthi sit in shadow
        span = np.maximum(1e-4, (np.max(pts[:, 0]) - np.min(pts[:, 0])) / 2); cx = (np.max(pts[:, 0]) + np.min(pts[:, 0])) / 2
        sh *= 1 - 0.35 * ss(0.7, 1.0, np.abs(x - cx) / span)
        shade[np.nonzero(sel)[0]] = np.clip(sh, 0.25, 1)
    # (both eyes share this cell, so a lid's shadow painted here lies wrong on the other one: headMesh lays it on the eyeball itself)
    if not SK_: col[k] *= shade[:, None]

# the face's map and the scalp's meet in a line from the ear down the neck, and the photograph's tones ended on it: a straight seam. Over the last
# centimetres of the face's side its colour, height by height, goes over into what the scalp's side has
if SK_:
    sc_ = (r == SCALP) & (hairM < .15) & (p[:, 1] < eyeY - .03) & (skinMask > .5)
    if sc_.sum() > 200:
        e_ = np.minimum(u, 1 - u); w_ = ss(.115, .012, e_) * isF * ss(eyeY - .02, eyeY - .045, p[:, 1]) * skinMask; bn_ = lambda y: np.clip(((y - p[sc_, 1].min()) / .006).astype(int), 0, None)
        k_ = bn_(p[sc_, 1]); m_ = k_.max() + 1; cn_ = np.bincount(k_, minlength=m_); have_ = np.nonzero(cn_ > 5)[0]; idx_ = np.clip((p[:, 1] - p[sc_, 1].min()) / .006, 0, m_ - 1)
        tg_ = np.stack([np.interp(idx_, have_, (np.bincount(k_, col[sc_][:, c_], minlength=m_) / np.maximum(cn_, 1))[have_]) for c_ in range(3)], 1)
        lo_ = np.array([.3, .6, .1]); fine_ = np.clip((col @ lo_) / np.maximum(1e-4, float(np.median((col @ lo_)[w_ > .3])) if (w_ > .3).any() else 1), .75, 1.3)
        col = col * (1 - w_[:, None]) + tg_ * (1 + (fine_ - 1) * .5)[:, None] * w_[:, None]

# --- height field -> normals -----------------------------------------------------------------
H = np.zeros(N); RELIEF = float(job.get('relief', 1.0))
pores = vnoise(p * 1100) ; pores2 = vnoise(p * 1700 + 5)
poreDen = (0.55 + 0.6 * np.maximum(noseM, cheekM * 0.8) + 0.2 * blob(u, v, 0.5, 0.86, 0.2, 0.05)) * (1 - lipM) * (1 - 0.7 * eyeM) * (1 - hairM) * skinMask
H -= poreDen * (np.where(isF, 0.35 * float(job.get('pores', 1.7)), 1.0) if SK_ else 1.0) * (0.9 * np.maximum(0, pores - 0.62) + 0.35 * np.maximum(0, pores2 - 0.6))
H += 0.06 * (fbm(p + 2.2, 700, 2) - 0.5) * skinMask
lipLines = np.sin(2 * np.pi * (u - 0.5) / 0.0022 + 3 * vnoise(p * 600)) * lipM * (0.6 + 0.4 * ss(0.002, 0.015, np.maximum(dv, 0)))
H += 0.12 * lipLines
if not SK_: H += 0.05 * np.sin(2 * np.pi * v / 0.011 + 2 * vnoise(p * 150)) * ss(0.8, 0.83, v) * (1 - ss(0.87, 0.9, v)) * isF
H += 0.15 * (stip - 0.5) * hairM
H += 0.9 * H_detail  # the photo detail's pores also as relief
H -= 1.1 * scarM
if oldL is not None: H -= 1.7 * oldL * (W / 2048) ** .35
Himg = np.zeros((W, W)); Himg[ii] = H
# gradients only between filled texels (cells never see each other)
gx = np.zeros((W, W)); gy = np.zeros((W, W))
okx = filled[:, 1:] & filled[:, :-1]; oky = filled[1:, :] & filled[:-1, :]
dxs = np.where(okx, Himg[:, 1:] - Himg[:, :-1], 0); dys = np.where(oky, Himg[1:, :] - Himg[:-1, :], 0)
gx[:, 1:] += dxs * 0.5; gx[:, :-1] += dxs * 0.5; gy[1:, :] += dys * 0.5; gy[:-1, :] += dys * 0.5
k_s = 1.4 * (W / 2048)
nx, ny = -gx * k_s, gy * k_s  # image y runs down = -v
if SK_:   # the photo's relief: slopes added (its y runs as ours)
    rx, ry = np.zeros((W, W)), np.zeros((W, W)); g_ = RELIEF * (1 - .6 * hairM); rx[ii], ry[ii] = SK_['nrm'][:, 0] * g_, SK_['nrm'][:, 1] * g_; nx += rx; ny += ry
nz = np.ones_like(nx)
l = np.sqrt(nx * nx + ny * ny + nz * nz)
nmap = np.stack([nx / l, ny / l, nz / l], -1) * 0.5 + 0.5

def dilate(img, mask, it=12):
    img = img.copy(); m = mask.copy()
    for _ in range(it):
        acc = np.zeros_like(img); cnt = np.zeros(m.shape)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            sm = np.roll(m, (dy, dx), (0, 1)); si = np.roll(img, (dy, dx), (0, 1))
            acc += si * sm[..., None]; cnt += sm
        new = (~m) & (cnt > 0)
        img[new] = acc[new] / cnt[new][:, None]; m = m | new
    return img
# --- packed surface data (the card texture's RGB on non-lash texels): roughness, cavity, skin weight
rough = np.full(N, 0.55 if SK_ else 0.6)   # (docs/refs/faces.md 2.3, 3.2: the broad lobe about 0.51, the nose smoothest)
tzone = np.maximum(blob(u, v, 0.5, 0.84, 0.12, 0.06), blob(u, v, 0.5, 0.62, 0.05, 0.1)) * isF
rough -= (0.09 if SK_ else 0.06) * tzone + (0.05 * noseM if SK_ else 0)
rough += 0.04 * cheekM
rough = rough * (1 - lipM) + (0.53 - 0.07 * lipInner) * lipM   # (at .42 to .30 closed lips took four times the cheek's sky: gray-violet on deep skin)
rough += 0.06 * (fbm(p + 9.1, 120, 2) - 0.5) * skinMask
if SK_: rough += (.10 * (fbm(p + 77, 60, 2) - .5) - .035 * ridge + .03 * low_ + .02 * eyeM) * (1 - lipM) * isF     # (oil lies in patches, and on the high planes)
if SK_: rough -= np.clip(0.085 * SK_['gloss'], -.12, .14) * (1 - lipM) * isF
rough = np.where(hairM > 0.5, 0.6, rough) - 0.12 * scarM
rough = rough * (1 - rimM) + .15 * rimM   # (under 0.12 the material takes a texel for eyeball)
rough[r == EYE] = 0.06
rough[r == TEETH] = 0.3; rough[r == GUMS] = 0.28; rough[r == MOUTH] = 0.35; rough[r == SOCKET] = 0.25
cav = np.ones(N)
if SK_ and os.path.exists(job['cavity']):   # measured (tools/faces/cavity.py)
    cm_ = np.asarray(Image.open(job['cavity']).convert('L')).astype(np.float64) / 255; cu_ = np.clip(u * 1024 - .5, 0, 1022.99); cv_ = np.clip((1 - v) * 1024 - .5, 0, 1022.99); ax_, ay_ = cu_.astype(int), cv_.astype(int); bx_, by_ = cu_ - ax_, cv_ - ay_
    ao_ = (cm_[ay_, ax_] * (1 - bx_) + cm_[ay_, ax_ + 1] * bx_) * (1 - by_) + (cm_[ay_ + 1, ax_] * (1 - bx_) + cm_[ay_ + 1, ax_ + 1] * bx_) * by_
    lipZ_ = blob(u, v, .5, .43, .115, .075) > .3; ao_ = np.where(lipZ_, np.maximum(ao_, .55), ao_); cav = np.where(isF, np.clip(.04 + .96 * ao_ ** 1.5, 0, 1), 1.0)
else: cav -= 0.25 * alarM
lipSlit = np.where(inner, .8, np.exp(-(np.maximum(dv, 0) / .0022) ** 2)) * isF * inX   # where the lips touch: the darkest line of the mouth, no sky in it
if SK_: cav *= 1 - .55 * lipSlit
cav[r == MOUTH] = 0.45; cav[r == SOCKET] = 0.7
skw = np.where(skinMask | (r == GUMS) | (r == MOUTH) | (r == SOCKET), 1.0, 0.0)
pk = np.zeros((W, W, 3)); pk[ii] = np.stack([rough, cav, skw], 1)
pk = dilate(pk, filled)

# --- write (with gutter dilation so mips and bilinear never pull in empty texels) -------------
cimg = np.zeros((W, W, 3)); cimg[ii] = col
cimg = dilate(cimg, filled); nimg = dilate(nmap, filled)
nimg[~filled & (nimg.sum(-1) == 0)] = [0.5, 0.5, 1]
srgb = np.where(cimg <= 0.0031308, 12.92 * cimg, 1.055 * np.clip(cimg, 0, None) ** (1 / 2.4) - 0.055)
Image.fromarray(np.clip(srgb * 255 + 0.5, 0, 255).astype(np.uint8)).save(job['out'] + '_c.webp', 'WEBP', quality=88)
Image.fromarray(np.clip(nimg * 255 + 0.5, 0, 255).astype(np.uint8)).save(job['out'] + '_n.webp', 'WEBP', quality=90)

# --- lash opacity (cards): ICT's lash strips are six bands per eye in v (upper three, lower three),
# u runs along the lid; root at the band's top edge. Individual hairs, tapered, with length jitter.
oimg = np.zeros((W, W, 4))
c0, s0 = 0.75, 0.25
ys, xs = np.mgrid[0:W, 0:W]
U_ = (xs + 0.5) / W; V_ = 1 - (ys + 0.5) / W
fu = ((U_ - c0) / s0 - 0.006) / 0.988; fv = ((V_ - 0.25) / s0 - 0.006) / 0.988
inC = (fu >= 0) & (fu <= 1) & (fv >= 0) & (fv <= 1)
band = np.clip(np.floor(fv * 6), 0, 5); t = fv * 6 - band          # t: 0 tip .. 1 root
upper = band >= 3
NH = np.where(upper, 110.0, 70.0)
lean = np.where(upper, 0.6, -0.4) * (1 - t)                        # hairs fan toward the outer corner
ph = fu * NH + lean * (fu - 0.5) * 2
i = np.floor(ph)
def h1(a): x = np.sin(a * 91.7 + band * 13.1) * 43758.5; return x - np.floor(x)
jit = h1(i) - 0.5
d = np.abs(ph - i - 0.5 - 0.35 * jit)
man = float(job.get('lipSat', 1.0)) < 0.6   # (a man's lashes: shorter, sparser)
length = (np.where(upper, 0.55, 0.35) + np.where(upper, 0.45, 0.4) * h1(i + 0.37)) * (0.68 if man else 0.85)
length *= 0.45 + 0.55 * np.sin(np.pi * np.clip(fu, 0, 1)) ** 0.5   # shorter at the corners
width = 0.22 * (0.25 + 0.75 * t)
a = (1 - ss(width * 0.6, width, d)) * ss(1 - length - 0.05, 1 - length + 0.05, t) * inC
a *= (h1(i + 0.71) > np.where(upper, 0.28 if man else 0.12, 0.6 if man else 0.4))                 # gaps, more on the lower lid
lc_ = lin(job['brow']); lc_ = lc_ * min(1.0, .02 / max(1e-4, float(lc_ @ np.array([.3, .6, .1]))))   # (lashes stay dark when brows go white)
oimg[..., :3] = np.where(inC[..., None], lc_[None, None] * 0.6, pk)
oimg[..., 3] = np.clip(a * 1.15, 0, 1)
srgbO = np.where(oimg[..., :3] <= 0.0031308, 12.92 * oimg[..., :3], 1.055 * oimg[..., :3] ** (1 / 2.4) - 0.055)
Image.fromarray(np.clip(np.concatenate([srgbO, oimg[..., 3:]], -1) * 255 + 0.5, 0, 255).astype(np.uint8), 'RGBA').save(job['out'] + '_o.webp', 'WEBP', quality=90, exact=True)
print('wrote', job['out'] + '_c.webp', job['out'] + '_n.webp', job['out'] + '_o.webp')

# --- per-vertex hair weight (runtime coil shells grow from the scalp where this is > 0) -------
vu, vv = orig[:, 0], orig[:, 1]
vF = reg == FACE; vS = reg == SCALP
au_ = np.abs(vu - 0.5)
hlv = np.where(au_ < 0.3, 0.912 - 0.028 * (au_ / 0.2) ** 2, 0.849 - (au_ - 0.3) * 1.35)
earV = ss(0.12, 0.09, np.minimum(vu, 1 - vu)) * ss(0.44, 0.48, vv) * ss(0.71, 0.67, vv)
hwF = ss(hlv - 0.002, hlv + 0.03, vv) * (1 - earV) * vF
# nape: a soft, slightly V-shaped line (lower at the middle), jittered, fading over ~3 cm
napeY = eyeY - 0.07 - 0.012 * np.exp(-(pos[:, 0] / 0.03) ** 2) + 0.006 * (vnoise(pos * 180) - 0.5)
hwS = ss(napeY, napeY + 0.03, pos[:, 1]) * vS
hw = np.maximum(hwF, hwS)
if job.get('pattern') == 'horseshoe':
    hw = hw * (1 - ss(crownCut(pos) - 0.012, crownCut(pos) + 0.004, pos[:, 1]))
# brows (same arcs as the albedo, on vertices): short shells grow there at runtime
def browV(side):
    cu = 0.3475 if side < 0 else 0.6525
    t = ((cu - vu) if side < 0 else (vu - cu)) / 0.0775
    vb = 0.769 + 0.011 * (1 - np.clip(t, -1, 1) ** 2) - 0.004 * np.clip(-t, 0, 1)
    th = 0.012 + 0.006 * np.clip(-t, 0, 1) - 0.005 * np.clip(t, 0, 1)
    return ss(-1.1, -0.9, t) * (1 - ss(0.88, 1.06, t)) * (1 - ss(th * 0.5, th * 1.15, np.abs(vv - vb)))
bw = np.maximum(browV(-1), browV(1)) * vF
json.dump({'hair': [int(round(x * 255)) for x in hw], 'brow': [int(round(x * 255)) for x in bw]}, open(job['out'] + '_hair.json', 'w'))
print('brow vertices', int((bw > 0.01).sum()))
print('hair vertices', int((hw > 0.01).sum()))
