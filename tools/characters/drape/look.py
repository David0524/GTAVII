"""look.py <export dir> <drape.npz> <out.png> [views]: the hanging cloth on the body, flat-shaded"""
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0]); from common import *; import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
o = Lead(sys.argv[1]); z = np.load(sys.argv[2]); b = skin(o.M['idle'], o.pos, o.sj, o.sw); k = skin(o.M['idle'], o.kpos, o.ksj, o.ksw); kt = o.ktri[(o.kslot[o.ktri[:, 0]] == 2) & (abs(k[o.ktri[:, 0], 0]) < 0.35)] if len(sys.argv) < 6 else o.ktri[o.kslot[o.ktri[:, 0]] != 3]
V = [float(a) for a in (sys.argv[4] if len(sys.argv) > 4 else '0,45,90,180').split(',')]; fig, ax = plt.subplots(1, len(V), figsize=(6 * len(V), 8))
full = len(sys.argv) > 5; kt = kt if full else kt[k[kt][:, :, 1].max(1) < z['top'] + 0.012]; top = o.meta['stature'] + 0.02
for a, v in zip(np.atleast_1d(ax), V): draw(a, [(b, o.tri, (0.85, 0.65, 0.55)), (k, kt, (0.45, 0.32, 0.25)), (z['x'], z['tri'], (0.85, 0.8, 0.65))], v, ((-0.36, 0.36), (top - 0.96, top)))
plt.subplots_adjust(0, 0, 1, 1, 0, 0); plt.savefig(sys.argv[3], dpi=80)
