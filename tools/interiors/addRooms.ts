/**
 * Turns shop units already standing at narrative's addresses into story rooms (gen/heroes/neighborRooms.ts). Edits
 * public/data/interiors/index.json in place, on any branch; can be run again without harm. Then run clearHeroes.ts, bakeCuts.ts.
 *   npx tsx tools/interiors/addRooms.ts
 */
import fs from 'node:fs';
import path from 'node:path';
import type { WireIndex } from '../../src/interiors/indexFormat';
/** building, the unit's street door (world x, z), room depth */
const ROOMS: Record<string, { building: number; door: [number, number]; d: number }> = {
  'interior.seoul_star': { building: 343, door: [-232.9, -492.5], d: 15 },       // W 29th St, south side, 5th Ave to Broadway: five floors, 1885
  'interior.kafeneio': { building: 2666, door: [-904.3, -517.5], d: 9.25 },      // NW corner of W 29th St and 8th Ave
  'interior.lucky_quarter': { building: 3963, door: [-854.6, -1533.1], d: 20 },  // SE corner of W 42nd St and 8th Ave: a two-floor taxpayer, 1932
};
const FILE = path.resolve(import.meta.dirname, '../../public/data/interiors/index.json'), raw = fs.readFileSync(FILE, 'utf8'), I = JSON.parse(raw) as WireIndex, hero = I.kinds.indexOf('hero');
for (const [id, r] of Object.entries(ROOMS)) {
  const list = (I.b.find((b) => (b as unknown[])[0] === r.building) as unknown[])[14] as (number | string)[][];
  if (list.some((u) => u[13] === id)) { console.log(`${id}: there already`); continue; }
  const at = (u: (number | string)[]) => { const a = u[3] as number, t = u[6] as number; return Math.hypot((u[1] as number) + Math.cos(a) * t - r.door[0], (u[2] as number) + Math.sin(a) * t - r.door[1]); };
  const u = list.filter((q) => q[0] !== hero).sort((p, q) => at(p) - at(q))[0]; if (!u || at(u) > 1) { console.log(`${id}: no unit at ${r.door}`); process.exitCode = 1; continue; }
  console.log(`${id}: was a ${I.kinds[u[0] as number]}, ${u[4]} x ${u[5]} m, flags ${u[11]}, door ${u[7]} m, recess ${u[8]}`);
  u[0] = hero; u[5] = r.d; u[8] = 0; u[11] = (u[11] as number) & ~(2 | 16) & (id === 'interior.seoul_star' ? ~0 : ~8); u[13] = id;   // (only the Baeks' back room can hold a stair to the roof)
}
/** two shops thrown into one room: the first unit's record grows over the second, whose row stays as GONE so the ids behind it keep their places */
for (const [id, r] of Object.entries({ 'interior.zelnicks': { building: 1459, rows: [1, 2], x: -649.5, w: 13.55, d: 15, door: 5.27, doorW: 1.6 } })) {   // 209 W 38th St, behind exteriors' front (src/world/exteriors/garment/zelnicks.ts)
  const list = (I.b.find((b) => (b as unknown[])[0] === r.building) as unknown[])[14] as (number | string)[][], [u, v] = r.rows.map((q) => list[q]);
  if (u[13] === id) { u[6] = r.door; console.log(`${id}: there already`); continue; }
  u[0] = hero; u[1] = r.x; u[4] = r.w; u[7] = r.doorW; u[5] = r.d; u[6] = r.door; u[8] = 0; u[13] = id; v[11] = (v[11] as number) | 16; console.log(`${id}: two shops joined`);
}
fs.writeFileSync(FILE, JSON.stringify(I) + (raw.endsWith('\n') ? '\n' : ''));
