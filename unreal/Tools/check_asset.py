"""Checks one delivered piece, or a folder of pieces, against docs/unreal/ASSETS.md. No Unreal needed.

    python3 unreal/Tools/check_asset.py unreal/Import/<chat>/<piece> [more folders]
"""
import json
import os
import re
import struct
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import glb  # noqa: E402

NAME = re.compile(r'^(sm|sk|a)_[a-z0-9_]+$')
SLOT = re.compile(r'^[a-z0-9_]+$')
HULL = re.compile(r'^(UCX|UBX|USP|UCP)_(.+?)(_\d+)?$')
KINDS = {'building', 'prop', 'vehicle', 'person', 'garment', 'plant', 'food', 'room', 'street', 'clip'}
TYPES = {'opaque', 'masked', 'glass', 'emissive'}
SUFFIX = {'bc': '_bc.png', 'n': '_n.png', 'orm': '_orm.png', 'm': '_m.png', 'e': '_e.png'}
MAX_BYTES = 50 * 1024 * 1024


def png_size(path):
    with open(path, 'rb') as f:
        h = f.read(26)
    if h[:8] != b'\x89PNG\r\n\x1a\n':
        raise ValueError('not a PNG')
    w, hgt = struct.unpack('>II', h[16:24])
    return w, hgt, h[24]


def numbers(v, n, lo=None, hi=None):
    return isinstance(v, list) and len(v) == n and all(isinstance(x, (int, float)) and not isinstance(x, bool) and (lo is None or x >= lo) and (hi is None or x <= hi) for x in v)


def check_materials(folder, mats, slots, bad):
    for s in sorted(slots - set(mats)):
        bad(f'material slot "{s}" of the glb is not in asset.json')
    for s in sorted(set(mats) - slots):
        bad(f'material "{s}" is in asset.json but not in the glb')
    for s, m in mats.items():
        if not SLOT.match(s):
            bad(f'material "{s}": lower case, digits and _ only')
        if m.get('type') not in TYPES:
            bad(f'material "{s}": type must be one of {sorted(TYPES)}')
        if 'tile_m' in m and not numbers(m['tile_m'], 2, 0.001):
            bad(f'material "{s}": tile_m must be two lengths in meters')
        for key in ('color', 'tint'):
            if key in m and not numbers(m[key], 3, 0):
                bad(f'material "{s}": {key} must be three linear numbers')
        if m.get('type') == 'masked' and 'm' not in m and 'bc' not in m:
            bad(f'material "{s}": masked needs a mask (m) or a base color with alpha')
        if m.get('type') == 'emissive' and not m.get('nits'):
            bad(f'material "{s}": emissive needs nits')
        if 'bc' not in m and 'color' not in m:
            bad(f'material "{s}": needs bc or color')
        for key, end in SUFFIX.items():
            if key not in m:
                continue
            path = os.path.normpath(os.path.join(folder, m[key]))
            if not m[key].endswith(end) or not os.path.basename(path).startswith('t_'):
                bad(f'material "{s}": {key} should be named t_..{end}, is {m[key]}')
            if not os.path.isfile(path):
                bad(f'material "{s}": {m[key]} does not exist')
                continue
            try:
                w, h, depth = png_size(path)
            except ValueError as e:
                bad(f'material "{s}": {m[key]}: {e}')
                continue
            if w & (w - 1) or h & (h - 1) or max(w, h) > 4096:
                bad(f'material "{s}": {m[key]} is {w}x{h}; powers of two up to 4096')
            if depth != 8:
                bad(f'material "{s}": {m[key]} has {depth} bits a channel; 8 wanted')


def check_mesh(path, a, bad):
    """-> material slots used by visible nodes"""
    size = os.path.getsize(path)
    if size > MAX_BYTES:
        bad(f'glb is {size / 1048576:.0f} MB; 50 is the limit')
    try:
        doc, _ = glb.read(path)
    except ValueError as e:
        bad(str(e))
        return None
    if doc.get('images') or doc.get('textures'):
        bad('the glb has pictures inside; textures belong beside it as PNG')
    for ext in doc.get('extensionsRequired', []):
        bad(f'the glb needs the extension {ext}; export without compression')
    meshes, acc, mats = doc.get('meshes', []), doc.get('accessors', []), doc.get('materials', [])
    names, slots, visible = [], set(), []
    for i, n in enumerate(doc.get('nodes', [])):
        name = n.get('name')
        if not name:
            bad(f'node {i} has no name')
            continue
        names.append(name)
        if any(abs(s - 1) > 1e-4 for s in n.get('scale', [1, 1, 1])):
            bad(f'node "{name}" still has a scale; apply it')
        if 'matrix' in n:
            bad(f'node "{name}" has a matrix; export position and rotation instead')
        if 'mesh' not in n:
            continue
        hull = HULL.match(name)
        if not hull:
            visible.append(name)
        for p in meshes[n['mesh']]['primitives']:
            at = p['attributes']
            if p.get('mode', 4) != 4:
                bad(f'node "{name}" is not made of triangles')
            if hull:
                continue
            for need in ('NORMAL', 'TEXCOORD_0'):
                if need not in at:
                    bad(f'node "{name}" has no {need}')
            if 'material' not in p:
                bad(f'node "{name}" has a surface without a material')
            else:
                slots.add(mats[p['material']].get('name', ''))
            box = acc[at['POSITION']]
            if 'min' in box and max(b - t for b, t in zip(box['max'], box['min'])) > 1000:
                bad(f'node "{name}" is more than 1000 m long; is it in meters?')
    for name in sorted({n for n in names if names.count(n) > 1}):
        bad(f'two nodes are named "{name}"')
    hulls = [HULL.match(n) for n in names if HULL.match(n)]
    for h in hulls:
        if h.group(2) not in visible:
            bad(f'collision node "{h.group(0)}" belongs to no part "{h.group(2)}"')
    if a.get('collision') == 'named' and not hulls:
        bad('collision is "named" but the glb has no UCX_ or UBX_ node')
    for part in a.get('pivots', {}):
        if part not in visible:
            bad(f'pivot for "{part}", but there is no such part')
    if a.get('kind') == 'clip':
        if not doc.get('animations'):
            bad('a clip without animation')
    elif not visible:
        bad('the glb has no visible part')
    return slots


def check(folder):
    """-> list of faults"""
    faults = []
    bad = faults.append
    try:
        with open(os.path.join(folder, 'asset.json'), encoding='utf-8') as f:
            a = json.load(f)
    except (OSError, ValueError) as e:
        return [f'asset.json: {e}']
    name = os.path.basename(os.path.normpath(folder))
    if a.get('id') != name:
        bad(f'id "{a.get("id")}" is not the folder\'s name "{name}"')
    if not NAME.match(name):
        bad(f'"{name}": should be sm_.., sk_.. or a_.., lower case')
    if a.get('kind') not in KINDS:
        bad(f'kind must be one of {sorted(KINDS)}')
    if a.get('parts', 'combined') not in ('combined', 'separate'):
        bad('parts must be "combined" or "separate"')
    if a.get('collision') not in ('named', 'complex', 'none') and a.get('kind') != 'clip':
        bad('collision must be "named", "complex" or "none"')
    if a.get('kind') != 'clip' and not isinstance(a.get('nanite'), bool):
        bad('nanite must be true or false')
    for key in ('by', 'sources'):
        if not a.get(key):
            bad(f'"{key}" is missing')
    if not isinstance(a.get('not_exported'), list):
        bad('"not_exported" is missing; an empty list if everything was exported')
    if 'place' in a and not (numbers(a['place'].get('p'), 3) and isinstance(a['place'].get('yaw'), (int, float))):
        bad('place needs p (three numbers) and yaw')
    mesh = os.path.join(folder, a.get('mesh') or '')
    if a.get('mesh') != f'{name}.glb' or not os.path.isfile(mesh):
        bad(f'mesh must be "{name}.glb" and exist')
        return faults
    slots = check_mesh(mesh, a, bad)
    if slots is not None:
        check_materials(folder, a.get('materials', {}), slots, bad)
    return faults


def pieces(root):
    if os.path.isfile(os.path.join(root, 'asset.json')) or not os.path.isdir(root):
        return [root]
    return sorted(d for d, _, files in os.walk(root) if 'asset.json' in files)


def main(roots):
    found = [p for r in roots for p in pieces(r)]
    if not found:
        print('no asset.json found')
        return 1
    failed = 0
    for p in found:
        faults = check(p)
        failed += bool(faults)
        print(f'{p}: {"OK" if not faults else f"{len(faults)} faults"}')
        for x in faults:
            print(f'  - {x}')
    return 1 if failed else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]) if len(sys.argv) > 1 else (print(__doc__) or 2))
