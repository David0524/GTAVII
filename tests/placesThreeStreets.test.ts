import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Places } from '../src/mission/places';

// M1 (dusk_on_broadway) auto-starts within 40 m of loc.flatiron_prow ("Broadway & 5th Ave & E 23rd St"). Broadway × 5th
// alone cross at 25th St, 115 m north; the three-street resolve must land at the prow, near the new-game spawn.
test('a three-street place resolves to where all three meet, near the new-game spawn', () => {
  const streets = JSON.parse(readFileSync('public/data/streets.json', 'utf8'));
  const world = JSON.parse(readFileSync('public/data/world.json', 'utf8'));
  const p = new Places(streets, new Map(), new Map()).intersection('Broadway & 5th Ave & E 23rd St')!;
  assert.ok(p, 'resolves');
  const d = Math.hypot(p.x - world.spawn.x, p.z - world.spawn.z);
  assert.ok(d < 30, `prow ${p.x.toFixed(1)},${p.z.toFixed(1)} is ${d.toFixed(1)} m from the spawn`);
});
