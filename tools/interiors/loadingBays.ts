/**
 * Shops stop at exteriors' freight doors (content/exteriors/loading_bays.json, claude/exteriors-garment-74): a generated unit whose
 * front runs across a steel door is cut back to the side its own street door is on; one with no width left is taken out (flag GONE,
 * so its neighbors' ids do not move). Doors and story rooms do not move; a story room in the way is reported. The list grows, so run
 * it again in every merge that brings a newer one; units already cut stay as they are.
 *   npx tsx tools/interiors/loadingBays.ts [path of the list] && npx tsx tools/interiors/bakeCuts.ts
 */
import fs from 'node:fs';
import path from 'node:path';
import { GONE, unitId, type WireIndex } from '../../src/interiors/indexFormat';
const ROOT = path.resolve(import.meta.dirname, '../..'), LIST = process.argv[2] ?? path.join(ROOT, 'content/exteriors/loading_bays.json'), FILE = path.join(ROOT, 'public/data/interiors/index.json');
if (!fs.existsSync(LIST)) { console.error(`${LIST} is not here`); process.exit(2); }
const raw = fs.readFileSync(FILE, 'utf8'), I = JSON.parse(raw) as WireIndex, bays = (JSON.parse(fs.readFileSync(LIST, 'utf8')) as { bays: { id: string; gameId: number; x: number; z: number; width: number }[] }).bays;
/** wall left beside the steel door's frame; the narrowest shop worth keeping (a stair hall may be 1.95 m) */
const GAP = 0.3, LEAST = 2.4, r2 = (v: number) => Math.round(v * 100) / 100;
let cut = 0, gone = 0, story = 0, lost = 0;
for (const bay of bays) {
  const b = I.b.find((q) => (q as unknown[])[0] === bay.gameId) as unknown[] | undefined; if (!b) { lost++; console.log(`${bay.id}: no building ${bay.gameId}`); continue; }
  (b[14] as (number | string)[][]).forEach((u, k) => {
    if ((u[11] as number) & GONE) return;
    const a = u[3] as number, ux = Math.cos(a), uz = Math.sin(a), dx = bay.x - (u[1] as number), dz = bay.z - (u[2] as number), s = dx * ux + dz * uz, off = -dx * uz + dz * ux, w = u[4] as number, t = u[6] as number;
    if (Math.abs(off) > 1.5) return;   // another front of the same building
    const a0 = s - bay.width / 2 - GAP, a1 = s + bay.width / 2 + GAP; if (a1 <= 0.05 || a0 >= w - 0.05) return;
    const id = unitId(bay.gameId, u, I.kinds, k), kind = I.kinds[u[0] as number], half = (u[7] as number) / 2 + 0.3;
    if (kind === 'hero') { story++; console.log(`STORY ROOM ${u[13]}: ${bay.id} stands in its front, ${Math.max(0, Math.max(a0 - t, t - a1)).toFixed(1)} m from its street door's middle`); return; }
    const [lo, hi] = t < s ? [0, a0] : [a1, w];
    if (hi - lo < LEAST || t - half < lo || t + half > hi) { u[11] = (u[11] as number) | GONE; gone++; console.log(`${id} (${kind}, ${w} m): taken out for ${bay.id}`); return; }
    u[1] = r2((u[1] as number) + ux * lo); u[2] = r2((u[2] as number) + uz * lo); u[4] = r2(hi - lo); u[6] = r2(t - lo); u[14] = r2((u[14] as number) + lo); cut++;
    console.log(`${id} (${kind}): ${w} m -> ${u[4]} m for ${bay.id}`);
  });
}
fs.writeFileSync(FILE, JSON.stringify(I) + (raw.endsWith('\n') ? '\n' : ''));
console.log(`${bays.length} freight doors: ${cut} units cut back, ${gone} taken out, ${story} in a story room, ${lost} in no building of the index`);
