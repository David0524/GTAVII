"""python3 -m unittest unreal/Tools/test_tools.py : the checker must find what the contract forbids."""
import json
import os
import struct
import sys
import tempfile
import unittest
import zlib

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import check_asset  # noqa: E402
import glb  # noqa: E402


def png(path, w, h):
    def chunk(t, d):
        return struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d))
    with open(path, 'wb') as f:
        f.write(b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0)) + chunk(b'IDAT', zlib.compress((b'\0' + b'\x80' * 3 * w) * h)) + chunk(b'IEND', b''))


class Checker(unittest.TestCase):
    def faults(self, nodes=None, mats=('gray',), change=None, tex=None):
        with tempfile.TemporaryDirectory() as t:
            d = os.path.join(t, 'sm_x')
            os.mkdir(d)
            glb.write(os.path.join(d, 'sm_x.glb'), nodes or [glb.box('body', 'gray', (0, 0, 0), (1, 1, 1))], list(mats))
            a = {'id': 'sm_x', 'kind': 'prop', 'by': 'test', 'mesh': 'sm_x.glb', 'nanite': True, 'collision': 'none', 'sources': 'own', 'not_exported': [],
                 'materials': {'gray': {'type': 'opaque', 'color': [0.2, 0.2, 0.2]}}}
            if tex:
                png(os.path.join(d, tex[0]), *tex[1])
            if change:
                change(a)
            with open(os.path.join(d, 'asset.json'), 'w') as f:
                json.dump(a, f)
            return check_asset.check(d)

    def one(self, text, **kw):
        found = self.faults(**kw)
        self.assertEqual(len(found), 1, found)
        self.assertIn(text, found[0])

    def test_good(self):
        self.assertEqual(self.faults(), [])

    def test_good_texture(self):
        self.assertEqual(self.faults(tex=('t_a_bc.png', (64, 32)), change=lambda a: a['materials']['gray'].update(bc='t_a_bc.png', tile_m=[1, 0.5])), [])

    def test_texture_faults(self):
        self.one('powers of two', tex=('t_a_bc.png', (100, 64)), change=lambda a: a['materials']['gray'].update(bc='t_a_bc.png'))
        self.one('does not exist', change=lambda a: a['materials']['gray'].update(bc='t_a_bc.png'))
        self.one('should be named', tex=('t_a_bc.png', (64, 64)), change=lambda a: a['materials']['gray'].update(n='t_a_bc.png'))

    def test_material_slots(self):
        self.one('not in asset.json', nodes=[glb.box('body', 'gray', (0, 0, 0), (1, 1, 1)), glb.box('lid', 'red', (0, 1, 0), (1, 2, 1))], mats=('gray', 'red'))
        self.one('not in the glb', change=lambda a: a['materials'].update(blue={'type': 'opaque', 'color': [0, 0, 1]}))

    def test_collision(self):
        self.one('no UCX_', change=lambda a: a.update(collision='named'))
        self.one('belongs to no part', nodes=[glb.box('body', 'gray', (0, 0, 0), (1, 1, 1)), glb.box('UCX_lid_01', None, (0, 0, 0), (1, 1, 1))])

    def test_centimeters(self):
        self.one('meters', nodes=[glb.box('body', 'gray', (0, 0, 0), (2500, 100, 100))])

    def test_pivot_and_names(self):
        self.one('no such part', change=lambda a: a.update(pivots={'door_fl': {}}))
        self.one('two nodes', nodes=[glb.box('body', 'gray', (0, 0, 0), (1, 1, 1))] * 2)
        self.one("folder's name", change=lambda a: a.update(id='sm_y'))
        self.one('not_exported', change=lambda a: a.pop('not_exported'))


class Box(unittest.TestCase):
    def test_faces_outward(self):
        b = glb.box('b', None, (0, 0, 0), (3, 1, 2))
        for k in range(0, len(b['indices']), 3):
            i, j, l = b['indices'][k:k + 3]
            u = [q - p for p, q in zip(b['positions'][i], b['positions'][j])]
            v = [q - p for p, q in zip(b['positions'][i], b['positions'][l])]
            c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
            self.assertGreater(sum(p * q for p, q in zip(c, b['normals'][i])), 0)


if __name__ == '__main__':
    unittest.main()
