/**
 * Bake below-grade ground cut-outs (ENGINE_REQUESTS 12) for hero interiors that publish BuiltInterior.below (the Penn
 * Station 7th Ave sidewalk stair). Builds each hero in Node, transforms its local polygons to world x/z, and writes
 * public/data/interiors/below/<i>_<j>.json per 200 m chunk:
 *   { cutouts: [{ interior, kind, poly: [[x, z], ...], open?: [[x, z] x4], y }] }   (y: world height of the opening's rim)
 * Run after buildIndex.ts (it calls this at the end).   npx tsx tools/interiors/bakeBelow.ts
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodeIndex, type WireIndex } from '../../src/interiors/indexFormat';
import { buildInterior } from '../../src/interiors/build';
import { readChunk } from '../../src/shared/chunkFormat';

const ROOT = path.resolve(import.meta.dirname, '../..');
const DATA = path.join(ROOT, 'public/data');
const idx = decodeIndex(JSON.parse(fs.readFileSync(path.join(DATA, 'interiors/index.json'), 'utf8')) as WireIndex, () => undefined);
const outDir = path.join(DATA, 'interiors/below');
fs.rmSync(outDir, { recursive: true, force: true }); fs.mkdirSync(outDir, { recursive: true });
const files = new Map<string, { interior: string; kind: string; poly: [number, number][]; open?: [number, number][]; y: number }[]>();
for (const b of idx.buildings) for (const u of b.units) {
  if (u.kind !== 'hero') continue;
  const buf = fs.readFileSync(path.join(DATA, `chunks/${b.i}_${b.j}.bin`));
  const rec = readChunk(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)).buildings.find((x) => x.id === b.id);
  const ring = rec ? Array.from(rec.rings[0], (v, k) => v + ((k % 2 ? b.j : b.i) + 0.5) * 200) : null;
  const r = buildInterior({ unit: u, building: b, quality: 'low', ring, street: '' });
  if (!r.below?.length) continue;
  const W = (x: number, z: number): [number, number] => [+(u.ox + u.ux * x + u.nx * z).toFixed(2), +(u.oz + u.uz * x + u.nz * z).toFixed(2)];
  for (const c of r.below) {
    const poly = c.poly.map(([x, z]) => W(x, z));
    const cx = poly.reduce((a, p) => a + p[0], 0) / poly.length, cz = poly.reduce((a, p) => a + p[1], 0) / poly.length;
    const key = `${Math.floor(cx / 200)}_${Math.floor(cz / 200)}`;
    const o = c.open ? [W(c.open[0], c.open[1]), W(c.open[2], c.open[1]), W(c.open[2], c.open[3]), W(c.open[0], c.open[3])] : undefined;
    (files.get(key) ?? files.set(key, []).get(key)!).push({ interior: u.id, kind: c.kind, poly, ...(o ? { open: o } : {}), y: +(u.y + c.y).toFixed(3) });
  }
}
for (const [key, cutouts] of files) fs.writeFileSync(path.join(outDir, `${key}.json`), JSON.stringify({ cutouts }));
console.log(`below: ${[...files.values()].flat().length} cut-outs in ${files.size} chunk files`, [...files.keys()]);
