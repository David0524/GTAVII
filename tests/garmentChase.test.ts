import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildHeroBuilding } from '../src/world/exteriors/facade';
import { AREA_BUILDINGS, SLITS } from '../src/world/exteriors/garment';
import { CHASE, LOW_ROOF, WING_H } from '../src/world/exteriors/garment/arden';

// M8's chase over the roofs behind the Hotel Arden: the drawn roofs lie where engine's collision is asked to put them.
const roofY = (id: string, x: number, z: number) => { const a = buildHeroBuilding(AREA_BUILDINGS[id], 0, { lod: 1 }).kit.finish().roof!, P = a.position; let y = -1;
  for (let i = 0; i < a.index.length; i += 3) { const v = [0, 1, 2].map((j) => a.index[i + j] * 3), s = [0, 1, 2].map((j) => { const p = v[j], q = v[(j + 1) % 3]; return (P[q] - P[p]) * (z - P[p + 2]) - (P[q + 2] - P[p + 2]) * (x - P[p]); }); if (s.every((q) => q >= 0) || s.every((q) => q <= 0)) y = Math.max(y, P[v[0] + 1]); } return y; };
test('the wing: five floors, its roof at 19 m; its fire escape is the one of the room behind it (ardenRoofs.ts), never a second one here', () => {
  assert.equal(AREA_BUILDINGS.arden_wing.floors.length, 5); assert.equal(AREA_BUILDINGS.arden_wing.faces[0].fireEscape, undefined);
  assert.ok(Math.abs(roofY('arden_wing_roof', -930, -1290) - WING_H) < 0.05);
});
test('the roof across the 2 m shaft: 18 m, with room to land, the tank and the bulkhead on it', () => {
  for (const [x, z] of [[-936, -1291], [CHASE.tank.x, CHASE.tank.z], [(CHASE.bulkhead.x[0] + CHASE.bulkhead.x[1]) / 2, (CHASE.bulkhead.z[0] + CHASE.bulkhead.z[1]) / 2]]) { const y = roofY('sb1296_roofs', x, z); assert.ok(Math.abs(y - LOW_ROOF) < 0.05, `${y.toFixed(2)} at ${x}, ${z}`); }
  assert.ok(Math.abs(CHASE.shaft.x[1] - CHASE.shaft.x[0] - 2) < 0.02);
  const T = AREA_BUILDINGS.arden_roofthings; assert.ok(Object.keys(buildHeroBuilding(T, 0, { lod: 1 }).kit.finish()).length > 2);
});
test('nothing closes the shaft', () => { assert.ok(!SLITS.some((q) => q.ids.includes(522)));
  for (const [id, s] of Object.entries(AREA_BUILDINGS)) if (/^g_slit/.test(id)) { const P = buildHeroBuilding(s, 0, { lod: 1 }).kit.finish().brick!.position; for (let i = 0; i < P.length; i += 3) assert.ok(!(P[i] > -935.1 && P[i] < -932.9 && P[i + 2] < -1264 && P[i + 2] > -1299), id); }
});
