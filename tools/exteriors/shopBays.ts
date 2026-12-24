/** Writes content/exteriors/shop_bays.json: one entry per hero shop bay for sim.setShopBays([{ id, x, z }]).
 *  x/z = the bay centre on the sidewalk, 1.2 m out from the facade line (where a window-shopper stands); yaw faces the
 *  glass; unit = interiors' slice unit behind the bay when known.  npx tsx tools/exteriors/shopBays.ts */
import fs from 'node:fs';
import path from 'node:path';
import { heroBays } from '../../src/world/exteriors/facade';
import { HERO_BUILDINGS, HERO_GROUPS } from '../../src/world/exteriors/buildings';
const ROOT = path.resolve(import.meta.dirname, '../..');
let slice: ((h: string, f: number) => { unit: string | null; door: unknown }[] | null) | null = null;
try { slice = (await import('./scratch/slice.ts' as string)).sliceBays; } catch { /* no interiors slice */ }
const out: { id: string; x: number; z: number; yaw: number; hero: string; face: number; bay: number; unit: string | null; door: boolean }[] = [];
for (const group of Object.keys(HERO_GROUPS)) {
  const spec = HERO_BUILDINGS[HERO_GROUPS[group][0]];
  if (spec.floors[0].kind !== 'shop') continue;
  heroBays(spec, 0).forEach((f) => {
    if (f.kind !== 'street') return;
    const sb = slice?.(spec.id, f.face) ?? null;
    for (let i = 0; i + 1 < f.piers.length; i++) {
      const [ax, az] = f.piers[i], [bx, bz] = f.piers[i + 1];
      const x = (ax + bx) / 2 + f.normal[0] * 1.2, z = (az + bz) / 2 + f.normal[1] * 1.2;
      out.push({ id: `${spec.id}:${f.face}:${i}`, x: +x.toFixed(2), z: +z.toFixed(2), yaw: +Math.atan2(-f.normal[0], -f.normal[1]).toFixed(3), hero: spec.id, face: f.face, bay: i, unit: sb?.[i]?.unit ?? null, door: !!sb?.[i]?.door });
    }
  });
}
fs.writeFileSync(path.join(ROOT, 'content/exteriors/shop_bays.json'), JSON.stringify({ _doc: 'Hero shop bays for sim.setShopBays (tools/exteriors/shopBays.ts). x/z: sidewalk point 1.2 m out from the bay centre; yaw: facing the glass (atan2(dx, dz) convention of the facade normal, reversed).', bays: out }, null, 1));
console.log(`shop bays: ${out.length} → content/exteriors/shop_bays.json`);
