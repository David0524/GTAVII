/** Writes public/data/interiors/slice_bays.json: every Madison Sq slice storefront bay (exteriors' hero shop bays, from
 *  src/interiors/slice.ts) as { id, x, z, unit, door, kind, kindId } at the glass line, for sim.setShopBays (window-shoppers)
 *  and exteriors' shop glass (kindId packs into vertex colour b = 0.5 + kindId / 64 for windowRooms.shopRoomNode).
 *   npx tsx tools/interiors/sliceBays.ts */
import fs from 'node:fs';
import { SLICE, bayEdges, sliceBays } from '../../src/interiors/slice';
import { SHOP_KIND_ID } from '../../src/interiors/windowRooms';
const out: { id: string; x: number; z: number; unit: string | null; door: boolean; kind: string | null; kindId: number }[] = [];
/** a bay's shop kind: its slice unit's kind ('hero' units by their hero id); null for no unit */
const kindOf = (hero: string, unit: string | null) => { const u = unit ? SLICE[hero].units.find((q) => q.id === unit) : null; return u ? (u.kind === 'hero' ? u.hero ?? 'hero' : u.kind) : null; };
for (const [hero, h] of Object.entries(SLICE)) for (const [fi, f] of Object.entries(h.faces)) {
  const e = bayEdges(f), L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), tx = (f.b[0] - f.a[0]) / L, tz = (f.b[1] - f.a[1]) / L, nx = -tz, nz = tx;   // outward
  const bays = sliceBays(hero, +fi);
  bays.forEach((b, i) => { const s = (e[i] + e[i + 1]) / 2; out.push({ id: `${hero}:${fi}:${i}`, x: +(f.a[0] + tx * s + nx * 0.6).toFixed(2), z: +(f.a[1] + tz * s + nz * 0.6).toFixed(2), unit: b.unit, door: !!b.door, kind: kindOf(hero, b.unit), kindId: SHOP_KIND_ID[kindOf(hero, b.unit) ?? ''] ?? 0 }); });
}
fs.writeFileSync('public/data/interiors/slice_bays.json', JSON.stringify(out));
console.log(out.length, 'bays');
