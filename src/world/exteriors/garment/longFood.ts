/**
 * Where food's scanned pieces lie in the four windows of 541 to 547 Ninth (longRow.ts), in world meters, for the food chat: `longRowFood()` once the terrain is loaded.
 * yaw 0: the customer stands at +z; `tilt`: the slab rises away from the customer by this much (radians), about the piece's own middle.
 * Set LONG_SCANS true together with the pieces: the front then draws only a flat patch of the right color under each, which is all one needs from beyond 22 m.
 */
import { heightAt } from '../../../shared/terrain';
import { heroBaseY } from '../../heroBase';
import type { BuildingSpec, FaceSpec } from '../facade';
export const LONG_SCANS = false;
export interface LongPiece { piece: 'market_fish' | 'market_cuts' | 'market_links' | 'market_loaves'; x: number; y: number; z: number; yaw: number; tilt: number }
/** the same in the front's own frame: s along the avenue from the south, y over the shop's floor, d behind the wall line */
export interface LongSpot { shop: 0 | 1 | 2; piece: LongPiece['piece']; s: number; y: number; d: number; tilt: number; w: number; deep: number }
const row = (a: number, b: number, w: number) => { const n = Math.floor((b - a) / w), m = (a + b - n * w) / 2; return Array.from({ length: n }, (_, i) => m + (i + 0.5) * w); };
/** the window's parts beside the door, as longRow.ts cuts them */
export function longSpots(parts: [number, number][][]): LongSpot[] {
  const out: LongSpot[] = [];
  for (const [a, b] of parts[0]) for (const s of row(a, b, 0.5)) for (const q of [0.22, 0.6]) out.push({ shop: 0, piece: 'market_fish', s, y: 1.04 + 0.52 * q + 0.012, d: -0.39 - 0.99 * q, tilt: Math.atan2(0.52, 0.99), w: 0.48, deep: 0.4 });
  for (const [a, b] of parts[1]) if (b - a > 1.5) { for (const s of row(a, b, 0.5)) for (const q of [0.27, 0.77]) out.push({ shop: 1, piece: 'market_cuts', s, y: 1.02 + 0.36 * q + 0.012, d: -0.39 - 0.73 * q, tilt: Math.atan2(0.36, 0.73), w: 0.48, deep: 0.4 }); for (const s of row(a + 0.02, b - 0.02, 1.01)) out.push({ shop: 1, piece: 'market_links', s, y: 2.26, d: -1.02, tilt: 0, w: 1, deep: 0.06 }); }
  for (const [a, b] of parts[2]) for (let i = 0; i < 3; i++) for (const s of row(a, b, 1.02 - i * 0.04)) out.push({ shop: 2, piece: 'market_loaves', s, y: 1.02 + i * 0.27, d: -0.41 - i * 0.3 - 0.15, tilt: 0, w: 1, deep: 0.3 });
  return out;
}
export function longFood(of: BuildingSpec, f: FaceSpec, parts: [number, number][][], bays: [number, number][]): LongPiece[] {
  const L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), t = [(f.b[0] - f.a[0]) / L, (f.b[1] - f.a[1]) / L], n = [-t[1], t[0]], oy = heroBaseY(of), at = (s: number, d: number) => [f.a[0] + t[0] * s + n[0] * d, f.a[1] + t[1] * s + n[1] * d] as const, H = of.floors[0].h;
  // a shop whose sidewalk lies more than 0.4 m off the building's base stands on its own ground (facade.ts baySeat)
  const lift = bays.map(([a, b]) => { const m = (a + b) / 2, p = at(m, 0.15), q = heightAt(p[0], p[1]) + 0.15 - oy; return Math.abs(q) > 0.4 && Math.abs(q) < 2 ? Math.min(q, Math.max(0, H - 4.1)) : 0; });
  return longSpots(parts).map((q) => { const [x, z] = at(q.s, q.d); return { piece: q.piece, x: +x.toFixed(3), y: +(oy + lift[q.shop] + q.y).toFixed(3), z: +z.toFixed(3), yaw: +Math.atan2(n[0], n[1]).toFixed(4), tilt: +q.tilt.toFixed(4) }; });
}
