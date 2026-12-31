/**
 * After data:build has given buildings their measured shapes (tools/pipeline/massing/*.json), the rooms' index still has the old
 * storeys and roof heights. This brings it in line without generating it again (that would move rooms other files point at):
 *   - storeys, storey height and roof height of every building in those files, from the built chunks;
 *   - a building split into parts has no way out onto the roof from its generated stair any more: an upper part may stand there;
 *   - rooms of buildings that are gone get the GONE flag (the record stays, so the ids of its neighbors don't move);
 *   - rooms whose street door no longer lies on a wall of the new outline are gone too; a story room there moves to the part
 *     whose wall its door is on now, and stops the run when there is none;
 *   - jumps between roofs that start or end at a changed roof are dropped.
 *   npx tsx tools/pipeline/massing/rooms.ts, then tools/interiors/clearHeroes.ts and tools/interiors/bakeCuts.ts
 */
import fs from 'node:fs';
import path from 'node:path';
import { GONE, type WireIndex } from '../../../src/interiors/indexFormat';
import { readChunk } from '../../../src/shared/chunkFormat';
import { floorHeight } from '../../../src/shared/facade';
import { heightAt, setTerrainData } from '../../../src/shared/terrain';
import { inRing, wallDist } from './spots';
const DIR = import.meta.dirname, D = path.resolve(DIR, '../../../public/data'), FILE = path.join(D, 'interiors/index.json');
type Entry = { building: number; waits?: string; add?: boolean; with?: number; parts?: unknown[]; /** its rooms were made up for a house that wasn't there */ noRooms?: boolean };
const shapes = new Map<number, Entry>();
for (const f of fs.readdirSync(DIR).filter((n) => n.endsWith('.json'))) for (const e of (JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')) as { buildings: Entry[] }).buildings) { if (e.waits) continue; shapes.set(e.building, e); if (e.with !== undefined) shapes.set(e.with, { building: e.with }); }
const built = new Map<number, { height: number; minHeight: number; floors: number; rings: [number, number][][]; ox: number; oz: number; use: number; style: number; year: number }>();
for (const f of fs.readdirSync(path.join(D, 'chunks'))) { const b = fs.readFileSync(path.join(D, 'chunks', f)); for (const q of readChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer).buildings) built.set(q.id, { height: q.height, minHeight: q.minHeight, floors: q.floors, use: q.use, style: q.style, year: q.year, rings: q.rings.map((r) => Array.from({ length: r.length / 2 }, (_, k): [number, number] => [r[k * 2], r[k * 2 + 1]])), ox: (+f.split("_")[0] + 0.5) * 200, oz: (+f.replace(".bin", "").split("_")[1] + 0.5) * 200 }); }
const I = JSON.parse(fs.readFileSync(FILE, 'utf8')) as WireIndex, stats = { heights: 0, roofs: 0, gone: 0, moved: 0, gaps: 0 }, stale: [number, number, number, number][] = [];
/** a story room whose door is on another part's wall now: that part gets a record of its own, with the room as its only unit */
function move(a: unknown[], u: number[], far: number) {
  const x = u[1] + Math.cos(u[3]) * u[6], z = u[2] + Math.sin(u[3]) * u[6], s = u[11] & 4 ? 1 : -1, nx = -Math.sin(u[3]) * s, nz = Math.cos(u[3]) * s;   // n: into the house
  const hit = [...built].find(([, q]) => q.minHeight < 1 && wallDist(x - q.ox, z - q.oz, q.rings[0]) < 0.7 && inRing(x + nx * 3 - q.ox, z + nz * 3 - q.oz, q.rings[0]));
  if (!hit) throw new Error(`${a[0]}: the story room ${u[13]} has its door ${far.toFixed(1)} m off the new wall`);
  const [id, q] = hit, r = q.rings[0].map(([px, pz]): [number, number] => [px + q.ox, pz + q.oz]), g = r.reduce((t, p) => t + heightAt(p[0], p[1]), 0) / r.length;
  if ((I.b as unknown as unknown[][]).some((o) => o[0] === id)) throw new Error(`${id} has rooms already`);
  // the walls that were on a street stay on it, and the room says where along the outline it starts (the bay grid)
  const old = a[13] as number[], front: number[] = []; let along = 0;
  r.forEach((p, k) => { const c = r[(k + 1) % r.length], L = Math.hypot(c[0] - p[0], c[1] - p[1]), mx = (p[0] + c[0]) / 2, mz = (p[1] + c[1]) / 2;
    for (let f = 0; f < old.length; f += 5) if (L > 1 && wallDist(mx, mz, [[old[f], old[f + 1]], [old[f + 2], old[f + 3]]]) < 1) { front.push(+p[0].toFixed(2), +p[1].toFixed(2), +c[0].toFixed(2), +c[1].toFixed(2), old[f + 4]); break; }
    const t = ((u[1] - p[0]) * (c[0] - p[0]) + (u[2] - p[1]) * (c[1] - p[1])) / (L || 1); if (L > 1 && wallDist(x, z, [p, c]) < 0.7) { u[14] = +(along + t).toFixed(2); u[15] = Math.cos(u[3]) * (c[0] - p[0]) + Math.sin(u[3]) * (c[1] - p[1]) > 0 ? 1 : -1; } along += L; });
  extra.push([id, Math.round(q.ox / 200 - 0.5), Math.round(q.oz / 200 - 0.5), q.use, q.style, q.year, q.floors, +floorHeight(q.height, q.minHeight, q.floors).toFixed(3), +(g + Math.max(q.height, q.minHeight + 0.5)).toFixed(3), +g.toFixed(3), a[10], 0, a[12], front, [u], a[15], []]);
  console.log(`${u[13]} moves from ${a[0]} to ${id}`);
}
{ const b = fs.readFileSync(path.join(D, 'terrain.bin')); setTerrainData(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer); }
const extra: unknown[][] = [];
for (const a of I.b as unknown as unknown[][]) {
  const e = shapes.get(a[0] as number); if (!e) continue;
  const q = built.get(e.building), units = a[14] as number[][];
  const hero = units.find((u) => (I.kinds as unknown as string[])[u[0]] === 'hero' && !(u[11] & GONE));
  if (!q && hero) throw new Error(`${a[0]} is gone, and the story room ${hero[13]} with it`);
  if (!q) { for (const u of units) if (!(u[11] & GONE)) { u[11] |= GONE; stats.gone++; } continue; }
  if (e.noRooms) for (const u of units) if (!(u[11] & GONE)) { if ((I.kinds as unknown as string[])[u[0]] === 'hero') throw new Error(`${a[0]} holds the story room ${u[13]}`); u[11] |= GONE; stats.gone++; }
  // the door's middle: `t` along the front from the room's corner; it must still be on a wall
  if (e.parts) for (const u of [...units]) { if (u[11] & GONE) continue; const x = u[1] + Math.cos(u[3]) * u[6] - q.ox, z = u[2] + Math.sin(u[3]) * u[6] - q.oz;
    const far = Math.min(...q.rings.map((r) => wallDist(x, z, r)));
    if (far < 0.7) continue; if ((I.kinds as unknown as string[])[u[0]] === 'hero') { if (far < 2 && q.rings.some((r) => inRing(x, z, r))) continue; /* set back in the house's own entrance (the store's lunch counter) */ move(a, u, far); units.splice(units.indexOf(u), 1); continue; } u[11] |= GONE; stats.moved++; }
  const top = +((a[9] as number) + Math.max(q.height, q.minHeight + 0.5)).toFixed(3), fr = a[13] as number[];
  if (Math.abs(top - (a[8] as number)) > 0.01) {
    const xs = fr.filter((_, k) => k % 5 === 0 || k % 5 === 2), zs = fr.filter((_, k) => k % 5 === 1 || k % 5 === 3); if (xs.length) stale.push([Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)]);
    a[6] = q.floors; a[7] = +floorHeight(q.height, q.minHeight, q.floors).toFixed(3); a[8] = top; stats.heights++;
  }
  if (e.parts && (e.parts.length > 1) && a[11] === 1 && !units[0]?.[13]) { a[11] = 0; stats.roofs++; }
}
(I.b as unknown as unknown[][]).push(...extra);
fs.writeFileSync(FILE, JSON.stringify(I));
type Mark = { kind: string; b: number[]; building: number };
const at = (m: Mark) => stale.some(([x0, z0, x1, z1]) => m.b[0] > x0 && m.b[0] < x1 && m.b[2] > z0 && m.b[2] < z1), T = path.join(D, 'interiors/traversal');
for (const f of fs.readdirSync(T)) { const l = JSON.parse(fs.readFileSync(path.join(T, f), 'utf8')) as Mark[], k = l.filter((m) => m.kind !== 'roof_gap' || !(shapes.has(m.building) || at(m))); if (k.length < l.length) { stats.gaps += l.length - k.length; fs.writeFileSync(path.join(T, f), JSON.stringify(k)); } }
console.log('rooms brought in line with the measured shapes:', JSON.stringify(stats));
