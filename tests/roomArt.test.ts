/** The owner's accepted pictures (art/interiors) hang in the game: every slot that names one shows it, not the drawn text version. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { decodeIndex, type WireIndex } from '../src/interiors/indexFormat';
import { buildInterior } from '../src/interiors/build';
import { UNIT_TELLS } from '../src/interiors/gen/heroes/foreshadow';
import { readChunk } from '../src/shared/chunkFormat';
import { BLANK_PLATES, picOf } from '../src/interiors/runtime/roomArt';
import PICS from '../src/interiors/roomArt.json';

const ROOT = path.resolve(import.meta.dirname, '..'), DIR = path.join(ROOT, 'public/textures/interiors/art');
const ids = (d: string, pre: string) => fs.readdirSync(path.join(ROOT, d)).filter((f) => /\.(jpg|png)$/.test(f)).map((f) => pre + f.replace(/\.\w+$/, ''));
const accepted = new Set([...ids('art/interiors', 'int.'), ...ids('art/interiors/gc', 'int.gc.')]);
/** accepted pictures with no wall in the game today: the board gave way to the backlit route map the 1974 concourse had, and that run has no Ambletrak window */
const NO_WALL = ['int.penn_departures_board', 'int.penn_amtrak_tickets'];

test('every accepted picture is on a sheet the game can load', () => {
  for (const id of accepted) {
    if (BLANK_PLATES.includes(id)) { assert.ok(fs.existsSync(path.join(DIR, `blank_${id.split('.').pop()}.webp`)), id); continue; }
    const p = (PICS as Record<string, { page: string; uv: number[] }>)[id]; assert.ok(p, `${id} is on no sheet: npx tsx tools/interiors/roomArt.ts`);
    for (const t of [512, 1024]) assert.ok(fs.existsSync(path.join(DIR, `${p.page}.${t}.ktx2`)), `${p.page} at ${t}`);
    assert.ok(p.uv.every((v) => v >= 0 && v <= 1) && p.uv[2] > p.uv[0] && p.uv[3] > p.uv[1], id);
  }
});

test('every wall that names an accepted picture shows it', () => {
  const idx = decodeIndex(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/interiors/index.json'), 'utf8')) as WireIndex, () => undefined);
  const hung = new Set<string>(), drawn: string[] = [];
  for (const b of idx.buildings) for (const u of b.units) if (u.kind === 'hero') {
    const buf = fs.readFileSync(path.join(ROOT, `public/data/chunks/${b.i}_${b.j}.bin`)), rec = readChunk(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)).buildings.find((x) => x.id === b.id);
    const ring = rec ? Array.from(rec.rings[0], (v, k) => v + ((k % 2 ? b.j : b.i) + 0.5) * 200) : null;
    for (const a of buildInterior({ unit: u, building: b, quality: 'low', ring, street: '' }).art) {
      if (!a.art || !accepted.has(a.art)) continue;
      if (picOf(a) || BLANK_PLATES.includes(a.art)) hung.add(a.art);
      else if (!(a.art === 'int.gc.oyster_closed' && a.when?.until)) drawn.push(`${u.id} ${a.art} (${a.text ?? ''})`);   // the notice before the closing says something else
    }
  }
  assert.deepEqual(drawn, []);
  for (const id of accepted) { const tell = /^int\.fs_(\w+)_before$/.exec(id)?.[1]; if (tell && UNIT_TELLS[tell]) hung.add(id); }   // two hang in ordinary units (a bar, a loft)
  assert.deepEqual([...accepted].filter((id) => !hung.has(id)).sort(), [...NO_WALL].sort());
});
