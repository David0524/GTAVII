/**
 * The ground a film needs on the street (oversight, 31 Dec: the hot dog cart stood in the opening film's set, its umbrella in Mayhew's shots, its steam over
 * Teddy's close-up). Every film names it by itself, from its own layout: round the lens, round everybody who plays, and the lines between them, for all of its
 * shots and branches at once. Carts, stands, their sellers and lines, and street steam are away from it from before the first picture until the film is over,
 * and come back when the player does not look (sim/vendors.ts, render/Steam.ts, engine/vendorCarts.ts). Pure: tests/filmGround.test.ts goes over all films.
 */
import type { Cutscene } from '../cinematics/schema';
export interface FilmGround { discs: { x: number; z: number; r: number }[]; lines: { ax: number; az: number; bx: number; bz: number; half: number }[] }
/** m round the lens: what stands nearer fills the picture; round somebody who plays; to each side of a line of sight (an umbrella reaches 1 m past its cart);
 *  and how high over the walk a line may pass a cart unhindered (its umbrella's top, the smoke over it) */
const LENS = 4.5, CAST = 3.5, HALF = 2.5, OVER = 3.6;
type V3 = readonly [number, number, number];
type Mark = { x: number; y?: number; z: number };
/** every actor's marks in a shot (a track is a list of them, or carries one) */
export const keysOf = (s: { actors?: unknown }): Mark[][] => Object.values((s.actors ?? {}) as Record<string, Mark[] | { keys?: Mark[] }>).map((a) => (Array.isArray(a) ? a : a.keys ?? []));
export function filmGround(scene: Pick<Cutscene, 'shots'>, groundAt: (x: number, z: number) => number): FilmGround {
  const discs = new Map<string, { x: number; z: number; r: number }>(), lines = new Map<string, FilmGround['lines'][number]>();
  const disc = (x: number, z: number, r: number) => { discs.set(`${Math.round(x)},${Math.round(z)},${r}`, { x, z, r }); };
  /** over the walk there: null for another floor, or a room under the street */
  const over = (p: V3) => { const h = p[1] - groundAt(p[0], p[2]); return h > -1.2 ? h : null; };
  for (const s of scene.shots) {
    if (s.screen) continue; // the film within the film
    const lens: { p: V3; at: V3 }[] = [], cast: V3[] = [], keys = s.camera?.keys ?? [];
    keys.forEach((k, i) => { if (Math.hypot(...k.pos) < 1e-6) return; const n = keys[i + 1], far = n ? Math.hypot(n.pos[0] - k.pos[0], n.pos[2] - k.pos[2]) : 0, steps = Math.max(1, Math.min(40, Math.ceil(far / 2))); // (a crane down from the roofs, a dolly along the walk: every two meters of it)
      for (let q = 0; q < steps; q++) { const t = n ? q / steps : 0, mix = (a: V3, b: V3): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; lens.push({ p: n ? mix(k.pos as V3, n.pos as V3) : k.pos as V3, at: n ? mix(k.look as V3, n.look as V3) : k.look as V3 }); } });
    for (const keys of keysOf(s)) keys.forEach((k, i) => { const n = keys[i + 1], far = n ? Math.hypot(n.x - k.x, n.z - k.z) : 0, steps = Math.max(1, Math.min(60, Math.ceil(far / 2)));
      for (let q = 0; q < steps; q++) { const t = n ? q / steps : 0, x = k.x + ((n?.x ?? k.x) - k.x) * t, z = k.z + ((n?.z ?? k.z) - k.z) * t; cast.push([x, k.y ?? groundAt(x, z), z]); } });
    for (const c of cast) { const h = over(c); if (h !== null && h < 2) disc(c[0], c[2], CAST); }
    for (const { p, at } of lens) {
      const h = over(p); if (h === null) continue; if (h < OVER) disc(p[0], p[2], LENS);
      const D = Math.hypot(at[0] - p[0], at[1] - p[1], at[2] - p[2]) || 1, k = Math.min(1, 12 / D), ahead: V3 = [p[0] + (at[0] - p[0]) * k, p[1] + (at[1] - p[1]) * k, p[2] + (at[2] - p[2]) * k];
      for (const to of [ahead, ...cast.filter((c) => Math.hypot(c[0] - p[0], c[2] - p[2]) < 45).map((c): V3 => [c[0], c[1] + 1.5, c[2]])]) {
        const e = over(to); if (e === null || (h >= OVER && e >= OVER)) continue;
        // only where it passes low enough: from a crane that is the last few meters before him
        const t0 = h > OVER ? (h - OVER) / (h - e) : 0, t1 = e > OVER ? (OVER - h) / (e - h) : 1, X = (t: number) => p[0] + (to[0] - p[0]) * t, Z = (t: number) => p[2] + (to[2] - p[2]) * t;
        const l = { ax: X(t0), az: Z(t0), bx: X(t1), bz: Z(t1), half: HALF }; lines.set([l.ax, l.az, l.bx, l.bz].map(Math.round).join(), l);
      }
    }
  }
  return { discs: [...discs.values()], lines: [...lines.values()] };
}
/** is this point on the film's ground (`pad` meters wider)? */
export function onFilmGround(g: FilmGround | null | undefined, x: number, z: number, pad = 0): boolean {
  if (!g) return false;
  for (const d of g.discs) if ((x - d.x) ** 2 + (z - d.z) ** 2 < (d.r + pad) ** 2) return true;
  for (const l of g.lines) { const ux = l.bx - l.ax, uz = l.bz - l.az, L = ux * ux + uz * uz, t = L > 0 ? Math.max(0, Math.min(1, ((x - l.ax) * ux + (z - l.az) * uz) / L)) : 0; if ((x - l.ax - ux * t) ** 2 + (z - l.az - uz * t) ** 2 < (l.half + pad) ** 2) return true; }
  return false;
}
