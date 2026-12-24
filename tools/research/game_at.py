#!/usr/bin/env python3
"""Which game building stands at a place: reads the built map itself (public/data/chunks), so buildings without a front of their own are in it too.
  python3 tools/research/game_at.py -912 -1330        world x, z: ids, roof height in meters, outline box
  python3 tools/research/game_at.py id 1344 2631      the same by building id
Ask it before calling a building missing: game_fronts.ts only knows the fronts the exteriors chats drew."""
import glob, os, struct, sys
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public', 'data', 'chunks', '*.bin')


def load():
    """Building id -> (roof height, outer rings in world meters)."""
    found = {}
    for path in glob.glob(ROOT):
        parts = os.path.basename(path)[:-4].split('_')
        if len(parts) != 2: continue
        cx, cz = (int(q) * 200 + 100 for q in parts)
        data, o = open(path, 'rb').read(), 12
        while o < len(data):
            tag, size = struct.unpack_from('<4sI', data, o); p = o + 12
            for _ in range(struct.unpack_from('<I', data, o + 8)[0] if tag == b'BLDG' else 0):
                bid, height = struct.unpack_from('<I', data, p)[0], struct.unpack_from('<H', data, p + 10)[0] / 10
                rings = struct.unpack_from('<H', data, p + 14)[0]; p += 16
                for r in range(rings):
                    n = struct.unpack_from('<H', data, p)[0]
                    if r == 0: found.setdefault(bid, (height, []))[1].append([(cx + x / 100, cz + z / 100) for x, z in struct.iter_unpack('<hh', data[p + 2:p + 2 + 4 * n])])
                    p += 2 + 4 * n
            o += 8 + size
    return found


def inside(x, z, ring):
    hit = False
    for (a, b), (c, d) in zip(ring, ring[1:] + ring[:1]):
        if (b > z) != (d > z) and x < (c - a) * (z - b) / (d - b) + a: hit = not hit
    return hit


if __name__ == '__main__':
    args = sys.argv[1:]
    if len(args) < 2: sys.exit(__doc__)
    B = load()
    ids = [int(a) for a in args[1:]] if args[0] == 'id' else [i for i, (_, rs) in B.items() if any(inside(float(args[0]), float(args[1]), r) for r in rs)]
    if not ids: print('no game building here')
    for i in ids:
        if i not in B: print(i, 'not in the map'); continue
        h, rs = B[i]; xs, zs = [p[0] for r in rs for p in r], [p[1] for r in rs for p in r]
        print(f'{i}: roof {h} m, x {min(xs):.1f} to {max(xs):.1f}, z {min(zs):.1f} to {max(zs):.1f}')
