/**
 * Art-pass density and budget report per room of a hero: floor area, prop primitives, props/m², triangles on High and Low
 * (phone tier). Targets (oversight 3 Dec, GTA VI bar): public rooms >= 6 props/m², homes >= 8, back-of-house >= 4.
 *   npx tsx tools/interiors/density.ts interior.bank_branch [...]
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodeIndex, type WireIndex } from '../../src/interiors/indexFormat';
import { buildInterior } from '../../src/interiors/build';
import { validateBuilt } from '../../src/interiors/validate';
import { readChunk } from '../../src/shared/chunkFormat';
const ROOT = path.resolve(import.meta.dirname, '../..');
const idx = decodeIndex(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/interiors/index.json'), 'utf8')) as WireIndex, () => undefined);
/**
 * Validate hero interiors: npx tsx tools/interiors/validate.ts [ids...] (default: the art-pass heroes). Prints the issue
 * count per kind and the issues; exit code 1 when any camera or scale issue is found (floating is advisory).
 */
const ids = process.argv.slice(2).length ? process.argv.slice(2) : ['interior.bank_branch', 'interior.velvet_moon_lobby', 'interior.station_house_desk', 'interior.carmen_apartment', 'interior.corwin_lobby', 'interior.pennington_er', 'interior.varelas_apartment', 'interior.penn_south_delphine', 'interior.penn_station_concourse', 'interior.pennsylvania_ballroom', 'interior.fifth_ave_tower', 'interior.pigeon_roof', 'interior.arden_lobby', 'interior.herald_sq_station', 'interior.lisle_office', 'interior.varelas_office'];
let hard = 0;
for (const id of ids) {
  const pick = idx.buildings.flatMap((b) => b.units.filter((u) => u.id === id).map((u) => ({ b, u })))[0];
  if (!pick) { console.log(id, 'not placed'); continue; }
  const buf = fs.readFileSync(path.join(ROOT, `public/data/chunks/${pick.b.i}_${pick.b.j}.bin`));
  const rec = readChunk(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)).buildings.find((x) => x.id === pick.b.id);
  const ring = rec ? Array.from(rec.rings[0], (v, k) => v + ((k % 2 ? pick.b.j : pick.b.i) + 0.5) * 200) : null;
  const b = buildInterior({ unit: pick.u, building: pick.b, quality: (process.env.QUALITY as 'high' | 'low') ?? 'high', ring, street: '', debug: true });
  const issues = validateBuilt(b, { unit: pick.u, building: pick.b });
  const by = (k: string) => issues.filter((i) => i.kind === k);
  console.log(`\n${id}: floating ${by('floating').length}, scale ${by('scale').length}, camera ${by('camera').length}, door ${by('door').length}, rail ${by('rail').length}, slot ${by('slot').length}, floors ${by('floors').length}, support ${by('support').length}, doorway ${by('doorway').length}`);
  for (const k of ['doorway', 'support', 'floors', 'door', 'rail', 'slot', 'camera', 'scale', 'floating']) for (const i of by(k).slice(0, k === 'floating' ? (process.env.ALL ? 999 : 25) : 50)) console.log(`  ${i.kind.padEnd(8)} ${i.cell.padEnd(34)} ${i.at.join(', ').padEnd(22)} ${i.detail}`);
  hard += by('camera').length + by('scale').length + by('door').length + by('rail').length + by('slot').length + by('floors').length + by('support').length + by('doorway').length;
}
process.exitCode = hard ? 1 : 0;
