/**
 * Takes out generated shops whose street door opens into another building: the outlines are lots and blocks that touch, and some
 * frontages lie along a party wall. A door is blocked when a building stands both 0.6 m and 1.2 m in front of it. The record
 * stays (flag GONE), so its neighbors' ids do not move. A blocked story room is only reported. Can be run again without harm.
 *   npx tsx tools/interiors/blockedDoors.ts [--check]     (--check: change nothing, exit 1 if there is any)
 */
import fs from 'node:fs';
import path from 'node:path';
import { GONE, unitId, type WireIndex } from '../../src/interiors/indexFormat';
import { readChunk } from '../../src/shared/chunkFormat';
const DATA = path.resolve(import.meta.dirname, '../../public/data'), FILE = path.join(DATA, 'interiors/index.json'), CHECK = process.argv.includes('--check');
const raw = fs.readFileSync(FILE, 'utf8'), I = JSON.parse(raw) as WireIndex;
type B = { id: number; rings: ArrayLike<number>[] };
const seen = new Map<string, B[]>();
const chunk = (i: number, j: number) => {
  const k = `${i}_${j}`, f = path.join(DATA, `chunks/${k}.bin`);
  if (!seen.has(k)) { const b = fs.existsSync(f) ? fs.readFileSync(f) : null; seen.set(k, b ? readChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer).buildings as unknown as B[] : []); }
  return seen.get(k)!;
};
/** the building standing over a spot on the street, if any */
function over(x: number, z: number, own: number): number | null {
  const ci = Math.floor(x / 200), cj = Math.floor(z / 200);
  for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) for (const b of chunk(i, j)) {
    if (b.id === own) continue;
    const r = b.rings[0], n = r.length / 2, px = x - (i + 0.5) * 200, pz = z - (j + 0.5) * 200; let ins = false;
    for (let k = 0, q = n - 1; k < n; q = k++) if ((r[2 * k + 1] > pz) !== (r[2 * q + 1] > pz) && px < ((r[2 * q] - r[2 * k]) * (pz - r[2 * k + 1])) / (r[2 * q + 1] - r[2 * k + 1]) + r[2 * k]) ins = !ins;
    if (ins) return b.id;
  }
  return null;
}
let out = 0, story = 0;
for (const b of I.b as unknown[][]) (b[14] as (number | string)[][]).forEach((u, k) => {
  if ((u[11] as number) & GONE) return;
  const a = u[3] as number, ux = Math.cos(a), uz = Math.sin(a), nx = -uz, nz = ux, x = (u[1] as number) + ux * (u[6] as number), z = (u[2] as number) + uz * (u[6] as number);   // inward is +90 degrees from u for every unit
  const p = over(x - nx * 0.6, z - nz * 0.6, b[0] as number), q = over(x - nx * 1.2, z - nz * 1.2, b[0] as number); if (p === null || q === null) return;
  if (I.kinds[u[0] as number] === 'hero') { story++; console.log(`STORY ROOM ${u[13]}: its door at ${x.toFixed(1)}, ${z.toFixed(1)} opens into building ${p}`); return; }
  out++; if (CHECK) console.log(`${unitId(b[0] as number, u, I.kinds, k)} (${I.kinds[u[0] as number]}) opens into building ${p}`); else u[11] = (u[11] as number) | GONE;
});
if (!CHECK && out) fs.writeFileSync(FILE, JSON.stringify(I) + (raw.endsWith('\n') ? '\n' : ''));
console.log(`${out} generated units ${CHECK ? 'open' : 'taken out: they opened'} into another building, ${story} story rooms`);
if (story || (CHECK && out)) process.exitCode = 1;
