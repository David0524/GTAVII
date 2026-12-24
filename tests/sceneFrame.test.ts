/** The scene camera's side: room for the lens, sight of the other, and him inside the picture. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hides, eyeToEye, frameSide, inFull, firstPole } from '../src/engine/sceneFrame';

const lead = { x: 0, y: 0, z: 0 }, other = { x: 0, y: 0, z: -1.3 };
test('open floor: a little to one side, the nearer one, with room and sight', () => { const a = frameSide(() => null, lead, other, 0.3), b = frameSide(() => null, lead, other, -0.3); assert.ok(a.clear && a.arm === 3 && a.k > 0.2 && a.k < 0.9, JSON.stringify(a)); assert.ok(b.k < 0); });
test('a wall behind on that side: the other side; a side that jammed is not taken again', () => {
  const wall = (x: number, _y: number, _z: number, dx: number, _dy: number, _dz: number, len: number) => (dx > 0.05 ? Math.min(len, 0.4) : null) as number | null; assert.ok(frameSide(wall, lead, other, 0.3).k < 0); const k = frameSide(() => null, lead, other, 0.3).k; assert.notEqual(frameSide(() => null, lead, other, 0.3, [k]).k, k);
});
test('a tiny room, half a metre behind him everywhere: he is still in the picture, not out of it to the side', () => { const q = frameSide((_x, _y, _z, _dx, dy, _dz, len) => (dy > 0 ? Math.min(len, 0.6) : null), lead, other, 0.3); assert.ok(q.clear, JSON.stringify(q)); assert.ok(Math.abs(q.k) < 1); });
test('in full: on open floor yes; half behind a pillar, or past one the lead looks round, no', () => {
  const post = (x0: number, x1: number, z0: number, z1: number) => (x: number, _y: number, z: number, dx: number, _dy: number, dz: number, len: number) => { let t0 = 0, t1 = len; for (const [o, d, a, b] of [[x, dx, x0, x1], [z, dz, z0, z1]]) { if (Math.abs(d) < 1e-9) { if (o < a || o > b) return null; continue; } let p = (a - o) / d, q = (b - o) / d; if (p > q) [p, q] = [q, p]; t0 = Math.max(t0, p); t1 = Math.min(t1, q); } return t0 <= t1 ? t0 : null; };
  const him = { x: 0, y: 0, z: -3 }; assert.ok(inFull(() => null, lead, him)); assert.ok(!inFull(post(0.1, 0.6, -1.8, -1.3), lead, him)); assert.ok(!inFull(post(-0.3, 0.3, -1.8, -1.3), lead, him)); assert.ok(inFull(post(4, 5, -1.8, -1.3), lead, him));
});

test('a signal post between the lens and the speaker counts: the camera takes a side from which she is seen past it', () => {
  assert.equal(firstPole([{ x: 0, z: -3, r: 0.15 }], 0, 0, 0, -1, null, 5), 3); assert.equal(firstPole([{ x: 0.5, z: -3, r: 0.15 }], 0, 0, 0, -1, 4, 5), 4); assert.equal(firstPole([{ x: 0, z: -3, r: 0.15 }], 0, 0, 0, -1, 2, 5), 2);
  const p = { x: 0, y: 0, z: 0 }, at = { x: 0, y: 0, z: -4.5 }, open = () => null, free = frameSide(open, p, at, 0, [], 0.5);
  // a post straight in the way of the side it takes on an open street
  const to = 0, y = to + free.k, sx = 0.5, lx = Math.sin(y) * 2.8 + Math.cos(y) * sx, lz = Math.cos(y) * 2.8 - Math.sin(y) * sx, posts = [{ x: (lx + at.x) / 2, z: (lz + at.z) / 2, r: 0.3 }];
  const q = frameSide((x, _y, z, ax, _ay, az, len) => firstPole(posts, x, z, ax, az, null, len), p, at, 0, [], 0.5); assert.ok(q.clear, 'seen'); assert.ok(Math.abs(q.k - free.k) > 0.2, `${q.k} and ${free.k}`);
});

test('a wall between the two: they do not see each other, whatever a camera may see round it; a table does not count', () => {
  const p = { x: 0, y: 0, z: 0 }, at = { x: 3, y: 0, z: 0 }, wall = (top: number) => (x: number, y: number, _z: number, ax: number, _ay: number, _az: number, len: number) => (ax > 0 && y < top && (1.5 - x) / ax < len ? (1.5 - x) / ax : null);
  assert.equal(eyeToEye(wall(3), p, at), false); assert.equal(eyeToEye(wall(1), p, at), true);
});

test('behind the lead, or beside him, as the lens has it', () => {
  const p = { x: 0, y: 0, z: 0 }; assert.ok(hides({ x: 0, z: 2 }, p, { x: 0.1, y: 0, z: -0.8 })); assert.ok(!hides({ x: 0, z: 2 }, p, { x: 0.8, y: 0, z: -0.5 })); assert.ok(!hides({ x: 0, z: 2 }, p, { x: 0, y: 0, z: 1 }), 'in front of him');
});
