/**
 * After data:build has given buildings their measured shapes (tools/pipeline/massing/*.json), the rooms' index still has the old
 * storeys and roof heights. This brings it in line without generating it again (that would move rooms other files point at):
 *   - storeys, storey height and roof height of every building in those files, from the built chunks;
 *   - a building split into parts has no way out onto the roof from its generated stair any more: an upper part may stand there;
 *   - rooms of buildings that are gone get the GONE flag (the record stays, so the ids of its neighbors don't move);
 *   - jumps between roofs that start or end at a changed roof are dropped.
 *   npx tsx tools/pipeline/massing/rooms.ts, then tools/interiors/clearHeroes.ts and tools/interiors/bakeCuts.ts
 */
import fs from 'node:fs';
import path from 'node:path';
import { GONE, type WireIndex } from '../../../src/interiors/indexFormat';
import { readChunk } from '../../../src/shared/chunkFormat';
import { floorHeight } from '../../../src/shared/facade';
const DIR = import.meta.dirname, D = path.resolve(DIR, '../../../public/data'), FILE = path.join(D, 'interiors/index.json');
type Entry = { building: number; with?: number; parts?: unknown[] };
const shapes = new Map<number, Entry>();
for (const f of fs.readdirSync(DIR).filter((n) => n.endsWith('.json'))) for (const e of (JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')) as { buildings: Entry[] }).buildings) { shapes.set(e.building, e); if (e.with !== undefined) shapes.set(e.with, { building: e.with }); }
const built = new Map<number, { height: number; minHeight: number; floors: number }>();
for (const f of fs.readdirSync(path.join(D, 'chunks'))) { const b = fs.readFileSync(path.join(D, 'chunks', f)); for (const q of readChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer).buildings) built.set(q.id, { height: q.height, minHeight: q.minHeight, floors: q.floors }); }
const I = JSON.parse(fs.readFileSync(FILE, 'utf8')) as WireIndex, stats = { heights: 0, roofs: 0, gone: 0, gaps: 0 }, stale: [number, number, number, number][] = [];
for (const a of I.b as unknown as unknown[][]) {
  const e = shapes.get(a[0] as number); if (!e) continue;
  const q = built.get(e.building), units = a[14] as number[][];
  if (!q) { for (const u of units) if (!(u[11] & GONE)) { u[11] |= GONE; stats.gone++; } continue; }
  const top = +((a[9] as number) + Math.max(q.height, q.minHeight + 0.5)).toFixed(3), fr = a[13] as number[];
  if (Math.abs(top - (a[8] as number)) > 0.01) {
    const xs = fr.filter((_, k) => k % 5 === 0 || k % 5 === 2), zs = fr.filter((_, k) => k % 5 === 1 || k % 5 === 3); if (xs.length) stale.push([Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)]);
    a[6] = q.floors; a[7] = +floorHeight(q.height, q.minHeight, q.floors).toFixed(3); a[8] = top; stats.heights++;
  }
  if (e.parts && (e.parts.length > 1) && a[11] === 1 && !units[0]?.[13]) { a[11] = 0; stats.roofs++; }
}
fs.writeFileSync(FILE, JSON.stringify(I));
type Mark = { kind: string; b: number[]; building: number };
const at = (m: Mark) => stale.some(([x0, z0, x1, z1]) => m.b[0] > x0 && m.b[0] < x1 && m.b[2] > z0 && m.b[2] < z1), T = path.join(D, 'interiors/traversal');
for (const f of fs.readdirSync(T)) { const l = JSON.parse(fs.readFileSync(path.join(T, f), 'utf8')) as Mark[], k = l.filter((m) => m.kind !== 'roof_gap' || !(shapes.has(m.building) || at(m))); if (k.length < l.length) { stats.gaps += l.length - k.length; fs.writeFileSync(path.join(T, f), JSON.stringify(k)); } }
console.log('rooms brought in line with the measured shapes:', JSON.stringify(stats));
