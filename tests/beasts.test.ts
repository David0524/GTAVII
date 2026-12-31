import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { beastGeometry } from '../src/wildlife/beastMesh';
import { Beasts, SPECIES, type BeastView } from '../src/wildlife/Beasts';

test('each animal has its real size, stands on its feet and faces out, at every level', () => {
  // nose to root of tail, and height of the back (m): gray squirrel, brown rat, cat, medium dog
  const want = { squirrel: [0.23, 0.125], rat: [0.23, 0.08], cat: [0.49, 0.3], dog: [0.92, 0.58] };
  for (const s of SPECIES) for (const lv of [0, 1, 2] as const) {
    const g = beastGeometry(s, lv), p = g.attributes.position, part = g.attributes.aPart, ix = g.index!.array, box = new THREE.Box3().setFromBufferAttribute(p as THREE.BufferAttribute); let z0 = 9, z1 = -9, y1 = 0;
    for (let i = 0; i < p.count; i++) { if (!part.getY(i)) { z0 = Math.min(z0, p.getZ(i)); z1 = Math.max(z1, p.getZ(i)); } if (!part.getY(i) && !part.getX(i)) y1 = Math.max(y1, p.getY(i)); }
    assert.ok(Math.abs(z1 - z0 - want[s][0]) < want[s][0] * 0.12, `${s} ${lv}: length ${z1 - z0}`); assert.ok(Math.abs(y1 - want[s][1]) < want[s][1] * 0.13, `${s} ${lv}: back ${y1}`); assert.ok(Math.abs(box.min.y) < 0.012, `${s} ${lv}: feet ${box.min.y}`);
    let vol = 0; const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); for (let i = 0; i < ix.length; i += 3) { a.fromBufferAttribute(p, ix[i]); b.fromBufferAttribute(p, ix[i + 1]); c.fromBufferAttribute(p, ix[i + 2]); vol += a.dot(b.cross(c)) / 6; }
    assert.ok(vol > 0, `${s} ${lv}: inside out`); assert.ok(ix.length / 3 <= [6500, 1300, 260][lv], `${s} ${lv}: ${ix.length / 3} triangles`);
    // trunk, legs and tail alike: normals point away from the middle line of their own tube
    const n = g.attributes.normal; let out = 0, all = 0; for (let i = 0; i < p.count; i++) if (part.getZ(i) < 2 && Math.abs(part.getW(i)) > 0.6 && part.getX(i) < 0.5) { all++; if (n.getX(i) * part.getW(i) > 0) out++; } assert.ok(out > all * 0.93, `${s} ${lv}: ${out} of ${all} face out`);
  }
});
test('fur lies only on furred skin', () => { const g = beastGeometry('rat', 0, 8), f = g.attributes.aFur, part = g.attributes.aPart; for (let i = 0; i < f.count; i++) if (part.getZ(i) > 1) assert.equal(f.getY(i), 0); });
test('only near animals are drawn, birds are left alone, nothing is NaN, and an empty street costs nothing', () => {
  const B = new Beasts('high'), cam = new THREE.Vector3(), v = (id: number, species: string, x: number, o: Partial<BeastView> = {}): BeastView => ({ id, species, x, y: 0, z: 0, yaw: 0, speed: 0, state: 'sniff', variant: id, ...o });
  const L = [v(1, 'dog', 4, { leashedTo: 9 }), v(7, 'dog', 5), v(1, 'cat', 9, { state: 'flee', speed: 4 }), v(2, 'rat', 6, { state: 'dash', speed: 2.2 }), v(3, 'squirrel', 5, { state: 'sit' }), v(4, 'dog', 400, { leashedTo: 9 }), v(5, 'pigeon', 2), v(6, 'horse', 2)];
  for (let i = 0; i < 300; i++) B.sync(L, i % 7 ? 1 / 60 : 0, cam, [{ id: 9, x: 4.6, y: 0, z: 0.5, yaw: 0 }]);
  assert.equal(B.count, 4, 'the dog on nobody\'s leash stays out'); const tie = B.root.children.find((c) => c.name === 'wildlife:leash') as THREE.Mesh; assert.ok(tie.visible); const T = (tie.geometry.attributes.iTie0 as unknown as THREE.InterleavedBufferAttribute).data.array; assert.ok(Math.hypot(T[0] - T[4], T[1] - T[5], T[2] - T[6]) < 1.8, 'hand to collar'); for (const m of (B.root.children as THREE.Mesh[]).filter((c) => c !== tie)) for (const x of (m.geometry.attributes.iBeast0 as unknown as THREE.InterleavedBufferAttribute).data.array as Float32Array) assert.ok(Number.isFinite(x));
  B.sync([], 1 / 60, cam); assert.ok(B.root.children.every((c) => !c.visible));
});
