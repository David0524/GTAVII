/** The scene camera's side: room for the lens, sight of the other, and him inside the picture. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { frameSide } from '../src/engine/sceneFrame';

const lead = { x: 0, y: 0, z: 0 }, other = { x: 0, y: 0, z: -1.3 };
test('open floor: a little to one side, the nearer one, with room and sight', () => { const a = frameSide(() => null, lead, other, 0.3), b = frameSide(() => null, lead, other, -0.3); assert.ok(a.clear && a.arm === 3 && a.k > 0.2 && a.k < 0.9, JSON.stringify(a)); assert.ok(b.k < 0); });
test('a wall behind on that side: the other side; a side that jammed is not taken again', () => {
  const wall = (x: number, _y: number, _z: number, dx: number, _dy: number, _dz: number, len: number) => (dx > 0.05 ? Math.min(len, 0.4) : null) as number | null; assert.ok(frameSide(wall, lead, other, 0.3).k < 0); const k = frameSide(() => null, lead, other, 0.3).k; assert.notEqual(frameSide(() => null, lead, other, 0.3, [k]).k, k);
});
test('a tiny room, half a metre behind him everywhere: he is still in the picture, not out of it to the side', () => { const q = frameSide((_x, _y, _z, _dx, dy, _dz, len) => (dy > 0 ? Math.min(len, 0.6) : null), lead, other, 0.3); assert.ok(q.clear, JSON.stringify(q)); assert.ok(Math.abs(q.k) < 1); });
