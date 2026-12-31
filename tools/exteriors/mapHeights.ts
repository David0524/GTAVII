/**
 * Heights of 1974 for buildings of the finished map (public/data/chunks), where the city's data has a later one: the far version, the collision and
 * the minimap all come from there. Only a building's height and number of storeys change, in place; every other byte stays.
 *   npx tsx tools/exteriors/mapHeights.ts [--check]
 * The rows of the interiors' index for the same buildings (their storeys, floor height, roof) follow.
 */
import fs from 'node:fs';
import path from 'node:path';
import { floorHeight } from '../../src/shared/facade';
import { readChunk, TAG_BLDG } from '../../src/shared/chunkFormat';
const D = path.resolve(import.meta.dirname, '../../public/data'), check = process.argv.includes('--check');
/** id: [height, storeys, why] */
const H1974: Record<number, [number, number, string]> = {
  // 1 Madison Avenue: the glass offices of the 2020s stand on the low block of the 1950s (docs/research 853: city filing of 2019, 14 storeys, 150 ft). Their five
  // footprints and 4657 together are its top step, between the lower ones 4651 (36 m) and 4652 (40 m), so they stay as parts and come down.
  4653: [45.7, 14, '1 Madison'], 4654: [45.7, 14, '1 Madison'], 4655: [45.7, 14, '1 Madison'], 4656: [45.7, 14, '1 Madison'], 4657: [45.7, 14, '1 Madison'], 4658: [45.7, 14, '1 Madison'],
  // 1107 Broadway: 16 storeys, 218 ft before the enlargement of 2012 to 2015 (docs/research 826: filing of 2006); its two parts in one flat top
  4354: [66.4, 16, '1107 Broadway'], 4355: [66.4, 16, '1107 Broadway'],
  // 21 West 26th: two storeys over a basement; the third was added in 1991 (district report LP-2097; the height is an estimate)
  1577: [10.8, 2, '21 W 26th'],
  // 168 Fifth: five floors on the photograph; 12.2 m was a filing's error (building research 1, engine's third batch has the same)
  3109: [17.5, 5, '168 Fifth'],
  // 18 West 23rd: a meter over No. 20 on the photographs of the 1980s; 15.2 m was an owner's figure in a filing (building research 1)
  3587: [20.2, 5, '18 W 23rd'],
};
/** engine 9.4.6 takes these out of the map; the kit's front stands there alone */
const GONE_IN_946 = new Set([4653, 4654, 4655, 4656, 4658]);
let changed = 0; const seen = new Set<number>();
for (const f of fs.readdirSync(path.join(D, 'chunks')).filter((q) => q.endsWith('.bin'))) {
  const file = path.join(D, 'chunks', f), b = fs.readFileSync(file), dv = new DataView(b.buffer, b.byteOffset, b.byteLength), buildings = readChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer).buildings; let dirty = false;
  for (let o = 12; o < b.length;) { const tag = dv.getUint32(o, true), len = dv.getUint32(o + 4, true); if (tag === TAG_BLDG) {
    // records: id u32, year u16, use u8, style u8, floors u8, flags u8, height u16, minHeight u16, rings
    let q = o + 12; for (const w of buildings) { while (dv.getUint32(q, true) !== w.id) { q++; if (q > o + 8 + len) throw new Error(`${f}: building ${w.id} not found`); }
      const h = H1974[w.id]; if (h) { seen.add(w.id); const H = Math.round(h[0] * 10); if (Math.abs(dv.getUint16(q + 10, true) - w.height * 10) > 0.6) throw new Error(`${f}: ${w.id} read wrong`); if (dv.getUint16(q + 10, true) !== H || dv.getUint8(q + 8) !== h[1]) { dv.setUint16(q + 10, H, true); dv.setUint8(q + 8, h[1]); dirty = true; changed++; console.log(`${f} ${w.id}: ${w.height} m, ${w.floors} storeys -> ${h[0]} m, ${h[1]}`); } }
      q += 14; } }
    o += 8 + len; }
  if (dirty && !check) fs.writeFileSync(file, b);
}
for (const id of Object.keys(H1974)) if (!seen.has(+id) && !GONE_IN_946.has(+id)) throw new Error(`building ${id} is not in the map`);
const I = path.join(D, 'interiors/index.json'), text = fs.readFileSync(I, 'utf8'), idx = JSON.parse(text) as { b: unknown[][] }; let rows = 0;
for (const r of idx.b) { const h = H1974[r[0] as number]; if (!h) continue; const fh = Math.round(floorHeight(h[0], 0, h[1]) * 100) / 100, top = Math.round(((r[9] as number) + h[0]) * 100) / 100; if (r[6] === h[1] && r[7] === fh && r[8] === top) continue; r[6] = h[1]; r[7] = fh; r[8] = top; rows++; }
if (rows) { console.log(`${rows} rows of the interiors' index`); changed += rows; if (!check) fs.writeFileSync(I, JSON.stringify(idx)); }
if (check && changed) { console.log('out of date: run tools/exteriors/mapHeights.ts'); process.exit(1); } console.log(changed ? 'written' : 'the map has the heights of 1974');
