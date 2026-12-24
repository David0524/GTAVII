"""Pastrami on rye with a half-sour pickle. Scan: "Michael's Deli Reuben Sandwich" by michaelkanyongolo, CC-BY 4.0 (docs/food/SCANS.md)."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from foodlib import *
scan, out = sys.argv[1:3]; reset(); o, px = load_scan(scan); V = co(o)
V -= [-.0004, .0130, 0]; tilt = np.array([.0411, .0196]); V[:, 2] -= V[:, :2] @ tilt; V[:, 2] += .0111; r = np.hypot(V[:, 0], V[:, 1]); C = vert_color(o, px)
sat = (C.max(1) - C.min(1)) / (C.max(1) + 1e-6); PR = np.array([(0, -.0168), (.05, -.0175), (.065, -.0155), (.075, -.0120), (.085, -.0085), (.095, -.0025), (.105, .0015), (.115, .003)]); hz = V[:, 2] - np.interp(r, PR[:, 0], PR[:, 1])
white = ((sat < .2) & (C.max(1) > .1)) | ((sat < .26) & (C.max(1) > .3)); keep = (hz > .0045) | ((hz > .0016) & ~white); keep &= ~((r > .1) & (hz < .006)); keep &= hz > -.002; green = (C[:, 1] > C[:, 0] * 1.04) & (sat > .22); keep |= green & (hz > -.004) & (r < .112)
V[:, 2] = hz + plate_z(r) - .0022; set_co(o, V); keep_verts(o, keep); drop_islands(o, 250); seat(o, reach=.0045); print('food tris', len(o.data.polygons))
# a deli's hot pastrami: less pink than the scanned corned beef, browner toward the cut edges; the rest untouched
mx, mn = px.max(2), px.min(2); pink = smooth(.04, .16, px[..., 0] - px[..., 1]) * smooth(-.08, .02, px[..., 2] - px[..., 1]) * smooth(.12, .3, mx); lum = px.mean(2, keepdims=True); past = lum * np.array([1.42, .80, .62]); px = px * (1 - .8 * pink[..., None]) + past * .8 * pink[..., None]
W = px.shape[1]; sheet = fill_gaps(px, used_mask(o, W, W)); save_png(f'{out}/pastrami.png', sheet)
tree = bvh([o]); full = full_normals(o); pl = plate_picture(512, tree, [(.1085, .1125, (.10, .27, .19)), (.1145, .1155, (.10, .27, .19))], 5, [((.45, .27, .15), 26, .0007, .01, -.03, .04), ((.30, .16, .09), 9, .0011, -.02, -.02, .045)]); save_png(f'{out}/plate_pastrami.png', pl)
T_FOOD, T_PLATE = (0, 0, .5), (.5, 0, .25)
def food(t):
    d = decimated(o, t); c = vert_color(d, px); br = smooth(.10, .28, c[:, 0] - c[:, 2]) * (1 - smooth(.42, .62, c[:, 0])) * (c[:, 0] > c[:, 1] * 1.18); gr = smooth(0, .06, c[:, 1] - c[:, 0]); pk = smooth(.02, .1, c[:, 2] - c[:, 1])
    return arrays(d, T_FOOD, tree, np.clip(.74 - .6 * br * (1 - pk) + .25 * gr, .08, 1), np.clip(.25 + .45 * pk + .35 * gr - .1 * br, .05, 1), full=full)
P1 = lambda seg, prof: (lambda q: arrays(q, T_PLATE, tree, .95, .0))(plate(prof, seg, .1232))
R = RESTAURANT; steps = [join([food(11000), P1(56, R)]), join([food(1300), P1(20, [R[0], R[3], R[5], R[7], R[9], R[12], R[15]])]), join([food(190), P1(10, [R[0], R[3], R[8], R[14]])])]
write_dish(f'{out}/pastrami.bin', 'pastrami', steps, 'counter', dict(plate=.1232))
