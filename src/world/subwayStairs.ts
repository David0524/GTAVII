/**
 * Every subway stair that is a hole in the ground: its prop, and one well (STAIR's 1.7 x 4.6 m) in the ground, the base under it, the colliders and the city data. Exteriors
 * lists the 23rd St ones (SLICE_SUBWAYS) and those under a thin roof (COVERED_SUBWAYS, on their branch since 416ec6c19; until it is joined the place stands here, drawn as a plain stair).
 */
import * as props from './exteriors/props';

export type Stair = readonly [prop: string, x: number, z: number, yaw: number];
const P = props as unknown as Record<string, unknown>, covered = (P.COVERED_SUBWAYS as [number, number, number][] | undefined) ?? [[-311.3, -757.6, 0]], roofed = 'subwaycovered' in props.PROP_BUILDERS;
export const STAIRS: readonly Stair[] = [...props.SLICE_SUBWAYS.map(([x, z, yaw]): Stair => ['subway', x, z, yaw]), ...covered.map(([x, z, yaw]): Stair => [roofed ? 'subwaycovered' : 'subway', x, z, yaw])];
/** the roof's posts from the stair's middle: across, along; half width and height */
export const ROOF_POSTS = { at: [-1.02, 1.02].flatMap((x) => [-2.35, 0.125, 2.6].map((z) => [x, z] as const)), hw: 0.035, h: 2.52 };
export const hasRoof = (s: Stair) => s[0] === 'subwaycovered';
/** meters to the nearest stair with its railing, 0 inside (exteriors' stairClearance for all of them) */
export function stairDistance(x: number, z: number): number {
  let best = Infinity;
  for (const [, sx, sz, yaw] of STAIRS) { const c = Math.cos(yaw), s = Math.sin(yaw), dx = x - sx, dz = z - sz; best = Math.min(best, Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - 0.9), Math.max(0, Math.abs(dx * s + dz * c) - 2.35))); }
  return best;
}
