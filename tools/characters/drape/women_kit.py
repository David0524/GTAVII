"""Women's hung clothes (women.py) as a kit.
  python women_kit.py <export dir> <kit id> <top.npz> [--skirt skirt.npz] [--slacks [trp.npz of trousers_kit.py]] [--tris n]
  python women_kit.py <export dir made with --kit K> <kit id> <outer.npz> --inner [--nocollar]     (a cardigan, coat, jacket or smock over kit K)"""
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0]); from finish import *
A = sys.argv[1:]; opt = lambda k, d=None: A[A.index('--' + k) + 1] if '--' + k in A and A.index('--' + k) + 1 < len(A) else d
d, KIT = os.path.abspath(A[0]), A[1]; o = Lead(d); tmp = f'{d}/{KIT}'; os.makedirs(tmp, exist_ok=True); idle = o.M['idle']; NJ = len(o.J); ji = o.ji
unit = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12); sm = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1)); full = lambda j, w: sum(np.eye(NJ)[j[:, c]] * w[:, c][:, None] for c in range(4))
IN = '--inner' in A; SL = '--slacks' in A; HP = opt('slacks'); HP = np.load(HP) if HP and HP.endswith('.npz') else None; lum = lambda c: c @ np.array([0.2126, 0.7152, 0.0722]); body = skin(idle, o.pos, o.sj, o.sw); Pb, Nb = samples(body, o.tri, vnormals(body, o.tri), 0.004); kb = cKDTree(Pb); hexc = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255; BASE = '#bab5ac'; parts = []
Wpx = 2048; Hpx = 1024 if SL or IN else 2048; V0 = 1024 if SL or IN else 0 # (pixels; with slacks the old kit's own half stays below)
def grid(ns, nr): return np.array([t for i in range(ns - 1) for r in range(nr - 1) for t in ((i * nr + r, (i + 1) * nr + r, i * nr + r + 1), ((i + 1) * nr + r, (i + 1) * nr + r + 1, i * nr + r + 1))])
def facing(P, G, n): return G if (vnormals(P, G) * n).sum() > 0 else G[:, ::-1]
kidle = skin(idle, o.kpos, o.ksj, o.ksw); kt = o.ktri[o.kslot[o.ktri[:, 0]] == 2] if SL else np.zeros((0, 3), int); ksw = full(o.ksj, o.ksw)
if HP: kidle, kt, ksw = skin(idle, HP['rest'], HP['sj'], HP['sw'] / 255.), HP['tri'], full(HP['sj'], HP['sw'] / 255.)
FAR = [ji[n] for n in ji if any(s in n for s in ('lowerarm', 'hand', 'thumb', 'index', 'middle', 'ring', 'pinky', 'Head', 'jaw', 'eye'))]; LEGS = [ji[n] for n in ji if any(s in n for s in ('thigh', 'calf', 'foot', 'ball'))]
class Hung:
    def __init__(s, f, slot, target, cover=None):
        z = np.load(f); s.z = z; s.slot = slot; s.what = str(z['what']); s.flat, s.panel = z['flat'], z['panel']; s.ids = sew_ids(len(s.flat), z['seams']); s.x = together(z['x'], s.ids); s.sewn = together(z['sewn'], s.ids); s.E = {k: z[k] for k in z.files if k[0] == 'e' and k[1].isdigit()}; s.tri = z['tri']; s.top = float(z['top']); s.start = z['start']; s.skirted = s.what != 'blouse'
        bS = skin(z['start'], o.pos, o.sj, o.sw); T, W, _ = closest(bS, o.tri, s.sewn); w = weights_at(o, T, W); w[np.ix_(~np.isin(s.panel, (3, 4)), FAR)] = 0
        # below the waist all of it hangs from the hips (the runtime's skirt bones take it from there)
        w[:, ji['pelvis']] += w[:, LEGS].sum(1); w[:, LEGS] = 0
        w /= w.sum(1, keepdims=True) + 1e-9; w = smooth(w, s.tri, s.ids, 40)
        if s.what == 'jacket' and os.path.basename(d.rstrip('/')).endswith('slacks'): # (over slacks the hem goes with the thighs under it: from the hips it cut through them at every step)
            q = skin(idle, o.kpos, o.ksj, o.ksw); t = o.ktri[o.kslot[o.ktri[:, 0]] == 2]; cw = full(o.ksj, o.ksw); t_, b_, _ = closest(q, t, s.x); hy_ = idle[ji['thigh_l']][1, :] @ np.r_[o.J[ji['thigh_l']], 1]
            a = (1 - sm((s.x[:, 1] - hy_ - 0.03) / 0.12))[:, None] * (~np.isin(s.panel, (3, 4)))[:, None]; w = smooth(w * (1 - a) + a * (cw[t[t_]] * b_[:, :, None]).sum(1), s.tri, s.ids, 12)
        if cover is not None: # (tucked tails go with what they are tucked into)
            q, t, cw = cover; t_, b_, _ = closest(q, t, s.x); tor = ~np.isin(s.panel, (3, 4)); a = (1 - sm((s.x[:, 1] - s.top) / 0.03))[:, None] * tor[:, None]; w = w * (1 - a) + a * (cw[t[t_]] * b_[:, :, None]).sum(1)
            tl = tor & (s.x[:, 1] < s.top - 0.002); Pq, Nq = samples(q, t, vnormals(q, t), 0.004); i_ = cKDTree(Pq).query(s.x[tl])[1]; e_ = ((s.x[tl] - Pq[i_]) * Nq[i_]).sum(1); s.x[tl] -= (np.maximum(e_ + 0.003, 0)[:, None] * Nq[i_]); s.x = together(s.x, s.ids) # (inside the band, everywhere)
            s.tri = s.tri[(s.x[s.tri][:, :, 1].max(1) > s.top - 0.03) | ~tor[s.tri[:, 0]]]
        hk = [k for k in ('e5_hemS', 'e5_hemS2', 'e6_hemS2', 'e6_hemS') if k in s.E] or [k for k in ('e0_hem', 'e0_hem2', 'e2_hem', 'e2_hem2', 'e1_hem') if k in s.E and s.what not in ('blouse',)]; lock = None
        if hk and s.what != 'shirtwaist' or 'e5_hemS' in s.E: s.x, lock = clean_edges(s.x, s.tri, s.ids, s.E, hk, wing=None if s.what in ('coat', 'shift', 'shirtwaist', 'skirt') else 0.006, sigma=0.05 if s.what in ('coat', 'shift', 'shirtwaist', 'skirt') else 0.035, level=s.what in ('coat', 'shift', 'shirtwaist', 'skirt')) # (a skirt's flare is no wing)
        if s.what in ('shift', 'shirtwaist'): # (the side seams as clean lines: over the hip they stood out in points)
            for k in ('e0_side', 'e0_side2', 'e5_side', 'e5_side2'):
                if k in s.E: s.x = clean_line(s.x, s.tri, s.ids, s.E[k], 0.03, keep=2, spread=9)[0]
        if 'e1_mid' in s.E and 'e0_mid' in s.E: # (the front underneath lies 5 mm in where the two overlap: reduced, it came through beside the buttons)
            for e_ in (s.E['e0_mid'], s.E['e1_mid']): # (the seam ran in a zigzag of 4 mm: the line it follows, not its every point)
                o_ = e_[np.argsort(s.flat[e_][:, 1])]; q_ = s.x[o_]; l_ = ndimage.gaussian_filter1d(q_, 3, axis=0, mode='nearest'); d_ = np.zeros_like(s.x); d_[o_, 0] = (l_ - q_)[:, 0]; n_ = np.bincount(s.ids, (np.abs(d_[:, 0]) > 0)); s.x = s.x + np.stack([np.bincount(s.ids, d_[:, c]) / np.maximum(n_, 1) for c in range(3)], 1)[s.ids]
            f_ = s.flat[s.E['e1_mid']]; near = np.abs(s.flat[:, 0] - np.interp(s.flat[:, 1], f_[np.argsort(f_[:, 1]), 1], f_[np.argsort(f_[:, 1]), 0])); a = (s.panel == 1) * (1 - sm((near - 0.03) / 0.035)) * sm((min(f_[:, 1].max(), float(s.z['nd']) - float(s.z['opening']) + 0.01 if 'opening' in s.z else 9) - s.flat[:, 1]) / 0.05)
            s.x = s.x - unit(smooth(seam_normals(s.x, s.tri, s.ids), s.tri, s.ids, 2)) * (0.0055 * a)[:, None]
            if 'opening' in s.z and slot == 1: # (round the top button both fronts lie nearly on the skin: it showed between them. The lower one 3 mm clear of it, the upper one 7)
                yo = float(s.z['nd']) - float(s.z['opening']); b = (s.panel < 2) * (1 - sm((near - 0.03) / 0.03)) * (1 - sm((np.abs(s.flat[:, 1] - yo + 0.03) - 0.05) / 0.04)); d_ = np.zeros_like(s.x)
                for q_, lo in ((1, 0.003), (0, 0.007)): m_ = (s.panel == q_) & (b > 0); d_[m_] = (offskin(s.x[m_], lo, 9) - s.x[m_]) * b[m_, None]
                s.x = s.x + d_; print('lifted off the skin at the top button', round(np.linalg.norm(d_, axis=1).max() * 1000, 1), 'mm')
        s.w = w; s.sj, s.sw = top4(w); s.x = iron(s.x, s.tri, s.ids); s.nrm = unit(smooth(seam_normals(s.x, s.tri, s.ids), s.tri, s.ids, 2)); lt = reduce(tmp, s.x, s.nrm, s.tri, target, lock=lock); s.used = np.unique(lt); s.re = np.full(len(s.x), -1); s.re[s.used] = np.arange(len(s.used)); s.lx = s.x[s.used]; s.lt = s.re[lt]; li = np.unique(s.ids[s.used], return_inverse=True)[1]; s.ln = seam_normals(s.lx, s.lt, li); s.Ps, s.Ns = samples(s.lx, s.lt, s.ln, 0.004); s.kd = cKDTree(s.Ps)
    def above(s, p, c, only=True): i = s.kd.query(p)[1]; dd = ((p - s.Ps[i]) * s.Ns[i]).sum(1); m = np.maximum(c - dd, 0) if only else c - dd; return p + np.reshape(m, (-1, 1)) * s.Ns[i]
    def under(s, p, c): i = s.kd.query(p)[1]; return s.Ps[i] - s.Ns[i] * c
def offskin(p, lo, hi): i = kb.query(p)[1]; dd = ((p - Pb[i]) * Nb[i]).sum(1); return p + (np.clip(dd, lo, hi) - dd)[:, None] * Nb[i]
FAB = 3
def part(xp, t, uvp, g, src, slot, fab=3, vc=1.0, hung=2, **kw):
    if IN and fab == 3: fab = FAB
    parts.append(dict(x=xp, tri=t, uvp=uvp, sj=g.sj[src] if g else kw['sj'], sw=g.sw[src] if g else kw['sw'], slot=slot, fab=fab, piece=0, role=0, hung=hung, vc=np.broadcast_to(vc, len(xp)).astype(float)))
G_ = []
if opt('skirt'): sk = Hung(opt('skirt'), 2, 1500); G_.append(sk)
TRIS = int(opt('tris', 3000)); cov = (sk.x, sk.tri, sk.w) if opt('skirt') else (kidle, kt, ksw) if SL else None
tp = Hung(A[2], 3 if IN else 1, TRIS, cov); G_.append(tp); what = tp.what; FAB = {'cardigan': 2, 'coat': 1, 'jacket': 0}.get(what, 3); jewel = what == 'shift'; allG = {id(g): g for g in G_}
# ---- the flat pieces packed ----
PH = 150; boxes = []
for g in G_:
    for k in np.unique(g.panel[np.unique(g.tri)]): v = np.unique(g.tri); v = v[g.panel[v] == k]; lo, hi = g.flat[v].min(0), g.flat[v].max(0); boxes.append((g, k, lo, hi - lo))
def pack(K):
    x = y = 6; row = 0; pos = []
    for g, k, lo, s in sorted(boxes, key=lambda b: -b[3][1]):
        w, h = s * K + 8
        if x + w > Wpx - 4: x = 6; y += row + 4; row = 0
        pos.append((g, k, lo, (x, y))); x += w; row = max(row, h)
    return pos if y + row < Hpx - PH - 6 else None
K = 2000.
while pack(K) is None: K *= 0.98
place = {(id(g), k): (lo, np.array(at)) for g, k, lo, at in pack(K)}; print('pixels per metre', round(K))
for g in G_:
    g.uv = np.zeros((len(g.flat), 2))
    for k in np.unique(g.panel):
        if (id(g), k) in place: lo, at = place[(id(g), k)]; m = g.panel == k; g.uv[m] = (g.flat[m] - lo) * K + at + [4, PH + 4]
PATCH = dict(collar=(8, 8, 620, 130), belt=(640, 8, 620, 46), metal=(1270, 8, 40, 40), button=(1320, 8, 40, 40), plain=(1370, 8, 60, 40), sbelt=(640, 64, 620, 60))
def patch(n, u, v): a = PATCH[n]; return np.stack([a[0] + 3 + np.asarray(u) * (a[2] - 6), a[1] + 3 + np.asarray(v) * (a[3] - 6)], -1).reshape(-1, 2)
# ---- the cloth itself ----
for g in G_:
    ao = shade(g.x, g.nrm, g.tri, [(body, o.tri)] + ([(kidle, kt)] if SL else []) + ([(kidle, o.ktri)] if IN else []) + [(h.x, h.tri) for h in G_ if h is not g]); ao[np.setdiff1d(np.arange(len(g.x)), np.unique(g.tri))] = 1; g.ao = smooth(together(ao[:, None], g.ids), g.tri, g.ids, 3)[:, 0]; g.med = np.median(g.ao[g.used]); part(g.lx, g.lt, g.uv[g.used], g, g.used, g.slot, vc=g.ao[g.used] / g.med)
jp = lambda n: (idle[ji[n]] @ np.r_[o.J[ji[n]], 1])[:3]
def turned(g, e, back, depth, closed=False):
    e = [v for v in e if g.re[v] >= 0]; p = g.x[e]; n = g.nrm[e]; r = np.stack([p, p - n * 0.0028, g.under(p + back * depth, 0.0045)], 1).reshape(-1, 3); part(r, grid(len(e), 3), patch('plain', np.repeat(np.linspace(0, 1, len(e)), 3), np.tile([0, 0.2, 1], len(e))), g, np.repeat(e, 3), g.slot, vc=np.tile([0.75, 0.6, 0.4], len(e)))
if what != 'skirt':
    for k, s in ((3, 'l'), (4, 'r')): e = tp.E[f'e{k}_cuff']; ax = unit(jp(('lowerarm_' if str(tp.z['sleeve']) == 'long' else 'upperarm_') + s) - tp.x[e].mean(0)); turned(tp, e, ax, 0.02)
for g in G_:
    for k in ('e5_hemS', 'e5_hemS2', 'e6_hemS', 'e6_hemS2') if 'e5_hemS' in g.E else ('e0_hem', 'e0_hem2', 'e2_hem', 'e2_hem2') if g.what == 'shift' else ('e0_hem', 'e1_hem', 'e2_hem', 'e2_hem2') if IN else (): turned(g, g.E[k], np.array([0, 1., 0]), 0.03)
# ---- neck: a collar with long points, or a facing ----
E = tp.E
if IN and what == 'cardigan': # (a band along both fronts and round the neck)
    loop = np.concatenate([E['e0_neck'], E['e2_neck'][::-1][1:], E['e2_neck2'][::-1][1:], E['e1_neck'][1:]]); turned(tp, loop, np.array([0, -1., 0]), 0.012)
    for k, s in (('e0_mid', 1.), ('e1_mid', -1.)): turned(tp, E[k], np.array([s, 0, 0]), 0.02)
elif jewel: loop = np.concatenate([E['e0_neck'], E['e2_neck'][::-1][1:], E['e2_neck2'][::-1][1:], E['e0_neck2'][1:]]); turned(tp, loop, np.array([0, -1., 0]), 0.018)
else:
    loop = np.concatenate([E['e0_neck'], E['e2_neck'][::-1][1:], E['e2_neck2'][::-1][1:], E['e1_neck'][1:]]); x, nrm = tp.x, tp.nrm; ls = np.r_[0, np.cumsum(np.linalg.norm(np.diff(x[loop], axis=0), axis=1))]; NS = 49; s = np.linspace(0, ls[-1], NS); at = lambda a: np.stack([np.interp(s, ls, a[loop][:, k]) for k in range(3)], 1)
    N0 = at(x); Nn = unit(at(nrm)); c0 = N0.mean(0); tg = unit(np.gradient(N0, axis=0)); Dn = unit(np.cross(tg, Nn)); out_ = unit((N0 - c0) * [1, 0, 1]) - [0, 0.8, 0]; Dn *= np.sign((Dn * out_).sum(1))[:, None]; q = np.minimum(s, ls[-1] - s) / (ls[-1] / 2); away = tg * np.where(s < ls[-1] / 2, 1, -1)[:, None]
    stand = 0.010 + 0.016 * sm(q / 0.55); up = unit(np.array([0, 1., 0]) - Dn * [1, 0, 1] * 0.1); Tp = N0 + up * stand[:, None]; Tp = offskin(Tp, *((0.014, 0.020) if IN else (0.005, 0.011))); Tp[1:-1] = (Tp[:-2] + 2 * Tp[1:-1] + Tp[2:]) / 4
    fall = 0.014 + 0.070 * np.clip(1 - q / 0.5, 0, 1) ** 1.15 + 0.014 * sm((q - 0.4) / 0.35); sp = 0.75 * np.clip(1 - q / 0.4, 0, 1); O = N0 + unit(Dn + away * sp[:, None]) * fall[:, None]
    up_ = 0.0055 if IN else 0. # (over the collar she wears under it)
    for _ in range(3): O = tp.above(O, 0.0042 + up_, False); O[1:-1] = (O[:-2] + 2 * O[1:-1] + O[2:]) / 4
    O = tp.above(O, 0.0038 + up_); outw = unit(unit((O - Tp) * [1, 0, 1]) * 0.35 + unit((N0 - c0) * [1, 0, 1])); F0 = Tp + up * 0.0025 + outw * 0.0035
    lf, lv, lc, S_, nS, LLEN = collar_leaf(F0, O, outw, tp.Ps, tp.Ns, tp.kd, up_); rows = [N0 - Nn * 0.001, Tp, F0] + lf; R = len(rows); P = np.stack(rows, 1).reshape(-1, 3); G = grid(NS, R); Vn = vnormals(P, G).reshape(NS, R, 3); G = G if (Vn[:, 5] * nS[:, 2]).sum() > 0 else G[:, ::-1]
    li = loop[np.clip(np.searchsorted(ls, s), 0, len(loop) - 1)]; part(P, G, patch('collar', np.repeat(s / s[-1], R), np.tile([0, 0.2, 0.26] + lv, NS)), tp, np.repeat(li, R), tp.slot, fab=FAB, vc=np.tile([0.35, 0.8, 1] + lc, NS))
    for c_ in (0, NS - 1): # (the leaf's front edges, closed)
        a_ = np.concatenate([F0[c_][None], S_[c_]]); n_ = np.concatenate([nS[c_][:1], nS[c_]]); o_ = -unit(away[c_]); Q_ = np.stack([a_, a_ + o_ * 0.0008 - n_ * 0.0013, a_ - n_ * 0.0026], 1).reshape(-1, 3)
        part(Q_, facing(Q_, grid(len(a_), 3), np.repeat(o_[None], len(Q_), 0)), patch('plain', np.repeat(np.linspace(0, 1, len(a_)), 3), np.tile([0, 0.5, 1], len(a_))), tp, np.full(len(Q_), li[c_]), tp.slot, fab=FAB, vc=np.tile([1, 0.85, 0.5], len(a_)))
    def disc(c, n, r, h, k=16):
        """a button: a rounded rim, a dished middle"""
        t = unit(np.cross(n, [0, 1., 0.1])); b = np.cross(n, t); a = np.arange(k) / k * 2 * np.pi; ring = np.cos(a)[:, None] * t + np.sin(a)[:, None] * b; prof = ((1, 0), (1, 0.55), (0.93, 1), (0.74, 0.92), (0.6, 0.55)); P = np.concatenate([c + ring * r * f + n * h * u for f, u in prof] + [[c + n * h * 0.5]]); L = len(prof)
        return P, np.array([q for m in range(L - 1) for i in range(k) for q in ((m * k + i, m * k + (i + 1) % k, m * k + k + i), (m * k + (i + 1) % k, m * k + k + (i + 1) % k, m * k + k + i))] + [((L - 1) * k + i, (L - 1) * k + (i + 1) % k, L * k) for i in range(k)])
    lapv = E['e1_mid']; lapv = lapv[tp.flat[lapv][:, 1] < float(tp.z['nd']) - float(tp.z['opening']) + 0.014]; turned(tp, lapv, np.array([1., 0, 0]), 0.018) # (the lower front runs on under the upper one)
    mid = E['e0_mid']; yb = float(tp.z['nd']) - float(tp.z['opening']) - 0.012; WY = tp.top if what == 'blouse' else 0.55 if IN else float(tp.z['WI'])
    while True:
        v = mid[np.argmin(abs(tp.flat[mid][:, 1] - yb))]
        if x[v][1] < WY + 0.03 or yb < tp.flat[mid][:, 1].min(): break
        i = tp.kd.query(x[v])[1]; P, G = disc(tp.Ps[i] + tp.Ns[i] * 0.0008, tp.Ns[i], 0.0052, 0.002); G = facing(P, G, tp.Ns[i]); part(P, G, patch('button', 0.5 + 0.4 * np.cos(np.arange(len(P))), 0.5 + 0.4 * np.sin(np.arange(len(P)))), tp, np.full(len(P), v), 4); yb -= 0.105 if IN else 0.075
# ---- the slacks: one part of the kit, from this function alone, so another pair can be dropped in ----
def slacks(top):
    """the pair worn: x (idle pose), tri, sj, sw (u8), uv (0..1, lower half of the atlas), fab, vcol, lum (mean luminance of vcol), hung,
    hide (body vertices under it), maps(): colour, normal (-1..1), roughness of the atlas' lower half, 1024 x 2048, v up.
    Now: the export's own kit (slot 2), cut off level at the waistband"""
    if HP: # (a draped pair: trousers.py --women, trousers_kit.py)
        base = lum(hexc(BASE)); j, w = HP['sj'], HP['sw']; light, nmap, rgh = HP['light'], HP['nmap'], HP['rough']
        return dict(x=skin(idle, HP['rest'], j, w / 255.), tri=HP['tri'], sj=j, sw=w, uv=HP['uvp'] / 2048., fab=1, vcol=np.repeat(np.clip(base * np.clip(0.8 + 0.2 * HP['vc'], 0.6, 1.1) * 255, 0, 255)[:, None], 3, 1).round(), lum=base, hung=2, hide=HP['hide'], maps=lambda: (hexc(BASE) * light[..., None], nmap, rgh))
    kp = kidle.copy(); t2 = kt; hi_ = kp[:, 1] > top - 0.004; nb = {}
    for a in t2:
        for i in range(3):
            for j in range(3):
                if i != j: nb.setdefault(a[i], set()).add(a[j])
    t2 = t2[(~hi_[t2]).any(1)]
    for v in np.unique(t2[hi_[t2]]):
        lo = min((u for u in nb[v] if not hi_[u]), key=lambda u: np.hypot(*(kp[u] - kp[v])[[0, 2]])); f = (top - 0.004 - kidle[lo][1]) / (kidle[v][1] - kidle[lo][1]); kp[v] = kidle[lo] * (1 - f) + kidle[v] * f
    kv = np.unique(t2); kr = np.full(len(kp), -1); kr[kv] = np.arange(len(kv)); j, w = top4(ksw[kv]); rd = lambda n, t: np.fromfile(f'{d}/{n}', t); oh = rd('kit_hide.u16', 'u2').astype(int); oh = oh[(o.pos[oh][:, 1] < top - 0.04) & (armw[oh] < 0.3)]; g = o.meta['gmeta']
    def maps(): old = lambda s: np.asarray(Image.open(f"{ROOT}/public/characters/rbg/{g['id']}_{s}.webp").convert('RGB').resize((2048, 2048), Image.LANCZOS))[::-1][:1024] / 255.; return old('c'), old('n') * 2 - 1, old('r')[..., 1]
    return dict(x=kp[kv], tri=kr[t2], sj=j, sw=w, uv=rd('kit_uv.u16', 'u2').reshape(-1, 2)[kv] / 65535., fab=rd('kit_fab.u8', 'u1')[kv], vcol=rd('kit_vcol.u8', 'u1').reshape(-1, 3)[kv], lum=g['slotLum'][2], hung=1, hide=oh, maps=maps)
armw = full(o.sj, o.sw)[:, [ji[n] for n in ji if any(s in n for s in ('arm', 'hand', 'thumb', 'index', 'middle', 'ring', 'pinky'))]].sum(1); SK = slacks(tp.top) if SL else None
# ---- the band round the waist: a belt, or the skirt's waistband ----
def band(Q, sj_, sw_, y0, y1, slot, pt, fab, proud=0.0035, buckle=False, NB=40):
    m = (Q[:, 1] > y0 - 0.004) & (Q[:, 1] < y1 + 0.004) & (abs(Q[:, 0]) < 0.25); q = Q[m]; c1 = np.array([(q[:, 0].min() + q[:, 0].max()) / 2, (q[:, 2].min() + q[:, 2].max()) / 2]); th = np.linspace(0, 2 * np.pi, NB + 1); ang = np.arctan2(q[:, 0] - c1[0], q[:, 2] - c1[1]) % (2 * np.pi); rad = np.hypot(q[:, 0] - c1[0], q[:, 2] - c1[1]); near_ = lambda t: np.minimum(abs(ang - t), 2 * np.pi - abs(ang - t)); rr = np.array([rad[near_(t) < max(0.1, near_(t).min() + 0.02)].max() for t in th]) + proud
    for _ in range(2): r = (np.roll(rr[:-1], 1) + 2 * rr[:-1] + np.roll(rr[:-1], -1)) / 4; r = np.maximum(r, rr[:-1] - 0.0015); rr = np.r_[r, r[0]]
    ring = lambda r, y: np.stack([c1[0] + np.sin(th) * r, np.full(NB + 1, y), c1[1] + np.cos(th) * r], 1); P = np.stack([ring(rr - 0.006, y0), ring(rr, y0 + 0.001), ring(rr + 0.0004, (y0 + y1) / 2), ring(rr, y1 - 0.001), ring(rr - 0.008, y1)], 1).reshape(-1, 3); G = facing(P, grid(NB + 1, 5), np.where((np.arange((NB + 1) * 5) % 5 == 2)[:, None], np.repeat(np.stack([np.sin(th), th * 0, np.cos(th)], 1), 5, 0), 0))
    i = cKDTree(Q).query(P)[1]; part(P, G, patch(pt, np.repeat(np.arange(NB + 1) / NB, 5), np.tile([0, 0.08, 0.5, 0.92, 1], NB + 1)), None, None, slot, fab=fab, sj=sj_[i], sw=sw_[i])
    if buckle:
        zf = c1[1] + rr[0] + 0.001; bh = (y1 - y0) / 2 + 0.002; ym = (y0 + y1) / 2; fr = [np.array([[c1[0] + sx * a, ym + sy * b, 0] for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]) for a, b in ((bh, bh), (bh * 0.7, bh * 0.62))]
        P = np.concatenate([fr[0] + [0, 0, zf], fr[0] + [0, 0, zf + 0.0028], fr[1] + [0, 0, zf + 0.0028], fr[1] + [0, 0, zf]]); G = np.array([t for l in range(3) for i in range(4) for t in ((l * 4 + i, l * 4 + (i + 1) % 4, l * 4 + 4 + i), (l * 4 + (i + 1) % 4, l * 4 + 4 + (i + 1) % 4, l * 4 + 4 + i))]); P2 = P[G].reshape(-1, 3); j = cKDTree(Q).query(P2.mean(0))[1]
        part(P2, np.arange(len(P2)).reshape(-1, 3), patch('metal', 0.5 + 0.4 * np.cos(np.arange(len(P2)) * 1.7), 0.5 + 0.4 * np.sin(np.arange(len(P2)) * 1.7)), None, None, 4, fab=5, sj=sj_[[j] * len(P2)], sw=sw_[[j] * len(P2)])
if SL: band(SK['x'], SK['sj'], SK['sw'] / 255., tp.top - 0.030, tp.top, 4, 'belt', 5, 0.005, True)
elif opt('skirt'): band(sk.x, sk.sj, sk.sw, sk.top - 0.030, sk.top + 0.001, 2, 'sbelt', 3, 0.0045)
elif what == 'coat': wi = float(tp.z['WI']); nt_ = ~np.isin(tp.panel, (3, 4)); band(tp.x[nt_], tp.sj[nt_], tp.sw[nt_], wi - 0.020, wi + 0.020, 3, 'sbelt', 1, 0.004, True)
elif what == 'shift': wi = float(tp.z['WI']); nt_ = ~np.isin(tp.panel, (3, 4)); band(tp.x[nt_], tp.sj[nt_], tp.sw[nt_], wi - 0.022, wi + 0.004, 1, 'sbelt', 3, 0.0035, True) # (a belt of the dress's own cloth)
elif what == 'shirtwaist': wi = float(tp.z['WI']); band(tp.x, tp.sj, tp.sw, wi - 0.026, wi + 0.004, 4, 'belt', 5, 0.004, True)
for p in parts:
    if p['sw'].dtype != np.uint8: p['sw'] = np.round(p['sw'] * (255 if p['sw'].max() <= 1 else 1)).astype(np.uint8)
# ---- maps ----
nm = np.zeros((Hpx, Wpx, 3)); nm[..., 2] = 1; Aim = np.ones((Hpx, Wpx)); hgt = np.zeros((Hpx, Wpx)); dark = np.ones((Hpx, Wpx)); yy, xx = np.mgrid[0:Hpx, 0:Wpx]; ok = np.zeros((Hpx, Wpx), bool)
stitch = lambda dd, a, k=1.: -0.00026 * k * np.exp(-((dd - a) / 0.0010) ** 2); step = lambda dd, a, hh: hh * sm((a - dd) / 0.0018 + 0.5)
for g in G_:
    ti, bc = raster(g.uv, g.tri, Wpx, Hpx); m = ti >= 0; N = lerp(g.nrm, g.tri, ti, bc); N = fill(N, m); Ai = fill(lerp((g.ao / g.med)[:, None], g.tri, ti, bc)[..., 0], m); Tn, Bn = tangents(g.lx, g.uv[g.used], g.lt, g.ln); t2, b2 = raster(g.uv[g.used], g.lt, Wpx, Hpx); m2 = t2 >= 0; n, t, b = (lerp(a, g.lt, t2, b2) for a in (g.ln, Tn, Bn)); n, t, b = (a / (np.linalg.norm(a, axis=2, keepdims=True) + 1e-12) for a in (n, t, b)); N /= np.linalg.norm(N, axis=2, keepdims=True) + 1e-12
    r = np.stack([(N * t).sum(2), (N * b).sum(2), np.maximum((N * n).sum(2), 0.2)], 2); r /= np.linalg.norm(r, axis=2, keepdims=True); nm[m2] = r[m2]; Aim[m2] = Ai[m2]; ok |= m | m2
    pan = np.full((Hpx, Wpx), -1); pan[m] = g.panel[g.tri[ti[m]][:, 0]]
    for k in np.unique(pan[pan >= 0]):
        mk = pan == k; lo, at = place[(id(g), k)]; q = (np.stack([xx[mk] + 0.5, yy[mk] + 0.5], 1) - at - [4, PH + 4]) / K + lo; hh = np.zeros(len(q)); dk = np.ones(len(q)); ed = lambda n: g.E.get(f'e{0 if k == 0 else k}_{n}')
        def C(names):
            c = [np.concatenate([np.linspace(a, b, 8, endpoint=False) for a, b in zip(g.flat[ed(n)][:-1], g.flat[ed(n)][1:])]) for n in names if ed(n) is not None]; return cKDTree(np.concatenate(c)).query(q)[0] if c else np.full(len(q), 9.)
        dd = C(['sh', 'sh2', 'sideA', 'sideA2', 'side', 'side2', 'armf', 'armf2', 'armb', 'armb2', 'd1', 'd2', 'd12', 'd22', 'ub', 'uf']); hh += -0.0005 * np.exp(-(dd / 0.0013) ** 2); dk *= 1 - 0.28 * np.exp(-(dd / 0.0016) ** 2)
        if k in (3, 4):
            dd = C(['cuff']); lng = str(tp.z['sleeve']) == 'long'; wd = 0.038 if lng else 0.02; hh += stitch(dd, wd - 0.002) + step(dd, wd, 0.0009 if lng else 0.0006); dk *= 1 - 0.25 * np.exp(-((dd - wd - 0.001) / 0.0018) ** 2)
        if k < 2 and not jewel: sx = q[:, 0]; hh += step(abs(sx), 0.0145, 0.0009) + stitch(abs(sx), 0.0115); hh += 0.0006 * sm((sx + 0.0145) / 0.0016) if k == 1 else 0; dk *= 1 - 0.3 * np.exp(-((sx + 0.016) / 0.002) ** 2) if k == 1 else 1
        if k >= 5: dd = C(['hemS', 'hemS2']); hh += stitch(dd, 0.034, 0.7); hh += -0.0004 * np.exp(-(q[:, 0] / 0.0013) ** 2) if k == 6 else 0
        if g.what == 'shift' and k < 3: dd = C(['hem', 'hem2']); hh += stitch(dd, 0.034, 0.7); dd = C(['neck', 'neck2']); hh += stitch(dd, 0.007)
        hgt[mk] = hh; dark[mk] = dk
def uvof(n): a = PATCH[n]; ry, rx = slice(a[1] - 3, a[1] + a[3] + 3), slice(a[0] - 3, a[0] + a[2] + 3); return ry, rx, (xx[ry, rx] - a[0] - 3) / (a[2] - 6), (yy[ry, rx] - a[1] - 3) / (a[3] - 6)
ry, rx, u, v = uvof('collar'); de_ = np.minimum((0.92 - v) / 0.64 * (np.interp(u, s / s[-1], LLEN) if what not in ('shift', 'cardigan') and not jewel else 0.09), np.minimum(u, 1 - u) * 0.42 + 9 * (v < 0.26)); hgt[ry, rx] = stitch(de_, 0.006) - 0.0003 * np.exp(-((de_ - 0.0045) / 0.0012) ** 2); EDGE_ = 1 - 0.14 * np.exp(-((de_ - 0.0062) / 0.0011) ** 2)
ry, rx, u, v = uvof('belt'); hgt[ry, rx] = stitch(abs(v - 0.5) * 0.030, 0.012); ry, rx, u, v = uvof('sbelt'); hgt[ry, rx] = stitch(abs(v - 0.5) * 0.030, 0.0125)
nm = with_height(nm, hgt, K); i = ndimage.distance_transform_edt(~ok, return_indices=True, return_distances=False) if False else None
col = np.zeros((Hpx, Wpx, 3)) + hexc(BASE); col *= (np.clip(0.62 + 0.42 * Aim, 0, 1.05) * dark)[..., None]; rough = np.full((Hpx, Wpx), 0.86)
for n, c, r in (('collar', BASE, .86), ('plain', BASE, .86), ('sbelt', BASE, .86), ('belt', opt('belt', '#3a2a20'), .6), ('metal', '#a98f52', .35), ('button', '#d8d0b8', .4)): ry, rx, _, _ = uvof(n); col[ry, rx] = hexc(c); rough[ry, rx] = r
ry, rx, _, _ = uvof('collar'); col[ry, rx] *= EDGE_[..., None]
if IN: old = lambda s: np.asarray(Image.open(f"{ROOT}/public/characters/rbg/{o.meta['gmeta']['id']}_{s}.webp").convert('RGB').resize((2048, 1024), Image.LANCZOS))[::-1] / 255.; col, nm, rough = np.concatenate([old('c'), col]), np.concatenate([unit(old('n') * 2 - 1), nm]), np.concatenate([old('r')[..., 1], rough])
if SL: mc, mn, mr = SK['maps'](); col, nm, rough = np.concatenate([mc, col]), np.concatenate([mn, nm]), np.concatenate([mr, rough])
save_maps(KIT, col, nm, rough)
# ---- all of it ----
lum = lambda c: c @ np.array([0.2126, 0.7152, 0.0722]); base = lum(hexc(BASE)); UV = np.concatenate([p['uvp'] for p in parts]) / 2048 + [0, V0 / 2048]; g0 = o.meta['gmeta']; slum = [base] * 7
for p in parts: p['rest'] = unskin(idle, p['x'], p['sj'], p['sw'] / 255.); p['vcol'] = np.repeat(np.clip(base * np.clip(0.8 + 0.2 * p['vc'], 0.6, 1.1) * 255, 0, 255)[:, None], 3, 1).round()
if SL: parts.append(dict(rest=unskin(idle, SK['x'], SK['sj'], SK['sw'] / 255.), slot=2, piece=1, role=0, x=SK['x'], **{k: SK[k] for k in ('tri', 'sj', 'sw', 'fab', 'hung', 'vcol')})); UV = np.concatenate([UV, SK['uv']]); slum[2] = SK['lum']
if IN: # ---- what she has on under it: what is well covered goes, what stays moves with its cover ----
    from mathutils.bvhtree import BVHTree
    tt = tp.lt[~np.isin(tp.panel[tp.used][tp.lt[:, 0]], (3, 4))]; bv = BVHTree.FromPolygons(tp.lx.tolist(), tt.tolist()); op = np.concatenate([loop] + [E[k] for k in ('e0_hem', 'e1_hem', 'e2_hem', 'e2_hem2')] + ([E['e0_mid'], E['e1_mid']] if what == 'cardigan' else [])); do_ = cKDTree(tp.x[op]); it = o.ktri; kn = vnormals(kidle, it); cov_ = np.zeros(len(kidle)); W2 = full(o.ksj, o.ksw); kx = kidle.copy(); armk = W2[:, [ji[n] for n in ji if any(s in n for s in ('arm', 'hand', 'thumb', 'index', 'middle', 'ring', 'pinky'))]].sum(1); legk = W2[:, LEGS].sum(1); ltw = full(tp.sj[tp.used], tp.sw[tp.used] / 255.)
    for v in np.unique(it):
        h = bv.ray_cast((kidle[v] - kn[v] * 0.02).tolist(), kn[v].tolist(), 0.10)
        if h[0] is None or armk[v] > 0.4: continue
        p = np.array(h[0]); dd = do_.query(p)[0]; cov_[v] = dd; a = sm(dd / 0.03) * (legk[v] < 0.05)
        if a > 0: t_ = tt[h[2]]; A_ = np.linalg.lstsq(np.stack([tp.lx[t_[1]] - tp.lx[t_[0]], tp.lx[t_[2]] - tp.lx[t_[0]]], 1), p - tp.lx[t_[0]], rcond=None)[0]; m_ = np.clip([1 - A_.sum(), *A_], 0, 1); m_ /= m_.sum(); W2[v] = W2[v] * (1 - a) + (ltw[t_] * m_[:, None]).sum(0) * a
        gap = 0.012 * sm(dd / 0.025); e_ = ((kidle[v] - p) @ kn[v]); 
        if e_ > -gap: kx[v] = kidle[v] - (e_ + gap) * kn[v]
    # (sleeves under the outer sleeve go wholly: only a cuff would show)
    gone = (cov_[it] > 0.032).all(1) | (armk[it] > 0.35).all(1)
    if what == 'coat': gone |= (kidle[it][:, :, 1] < float(tp.z['WI'])).all(1) & (legk[it] < 0.05).all(1) # (a coat longer than the skirt under it)
    if '--nocollar' in A: # (a blouse of women_kit.py worn as a collarless shell: under the outer collar its own was crushed to tatters)
        cu = np.fromfile(f'{d}/kit_uv.u16', 'u2').reshape(-1, 2) / 65535. * 2048; c0 = PATCH['collar']; isC = (o.kslot == 1) & (cu[:, 0] >= c0[0]) & (cu[:, 0] <= c0[0] + c0[2]) & (cu[:, 1] >= 1024 + c0[1]) & (cu[:, 1] <= 1024 + c0[1] + c0[3]); gone |= isC[it].all(1); print('collar left out', isC[it].all(1).sum())
    it = it[~gone]; kv = np.unique(it); kr = np.full(len(kidle), -1); kr[kv] = np.arange(len(kv)); kj, kw = top4(W2[kv]); f = lambda n, t: np.fromfile(f'{d}/{n}', t)
    parts.append(dict(x=kx[kv], rest=unskin(idle, kx[kv], kj, kw / 255.), tri=kr[it], sj=kj, sw=kw, slot=o.kslot[kv], fab=f('kit_fab.u8', 'u1')[kv], piece=1, role=0, hung=np.where((o.kslot[kv] == 2) & (kx[kv][:, 1] > tp.x[:, 1].min() + float(opt('under', 0.012))), 3, 2) if what == 'jacket' and os.path.basename(d.rstrip('/')).endswith('slacks') else 2, vcol=f('kit_vcol.u8', 'u1').reshape(-1, 3)[kv])); UV = np.concatenate([UV, f('kit_uv.u16', 'u2').reshape(-1, 2)[kv] / 65535. * [1, 0.5]]); lum0 = list(g0['slotLum']); lum0[3] = base; slum = lum0; print('under it', len(it), 'of', len(o.ktri))
u = o.used; bS = skin(tp.start, o.pos, o.sj, o.sw); hid = []
if what != 'skirt':
    openv = np.concatenate([loop] + [E[k] for k in ('e3_cuff', 'e4_cuff')] + ([] if jewel else [E['e0_mid'][tp.flat[E['e0_mid']][:, 1] > float(tp.z['nd']) - float(tp.z['opening']) - 0.01]])); v = np.unique(tp.tri); dc, ic = cKDTree(tp.sewn[v]).query(bS[u]); ic = v[ic]; dn = cKDTree(tp.sewn[loop]).query(tp.sewn)[0][ic]; do = cKDTree(tp.sewn[openv[len(loop):]]).query(tp.sewn)[0][ic]; hid.append(u[(dc < 0.055) & (do > 0.012) & (dn > 0.014) & (o.pos[u][:, 1] > float(tp.z['hipY']))])
if SL: hid.append(SK['hide'])
elif IN: hid = [np.fromfile(f'{d}/kit_hide.u16', 'u2').astype(int), u[(dc < 0.055) & (cKDTree(tp.sewn[E['e3_cuff']]).query(tp.sewn)[0][ic] > 0.03) & (cKDTree(tp.sewn[E['e4_cuff']]).query(tp.sewn)[0][ic] > 0.03) & (armw[u] > 0.5)]]
else: hid.append(u[(o.pos[u][:, 1] < float(tp.z['WAIST']) - 0.02) & (o.pos[u][:, 1] > float(tp.z['hipY']) - 0.11) & (armw[u] < 0.3)])
# a skirt is bound to a ring of the hips by direction, not to the nearer leg: on another build the legs part and the cloth between them tore
hy = float(tp.z['hipY']) - o.meta['lift']; isS = np.concatenate([(p['rest'][:, 1] - o.meta['lift'] < hy) & (np.asarray(p['hung']) == 2) & (full(p['sj'], p['sw'] / 255.)[:, LEGS].sum(1) < 0.05) & (full(p['sj'], p['sw'] / 255.)[:, ji['pelvis']] > 0.6) for p in parts])
def bind(rest, B):
    r = o.used[(abs(B[o.used][:, 1] - hy) < 0.03) & (armw[o.used] < 0.2)]; pz = B[r][:, 2].mean(); a = np.arctan2(B[r][:, 0], B[r][:, 2] - pz); rad = np.hypot(B[r][:, 0], B[r][:, 2] - pz); pick = []
    for t in np.arange(16) / 16 * 2 * np.pi - np.pi: dd = abs((a - t + np.pi) % (2 * np.pi) - np.pi); c = np.where(dd < 0.12)[0]; c = c if len(c) else [np.argmin(dd)]; pick.append(c[np.argmax(rad[c] - abs(B[r][c][:, 1] - hy))])
    pick = np.unique(pick); pick = pick[np.argsort(a[pick])]; pa = a[pick]; m = np.where(isS)[0]; q = np.arctan2(rest[m][:, 0], rest[m][:, 2] - pz); i1 = np.searchsorted(pa, q) % len(pa); i0 = (i1 - 1) % len(pa); span = (pa[i1] - pa[i0]) % (2 * np.pi); t = ((q - pa[i0]) % (2 * np.pi)) / span; R = r[pick]
    return m, np.stack([R[i0], R[i1], R[i0]], 1), np.stack([1 - t, t, t * 0], 1)
turn = lambda s: Rot.from_matrix(idle[ji['pelvis']][:3, :3].T @ idle[ji[f'thigh_{s}']][:3, :3]).as_quat().round(5).tolist() # (how the thighs stood against the pelvis when it was hung: SkirtBones)
meta = dict(id=KIT, hang=None if SL or what in ('cardigan', 'jacket') and not o.meta['gmeta'].get('hang') else {s: turn(s) for s in 'lr'}, kind='mh', source='own cut and drape (tools/characters/drape)' + (', slacks ' + g0['source'] if SL and not HP else ', over ' + g0['id'] if IN else ''), licence=(g0['licence'] if SL and not HP else 'own work, CC0 (body binding: MakeHuman base mesh, CC0)'), tex=2048, maps=['c', 'n', 'r'], joints={}, slotLum=slum, pairs=[p[:2] for p in (g0['scales'][0] if np.ndim(g0['scales'][0][0]) else g0['scales'])])
write_kit(tmp, o, meta, parts, UV, np.concatenate(hid), bind); print('pieces', [len(p['tri']) for p in parts])
np.savez(f'{tmp}/look.npz', x=np.concatenate([p['x'] for p in parts if np.any(np.asarray(p['hung']) == 2)]), tri=np.concatenate([p['tri'] + b for p, b in zip(parts, np.cumsum([0] + [len(p['rest']) for p in parts[:-1]])) if np.any(np.asarray(p['hung']) == 2)]), top=tp.top)
