"""Writes the test piece that proves axes, scale, names and collision on the first real import (checked by import_assets.py).

A plate 3 m along x (east), 2 m along z (south), 0.1 m thick, foot at y = 0, and a post 1 m high near its east and south edge.
In Unreal its box must be X 0..300, Y 0..200, Z 0..110 cm. If Y came out as -200..0, or X and Y were swapped, the contract is wrong.
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import glb  # noqa: E402

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'Import', 'calibration', 'sm_axis_check')

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    glb.write(os.path.join(OUT, 'sm_axis_check.glb'), [
        glb.box('plate', 'gray', (0, 0, 0), (3, 0.1, 2)),
        glb.box('post', 'orange', (2.7, 0.1, 1.7), (2.9, 1.1, 1.9)),
        glb.box('UCX_plate_01', None, (0, 0, 0), (3, 0.1, 2)),
        glb.box('UCX_plate_02', None, (2.7, 0.1, 1.7), (2.9, 1.1, 1.9))], ['gray', 'orange'])
    with open(os.path.join(OUT, 'asset.json'), 'w') as f:
        json.dump({'id': 'sm_axis_check', 'kind': 'prop', 'by': 'unreal', 'mesh': 'sm_axis_check.glb', 'parts': 'combined', 'nanite': True, 'collision': 'named',
                   'materials': {'gray': {'type': 'opaque', 'color': [0.18, 0.18, 0.18], 'rough': 0.8, 'metal': 0}, 'orange': {'type': 'opaque', 'color': [0.6, 0.2, 0.02], 'rough': 0.5, 'metal': 0}},
                   'expect_cm': {'min': [0, 0, 0], 'max': [300, 200, 110], 'hulls': 2}, 'sources': 'own work', 'not_exported': []}, f, indent=2)
        f.write('\n')
