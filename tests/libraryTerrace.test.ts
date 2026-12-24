/** The Library's terrace is solid: the player's capsule (settings of PlayerController.ts) on the real ground, against the boxes the engine is given. */
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import RAPIER from '@dimforge/rapier3d-compat';
import { heightAt, setTerrainData } from '../src/shared/terrain';
import { cornerBoxes, LIBRARY_SEAT, RISE, terraceBoxes } from '../src/world/exteriors/midtown42/terrace';

const HALF = 0.6, R = 0.32, FOOT = HALF + R;
let world: RAPIER.World, base = 0;
before(async () => {
  const b = fs.readFileSync(new URL('../public/data/terrain.bin', import.meta.url)); setTerrainData(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
  await RAPIER.init(); world = new RAPIER.World({ x: 0, y: -9.81, z: 0 }); base = heightAt(...LIBRARY_SEAT) + 0.15;
  const x0 = -69, z0 = -1530, nx = 30, nz = 65, v: number[] = [], i: number[] = []; // the sidewalk as the map draws it
  for (let a = 0; a <= nx; a++) for (let c = 0; c <= nz; c++) { const x = x0 + a, z = z0 + c * 2; v.push(x, heightAt(x, z) + 0.15, z); if (a < nx && c < nz) { const p = a * (nz + 1) + c, q = p + nz + 1; i.push(p, p + 1, q, q, p + 1, q + 1); } }
  world.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array(v), new Uint32Array(i)));
  for (const s of terraceBoxes(true)) world.createCollider(RAPIER.ColliderDesc.cuboid(s.hx, s.hy, s.hz).setTranslation(s.x, s.y, s.z));
});
/** walk from a to b at 1.6 m/s; the feet at the end */
function walk(a: [number, number], b: [number, number], y = heightAt(...a) + 0.2): { x: number; y: number; z: number } {
  const body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(a[0], y + FOOT, a[1])), col = world.createCollider(RAPIER.ColliderDesc.capsule(HALF, R), body), k = world.createCharacterController(0.03);
  k.enableAutostep(0.4, 0.15, false); k.enableSnapToGround(0.35); k.setMaxSlopeClimbAngle((50 * Math.PI) / 180); k.setMinSlopeSlideAngle((60 * Math.PI) / 180); k.setSlideEnabled(true); world.step();
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), h = 1 / 60, dx = ((b[0] - a[0]) / L) * 1.6 * h, dz = ((b[1] - a[1]) / L) * 1.6 * h, n = Math.ceil(L / (1.6 * h)); let vy = 0;
  for (let q = 0; q < n * 1.3; q++) { const p = body.translation(); if ((p.x - a[0]) * dx + (p.z - a[1]) * dz >= L * 1.6 * h) break; vy = k.computedGrounded() ? -0.5 : vy - 9.81 * h; k.computeColliderMovement(col, { x: dx, y: vy * h, z: dz }); const m = k.computedMovement(); body.setNextKinematicTranslation({ x: p.x + m.x, y: p.y + m.y, z: p.z + m.z }); world.step(); }
  const p = body.translation(); world.removeRigidBody(body); world.removeCharacterController(k); return { x: p.x, y: p.y - FOOT, z: p.z };
}
test('up the steps to the doors, and down again, over their whole width', () => {
  for (const z of [-1451, -1458, -1466.2, -1474, -1481.5]) {
    const up = walk([-45, z], [-66, z]); assert.ok(up.x < -65.8, `stopped at x ${up.x.toFixed(2)} on the way up at z ${z}`); assert.ok(Math.abs(up.y - base - RISE) < 0.08, `feet at ${(up.y - base).toFixed(2)} over the base, terrace ${RISE}`);
    const down = walk([-66, z], [-45, z], up.y + 0.02); assert.ok(down.x > -45.2 && Math.abs(down.y - heightAt(-45, z) - 0.15) < 0.12, `down at z ${z}: x ${down.x.toFixed(2)}, ${(down.y - heightAt(-45, z)).toFixed(2)} m over the road`);
  }
});
test('nobody walks through the stone: walls, lions, urns, flagpoles', () => {
  for (const z of [-1415, -1430, -1440, -1500, -1515]) assert.ok(walk([-46, z], [-60, z]).x > -52, `through the terrace wall at z ${z}`);
  for (const s of terraceBoxes(true).filter((b) => b.hz < 1.3 && b.y - b.hy > base + 1)) { const top = base + RISE + 0.02; if (s.x + s.hx > -52) continue; const p = walk([s.x - s.hx - 1, s.z], [s.x + s.hx + 1, s.z], top); assert.ok(p.x < s.x + s.hx || Math.abs(p.z - s.z) > s.hz, `through the box at ${s.x.toFixed(1)}, ${s.z.toFixed(1)}`); }
});
test('no box while the switch is off, so the engine may call it at any time', () => { assert.equal(terraceBoxes(false, false).length, 0); assert.equal(terraceBoxes(true, false).length, 29); });
test('the corner of Broadway and 42nd Street is closed all round: from every place on the sidewalk the way in is barred', () => {
  const w = new RAPIER.World({ x: 0, y: 0, z: 0 }); for (const s of cornerBoxes(true)) w.createCollider(RAPIER.ColliderDesc.cuboid(s.hx, s.hy, s.hz).setTranslation(s.x, s.y, s.z).setRotation({ x: 0, y: Math.sin(s.yaw / 2), z: 0, w: Math.cos(s.yaw / 2) })); w.step();
  const c = { x: -520, z: -1590 }; for (let i = 0; i < 180; i++) { const a = -Math.PI * 0.62 + (i / 180) * Math.PI * 1.9, d = { x: Math.sin(a), y: 0, z: Math.cos(a) }, y = heightAt(-540, -1566) + 1; if (d.x > 0.55 && Math.abs(d.z) < 0.8) continue; /* (the east side leans on the neighbor) */ const q = { x: c.x + d.x * 70, y, z: c.z + d.z * 70 }, h = w.castShape(q, { x: 0, y: 0, z: 0, w: 1 }, { x: -d.x, y: 0, z: -d.z }, new RAPIER.Ball(0.32), 0, 70, true); assert.ok(h && h.time_of_impact < 55, `a way in at ${((a * 180) / Math.PI).toFixed(0)} degrees`); }
  assert.equal(cornerBoxes(false).length, 0);
});
