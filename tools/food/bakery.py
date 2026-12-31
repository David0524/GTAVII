"""Doughnut, bagel, and what stands on top of Zelnick's glass case: bagels, seeded rolls, rye loaves, sausages on a rail.
The baked things and the sausages are NVIDIA's SimReady assets (CC-BY 4.0, each package's license read; credits in docs/CREDITS.md); trays, stand, rail and the arranging are ours.
bakery.py packages_dir out      The originals stay out of the repository."""
import sys, os, glob; sys.path.insert(0, os.path.dirname(__file__))
from simready import *
src, out = sys.argv[1:3]; want = sys.argv[3:]; reset(); sheet = np.ones((2048, 2048, 3)) * .5
PLs = [(r * .0790 / .1232, z * .72) for r, z in RESTAURANT]; PF = float(plate_z(.02, PLs)) - .0006
# model: package, its square in the sheet, scale, how much light comes through, turn, triangles of one piece at the three steps when it stands alone
M_ = {'donut': ('food_prepared_donut_p01', (0, 0, 512), 1., .30), 'bagel_b': ('food_prepared_bagel_b01', (512, 0, 512), 1.12, .22), 'bagel_h': ('food_prepared_bagel_h01', (1024, 0, 512), 1.08, .22), 'roll': ('food_packaged_bread_danish_c01', (1536, 0, 512), 1.12, .22),
      'rye': ('grocery_bakery_bread_a01', (0, 512, 512), 1.28, .10), 'pump': ('grocery_bakery_bread_cutted_b01', (512, 512, 512), 1.10, .10), 'sausage': ('food_sausage_cured_a01', (1024, 512, 512), 1.12, .18)}
PLATE, PLAIN = (0, 1024, 512), (512, 1024, 512); U4 = lambda i, j: box(i / 2, j / 2, .5, .5); STEEL, WHITE, PAPER, GREASE = U4(0, 0), U4(1, 0), U4(0, 1), U4(1, 1)
setup(src, sheet, M_); TOPS.update(bagel_h=(1536, 512, 256), bagel_b=(1792, 512, 256), roll=(1536, 768, 256))
own = lambda o, wet, sss=0: (o, T_(*PLAIN), wet, sss, None)
def pan(w, d, k, h=.020):
    """an aluminum sheet pan with a sheet of white paper in it"""
    c, s = pk(k, 5, 3, 1), .022; an = np.concatenate([np.linspace(q * math.pi / 2, (q + 1) * math.pi / 2, c + 1) for q in range(4)]); cx = np.repeat([1, -1, -1, 1], c + 1); cy = np.repeat([1, 1, -1, -1], c + 1); ring = lambda e, z: np.stack([cx * (w / 2 - s) + (s + e) * np.cos(an), cy * (d / 2 - s) + (s + e) * np.sin(an), np.full(len(an), z)], -1)
    close = lambda p: np.r_[p, p[:1]]; ln = np.linspace(0, 1, len(an) + 1); wall = lambda pr, n: grid([close(ring(e, z)) for e, z in pr], [STEEL(ln, np.full(len(ln), i / len(pr))) for i in range(len(pr))], n); a = wall([(-.010, 0), (-.002, h), (.002, h + .001)], 'pan'); outward(a, (0, 0, h / 2)); b = wall([(.002, h + .001), (-.003, h - .001), (-.011, .002)], 'pan'); outward(b, (0, 0, h / 2)); b.data.flip_normals()
    p = paper(w - .040, d - .040, k, int(w * 1e3), PAPER, .006); set_co(p, co(p) + [0, 0, .0030]); return [own(a, 1.), own(b, 1.), own(p, .35, .95)]
def small_plate(k): p = plate([PLs, [PLs[i] for i in (0, 3, 5, 7, 9, 12, 15)], [PLs[i] for i in (0, 3, 8, 14)]][k], (44, 18, 10)[k], .0790); return (p, T_(*PLATE), .95, 0, None)
# ---- dishes
doughnut = lambda k: [small_plate(k), piece(G_('donut'), (2600, 640, 150)[k], (0, 0, PF), .4)]
bagel = lambda k: [small_plate(k), piece(G_('bagel_h'), (3000, 700, 160)[k], (0, 0, PF), .5)]
def deli_bagels(k):
    heap.flat = 12; g = [(x, y) for y in (-.100, .008, .116) for x in (-.170, -.057, .057, .170)]; q = np.random.default_rng(5); g += [(x + q.normal(0, .010), y + q.normal(0, .010)) for y in (-.045, .062) for x in (-.112, .002, .114)]; return pan(.48, .36, k) + heap([G_('bagel_b'), G_('bagel_h'), G_('bagel_h')], g, 11, (236, 74, 11), k)
def deli_rolls(k):
    heap.flat = 9; g = [(x, y) for y in (-.104, .004, .112) for x in (-.108, 0, .108)] + [(-.052, -.050), (.058, -.046), (-.056, .060), (.050, .064), (.002, .008)]; return pan(.35, .36, k) + heap([G_('roll')], g, 23, (306, 100, 16), k)
def deli_loaves(k):
    """five ryes side by side on paper, one across them; half a pumpernickel, its cut side to the customer"""
    q = np.random.default_rng(31); p = paper(.86, .38, k, 861, GREASE, .004); r = [own(p, .30, .95)]; m = G_('rye'); T = (720, 160, 34)[k]
    for i in range(5): r.append(piece(m, T, (-.355 + i * .130, .010 + q.normal(0, .008), .002), math.pi / 2 + q.normal(0, .06) + (math.pi if i % 2 else 0), 0, 0))
    r.append(piece(m, T, (-.165, .015, .0785), .30, .02, .05)); r.append(piece(G_('pump'), (1100, 380, 70)[k], (.330, .000, .002), -math.pi / 2 + .18)); return r
def deli_sausages(k):
    """pairs of dried sausage over a steel rail on two feet"""
    r = []; sg = pk(k, 12, 7, 4)
    for s in (-1, 1): r += [own(lathe([(.046, 0), (.045, .004), (.030, .0075), (.0055, .009), (.0055, .324), (.0085, .327), (.0085, .334), (.0004, .337)][::pk(k, 1, 1, 1)], pk(k, 16, 9, 4), STEEL, 'post'), 1.)]; set_co(r[-1][0], co(r[-1][0]) + [s * .205, 0, 0])
    r.append(own(tube([(x, 0, .325) for x in (-.218, -.10, .10, .218)], .0055, sg, STEEL, 'rail'), 1.)); q = np.random.default_rng(41)
    for i in range(8):
        if i != 5: r.append(piece(G_('sausage'), (700, 160, 26)[k], (-.172 + i * .049 + q.normal(0, .005), 0, .3245), math.pi / 2 * (1 if i % 2 else -1) + q.normal(0, .16), 0, 0, (1., .82, 1.10, .93, 1.04, 1, .74, 1.)[i]))          # one pair is sold, no two hang alike
    return r
D_ = dict(doughnut=doughnut, bagel=bagel, deli_bagels=deli_bagels, deli_rolls=deli_rolls, deli_loaves=deli_loaves, deli_sausages=deli_sausages)
gz_ = L(flat_(248, 247, 240), C(224, 208, 170), smooth(.56, .70, ns(7, 958)) * smooth(1.0, .5, abs(Y)) * .75); gz_ = L(gz_, C(226, 222, 210), smooth(.6, .8, ns(14, 959)) * .5); f4 = lambda a, b, c, d: np.vstack([np.hstack([a[:256, :256], b[:256, :256]]), np.hstack([c[:256, :256], d[:256, :256]])]); put(*PLAIN, f4(flat_(206, 206, 204) * (.95 + .08 * ns(40, 956))[..., None], flat_(238, 235, 226) * (.98 + .04 * ns(6, 955))[..., None], L(flat_(248, 247, 240), C(238, 235, 222), smooth(.5, .8, ns(6, 957)) * .6), gz_)[::-1])
put(*PLATE, plate_picture(512, None, [(.0690, .0708, (.10, .27, .19))], 970, None, R=.0790, prof=PLs)[::-1])
[G_(k) for k in M_]
for name in want or D_:
    res = []
    for k in range(3): it = D_[name](k); t = bvh([q[0] for q in it if not q[0].name.startswith('plate')]); res.append(join([arrays(o, tl, t, w, s, (lambda P, N_: np.maximum(openness(t, P, N_), .05)), fn) for o, tl, w, s, fn in it]))
    write_dish(f'{out}/{name}.bin', name, res, 'bakery', dict(feet=[[-.205, 0, .046, .046, .012], [.205, 0, .046, .046, .012]]) if name == 'deli_sausages' else dict(feet=[[-.355 + i * .130, 0, .060, .150, .075] for i in range(5)] + [[.330, 0, .090, .075, .080]]) if name == 'deli_loaves' else None)
save_png(f'{out}/bakery.png', sheet[::-1])          # last: the pictures from above are made on the way
