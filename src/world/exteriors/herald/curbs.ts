/** Trash cans, bags, cartons and papers at the curb, drawn as part of the nearest front: its materials are merged with every other front's, so the
 *  whole area's curbs cost a draw or two (as groups of their own, up to four draws for every 100 m cell in range). They go when the front turns to
 *  its far version. */
import type { BuildingSpec, FacadeTools } from '../facade';
import type { Kit } from '../kit';
import { buildPlacedProps } from '../props';
import { AREA_CLUTTER } from './clutter';

type Item = [string, number, number, number];
/** the corner by the Garden's 33rd St doors: a newsstand, cans that overflow after a show, a vendor's crates */
const NORTH = Math.PI, GARDEN_CORNER: Item[] = [['newsstand', -752.5, -813.5, NORTH], ['trashcan', -804.5, -813.2, 0.4], ['bags', -805.6, -813.4, 1.9], ['trashcan', -773, -813.6, 2.2], ['bundles', -755.4, -813.2, NORTH],
  ['crates', -768.4, -814.2, 2.9], ['cartons', -767.2, -814, 3.3], ['bags', -772, -813.9, 5.1]];

export function withCurbs(fronts: Record<string, BuildingSpec>, groups: Record<string, string[]>) {
  const by = new Map<string, Item[]>(), far = (b: BuildingSpec['bbox'], x: number, z: number) => Math.hypot(Math.max(b[0] - x, 0, x - b[1]), Math.max(b[2] - z, 0, z - b[3]));
  for (const it of [...AREA_CLUTTER, ...GARDEN_CORNER]) {
    let best = '', d = 25; for (const [g, ids] of Object.entries(groups)) for (const id of ids) { const q = far(fronts[id].bbox, it[1], it[2]); if (q < d) { d = q; best = g; } }
    if (best) by.set(best, [...(by.get(best) ?? []), it]);
  }
  const AREA_BUILDINGS = { ...fronts }, AREA_GROUPS = { ...groups };
  for (const [g, items] of by) {
    const id = `${g}_curb`, own = fronts[groups[g][0]], xs = items.map((q) => q[1]), zs = items.map((q) => q[2]), seat: BuildingSpec['seat'] = own.seat ?? own.roof ?? own.faces.flatMap((f) => [f.a, f.b]);
    const y = (t: FacadeTools, oy: number, x: number, z: number) => { const q = t.groundAt(x, z); return q === null ? oy : q + 0.15; };
    AREA_BUILDINGS[id] = { ...own, id, bbox: [Math.min(...xs) - 1, Math.max(...xs) + 1, Math.min(...zs) - 1, Math.max(...zs) + 1], collapse: 'faces', seat, lift: undefined, mass: undefined, roof: undefined, lots: undefined, piers: undefined, enamels: undefined, ownSigns: undefined,
      floors: [{ kind: 'single', h: 0.12 }], cornice: { h: 0, proj: 0 }, roofH: 1, faces: [], tint: undefined,
      build: (k: Kit, oy, lod, t) => { if (lod < 2) buildPlacedProps(items.map(([kind, x, z, yaw], i) => ({ id: kind, x, y: y(t, oy, x, z), z, yaw, seed: i })) as Parameters<typeof buildPlacedProps>[0], lod, k); },
      proxy: (k: Kit, oy, t) => { for (const [kind, x, z] of items) { const h = kind === 'newsstand' ? 2.3 : 0.6, r = kind === 'newsstand' ? 1.2 : 0.25; k.f = { ox: x, oy: y(t, oy, x, z), oz: z, tx: 1, tz: 0, nx: 0, nz: 1 }; k.box('shadow', -r, r, 0, h, -r, r, ['bottom']); } } };
    AREA_GROUPS[g] = [...groups[g], id];
  }
  return { AREA_BUILDINGS, AREA_GROUPS };
}
