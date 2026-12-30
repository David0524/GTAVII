/**
 * Times Square's own lamps on the thin island above W 45th Street: a tapering silver pole on a square white foot, two arms like a flat V, long heads with a brownish glass bowl.
 * SEEN by building research 2 in a street photograph of 1973 and one from above of 1974 (TIMES_SQUARE_SIGNS_1972_1976.md, section 4): the shape, and one in the island's middle.
 * GUESSED: 9 m high, arms of 2.3 m, the second post farther south on it, mercury light like the other lamps' of the avenues.
 * A third, in plain gray, stands at the Flatiron's point: building research 1 sees "a slim gray steel pole with two arms like a Y" there in a picture dated 1974 by the web page that shows it
 * (good, not certain). They read from it, to perhaps 30 degrees: just before the low shop at
 * the prow, a step to its east, the arms about east-northeast and west-southwest. The exact spot is GUESSED.
 * They stand in place of the usual single arms there (StreetLights.ts), of which there were three within 25 m.
 */
import type { Kit } from '../exteriors/kit';

type V3 = [number, number, number];
/** `turn`: the arms' direction, 0 along x */
export const SQUARE_LAMPS: readonly SquareLamp[] = [{ id: 'w45_mid', x: -620.8, z: -1856, turn: 0 }, { id: 'w45_south', x: -619.6, z: -1838, turn: 0 }, { id: 'flatiron', x: 0.6, z: -19.2, turn: 0.39, gray: true }];
export type SquareLamp = { id: string; x: number; z: number; turn: number; gray?: boolean };
const ARM = 8.55, REACH = 2.3, RISE = 0.42, FOOT = 0.17;
/** where the usual lamps stay away: x0, x1, z0, z1 */
export const squareLampsOwn = (x: number, z: number) => x > -624 && x < -617 && z > -1866 && z < -1818 || Math.hypot(x - 6.3, z + 21.5) < 4 /* the usual lamp it stands instead of */;
export const squarePosts = () => SQUARE_LAMPS.map((q) => ({ x: q.x, z: q.z, r: 0.33, h: ARM }));
/** the two lamps of each post, `up` above the sidewalk; ax, az away from the post */
export const squareBulbs = () => SQUARE_LAMPS.flatMap((q) => [-1, 1].map((s) => { const ax = Math.cos(q.turn) * s, az = -Math.sin(q.turn) * s; return { x: q.x + ax * (REACH + 0.42), z: q.z + az * (REACH + 0.42), up: ARM + RISE - 0.09, ax, az }; }));

export function squareLamp(k: Kit, q: SquareLamp, ground: (x: number, z: number) => number, near: boolean) {
  const y0 = ground(q.x, q.z), c = Math.cos(q.turn), s = Math.sin(q.turn), at = (a: number, h: number, d = 0): V3 => [q.x + c * a + s * d, y0 + h, q.z - s * a + c * d];
  k.grime = 1; const STEEL: V3 = q.gray ? [0.17, 0.175, 0.17] : [0.36, 0.365, 0.365];
  // the foot: a square block, its edges broken, painted white and scuffed
  const box = (r0: number, h0: number, r1: number, h1: number) => { const ring = (r: number, h: number) => ([[-r, r], [r, r], [r, -r], [-r, -r]] as const).map(([a, d]) => at(a, h, d)), A = ring(r0, h0), B = ring(r1, h1), N: [number, number][] = [[0, 1], [1, 0], [0, -1], [-1, 0]]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, [a, d] = N[i]; k.poly('paint', [A[i], A[j], B[j], B[i]], [c * a + s * d, 0, -s * a + c * d], 1); } return B; };
  k.col = q.gray ? [0.2, 0.2, 0.19] : [0.4, 0.39, 0.36]; box(0.31, -0.08, 0.3, FOOT - 0.03); k.poly('paint', box(0.3, FOOT - 0.03, 0.27, FOOT), [0, 1, 0], 1);
  // the pole: spun aluminum gone dull, a base plate with four bolts under caps, a hand hole's cover
  k.col = STEEL; const n = near ? 14 : 6;
  k.lathe('paint', at(0, FOOT), [0, 1, 0], [[0.19, 0], [0.19, 0.03], [0.13, 0.04], [0.122, 0.12], [0.108, 0.16], [0.1, 1.6], [0.085, 4], [0.068, 6.4], [0.055, ARM - FOOT - 0.12], [0.085, ARM - FOOT - 0.1], [0.085, ARM - FOOT + 0.16], [0.05, ARM - FOOT + 0.21], [0, ARM - FOOT + 0.23]], n, [false, false]);
  if (near) {
    for (const [a, d] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.lathe('paint', at(a * 0.135, FOOT + 0.02, d * 0.135), [0, 1, 0], [[0.028, 0], [0.026, 0.05], [0, 0.065]], 6, [false, false]);
    k.col = [0.28, 0.285, 0.285]; k.bar('paint', at(0, FOOT + 0.42, 0.095), at(0, FOOT + 0.62, 0.093), 0.034);
  }
  for (const e of [-1, 1]) {
    const L = Math.hypot(REACH, RISE), dir: V3 = [(c * e * REACH) / L, RISE / L, (-s * e * REACH) / L];
    k.col = STEEL; k.lathe('paint', at(e * 0.05, ARM), dir, [[0.042, 0], [0.034, L * 0.5], [0.028, L]], near ? 9 : 4, [false, false]);
    // the head: a long shell, flat below, blunt behind and rounded in front
    const m = near ? 14 : 6, y = ARM + RISE, O = REACH - 0.08, W = (t: number) => 0.055 + 0.115 * Math.sin(Math.PI * Math.min(1, 0.12 + 0.72 * t)) * (t > 0.9 ? Math.sqrt(Math.max(0, 1 - ((t - 0.9) / 0.1) ** 2)) * 0.8 + 0.2 : 1);
    k.skin('paint', (u, v) => { const a = u * Math.PI * 2, r = W(v), up = Math.sin(a); return at(e * (O + v * 0.86), y + up * (up > 0 ? r * 0.72 : r * 0.28), Math.cos(a) * r * e); }, m, near ? 10 : 4);
    // the bowl under its front half, brown with years
    k.col = [0.92, 0.72, 0.46]; k.skin('globe', (u, v) => { const a = u * Math.PI * 2, r = Math.cos((v * Math.PI) / 2); return at(e * (O + 0.5 + Math.cos(a) * 0.245 * r), y - 0.03 - Math.sin((v * Math.PI) / 2) * 0.12, -Math.sin(a) * 0.125 * r * e); }, near ? 16 : 7, near ? 5 : 2);
  }
  k.resetState();
}
