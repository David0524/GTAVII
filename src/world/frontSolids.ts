/**
 * What exteriors' fronts add to the ground one walks on: steps before a front, an arcade under a house, a booth on a lot. A front is drawn
 * only; physics knows the plain shell (heroCut). Each entry belongs to a front by its id (HERO_BUILDINGS) and counts only while that front is in
 * the build, so nothing invisible stands in the street. Measures from the owners' notes (docs/exteriors/HERALD_MERGE.md; Garment, 25 Dec).
 */
export interface Box { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw: number; pitch: number }
export interface Post { x: number; y: number; z: number; r: number; h: number }
type Ground = (x: number, z: number) => number;
interface Solids { boxes?(g: Ground): Box[]; posts?(g: Ground): Post[]; /** x0, x1, z0, z1: the shell's walls wholly inside no longer stop anyone */ open?: [number, number, number, number][] }

const block = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Box => ({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: Math.abs(x1 - x0) / 2, hy: (y1 - y0) / 2, hz: Math.abs(z1 - z0) / 2, yaw: 0, pitch: 0 });
/** a slope over z0..z1 from its foot (x0, y0) up to its top (x1, y1), x1 < x0; `thick` measured down from the surface */
function slope(x0: number, y0: number, x1: number, y1: number, z0: number, z1: number, thick = 1): Box {
  const run = x0 - x1, rise = y1 - y0, a = Math.atan2(rise, run), h = thick / 2; // yaw 90°: forward is -x, and a positive pitch lifts it
  return { x: (x0 + x1) / 2 - Math.sin(a) * h, y: (y0 + y1) / 2 - Math.cos(a) * h, z: (z0 + z1) / 2, hx: Math.abs(z1 - z0) / 2, hy: h, hz: Math.hypot(run, rise) / 2, yaw: Math.PI / 2, pitch: a };
}

/** 1411 Broadway's arcade: the walk under the tower, x from the glass to the street line */
const A = { glass: -529.65, line: -525.15, z0: -1362.37, z1: -1329.25, ceil: 7.7, top: 12 };

export const FRONT_SOLIDS: Record<string, Solids> = {
  // the General Post Office's flight of steps, its portico floor, the blocks at both ends and the colonnade
  post_front: {
    boxes: () => [slope(-899.05, -2.7, -908.35, 2.89, -786.8, -699.7), block(-912.85, -908.35, -3.6, 2.89, -786.8, -699.7),
      ...([[-699.7, -697.1], [-788.9, -786.8]] as const).flatMap(([a, b]) => [block(-909.25, -904, -3.6, 2.89, a, b), block(-904, -898.75, -3.6, 0.54, a, b)])],
    posts: () => Array.from({ length: 20 }, (_, i) => ({ x: -909.25, y: 2.89, z: -701.88 - i * 4.355, r: 0.75, h: 15 })),
  },
  bw1411_plaza: {
    open: [[A.line - 0.4, A.line + 0.4, A.z0 - 0.4, A.z1 + 0.4]],
    boxes: (g) => { const y = Math.min(g(A.line, A.z0), g(A.line, A.z1)) - 1, f = Math.max(g(A.line, A.z0), g(A.line, A.z1)), top = f + A.top;
      return [block(A.glass - 0.3, A.glass, y, top, A.z0, A.z1), block(A.glass, A.line, f + A.ceil, top, A.z0, A.z1), // the glass, and the house over the walk
        block(A.glass, A.line, y, top, A.z0 - 0.3, A.z0), block(A.glass, A.line, y, top, A.z1, A.z1 + 0.3), // both ends
        ...[-1329.65, -1334.77, -1340.29, -1345.81, -1351.33, -1356.85, -1361.97].map((z) => block(-526.03, -525.2, y, f + A.ceil, z - 0.4, z + 0.4))]; },
    posts: (g) => [[-518.6, -1356.5], [-518.9, -1364]].map(([x, z]) => ({ x, y: g(x, z), z, r: 0.2, h: 12 })),
  },
  // the lot on W 37th: the attendant's booth, the pipe rail
  garment_lot761: { boxes: (g) => { const y = g(-1096.2, -1159.2); return [block(-1097.1, -1095.4, y - 0.3, y + 2.65, -1160.3, -1158.2), block(-1110.6, -1105.6, y - 0.3, y + 1.15, -1159.15, -1159.05), block(-1100, -1097.1, y - 0.3, y + 1.15, -1159.15, -1159.05)]; } },
};

/** Two Penn Plaza's forecourt on Seventh (exteriors 2, docs/exteriors/raised_ground.json): a platform 0.9 m over the sidewalk, three flights of 3 + 3 steps with
 *  a landing, planters between. A slope over each three steps carries the feet. Heights are over the sidewalk at the same z, so it is made in slices.
 *  `live` turns drawing (herald/pennPlaza.ts PLAZA_LIVE), physics and the ground people are put on over together. */
export const FORECOURT = { live: false, sidewalkX: -625.4, back: -644.75, edge: -632.06, front: -626.6, z: [-798.8, -687.8], up: 0.9, half: 0.45, tread: 0.36, landing: [-630.98, -627.68], planter: -629.33, low: 1.02, high: 1.72,
  flights: [[-718.3, -702.3], [-752.3, -734.3], [-784.3, -768.3]] };
function forecourt(g: Ground): Box[] {
  const F = FORECOURT, out: Box[] = [], walk = (z: number) => g(F.sidewalkX, z) + 0.15;
  const over = (z0: number, z1: number, make: (a: number, b: number, y: number) => void) => { const n = Math.ceil((z1 - z0) / 4), d = (z1 - z0) / n; for (let i = 0; i < n; i++) make(z0 + i * d, z0 + (i + 1) * d, walk(z0 + (i + 0.5) * d)); };
  over(F.z[0], F.z[1], (a, b, y) => out.push(block(F.back, F.edge, y - 1.5, y + F.up, a, b)));
  const t = F.tread; for (const [z0, z1] of F.flights) over(z0, z1, (a, b, y) => out.push(
    slope(F.front + t, y, F.landing[1] + t, y + F.half, a, b), block(F.landing[0] + t, F.landing[1] + t, y - 1, y + F.half, a, b), slope(F.landing[0] + t, y + F.half, F.edge + t, y + F.up, a, b), block(F.edge, F.edge + t, y - 1, y + F.up, a, b)));
  const ends = [F.z[0], ...[...F.flights].reverse().flat(), F.z[1]]; for (let i = 0; i < ends.length; i += 2) over(ends[i], ends[i + 1], (a, b, y) => out.push(block(F.planter, F.front, y - 1, y + F.low, a, b), block(F.edge - 0.4, F.planter, y - 1, y + F.high, a, b)));
  return out;
}
/** the raised ground of a front here, or null: people, things and shadows are put down by a ray from just over the terrain, which begins inside a platform */
export function raisedAt(x: number, z: number, g: Ground): number | null {
  const F = FORECOURT; if (!F.live || x < F.back || x > F.front + F.tread || z < F.z[0] || z > F.z[1]) return null;
  const y = g(F.sidewalkX, z) + 0.15; if (x <= F.edge) return y + F.up; if (!F.flights.some(([a, b]) => z >= a && z <= b)) return null; // (a planter: nobody stands there)
  const up = (from: number) => Math.min(1, Math.max(0, (from + F.tread - x) / (3 * F.tread))) * F.half; return y + up(F.front) + up(F.landing[0]);
}

const present = (has: (id: string) => boolean) => Object.entries(FRONT_SOLIDS).filter(([id]) => has(id)).map(([, s]) => s);
export const frontBoxes = (has: (id: string) => boolean, g: Ground): Box[] => [...present(has).flatMap((s) => s.boxes?.(g) ?? []), ...(FORECOURT.live ? forecourt(g) : [])];
export const frontPosts = (has: (id: string) => boolean, g: Ground): Post[] => present(has).flatMap((s) => s.posts?.(g) ?? []);
export const frontOpen = (has: (id: string) => boolean): [number, number, number, number][] => present(has).flatMap((s) => s.open ?? []);

/** the shell physics stands on, without the walls that lie wholly inside an open rectangle (ox, oz: the chunk's center) */
export function openShell(position: Float32Array, index: Uint32Array, open: readonly [number, number, number, number][], ox: number, oz: number): Uint32Array {
  if (!open.length) return index;
  const keep: number[] = [], inR = (v: number, r: readonly number[]) => { const x = position[v * 3] + ox, z = position[v * 3 + 2] + oz; return x > r[0] && x < r[1] && z > r[2] && z < r[3]; };
  for (let t = 0; t < index.length; t += 3) if (!open.some((r) => inR(index[t], r) && inR(index[t + 1], r) && inR(index[t + 2], r))) keep.push(index[t], index[t + 1], index[t + 2]);
  return keep.length === index.length ? index : new Uint32Array(keep);
}
