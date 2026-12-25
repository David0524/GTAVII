"""Porterhouse for two, carved and laid back against the bone. Scan: "Florence Steak - Fiorentina bistecca" by Shahriar Shahrabi, CC-BY 4.0."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from foodlib import *
scan, out = sys.argv[1:3]; reset(); K = .77; R0 = .162; PL = [(r * R0 / .1232, z * 1.12) for r, z in RESTAURANT]; o, px = load_scan(scan, 'FlorenceSteak_Model_3_F'); P = bvh([max(load_scan.rest, key=lambda q: len(q.data.polygons))]); V = co(o); C = vert_color(o, px)
top = lambda x, y: (lambda h: h[0].z if h[0] else -.012)(P.ray_cast(Vector((x, y, .2)), Vector((0, 0, -1))))
base = np.array([top(x, y) for x, y in V[:, :2]]); hz = V[:, 2] - base; sat = (C.max(1) - C.min(1)) / (C.max(1) + 1e-6); white = (sat < .22) & (C.max(1) > .42); r = np.hypot(V[:, 0], V[:, 1]); 
bn = np.arange(0, .225, .015); wh = np.array([np.median(hz[white & (abs(r - b) < .015)]) if (white & (abs(r - b) < .015)).sum() > 8 else np.nan for b in bn]); ok = ~np.isnan(wh); print('its plate over the plain one', wh.round(4)); hz -= np.interp(r, bn[ok], wh[ok])
fat = (sat < .42) & (C.max(1) > .40); keep = (hz > .012) | (~white & ~fat & (hz > -.003)) | (~white & (hz > .005)); keep &= ~((r > .17) & fat & (hz < .012))
V[:, :2] *= K; rr = np.hypot(V[:, 0], V[:, 1]); V[:, 2] = hz * K + plate_z(rr, PL) - .0045; a = math.pi * .5; c, s = math.cos(a), math.sin(a); V[:, :2] = V[:, :2] @ np.array([[c, s], [-s, c]]); set_co(o, V); keep_verts(o, keep); drop_islands(o, 200); seat(o, PL); print('food tris', len(o.data.polygons), 'r', np.hypot(*co(o)[:, :2].T).max().round(3))
W = px.shape[1]; save_png(f'{out}/porterhouse.png', fill_gaps(px, used_mask(o, W, W))); tree = bvh([o]); full = full_normals(o)
pl = plate_picture(512, tree, [(.1475, .1500, (.30, .06, .05))], 9, [((.40, .10, .05), 30, .0010, .02, -.04, .05)], R=R0, prof=PL)
n = 512; g = (np.arange(n) + .5) / n * 2 - 1; X, Y = np.meshgrid(g, g); q = np.hypot(X, Y); juice = smooth(.50, .66, noise(n, 5, 31) + .28 * (1 - q * 1.5)) * smooth(.80, .62, q); pl = pl * (1 - juice[..., None]) + pl * np.array([.72, .30, .17]) * juice[..., None]; save_png(f'{out}/plate_porterhouse.png', pl)
def food(t):
    d = decimated(o, t); c = vert_color(d, px); l = c.mean(1); pink = smooth(.08, .25, c[:, 0] - c[:, 1]) * smooth(.35, .55, c[:, 0]); char = smooth(.24, .10, l)
    return arrays(d, (0, 0, .5), tree, np.clip(.62 + .3 * pink - .38 * char, .1, 1), np.clip(.18 + .5 * pink - .1 * char, .04, 1), full=full)
P1 = lambda seg, prof: arrays(plate(prof, seg, R0), (.5, 0, .25), tree, .95, .0)
R = PL; write_dish(f'{out}/porterhouse.bin', 'porterhouse', [join([food(11500), P1(56, R)]), join([food(1550), P1(20, [R[0], R[3], R[5], R[7], R[9], R[12], R[15]])]), join([food(230), P1(10, [R[0], R[3], R[8], R[14]])])], 'grill', dict(plate=R0))
