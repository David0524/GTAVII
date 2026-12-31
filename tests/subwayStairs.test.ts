import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readChunk, GroundKind } from '../src/shared/chunkFormat';
import { inRing } from '../tools/pipeline/massing/spots';
import { stairClearance } from '../src/world/exteriors/props';
import { STAIRS, hasRoof, stairDistance } from '../src/world/subwayStairs';
import { subwayStairBoxes } from '../src/world/StreetFurniture';

const P = 200, inside = (rings: ArrayLike<number>[], x: number, z: number) => { const r = rings.map((q) => Array.from({ length: q.length / 2 }, (_, k): [number, number] => [q[k * 2], q[k * 2 + 1]])); return inRing(x, z, r[0]) && !r.slice(1).some((h) => inRing(x, z, h)); };
test('every subway stair goes down through an open hole, with walkable ground at its open end and no house over it', () => {
  for (const [prop, x, z, yaw] of STAIRS) {
    const at = (lz: number) => { const X = x + Math.sin(yaw) * lz, Z = z + Math.cos(yaw) * lz, i = Math.floor(X / P), j = Math.floor(Z / P), b = readFileSync(`public/data/chunks/${i}_${j}.bin`), c = readChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer), u = X - (i + 0.5) * P, v = Z - (j + 0.5) * P;
      return { ground: c.ground.filter((g) => inside(g.rings, u, v)).map((g) => g.kind as number), house: c.buildings.filter((h) => inside(h.rings, u, v)).map((h) => h.id) }; };
    for (const lz of [-2.2, -1, 0, 1, 2.2]) assert.deepEqual(at(lz), { ground: [], house: [] }, `${prop} ${x},${z} at ${lz}`);
    const out = at(2.9); assert.deepEqual(out.house, []); assert.ok(out.ground.length && !out.ground.includes(GroundKind.Road), `${prop} ${x},${z}: way in over ${out.ground}`);
  }
});
test('each has its ramp, landing and three walls, a roofed one its six posts too; clearance as exteriors measures it', () => {
  assert.equal(subwayStairBoxes().length, STAIRS.reduce((n, s) => n + (hasRoof(s) ? 11 : 5), 0)); assert.equal(STAIRS.length, 3);
  assert.equal(stairDistance(41, -47), stairClearance(41, -47)); assert.equal(stairDistance(-311.3, -757.6), 0);
});
