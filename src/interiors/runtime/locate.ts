/**
 * Where is the player? Pure helpers (no THREE) behind Interiors.inside() and the streaming priority, so they can be tested
 * against real builds (tests/interiorsHome.test.ts).
 *
 * Bug (gameplay, 10 Dec): at Teddy's 9th-floor bed in the Corwin, inside() returned null after a sleep, and later the
 * ground-floor laundromat of the same building. Two causes: (1) streaming ranked units only by the flat distance from the
 * player to their street door, so the seven ground-floor shops of the Corwin's own building (and the block's other doors)
 * could take the live slots while the hero the player is standing in was not reloaded; (2) inside() returned the first
 * containing cell in map order, with no notion of which unit's floors contain the player.
 */
import type { UnitRec } from '../indexFormat';

export interface Frame { ox: number; oy: number; oz: number; ux: number; uz: number; nx: number; nz: number }
/** World point into an interior's local frame (x along the frontage, y up from the unit's floor, z inward). */
export function toLocal(f: Frame, X: number, Y: number, Z: number): [number, number, number] {
  const dx = X - f.ox, dz = Z - f.oz, det = f.ux * f.nz - f.nx * f.uz;
  return [(dx * f.nz - dz * f.nx) / det, Y - f.oy, (f.ux * dz - f.uz * dx) / det];
}
const MULTI_FLOOR = new Set(['hero', 'tenement', 'apartment_lobby', 'sro', 'office_lobby', 'hotel_lobby', 'loft', 'church', 'union_hall']);
/**
 * The vertical range (world y) a unit can contain the player in: single-storey units (shops, bars, diners) only their own
 * storey (plus a cellar); halls, lobbies, walk-ups and heroes the whole building (plus basements and the roof).
 */
export function floorRange(u: Pick<UnitRec, 'kind' | 'y'>, b: { fh: number; top: number }): [number, number] {
  return MULTI_FLOOR.has(u.kind) ? [u.y - 12, Math.max(b.top, u.y + b.fh) + 4] : [u.y - 9, u.y + Math.max(b.fh, 4) + 3.5];   // a cellar below; one storey plus a stair or mezzanine up (a basement gym's stair to the street)
}
/** Footprint test from the index alone (before the interior is built): heroes reach past their frontage rectangle. */
export function inFootprint(u: Pick<UnitRec, 'kind' | 'ox' | 'oz' | 'ux' | 'uz' | 'nx' | 'nz' | 'w' | 'd' | 'y'>, X: number, Z: number): boolean {
  // inline toLocal: no frame object or tuple per call (perf 10 Dec: streamRank ran per unit per frame, 40 MB churn)
  const dx = X - u.ox, dz = Z - u.oz, det = u.ux * u.nz - u.nx * u.uz, x = (dx * u.nz - dz * u.nx) / det, z = (u.ux * dz - u.uz * dx) / det;
  const m = u.kind === 'hero' ? 12 : 0.3;
  return x >= -m && x <= u.w + m && z >= -0.5 && z <= u.d + m;
}
/**
 * Streaming rank (lower first): the distance to the street door, but the unit the player is standing in (footprint and
 * floor range) first of all, and units whose floors cannot contain the player (the ground-floor shops while the player is
 * up on 9) pushed out of range so they never take a live slot from the building the player is in.
 */
export function streamRank(u: UnitRec, b: { fh: number; top: number }, p: { x: number; y: number; z: number }, doorDist: number): number {
  // floorRange inlined (no tuple per call)
  const multi = MULTI_FLOOR.has(u.kind), y0 = multi ? u.y - 12 : u.y - 9, y1 = multi ? Math.max(b.top, u.y + b.fh) + 4 : u.y + Math.max(b.fh, 4) + 3.5, inY = p.y >= y0 && p.y <= y1;
  if (inY && inFootprint(u, p.x, p.z)) return -1;
  return inY ? doorDist : doorDist + 100;
}
export interface CellLike { name: string; box: number[]; variant?: unknown; unit?: string }
/**
 * Pick the cell containing a local point: never a variant (it duplicates its parent's volume), and when cells or
 * interiors overlap, the one whose floor is highest at or below the point, then the smallest box (the most specific).
 * Returns a score for comparing candidates across interiors (lower is better) or null.
 */
export function pickCell(cells: CellLike[], p: [number, number, number]): { cell: CellLike; score: number } | null {
  let best: { cell: CellLike; score: number } | null = null;
  for (const c of cells) {
    if (c.variant) continue;
    const b = c.box;
    if (!(p[0] >= b[0] && p[0] <= b[3] && p[1] >= b[1] - 0.2 && p[1] <= b[4] && p[2] >= b[2] && p[2] <= b[5])) continue;
    const vol = (b[3] - b[0]) * (b[4] - b[1]) * (b[5] - b[2]);
    const score = (p[1] - b[1]) * 1000 + vol;   // floor nearest below the point first, then the smallest volume
    if (!best || score < best.score) best = { cell: c, score };
  }
  return best;
}
