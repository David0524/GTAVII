"""Times Square's masses of July 1974 that the map lacks or has wrong -> docs/exteriors/timessq_massing.json (format of north_massing.json).
   python3 tools/exteriors/timessq_massing.py   (W 45th to 46th is in src/shared/chunkFormat.ts, RESHAPED)"""
import json
out = []
def b(id, name, top, ring, source, certainty, replaces=()): out.append(dict(building=id, new=True, replaces=list(replaces), name=name, top=top, ring=ring, source=source, certainty=certainty))
def rect(x0, x1, z0, z1): return [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]
REC = 'docs/research/buildings/timessq.json: '
A = 'building sourced (A), height and outline by eye from the photographs'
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
