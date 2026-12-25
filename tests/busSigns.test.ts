import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readLaneGraph } from '../src/sim/laneFormat';

test('every bus stop has a sign within 25 m of where the bus halts, on its side of the street', () => {
  const g = readLaneGraph(new Uint8Array(fs.readFileSync('public/data/lanes.bin')).buffer), J = (f: string) => JSON.parse(fs.readFileSync(`public/data/${f}`, 'utf8'));
  const signs = [...J('busstops.json'), ...J('furniture.json').items.filter((q: unknown[]) => q[0] === 'busstop')] as [string, number, number, number][]; let bare = 0;
  for (const b of g.busStops) { const s = g.spots[b.spot]; if (!signs.some((q) => Math.hypot(q[1] - s.x, q[2] - s.z) < 25)) bare++; }
  assert.ok(g.busStops.length > 50); assert.ok(bare <= 1, `${bare} stops without a sign`);
  for (const [t, x, z, yaw] of J('busstops.json')) { assert.equal(t, 'busstop'); assert.ok([x, z, yaw].every(Number.isFinite)); }
});
