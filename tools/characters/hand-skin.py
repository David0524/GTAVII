"""The skin of hands and forearms, painted from anatomy: wrinkles over the knuckles, creases inside the fingers, the palm's lines, tendons, veins, the
elbow's folds; redder knuckles, paler palms. Everybody shares the body's skin picture, so one painting serves all: the material (render/materials.ts)
tints it by the person's own skin and age. Our own work, nothing taken from anywhere.
  npx tsx tools/characters/hand-skin-export.ts DIR; python hand-skin.py DIR public/characters/hand_skin.webp [preview.png]
Picture 1024 x 2048, v up: below, the hand (0.5622 + |u - 0.5622|, 0.565..0.768 x 0.006..0.209 of the skin picture); above, the arm (0.3805 + |..|, 0.500..0.760 x 0.700..0.960).
R height, 0.5 = 0, +-1.2 mm; G lightness, 0.5 = 1; B redness, 0.5 = 0 (veins below); A palm, 0.25 = none."""
import sys, json, numpy as np; sys.path.insert(0, __file__.rsplit('/', 1)[0] + '/drape')
from finish import raster, vnormals; from scipy import ndimage; from scipy.spatial import cKDTree; from PIL import Image
d, out = sys.argv[1] + '/', sys.argv[2]; R = lambda n, t: np.fromfile(d + n, t); JN = json.load(open(d + 'meta.json'))['joints']; ji = {n: i for i, n in enumerate(JN)}
P = R('pos.f32', 'f4').reshape(-1, 3).astype(float); src = R('src.u16', 'u2').astype(int); uv = R('uv.f32', 'f4').reshape(-1, 2).astype(float); I = R('idx.u32', 'u4').reshape(-1, 3).astype(int); sj = R('sj.u8', 'u1').reshape(-1, 4); sw = R('sw.u8', 'u1').reshape(-1, 4) / 255.; J = R('joints.f32', 'f4').reshape(-1, 3).astype(float)
nv = vnormals(P, src[I]); full = np.zeros((len(P), len(JN))); [np.add.at(full, (np.arange(len(P)), sj[:, c]), sw[:, c]) for c in range(4)]
unit = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12); sm = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1)); jp = lambda n: J[ji[n + '_l']]; W = 1024; rng = np.random.default_rng(74)
def noise(p, f, seed=0):
    """smooth noise in space, -1..1: f waves a metre"""
    q = p * f + seed * 17.3; i = np.floor(q).astype(int); t = q - i; t = t * t * (3 - 2 * t); h = lambda a, b, c: (((a * 73856093) ^ (b * 19349663) ^ (c * 83492791) ^ (seed * 6542989)) % 10007) / 5003.5 - 1; r = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): r = r + h(i[:, 0] + a, i[:, 1] + b, i[:, 2] + c) * (t[:, 0] if a else 1 - t[:, 0]) * (t[:, 1] if b else 1 - t[:, 1]) * (t[:, 2] if c else 1 - t[:, 2])
    return r
wr, el, sh = jp('hand'), jp('lowerarm'), jp('upperarm'); along = unit(jp('middle_01') - wr); ac = unit(jp('index_01') - jp('pinky_01')); back = unit(np.cross(along, ac)); th = jp('thumb_03') - wr; back = -back if back @ th > 0 else back; ac = unit(ac - along * (ac @ along)) # (ac: from the little finger to the index; the back faces away from the thumb)
arm_ax = unit(wr - el); elb = unit(el - (sh + wr) / 2); fine = lambda p, c=0.0011: None
def paint(rect, keep):
    u0, u1, v0, v1 = rect; H = W; t = I[keep]; px = np.stack([(uv[:, 0] - u0) / (u1 - u0) * W, (uv[:, 1] - v0) / (v1 - v0) * H], 1); ti, bc = raster(px, t, W, H); m = ti >= 0; T = src[t[ti[m]]]; b = bc[m]
    L = lambda a: (a[T] * b[:, :, None]).sum(1); return m, L(P), unit(L(nv)), L(full)
def store(m, mm, light, red, palm):
    H = m.shape[0]; o = np.zeros((H, W, 4)) + [0.5, 0.5, 0.5, 0.25]; o[m] = np.stack([0.5 + mm / 2.4, 0.5 * light, 0.5 + red * 0.5, 0.25 + 0.75 * palm], 1); i = ndimage.distance_transform_edt(~m, return_indices=True, return_distances=False); return np.clip(o[i[0], i[1]], 0, 1)
groove = lambda s, w: np.exp(-(s / w) ** 2)
def cells(p, n, size, seed):
    """the skin's own fine mesh of furrows: distance to the border between two cells, 0 in the furrow"""
    lo, hi = p.min(0), p.max(0); k = int(np.prod((hi - lo + size) / size)); s = np.random.default_rng(seed); q = p[s.choice(len(p), min(len(p), int(len(p) * 0.03)), replace=False)]; keep = []; tr = cKDTree(q); alive = np.ones(len(q), bool)
    for i in range(len(q)):
        if alive[i]: keep.append(i); alive[tr.query_ball_point(q[i], size * 0.8)] = False
    D, _ = cKDTree(q[keep]).query(p, k=2); return D[:, 1] - D[:, 0]
# the ring round the wrist where the skin picture is cut: the two paintings are plain there, colour within 2 cm, relief within 8 mm
_h = (uv[:, 1] < 0.215) & (uv[:, 0] > 0.56); _a = (uv[:, 1] > 0.7) & (uv[:, 0] > 0.499) & (P[src][:, 0] > 0.05); CUT = np.intersect1d(src[_h], src[_a]); RING = P[CUT]; RING = cKDTree(np.concatenate([RING] + [(RING[i] * (1 - a) + RING[j] * a)[None] for i in range(len(RING)) for j in np.argsort(np.linalg.norm(RING - RING[i], axis=1))[1:3] for a in np.linspace(0.1, 0.9, 9)])) # (its points and the way to their neighbours)
def to_cut(p): D = RING.query(p)[0]; return sm(D / 0.020), sm((D - 0.0008) / 0.008)
lkeep = np.array([P[src[I]][:, :, 0].min(1) > 0.05]).ravel()
# ---- the hand ----
m, p, n, w = paint((0.565, 0.768, 0.006, 0.209), lkeep & (uv[I][:, :, 1].max(1) < 0.215) & (uv[I][:, :, 0].min(1) > 0.56)); h = np.zeros(len(p)); li = np.ones(len(p)); re = np.zeros(len(p)); up = n @ back; dors, vol = sm((up - 0.05) / 0.5), sm((-up - 0.05) / 0.5); warp = noise(p, 220, 1) * 0.0006 + noise(p, 600, 2) * 0.00025
wob = noise(p, 90, 3); FW = {}
for f in ('thumb', 'index', 'middle', 'ring', 'pinky'):
    js = [jp(f'{f}_0{k}') for k in (1, 2, 3)]; wt = w[:, [ji[f'{f}_0{k}_l'] for k in (1, 2, 3)]].sum(1); own = sm((wt - 0.25) / 0.5); FW[f] = own; e = unit(js[2] - js[1]); tip = js[2] + e * np.linalg.norm(js[2] - js[1]) * 0.85
    side = unit(np.cross(e, back)) if f != 'thumb' else unit(np.cross(e, unit(back * 0.35 - ac * 0.94))); fb = unit(np.cross(side, e)); fb = fb if fb @ (back if f != 'thumb' else back * 0.5 + ac * 0.2) > 0 else -fb; D_ = sm(((n @ fb) - 0.0) / 0.55); V_ = sm((-(n @ fb) - 0.0) / 0.5); size = {'thumb': 1.15, 'pinky': 0.8}.get(f, 1.0)
    for k, (c, lines, reach, depth) in enumerate(((js[1], 7, 0.0085, 0.34), (js[2], 4, 0.0046, 0.22))):
        ax = unit((js[2] if k == 0 else tip) - js[0 if k == 0 else 1]); s = (p - c) @ ax; x = (p - c) @ side; s0 = np.linspace(-1, 1, lines) * reach * size
        for i, a in enumerate(s0): # wrinkles over the joint: bowed away from its middle, each broken and wandering in its own way
            bow = np.sign(a + 1e-9) * abs(a) / reach * (x / 0.0075) ** 2 * -0.0022; q = s - a - bow - warp * 1.3; h -= own * D_ * depth * (0.55 + 0.45 * rng.random()) * groove(q, 0.00042 + 0.0002 * rng.random()) * sm(1.35 - abs(x) / (0.0078 * size)) * (0.65 + 0.5 * noise(p, 260, 20 + i + 9 * k))
        bump = groove(np.hypot(s, x * 0.8), reach * 1.1 * size); h += own * D_ * 0.20 * bump; li *= 1 - own * D_ * 0.17 * bump * (1 + 0.3 * wob); re += own * D_ * 0.42 * bump
        for a, dp in (((-0.0009, 0.55), (0.0014, 0.40)) if k == 0 else ((0.0, 0.5),)): h -= own * V_ * dp * groove(s - a * size - warp, 0.00055); re += own * V_ * 0.25 * groove(s - a * size, 0.0011); li *= 1 - own * V_ * 0.10 * groove(s - a * size - warp, 0.0007)
    c = js[0]; ax = unit(js[1] - js[0]); s = (p - c) @ ax; x = (p - c) @ side
    if f != 'thumb':
        k_ = groove(np.hypot(s + 0.001, x * 0.9), 0.0085); h += dors * 0.55 * k_; re += dors * 0.38 * k_; li *= 1 - dors * 0.12 * k_ * (1 + 0.4 * wob)
        for i, a in enumerate(np.linspace(-0.006, 0.006, 5)): h -= dors * 0.13 * groove(s - a - warp * 2.2 - a * (x / 0.012) ** 2 * -0.4, 0.0005) * sm(1.4 - abs(x) / 0.0085) * (0.6 + 0.6 * noise(p, 200, 60 + i))
        b_ = 0.020 * size; h -= own * V_ * 0.55 * groove(s - b_ - warp, 0.0006); re += own * V_ * 0.2 * groove(s - b_, 0.0012) # (where the finger leaves the palm)
        a_ = unit(c - wr); L_ = np.linalg.norm(c - wr); s_ = (p - wr) @ a_ / L_; x_ = np.linalg.norm(np.cross(p - wr, a_), axis=1); h += dors * 0.62 * groove(x_, 0.0023) * sm((s_ - 0.25) / 0.3) * sm((1.0 - s_) / 0.12) # the tendon to it
    tipw = own * sm((((p - js[2]) @ e) / np.linalg.norm(tip - js[2]) - 0.35) / 0.5); re += 0.22 * tipw
# the palm's lines, in the palm's own measures: x 0 at the little finger's side .. 1 at the index's, y 0 at the wrist .. 1 at the fingers
kn = (jp('index_01') - jp('pinky_01')) @ ac; X = ((p - jp('pinky_01')) @ ac) / kn; Y = ((p - wr) @ along) / ((jp('middle_01') - wr) @ along)
def line(pts, width, depth, tint=0.5):
    global h, re, li
    from scipy.interpolate import CubicSpline
    q = np.array(pts, float); t = np.linspace(0, 1, len(q)); c = CubicSpline(t, q)(np.linspace(0, 1, 240)); scale = np.array([kn, (jp('middle_01') - wr) @ along]); D, i = cKDTree(c * scale).query(np.stack([X, Y], 1) * scale + np.stack([warp, warp[::-1] * 0], 1) * 1.6); e = np.minimum(i, 239 - i) / 239; a = sm(e / 0.10); h -= vol * depth * a * groove(D, width); re += vol * tint * 0.45 * a * groove(D, width * 2.2); li *= 1 - vol * 0.12 * a * groove(D, width * 1.4)
line([(-0.28, 0.72), (0.1, 0.70), (0.5, 0.78), (0.85, 0.97)], 0.00075, 0.62); line([(1.32, 0.66), (0.9, 0.60), (0.4, 0.50), (-0.05, 0.36)], 0.00075, 0.58); line([(1.32, 0.66), (0.95, 0.52), (0.66, 0.28), (0.60, 0.04)], 0.0008, 0.68)
for i in range(16): x_, y_ = rng.uniform(-0.1, 1.05), rng.uniform(0.15, 0.95); a_ = rng.uniform(-1.2, 1.2); l_ = rng.uniform(0.08, 0.2); line([(x_, y_), (x_ + l_ * np.cos(a_), y_ + l_ * np.sin(a_) * 0.6), (x_ + 2 * l_ * np.cos(a_ + 0.3), y_ + 1.6 * l_ * np.sin(a_ + 0.2))], 0.0004, 0.20, 0.2)
s = (p - wr) @ along
for a, dp in ((0.004, 0.5), (-0.004, 0.42), (-0.011, 0.25)): h -= vol * dp * groove(s - a - warp * 2, 0.0006)
for a in np.linspace(-0.012, 0.010, 6): h -= dors * 0.12 * groove(s - a - warp * 4, 0.0006) * (0.5 + 0.7 * noise(p, 150, 80)) # (the wrist's back)
def veins(p, n, side, roads, base, width):
    """vessels under the skin: each road a wandering line through given places, thinning out at its ends"""
    v = np.zeros(len(p))
    from scipy.interpolate import CubicSpline
    for r in roads:
        q = np.array([base(*a) for a in r]); t = np.linspace(0, 1, len(q)); c = CubicSpline(t, q)(np.linspace(0, 1, 260)); D, i = cKDTree(c).query(p + n * (noise(p, 60, 91) * 0.0004)[:, None] + side * (noise(p, 110, 90) * 0.0016)[:, None]); a_, z_ = i / 259, (259 - i) / 259; e = np.minimum(1 if len(r[0]) == 1 else a_, 1 if len(r[-1]) == 2 and r[-1][1] <= 0.05 and base is on_back else z_); v = np.maximum(v, groove(D, width * (0.8 + 0.3 * noise(p, 40, 92))) * sm(e / 0.12))
    return v
def on_back(x, y):
    q = jp('pinky_01') + ac * kn * x; q = q - along * ((q - wr) @ along) + along * (y * ((jp('middle_01') - wr) @ along)); c = np.where((np.abs(X - x) < 0.05) & (np.abs(Y - y) < 0.05) & (up > 0.2))[0]; return p[c[np.argmin((X[c] - x) ** 2 + (Y[c] - y) ** 2)]] if len(c) else q
v = veins(p, n, ac, [[(0.17, 0.92), (0.12, 0.72), (0.28, 0.55), (0.24, 0.32), (0.10, 0.05)], [(0.5, 0.9), (0.46, 0.74), (0.28, 0.55)], [(0.83, 0.92), (0.78, 0.72), (0.62, 0.60), (0.46, 0.74)], [(0.62, 0.60), (0.72, 0.38), (0.80, 0.18), (0.86, 0.02)], [(0.24, 0.32), (0.45, 0.20), (0.5, 0.02)], [(1.15, 0.55), (0.95, 0.38), (0.80, 0.18)]], on_back, 0.0016) * dors
u_ = np.clip(0.55 + 0.75 * noise(p, 38, 93), 0.12, 1); h += 0.21 * v * u_; re -= 0.30 * v * (0.4 + 0.6 * u_); li *= 1 - 0.06 * v # (a vein comes and goes; most of it is colour)
c_ = cells(p, n, 0.0013, 5); h -= (0.075 * dors + 0.03 * vol) * np.exp(-(c_ / 0.00022) ** 2); mott = noise(p, 45, 7) * 0.5 + noise(p, 130, 8) * 0.5; li *= 1 + 0.055 * mott; re += 0.10 * noise(p, 60, 9) + vol * 0.12 * (noise(p, 170, 10) + 0.4)
ENDS = [on_back(x_, 0.02) for x_ in (0.10, 0.86, 0.50)] # (where the veins leave the hand: the arm's go on from there)
seam, rel = to_cut(p); li = 1 + (li - 1) * seam; re *= seam; h *= rel # (at the wrist, where the two paintings meet, both are plain)
palm = sm((-(up) + 0.12) / 0.42); palm = np.maximum(palm, sum(FW[f] for f in FW) * sm((-up + 0.25) / 0.5)); palm *= seam; hand = store(m, h, li, re, palm)
# ---- the arm ----
m, p, n, w = paint((0.500, 0.760, 0.700, 0.960), lkeep & (uv[I][:, :, 1].min(1) > 0.70) & (uv[I][:, :, 0].min(1) > 0.499)); h = np.zeros(len(p)); li = np.ones(len(p)); re = np.zeros(len(p)); s = (p - el) @ arm_ax; La = np.linalg.norm(wr - el); f_ = s / La; out_, in_ = sm((n @ elb - 0.1) / 0.6), sm((-(n @ elb) - 0.1) / 0.6); up = n @ back; warp = noise(p, 120, 1) * 0.0012 + noise(p, 420, 2) * 0.0003
for i, (a, dp) in enumerate(((-0.002, 0.30), (0.008, 0.13))): b_ = np.clip(0.55 + 0.8 * noise(p, 55, 50 + i), 0, 1) * sm((-(n @ elb) - 0.45) / 0.45); h -= b_ * dp * groove(s - a - warp * 2.5, 0.0009); re += b_ * dp * 0.25 * groove(s - a, 0.0025); li *= 1 - b_ * dp * 0.10 * groove(s - a - warp * 2.5, 0.0014) # (the fold inside a straight arm: one faint line that breaks off, a fainter one beside it. Drawn round the arm in three lines they looked like bangles)
for i, a in enumerate(np.linspace(-0.020, 0.014, 8)): h -= out_ * 0.42 * groove(s - a - warp * 2.2, 0.0011) * (0.6 + 0.5 * noise(p, 90, 30 + i))
k_ = out_ * groove(np.linalg.norm(p - (el + elb * 0.03), axis=1), 0.030); li *= 1 - 0.13 * k_; re += 0.28 * k_; h += 0.3 * k_
ring = np.arctan2(n @ unit(np.cross(arm_ax, back)), up)
def on_arm(f, a=None):
    if a is None: return ENDS[f]
    c = np.where((abs(f_ - f) < 0.05) & (abs(np.angle(np.exp(1j * (ring - a)))) < 0.35))[0]; c = c if len(c) else np.where(abs(f_ - f) < 0.08)[0]; return p[c[np.argmin((f_[c] - f) ** 2 * 9 + np.angle(np.exp(1j * (ring[c] - a))) ** 2)]]
v = veins(p, n, unit(np.cross(arm_ax, back)), [[(0,), (0.8, -0.9), (0.55, -1.5), (0.3, -2.2), (0.05, -2.7)], [(1,), (0.75, 1.1), (0.5, 1.7), (0.25, 2.3), (0.02, 2.8)], [(0.8, -0.9), (0.62, -0.3), (0.5, 0.4)], [(2,), (0.8, 0.2), (0.62, -0.3)], [(0.9, 3.0), (0.7, 2.8), (0.45, 3.1), (0.12, 2.9)], [(0.3, -2.2), (0.18, -2.7), (0.05, 3.1)]], on_arm, 0.0019) * sm(f_ / 0.08)
u_ = np.clip(0.45 + 0.85 * noise(p, 26, 93), 0.05, 1); h += 0.13 * v * u_; re -= 0.27 * v * (0.35 + 0.65 * u_); li *= 1 - 0.05 * v
for a in (-0.004, 0.004): x_ = (p - wr) @ ac - a; h += sm((-up - 0.2) / 0.5) * 0.45 * groove(x_, 0.0022) * sm((f_ - 0.55) / 0.3) # (the two tendons inside the wrist)
c_ = cells(p, n, 0.0017, 6); h -= 0.05 * np.exp(-(c_ / 0.0003) ** 2); li *= 1 + 0.05 * (noise(p, 30, 7) * 0.6 + noise(p, 110, 8) * 0.4); re += 0.10 * noise(p, 40, 9); seam, rel = to_cut(p); li = 1 + (li - 1) * seam; re *= seam; h *= rel; inner = sm((-up + 0.0) / 0.7) * sm(f_ / 0.1) * seam; li *= 1 + 0.05 * inner
edge = sm((s + 0.075) / 0.03); arm = store(m, h * edge, 1 + (li - 1) * edge, re * edge, 0.16 * inner * edge)
im = np.concatenate([hand, arm])[::-1]; a = np.round(im * 255).astype('u1'); Image.fromarray(a, 'RGBA').save(out, quality=90, method=6, exact=True); print('written', out, a.shape)
if len(sys.argv) > 3: g = np.gradient(im[..., 0]); s_ = np.clip(0.55 - g[1] * 9 + g[0] * 9, 0, 1); Image.fromarray(np.concatenate([np.repeat((s_ * 255).astype('u1')[..., None], 3, 2), a[..., :3]], 1)).save(sys.argv[3])
