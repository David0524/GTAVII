/**
 * Stairs that end at the roof over them. Exteriors cut lofts back as they were built (docs/exteriors/garment_massing.json and the
 * like: parts with an outline, a bottom and a top); a stair hall built to the old single height then stands out above a terrace.
 * For every building in the list the index takes the height of the part its stair stands in. Run again for a newer list.
 * It belongs in the merge that brings the new outlines in: until then the old, higher building still stands there.
 *   npx tsx tools/interiors/massing.ts <list.json> [more lists] [--only id,id]
 */
import fs from 'node:fs';
import path from 'node:path';
import { GONE, type WireIndex } from '../../src/interiors/indexFormat';
import { isCoreKind } from '../../src/interiors/indexFormat';
const FILE = path.resolve(import.meta.dirname, '../../public/data/interiors/index.json'), raw = fs.readFileSync(FILE, 'utf8'), I = JSON.parse(raw) as WireIndex;
type Part = { bottom: number; top: number; ring: [number, number][] };
const within = (r: [number, number][], x: number, z: number) => { let ins = false; for (let k = 0, q = r.length - 1; k < r.length; q = k++) if ((r[k][1] > z) !== (r[q][1] > z) && x < ((r[q][0] - r[k][0]) * (z - r[k][1])) / (r[q][1] - r[k][1]) + r[k][0]) ins = !ins; return ins; };
let set = 0, same = 0; const odd: string[] = [];
const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1].split(',').map(Number) : null;
for (const f of process.argv.slice(2).filter((q) => q.endsWith('.json'))) for (const m of (JSON.parse(fs.readFileSync(f, 'utf8')) as { buildings: { building: number; parts: Part[] }[] }).buildings) {
  if (only && !only.includes(m.building)) continue;
  const b = I.b.find((q) => (q as unknown[])[0] === m.building) as unknown[] | undefined; if (!b) { odd.push(`${m.building}: not in the index`); continue; }
  const cores = (b[14] as (number | string)[][]).filter((u) => (isCoreKind(I.kinds[u[0] as number]) || u[13]) && !((u[11] as number) & GONE)); if (!cores.length) { same++; continue; }
  let top = Infinity;
  for (const u of cores) { const a = u[3] as number, ux = Math.cos(a), uz = Math.sin(a), w = u[4] as number, d = Math.min(u[5] as number, 16), at = (s: number, t: number): [number, number] => [(u[1] as number) + ux * s - uz * t, (u[2] as number) + uz * s + ux * t];
    // the lowest roof over the street end and the middle of the hall (a low extension behind does not cut the stair down)
    for (const [s, t] of [[0.6, 1], [w - 0.6, 1], [w / 2, d / 2]]) { const p = at(s, t); let h = 0; for (let go = true; go;) { go = false; for (const q of m.parts) if (q.bottom <= h + 0.5 && q.top > h + 0.01 && within(q.ring, p[0], p[1])) { h = q.top; go = true; } } if (h) top = Math.min(top, h); } }
  if (!isFinite(top)) { odd.push(`${m.building}: its stair stands in no part`); continue; }
  const floors = b[6] as number, fh = b[7] as number, n = Math.max(1, Math.round(top / fh)); if (Math.abs(floors * fh - top) < 0.6) { same++; continue; }
  console.log(`${m.building} ${b[12]}: ${floors} floors, ${(floors * fh).toFixed(1)} m -> ${n} floors, ${top.toFixed(1)} m`);
  b[6] = n; b[7] = Math.round((top / n) * 100) / 100; b[8] = Math.round((top + (b[9] as number)) * 100) / 100; set++;
}
fs.writeFileSync(FILE, JSON.stringify(I) + (raw.endsWith('\n') ? '\n' : ''));
console.log(`${set} buildings set, ${same} already right or without a stair${odd.length ? `; ${odd.join('; ')}` : ''}`);
