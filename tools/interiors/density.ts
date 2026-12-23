/**
 * Art-pass density and budget report per room of a hero: floor area, prop primitives, props/m², triangles on High and Low
 * (phone tier). Targets (oversight 3 Dec, GTA VI bar): public rooms >= 6 props/m², homes >= 8, back-of-house >= 4.
 *   npx tsx tools/interiors/density.ts interior.bank_branch [...]
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodeIndex, type WireIndex } from '../../src/interiors/indexFormat';
import { buildInterior } from '../../src/interiors/build';
import { readChunk } from '../../src/shared/chunkFormat';
const ROOT = path.resolve(import.meta.dirname, '../..');
const idx = decodeIndex(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/interiors/index.json'), 'utf8')) as WireIndex, () => undefined);
for (const id of process.argv.slice(2)) {
  const pick = idx.buildings.flatMap((b) => b.units.filter((u) => u.id === id).map((u) => ({ b, u })))[0];
  if (!pick) { console.log(id, 'not placed'); continue; }
  const buf = fs.readFileSync(path.join(ROOT, `public/data/chunks/${pick.b.i}_${pick.b.j}.bin`));
  const rec = readChunk(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)).buildings.find((x) => x.id === pick.b.id);
  const ring = rec ? Array.from(rec.rings[0], (v, k) => v + ((k % 2 ? pick.b.j : pick.b.i) + 0.5) * 200) : null;
  const hi = buildInterior({ unit: pick.u, building: pick.b, quality: 'high', ring, street: '' });
  const lo = buildInterior({ unit: pick.u, building: pick.b, quality: 'low', ring, street: '' });
  // phone budget (engine 3 Dec): <=150k tris, <=80 draws, <=16 MB textures, <=4 dynamic lights (1 shadowed). Interior
  // lights are baked; 'shade' lights are the only shadow candidates the engine may promote to dynamic
  const shades = lo.lights.filter((l) => l.kind === 'shade').length;
  const mats = new Set(lo.cells.flatMap((c) => [c.opaque ? 'o' : '', c.glass ? 'g' : ''])).size;
  console.log(`\n${id}  total tris high ${hi.stats.tris}  low ${lo.stats.tris}  cells ${hi.cells.length}  baked lights ${lo.lights.length}  shade (shadow candidates) ${shades}  draws(low, all cells resident) ~${lo.cells.reduce((n, c) => n + (c.opaque ? 1 : 0) + (c.glass ? 1 : 0), 0) + lo.doors.length + (lo.models?.length ?? 0)}`);
  void mats;
  console.log('room'.padEnd(34), 'm2'.padStart(6), 'props'.padStart(6), 'p/m2'.padStart(6), 'tris hi'.padStart(8), 'tris lo'.padStart(8));
  hi.cells.forEach((c, i) => {
    if (c.variant || c.name === 'roof') return;
    const area = (c.box[3] - c.box[0]) * (c.box[5] - c.box[2]);
    const p = hi.stats.props?.[i] ?? 0, th = (c.opaque?.index.length ?? 0) / 3 + (c.glass?.index.length ?? 0) / 3;
    const tl = ((lo.cells[i]?.opaque?.index.length ?? 0) + (lo.cells[i]?.glass?.index.length ?? 0)) / 3;
    console.log(c.name.slice(0, 34).padEnd(34), area.toFixed(0).padStart(6), String(p).padStart(6), (p / Math.max(1, area)).toFixed(1).padStart(6), String(th).padStart(8), String(tl).padStart(8));
  });
}
