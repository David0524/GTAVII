/**
 * The player's home bed must resolve to home (gameplay, 10 Dec: at Teddy's bed in the Corwin, inside() returned null after
 * a sleep, then the ground-floor laundromat of the same building). Builds every unit of the Corwin's building and checks:
 * the bed spot picks Teddy's room over every overlapping unit; the Corwin streams first from the bed and the ground-floor
 * shops cannot take its live slot; every unit's cells stay within its own floors (single-storey shops never reach up).
 */
import { isCoreKind } from '../src/interiors/indexFormat';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { decodeIndex, type WireIndex } from '../src/interiors/indexFormat';
import { buildInterior } from '../src/interiors/build';
import { readChunk } from '../src/shared/chunkFormat';
import { toLocal, pickCell, streamRank, floorRange } from '../src/interiors/runtime/locate';
import { validateBuilt } from '../src/interiors/validate';

const idx = decodeIndex(JSON.parse(fs.readFileSync('public/data/interiors/index.json', 'utf8')) as WireIndex, () => undefined);
function buildAll(b: (typeof idx.buildings)[number]) {
  const buf = fs.readFileSync(`public/data/chunks/${b.i}_${b.j}.bin`);
  const rec = readChunk(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)).buildings.find((x) => x.id === b.id);
  const ring = rec ? Array.from(rec.rings[0], (v, k) => v + ((k % 2 ? b.j : b.i) + 0.5) * 200) : null;
  return b.units.map((u) => ({ u, out: buildInterior({ unit: u, building: b, quality: 'low', ring, street: '' }) }));
}
const corwinB = idx.buildings.find((q) => q.units.some((u) => u.id === 'interior.corwin_lobby'))!;
const builds = buildAll(corwinB);
const cor = builds.find((q) => q.u.id === 'interior.corwin_lobby')!;
const bed = cor.out.markers.find((m) => m.type === 'bed' && /Teddy/.test(m.name ?? ''))!;
const f = cor.out.frame;
const W = [f.ox + f.ux * bed.x + f.nx * bed.z, f.oy + bed.y, f.oz + f.uz * bed.x + f.nz * bed.z];

test("Teddy's bed resolves to his room in the Corwin, not a ground-floor shop", () => {
  assert.ok(bed, 'the Corwin has a bed marker for Teddy');
  let best: { id: string; cell: string; score: number } | null = null;
  for (const { u, out } of builds) {
    const hit = pickCell(out.cells, toLocal(out.frame, W[0], W[1] + 0.9, W[2]));
    if (hit && (!best || hit.score < best.score)) best = { id: u.id, cell: hit.cell.name, score: hit.score };
  }
  assert.ok(best, 'some cell contains the bed spot');
  assert.equal(best!.id, 'interior.corwin_lobby');
  assert.equal(best!.cell, 'room_9F');
});

test('streaming: the Corwin first from the bed; the ground-floor shops cannot take its slot', () => {
  const p = { x: W[0], y: W[1], z: W[2] };
  for (const { u } of builds) {
    const r = streamRank(u, corwinB, p, 5);
    if (u.id === 'interior.corwin_lobby') assert.equal(r, -1, 'the hero the player stands in ranks first');
    else assert.ok(r >= 30, `${u.id} (${u.kind}) ranks ${r} up on 9: it must stay out of the live set`);
  }
  // and at street level by a shop's door the shop streams normally
  const lm = builds.find((q) => q.u.kind !== 'hero' && !isCoreKind(q.u.kind))!.u;
  const dx = lm.ox + lm.ux * lm.door.t, dz = lm.oz + lm.uz * lm.door.t;
  assert.ok(streamRank(lm, corwinB, { x: dx, y: lm.y, z: dz }, 1) < 30);
});

test("every unit's cells stay within its own floors (the Corwin's building and a citywide sample)", () => {
  const sample = idx.buildings.filter((_, i) => i % 97 === 0).slice(0, 40).concat([corwinB]);
  let n = 0;
  for (const b of sample) for (const { u, out } of buildAll(b)) {
    const [y0, y1] = floorRange(u, b);
    for (const c of out.cells) {
      if (c.variant || c.outdoor) continue;   // roof dressing sits on the building, not in a unit's storey
      n++;
      assert.ok(out.frame.oy + c.box[1] >= y0 - 0.01 && out.frame.oy + c.box[4] <= y1 + 0.01, `${u.id} (${u.kind}) cell ${c.name} spans ${(out.frame.oy + c.box[1]).toFixed(1)}..${(out.frame.oy + c.box[4]).toFixed(1)} m, outside its floors ${y0.toFixed(1)}..${y1.toFixed(1)}`);
    }
  }
  assert.ok(n > 100, `checked ${n} cells`);
});

test('every walkable cell off the ground has a physics floor (gameplay 10 Dec: Teddy fell 36 m through the 9th floor)', () => {
  const sample = idx.buildings.filter((_, i) => i % 97 === 0).slice(0, 40).concat([corwinB]);
  const bad: string[] = []; let n = 0;
  for (const b of sample) for (const { u, out } of buildAll(b)) { n++; for (const i of validateBuilt(out).filter((q) => q.kind === 'support')) bad.push(`${u.id} (${u.kind}) ${i.cell} at ${i.at.join(',')}: ${i.detail}`); }
  assert.ok(n > 40, `checked ${n} units`);
  assert.deepEqual(bad, []);
  // and the exact spots the fall recorder logged (bot d2b805aa): the 9F passage, the room, the 11th-floor rooms
  const corwin = buildAll(corwinB).find((q) => q.u.id === 'interior.corwin_lobby')!.out;
  for (const [x, y, z] of [[-272.87, 37.1, -682.87], [-273.38, 46.2, -678.93], [-272.6, 37.1, -680], [-272.4, 37.1, -678.3]]) {
    const [lx, ly, lz] = toLocal(corwin.frame, x, y, z);
    const top = Math.max(-1e9, ...corwin.colliders.filter((c) => !c.yaw && Math.abs(lx - c.c[0]) <= c.h[0] && Math.abs(lz - c.c[2]) <= c.h[2] && c.c[1] + c.h[1] <= ly + 0.1).map((c) => c.c[1] + c.h[1]));
    assert.ok(ly - top < 1.0, `no floor within 1 m under (${x}, ${y}, ${z}): highest collider top ${top.toFixed(2)} vs local y ${ly.toFixed(2)}`);
  }
});

/** every unit of the city, not a sample: over a minute, so only with SLOW=1 (nightly, and before a joint commit) */
test('every unit of the city has a floor wherever one can walk', { skip: process.env.SLOW ? false : 'SLOW=1 runs it' }, async () => {
  const { spawnSync } = await import('node:child_process'), r = spawnSync(process.execPath, ['--import', 'tsx', 'tools/interiors/everyUnit.ts'], { encoding: 'utf8', maxBuffer: 1e8 });
  assert.equal(r.status, 0, r.stdout.slice(-3000) || r.stderr.slice(-800));
});

/** a room's baked light is ignored by the game when the room has changed since: found on four rooms at once after a merge (25 Dec) */
test('the baked story rooms fit their light', async () => {
  const { spawnSync } = await import('node:child_process'), list = Object.keys(JSON.parse(fs.readFileSync('src/interiors/roomLight.json', 'utf8')) as object); assert.ok(list.length >= 3);
  const bad = list.map((id) => spawnSync(process.execPath, ['--import', 'tsx', 'tools/interiors/bakeRooms.ts', id, '--check'], { encoding: 'utf8' }).stdout.trim()).filter((l) => !/ fits$/.test(l));
  assert.deepEqual(bad, []);
});
