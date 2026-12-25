/**
 * Builds every unit of the city once (Low, no light) and checks what tests/interiorsHome.test.ts checks on a sample: each cell within its unit's own
 * floors, a solid floor under every place one can walk, nothing drawn of a room beyond its floor. Slow (about a minute): run by hand or nightly.
 *   npx tsx tools/interiors/everyUnit.ts [building ids]      exit 1 if anything is found
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodeIndex, type WireIndex } from '../../src/interiors/indexFormat';
import { buildInterior } from '../../src/interiors/build';
import { validateBuilt } from '../../src/interiors/validate';
import { readChunk } from '../../src/shared/chunkFormat';
const D = path.resolve(import.meta.dirname, '../../public/data'), only = new Set(process.argv.slice(2).map(Number));
const idx = decodeIndex(JSON.parse(fs.readFileSync(path.join(D, 'interiors/index.json'), 'utf8')) as WireIndex, () => undefined), chunks = new Map<string, Map<number, ArrayLike<number>>>();
let n = 0; const bad: string[] = [], by = new Map<string, number>();
for (const b of idx.buildings) { if (only.size && !only.has(b.id)) continue; if (!b.units.length) continue; const key = `${b.i}_${b.j}`;
  if (!chunks.has(key)) { const q = fs.readFileSync(path.join(D, `chunks/${key}.bin`)); chunks.set(key, new Map(readChunk(q.buffer.slice(q.byteOffset, q.byteOffset + q.byteLength) as ArrayBuffer).buildings.map((r) => [r.id, r.rings[0]]))); }
  const r = chunks.get(key)!.get(b.id), ring = r ? Array.from(r, (v, k) => v + ((k % 2 ? b.j : b.i) + 0.5) * 200) : null;
  for (const u of b.units) { n++; let out; try { out = buildInterior({ unit: u, building: b, quality: 'low', ring, street: '', noBake: true } as never); } catch (e) { bad.push(`${u.id} (${u.kind}): does not build: ${(e as Error).message}`); by.set('build', (by.get('build') ?? 0) + 1); continue; }
    for (const i of validateBuilt(out).filter((q) => q.kind === 'support' || q.kind === 'floors')) { bad.push(`${u.id} (${u.kind}) ${i.kind} ${i.cell ?? ''} at ${i.at.join(',')}: ${i.detail}`); by.set(`${u.kind} ${i.kind}`, (by.get(`${u.kind} ${i.kind}`) ?? 0) + 1); } } }
for (const l of bad.filter((q) => !process.env.SKIP || !new RegExp(process.env.SKIP).test(q)).slice(0, 40)) console.log(l); console.log(`${n} units, ${bad.length} faults: ${[...by].map(([k, v]) => `${k} ${v}`).join(', ')}`); if (bad.length) process.exitCode = 1;
