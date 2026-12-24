/**
 * Doorway clearance over the whole city (gameplay / oversight 10 Dec, M1.3): builds every unit (or the kinds given:
 * npx tsx tools/interiors/doorways.ts office_lobby hotel_lobby) at Low and runs the validator's doorway rule on each
 * street door, both ways through the leaf. Exit code 1 when any door is blocked or opens onto no cell.
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodeIndex, type WireIndex } from '../../src/interiors/indexFormat';
import { buildInterior } from '../../src/interiors/build';
import { validateBuilt } from '../../src/interiors/validate';
import { readChunk } from '../../src/shared/chunkFormat';
const ROOT = path.resolve(import.meta.dirname, '../..');
const idx = decodeIndex(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/interiors/index.json'), 'utf8')) as WireIndex, () => undefined);
const kinds = new Set(process.argv.slice(2));
const chunks = new Map<string, ReturnType<typeof readChunk>>();
let n = 0, bad = 0; const t0 = Date.now(); const byKind = new Map<string, number>();
for (const b of idx.buildings) for (const u of b.units) {
  if (kinds.size && !kinds.has(u.kind) && !kinds.has(u.id)) continue;
  const key = `${b.i}_${b.j}`; let ch = chunks.get(key);
  if (!ch) { const buf = fs.readFileSync(path.join(ROOT, `public/data/chunks/${key}.bin`)); ch = readChunk(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)); chunks.set(key, ch); }
  const rec = ch.buildings.find((x) => x.id === b.id);
  const ring = rec ? Array.from(rec.rings[0], (v, k) => v + ((k % 2 ? b.j : b.i) + 0.5) * 200) : null;
  let built; try { built = buildInterior({ unit: u, building: b, quality: 'low', ring, street: '' }); } catch (e) { console.log(u.id, u.kind, 'BUILD FAILED', String(e).slice(0, 120)); bad++; continue; }
  n++;
  for (const i of validateBuilt(built).filter((q) => q.kind === 'doorway')) { bad++; byKind.set(u.kind, (byKind.get(u.kind) ?? 0) + 1); console.log(u.id.padEnd(30), u.kind.padEnd(14), i.detail); }
}
console.log(`doorways: ${n} units in ${((Date.now() - t0) / 1000).toFixed(0)} s, ${bad} issues`, Object.fromEntries(byKind));
process.exit(bad ? 1 : 0);
