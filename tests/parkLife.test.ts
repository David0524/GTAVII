import test from 'node:test';
import assert from 'node:assert/strict';
import { ParkLife, awake } from '../src/wildlife/ParkLife';
import type { Trunk } from '../src/wildlife/trunks';

const tree = (x: number, z: number): Trunk => ({ x, y: 0, z, top: 6, at: () => [x, z, 0.3] }), trees = [tree(0, 0), tree(25, 4), tree(4, 30), tree(40, 40)];
const make = () => { const P = new ParkLife(); P.plant(trees, (x) => x < 34, () => 0); return P; }; // grass to the west, paving to the east
test('squirrels stay on grass or bark, never leap from place to place, and forage, run and sit', () => {
  const P = make(), at = new Map<number, number[]>(), seen = new Set<string>(); let far = 0; assert.ok(P.counts.squirrels >= 3);
  for (let f = 0; f < 60 * 240; f++) { P.update(1 / 60, { x: 10, z: 10 }, []); for (const s of P.squirrels) { seen.add(s.state); const o = at.get(s.id); if (o) far = Math.max(far, Math.hypot(s.x - o[0], s.y - o[1], s.z - o[2]) * 60); at.set(s.id, [s.x, s.y, s.z]); assert.ok(Number.isFinite(s.x + s.y + s.z + s.yaw)); assert.ok(s.x < 35 && s.y >= 0 && s.y < 5); } }
  for (const k of ['forage', 'run', 'sit', 'climb', 'cling']) assert.ok(seen.has(k), k); assert.ok(far < 14, `fastest ${far} m/s`);
});
test('someone who walks up sends a squirrel up the far side of its trunk; it comes down once they have gone', () => {
  const P = make(); P.update(1 / 60, { x: 0, z: 0 }, []); const s = P.squirrels[0], man = { x: s.x + 1.5, z: s.z };
  for (let f = 0; f < 60 * 8; f++) P.update(1 / 60, { x: 0, z: 0 }, [man]); assert.ok(s.h > 1.5, `at ${s.h} m`); assert.ok((s.x - s.home.x) * (man.x - s.home.x) + (s.z - s.home.z) * (man.z - s.home.z) < 0, 'on the far side');
  let down = false; for (let f = 0; f < 60 * 60 && !down; f++) { P.update(1 / 60, { x: 0, z: 0 }, []); down = s.h === 0 && s.state !== 'flee'; } assert.ok(down);
});
test('sparrows burst up together into the crown, and come back', () => {
  const P = make(); if (!P.counts.flocks) assert.fail('no flock'); P.update(1 / 60, { x: 40, z: 40 }, []); const b = P.sparrows[0], n = P.sparrows.length; assert.ok(n >= 6 && n <= 10); let fly = 0;
  for (let f = 0; f < 60 * 4; f++) { P.update(1 / 60, { x: 40, z: 40 }, [{ x: b.x, z: b.z }]); fly = Math.max(fly, P.sparrows.filter((q) => q.state === 'fly').length); } assert.ok(fly > n * 0.6); assert.equal(P.sparrows.length, 0);
  let back = 0; for (let f = 0; f < 60 * 60 && back < n; f++) { P.update(1 / 60, { x: 40, z: 40 }, []); back = P.sparrows.filter((q) => q.state === 'peck' || q.state === 'walk').length; } assert.equal(back, n);
});
test('asleep at night and under heavy rain, and none far away', () => { const P = make(); assert.ok(awake(12) && !awake(23)); P.update(0.016, { x: 0, z: 0 }, [], 23); assert.equal(P.squirrels.length, 0); P.update(0.016, { x: 0, z: 0 }, [], 12, 0.9); assert.equal(P.squirrels.length, 0); P.update(0.016, { x: 900, z: 0 }, [], 12); assert.equal(P.squirrels.length, 0); });
