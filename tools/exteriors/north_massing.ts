/** Puts docs/exteriors/north_massing.json's heights into a built tree's chunks, for pictures before engine has them in the pipeline:
 *    npx tsx tools/exteriors/north_massing.ts <data dir, e.g. dist/data/chunks>   (changes the listed buildings' height field and drops engine's placeholder bulb bands on this block, whose houses have marquees of their own now; run it
 *  on a local copy) */
import fs from 'node:fs'; import path from 'node:path';
const dir = process.argv[2], M = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, '../../docs/exteriors/north_massing.json'), 'utf8')) as { buildings: { building: number; top?: number; remove?: boolean }[] };
for (const b of M.buildings) if (b.remove) b.top = 0.05; // (pictures only: a removed building is pressed flat, engine takes it out for good)
const HOUSES = new Set([3839, 1356, 2293, 782, 796, 795, 813, 1971, 84, 2876, 416, 3963, 794, 280, 279]), tag = (t: string) => [...t].reduce((n, c, i) => n | (c.charCodeAt(0) << (8 * i)), 0) >>> 0, BLDG = tag('BLDG'), DOOR = tag('DOOR');
for (const f of fs.readdirSync(dir).filter((q) => /^-?\d+_-?\d+\.bin$/.test(q))) {
  const u = fs.readFileSync(path.join(dir, f)); let o = 12, n = 0;
  while (o < u.length) { const t = u.readUInt32LE(o), end = o + 8 + u.readUInt32LE(o + 4); if (t === BLDG) { let p = o + 12; for (let k = u.readUInt32LE(o + 8); k > 0; k--) { const b = M.buildings.find((q) => q.building === u.readUInt32LE(p) && q.top); if (b) { console.log(f, b.building, u.readUInt16LE(p + 10) / 10, '->', b.top); u.writeUInt16LE(Math.round(b.top! * 10), p + 10); n++; } p += 14; for (let r = u.readUInt16LE((p += 2) - 2); r > 0; r--) p += 2 + u.readUInt16LE(p) * 4; } } if (t === DOOR) for (let k = u.readUInt32LE(o + 8), p = o + 12; k > 0; k--, p += 16) if (HOUSES.has(u.readUInt32LE(p)) && u[p + 14] & 4) { u[p + 14] &= ~4; n++; } o = end; }
  if (n) fs.writeFileSync(path.join(dir, f), u);
}
