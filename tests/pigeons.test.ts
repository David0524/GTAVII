import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { pigeonGeometry } from '../src/wildlife/pigeonMesh';
import { Pigeons, bob, type AnimalView } from '../src/wildlife/Pigeons';

test('a pigeon is pigeon-sized, stands on its feet, and its shells face out', () => {
  for (const lv of [0, 1, 2] as const) {
    const g = pigeonGeometry(lv), box = new THREE.Box3().setFromBufferAttribute(g.attributes.position as THREE.BufferAttribute), open = new THREE.Box3().setFromBufferAttribute(g.attributes.pos2 as THREE.BufferAttribute), s = box.getSize(new THREE.Vector3());
    assert.ok(s.z > 0.29 && s.z < 0.36, `length ${s.z}`); assert.ok(Math.abs(box.min.y) < 0.012, `feet at ${box.min.y}`); assert.ok(s.y > 0.23 && s.y < 0.28, `height ${s.y}`);
    const span = open.max.x - open.min.x; assert.ok(span > 0.62 && span < 0.72, `span ${span}`);
    const tris = g.index!.count / 3; assert.ok(tris <= [1500, 520, 130][lv], `level ${lv}: ${tris} triangles`);
    // body rings: the normal points away from the spine
    const p = g.attributes.position, n = g.attributes.normal, part = g.attributes.aPart, skin = g.attributes.aSkin; let out = 0, all = 0;
    for (let i = 0; i < p.count; i++) if (!part.getY(i) && !part.getZ(i) && !part.getW(i) && !skin.getX(i) && Math.abs(p.getX(i)) > 0.01) { all++; if (n.getX(i) * p.getX(i) > 0) out++; }
    assert.ok(out > all * 0.95, `${out} of ${all} face out`);
  }
});
test('the head holds still while the body walks on, then darts forward', () => {
  assert.ok(Math.abs(bob(0) - 1) < 1e-9 && Math.abs(bob(0.7) + 1) < 1e-9); let up = 0; for (let i = 0; i < 100; i++) if (bob((i + 1) / 100 - 1e-9) > bob(i / 100)) up++; assert.ok(up < 35, 'the thrust is the short part');
});
test('only near pigeons are drawn, other animals are left alone, and nothing is NaN', () => {
  const P = new Pigeons('high'), cam = new THREE.Vector3(), v = (id: number, x: number, o: Partial<AnimalView> = {}): AnimalView => ({ id, species: 'pigeon', x, y: 0.15, z: 0, yaw: 0, speed: 0, state: 'peck', variant: id, ...o });
  const L = [v(1, 3), v(2, 20, { state: 'walk', speed: 0.4 }), v(3, 90, { state: 'fly', speed: 9 }), v(4, 400), v(5, 2, { species: 'rat' })];
  for (let i = 0; i < 300; i++) { L[2].y = 0.15 + i * 0.03; P.sync(L, 1 / 60, cam); }
  assert.equal(P.count, 3); for (const m of P.root.children as THREE.Mesh[]) for (const x of ((m.geometry.attributes.iBird0 as unknown as THREE.InterleavedBufferAttribute).data.array as Float32Array)) assert.ok(Number.isFinite(x));
  P.sync([], 1 / 60, cam); assert.ok(P.root.children.every((c) => !c.visible));
});
test('birds of a flock keep out of each other, however the sim walks them', () => {
  const P = new Pigeons('high'), cam = new THREE.Vector3(), R = (() => { let a = 74; return () => (a = (a * 16807) % 2147483647) / 2147483647; })();
  const L = Array.from({ length: 10 }, (_, i) => ({ id: i + 1, species: 'pigeon', x: R() - 0.5, y: 0, z: R() - 0.5, yaw: R() * 6, speed: 0, state: 'peck', variant: i, tx: 0, tz: 0, t: R() * 2 }));
  let deep = 0, pairs = 0, jump = 0; const last = new Map<number, { x: number; z: number }>();
  for (let f = 0; f < 3600; f++) {
    for (const b of L) { if (b.state === 'walk') { const dx = b.tx - b.x, dz = b.tz - b.z, d = Math.hypot(dx, dz); if (d < 0.02) { b.state = 'peck'; b.speed = 0; b.t = 1 + R() * 2; } else { b.speed = 0.45; b.yaw = Math.atan2(-dx, -dz); b.x += dx / d * 0.0075; b.z += dz / d * 0.0075; } } else if ((b.t -= 1 / 60) < 0) { b.tx = (R() - 0.5) * 2; b.tz = (R() - 0.5) * 2; b.state = 'walk'; } }
    P.sync(L, 1 / 60, cam); if (f < 120) continue;
    const at = L.map((b) => P.placeOf(b)); at.forEach((p, i) => { const o = last.get(i); if (o) jump = Math.max(jump, Math.hypot(p.x - o.x, p.z - o.z) * 60); last.set(i, p); });
    for (let i = 0; i < at.length; i++) for (let j = i + 1; j < at.length; j++) { const d = Math.hypot(at[i].x - at[j].x, at[i].z - at[j].z); if (d < 0.5) pairs++; if (d < 0.13) deep++; }
  }
  assert.ok(pairs > 1000); assert.ok(deep < pairs * 0.01, `${deep} of ${pairs} close pairs overlap`); assert.ok(jump < 2.5, `fastest ${jump} m/s`);
});
