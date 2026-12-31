/** On the sidewalk a scene's people stand clear of the mailbox, the lamp post and the wall, and who leans has the wall at his back. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { streetSpots } from '../src/engine/streetSpot';
import { createCastStage, type StageBody } from '../src/engine/CastStage';

/** boxes standing in the street, as [x0, z0, x1, z1], 3 m high */
const rayIn = (boxes: number[][]) => (x: number, y: number, z: number, dx: number, _dy: number, dz: number, len: number) => {
  if (y > 3) return null; let best: number | null = null;
  for (const [x0, z0, x1, z1] of boxes) { let t0 = 0, t1 = best ?? len, ok = true; for (const [o, d, a, b] of [[x, dx, x0, x1], [z, dz, z0, z1]]) { if (Math.abs(d) < 1e-9) { if (o < a || o > b) ok = false; continue; } let p = (a - o) / d, q = (b - o) / d; if (p > q) [p, q] = [q, p]; t0 = Math.max(t0, p); t1 = Math.min(t1, q); } if (ok && t0 <= t1) best = t0; }
  return best;
};
const WALL = [10, -50, 30, 50], POST = [7.9, 1.9, 8.1, 2.1];

test('taken: a mailbox (drawn, no collider), a post, too near the wall; open sidewalk is not', () => {
  const s = streetSpots(rayIn([WALL, POST]), () => [{ x: 8, z: -3, r: 0.4 }]), at = (x: number, z: number) => s.taken({ x, y: 0.15, z });
  assert.ok(at(8.3, -3)); assert.ok(at(8.2, 2)); assert.ok(at(9.9, 0)); assert.ok(!at(8, 0)); assert.ok(!at(8.8, -3));
});
test('wall: he stands 30 cm off it with his back to it, not against a lamp post; none within reach is null', () => {
  const w = streetSpots(rayIn([WALL, POST]), () => []).wall({ x: 8, y: 0.15, z: 1.2 })!; assert.ok(Math.abs(w.x - 9.7) < 0.05, `x ${w.x}`); assert.ok(Math.sin(w.yaw) < -0.99, 'faces the street');
  assert.equal(streetSpots(rayIn([POST]), () => []).wall({ x: 8, y: 0.15, z: 1.2 }), null);
});

test('open: who is set down in a doorway steps out in front of it, not into the house; who has room stays', () => {
  // a front along z = 0 (the house at z < 0) with a door recess at x -0.6..0.6, the ground level everywhere
  const walls = rayIn([[-20, -1, -0.6, 0], [0.6, -1, 20, 0]]), ray = (x: number, y: number, z: number, dx: number, dy: number, dz: number, len: number) => (dy < 0 ? (y <= len ? y : null) : walls(x, y, z, dx, dy, dz, len));
  const s = streetSpots(ray, () => [{ x: 0, z: 1.5, r: 0.4 }]), out = (q: { z: number }) => q.z > 0;
  const q = s.open({ x: 0, y: 0, z: -0.2 }, out)!; assert.ok(q && q.z >= 0.7 && Math.hypot(q.x, q.z - 1.5) > 0.6 && Math.hypot(q.x, q.z + 0.2) <= 3, JSON.stringify(q));
  assert.equal(s.open({ x: 5, y: 0, z: 4 }, out), null); assert.equal(s.open({ x: 0, y: 0, z: -0.2 }, () => false), null);
});

test('open: whose place on the map lies on the front of the house comes out onto the sidewalk, a meter clear of the glass (Mayhew by the Corwin, M14)', () => {
  const walls = rayIn([[-20, -8, 20, 0]]), ray = (x: number, y: number, z: number, dx: number, dy: number, dz: number, len: number) => (dy < 0 ? (y <= len ? y : null) : walls(x, y, z, dx, dy, dz, len));
  for (const z of [0.05, 0, -0.3]) { const q = streetSpots(ray, () => []).open({ x: 3, y: 0, z }, (p) => p.z > 0)!; assert.ok(q && q.z >= 0.99 && q.z < 2, `${z}: ${JSON.stringify(q)}`); }
});

function rig(boxes: number[][], things: { x: number; z: number; r: number }[]) {
  const bodies = new Map<string, { o: THREE.Object3D; acts: string[] }>();
  const s = createCastStage({ ready: () => true, player: () => ({ x: 8, y: 0, z: 40 }), road: () => 0, ground: (x) => (Math.abs(x) < 6 ? 0 : Math.abs(x) < 10 ? 0.15 : 20), slots: () => [], streetDoors: () => [], inside: () => false, clear: () => true, street: streetSpots(rayIn(boxes), () => things),
    spawn: async (who) => { const b = { o: new THREE.Object3D(), acts: [] as string[] }; bodies.set(who, b); return { object: b.o, setDowned() {}, ...(() => { let yaw = 0, want = 0; return { setLocomotion: (l: { heading: number }) => { want = l.heading; }, teleport: (_x: number, _y: number, _z: number, w?: number) => { if (w !== undefined) yaw = w; }, update: () => { yaw = want; b.o.rotation.set(0, yaw, 0); } }; })(), dispose() {}, act: (n: string) => b.acts.push(n), lookAt() {}, setSeat() {} } as unknown as StageBody; }, bind: () => ({ down: false, release() {} }) });
  return { s, bodies, tick: async () => { for (let i = 0; i < 3; i++) { s.update(0.1); await new Promise((r) => setImmediate(r)); } } };
}
test('three people by a corner full of things: each on free sidewalk, none in another', async () => {
  const things = [[8, -1.7], [9.2, -1.2], [6.8, -1.2], [8, 1.5], [9.3, 0.4]].map(([x, z]) => ({ x, z, r: 0.4 })), r = rig([WALL], things), spots = streetSpots(rayIn([WALL]), () => things);
  r.s.stage([{ who: 'char.a' }, { who: 'char.b' }, { who: 'char.c' }], { x: 8, z: 0 }, null); await r.tick(); const at = [...r.bodies.values()].map((b) => b.o.position); assert.equal(at.length, 3);
  at.forEach((p, i) => { assert.equal(p.y, 0.15); assert.ok(!spots.taken(p), `${p.x.toFixed(1)}, ${p.z.toFixed(1)}`); for (const q of at.slice(i + 1)) assert.ok(p.distanceTo(q) > 0.75); });
  for (const p of at) assert.ok(r.s.somebodyAt({ x: p.x + 0.4, y: p.y, z: p.z }), 'nobody is set down in him'); assert.ok(!r.s.somebodyAt({ x: at[0].x, y: 9, z: at[0].z }) && !r.s.somebodyAt({ x: 8, y: 0.15, z: 20 }));
});
test('who leans leans on the wall; with no wall he stands', async () => {
  const r = rig([WALL], []); r.s.stage([{ who: 'char.a', pose: 'lean' }], { x: 8, z: 0 }, null); await r.tick(); const b = r.bodies.get('char.a')!; assert.ok(Math.abs(b.o.position.x - 9.7) < 0.05); assert.ok(Math.sin(b.o.rotation.y) < -0.99); assert.deepEqual(b.acts, ['lean_wall']);
  const q = rig([], []); q.s.stage([{ who: 'char.a', pose: 'lean' }], { x: 8, z: 0 }, null); await q.tick(); assert.deepEqual(q.bodies.get('char.a')!.acts, []);
});
