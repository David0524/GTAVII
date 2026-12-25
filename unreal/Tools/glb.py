"""Read and write the small part of glTF binary that the asset contract needs. Plain Python, no Unreal."""
import json
import struct

SIZES = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}


def read(path):
    """-> (json, binary chunk)"""
    with open(path, 'rb') as f:
        b = f.read()
    if len(b) < 20 or b[:4] != b'glTF':
        raise ValueError('not a glb file')
    version, total = struct.unpack_from('<II', b, 4)
    if version != 2 or total != len(b):
        raise ValueError(f'glb version {version}, length {total} but the file has {len(b)} bytes')
    doc, binary, o = None, b'', 12
    while o < len(b):
        n, kind = struct.unpack_from('<II', b, o)
        body = b[o + 8:o + 8 + n]
        if kind == 0x4E4F534A:
            doc = json.loads(body)
        elif kind == 0x004E4942:
            binary = body
        o += 8 + n
    if doc is None:
        raise ValueError('glb without a JSON part')
    return doc, binary


def write(path, nodes, materials):
    """nodes: [{name, material, positions, normals, uvs, indices}], one mesh each. materials: slot names."""
    views, accessors, meshes, out, blob = [], [], [], [], b''

    def add(fmt, rows, kind, component, bounds=False):
        nonlocal blob
        flat = [v for r in rows for v in (r if isinstance(r, (tuple, list)) else (r,))]
        data = struct.pack(f'<{len(flat)}{fmt}', *flat)
        views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(data)})
        blob += data + b'\0' * (-len(data) % 4)
        a = {'bufferView': len(views) - 1, 'componentType': component, 'count': len(rows), 'type': kind}
        if bounds:
            a['min'] = [min(r[k] for r in rows) for k in range(3)]
            a['max'] = [max(r[k] for r in rows) for k in range(3)]
        accessors.append(a)
        return len(accessors) - 1

    for n in nodes:
        prim = {'attributes': {'POSITION': add('f', n['positions'], 'VEC3', 5126, True), 'NORMAL': add('f', n['normals'], 'VEC3', 5126),
                               'TEXCOORD_0': add('f', n['uvs'], 'VEC2', 5126)}, 'indices': add('I', n['indices'], 'SCALAR', 5125)}
        if n.get('material') is not None:
            prim['material'] = materials.index(n['material'])
        meshes.append({'name': n['name'], 'primitives': [prim]})
        out.append({'name': n['name'], 'mesh': len(meshes) - 1})
    doc = {'asset': {'version': '2.0', 'generator': 'tenderloin74 calibration'}, 'scene': 0, 'scenes': [{'nodes': list(range(len(out)))}], 'nodes': out,
           'meshes': meshes, 'materials': [{'name': m} for m in materials], 'accessors': accessors, 'bufferViews': views, 'buffers': [{'byteLength': len(blob)}]}
    j = json.dumps(doc, separators=(',', ':')).encode()
    j += b' ' * (-len(j) % 4)
    with open(path, 'wb') as f:
        f.write(b'glTF' + struct.pack('<II', 2, 12 + 8 + len(j) + 8 + len(blob)))
        f.write(struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(blob), 0x004E4942) + blob)


def box(name, material, lo, hi):
    """A closed box between two corners, normals out, UV in meters."""
    p, nrm, uv, idx = [], [], [], []
    for axis in range(3):
        u, v = (axis + 1) % 3, (axis + 2) % 3
        for side in (0, 1):
            n = [0.0, 0.0, 0.0]
            n[axis] = 1.0 if side else -1.0
            base = len(p)
            for cu, cv in ((0, 0), (1, 0), (1, 1), (0, 1)):
                q = [0.0, 0.0, 0.0]
                q[axis] = (lo, hi)[side][axis]
                q[u] = (lo, hi)[cu][u]
                q[v] = (lo, hi)[cv][v]
                p.append(q)
                nrm.append(n)
                uv.append([q[u], q[v]])
            idx += [base + k for k in ((0, 1, 2, 0, 2, 3) if side else (0, 2, 1, 0, 3, 2))]
    return {'name': name, 'material': material, 'positions': p, 'normals': nrm, 'uvs': uv, 'indices': idx}
