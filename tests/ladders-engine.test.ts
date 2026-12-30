/** Ladders in the running game (src/engine/Ladders.ts): on, up, off, down again, letting go, being moved away, on the marks interiors give. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Ladders, specOf, type LadderMark } from '../src/engine/Ladders';

const shaft: LadderMark = { kind: 'ladder', a: [10, 0, 5], b: [10, 6, 5], n: [1, 0], name: 'tv.test' };
const fire: LadderMark = { kind: 'drop_ladder', a: [0, 2.4, 0], b: [0, 4.2, 0], n: [0, 1], ground: 0, over: 1 };
const roof: LadderMark = { kind: 'ladder', a: [0, 10, 0], b: [0, 14, 0], n: [0, 1], land: 13.1 };
function rig(marks: LadderMark[], at: [number, number, number], heading = 0) {
  const p = { x: at[0], y: at[1], z: at[2], heading }, seen = { climbed: 0, landed: -1 }; let jump = 0;
  const L = new Ladders({ marks: () => marks, player: () => p, place: (x, y, z, h) => { jump = Math.max(jump, Math.hypot(x - p.x, y - p.y, z - p.z)); Object.assign(p, { x, y, z, heading: h }); }, climbed: (_, m) => { seen.climbed += m; }, landed: (h) => { seen.landed = h; } });
  return { L, p, seen, far: () => jump, go(up: number, s: number, o: { hurry?: boolean; letGo?: boolean } = {}) { let n = 0; for (let i = 0; i < s * 60 && L.climbing; i++, n++) L.update(1 / 60, up, o.hurry, o.letGo && i === 0); return n / 60; } };
}

test('up a ladder and off at the top, then down again to where it began', () => {
  const r = rig([shaft], [10.7, 0, 5.1]); assert.equal(r.L.prompt(), 'Climb up'); assert.ok(r.L.use()); assert.equal(r.L.prompt(), null);
  const t = r.go(1, 60); assert.ok(!r.L.climbing, 'still on it'); assert.ok(t > 6 && t < 20, `6 m took ${t} s`); assert.ok(Math.abs(r.p.y - 6) < 0.02, `stands at ${r.p.y}`); assert.ok(r.p.x < 9.6, `not past the ladder: ${r.p.x}`);
  assert.ok(r.seen.climbed > 5.5); assert.ok(r.far() < 0.12, `moved ${r.far()} m in one frame`);
  assert.equal(r.L.prompt(), 'Climb down'); r.L.use(); r.go(-1, 60); assert.ok(!r.L.climbing); assert.ok(Math.abs(r.p.y) < 0.02 && r.p.x > 10.2, `ended at ${r.p.x}, ${r.p.y}`); assert.ok(r.far() < 0.12, `moved ${r.far()} m in one frame`); assert.equal(r.seen.landed, -1);
});
test('stops with the stick, and goes on from there', () => {
  const r = rig([shaft], [10.4, 0, 5]); r.L.use(); r.go(1, 4); r.go(0, 1.5); const y = r.p.y; assert.ok(y > 0.8 && y < 5); r.go(0, 3); assert.ok(Math.abs(r.p.y - y) < 1e-6, 'creeps while holding still'); r.go(-1, 1.5); assert.ok(r.p.y < y - 0.3); r.go(1, 60); assert.ok(Math.abs(r.p.y - 6) < 0.02);
});
test('over a parapet to the roof behind it', () => { const r = rig([roof], [0.1, 10, 0.5]); r.L.use(); r.go(1, 60); assert.ok(!r.L.climbing); assert.ok(Math.abs(r.p.y - 13.1) < 0.02, `stands at ${r.p.y}`); assert.ok(r.p.z < -0.3); });
test('a hanging ladder is jumped for, and let go of', () => {
  const r = rig([fire], [0.2, 0, 0.5]); assert.equal(r.L.prompt(), 'Jump for the ladder'); r.L.use(); r.go(1, 60); assert.ok(Math.abs(r.p.y - 4.2) < 0.02, `stands at ${r.p.y}`);
  assert.equal(r.L.prompt(), 'Climb down'); r.L.use(); r.go(-1, 60); assert.ok(!r.L.climbing); assert.ok(Math.abs(r.p.y) < 0.02, `ended at ${r.p.y}`);
});
test('jump lets go, a blow knocks off: both fall and land from that height', () => {
  for (const how of ['jump', 'blow']) { const r = rig([shaft], [10.4, 0, 5]); r.L.use(); r.go(1, 5); const y = r.p.y; if (how === 'jump') r.L.update(1 / 60, 0, false, true); else r.L.knockOff(); r.go(0, 5); assert.ok(!r.L.climbing); assert.ok(Math.abs(r.p.y) < 0.02); assert.ok(Math.abs(r.seen.landed - y) < 0.35, `${how}: fell ${r.seen.landed}, was at ${y}`); }
});
test('hurt climbs slower, hurrying faster', () => {
  const time = (hurt: number, hurry: boolean) => { const p = { x: 10.4, y: 0, z: 5, heading: 0 }; const L = new Ladders({ marks: () => [shaft], player: () => p, place: (x, y, z, h) => Object.assign(p, { x, y, z, heading: h }), hurt: () => hurt }); L.use(); let n = 0; while (L.climbing && n < 9999) { L.update(1 / 60, 1, hurry); n++; } return n / 60; };
  const calm = time(0, false), fast = time(0, true), slow = time(1, true); assert.ok(fast < calm * 0.8 && slow > calm * 1.4, `${fast} ${calm} ${slow}`);
});
test('moved away by something else: no longer on it; locked and foreign marks give no prompt', () => {
  const r = rig([shaft], [10.4, 0, 5]); r.L.use(); r.go(1, 3); r.p.x = 90; assert.equal(r.L.update(1 / 60, 1), null); assert.ok(!r.L.climbing); assert.equal(r.p.x, 90);
  assert.equal(rig([{ ...shaft, flags: 1 }], [10.4, 0, 5]).L.prompt(), null); assert.equal(specOf({ kind: 'hatch', a: [0, 0, 0], b: [0, 3, 0], n: [1, 0] }), null);
});
test('a steep stair is climbed as a ladder that leans, up and down; one that can be walked is not', () => {
  const stair: LadderMark = { kind: 'stair', a: [0, 4.4, 0], b: [0, 8.4, -1.4], n: [0, 1], rung: 0.22, first: 0.22 }, r = rig([stair], [0.1, 4.4, 0.5]); assert.equal(r.L.prompt(), 'Climb up'); r.L.use(); r.go(1, 5); assert.ok(r.p.z < 0.37 - 0.35 * (r.p.y - 4.4) + 0.05, `not over the stair: ${r.p.y} ${r.p.z}`);
  r.go(1, 60); assert.ok(!r.L.climbing && Math.abs(r.p.y - 8.4) < 0.02 && r.p.z < -1.4 && r.p.z > -1.75, `${r.p.y} ${r.p.z}`); assert.ok(r.far() < 0.12, `moved ${r.far()} m in one frame`); assert.equal(r.L.prompt(), 'Climb down'); r.L.use(); r.go(-1, 60); assert.ok(!r.L.climbing && Math.abs(r.p.y - 4.4) < 0.02, `${r.p.y}`); assert.ok(r.far() < 0.12, `moved ${r.far()} m in one frame`);
  assert.equal(specOf({ kind: 'stair', a: [0, 0, 0], b: [0, 4, -4], n: [0, 1] }), null);
});
test('two flights of a fire escape: on the landing it goes on the way one was going, or where one looks; off at the foot nobody stands in the rail', () => {
  const Z = -16.69, one: LadderMark = { kind: 'fe_stair', a: [-66.46, 4.38, Z], b: [-68.06, 8.58, Z], n: [1, 0], first: 0.22, rung: 0.22 }, two: LadderMark = { kind: 'fe_stair', a: [-68.06, 8.58, Z], b: [-66.46, 12.48, Z], n: [-1, 0], first: 0.22, rung: 0.22 };
  const p = { x: -66.5, y: 4.38, z: Z, heading: 0 }; let look = 0, jump = 0; const L = new Ladders({ marks: () => [one, two], player: () => p, look: () => look, room: (x, _y, _z, dx) => (dx > 0 ? Math.max(0, -66.2 - x) : Math.max(0, x + 68.4)), place: (x, y, z, h) => { jump = Math.max(jump, Math.hypot(x - p.x, y - p.y, z - p.z)); Object.assign(p, { x, y, z, heading: h }); } });
  const go = (up: number) => { assert.ok(L.use()); for (let i = 0; i < 6000 && L.climbing; i++) L.update(1 / 60, up); assert.ok(!L.climbing); };
  assert.equal(L.prompt(), 'Climb up'); go(1); assert.ok(Math.abs(p.y - 8.58) < 0.03, `${p.y}`); assert.equal(L.prompt(), 'Climb up', 'the next flight'); look = -1; assert.equal(L.prompt(), 'Climb down'); look = 0; go(1); assert.ok(Math.abs(p.y - 12.48) < 0.03, `${p.y}`);
  assert.equal(L.prompt(), 'Climb down'); go(-1); assert.ok(Math.abs(p.y - 8.58) < 0.03 && p.x > -68.4 + 0.33, `${p.x} ${p.y}`); assert.equal(L.prompt(), 'Climb down', 'on the way down'); look = 1; assert.equal(L.prompt(), 'Climb up'); look = 0;
  go(-1); assert.ok(Math.abs(p.y - 4.38) < 0.03 && p.x < -66.2 - 0.25, `stands at ${p.x}`); assert.ok(jump < 0.13, `moved ${jump} m in one frame`);
});
