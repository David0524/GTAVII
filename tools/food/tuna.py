"""
Tuna salad on rye with a pickle, in three stages: served, one half left with a bite out of it, a crust. The slice is the scan "Sliced Bread" by
SmallpolyArt (CC-BY 4.0) recolored to deli rye; the pickle comes from michaelkanyongolo's Reuben (CC-BY 4.0); filling, lettuce and plate are our own.
"""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from sandwich import *
# ---- three stages
ZP = .0046; A_ = ((-.034, .004, ZP), (0, 0, -.18)); B_ = ((.036, .024, ZP + .001), (0, 0, 1.02)); rim = [(.1085, .1125, (.10, .27, .19)), (.1145, .1155, (.10, .27, .19))]; R = RESTAURANT
STAGE = dict(tuna=dict(halves=[([], A_, 1), ([], B_, 2)], pickle=True, crumbs=14, tile=(.5, .75, .125)), tuna_half=dict(halves=[([(.050, -.004, .0165), (.040, -.018, .0150), (.062, .012, .0150)], B_, 2)], pickle=True, crumbs=50, tile=(.625, .75, .125)), tuna_end=dict(halves=[(['crust', -.030, .046, .0105], ((.020, .020, ZP), (0, 0, .5)), 1), (['crust', -.052, -.012, .0090], ((-.036, -.012, ZP), (0, 0, 2.2)), 2)], pickle=False, crumbs=80, tile=(.5, .875, .125)))
for name, st in STAGE.items():
    def scene(k): it = [p for b_, pose, sd in st['halves'] for p in half(k, b_, pose, sd)]; return it + ([pickle([1500, 100, 22][k])] if st['pickle'] else [])
    S0 = scene(0); tree = bvh([o[0] for o in S0]); pl = plate_picture(512, tree, rim, 21, [((.62, .42, .24), st['crumbs'], .0007, .0, .0, .045), ((.30, .18, .10), st['crumbs'] // 4, .0007, .01, .0, .05)])
    if name != 'tuna': y, x = np.mgrid[0:512, 0:512] / 512 - .5; m_ = smooth(.60, .72, noise(512, 9, 81) + .18 * (1 - np.hypot(x, y) * 4)) * smooth(.36, .28, np.hypot(x, y)); pl = L(pl, C(238, 226, 196) * .96, m_ * .55)
    save_png(f'{out}/plate_{name}.png', pl)
    def out_(k): seg, prof = [(56, R), (20, [R[0], R[3], R[5], R[7], R[9], R[12], R[15]]), (10, [R[0], R[3], R[8], R[14]])][k]; it = S0 if k == 0 else scene(k); own = tree if k == 0 else bvh([o[0] for o in it]); return join([arrays(o, t, own, w, s) for o, t, w, s in it] + [arrays(plate(prof, seg, .1232), st['tile'], tree, .95, 0)])
    write_dish(f'{out}/{name}.bin', name, [out_(k) for k in range(3)], 'counter', {})
