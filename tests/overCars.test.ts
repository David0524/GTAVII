/** Traffic has no colliders: the lens looks at him over a car and comes in before a truck. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { overCars, through, type CarBox } from '../src/camera/overCars';
const head = { x: 0, y: 1.55, z: 0 }, lens = { x: 0.4, y: 1.8, z: 5 };
const car = (x: number, z: number, h: number, yaw = 0): CarBox => ({ x, y: 0, z, yaw, hl: 2.7, hw: 1, h });
const at = (r: { lift: number; reach: number }) => ({ x: head.x + (lens.x - head.x) * r.reach, y: head.y + (lens.y - head.y) * r.reach + r.lift, z: lens.z * r.reach });

test('nothing near: the lens stays', () => { assert.deepEqual(overCars(head, lens, []), { lift: 0, reach: 1 }); assert.deepEqual(overCars(head, lens, [car(8, 2, 1.5)]), { lift: 0, reach: 1 }); });
test('a sedan across the view: over its roof, and he is seen from the chest up', () => {
  const c = car(0, 3, 1.5, Math.PI / 2), r = overCars(head, lens, [c])!; assert.ok(r.lift > 0 || r.reach < 0.5); const q = at(r); assert.ok(!through(head, q, c) && !through({ ...head, y: 1.2 }, q, c));
});
test('a truck two and a half metres behind him: before it, not over it', () => { const c = car(0, 4, 3.3, Math.PI / 2), r = overCars(head, lens, [c])!; assert.ok(r.reach < 0.7 && r.lift < 0.5, JSON.stringify(r)); });
test('no room above (an awning): it comes in instead', () => { const c = car(0, 3, 1.5, Math.PI / 2), r = overCars(head, lens, [c], () => false)!; assert.equal(r.lift, 0); assert.ok(r.reach < 0.5); });
test('a car at his very back: nothing to be had from there', () => { assert.equal(overCars(head, lens, [car(0, 1.6, 3.3, Math.PI / 2)]), null); });
