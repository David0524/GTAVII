/**
 * Building shell to leave out because a story room runs through it (baked by tools/interiors/bakeCuts.ts). The chunk builder
 * asks per wall edge, as it does for doors and windows, and removes the stretch from the mesh and the collider alike. There
 * is nothing to put in a hole between two buildings: the room's own walls close it. One that shows from a yard gets a cover quad.
 */
export interface CutsFile { v: 1; /** building id -> [x0, z0, x1, z1, y0, y1, unit] in world metres, along one edge of its ring; unit: the room, where the hole can be
   *  seen from outdoors and needs a cover until that room streams in ('' between two buildings) */ b: Record<string, [number, number, number, number, number, number, string][]>;
  /** building id -> holes in its flat roof, x and z in turn in world metres: where a stair of a story room comes up through it */ r?: Record<string, number[][]> }
let cuts: CutsFile['b'] = {}, roofs: NonNullable<CutsFile['r']> = {}, loading: Promise<void> | null = null;
export const loadWallCuts = (url: string): Promise<void> => (loading ??= fetch(url).then((r) => (r.ok ? r.json() : null)).then((f: CutsFile | null) => { cuts = f?.b ?? {}; roofs = f?.r ?? {}; }).catch(() => undefined));
/** Test hook: install a table directly. */
export const setWallCuts = (f: CutsFile) => { cuts = f.b; roofs = f.r ?? {}; };
/** the holes in the roof of building `id` */
export const roofCuts = (id: number): readonly number[][] => roofs[id] ?? [];
/** Spans to remove along the edge (x0,z0)->(x1,z1) of building `id`: s in metres from the first point, y absolute. */
export function wallCuts(id: number, x0: number, z0: number, x1: number, z1: number): { s0: number; s1: number; y0: number; y1: number; kind: 'through'; unit: string }[] {
  const list = cuts[id]; if (!list) return [];
  const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz), out: ReturnType<typeof wallCuts> = []; if (L < 0.1) return out;
  for (const [ax, az, bx, bz, y0, y1, unit] of list) {
    const off = (x: number, z: number) => Math.abs((x - x0) * dz - (z - z0) * dx) / L, at = (x: number, z: number) => ((x - x0) * dx + (z - z0) * dz) / L;
    if (off(ax, az) > 0.05 || off(bx, bz) > 0.05) continue;
    const s0 = Math.max(0, Math.min(at(ax, az), at(bx, bz))), s1 = Math.min(L, Math.max(at(ax, az), at(bx, bz)));
    if (s1 - s0 > 0.1) out.push({ s0, s1, y0, y1, kind: 'through', unit });
  }
  return out;
}
