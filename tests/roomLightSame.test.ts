/** A story room comes out the same whatever was built before it, and with what the game's worker is told besides (the street's name): its traced light is
 *  kept by a hash of the geometry, and until 30 Dec a counter that ran on from room to room made the game refuse it. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildInterior } from '../src/interiors/build';
import { decodeIndex } from '../src/interiors/indexFormat';
import { ROOM_LIGHT, lightHash } from '../src/interiors/roomLight';
import { ringOf } from '../tools/gameplay/ringOf';

test('rooms with traced light build the same a second time, as the game builds them', () => {
  const I = JSON.parse(fs.readFileSync('public/data/interiors/index.json', 'utf8')), all = decodeIndex(I, () => undefined).buildings;
  const extra = (JSON.parse(fs.readFileSync('public/data/interiors/collectibles.json', 'utf8')) as { byUnit: Record<string, unknown> }).byUnit;
  const bad: string[] = []; for (const round of [0, 1]) for (const [id, { hash }] of Object.entries(ROOM_LIGHT)) {
    const b = all.find((q) => q.units.some((u) => u.id === id)); if (!b) { bad.push(`${id}: not in the index`); continue; } const u = b.units.find((q) => q.id === id)!;
    const h = lightHash(buildInterior({ unit: u, building: b, quality: 'high', ring: ringOf(b as never), street: I.streets[u.street], noBake: true, charts: true, ...(extra[id] ? { collectibles: extra[id] } : {}) } as never)); if (h !== hash) bad.push(`${id}, build ${round + 1}: ${h}, its light was traced for ${hash}`); }
  assert.deepEqual(bad, []);
});
