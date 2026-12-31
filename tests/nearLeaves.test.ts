import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { LEAFAGE, NearLeaves, sprayGeometry, type NearTree } from '../src/vegetation/NearLeaves';
import { nearLeaves } from '../src/vegetation/TreeKit';
import { SPRAY } from '../src/vegetation/gen/tree';

test('leaves have their true size and lie at every angle', () => {
  for (const kind of [0, 1, 3] as const) for (const near of [true, false]) {
    const g = sprayGeometry(kind, near), L = LEAFAGE[kind], n = g.attributes.normal, a = g.attributes.aLeaf; assert.ok(g.index!.count / 3 <= (near ? 1300 : 500), `${kind} ${near}: ${g.index!.count / 3} triangles`);
    let flat = 0, edge = 0, all = 0; for (let i = 0; i < n.count; i++) { assert.ok(Math.abs(Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) - 1) < 0.01); if (a.getW(i) > 0) continue; all++; const z = Math.abs(n.getZ(i)); if (z > 0.92) flat++; if (z < 0.5) edge++; }
    assert.ok(flat < all * 0.5 && edge > all * 0.08, `${kind}: ${flat} flat, ${edge} on edge of ${all}`); assert.ok(L.len[1] <= 0.24 && L.len[0] >= 0.08);
  }
});
test('every spray within reach is drawn once, a flood shrinks the circle and never leaves holes', () => {
  const card = (x: number, y: number, z: number) => [x, y, z, 1.1, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 0.1, 1]; assert.equal(card(0, 0, 0).length, SPRAY);
  const S: number[] = []; for (let i = 0; i < 9000; i++) S.push(...card(Math.sin(i) * 9, 3 + (i % 100) * 0.12, Math.cos(i * 1.7) * 9));
  const t: NearTree = { x: 50, y: 0, z: 20, s: 1, sw: 1.1, yaw: 0.7, phase: 1, tint: 0.5, dead: false, variant: 0, kind: 0, H: 21, W: 10, m: new THREE.Matrix4().compose(new THREE.Vector3(50, 0, 20), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.7, 0)), new THREE.Vector3(1.1, 1, 1.1)) };
  const N = new NearLeaves('high', [t], () => ({ sprays: S, twigs: [0, 5, 0, 0.02, 0.5, 5.2, 0, 0.01, 1, 0, 0.5] }), new THREE.Texture()), cam = new THREE.Vector3(50, 1.6, 20); N.update(cam); const R = (nearLeaves as unknown as { value: THREE.Vector4 }).value.w; let want = 0; const p = new THREE.Vector3();
  for (let i = 0; i < S.length; i += SPRAY) if (p.set(S[i + 12], S[i + 13], S[i + 14]).applyMatrix4(t.m).distanceTo(cam) <= R) want++;
  assert.ok(R < 13 && want > 1000); assert.ok(Math.abs(N.count - want) <= 1, `${N.count} drawn, ${want} cards folded`);
  N.update(new THREE.Vector3(200, 1.6, 20)); assert.equal(N.count, 0);
});
