/** Writes public/data/interiors/slice_bays.json: every Madison Sq slice storefront bay (exteriors' hero shop bays, from
 *  src/interiors/slice.ts) as { id, x, z, unit, door } at the glass line, for sim.setShopBays (window-shoppers).
 *   npx tsx tools/interiors/sliceBays.ts */
import fs from 'node:fs';
import { SLICE, bayEdges, sliceBays } from '../../src/interiors/slice';
const out: { id: string; x: number; z: number; unit: string | null; door: boolean }[] = [];
for (const [hero, h] of Object.entries(SLICE)) for (const [fi, f] of Object.entries(h.faces)) {
  const e = bayEdges(f), L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), tx = (f.b[0] - f.a[0]) / L, tz = (f.b[1] - f.a[1]) / L, nx = -tz, nz = tx;   // outward
  const bays = sliceBays(hero, +fi);
  bays.forEach((b, i) => { const s = (e[i] + e[i + 1]) / 2; out.push({ id: `${hero}:${fi}:${i}`, x: +(f.a[0] + tx * s + nx * 0.6).toFixed(2), z: +(f.a[1] + tz * s + nz * 0.6).toFixed(2), unit: b.unit, door: !!b.door }); });
}
fs.writeFileSync('public/data/interiors/slice_bays.json', JSON.stringify(out));
console.log(out.length, 'bays');
