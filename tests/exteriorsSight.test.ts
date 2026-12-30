import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HERO_BUILDINGS, HERO_GROUPS } from '../src/world/exteriors/buildings';
import { outOfSight } from '../src/world/exteriors/sight';

test('a front across the street is seen, one on the next street behind the block is not', () => {
  assert.equal(outOfSight('t_w29s_b6d', -55, -509), false); // same street
  assert.equal(outOfSight('tl_gilsey', -55, -509), false); // down the street, on its corner
  assert.equal(outOfSight('t_w28s_b6c', -55, -509), true); // W 28th's south side from W 29th
  assert.equal(outOfSight('t_w28s_b6c', -55, -509, 120), false); // from the roofs it shows
});
test('nothing within plain view is ever called hidden: every front from 8 m before its own middle', () => {
  const wrong: string[] = [];
  for (const [id, parts] of Object.entries(HERO_GROUPS)) { const s = HERO_BUILDINGS[parts[0]]; if (s.base || s.lift || s.roofH < 5) continue;
    for (const f of s.faces) { if (f.kind !== 'street') continue; const L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]); if (L < 3) continue; const x = (f.a[0] + f.b[0]) / 2 - ((f.b[1] - f.a[1]) / L) * 8, z = (f.a[1] + f.b[1]) / 2 + ((f.b[0] - f.a[0]) / L) * 8; if (outOfSight(id, x, z)) wrong.push(`${id} at ${x.toFixed(0)}, ${z.toFixed(0)}`); } }
  assert.deepEqual(wrong, []);
});
