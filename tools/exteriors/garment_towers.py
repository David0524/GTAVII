"""The towers that the city's map cuts into slices, each slice with its own height, joined into nested tiers for docs/exteriors/garment_massing.json.
  python3 tools/exteriors/garment_towers.py <all.json: [{id, h, min, ring}]>   (needs shapely) ; then garment_rows.ts
A tier is the outline of every slice at least that high; steps closer than one storey are taken together. An entry keeps the ids of all its slices."""
import json, sys
from shapely.geometry import Polygon, MultiPolygon
from shapely.ops import unary_union
B = {b['id']: b for b in json.load(open(sys.argv[1]))}; P = {i: Polygon(b['ring']).buffer(0) for i, b in B.items() if i >= 4200}
#            the id that stands for it, address
TOWERS = [(4610, '1407 BROADWAY', 1950), (4220, '1411 BROADWAY', 1969), (4388, '1350 BROADWAY', 1930), (5177, '1400 BROADWAY', 1931), (5010, '512 7 AVENUE', 1930), (5224, '1375 BROADWAY', 1928), (4686, '1001 AVENUE OF THE AMERICAS', 1926), (5135, '1040 AVENUE OF THE AMERICAS', 1927), (4586, '109 WEST 39 STREET', 1963)]
def cluster(i):
    g = [i]
    for a in g: g += [b for b in P if b not in g and P[a].buffer(.4).intersection(P[b]).area > .3]
    return g
STEP = 3.4; path = 'docs/exteriors/garment_massing.json'; M = json.load(open(path)); gone = set(); new = []
for lead, address, year in TOWERS:
    ids = cluster(lead); gone |= set(ids); tops = sorted({B[i]['h'] for i in ids}); levels = []
    for h in tops:  # lowest of a run of small steps stands for all of it, the very top keeps its height
        if levels and h - levels[-1] < STEP: continue
        levels.append(h)
    if tops[-1] - levels[-1] > 0: levels[-1] = tops[-1]
    parts, below, last = [], 0.0, 0.0
    for h in levels:
        u = unary_union([P[i].buffer(.12, join_style=2) for i in ids if B[i]['h'] > h - STEP * .5 or B[i]['h'] >= h]).buffer(-.12, join_style=2)
        u = u.buffer(-1.1, join_style=2).buffer(1.1, join_style=2).simplify(.35)  # no fins thinner than 2 m
        if parts and u.area > last * .96:  # a step that hardly shows: the tier below goes on
            for q in parts:
                if q['top'] == round(below, 1): q['top'] = round(h, 1)
            below = h; continue
        last = u.area
        for g in (u.geoms if isinstance(u, MultiPolygon) else [u]):
            if g.is_empty or g.area < 25: continue
            if g.interiors: print(address, h, 'court dropped', [round(Polygon(q).area) for q in g.interiors])
            parts.append({'bottom': round(below, 1), 'top': round(h, 1), 'ring': [[round(x, 2), round(z, 2)] for x, z in g.exterior.coords]})
        below = h
    new.append({'building': lead, 'was': tops[-1], 'address': address, 'slices': sorted(ids), 'parts': parts}); print(address, lead, len(ids), 'slices', [(p['bottom'], p['top'], len(p['ring']) - 1, round(Polygon(p['ring']).area)) for p in parts])
M['buildings'] = [m for m in M['buildings'] if m['building'] not in gone] + new; json.dump(M, open(path, 'w'), indent=None, separators=(',', ':'))
