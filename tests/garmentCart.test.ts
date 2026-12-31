import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildClothCart, CART } from '../src/world/exteriors/garment/cart';
import { DRAWN, GarmentRacks, type RackEntry } from '../src/world/exteriors/garment/rackView';
import * as THREE from 'three/webgpu';
import { buildCartons, buildDressRack, buildHandTruck, HAND_TRUCK, RACK } from '../src/world/exteriors/garment/goods';

test('the cloth cart: on the ground, within the space sim keeps for it, light enough to stand in numbers', () => {
  for (const lod of [0, 1] as const) for (let v = 0; v < 4; v++) {
    const a = buildClothCart(lod, v), P = a.position, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i++) { assert.ok(Number.isFinite(P[i])); lo[i % 3] = Math.min(lo[i % 3], P[i]); hi[i % 3] = Math.max(hi[i % 3], P[i]); }
    assert.ok(Math.abs(lo[1]) < 0.005, `stands at ${lo[1]}`); assert.ok(hi[1] < CART.height + 0.02); assert.ok(hi[0] - lo[0] <= CART.width + 0.05 && hi[2] - lo[2] <= CART.length + 0.2, `${(hi[0] - lo[0]).toFixed(2)} x ${(hi[2] - lo[2]).toFixed(2)}`);
    // front faces look out: each triangle's winding agrees with its normal
    let bad = 0; const I = a.index, N = a.normal; for (let i = 0; i < I.length; i += 3) { const [p, q, r] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], u = [0, 1, 2].map((c) => P[q + c] - P[p + c]), w = [0, 1, 2].map((c) => P[r + c] - P[p + c]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; if (n[0] * N[p] + n[1] * N[p + 1] + n[2] * N[p + 2] < -1e-9) bad++; }
    assert.equal(bad, 0, 'triangles facing in'); assert.ok(I.length / 3 < (lod ? 700 : 2200), `${I.length / 3} triangles`); if (v === 0) console.log(`# lod ${lod}: ${I.length / 3} triangles`);
  }
});

const GOODS = { rack: { build: buildDressRack, size: RACK, most: [1500, 700] }, 'hand truck': { build: buildHandTruck, size: HAND_TRUCK, most: [700, 300] }, cartons: { build: buildCartons, size: { length: 1.7, width: 1.9, height: 0.85 }, most: [200, 80] } } as const;
for (const [name, g] of Object.entries(GOODS)) test(`${name}: on the ground, its size, wound outward, light`, () => {
  for (const lod of [0, 1] as const) for (let v = 0; v < 6; v++) {
    const a = g.build(lod, v), P = a.position, N = a.normal, I = a.index, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i++) { assert.ok(Number.isFinite(P[i])); lo[i % 3] = Math.min(lo[i % 3], P[i]); hi[i % 3] = Math.max(hi[i % 3], P[i]); }
    assert.ok(Math.abs(lo[1]) < 0.005, `stands at ${lo[1]}`); assert.ok(hi[1] < g.size.height + 0.04, `${hi[1]} high`); assert.ok(hi[0] - lo[0] <= g.size.width + 0.08 && hi[2] - lo[2] <= g.size.length + 0.08, `${(hi[0] - lo[0]).toFixed(2)} x ${(hi[2] - lo[2]).toFixed(2)}`);
    let bad = 0; for (let i = 0; i < I.length; i += 3) { const [p, q, r] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], u = [0, 1, 2].map((c) => P[q + c] - P[p + c]), w = [0, 1, 2].map((c) => P[r + c] - P[p + c]); if ((u[1] * w[2] - u[2] * w[1]) * N[p] + (u[2] * w[0] - u[0] * w[2]) * N[p + 1] + (u[0] * w[1] - u[1] * w[0]) * N[p + 2] < -1e-9) bad++; }
    assert.equal(bad, 0, 'triangles facing in'); assert.ok(I.length / 3 <= g.most[lod], `lod ${lod}: ${I.length / 3} triangles`); if (!v) console.log(`# ${name} lod ${lod}: ${I.length / 3} triangles`);
  }
});

test('the racks on the street: one mesh each, facing sim\'s way, eased, reused, never more than twenty (sixteen, and the loads of four trucks)', async () => {
  const root = new THREE.Group(), view = new GarmentRacks(root, async () => new THREE.MeshBasicMaterial(), (x) => x * 0.02); await view.ready;
  const eye = { x: 0, z: 0 }, list: RackEntry[] = [{ id: 5, kind: 'garment_rack', x: 10, z: 4, yaw: Math.PI / 2, ped: 1, variant: 2 }, { id: 6, kind: 'box', x: 1, z: 1, yaw: 0, ped: 2, variant: 0 }, { id: 7, kind: 'cloth_cart', x: 60, z: 0, yaw: 0, ped: 3, variant: 1 }, { id: 8, kind: 'hand_truck', x: 300, z: 0, yaw: 0, ped: 3, variant: 3 }];
  view.update(list, eye, 1 / 60); const seen = () => (view.root.children as THREE.Mesh[]).filter((m) => m.visible); assert.equal(seen().length, 2, 'a box in the arms and a truck 300 m off are not drawn');
  const m = seen()[0]; m.updateMatrixWorld(true); const ahead = new THREE.Vector3(0, 0, 1).transformDirection(m.matrixWorld); assert.ok(ahead.x < -0.99, 'forward is (-sin yaw, -cos yaw)'); assert.ok(ahead.y < -0.01, 'downhill ahead'); assert.ok(Math.abs(m.position.y - 0.2) < 1e-6);
  const near = m.geometry, far = seen()[1].geometry; assert.ok(near.index!.count > far.index!.count * 0.5);
  list[0].x = 9.95; view.update(list, eye, 1 / 60); assert.ok(m.position.x < 10 && m.position.x > 9.95, 'eased'); for (let i = 0; i < 30; i++) view.update(list, eye, 1 / 60); assert.ok(Math.abs(m.position.x - 9.95) < 1e-3);
  view.update([], eye, 1 / 60); assert.equal(seen().length, 0); view.update(Array.from({ length: 40 }, (_, i) => ({ id: 100 + i, kind: DRAWN[i % 4], x: i, z: 0, yaw: 0, ped: -1, variant: i })), eye, 1 / 60); assert.equal(view.root.children.length, 20);
});
