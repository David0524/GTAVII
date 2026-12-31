/** Fire escapes to stand on and climb: made from the drawn measures, room for the player's capsule (0.32 m radius) at every landing, clear openings. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { HERO_BUILDINGS, HERO_GROUPS } from '../src/world/exteriors/buildings';
import { escapesOf } from '../src/world/exteriors/facade';
import { escapeParts, NearEscapes, type EscapeBox } from '../src/world/exteriors/escapeParts';
/** how far a point lies outside a box, seen from above */
const gapXZ = (b: EscapeBox, x: number, z: number) => { const c = Math.cos(b.yaw), s = Math.sin(b.yaw), dx = x - b.x, dz = z - b.z, u = Math.abs(dx * c - dz * s) - b.hx, v = Math.abs(dx * s + dz * c) - b.hz; return Math.hypot(Math.max(u, 0), Math.max(v, 0)) + Math.min(Math.max(u, v), 0); };
/** a box's middle height over a point: a stair that is a ramp climbs along the wall */
const over = (b: EscapeBox, x: number, z: number) => { if (!b.roll) return b.y; const u = (x - b.x) * Math.cos(b.yaw) - (z - b.z) * Math.sin(b.yaw), h = b.hx * Math.cos(b.roll); return b.y + Math.max(-h, Math.min(h, u)) * Math.tan(b.roll); };
test('every landing carries the player, every opening lets them through', () => {
  let n = 0;
  for (const spec of Object.values(HERO_BUILDINGS)) {
    for (const f of spec.faces) for (const E of escapesOf(spec, f)) for (const l of E.levels) if (l.hatch) { assert.ok(l.hatch[1] - l.hatch[0] >= 0.7 && l.hatch[3] - l.hatch[2] >= 0.7 && l.hatch[0] >= E.s0 && l.hatch[1] <= E.s1, spec.id); }
    for (const p of escapeParts(spec, 0, () => 0)) { n++;
      for (const l of p.ladders) {
        const [x, y, z] = l.b, floor = p.boxes.filter((b) => Math.abs(b.y + b.hy - y) < 0.01 && gapXZ(b, x, z) <= 0); assert.ok(floor.length, `${spec.id}: nothing under the feet at the ${l.kind}'s head`);
        for (const b of p.boxes) if (over(b, x, z) + b.hy > y + 0.41 && over(b, x, z) - b.hy < y + 1.8) assert.ok(gapXZ(b, x, z) > 0.3, `${spec.id}: ${l.kind} head ${gapXZ(b, x, z).toFixed(2)} m from a rail`);
        assert.ok(l.b[1] > l.a[1] + 1 && Math.abs(Math.hypot(...l.n) - 1) < 1e-6);
      }
      assert.equal(p.ladders.filter((l) => l.kind === 'drop_ladder').length, 1); }
  }
  // a guard against testing nothing: 66 on Dec 30. It was 80 while Tenderloin's houses had the kit's guesses; now 23 carry one where a photograph shows it, the described rest none, and a guess never stands three in a row
  // (59 since 174 and 182 Fifth are drawn in the wall their record names: a guessed escape is left off such a front)
  assert.ok(n > 50, `${n} escapes`);
});
test('they come within 60 m and go past 75', () => {
  const live = new Set<EscapeBox[]>(), N = new NearEscapes(HERO_BUILDINGS, HERO_GROUPS, (b) => { live.add(b); return () => live.delete(b); }, () => 0), at = (x: number, st = [{ id: 'wu186', oy: 0 }]) => N.update(x, -12, 1, () => st);
  at(300); assert.equal(live.size, 0); at(0); assert.equal(live.size, 1); assert.ok(N.ladders.length > 1); at(35); assert.equal(live.size, 1, 'kept to 75 m'); at(60); assert.equal(live.size, 0); assert.equal(N.ladders.length, 0);
  at(0); at(0, []); assert.equal(live.size, 0, 'the front is gone');
});
