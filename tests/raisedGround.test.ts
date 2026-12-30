import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { FLIGHTS, lift, LINE } from '../src/world/exteriors/herald/pennPlaza'; import { LEN, solid, walk, X, Z } from '../tools/exteriors/raisedground';
test("Two Penn's forecourt: the plan engine walks on is the one that is drawn", () => {
  const P = JSON.parse(fs.readFileSync('docs/exteriors/raised_ground.json', 'utf8')).places[0]; assert.deepEqual(P.walk, walk); assert.deepEqual(P.solid, solid);
  const at = (L: typeof walk, x: number, z: number) => L.filter((r) => x > r.x[0] && x < r.x[1] && z > r.z[0] && z < r.z[1]);
  for (let s = 0.37; s < LEN; s += 0.83) for (let d = 0.11; d < LINE + 1; d += 0.0971) { const h = lift(s, d), w = at(walk, X + d, Z - s), b = at(solid, X + d, Z - s); if (h === null) assert.ok(b.length, `planter at ${s}, ${d}`); else if (h && !b.length) { assert.equal(w.length, 1, `${s}, ${d}`); assert.ok(Math.abs(w[0].h - h) < 1e-6, `${s}, ${d}: ${w[0].h}, drawn ${h}`); } else if (!h) assert.equal(w.length, 0); }
  // nobody has to climb more than a normal step
  for (const [a, b] of FLIGHTS) for (let d = LINE + 0.5; d > 0; d -= 0.05) assert.ok(lift((a + b) / 2, d - 0.05)! - lift((a + b) / 2, d)! < 0.16);
});
