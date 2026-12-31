import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { GroundKind, readChunk } from '../src/shared/chunkFormat'; import { BLOCKS, broadwayNorth, DUFFY, inNorth, NORTH } from '../src/world/streets/northGround';

test('Times Square north of W 46th: every spot has ground of its own, roadway on the avenues and in the wedge, sidewalk on Duffy Square and before the houses', () => {
  const kinds: Record<string, ReturnType<typeof readChunk>> = {}; for (const k of ['-4_-10', '-3_-10']) kinds[k] = readChunk(new Uint8Array(fs.readFileSync(`public/data/chunks/${k}.bin`)).buffer);
  const inR = (x: number, z: number, r: ArrayLike<number>) => { let s = false; for (let i = 0, n = r.length / 2, j = n - 1; i < n; j = i++) { const a = r[2 * i + 1], b = r[2 * j + 1]; if (a > z !== b > z && x < ((r[2 * j] - r[2 * i]) * (z - a)) / (b - a) + r[2 * i]) s = !s; } return s; };
  const at = (x: number, z: number) => { const i = Math.floor(x / 200), c = kinds[`${i}_-10`], lx = x - (i + 0.5) * 200, lz = z + 1900; return c.ground.filter((g) => inR(lx, lz, g.rings[0]) && !g.rings.slice(1).some((r) => inR(lx, lz, r))).map((g) => g.kind); };
  for (let x = NORTH[0] + 1.3; x < NORTH[1]; x += 6.1) for (let z = NORTH[2] + 1.3; z < NORTH[3]; z += 5.3) assert.equal(at(x, z).length, 1, `${x.toFixed(1)}, ${z.toFixed(1)}: ${at(x, z)}`);
  for (const z of [-1890, -1920, -1980]) { assert.deepEqual(at(-609, z), [GroundKind.Road]); assert.deepEqual(at(broadwayNorth(z), z), [GroundKind.Road]); } assert.deepEqual(at(-625, -1880), [GroundKind.Road]);
  for (const [x, z] of [[-626, -1908], [-621.5, -1889.5], [-597, -1920], [-660, -1905], [-635, -1980]]) assert.deepEqual(at(x, z), [GroundKind.Sidewalk], `${x}, ${z}`);
  assert.ok(inNorth(-609, -1900) && !inNorth(-609, -1860)); assert.equal(BLOCKS.length, 4); assert.ok(DUFFY.length > 12);
});
