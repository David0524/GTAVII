/**
 * What lies in the street, per chunk (streets, 2026-12-24). Pure data, runs in the chunk worker, no three.js.
 *   curb    real curbstones along every raised edge: a 17 cm top, a worn nose, a 15 cm face, one stone about 1.8 m long
 *   decals  flat things on the ground, one mesh: covers, catch basins, valve caps, patches, cable cuts, tar seams, potholes, oil;
 *           on the sidewalk cellar doors, vault lights, subway gratings, coal chutes, stains at doors
 * Placement is by street and seeded by position, so a chunk's neighbor agrees with it. Nothing here collides or stands up: covers
 * and doors are flush. Places taken by furniture, trees and stairs come in through `avoid`.
 */
import { SHEDS, shedPosts } from './sidewalkShed';
import { runs } from './siteFence';
import type { ChunkData, BuildingRec } from '../../shared/chunkFormat';
import { GroundKind, Style } from '../../shared/chunkFormat';
import type { HeightFn, MeshArrays } from '../meshBuilder';
import type { Span } from '../openings';
import { KEEP, PLACES } from './places';
import { FREIGHT } from './freightDoors';
import { FIELDS } from './roadFields';
import { islandDistance } from './islands';

export interface DressStreet { n?: string; w: number; p: number[]; g?: number; /** open asphalt, no street of its own */ field?: boolean }
export interface Avoid { x: number; z: number; r: number }
/** things that stain the sidewalk round them */
export interface Mark { x: number; z: number; kind: 'hydrant' | 'busstop' | 'bags' | 'trashcan' }
/** decal: x picture (LAYER), y the picture's turn (radians), z metalness, w surface: 0 as drawn, 1 stony (asphalt grain is laid over it), 2 to 3 the same with concrete's */
export interface DecalArrays { position: Float32Array; normal: Float32Array; uv: Float32Array; color: Float32Array; decal: Float32Array; index: Uint32Array }
export interface Dressing { curb: MeshArrays; decals: DecalArrays; counts: Record<string, number>; /** the manhole covers, x, z pairs in world meters (streets/covers.ts) */ covers: Float32Array }
/** cover pictures, in the order of tools/streets/coverArt.py */
export const LAYER = { waffle: 0, vented: 1, grating: 2, plate: 3, vault: 4, basin: 5, cap: 6, patch: 7, tar: 8, pothole: 9, stain: 10, chute: 11, soot: 12, drips: 13, gum: 14, patchWorn: 15, patchSawn: 16, scraps: 17, leaves: 18, tire: 19, drift: 20, cloth: 21, handbills: 22, laneOil: 23, laneWheel: 24, bead: 25, collar: 26 } as const;
export const COVER_LAYERS = ['0_cover_waffle', '1_cover_vented', '2_grating', '3_plate', '4_vault_light', '5_basin', '6_cap', '7_patch', '8_tar', '9_pothole', '10_stain', '11_chute', '12_soot', '13_drips', '14_gum', '15_patch_worn', '16_patch_sawn', '17_scraps', '18_leaves', '19_tire', '20_drift', '21_cloth', '22_handbills', '23_lane_oil', '24_lane_wheel', '25_tar_bead', '26_collar'];
/** facade.x of the curbstones in the ground material: y meters along its stone plus ten times a random number, z meters round the profile from the back of the top, w the stone's own number, over 0.95 a cement repair, < 0 steel-nosed */
export const CURB_STONE = 11;
export const CURB_TOP = 0.17;
const WALK = 0.15, LIFT = 0.006;

type V2 = [number, number];
type RGB = [number, number, number];
const hash = (a: number, b: number, k = 0) => { let h = Math.imul(Math.round(a * 20) ^ Math.imul(Math.round(b * 20) + k * 7919, 0x27d4eb2d), 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
const strHash = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h >>> 0; };
/** a small seeded sequence */
const seq = (seed: number) => { let r = seed >>> 0; return () => { r = (r + 0x6d2b79f5) >>> 0; let t = r; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const inRing = (x: number, z: number, r: ArrayLike<number>) => { let s = false; for (let i = 0, n = r.length / 2, j = n - 1; i < n; j = i++) { const zi = r[2 * i + 1], zj = r[2 * j + 1]; if (zi > z !== zj > z && x < ((r[2 * j] - r[2 * i]) * (z - zi)) / (zj - zi) + r[2 * i]) s = !s; } return s; };

/** Height of the drawn ground at a point (chunk-local), roadway or sidewalk. The mesh is flat between points up to 10 m apart and leaves the
 *  terrain function by 3 to 12 mm, more than these pieces are thick. */
export function groundSurface(g: MeshArrays): (x: number, z: number, walk: boolean) => number | undefined {
  const C = 5, cells = new Map<number, number[]>(), P = g.position, I = g.index, F = g.facade!, N = g.normal, id = (i: number, j: number) => (i + 512) * 1024 + j + 512;
  for (let k = 0; k < I.length; k += 3) { const v = I[k], kind = F[v * 4]; if (kind > 4.5 || kind === 3 || N[v * 3 + 1] < 0.5) continue; const a = v * 3, b = I[k + 1] * 3, c = I[k + 2] * 3; for (let i = Math.floor(Math.min(P[a], P[b], P[c]) / C); i <= Math.floor(Math.max(P[a], P[b], P[c]) / C); i++) for (let j = Math.floor(Math.min(P[a + 2], P[b + 2], P[c + 2]) / C); j <= Math.floor(Math.max(P[a + 2], P[b + 2], P[c + 2]) / C); j++) { const q = id(i, j), l = cells.get(q); if (l) l.push(k); else cells.set(q, [k]); } }
  return (x, z, walk) => {
    let best: number | undefined;
    for (const k of cells.get(id(Math.floor(x / C), Math.floor(z / C))) ?? []) {
      const a = I[k] * 3, b = I[k + 1] * 3, c = I[k + 2] * 3; if ((F[I[k] * 4] > 0.5) !== walk) continue;
      const ux = P[b] - P[a], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vz = P[c + 2] - P[a + 2], d = ux * vz - uz * vx; if (Math.abs(d) < 1e-9) continue;
      const s = ((x - P[a]) * vz - (z - P[a + 2]) * vx) / d, t = (ux * (z - P[a + 2]) - uz * (x - P[a])) / d; if (s < -1e-4 || t < -1e-4 || s + t > 1.0001) continue;
      const y = P[a + 1] + s * (P[b + 1] - P[a + 1]) + t * (P[c + 1] - P[a + 1]); if (best === undefined || y > best) best = y;
    }
    return best;
  };
}
type Surface = ReturnType<typeof groundSurface>;

class Decals {
  p: number[] = []; uv: number[] = []; c: number[] = []; d: number[] = []; i: number[] = [];
  /** the ground the next pieces lie on: 0 the roadway, WALK the sidewalk */
  base = 0;
  /** bends a rectangle's own coordinates before it is laid: a cut that is not square */ warp: ((a: number, b: number) => V2) | null = null;
  constructor(private hf: HeightFn, private surf?: Surface) {}
  /** one quad; pts and uvs in order around it, any winding */
  quad(pts: V2[], uvs: V2[], y: number, rgb: RGB, layer: number, turn: number, metal: number, stony: number) {
    const v = this.p.length / 3, up = (pts[1][0] - pts[0][0]) * (pts[2][1] - pts[0][1]) - (pts[1][1] - pts[0][1]) * (pts[2][0] - pts[0][0]) < 0;
    pts.forEach(([x, z], k) => { this.p.push(x, (this.surf?.(x, z, this.base > 0) ?? this.hf(x, z) + this.base) + y + 0.002, z); this.uv.push(uvs[k][0], uvs[k][1]); this.c.push(...rgb); this.d.push(layer, turn, metal, stony); });
    if (up) this.i.push(v, v + 1, v + 2, v, v + 2, v + 3); else this.i.push(v, v + 2, v + 1, v, v + 3, v + 2);
  }
  /** a rectangle at (x, z), `ux,uz` its long direction. `us`/`vs`: picture coordinates at its cut lines; long pieces are cut so they follow the ground */
  rect(x: number, z: number, ux: number, uz: number, cuts: V2[], cross: V2[], y: number, rgb: RGB, layer: number, metal = 0, stony = 0) {
    const at = (a0: number, b0: number): V2 => { const [a, b] = this.warp ? this.warp(a0, b0) : [a0, b0]; return [x + ux * a - uz * b, z + uz * a + ux * b]; }, turn = Math.atan2(uz, ux);
    for (let a = 1; a < cuts.length; a++) for (let b = 1; b < cross.length; b++) {
      const [a0, u0] = cuts[a - 1], [a1, u1] = cuts[a], [b0, v0] = cross[b - 1], [b1, v1] = cross[b];
      this.quad([at(a0, b0), at(a1, b0), at(a1, b1), at(a0, b1)], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], y, rgb, layer, turn, metal, stony);
    }
  }
  /** the whole picture once */
  stamp(x: number, z: number, ux: number, uz: number, w: number, d: number, y: number, rgb: RGB, layer: number, metal = 0, stony = 0) { this.rect(x, z, ux, uz, [[-w / 2, 0], [w / 2, 1]], [[-d / 2, 0], [d / 2, 1]], y, rgb, layer, metal, stony); }
  /** a picture that repeats every `t` meters */
  tiled(x: number, z: number, ux: number, uz: number, w: number, d: number, t: number, y: number, rgb: RGB, layer: number, metal = 0) {
    const c = (l: number): V2[] => { const n = Math.max(1, Math.ceil(l / 2.5)); return Array.from({ length: n + 1 }, (_, k) => [-l / 2 + (l * k) / n, (l * k) / n / t]); };
    this.rect(x, z, ux, uz, c(w), c(d), y, rgb, layer, metal);
  }
  /** a repair of any size: the picture's ragged edge keeps its real width, only the middle is stretched and mirrored */
  patch(x: number, z: number, ux: number, uz: number, w: number, d: number, y: number, rgb: RGB, layer: number = LAYER.patch, stony = 1) {
    const E = 0.24, c = (l: number): V2[] => { if (l < 2.2 * E) return [[-l / 2, 0], [0, 0.5], [l / 2, 1]]; const m = l - 2 * E, n = Math.max(1, Math.round(m / 1.9)), o: V2[] = [[-l / 2, 0]]; for (let k = 0; k <= n; k++) o.push([-l / 2 + E + (m * k) / n, k % 2 ? 0.8 : 0.2]); o.push([l / 2, n % 2 ? 1 : 0]); return o; };
    this.rect(x, z, ux, uz, c(w), c(d), y, rgb, layer, 0, stony);
  }
  finish(): DecalArrays { const n = new Float32Array(this.p.length); for (let k = 1; k < n.length; k += 3) n[k] = 1; return { position: new Float32Array(this.p), normal: n, uv: new Float32Array(this.uv), color: new Float32Array(this.c), decal: new Float32Array(this.d), index: new Uint32Array(this.i) }; }
}

/** paper on pale concrete: white cups, dark wrappers, brown bags, handbills on colored stock (reflectance over the drawn picture's own) */
const PAPER: RGB[] = [[1.75, 1.72, 1.62], [1.6, 1.55, 1.4], [0.38, 0.36, 0.34], [0.82, 0.64, 0.45], [0.86, 0.45, 0.4], [0.48, 0.55, 0.72], [1.1, 0.98, 0.66], [0.5, 0.5, 0.48]];

/** pieces of the paper picture (tools/streets/handbillArt.py): its place there (u0, v0, u1, v1; the picture is 1.2 m), tints, and how many of a hundred */
const NEWS: RGB[] = [[1.12, 1.06, 0.92], [0.95, 0.88, 0.72], [1.0, 0.97, 0.9]], BILL: RGB[] = [[0.92, 0.89, 0.81], [0.86, 0.7, 0.66], [0.88, 0.82, 0.6], [0.7, 0.78, 0.66], [0.7, 0.74, 0.79], [0.92, 0.89, 0.81]] /* bleached and walked gray: no color here is a fresh one */, PLAIN: RGB[] = [[1.1, 1.08, 1.04], [1.05, 0.98, 0.88]];
const LEAVES: [number, number, number, number, RGB[], number][] = [[0, 0.05, 0.5, 0.45, NEWS, 13], [0.48, 0, 0.775, 0.37, NEWS, 13], [0.7, 0.21, 1, 0.51, NEWS, 11], [0.03, 0.5, 0.22, 0.75, BILL, 13], [0.28, 0.5, 0.47, 0.75, BILL, 11], [0.51, 0.5, 0.735, 0.74, BILL, 9], [0.79, 0.53, 0.99, 0.72, PLAIN, 10], [0.03, 0.76, 0.24, 0.95, PLAIN, 6], [0.28, 0.76, 0.46, 0.97, BILL, 7], [0.52, 0.745, 0.73, 0.995, [[1.05, 0.82, 0.58]], 5], [0.75, 0.755, 0.99, 0.98, PLAIN, 5]];

/** what a season's cutting tables throw out: solid colors, prints on cream, denim, mustard, rust, bottle green (over the picture's own gray) */
const CLOTH: RGB[] = [[1.5, 0.3, 0.26], [0.42, 0.6, 1.25], [1.7, 1.66, 1.5], [1.65, 1.15, 0.28], [0.3, 0.62, 0.36], [1.45, 0.72, 0.84], [0.34, 0.33, 0.36], [1.2, 0.52, 0.2], [0.5, 0.95, 1.05]];

/** the curb's section from the back of its top round to below the gutter: [out past the edge, height above the road, normal out, normal up] */
const PROFILE: [number, number, number, number][] = [[-CURB_TOP, WALK + LIFT, 0, 1], [-0.028, WALK + LIFT, 0, 1], [-0.004, WALK - 0.004, 0.5, 0.866], [0.012, WALK - 0.028, 0.94, 0.34], [0.018, -0.04, 1, 0.03]];
const ROUND = [0, CURB_TOP - 0.028, CURB_TOP, CURB_TOP + 0.03, CURB_TOP + 0.19];

function curbs(data: ChunkData, half: number, hf: HeightFn, ox: number, oz: number, surf: Surface | undefined, wide: (x: number, z: number) => number, counts: Record<string, number>): MeshArrays {
  const p: number[] = [], nn: number[] = [], f: number[] = [], idx: number[] = [];
  const edge = (x: number, z: number) => Math.abs(Math.abs(x) - half) < 0.02 || Math.abs(Math.abs(z) - half) < 0.02;
  for (const g of data.ground) {
    if (g.kind === GroundKind.Road || g.kind === GroundKind.Lot) continue;
    for (const r of g.rings) {
      const n = r.length / 2; let area = 0; for (let k = 0; k < n; k++) { const j = (k + 1) % n; area += r[2 * k] * r[2 * j + 1] - r[2 * j] * r[2 * k + 1]; }
      const sg = area > 0 ? 1 : -1, E = (k: number) => { k = (k + n) % n; const j = (k + 1) % n, dx = r[2 * j] - r[2 * k], dz = r[2 * j + 1] - r[2 * k + 1], L = Math.hypot(dx, dz) || 1e-6; return { x: r[2 * k], z: r[2 * k + 1], dx: dx / L, dz: dz / L, L, nx: (sg * dz) / L, nz: (-sg * dx) / L, cut: edge(r[2 * k], r[2 * k + 1]) && edge(r[2 * j], r[2 * j + 1]) && (Math.abs(dx) < 0.02 || Math.abs(dz) < 0.02) }; };
      let along = 0;
      for (let k = 0; k < n; k++) {
        const e = E(k); if (e.L < 0.02) continue; if (e.cut) { along += e.L; continue; }
        const road = wide(e.x + e.dx * e.L / 2 + ox + e.nx * 0.5, e.z + e.dz * e.L / 2 + oz + e.nz * 0.5); if (road < 0) { along += e.L; continue; } // a park bed or a plaza's inner edge, not a street
        const a = E(k - 1), b = E(k + 1);
        const mit = (o: typeof e): V2 => { if (o.cut) return [e.nx, e.nz]; const mx = e.nx + o.nx, mz = e.nz + o.nz, l = mx * e.nx + mz * e.nz; return l < 0.5 ? [e.nx, e.nz] : [mx / l, mz / l]; }; // the corner's own outward direction, longer so both faces meet
        const m0 = mit(a), m1 = mit(b), stones = Math.max(1, Math.round(e.L / 1.83));
        for (let s = 0; s < stones; s++) {
          const s0 = (e.L * s) / stones, s1 = (e.L * (s + 1)) / stones, wx = e.x + e.dx * (s0 + s1) / 2 + ox, wz = e.z + e.dz * (s0 + s1) / 2 + oz, bent = (o: typeof e) => !o.cut && o.nx * e.nx + o.nz * e.nz < 0.9, /* a round corner and the stone at either end of it are poured in one go: a lone granite stone between them reads as a gap */ round = (s === 0 && !a.cut && a.nx * e.nx + a.nz * e.nz < 0.9985) || (s === stones - 1 && !b.cut && b.nx * e.nx + b.nz * e.nz < 0.9985), q = round && hash(Math.round(wx / 14), Math.round(wz / 14), 9) < 0.85 ? 0.975 : (s === 0 && bent(a)) || (s === stones - 1 && bent(b)) ? (hash(wx, wz) < 0.45 ? 0.975 : hash(wx, wz, 7) * 0.94) : hash(wx, wz) * (hash(wx, wz, 8) < 0.04 ? 0 : 0.94) + (hash(wx, wz, 8) < 0.04 ? 0.975 : 0), steel = road >= 15 ? hash(Math.floor(wx / 60), Math.floor(wz / 60), 3) < 0.6 : hash(Math.floor(wx / 60), Math.floor(wz / 60), 3) < 0.12;
          const sink = steel ? 0 : (hash(wx, wz, 1) - 0.4) * 0.011, chip = !steel && hash(wx, wz, 2) < 0.24, C = 0.1 + 0.25 * hash(wx, wz, 4), at = s0 + 0.15 + hash(wx, wz, 5) * Math.max(0, s1 - s0 - C - 0.3);
          const st = chip && s1 - s0 > C + 0.35 ? [s0, at, at + C * 0.45, at + C, s1] : [s0, s1]; // a broken-off bit of nose
          const v0 = p.length / 3;
          st.forEach((t, c) => {
            const d: V2 = t < 0.001 ? m0 : t > e.L - 0.001 ? m1 : [e.nx, e.nz], x = e.x + e.dx * t, z = e.z + e.dz * t, broke = st.length === 5 && c === 2 ? 1 : 0, y0 = (surf?.(x - d[0] * 0.09, z - d[1] * 0.09, true) ?? hf(x, z) + WALK) - WALK;
            PROFILE.forEach(([o, y, no, ny], j) => {
              const bo = broke && (j === 2 || j === 3) ? (j === 2 ? -0.022 : -0.014) : 0, by = broke && (j === 2 || j === 3) ? (j === 2 ? -0.014 : -0.03) : 0;
              p.push(x + d[0] * (o + bo), y0 + y + by + (j < 4 ? sink : 0), z + d[1] * (o + bo)); const l = Math.hypot(no, ny); nn.push((e.nx * no) / l, ny / l, (e.nz * no) / l); f.push(CURB_STONE, 10 * Math.floor(q * 40) + t - s0, ROUND[j], steel ? -1 - q : q);
            });
          });
          const P = PROFILE.length;
          for (let c = 0; c + 1 < st.length; c++) for (let j = 0; j + 1 < P; j++) { const A = v0 + c * P + j, B = A + 1, D = A + P, F = D + 1; if (sg > 0) idx.push(A, F, B, A, D, F); else idx.push(A, B, F, A, F, D); }
          counts.stones = (counts.stones ?? 0) + 1;
        }
        along += e.L;
      }
    }
  }
  return { position: new Float32Array(p), normal: new Float32Array(nn), color: new Float32Array(0), index: new Uint32Array(idx), facade: new Float32Array(f) };
}

const IRON: RGB = [1, 0.95, 0.9];
/** subways under the avenues in 1974 whose vents open in the sidewalk */
const SUBWAY = /^(Broadway|6th Avenue|7th Avenue|8th Avenue|Lexington Avenue|Park Avenue South)$/;

/**
 * How dirty a block is, 1 the common side street: what the crowd drops and the city does not fetch. The summer of 1974, before that winter's lay-offs: 42nd Street
 * between Broadway and Eighth and the Eighth Avenue strip worst, the Tenderloin next, the garment blocks busy; Fifth, Madison, Park and Murray Hill are hosed by their doormen.
 */
export function dirtOf(x: number, z: number): number {
  if (z < -1475 && z > -1620 && x < -520) return x > -900 ? 1.7 : 1.35; // the Deuce, and on to Ninth
  if (x < -545 && x > -690 && z <= -1620) return 1.5; // Times Square to W 47th (GUESSED: a shade cleaner than the Deuce)
  if (x < -850 && x > -905 && z < -640) return 1.5; // Eighth Avenue
  if (x > -60 && z < -300) return x > 210 ? 0.5 : z < -1700 ? 0.6 : 0.55; // Fifth to Park, north of 27th
  if (x < -150 && x > -620 && z > -790 && z < -345) return 1.35; // the Tenderloin
  if (x < -330 && x > -880 && z < -900 && z > -1400) return 1.15; // the garment blocks
  return 1;
}

/** crossings that surely have a trench along the avenue: x, z, how far east of the middle (GUESSED). Fifth and W 23rd */
const TRENCHES: [number, number, number][] = [[-18.5, -31.3, -4.4]];
/** the bead's picture carries its own black */
const TAR_BEAD: RGB = [0.46, 0.45, 0.435];
/** tarred cracks that start at a given point (x, z, heading, meters): the ones that run out of the bottom of the lead picture (camera -14.6, -24.6) */
const SEALED: [number, number, number, number][] = [[-15.6, -25.9, 3.35, 9], [-19.4, -22.9, 2.9, 5]];
/** repairs at a given point (x, z, long side, short side, tone; 0.3 is old asphalt): over the smallest of three look-alike islands of old paving in the lead picture, and a long dark one in its left half */
const MENDED: [number, number, number, number, number][] = [[-19.2, -27.95, 1.9, 1.35, 0.225], [-19.6, -21.9, 3.6, 1.5, 0.19]];
/** what cars drip where they stand at the light (x, z, size), and what lies in the gutter of the lead corner */
const DRIPPED: [number, number, number][] = [[-36.9, -26.4, 1.5], [-38.3, -26.1, 1.1], [-37.4, -29.6, 1.3], [-41.6, -26.6, 1.2]], GUTTER: [number, number][] = [[-26.75, -15.2], [-26.7, -16.9], [-26.85, -18.3], [-27.7, -19.9], [-29.1, -21.1], [-30.9, -21.5], [-32.6, -21.6]];
/** cellar hatches that a source names: W 37th Street's side of 484 Ninth Avenue (National Register form for Paddy's Market; where along the wall is GUESSED). [x, z] at the wall's foot */
export const HATCHES: [number, number][] = [[-1133.2, -1158.8]];
export function buildDressing(data: ChunkData, size: number, hf: HeightFn, ox: number, oz: number, o: { streets: DressStreet[]; avoid?: Avoid[]; marks?: Mark[]; drips?: number[]; /** the chunk's drawn ground */ ground?: MeshArrays; vents?: { x: number; z: number }[]; openings?: (id: number, x0: number, z0: number, x1: number, z1: number) => Span[] }): Dressing {
  const half = size / 2, counts: Record<string, number> = {}, surf = o.ground && groundSurface(o.ground), D = new Decals(hf, surf), mine = (x: number, z: number) => Math.abs(x) < half && Math.abs(z) < half;
  const avoid = (o.avoid ?? []).map((a) => ({ x: a.x - ox, z: a.z - oz, r: a.r })).filter((a) => Math.abs(a.x) < half + 6 && Math.abs(a.z) < half + 6);
  // a round cover just before a heap of bags reads as its shadow, and the heap seems to float
  const taken: Avoid[] = (o.marks ?? []).filter((m) => m.kind === 'bags' && Math.abs(m.x - ox) < half + 3 && Math.abs(m.z - oz) < half + 3).map((m) => ({ x: m.x - ox, z: m.z - oz, r: 1.5 })), free = (x: number, z: number, r: number) => avoid.every((a) => Math.hypot(a.x - x, a.z - z) > a.r + r) && taken.every((a) => Math.hypot(a.x - x, a.z - z) > a.r + r);
  const covers: number[] = [];
  const put = (what: string, x: number, z: number, r: number) => { if (what === 'manhole') covers.push(x + ox, z + oz); counts[what] = (counts[what] ?? 0) + 1; taken.push({ x, z, r }); };
  // street segments near this chunk, chunk-local
  const segs: { ax: number; az: number; ux: number; uz: number; L: number; h: number; st: DressStreet; first: boolean }[] = [];
  for (const st of [...o.streets, ...FIELDS.map((f) => ({ ...f, n: '', field: true }))] as DressStreet[]) { if (st.g) continue; for (let k = 2; k < st.p.length; k += 2) { const ax = st.p[k - 2] - ox, az = st.p[k - 1] - oz, bx = st.p[k] - ox, bz = st.p[k + 1] - oz, m = half + 24; if (Math.max(ax, bx) < -m || Math.min(ax, bx) > m || Math.max(az, bz) < -m || Math.min(az, bz) > m) continue; const L = Math.hypot(bx - ax, bz - az); if (L < 0.5) continue; segs.push({ ax, az, ux: (bx - ax) / L, uz: (bz - az) / L, L, h: st.w / 2, st, first: k === 2 }); } }
  /** distance inside the roadway (+) of any street but `not`; and that street's width */
  const road = (x: number, z: number, not?: string): [number, number] => { let d = -99, w = -1; for (const s of segs) { if (not !== undefined && s.st.n === not) continue; const t = Math.min(s.L, Math.max(0, (x - s.ax) * s.ux + (z - s.az) * s.uz)), e = s.h - Math.hypot(x - s.ax - s.ux * t, z - s.az - s.uz * t); if (e > d) { d = e; w = s.st.w; } } return [Math.min(d, islandDistance(x + ox, z + oz)), w]; };
  const curb = curbs(data, half, hf, ox, oz, surf, (x, z) => { const [d, w] = road(x - ox, z - oz); return d > 0.15 ? w : -1; }, counts);
  const slabs = data.ground.filter((g) => g.kind === GroundKind.Sidewalk || g.kind === GroundKind.Plaza), onWalk = (x: number, z: number) => slabs.some((g) => inRing(x, z, g.rings[0]) && !g.rings.slice(1).some((r) => inRing(x, z, r)));
  const bb = data.buildings.map((b) => { const r = b.rings[0]; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let k = 0; k < r.length; k += 2) { x0 = Math.min(x0, r[k]); x1 = Math.max(x1, r[k]); z0 = Math.min(z0, r[k + 1]); z1 = Math.max(z1, r[k + 1]); } return [x0, x1, z0, z1]; });
  const built = (x: number, z: number) => data.buildings.some((b, k) => x >= bb[k][0] && x <= bb[k][1] && z >= bb[k][2] && z <= bb[k][3] && inRing(x, z, b.rings[0]));

  // ---- private plazas in slabs of their own, under everything else that lies there. A row ends where the lot does
  const roadBase = D.base; D.base = WALK;
  for (const q of PLACES) { if (q.kind !== 'slabs') continue; const P = q.ring, m = P.length / 2, zs = P.filter((_, i) => i % 2), z0 = Math.min(...zs), z1 = Math.max(...zs); if (z1 < oz - half || z0 > oz + half || Math.max(...P.filter((_, i) => !(i % 2))) < ox - half || Math.min(...P.filter((_, i) => !(i % 2))) > ox + half) continue;
    const R = seq(strHash(`slabs|${P[0]}|${P[1]}`)), rows = 4 * Math.round((z1 - z0) / q.step) /* a slab in four strips, so that a slanted edge has no steps */, dz = (z1 - z0) / rows, open = (x: number, z: number) => onWalk(x, z) && !built(x, z), v0 = q.tone / 0.3, lay = (x: number, z: number, ux: number, uz: number, w: number, d: number, v: number, y: number, part = 0) => D.rect(x, z, ux, uz, [[-w / 2, 0.22], [w / 2, 0.22 + Math.min(0.56, w * 0.19)]], [[-d / 2, 0.22 + part * 0.14], [d / 2, 0.36 + part * 0.14]], y, [v, v * 1.005, v * 1.02], LAYER.patchSawn, 0, 0.35);
    for (let r = 0; r < rows; r++) { const z = z0 + (r + 0.5) * dz, ends = (at: number): [number, number] => { const X: number[] = []; for (let i = 0; i < m; i++) { const ax = P[2 * i], az = P[2 * i + 1], bx = P[(2 * i + 2) % P.length], bz = P[(2 * i + 3) % P.length]; if (az > at !== bz > at) X.push(ax + ((bx - ax) * (at - az)) / (bz - az)); } return [Math.min(...X), Math.max(...X)]; }, za = z - dz / 2 + 0.001, zb = z + dz / 2 - (r % 4 === 3 ? 0.007 : -0.0005), [a0, b0] = ends(za), [a1, b1] = ends(Math.min(z1 - 0.001, zb)), a = Math.min(a0, a1), b = Math.max(b0, b1); if (!(b > a)) continue; const k0 = Math.floor(a / q.step), k1 = Math.ceil(b / q.step);
      for (let k = k0; k < k1; k++) { const l = Math.max(a, k * q.step), e = Math.min(b, (k + 1) * q.step), v = v0 * (0.96 + ((strHash(`${k}|${r >> 2}`) % 100) / 100) * 0.08), x = (l + e) / 2 - ox, zz = z - oz; R(); if (e - l < 0.12 || !mine(x, zz) || !open(x, zz) || !open(l + 0.06 - ox, zz) || !open(e - 0.06 - ox, zz)) continue; const L0 = Math.max(a0, k * q.step) + 0.004, L1 = Math.max(a1, k * q.step) + 0.004, E0 = Math.min(b0, (k + 1) * q.step) - 0.004, E1 = Math.min(b1, (k + 1) * q.step) - 0.004, U = (g: number) => 0.22 + Math.min(0.56, (g - l) * 0.19), part = r % 4; // the last slab of a row is cut along the lot line
        if (E0 > L0 && E1 > L1) D.quad([[L0 - ox, za - oz], [E0 - ox, za - oz], [E1 - ox, zb - oz], [L1 - ox, zb - oz]], [[U(L0), 0.22 + part * 0.14], [U(E0), 0.22 + part * 0.14], [U(E1), 0.36 + part * 0.14], [U(L1), 0.36 + part * 0.14]], LIFT * 0.18, [v, v * 1.005, v * 1.02], LAYER.patchSawn, 0, 0, 0.35); counts.slab = (counts.slab ?? 0) + 1; } }
const inside = (x: number, z: number) => inRing(x, z, P);
    for (const [ax, az, bx, bz] of q.strips) { const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, n = Math.round(L / 1.1); for (let k = 0; k < n; k++) { const t = ((k + 0.5) * L) / n, X = ax + ux * t, Z = az + uz * t; if (mine(X - ox, Z - oz) && inside(X, Z) && open(X - ox, Z - oz)) lay(X - ox, Z - oz, ux, uz, L / n + 0.004, 0.2, 0.3 + R() * 0.08, LIFT * 0.22); } } }
  D.base = roadBase;

  const met: [number, number][] = [], tarred = (x: number, z: number, ux: number, uz: number, l: number, w: number, rgb: RGB) => D.rect(x, z, ux, uz, [[-l / 2, 0.35], [l / 2, 0.65]], [[-w / 2, 0.4], [w / 2, 0.6]], LIFT * 0.75, rgb, LAYER.patchSawn, 0.06, 0.6); // the middle of a picture without its edges; old tar is dull
  // tar poured along a cut: `along` gives the cut's place at u meters, (sx, sz) is across it; points every `S` meters, the same from whichever piece they are asked for
  const pour = (along: (u: number) => V2, u0: number, u1: number, sx: number, sz: number, k: number, S = 0.2, thin = 1) => {
      const at = (f: number, m: number) => { const i = Math.floor(f), t = f - i, q = (n: number) => { const h = Math.sin(n * 127.1 + (k * 7 + m) * 311.7 + (k + m) * 7.3) * 43758.5; return h - Math.floor(h); }, e = t * t * (3 - 2 * t); return q(i) * (1 - e) + q(i + 1) * e; };
      const cuts = [u0]; for (let i = Math.floor(u0 / S) + 1; i * S < u1 - 0.02; i++) if (i * S > u0 + 0.02) cuts.push(i * S); cuts.push(u1);
      /* over 1: brushed on, wide, worn */ const wide_ = thin > 1, half = (u: number) => wide_ ? 0.01 + 0.065 * Math.max(0, at(u / 0.7, 1) * 0.6 + at(u / 0.19, 5) * 0.4 - 0.22) ** 1.3 * 1.4 : thin * (0.01 + 0.03 * at(u / 0.55, 1) ** 1.4 * (0.45 + 0.55 * at(u / 2.6, 2)) + 0.012 * at(u / 0.23, 5)), P = (u: number, d: number): V2 => { const [X, Z] = along(u), o = d + (at(u / 1.1, 3) - 0.5) * 0.022; return [X + sx * o, Z + sz * o]; };
      for (let i = 1; i < cuts.length; i++) { const a = cuts[i - 1], b = cuts[i], um = (a + b) / 2, gone = at(um / (thin < 1 ? 5 : wide_ ? 0.8 : 1.7), 4) < (thin < 1 ? 0.5 : wide_ ? 0.42 : 0.2), ha = half(a), hb = half(b), v = wide_ ? 0.1 + 0.14 * at(um / 0.6, 6) : 0.062 + 0.03 * at(um / 0.8, 6);
        if (gone && wide_) continue;
        if (gone) { const [X, Z] = P(um, 0); tarred(X, Z, sz, -sx, b - a + 0.02, 0.009, [0.17, 0.167, 0.16]); }
        else D.quad([P(a, -ha), P(b, -hb), P(b, hb), P(a, ha)], [[0.35, 0.4], [0.65, 0.4], [0.65, 0.6], [0.35, 0.6]], LIFT * 0.75, [v, v * 0.98, v * 0.94], LAYER.patchSawn, Math.atan2(-sx, sz), 0.06, 0.6); }
    };
  // cracks run full of tar here and there (their own dice below)
  const sealer = (R: () => number, under: (x: number, z: number) => boolean = () => false, STEP = 0.17) => (x: number, z: number, g0: number, len: number): [number, number, number][] => { const path: [number, number, number][] = [];
      let g = g0, sway = 0; const at = (f: number, k: number) => { const i = Math.floor(f), t = f - i, q = (n: number) => { const h = Math.sin(n * 127.1 + k * 311.7 + Math.round((x0 + z0) * 10) * 7.3) * 43758.5; return h - Math.floor(h); }, e = t * t * (3 - 2 * t); return q(i) * (1 - e) + q(i + 1) * e; }, x0 = x + ox, z0 = z + oz;
      for (let s = 0; s < len; s += STEP) {
        sway = sway * 0.82 + (R() - 0.5) * 0.36; g = g0 + sway + (R() - 0.5) * 0.35; const e = STEP, nx = x + Math.cos(g) * e, nz = z + Math.sin(g) * e, ends = Math.min(1, (len - s) / 2.2, 0.15 + s / 1.2);
        if (mine(x, z) && road(x, z)[0] > 0.5) {
          const jag = R(), tar = Math.min(1, Math.max(0, (at(s / 1.3, 1) - 0.42) * 6)), wide = (0.007 + 0.006 * jag + tar * (0.012 + 0.03 * at(s / 0.8, 2) ** 1.5)) * (0.35 + 0.65 * ends), dark = 0.07 + (1 - tar) * 0.03 + (1 - ends) * 0.05 + 0.02 * at(s / 0.4, 4), mx = x + Math.cos(g) * e / 2, mz = z + Math.sin(g) * e / 2;
          if (at(s / 0.6, 3) > 0.2 + 0.12 * (1 - tar) && !under(mx, mz)) {
            if (tar > 0.35) D.rect(mx, mz, Math.cos(g), Math.sin(g), [[-e / 2 - 0.01, (s - 0.01) / 1.2], [e / 2 + 0.01, (s + e + 0.01) / 1.2]], [[-wide, 0], [wide, 1]], LIFT * 0.76, TAR_BEAD, LAYER.bead, 0.08, 0.6); // a bead that stands up from the road
            else tarred(mx, mz, Math.cos(g), Math.sin(g), e + 0.02, wide, [dark, dark * 0.98, dark * 0.95]);
          } counts.sealed = (counts.sealed ?? 0) + 1;
        }
        x = nx; z = nz; path.push([x, z, g]);
      }
      return path;
  };
  // A repair is cut and filled by hand: no two corners square, the edges ragged. Tar was brushed over the joint of one in three only, and what is left of it goes from a finger to a hand in width,
  // broken off where the tires took it, dusted gray (blind tests of 31 December: an even dark frame round every repair reads as drawn with a pen). A cover sits in one ragged patch of newer asphalt, sunk a little
  let ends = true; const patch0 = D.patch.bind(D), stamp0 = D.stamp.bind(D);
  D.patch = (x, z, ux, uz, w, d, y, rgb, layer: number = LAYER.patch, stony = 1) => {
    if (D.base !== 0 || !ends || w > 6) { patch0(x, z, ux, uz, w, d, y, rgb, layer, stony); return; }
    const Q = seq(strHash(`cut|${Math.round((x + ox) * 10)}|${Math.round((z + oz) * 10)}`)), m = Math.min(w, d) * 0.13, C = Array.from({ length: 8 }, () => (Q() - 0.5) * m), bent = (a: number, b: number): V2 => { const s = Math.min(1, Math.max(0, a / w + 0.5)), t = Math.min(1, Math.max(0, b / d + 0.5)), f = (k: number) => (C[k] * (1 - s) + C[k + 1] * s) * (1 - t) + (C[k + 2] * (1 - s) + C[k + 3] * s) * t; return [a + f(0), b + f(4)]; };
    D.warp = bent; patch0(x, z, ux, uz, w, d, y, rgb, layer, stony); D.warp = null;
    if (Q() > 0.34 || Math.min(w, d) < 0.45) return; const id = Math.floor(Q() * 997), W = w / 2 - 0.02, H = d / 2 - 0.02, at = (a: number, b: number): V2 => { const [p, q] = bent(a, b); return [x + ux * p - uz * q, z + uz * p + ux * q]; };
    for (const q of [-1, 1]) { if (Q() < 0.75) pour((u) => at(u, q * H), -W, W, -uz, ux, id + q, 0.3, 2.2); if (Q() < 0.75) pour((u) => at(q * W, u), -H, H, -ux, -uz, id + q * 3, 0.3, 2.2); }
  };
  D.stamp = (x, z, ux, uz, w, d, y, rgb, layer, metal = 0, stony = 0) => {
    if (D.base === 0 && (layer === LAYER.waffle || layer === LAYER.vented)) stamp0(x, z, uz, -ux, w * 1.75, w * 1.75, y - 0.001, [0.262, 0.248, 0.234], LAYER.collar, 0, 1);
    stamp0(x, z, ux, uz, w, d, y, rgb, layer, metal, layer === LAYER.stain || layer === LAYER.drips ? (D.base === 0 ? 1 : 3.9) : stony);
  };
  // ---- the roadway. Under 23rd Street's steam the covers are vented, where weather's plumes come up
  for (const v of o.vents ?? []) { const x = v.x - ox, z = v.z - oz; if (mine(x, z)) { D.stamp(x, z, 1, 0, 0.84, 0.84, LIFT + 0.004, IRON, LAYER.vented, 0.55); put('manhole', x, z, 0.6); } }
  // ---- where an avenue crosses a street: what lies under it has been dug up more often than anywhere else
  const poured: [number, number, number][] = []; // the sidewalk's poured squares: x, z, half their diagonal; never one on another
  for (const a of segs) for (const b of segs) {
    if (a.st.field || b.st.field || !/Avenue|Broadway/.test(a.st.n ?? '') || !/Street/.test(b.st.n ?? '')) continue; const det = a.ux * b.uz - a.uz * b.ux; if (Math.abs(det) < 0.4) continue;
    const t = ((b.ax - a.ax) * b.uz - (b.az - a.az) * b.ux) / det, q = ((b.ax - a.ax) * a.uz - (b.az - a.az) * a.ux) / det; if (t < -1 || t > a.L + 1 || q < -1 || q > b.L + 1) continue;
    const cx = a.ax + a.ux * t, cz = a.az + a.uz * t; if (Math.max(Math.abs(cx), Math.abs(cz)) > half + 24 || met.some(([x, z]) => Math.hypot(x - cx, z - cz) < 7)) continue; met.push([cx, cz]);
    const R = seq(strHash(`crossing|${Math.round((cx + ox) / 4)}|${Math.round((cz + oz) / 4)}`)), paved = (x: number, z: number, m: number) => road(x, z)[0] > m, tone = (d: number): RGB => { const v = d < 0.6 ? 0.2 + d * 0.1 : 0.36 + (d - 0.6) * 0.2; return [v * 0.945, v * 0.9, v * 0.85]; };
    // the wheels keep to their lanes across it: two paths a lane, rubbed pale, oil between them; of the street's only the oil, faint, or the crossing is plaid
    for (const l of [a, b]) { const o = l === a ? b : a, nx = -l.uz, nz = l.ux, n = Math.max(1, Math.round(l.st.w / 3.5)), wide_ = l.st.w / n, reach = o.h + 1.5; for (let k = 0; k < n; k++) { const off = (k + 0.5) * wide_ - l.h; if (Math.abs(off) > l.h - 2.4 && l.st.w > 9) continue;
      // one drawing a line, laid once over the whole crossing and cut every 2.4 m to follow the ground: a band is unbroken, or it reads as blots
      for (const h of l === a ? [-0.78, 0.78, 0] : [0]) { const e = reach + 1.5 + R() * 2, flip = R() < 0.5, side = R() < 0.5, bend = 0.05 + R() * 0.07, ph = R() * 6.28, w = h ? 0.375 : 0.65, v = h ? 0.95 + R() * 0.12 : l === a ? 0.85 + R() * 0.3 : 1.3 + R() * 0.4, n = Math.ceil((2 * e) / 2.4), sway = (u: number) => off + h + Math.sin(u * 0.23 + ph) * bend;
        for (let q = 0; q < n; q++) { const u0 = -e + (2 * e * q) / n, u1 = -e + (2 * e * (q + 1)) / n, um = (u0 + u1) / 2, x = cx + l.ux * um + nx * sway(um), z = cz + l.uz * um + nz * sway(um); if (!mine(x, z) || !paved(x, z, 0.8)) continue;
          const P = (u: number, d: number): V2 => [cx + l.ux * u + nx * (sway(u) + d), cz + l.uz * u + nz * (sway(u) + d)], U = (u: number) => (flip ? e - u : u + e) / (2 * e), V = side ? [1, 0] : [0, 1];
          D.quad([P(u0, -w), P(u1, -w), P(u1, w), P(u0, w)], [[U(u0), V[0]], [U(u1), V[0]], [U(u1), V[1]], [U(u0), V[1]]], LIFT * (h ? 0.4 : 0.45), [v * 1.03, v * 0.985, v * 0.93], h ? LAYER.laneWheel : LAYER.laneOil, Math.atan2(l.uz, l.ux), 0, 1); counts.path = (counts.path ?? 0) + 1; } } } }
    // repairs of other years, one to three meters, square to the avenue; each its own gray
    const over: number[][] = [], under = (x: number, z: number) => over.some(([X, Z, ux, uz, w, d]) => Math.abs((x - X) * ux + (z - Z) * uz) < w / 2 - 0.04 && Math.abs((z - Z) * ux - (x - X) * uz) < d / 2 - 0.04); // a repair covers the cracks beneath it
    for (let k = 3 + Math.floor(R() * 4); k > 0; k--) { const x = cx + (R() - 0.5) * (a.uz ? a.h * 1.7 : b.h * 1.7), z = cz + (R() - 0.5) * (a.uz ? b.h * 1.9 : a.h * 1.7), w = 0.9 + R() * R() * 2.4, d = 0.7 + R() * 1.1, turn = (R() - 0.5) * 0.12, dark = R() < 0.6; if (!mine(x, z) || !paved(x, z, 1.4) || !free(x, z, 1)) continue; D.patch(x, z, a.ux - a.uz * turn, a.uz + a.ux * turn, w, d, LIFT * 0.55, tone(dark ? R() * 0.45 : 0.65 + R() * 0.35), R() < 0.6 ? LAYER.patchSawn : LAYER.patchWorn); counts.repair = (counts.repair ?? 0) + 1; over.push([x, z, a.ux - a.uz * turn, a.uz + a.ux * turn, w, d]); }
    for (const [x, z, w, d, v] of MENDED) if (Math.hypot(x - ox - cx, z - oz - cz) < 14) { over.push([x - ox, z - oz, a.ux, a.uz, w, d]); if (mine(x - ox, z - oz)) D.patch(x - ox, z - oz, a.ux, a.uz, w, d, LIFT * 0.55, [v, v * 0.955, v * 0.905], LAYER.patchSawn); }
    for (const [x, z, w] of DRIPPED) if (Math.hypot(x - ox - cx, z - oz - cz) < 30 && mine(x - ox, z - oz)) for (let k = 0; k < 3; k++) { const g = R() * 6.28, v = 0.22 + R() * 0.15; D.stamp(x - ox + (R() - 0.5) * 0.5, z - oz + (R() - 0.5) * 0.4, Math.cos(g), Math.sin(g), w * (0.7 + R() * 0.5), w * (0.6 + R() * 0.4), LIFT * (0.5 + k * 0.1), [v, v, v], LAYER.stain); }
    for (const [x, z] of GUTTER) if (Math.hypot(x - ox - cx, z - oz - cz) < 30) for (let k = 0; k < 4; k++) { const X = x - ox + (R() - 0.5) * 0.9, Z = z - oz + (R() - 0.5) * 0.9, g = Math.floor(R() * 4), t = R() * 6.28, w = 0.12 + R() * 0.05, c = PAPER[Math.floor(R() * PAPER.length)]; if (mine(X, Z) && paved(X, Z, 0.08) && !paved(X, Z, 0.75)) D.rect(X, Z, Math.cos(t), Math.sin(t), [[-w, g / 4], [w, (g + 1) / 4]], [[-w * 2, 0], [w * 2, 1]], LIFT, [c[0] * 0.85, c[1] * 0.85, c[2] * 0.82], LAYER.scraps); }
    // cracks: a ladle's line of tar on some stretches, elsewhere the bare crack, a gray hairline; one to three times as wide from place to place, broken off here and there, thin at both ends. Its
    // own dice, so that nothing else in the chunk moves
    const seal = sealer(R, under);
    for (const [x, z, g, len] of SEALED) if (Math.hypot(x - ox - cx, z - oz - cz) < 14) seal(x - ox, z - oz, g, len);
    for (let k = Math.floor(R() * 3); k > 0; k--) seal(cx + (R() - 0.5) * a.h * 1.4, cz + (R() - 0.5) * b.h * 1.4, Math.atan2(a.uz, a.ux) + (R() < 0.35 ? 1.57 : 0) + (R() - 0.5) * 0.5, 4 + R() * 7);
    // one utility's trench straight through, 60 to 90 cm, sawn, filled in another year's asphalt, tar poured along both edges
    const fixed = TRENCHES.find(([x, z]) => Math.hypot(x - ox - cx, z - oz - cz) < 9); // the ones a picture is taken of
    if (R() < 0.62 || fixed) {
      const l = fixed ? a : R() < 0.55 ? a : b, o = l === a ? b : a, nx = -l.uz, nz = l.ux, off = fixed ? fixed[2] * (nx > 0 ? 1 : -1) : (R() < 0.5 ? -1 : 1) * l.h * (0.25 + R() * 0.45), w = 0.6 + R() * 0.3, c = tone(R()), from = -(o.h + 5 + R() * 9), to = o.h + 5 + R() * 9;
      for (let u = from; u < to; u += 2.4) { const e = Math.min(2.4, to - u), x = cx + l.ux * (u + e / 2) + nx * off, z = cz + l.uz * (u + e / 2) + nz * off, end = u === from || u + 2.4 >= to, v = 0.995 + R() * 0.01; if (!mine(x, z) || !paved(x, z, w / 2 + 0.15)) continue;
        const odd = Math.round((u - from) / 2.4) % 2, U = (d: number) => (odd ? 0.75 - d / 4.8 : 0.25 + d / 4.8); // every other piece mirrored: the picture runs on
        D.rect(x, z, l.ux, l.uz, [[-e / 2, U(0)], [e / 2, U(e)]], [[-w / 2, 0.3], [w / 2, 0.7]], LIFT * 0.65, [c[0] * v, c[1] * v, c[2] * v], LAYER.patchSawn, 0, 1);
        for (let k = 0; k < 4; k++) R(); // (its dice, so that nothing after it moves)
        // the saw runs straight, the ladle does not: the bead swells and thins, wanders a finger's width, is worn to a hairline here and there, and runs on from piece to piece without a step
        for (const sd of [-1, 1]) pour((q) => { const d = off + sd * (w / 2 + 0.004); return [cx + l.ux * q + nx * d, cz + l.uz * q + nz * d]; }, u, u + e, nx, nz, sd + 3, 0.4);
        if (end) { const q0 = u === from ? u : u + e; pour((q) => [cx + l.ux * q0 + nx * (off + q), cz + l.uz * q0 + nz * (off + q)], -w / 2 - 0.02, w / 2 + 0.02, -l.ux, -l.uz, u === from ? 6 : 7); } counts.trench = (counts.trench ?? 0) + 1; }
    }
    // what the tires have pressed flat: scraps, a cup, cigarette packs, black gum; most of it in the crosswalks and where the lanes meet. Its own dice
    { const Q = seq(strHash(`pressed|${Math.round((cx + ox) / 4)}|${Math.round((cz + oz) / 4)}`)); for (let k = 34; k > 0; k--) { const x = cx + (Q() - 0.5) * 30, z = cz + (Q() - 0.5) * 30, t = Q() * 6.28, g = Math.floor(Q() * 4), s = Q(), c = PAPER[Math.floor(Q() * PAPER.length)], v = 0.35 + Q() * 0.4; if (!mine(x, z) || !paved(x, z, 0.4)) continue;
        if (s < 0.45) { const w = 0.05 + s * 0.12, u0 = g / 4 + Q() * 0.12, v0 = Q() * 0.6; D.rect(x, z, Math.cos(t), Math.sin(t), [[-w, u0], [w, u0 + 0.13]], [[-w * 1.4, v0], [w * 1.4, v0 + 0.35]], LIFT, [c[0] * v, c[1] * v, c[2] * v], LAYER.scraps); }
        else if (s < 0.6) D.rect(x, z, Math.cos(t), Math.sin(t), [[-0.13, g / 4], [0.13, (g + 1) / 4]], [[-0.26, 0], [0.26, 1]], LIFT, [c[0] * v, c[1] * v, c[2] * v], LAYER.scraps);
        else { const w = 0.12 + s * 0.2, a0 = 0.25 + Q() * 0.3, b0 = 0.25 + Q() * 0.3; D.rect(x, z, Math.cos(t), Math.sin(t), [[-w / 2, a0], [w / 2, a0 + 0.2]], [[-w / 2, b0], [w / 2, b0 + 0.2]], LIFT * 0.9, [0.8, 0.8, 0.8], LAYER.gum); } counts.pressed = (counts.pressed ?? 0) + 1; } }
    // the iron of four companies in one spot: water, gas, steam, telephone, each in its collar
    { const mx = (R() - 0.5) * a.h * 1.1, mz = (R() - 0.5) * b.h * 1.1, SIZE = [0.94, 0.84, 0.66, 0.58, 0.32, 0.26, 0.74], PIC = [LAYER.waffle, LAYER.vented, LAYER.waffle, LAYER.cap, LAYER.cap, LAYER.cap, LAYER.vented], n = 4 + Math.floor(R() * 4);
      for (let k = 0; k < n; k++) { const g = R() * 6.28, d = k ? 1.1 + R() * 3.2 : 0, x = cx + mx - a.uz * 0 + Math.cos(g) * d, z = cz + mz + Math.sin(g) * d, size = SIZE[k], sp = R() * 6.28, col = R(); if (!mine(x, z) || !paved(x, z, 1) || !free(x, z, size / 2 + 0.12)) continue;
        if (col < 0.7) D.patch(x, z, Math.cos(sp), Math.sin(sp), size + 0.5 + col * 0.5, size + 0.45 + col * 0.4, LIFT, tone(R() * 0.5), col < 0.35 ? LAYER.patch : LAYER.patchSawn); D.stamp(x, z, Math.cos(sp), Math.sin(sp), size, size, LIFT + 0.004, [IRON[0] * 1.12, IRON[1] * 1.12, IRON[2] * 1.1], PIC[k], 0.55); put(PIC[k] <= LAYER.vented ? 'manhole' : 'cap', x, z, size / 2 + 0.1); } }
  }
  for (const s of segs) {
    if (s.st.field) continue; const nx = -s.uz, nz = s.ux, R = seq(strHash(`${s.st.n ?? ''}|${Math.round(s.ax + ox)}|${Math.round(s.az + oz)}`)), S = strHash(s.st.n ?? ''), at = (t: number, off: number): V2 => [s.ax + s.ux * t + nx * off, s.az + s.uz * t + nz * off];
    const dirt = (t: number) => dirtOf(s.ax + s.ux * t + ox, s.az + s.uz * t + oz), lane = s.st.w / Math.max(2, Math.round(s.st.w / 3.5)), tone = (): RGB => { const k = R(), v = k < 0.4 ? 0.19 + R() * 0.1 : k < 0.75 ? 0.29 + R() * 0.1 : 0.4 + R() * 0.13; return [v * 0.945, v * 0.9, v * 0.85]; };
    // a repair is outlined in tar, worn into the road without an edge, or sawn out square; never the same kind twice running
    const KINDS = [LAYER.patchWorn, LAYER.patchSawn, LAYER.patchWorn, LAYER.patch, LAYER.patchSawn]; let last = -1;
    const kind = (): number => { let k = KINDS[Math.floor(R() * KINDS.length)]; if (k === last) k = k === LAYER.patchWorn ? LAYER.patchSawn : LAYER.patchWorn; last = k; return k; };
    const other = (t: number, off: number, m: number) => { const [x, z] = at(t, off); return road(x, z, s.st.n)[0] > -m; }; // in or by a crossing
    // the picture's own middle tone is 0.30, so a patch at 0.3 is asphalt's 9%
    // utility runs keep to their own line along a street, so the covers stand in rows
    const runs: [number, number, number][] = [[((S % 100) / 100 - 0.5) * s.h * 0.9, LAYER.waffle, 26], [(((S >>> 8) % 100) / 100 - 0.5) * s.h * 1.3, LAYER.vented, 44]];
    for (const [off, layer, gap] of runs) for (let t = R() * gap; t < s.L; t += gap * (0.75 + R() * 0.6)) {
      const [x, z] = at(t, Math.max(-s.h + 1, Math.min(s.h - 1, off))), collar = R(), spin = R() * 6.28, col = tone(); if (!mine(x, z) || !free(x, z, 0.5)) continue;
      if (collar < 0.55) D.patch(x, z, s.ux, s.uz, 1.5 + collar, 1.4 + collar * 0.8, LIFT, col, collar < 0.2 ? LAYER.patch : LAYER.patchSawn); // cut out and refilled round the frame
      D.stamp(x, z, Math.cos(spin), Math.sin(spin), 0.84, 0.84, LIFT + 0.004, IRON, layer, 0.55); put('manhole', x, z, 0.9);
    }
    for (let t = R() * 9; t < s.L; t += 8 + R() * 14) { const side = R() < 0.5 ? -1 : 1, [x, z] = at(t, side * (s.h - 1.6 - R() * 1.6)), r = R(); if (!mine(x, z) || !free(x, z, 0.3)) continue; D.stamp(x, z, s.ux, s.uz, 0.24, 0.24, LIFT + 0.004, IRON, LAYER.cap, 0.5); if (r < 0.4) D.stamp(x + s.ux * 0.5, z + s.uz * 0.5, nx, nz, 0.18, 0.18, LIFT + 0.004, IRON, LAYER.cap, 0.5); put('cap', x, z, 0.4); }
    // repairs: many small, some long; a cable cut runs along the lane or straight across to a building's service
    for (let t = R() * 8; t < s.L; t += 6 + R() * 15) {
      const w = 0.6 + R() * R() * 5, d = 0.45 + R() * R() * 2.3, pic = kind(), k = Math.floor(R() * 8), off = (R() * 2 - 1) * (s.h - 0.5 - d / 2), sq = (R() - 0.5) * 0.2, c = tone(), [x, z] = at(t, k < 5 ? (Math.floor((off + s.h) / lane) + 0.5) * lane - s.h + (R() < 0.5 ? -0.8 : 0.8) : off); R(); if (!mine(x, z) || !free(x, z, 0.2)) continue;
      D.patch(x, z, s.ux - s.uz * sq, s.uz + s.ux * sq, w, d, LIFT * 0.6, c, pic); counts.patch = (counts.patch ?? 0) + 1;
    }
    if (s.L > 24) {
      if (R() < 0.6) { const l = Math.min(s.L - 6, 10 + R() * 26), t = 3 + l / 2 + R() * (s.L - 6 - l), [x, z] = at(t, (R() * 2 - 1) * (s.h - 1.5)), c = tone(); if (mine(x, z)) { D.patch(x, z, s.ux, s.uz, l, 0.55 + R() * 0.35, LIFT * 0.4, c, LAYER.patchSawn); counts.cut = (counts.cut ?? 0) + 1; } }
      for (let t = 6 + R() * 18; t < s.L - 5; t += 22 + R() * 34) { const side = R() < 0.5 ? -1 : 1, l = s.h * (0.7 + R() * 0.9), off = side * (s.h - l / 2 - 0.05), [x, z] = at(t, off), w = 0.5 + R() * 0.3, c = tone(); if (mine(x, z) && !other(t, off, 2)) {
        // from a house to the main in the street, which was dug up at a square pit where the trench ends; never much darker than the road, or it lies there like a bar
        const m = Math.max(...c), k = m < 0.31 ? 0.31 / m : 1, g = c.map((v) => v * k) as RGB, e = off - side * (l / 2 - 0.1), [X, Z] = at(t, e), pic = kind(), bow = (n: number) => 0.1 * Math.sin(t * 3.7 + n * 2.3), n = Math.max(2, Math.round(l / 2.2));
        // dug by hand: each stretch a little off the last
        ends = false; for (let q = 0; q < n; q++) { const u0 = off - l / 2 + (l * q) / n, a = at(t + bow(q), u0 - 0.04), b = at(t + bow(q + 1), u0 + l / n + 0.04), d = Math.hypot(b[0] - a[0], b[1] - a[1]); D.patch((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (b[0] - a[0]) / d, (b[1] - a[1]) / d, d, w, LIFT * (0.5 + 0.004 * q), g.map((v) => v * (0.98 + 0.04 * (q % 2))) as RGB, pic); } ends = true;
        if (mine(X, Z)) D.patch(X, Z, nx, nz, w + 0.75, w + 0.55, LIFT * 0.52, g.map((v) => v * 1.05) as RGB, LAYER.patchWorn); counts.cut = (counts.cut ?? 0) + 1; } }
    }
    // where the paver laid one lane and came back for the next, a seam runs the whole block; tarred later
    if (s.L > 24) { const Q = seq(strHash(`paver|${Math.round(s.ax + ox)}|${Math.round(s.az + oz)}`)); if (Q() < 0.25) { const n = Math.max(2, Math.round(s.st.w / 3.4)), off = (1 + Math.floor(Q() * (n - 1))) * (s.st.w / n) - s.h + (Q() - 0.5) * 0.5, id = Math.floor(Q() * 900); for (let u = 0; u < s.L; u += 12) { const [mx, mz] = at(Math.min(s.L, u + 6), off); if (mine(mx, mz) && !other(u + 6, off, 4)) pour((q) => { const [x, z] = at(q, off + 0.09 * Math.sin(q * 0.31 + id) + 0.05 * Math.sin(q * 0.93 + id * 2)); return [x, z]; }, u, Math.min(s.L, u + 12), -s.uz, s.ux, id, 1.6, 0.4); } } }
    // tar run into the cracks, a wandering line
    for (let t = R() * 14; t < s.L - 4; t += 12 + R() * 22) {
      const l = 3 + R() * 9, across = R() < 0.3, x0 = (R() * 2 - 1) * (s.h - 1.2), n = Math.round(l / 1.1); let off = x0, tt = t; const [px, pz] = at(tt, off), u = R(); const flip = R() < 0.5 ? 1 : -1; if (!mine(px, pz)) continue;
      for (let k = 0; k < n; k++) { if (across) tt += (R() - 0.5) * 0.7; else off += (R() - 0.5) * 0.6; } // (its dice, so that nothing after it moves)
      { const Q = seq(strHash(`tar|${Math.round((px + ox) * 4)}|${Math.round((pz + oz) * 4)}`)), run = sealer(Q, undefined, 0.42), way = Math.atan2(s.uz, s.ux) + (across ? (x0 < 0 ? 1.57 : -1.57) : 0) + (Q() - 0.5) * 0.25, path = run(px, pz, way, l * (0.8 + u * 0.4)); for (let f = Math.floor(Q() * 2.6); f > 0; f--) { const p = path[Math.floor(path.length * (0.15 + Q() * 0.6))]; if (p) run(p[0], p[1], p[2] + flip * (0.6 + Q() * 0.6) * (f % 2 ? 1 : -1), 0.5 + Q() * 2); } }
      counts.tar = (counts.tar ?? 0) + 1;
    }
    for (let t = R() * 60; t < s.L; t += 34 + R() * 60) { const off = (Math.floor(R() * Math.round(s.st.w / lane)) + 0.5) * lane - s.h + (R() < 0.5 ? -0.8 : 0.8), [x, z] = at(t, off), w = 0.5 + R() * 0.45, sp = R() * 6.28; if (!mine(x, z) || !free(x, z, 0.5)) continue; D.stamp(x, z, Math.cos(sp), Math.sin(sp), w, w * 0.8, LIFT * 0.9, [0.95, 0.92, 0.87], LAYER.pothole, 0, 1); put('pothole', x, z, 0.4); }
    // oil where cars stand at the curb
    for (const side of [-1, 1]) for (let t = 4 + R() * 5; t < s.L - 4; t += 5.6 + R() * 1.4) { const r = R(), w = 0.5 + R() * 0.8, sp = R() * 6.28, off = side * (s.h - 1.25), [x, z] = at(t, off); if (r > 0.45 || !mine(x, z) || other(t, off, 3)) continue; D.stamp(x, z, Math.cos(sp), Math.sin(sp), w, w, LIFT * 0.7, [0.3, 0.3, 0.3], LAYER.stain); counts.oil = (counts.oil ?? 0) + 1; }
    // where they wait for the light: oil down the middle of each lane, thickest at the line, and now and then the two black marks of somebody who saw it late
    { const n = Math.max(1, Math.round(s.st.w / lane)); for (const [e, dir] of [[0, 1], [s.L, -1]] as const) { let t0 = e; while (Math.abs(t0 - e) < 22 && other(t0, 0, 0)) t0 += dir * 0.5; if (s.L < 34 || Math.abs(t0 - e) >= 22) continue; t0 += dir * 5.2;
      for (let k = 0; k < n; k++) { const off = (k + 0.5) * lane - s.h; if (Math.abs(off) > s.h - 2.6 && s.st.w > 9) continue; const len = 8 + R() * 8, dark = 0.34 + R() * 0.22; for (let u = 0; u < len; u += 2.4) { const [x, z] = at(t0 + dir * (u + 1.2), off + (R() - 0.5) * 0.16), v = Math.min(1, dark + (u / len) * 0.45), w = 0.34 + R() * 0.12; if (!mine(x, z) || !free(x, z, 0.3)) continue; D.rect(x, z, s.ux, s.uz, [[-1.35, 0.1], [1.35, 0.9]], [[-w, 0], [w, 1]], LIFT * 0.45, [v, v * 0.98, v * 0.95], LAYER.stain); counts.oil = (counts.oil ?? 0) + 1; }
        if (R() < 0.1) { const l = 3 + R() * 5; for (const h of [-0.72, 0.72]) { const [x, z] = at(t0 + dir * (l / 2 - 0.6), off + h); if (mine(x, z)) D.rect(x, z, s.ux, s.uz, [[-l / 2, 0], [l / 2, 1]], [[-0.1, 0], [0.1, 1]], LIFT * 0.58, [0.62, 0.61, 0.6], LAYER.tire); } } } } }
    // rubber where cars turn out of this street round a corner, and where they brake for it
    for (const side of [-1, 1]) { let was = other(0, side * (s.h - 2.4), 1); for (let t = 0.5; t < s.L; t += 0.5) { const now = other(t, side * (s.h - 2.4), 1); if (now === was) continue; was = now; const go = now ? 1 : -1;
      for (let k = 0; k < 3; k++) { const r = R(), rad = 5 + R() * 4.5, lane_ = s.h - 1.9 - R() * 1.1, dark = 0.8 + R() * 0.5, half_ = 0.72; if (r > 0.62) continue; const [mx, mz] = at(t, side * lane_); if (!mine(mx, mz)) continue;
        for (const off of r < 0.3 ? [0] : [-half_, half_]) { const rr = rad + off, n = 6, A = 0.35 + R() * 0.2, B = 1.2 + R() * 0.35, P: [number, number][] = []; for (let q = 0; q <= n; q++) { const a = A + ((B - A) * q) / n; P.push(at(t + go * (rr * Math.sin(a) - 1.5), side * (lane_ + rad - rr * Math.cos(a)))); } if (!P.every(([x, z]) => road(x, z)[0] > 0.4)) continue;
          for (let q = 0; q < n; q++) { const [ax, az] = P[q], [bx, bz] = P[q + 1], e = Math.hypot(bx - ax, bz - az); D.rect((ax + bx) / 2, (az + bz) / 2, (bx - ax) / e, (bz - az) / e, [[-e / 2, q / n], [e / 2, (q + 1) / n]], [[-0.11, 0], [0.11, 1]], LIFT * 0.55, [dark, dark, dark], LAYER.tire); } counts.tire = (counts.tire ?? 0) + 1; } } } }
    // catch basins, where the gutter reaches the crossing
    for (const side of [-1, 1]) { const off = side * (s.h - 0.31); let was = other(0, off, 6); for (let t = 0.5; t < s.L; t += 0.5) { const now = other(t, off, 6); if (now === was) continue; was = now; const [x, z] = at(t + (now ? -0.6 : 0.6), off); if (mine(x, z) && !built(x, z) && road(x, z, s.st.n)[0] < 0 && free(x, z, 0.5)) { D.stamp(x, z, s.ux, s.uz, 0.95, 0.6, LIFT + 0.004, IRON, LAYER.basin, 0.55); put('basin', x, z, 0.7); } } }

    /** one of the four groups in the litter picture, either way round: the newspaper sheet seldom, or it would repeat before the eye */
    const trash = (x: number, z: number, ux: number, uz: number, lift: number, rgb: RGB) => { const r = R(), g = r < 0.1 ? 1 : r < 0.4 ? 0 : r < 0.7 ? 2 : 3, a = R() < 0.5, b = R() < 0.5, w = 0.1375 * (0.9 + R() * 0.25); D.rect(x, z, ux, uz, [[-w, (g + +a) / 4], [w, (g + +!a) / 4]], [[-w * 2, +b], [w * 2, +!b]], lift, rgb, LAYER.scraps); };
    // what drifts against the curb and stays: sand, butts, crumbs, leaf bits, in long stretches with swept places between
    for (const side of [-1, 1]) for (let t = R() * 6; t < s.L; t += R() < 0.16 ? 3.5 + R() * 6 : 2.1) { const [x, z] = at(t, side * (s.h - 0.275)), v = 0.8 + R() * 0.35, a = R() < 0.5; if (!mine(x, z) || road(x, z, s.st.n)[0] > -0.5 || other(t, side * (s.h - 0.3), 1.2)) continue; D.rect(x, z, s.ux, s.uz, [[-1.1, +a], [1.1, +!a]], [[-0.275, side > 0 ? 0 : 1], [0.275, side > 0 ? 1 : 0]], LIFT, [v, v * 0.95, v * 0.86], LAYER.drift); counts.drift = (counts.drift ?? 0) + 1; }
    // the gutter's litter, trodden flat: paper and butts, and leaves where a tree stands near
    for (const side of [-1, 1]) for (let t = R() * 5; t < s.L; t += (1 + R() * R() * 9.5) / dirt(t)) { const r = R(), v = 0.6 + R() * 0.8, sp = (R() - 0.5) * 0.5, [x, z] = at(t, side * (s.h - 0.3 - R() * R() * 0.45)); if (!mine(x, z) || road(x, z, s.st.n)[0] > -0.5) continue; const tree = avoid.some((a) => a.r === 0.9 && Math.hypot(a.x - x, a.z - z) < 11), leaf = r < (tree ? 0.6 : 0.08); if (leaf && r < 0.25) D.stamp(x, z, s.ux - s.uz * sp, s.uz + s.ux * sp, 1.1, 0.55, LIFT * 1.1, [v, v * 0.8, v * 0.52], LAYER.leaves); if (!leaf) { const tn = R() * 6.28; trash(x, z, Math.cos(tn), Math.sin(tn), LIFT * 1.1, [v, v * (0.88 + R() * 0.1), v * (0.72 + R() * 0.22)]); } counts.litter = (counts.litter ?? 0) + 1; }
    // ---- the sidewalk by the curb
    D.base = WALK;
    // squares broken out and poured again in another gray, more of them by the crossings
    for (const side of [-1, 1]) for (let t = R() * 20; t < s.L; t += 18 + R() * 40) { const w = 1.0 + R() * 1.6, d = 0.8 + R() * 0.9, off = side * (s.h + CURB_TOP + d / 2 + R() * 1.1), [x, z] = at(t, off), v = R() < 0.6 ? 1.03 + R() * 0.1 : 0.87 + R() * 0.08, pic = (R(), LAYER.patchSawn) /* poured to a form: straight edges; a ragged one reads as damp */, e = [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]]; if (!mine(x, z) || !e.every(([a, b]) => { const [p, q] = at(t + a, off + b); return onWalk(p, q) && !built(p, q) && road(p, q)[0] < -CURB_TOP; }) || poured.some(([a, b, r]) => Math.hypot(a - x, b - z) < r + Math.hypot(w, d) / 2)) continue; poured.push([x, z, Math.hypot(w, d) / 2]); D.stamp(x, z, s.ux, s.uz, w, d, LIFT * 0.4, [v, v * 0.985, v * 0.955], pic, 0, 2.6); counts.cement = (counts.cement ?? 0) + 1; }
    for (const side of [-1, 1]) for (let t = R() * 8; t < s.L; t += (3.9 + R() * 12) / dirt(t)) { const r = R(), sp = R() * 6.28, [x, z] = at(t, side * (s.h + 0.45 + R() * 1.4)), wait = other(t, side * s.h, 9); if (!mine(x, z) || !onWalk(x, z) || built(x, z) || road(x, z)[0] > -0.6) continue; if (wait || r < 0.3) D.stamp(x, z, Math.cos(sp), Math.sin(sp), 1.2, 1.2, LIFT * 0.7, [1, 1, 1], LAYER.gum); if (r > 0.47) trash(x, z, Math.cos(sp), Math.sin(sp), LIFT * 0.8, PAPER[Math.floor(R() * PAPER.length)]); counts.walklitter = (counts.walklitter ?? 0) + 1; }
    if (s.st.n && SUBWAY.test(s.st.n)) for (const side of [-1, 1]) for (let t = R() * 30; t < s.L; t += 38 + R() * 26) { const w = 6 + R() * 3, off = side * (s.h + 1.45), [x, z] = at(t, off); if (t + w / 2 > s.L && s.L > 10) continue; const e = Array.from({ length: 9 }, (_, q) => (q / 8 - 0.5) * w); if (!mine(x, z) || !e.every((q) => { const [a, b] = at(t + q, off), [a2, b2] = at(t + q, off + side * 1.6); return onWalk(a, b) && !built(a, b) && !built(a2, b2) && free(a, b, 0.95) && road(a, b)[0] < -0.4; })) continue;
      const m = Math.max(2, Math.round(w / 1.55)); for (let k = 0; k < m; k++) { const [a, b] = at(t - w / 2 + (w * (k + 0.5)) / m, off); D.tiled(a, b, s.ux, s.uz, w / m - 0.09, 1.25, 0.5, LIFT + 0.002, IRON, LAYER.grating, 0.4); } for (const q of e) { const [a, b] = at(t + q, off); taken.push({ x: a, z: b, r: 0.9 }); } counts.grating = (counts.grating ?? 0) + 1; }
    for (const side of [-1, 1]) for (let t = R() * 12; t < s.L; t += 9 + R() * 16) { const r = R(), off = side * (s.h + 0.55 + R() * 0.5), [x, z] = at(t, off); if (!mine(x, z) || !onWalk(x, z) || built(x, z) || road(x, z)[0] > -0.35 || !free(x, z, 0.35)) continue; if (r < 0.4) { D.stamp(x, z, s.ux, s.uz, 0.42, 0.42, LIFT + 0.002, IRON, LAYER.chute, 0.5); put('chute', x, z, 0.35); } else { D.stamp(x, z, s.ux, s.uz, 0.2, 0.2, LIFT + 0.002, IRON, LAYER.cap, 0.5); put('cap', x, z, 0.25); } }
    D.base = 0;
  }

  // open asphalt where streets cross at a slant (FIELDS) belongs to no street's own run above: sixty years of digging show there most. Lanes milled and laid again
  // in one go, trenches from curb to curb with their covers, square repairs, oil where the cars wait. Its own dice, so nothing elsewhere moves
  for (const s of segs) {
    if (!s.st.field || s.st.w < 9) continue; const R = seq(strHash(`field|${Math.round(s.ax + ox)}|${Math.round(s.az + oz)}`)), P = (t: number, off: number): V2 => [s.ax + s.ux * t - s.uz * off, s.az + s.uz * t + s.ux * off];
    const all = (x: number, z: number, ux: number, uz: number, w: number, d: number, m = 0.4) => mine(x, z) && [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 1], [0, -1]].every(([a, b]) => road(x + (ux * a * w) / 2 - (uz * b * d) / 2, z + (uz * a * w) / 2 + (ux * b * d) / 2)[0] > m), n = (k: string) => { counts[k] = (counts[k] ?? 0) + 1; };
    const tone = (a: number, b: number): RGB => { const v = a + R() * (b - a); return [v * 0.985, v * 0.935, v * 0.885]; }, area = s.L * s.st.w, big: Avoid[] = [], apart = (x: number, z: number, r: number) => big.every((q) => Math.hypot(q.x - x, q.z - z) > q.r + r);
    for (let k = Math.round(area / 260 + 0.4); k > 0; k--) for (let go = 0; go < 6; go++) { const l = 7 + R() * 11, w = 2.7 + R() * 0.9, [x, z] = P(R() * s.L, (R() - 0.5) * (s.st.w - w)), q = (R() - 0.5) * 0.12, c = R() < 0.5 ? tone(0.235, 0.275) : tone(0.34, 0.4), ux = s.ux - s.uz * q, uz = s.uz + s.ux * q; if (!apart(x, z, l * 0.42) || !all(x, z, ux, uz, l, w)) continue; big.push({ x, z, r: l * 0.42 }); D.patch(x, z, ux, uz, l, w, LIFT * 0.3, c, LAYER.patchSawn); n('laid'); break; }
    for (let k = Math.max(1, Math.round(s.L / 26)); k > 0; k--) { const t = R() * s.L, a = 1.2 + R() * 0.7, ux = s.ux * Math.cos(a) - s.uz * Math.sin(a), uz = s.uz * Math.cos(a) + s.ux * Math.sin(a), l = s.st.w * (0.6 + R() * 0.35), w = 0.6 + R() * 0.45, [x, z] = P(t, 0); if (!all(x, z, ux, uz, l, w, 0.1)) continue; D.patch(x, z, ux, uz, l, w, LIFT * 0.45, R() < 0.6 ? tone(0.18, 0.26) : tone(0.4, 0.5), LAYER.patchSawn); n('cut');
      for (const e of [-0.36, 0.3]) { const cx = x + ux * l * e, cz = z + uz * l * e, sp = R() * 6.28; if (!mine(cx, cz) || !free(cx, cz, 0.6)) continue; D.patch(cx, cz, ux, uz, 1.7 + R() * 0.5, 1.6 + R() * 0.4, LIFT * 0.8, tone(0.2, 0.42), LAYER.patch); D.stamp(cx, cz, Math.cos(sp), Math.sin(sp), 0.84, 0.84, LIFT + 0.004, IRON, R() < 0.6 ? LAYER.waffle : LAYER.vented, 0.55); put('manhole', cx, cz, 0.9); } }
    for (let k = Math.round(area / 55); k > 0; k--) { const [x, z] = P(R() * s.L, (R() - 0.5) * (s.st.w - 2)), w = 0.7 + R() * R() * 2.6, d = 0.6 + R() * 1.3, q = (R() - 0.5) * 0.3; if (!free(x, z, 0.7) || !all(x, z, s.ux, s.uz, w, d)) continue; D.patch(x, z, s.ux - s.uz * q, s.uz + s.ux * q, w, d, LIFT * 0.6, tone(0.18, 0.5), [LAYER.patchWorn, LAYER.patchSawn, LAYER.patch][Math.floor(R() * 3)]); taken.push({ x, z, r: 0.7 }); n('patch'); }
    for (let k = Math.round(area / 45); k > 0; k--) { const [x, z] = P(R() * s.L, (R() - 0.5) * (s.st.w - 2)), w = 0.5 + R() * 0.9, sp = R() * 6.28; if (!mine(x, z) || road(x, z)[0] < 0.6) continue; D.stamp(x, z, Math.cos(sp), Math.sin(sp), w, w * (0.6 + R() * 0.4), LIFT * 0.85, [0.5, 0.49, 0.47], LAYER.stain, 0, 0.6); n('oil'); }
  }
  // ---- along the building line
  D.base = WALK;
  for (const m of o.marks ?? []) {
    const x = m.x - ox, z = m.z - oz; if (!mine(x, z) || !onWalk(x, z)) continue; const R = seq(Math.floor(hash(m.x, m.z) * 1e9)); let gx = road(x + 0.3, z)[0] - road(x - 0.3, z)[0], gz = road(x, z + 0.3)[0] - road(x, z - 0.3)[0]; const g = Math.hypot(gx, gz) || 1; gx /= g; gz /= g; // toward the road
    if (m.kind === 'hydrant') { const v = 0.9 + R() * 0.5; D.stamp(x, z, 1, 0, 1.3, 1.3, LIFT * 0.5, [v * 0.9, v * 0.85, v * 0.78], LAYER.stain); if (R() < 0.7) D.stamp(x + gx * 0.3, z + gz * 0.3, gx, gz, 1.1, 0.7, LIFT * 0.6, [v * 1.5, v * 1.0, v * 0.66], LAYER.stain); }
    else if (m.kind === 'bags' || m.kind === 'trashcan') { // what leaks and rubs off under a heap put out twice a week, run a little toward the gutter; it also holds the thing to the ground
      const v = 0.03 + R() * 0.06, big = m.kind === 'bags' ? 1.6 : 1.1; D.stamp(x + gx * 0.08, z + gz * 0.08, gx, gz, big * (1.05 + R() * 0.3), big, LIFT * 0.5, [v, v * 0.96, v * 0.9], LAYER.stain); if (m.kind === 'bags') D.stamp(x, z, gz, -gx, 1.15, 1.05, LIFT * 0.6, [v, v * 0.96, v * 0.9], LAYER.stain); }
    else for (let k = 0; k < 5; k++) { const a = x - gx * (0.5 + R() * 1.6) - gz * (R() - 0.5) * 4, b = z - gz * (0.5 + R() * 1.6) + gx * (R() - 0.5) * 4, sp = R() * 6.28; if (mine(a, b) && onWalk(a, b) && !built(a, b)) D.stamp(a, b, Math.cos(sp), Math.sin(sp), 1.3, 1.3, LIFT * 0.7, [1, 1, 1], LAYER.gum); }
    counts.marks = (counts.marks ?? 0) + 1;
  }
  { const seen = new Set<string>(), A = o.drips ?? []; for (let k = 0; k < A.length; k += 4) { const x = A[k] + A[k + 2] * 0.12, z = A[k + 1] + A[k + 3] * 0.12, id = `${Math.round(x * 2)},${Math.round(z * 2)}`; if (seen.has(id)) continue; seen.add(id); const q = hash(x + ox, z + oz, 9), w = 0.5 + q * 0.5; if (q > 0.6 || !mine(x, z) || !onWalk(x, z) || built(x, z)) continue; D.stamp(x, z, Math.cos(q * 40), Math.sin(q * 40), w, w, LIFT * 0.6, [1, 0.92, 0.8], LAYER.drips); counts.drips = (counts.drips ?? 0) + 1; } }
  // under a sidewalk shed nobody hoses and no rain rinses: a trodden gray lane, coffee and spit, black drips in rows below the deck's joints and at the curb's edge, rust round every post, plaster dust and mud along the fence
  for (const q of SHEDS) {
    const near_ = q.line.some(([x, z]) => Math.max(Math.abs(x - ox), Math.abs(z - oz)) < half + 130); if (!near_) continue; const R = seq(q.seed * 977 + 5);
    for (const p of shedPosts(q)) { const x = p.x - ox, z = p.z - oz, w = 0.42 + R() * 0.3, v = 0.5 + R() * 0.3, sp = R() * 6.28; if (mine(x, z) && onWalk(x, z)) { D.stamp(x, z, Math.cos(sp), Math.sin(sp), w, w, LIFT * 0.55, [v * 1.5, v * 0.85, v * 0.5], LAYER.stain); counts.shed = (counts.shed ?? 0) + 1; } }
    runs(q.line).forEach((r, k) => { const deep = q.depth[k], P = (s: number, d: number): V2 => [r.a[0] + r.t[0] * s + r.n[0] * d - ox, r.a[1] + r.t[1] * s + r.n[1] * d - oz], put = (s: number, d: number, w: number, l: number, layer: number, v: number, along = true, warm = 0.94) => { const [x, z] = P(s, d); if (!mine(x, z) || !onWalk(x, z) || built(x, z)) return; D.stamp(x, z, along ? r.t[0] : r.n[0], along ? r.t[1] : r.n[1], w, l, LIFT * (0.45 + R() * 0.3), [v, v * (0.98 + warm) / 2, v * warm], layer); counts.shed = (counts.shed ?? 0) + 1; };
      for (let s = 1; s < r.len; s += 1.5 + R() * 1.4) { put(s, deep - 0.32 + (R() - 0.5) * 0.2, 0.6 + R() * 0.5, 0.45 + R() * 0.3, LAYER.drips, 0.45 + R() * 0.3); if (R() < 0.8) put(s + R(), deep * (0.2 + R() * 0.6), 0.9 + R() * 1.1, 0.8 + R() * 0.9, LAYER.stain, 0.3 + R() * 0.5); if (R() < 0.35) put(s + R(), deep * (0.3 + R() * 0.45), 1.2, 1.2, LAYER.gum, 1); }
      // strips that are dark on one side and thin out to the other: from the fence, both ways from the middle of the walk, in from the posts
      const wash = (s: number, from: number, to: number, v: number) => { const w = Math.abs(to - from) / 2, [x, z] = P(s + 1.1, (from + to) / 2); if (!mine(x, z) || !onWalk(x, z) || built(x, z)) return; const up = (r.t[0] * r.n[1] - r.t[1] * r.n[0] > 0) !== (to > from); D.rect(x, z, r.t[0], r.t[1], [[-1.1, s / 2.5], [1.1, (s + 2.2) / 2.5]], up ? [[-w, 0], [w, 1]] : [[-w, 1], [w, 0]], LIFT * 0.3, [v, v * 0.97, v * 0.93], LAYER.soot); counts.shed = (counts.shed ?? 0) + 1; };
      for (let s = 0; s < r.len; s += 2.2) { const v = 0.8 + R() * 0.3, c = deep * (0.5 + Math.sin(s * 0.19 + q.seed) * 0.05); wash(s, 0.02, 0.95, v); wash(s, c, c - deep * 0.32, v * 1.25); wash(s, c, c + deep * 0.32, v * 1.25); wash(s, deep - 0.05, deep - 0.6, v); } });
  }
  for (const b of data.buildings) if (b.minHeight <= 0) front(b);
  function front(b: BuildingRec) {
    const r = b.rings[0], n = r.length / 2; let area = 0; for (let k = 0; k < n; k++) { const j = (k + 1) % n; area += r[2 * k] * r[2 * j + 1] - r[2 * j] * r[2 * k + 1]; } const sg = area > 0 ? 1 : -1;
    for (let k = 0; k < n; k++) {
      const j = (k + 1) % n, x0 = r[2 * k], z0 = r[2 * k + 1], dx = r[2 * j] - x0, dz = r[2 * j + 1] - z0, L = Math.hypot(dx, dz); if (L < 3.5) continue;
      const ux = dx / L, uz = dz / L, nx = sg * uz, nz = -sg * ux, at = (s: number, d: number): V2 => [x0 + ux * s + nx * d, z0 + uz * s + nz * d], [mx, mz] = at(L / 2, 1.2);
      if (!mine(mx, mz) || !onWalk(mx, mz) || built(mx, mz)) continue; const [rd] = road(mx, mz); if (rd > -0.8 || rd < -9) continue; // street fronts only
      // every way in, of the shells and of the walk-in shops: nothing lies across one but its own worn, dirty step
      const doors: [number, number][] = [];
      for (const q of data.doors) { const px = q.x - x0, pz = q.z - z0, s = px * ux + pz * uz; if (Math.abs(px * nx + pz * nz) < 1.2 && s > -1 && s < L + 1) doors.push([s, q.width / 2]); }
      for (const q of o.openings?.(b.id, x0 + ox, z0 + oz, x0 + dx + ox, z0 + dz + oz) ?? []) if (q.kind === 'door' || q.kind === 'alcove') doors.push([(q.s0 + q.s1) / 2, (q.s1 - q.s0) / 2]);
      const R = seq(b.id * 31 + k), clear = (s: number, h: number) => s - h > 0.3 && s + h < L - 0.3 && doors.every(([ds, dw]) => Math.abs(ds - s) > dw + h + 0.35);
      // soot and mop water along the foot of the wall, between the doors
      { const d = 0.75 + R() * 0.55, v = 0.6 + R() * 0.5, cut = [...doors].sort((a, b) => a[0] - b[0]); let from = 0.02; const strip = (a: number, b: number) => { if (b - a < 0.5) return; const [x, z] = at((a + b) / 2, d / 2 + 0.008), l = b - a, n = Math.max(1, Math.ceil(l / 2.5)); if (!onWalk(x, z)) return; D.rect(x, z, ux, uz, Array.from({ length: n + 1 }, (_, q): V2 => [-l / 2 + (l * q) / n, (a + (l * q) / n) / 2]), sg > 0 ? [[-d / 2, 0], [d / 2, 1]] : [[-d / 2, 1], [d / 2, 0]], LIFT * 0.3, [v, v * 0.98, v * 0.94], LAYER.soot); counts.soot = (counts.soot ?? 0) + 1; }; for (const [s, w] of cut) { strip(from, Math.min(L, s - w)); from = Math.max(from, s + w); } strip(from, L - 0.02); }
      for (const [s, w] of doors) { if (R() < 0.88) { const [gx, gz] = at(s + (R() - 0.5) * 1.2, 0.95 + R() * 0.9), sp = R() * 6.28, g = 1.3 + R() * 0.5; if (mine(gx, gz) && onWalk(gx, gz)) D.stamp(gx, gz, Math.cos(sp), Math.sin(sp), g, g, LIFT * 0.6, [1, 1, 1], LAYER.gum); } const deep = 1.5 + R(), [x, z] = at(s, deep / 2 + 0.05), v = 0.75 + R() * 0.5; if (mine(x, z)) { D.stamp(x, z, ux, uz, w * 2 + 0.9 + R() * 0.6, deep, LIFT * 0.5, [v, v * 0.97, v * 0.92], LAYER.stain); counts.doorstain = (counts.doorstain ?? 0) + 1; } }
      const loft = b.style === Style.CastIronLoft || b.style === Style.MasonryLoft, shop = loft || b.style === Style.Tenement || b.style === Style.LowCommercial || b.style === Style.Generic;
      if (!shop) continue;
      if (loft && b.year < 1915 && R() < 0.35) for (let s = 1.6; s < L - 1.6; s += 3.1) { const [x, z] = at(s, 0.75); if (clear(s, 1.35) && mine(x, z) && free(x, z, 1.2)) { D.tiled(x, z, ux, uz, 2.6, 1.05, 0.6, LIFT, [1, 0.99, 0.95], LAYER.vault, 0.1); put('vault', x, z, 1.1); } }
      const named = HATCHES.map(([hx, hz]) => { const px = hx - ox - x0, pz = hz - oz - z0; return Math.abs(px * nx + pz * nz) < 1 ? px * ux + pz * uz : -1; }).filter((t) => t > 1 && t < L - 1).map((t) => [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 7, -7, 8, -8].map((o) => t + o).find((q) => clear(q, 0.87) && free(...at(q, 1), 0.95)) ?? -1).filter((t) => t > 0);
      for (let s = named.length ? named[0] : 1.4 + R() * 3, first = named.length > 0; s < L - 1.4; s += 7 + R() * 9, first = false) {
        if (!first && R() > 0.62) continue; const w = 1.25 + R() * 0.45, d = 1.35 + R() * 0.45, [x, z] = at(s, d / 2 + 0.12); if (!clear(s, w / 2) || !mine(x, z) || !free(x, z, 0.9) || road(x, z)[0] > -d / 2 - 1.3) continue;
        const v = 1.2 + R() * 0.7, c: RGB = R() < 0.35 ? [v * 1.25, v * 0.85, v * 0.62] : [v, v * 0.98, v * 0.95]; // rust, or bare and painted steel
        if (R() < 0.75) { const [a, e] = at(s, d * 0.9 + 0.05); D.stamp(a, e, ux, uz, w * 1.9, d * 1.8, LIFT * 0.4, [0.9, 0.82, 0.72], LAYER.stain); } // what gets hauled up out of it
        D.rect(x, z, ux, uz, [[-w / 2 - 0.07, 0.45], [w / 2 + 0.07, 0.5]], [[-d / 2 - 0.07, 0.45], [d / 2 + 0.07, 0.5]], LIFT * 0.8, [0.5, 0.48, 0.45], LAYER.plate, 0.4); // the iron frame, then two leaves with a gap between
        for (const h of [-1, 1]) { const [a, e] = [x + ux * h * (w / 4), z + uz * h * (w / 4)]; D.tiled(a, e, ux, uz, w / 2 - 0.018, d, 0.4, LIFT + 0.002, c, LAYER.plate, 0.45); }
        put('cellar', x, z, 0.95);
      }
    }
  }
  // nothing stands on a clean spot: round every pole's and box's foot the broom misses, dogs stop, rust and rain run down
  D.base = WALK; for (const a of avoid) if (a.r < 0.46 && mine(a.x, a.z) && onWalk(a.x, a.z) && !built(a.x, a.z)) { const q = seq(strHash(`foot|${Math.round((a.x + ox) * 10)}|${Math.round((a.z + oz) * 10)}`)), t = q() * 6.28, w = a.r * 1.6 + 0.42 + q() * 0.3, v = 0.42 + q() * 0.25; D.stamp(a.x, a.z, Math.cos(t), Math.sin(t), w, w * (0.85 + q() * 0.3), LIFT * 0.5, [v, v * 0.95, v * 0.88], LAYER.stain); counts.foot = (counts.foot ?? 0) + 1; }
  // ---- where crowds wait (streets/places.ts)
  D.base = WALK;
  for (const p of PLACES) { if (p.kind === 'slabs') continue;
    const R = seq(strHash(`${p.kind}${'ax' in p ? p.ax + p.az : 'x0' in p ? p.x0 + p.z0 : p.x + p.z}`)), ok = (x: number, z: number) => mine(x, z) && onWalk(x, z) && !built(x, z) && free(x, z, 0.25) && !KEEP.some(([x0, x1, z0, z1]) => x + ox > x0 && x + ox < x1 && z + oz > z0 && z + oz < z1);
    const bit = (x: number, z: number, lift: number) => { const g = R(), k = g < 0.14 ? 1 : g < 0.42 ? 0 : g < 0.72 ? 2 : 3, t = R() * 6.28, w = 0.1375 * (0.9 + R() * 0.3), c = PAPER[Math.floor(R() * PAPER.length)], v = 0.85 + R() * 0.25, a = R() < 0.5, b = R() < 0.5; if (!ok(x, z)) return; D.rect(x, z, Math.cos(t), Math.sin(t), [[-w, (k + +a) / 4], [w, (k + +!a) / 4]], [[-w * 2, +b], [w * 2, +!b]], lift, [c[0] * v, c[1] * v, c[2] * v], LAYER.scraps); counts.places = (counts.places ?? 0) + 1; };
    const leaf = (x: number, z: number) => { let q = R() * 100, i = 0; while (i < LEAVES.length - 1 && (q -= LEAVES[i][5]) > 0) i++; const [u0, v0, u1, v1, tints] = LEAVES[i], t = R() * 6.28, w = (u1 - u0) * 0.6, h = (v1 - v0) * 0.6, c = tints[Math.floor(R() * tints.length)], v = 0.5 + R() * 0.36; if (!ok(x, z)) return; D.rect(x, z, Math.cos(t), Math.sin(t), [[-w, u0], [w, u1]], [[-h, 1 - v0], [h, 1 - v1]] /* the picture's top row is v 1 */, LIFT * 1.2, [c[0] * v, c[1] * v, c[2] * v], LAYER.handbills); counts.places = (counts.places ?? 0) + 1; };
    if (p.kind === 'stains') for (let k = 0; k < p.n; k++) {
      const a = R() * 6.28, d = Math.pow(R(), 0.7), x = p.x - ox + Math.cos(a) * d * p.rx, z = p.z - oz + Math.sin(a) * d * p.rz, t = R() * 6.28, q = R(), w = 1 + R() * R() * 2.6, v = 0.5 + R() * 0.45; if (!ok(x, z)) continue;
      if (q < 0.45) D.stamp(x, z, Math.cos(t), Math.sin(t), 1.2, 1.2, LIFT * 0.7, [1, 1, 1], LAYER.gum); else for (const o of [0, 0.3]) { const e = t + o * 5, u = x + o * Math.cos(t), y = z + o * Math.sin(t); if (o === 0 || ok(u, y)) D.stamp(u, y, Math.cos(e), Math.sin(e), w * (1.25 - o), w * (1.25 - o), LIFT * (0.4 + o * 0.4), [v, v * 0.94, v * 0.86], q < 0.85 ? LAYER.stain : LAYER.drips); } // spilled on again and again
      if (R() < 0.6) bit(x + R() - 0.5, z + R() - 0.5, LIFT); counts.places = (counts.places ?? 0) + 1;
    }
    else if (p.kind === 'worn') {
      if (p.x1 - ox < -half || p.x0 - ox > half || p.z1 - oz < -half || p.z0 - oz > half) continue; const filth = p.filth ?? 1, w = p.x1 - p.x0, h = p.z1 - p.z0, many = (each: number) => Math.round((w * h) / each), at = (): V2 => [p.x0 - ox + R() * w, p.z0 - oz + R() * h];
      for (let k = many(30); k > 0; k--) { const [x, z] = at(), a = 1.52 * (R() < 0.7 ? 1 : 2), b = 1.52 * (R() < 0.8 ? 1 : 2), v = (R() < 0.55 ? 1.04 + R() * 0.12 : 0.83 + R() * 0.1) * (filth > 1 ? 0.76 : 1), q = R(), t = R() < 0.5; if (ok(x, z) && ok(x - a / 2, z - b / 2) && ok(x + a / 2, z + b / 2) && poured.every(([X, Z, r]) => Math.hypot(X - x, Z - z) > r + Math.hypot(a, b) / 2)) { poured.push([x, z, Math.hypot(a, b) / 2]); D.patch(x, z, t ? 1 : 0, t ? 0 : 1, t ? a : b, t ? b : a, LIFT * 0.4, [v, v * (0.97 + q * 0.03), v * (0.93 + q * 0.06)], (R(), LAYER.patchSawn), 2.7); counts.places = (counts.places ?? 0) + 1; } }
      for (let k = many(17 / filth); k > 0; k--) { const [x, z] = at(), t = R() * 6.28; if (ok(x, z)) D.stamp(x, z, Math.cos(t), Math.sin(t), 1.2, 1.2, LIFT * 0.7, [1, 1, 1], LAYER.gum); }
      if (filth > 1) for (let k = many(26 / filth); k > 0; k--) { const [x, z] = at(), t = R() * 6.28, d = 0.7 + R() * R() * 1.8, v = 0.3 + R() * 0.5; if (ok(x, z)) { D.stamp(x, z, Math.cos(t), Math.sin(t), d, d * (0.5 + R() * 0.5), LIFT * (0.4 + R() * 0.2), [v, v * 0.93, v * 0.84], R() < 0.75 ? LAYER.stain : LAYER.drips); counts.places = (counts.places ?? 0) + 1; } }
      // papers gather at the wall and the curb, fewer where the feet go
      const along = w > h ? w : h, edge = (t: number, e: number, s: boolean): V2 => (w > h ? [p.x0 - ox + t, (s ? p.z0 + e : p.z1 - e) - oz] : [(s ? p.x0 + e : p.x1 - e) - ox, p.z0 - oz + t]);
      if (filth <= 1) for (let k = many(22); k > 0; k--) { const [x, z] = at(); bit(x, z, LIFT); }
      else { // swept there by feet and drafts: a few pieces lie about, the rest in heaps at the wall and the curb, one over the other
        for (let k = many(11 / filth); k > 0; k--) { const [x, z] = at(); if (k % 3) leaf(x, z); else bit(x, z, LIFT); }
        for (const s of [true, false]) for (let t = R() * 4; t < along; t += 1.6 + R() * R() * 9 / filth) { const [gx, gz] = edge(t, -0.7, s); if (onWalk(gx, gz) && !built(gx, gz)) continue; /* the wall stands back here: nothing stops what blows along */ const n = 2 + Math.floor(R() * 5), wide = 0.35 + R() * 0.8; for (let k = 0; k < n; k++) { const [x, z] = edge(t + (R() + R() - 1) * wide, 0.12 + R() * R() * 0.75, s); if (R() < 0.62) leaf(x, z); else bit(x, z, LIFT * (1 + k * 0.1)); } }
        // the gray drift of dust, butts and splinters along both, with its thick edge outward
        for (const s of [true, false]) for (let t = 1.1; t < along; t += 2.12) { const [gx, gz] = edge(t, -0.7, s); if (R() > 0.55 || (onWalk(gx, gz) && !built(gx, gz))) continue; const [x, z] = edge(t, 0.4, s), v = 0.75 + R() * 0.4, f = R() < 0.5, d = s ? 1 : -1; if (ok(x, z)) { D.rect(x, z, w > h ? d : 0, w > h ? 0 : -d, [[-1.06, +f], [1.06, +!f]], [[-0.4, 1], [0.4, 0]], LIFT * 0.9, [v, v * 0.95, v * 0.86], LAYER.drift); counts.places = (counts.places ?? 0) + 1; } }
      }
      for (let k = filth > 1 ? 0 : Math.max(1, many(420)); k > 0; k--) { const [x, z] = at(), t = (w > h ? 0 : Math.PI / 2) + (R() - 0.5) * 0.35, c = Math.cos(t), s = Math.sin(t), l = 4 + R() * 7, v = 1 + R() * 0.5; // where the show's trucks and the sweeper turn
        for (const o of [-0.8, 0.8]) for (let u = -l / 2; u < l / 2; u += 1.1) { const a = x + c * (u + 0.55) - s * o, b = z + s * (u + 0.55) + c * o; if (ok(a, b)) D.rect(a, b, c, s, [[-0.55, (u + l / 2) / l], [0.55, (u + l / 2 + 1.1) / l]], [[-0.11, 0], [0.11, 1]], LIFT * 0.55, [v, v, v], LAYER.tire); } }
    }
    else if (p.kind === 'damp') for (let k = 0; k < p.n; k++) { const u = (k + R()) / p.n, x = p.ax - ox + (p.bx - p.ax) * u, z = p.az - oz + (p.bz - p.az) * u + (R() - 0.5) * p.w, t = R() * 6.28, d = 1.3 + R() * 1.5, v = 0.3 + R() * 0.3; if (ok(x, z)) { D.stamp(x, z, Math.cos(t), Math.sin(t), d, d * (0.6 + R() * 0.4), LIFT * 0.45, [v, v, v], LAYER.stain); counts.places = (counts.places ?? 0) + 1; } }
    else if (p.kind === 'line') { const L = Math.hypot(p.bx - p.ax, p.bz - p.az), ux = (p.bx - p.ax) / L, uz = (p.bz - p.az) / L; for (let t = R(); t < L; t += 0.3 + R() * R() * 3.4) { const o = (R() - 0.5) * 0.7; bit(p.ax - ox + ux * t - uz * o, p.az - oz + uz * t + ux * o, LIFT); } }
    else for (let a = R() * 0.05; a < 6.283; a += (R() < 0.3 ? 5 + R() * 9 : 2.12) / p.r) { // the drift of butts and dirt with its thick edge to the wall, and single pieces on it
      const c = Math.cos(a), s = Math.sin(a), x = p.x - ox + c * (p.r + 0.42), z = p.z - oz + s * (p.r + 0.42), v = 0.85 + R() * 0.4, f = R() < 0.5; if (R() < 0.75) bit(x + c * R() * 0.5 - s * (R() - 0.5), z + s * R() * 0.5 + c * (R() - 0.5), LIFT * 1.1);
      if (!ok(x, z)) continue; D.rect(x, z, s, -c, [[-1.06, +f], [1.06, +!f]], [[-0.4, 1], [0.4, 0]], LIFT * 0.9, [v, v * 0.95, v * 0.86], LAYER.drift); counts.places = (counts.places ?? 0) + 1;
    }
  }
  // ---- the garment trade's freight doors: snippets, thread and pattern paper swept out and walked about, wrapping paper, a soiled sill, oil where the trucks stand
  for (const [fx, fz, yaw, w] of FREIGHT) {
    const x0 = fx - ox, z0 = fz - oz; if (Math.abs(x0) > half + 8 || Math.abs(z0) > half + 8) continue; const R = seq(strHash(`freight${fx}|${fz}`)), nx = Math.sin(yaw), nz = Math.cos(yaw), at = (s: number, o: number): V2 => [x0 + nz * s + nx * o, z0 - nx * s + nz * o], busy = 0.6 + R() * 0.8;
    for (let k = 0; k < 19 * busy; k++) { // thickest by the sill, thinning to the curb and along the wall
      const o = 0.25 + R() * R() * 4.2, s = (R() + R() - 1) * (w * 0.5 + 2.2 + o * 0.5), [x, z] = at(s, o), q = R(), t = R() * 6.28, h = 0.1375 * (0.9 + R() * 0.4), a = R() < 0.5, b = R() < 0.5, cloth = R() < 0.72, g = cloth ? (q < 0.14 ? 1 : q < 0.43 ? 0 : q < 0.76 ? 2 : 3) : (q < 0.3 ? 1 : 3), c = cloth ? (g === 1 ? [1.25, 1.1, 0.82] as RGB : CLOTH[Math.floor(R() * CLOTH.length)]) : PAPER[Math.floor(R() * 4)];
      if (!mine(x, z) || !onWalk(x, z) || built(x, z) || !free(x, z, 0.2)) continue; D.rect(x, z, Math.cos(t), Math.sin(t), [[-h, (g + +a) / 4], [h, (g + +!a) / 4]], [[-h * 2, +b], [h * 2, +!b]], LIFT, c, cloth ? LAYER.cloth : LAYER.scraps); counts.garment = (counts.garment ?? 0) + 1;
    }
    for (let k = 0; k < 3; k++) { const [x, z] = at((R() - 0.5) * w, 0.6 + R() * 1.6), t = R() * 6.28, d = 1.1 + R() * 0.9, v = 0.5 + R() * 0.4; if (mine(x, z) && onWalk(x, z) && !built(x, z) && free(x, z, 0.3)) D.stamp(x, z, Math.cos(t), Math.sin(t), d, d, LIFT * 0.45, [v, v * 0.95, v * 0.88], LAYER.stain); }
    // out from the door to the parking lane
    D.base = 0; for (let o = 2; o < 12; o += 0.25) { const [x, z] = at((R() - 0.5) * 2, o); if (road(x, z)[0] < 1.1) continue; const t = R() * 6.28, d = 1.2 + R() * 0.8; if (mine(x, z) && free(x, z, 0.4)) D.stamp(x, z, Math.cos(t), Math.sin(t), d, d, LIFT * 0.6, [0.42, 0.4, 0.38], LAYER.stain); break; } D.base = WALK;
  }
  return { curb, decals: D.finish(), counts, covers: new Float32Array(covers) };
}
