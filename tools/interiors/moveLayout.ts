/**
 * Carries a cutscene's marks along when its room moves (cineLint: "it moved"): every point, height and heading in the layout file.
 *   npx tsx tools/interiors/moveLayout.ts <layout.json> <from: ox,oz,angle,y> <unit id>       from: the unit's raw row before the move
 */
import fs from 'node:fs';
import { decodeIndex } from '../../src/interiors/indexFormat';
const [file, from, id] = process.argv.slice(2), [ox, oz, a, y] = from.split(',').map(Number), idx = decodeIndex(JSON.parse(fs.readFileSync('public/data/interiors/index.json', 'utf8')), () => undefined);
const u = idx.buildings.flatMap((b) => b.units).find((q) => q.id === id)!, da = Math.atan2(u.uz, u.ux) - a, c = Math.cos(da), s = Math.sin(da), r = (v: number) => Math.round(v * 1000) / 1000, near = (x: number, z: number) => Math.hypot(x - ox, z - oz) < 60; let n = 0;
const pt = (x: number, z: number): [number, number] => { n++; return [r(u.ox + (x - ox) * c - (z - oz) * s), r(u.oz + (x - ox) * s + (z - oz) * c)]; }, turn = (h: number) => { let v = h - da; while (v > Math.PI) v -= 2 * Math.PI; while (v < -Math.PI) v += 2 * Math.PI; return r(v); };
const walk = (o: unknown): void => {
  if (Array.isArray(o)) { if (o.length === 3 && o.every((v) => typeof v === 'number')) { if (near(o[0], o[2])) { [o[0], o[2]] = pt(o[0], o[2]); o[1] = r(o[1] + u.y - y); } } else o.forEach(walk); return; }
  if (!o || typeof o !== 'object') return; const q = o as Record<string, unknown>;
  if (typeof q.x === 'number' && typeof q.z === 'number' && near(q.x, q.z)) { [q.x, q.z] = pt(q.x, q.z); if (typeof q.y === 'number') q.y = r(q.y + u.y - y); }
  if (typeof q.heading === 'number') q.heading = turn(q.heading);
  for (const v of Object.values(q)) walk(v);
};
const d = JSON.parse(fs.readFileSync(file, 'utf8')); walk(d); fs.writeFileSync(file, JSON.stringify(d, null, 1) + '\n'); console.log(`${n} points moved in ${file}`);
