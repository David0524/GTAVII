/** Old saves made in a room that has moved load outside its new street door; every other spot is left alone. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { decodeIndex, type WireIndex } from '../src/interiors/indexFormat';
import { readChunk } from '../src/shared/chunkFormat';
import { MOVED_ROOMS, relocateSaved } from '../src/interiors/movedRooms';

const idx = decodeIndex(JSON.parse(fs.readFileSync('public/data/interiors/index.json', 'utf8')) as WireIndex, () => undefined);
const at = (x: number, y: number, z: number) => ({ x, y, z, heading: 1 });

for (const m of MOVED_ROOMS) test(`${m.id}: the load spot is on the street, outside its door and in no building`, () => {
  const u = idx.buildings.flatMap((b) => b.units).find((q) => q.id === m.id)!, dx = u.ox + u.ux * u.door.t - m.now.x, dz = u.oz + u.uz * u.door.t - m.now.z;
  assert.ok(Math.abs(dx * u.nx + dz * u.nz - 2.5) < 0.1 && Math.abs(dx * u.ux + dz * u.uz) < 0.1, 'about 2.5 m straight out from the door');
  assert.ok(Math.abs(m.now.y - u.y) < 0.2, 'at the door sill');
  assert.ok(-Math.sin(m.now.heading) * u.nx - Math.cos(m.now.heading) * u.nz > 0.99, 'facing the door');
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const ci = Math.floor(m.now.x / 200) + i, cj = Math.floor(m.now.z / 200) + j, f = `public/data/chunks/${ci}_${cj}.bin`; if (!fs.existsSync(f)) continue;
    const buf = fs.readFileSync(f);
    for (const b of readChunk(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)).buildings) {
      const r = b.rings[0], n = r.length / 2, x = m.now.x - (ci + 0.5) * 200, z = m.now.z - (cj + 0.5) * 200; let ins = false;
      for (let k = 0, q = n - 1; k < n; q = k++) if ((r[2 * k + 1] > z) !== (r[2 * q + 1] > z) && x < ((r[2 * q] - r[2 * k]) * (z - r[2 * k + 1])) / (r[2 * q + 1] - r[2 * k + 1]) + r[2 * k]) ins = !ins;
      assert.ok(!ins, `inside building ${b.id}`);
    }
  }
});

test('spots inside the old rooms move, spots around them do not', () => {
  const penn = MOVED_ROOMS[0].now, carmen = MOVED_ROOMS[1].now;
  for (const p of [at(-901, -5.05, -228.3), at(-890, -10.05, -228), at(-900, -10.05, -260), at(-890, -10.05, -233), at(-880, -14, -212), at(-917, -10.05, -350), at(-917, -7.35, -460), at(-916, -5, -474)]) assert.deepEqual(relocateSaved(p), penn);
  for (const p of [at(-1287, -7.45, -250), at(-1284, 1, -242), at(-1294, 4.4, -253), at(-1290, 4.4, -245)]) assert.deepEqual(relocateSaved(p), carmen);
  for (const p of [at(-900, -5.05, -223), at(-885, -5, -240), at(-917, -2.3, -474), at(-917, -4.9, -300), at(-1287, 48.2, -250), at(-1287, -7.4, -259), at(0, 0, 0)]) assert.equal(relocateSaved(p), p);
  assert.deepEqual(relocateSaved(at(-802, 13.4, -1130)), MOVED_ROOMS[2].now); assert.equal(relocateSaved(at(-802, 62.6, -1130)).x, -802);
  assert.equal(relocateSaved(penn).x, penn.x); assert.equal(relocateSaved(carmen).x, carmen.x);
});
