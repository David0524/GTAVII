import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shopEdges } from '../src/world/exteriors/facade';
import { AREA_BUILDINGS, STORY_DOORS } from '../src/world/exteriors/garment';

// Every story door interiors built stands in a shop bay of its front, clear of the piers and of any freight door.
for (const [id, doors] of Object.entries(STORY_DOORS)) for (const [x, z, w] of doors) test(`${id}: door at ${x}, ${z}`, () => {
  let found = 0;
  for (const p of Object.values(AREA_BUILDINGS)) if (p.gameId === +id && !p.lift && p.floors[0].kind === 'shop') for (const f of p.faces) {
    const L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), t = [(f.b[0] - f.a[0]) / L, (f.b[1] - f.a[1]) / L], s = (x - f.a[0]) * t[0] + (z - f.a[1]) * t[1]; if (Math.abs((x - f.a[0]) * t[1] - (z - f.a[1]) * t[0]) > 0.8 || s < 0 || s > L) continue;
    const e = shopEdges(f, L), i = e.findIndex((v, n) => s > v && s < (e[n + 1] ?? 0)); assert.ok(i >= 0, 'in a bay');
    assert.ok(s - w / 2 > e[i] + 0.27 && s + w / 2 < e[i + 1] - 0.27, `clear of piers: ${e[i].toFixed(2)} < ${s.toFixed(2)} < ${e[i + 1].toFixed(2)}`); assert.ok(!f.freight?.includes(i), 'not a freight bay'); assert.ok(f.doors?.some((d) => Math.abs(d.s - s) < 0.05), 'the front has the door'); found++;
  }
  assert.equal(found, 1);
});
