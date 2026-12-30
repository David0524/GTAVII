import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Lawns } from '../src/vegetation/Lawn';
import { PENN, inPenn, railsHere } from '../src/vegetation/penn';
/* eslint-disable @typescript-eslint/no-explicit-any */
const b = fs.readFileSync('public/vegetation/lawns.bin'), A = (Lawns as any).parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) as any[], T = JSON.parse(fs.readFileSync('public/vegetation/grounds.json', 'utf8')).trees as number[][];
const at = (x: number, z: number) => A.some((a) => { const i = Math.floor(x - a.minX), j = Math.floor(z - a.minZ); return i >= 0 && j >= 0 && i < a.w && j < a.h && a.mask[j * a.w + i] > 127; });
const DOORS = [[-955.3, -107.6], [-909.9, -379.2], [-921.4, -419.8], [-916.1, -253.2], [-919.5, -214], [-1054.1, -175.7], [-1116.7, -48.1], [-1112.1, -286.6]];
test('Penn South: hectares of lawn, every tree on it with room, no door behind grass', () => {
  let m = 0; for (let x = PENN.x0; x < PENN.x1; x += 2) for (let z = PENN.z0; z < PENN.z1; z += 2) if (at(x, z)) m += 4; assert.ok(m > 35000, `${m} m2`);
  assert.ok(T.length > 120 && T.length < 260, `${T.length}`); for (const [x, z] of T) { assert.ok(at(x, z), `(${x}, ${z}) on the lawn`); assert.ok(T.every((t) => t[0] === x && t[1] === z || Math.hypot(t[0] - x, t[1] - z) >= 6.9)); }
  for (const [x, z] of DOORS) for (let a = 0; a < 6.28; a += 0.4) assert.ok(!at(x + 3 * Math.cos(a), z + 3 * Math.sin(a)), `door ${x}, ${z}`);
});
test('its old fences are blanked in place, the others kept', () => { const r = [[-1000, -200, -990, -200], [60, -100, 70, -100]], q = railsHere(r); assert.equal(q.length, 2); assert.deepEqual(q[1], r[1]); assert.equal(q[0][0], q[0][2]); assert.ok(inPenn(-1000, -200)); });
