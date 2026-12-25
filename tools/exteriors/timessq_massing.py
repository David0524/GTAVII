"""Times Square's masses of July 1974 that the map lacks or has wrong -> docs/exteriors/timessq_massing.json (format of north_massing.json).
   python3 tools/exteriors/timessq_massing.py <block 1017's mass file of building research west>"""
import json, sys
W = json.load(open(sys.argv[1]))['buildings']; out = []
def b(id, name, top, ring, source, certainty, replaces=()): out.append(dict(building=id, new=True, replaces=list(replaces), name=name, top=top, ring=ring, source=source, certainty=certainty))
def rect(x0, x1, z0, z1): return [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]
REC = 'docs/research/buildings/timessq.json: '
for q in W:  # the lost theaters west of Broadway, 45th to 46th, and the hotel: research 2's outlines
    if q['replaces'] or 'West 46th' in q['address']:
        n = {'new': True, 'building': q['building'], 'replaces': q['replaces'], 'name': q['name'] or q['address'], 'top': max(p['top'] for p in q['parts']), 'ring': q['parts'][0]['ring'][:-1], 'source': 'docs/research/buildings/masses/1017.json (west branch): ' + q['outlineFrom'], 'certainty': 'outline %s, height %s' % ('sure' if q['outlineCertain'] else 'assumed', 'sure' if q['heightCertain'] else 'assumed')}
        # Broadway slants: from x -633 at W 45th to -643.8 at W 46th (the map's own building line), not straight as research assumed
        if q['building'] == 920113: n['ring'] = [[-633, -1803.4], [-638.4, -1833.7], [-659.9, -1833.7], [-659.9, -1803.4]]
        if q['building'] == 920114: n['ring'] = [[-638.4, -1833.7], [-643.8, -1862.9], [-675, -1862.9], [-675, -1833.7]]
        out.append(n)
A = 'building sourced (A), height and outline by eye from the photographs'
b(920201, "Loew's State building, lower part with the columns", 32, rect(-594.7, -557, -1857.8, -1803), REC + 'state', A, [2831, 2832])
b(920202, "Loew's State building, office shaft", 64, rect(-594.0, -574, -1857.0, -1804), REC + 'state', A)
b(920203, '1552 Broadway, shoe store', 15.5, rect(-593.5, -563, -1890.5, -1882.5), REC + 'i_miller', A)
b(920204, '1560 Broadway', 62, rect(-593.5, -563, -1908, -1890.5), REC + 'b1560', A)
b(920205, 'Palace Theatre, office wing', 45, rect(-593.5, -572, -1918, -1908), REC + 'palace', 'storeys sourced (B), height and outline by eye')
b(920206, 'Seventh Avenue and W 47th, corner', 32, rect(-593.5, -568, -1945.5, -1929), REC + 'ronson_corner', A)
b(920214, 'Low front between the Palace and the corner', 9, rect(-593.5, -572, -1929, -1918), REC + 'v. s74', 'seen in the photograph of 1974 (A), size by eye')
b(920207, 'North end, low wedge with the showroom', 9, [[-644, -1962.5], [-619.5, -1962.5], [-619.5, -2022], [-660, -2022]], REC + 'north_end', A)
b(920208, '1600 Broadway', 44, [[-664, -2039], [-623, -2039], [-623, -2101], [-680, -2101]], REC + 'b1600', A)
b(920209, 'Broadway, NW corner of W 46th', 15, [[-649, -1882.5], [-653, -1898], [-685, -1898], [-685, -1882.5]], REC + 'v. l70', 'row sourced from photographs, houses by eye')
b(920210, 'Broadway, W 46th to 47th, west side, second', 19, [[-653, -1898], [-657.5, -1914], [-685, -1914], [-685, -1898]], REC + 'l70', 'as above')
b(920211, 'Broadway, W 46th to 47th, west side, third', 13, [[-657.5, -1914], [-662, -1930], [-685, -1930], [-685, -1914]], REC + 'l70', 'as above')
b(920212, 'Broadway, SW corner of W 47th', 17, [[-662, -1930], [-666, -1945.5], [-690, -1945.5], [-690, -1930]], REC + 'l70', 'as above')
b(920213, 'Dark slab of 48 storeys, W 50th to 51st', 204, rect(-800, -738, -2262, -2198), REC + 'b1633', 'seen in the photographs; name, place and height from memory')
json.dump({'note': 'Times Square, July 1974: outlines and heights the map lacks or has wrong. top: metres above the sidewalk; rings in world x, z. North of z = -1874 the modelled city ends.', 'buildings': out}, open('docs/exteriors/timessq_massing.json', 'w'), indent=1)
print([(q['building'], q['name'][:40], q['top'], q['replaces']) for q in out])
