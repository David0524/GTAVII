/**
 * What lies in the street, per chunk (streets, 2026-12-24). Pure data, runs in the chunk worker, no three.js.
 *   curb    real curbstones along every raised edge: a 17 cm top, a worn nose, a 15 cm face, one stone about 1.8 m long
 *   decals  flat things on the ground, one mesh: covers, catch basins, valve caps, patches, cable cuts, tar seams, potholes, oil;
 *           on the sidewalk cellar doors, vault lights, subway gratings, coal chutes, stains at doors
 * Placement is by street and seeded by position, so a chunk's neighbor agrees with it. Nothing here collides or stands up: covers
 * and doors are flush. Places taken by furniture, trees and stairs come in through `avoid`.
 */
import type { ChunkData, BuildingRec } from '../../shared/chunkFormat';
import { GroundKind, Style } from '../../shared/chunkFormat';
import type { HeightFn, MeshArrays } from '../meshBuilder';
import type { Span } from '../openings';

export interface DressStreet { n?: string; w: number; p: number[]; g?: number }
export interface Avoid { x: number; z: number; r: number }
/** decal: x picture (LAYER), y the picture's turn (radians), z metalness, w surface: 0 as drawn, 1 stony (asphalt grain is laid over it) */
export interface DecalArrays { position: Float32Array; normal: Float32Array; uv: Float32Array; color: Float32Array; decal: Float32Array; index: Uint32Array }
export interface Dressing { curb: MeshArrays; decals: DecalArrays; counts: Record<string, number> }
/** cover pictures, in the order of tools/streets/coverArt.py */
export const LAYER = { waffle: 0, vented: 1, grating: 2, plate: 3, vault: 4, basin: 5, cap: 6, patch: 7, tar: 8, pothole: 9, stain: 10, chute: 11 } as const;
export const COVER_LAYERS = ['0_cover_waffle', '1_cover_vented', '2_grating', '3_plate', '4_vault_light', '5_basin', '6_cap', '7_patch', '8_tar', '9_pothole', '10_stain', '11_chute'];
/** facade.x of the curbstones in the ground material: y meters along its stone plus ten times a random number, z meters round the profile from the back of the top, w stone: < 0 steel-nosed */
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

class Decals {
  p: number[] = []; uv: number[] = []; c: number[] = []; d: number[] = []; i: number[] = [];
  /** the ground the next pieces lie on: 0 the roadway, WALK the sidewalk */
  base = 0;
  constructor(private hf: HeightFn) {}
  /** one quad; pts and uvs in order around it, any winding */
  quad(pts: V2[], uvs: V2[], y: number, rgb: RGB, layer: number, turn: number, metal: number, stony: number) {
    const v = this.p.length / 3, up = (pts[1][0] - pts[0][0]) * (pts[2][1] - pts[0][1]) - (pts[1][1] - pts[0][1]) * (pts[2][0] - pts[0][0]) < 0;
    pts.forEach(([x, z], k) => { this.p.push(x, this.hf(x, z) + this.base + y, z); this.uv.push(uvs[k][0], uvs[k][1]); this.c.push(...rgb); this.d.push(layer, turn, metal, stony); });
    if (up) this.i.push(v, v + 1, v + 2, v, v + 2, v + 3); else this.i.push(v, v + 2, v + 1, v, v + 3, v + 2);
  }
  /** a rectangle at (x, z), `ux,uz` its long direction. `us`/`vs`: picture coordinates at its cut lines; long pieces are cut so they follow the ground */
  rect(x: number, z: number, ux: number, uz: number, cuts: V2[], cross: V2[], y: number, rgb: RGB, layer: number, metal = 0, stony = 0) {
    const at = (a: number, b: number): V2 => [x + ux * a - uz * b, z + uz * a + ux * b], turn = Math.atan2(uz, ux);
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
  patch(x: number, z: number, ux: number, uz: number, w: number, d: number, y: number, rgb: RGB) {
    const E = 0.24, c = (l: number): V2[] => { if (l < 2.2 * E) return [[-l / 2, 0], [0, 0.5], [l / 2, 1]]; const m = l - 2 * E, n = Math.max(1, Math.round(m / 1.9)), o: V2[] = [[-l / 2, 0]]; for (let k = 0; k <= n; k++) o.push([-l / 2 + E + (m * k) / n, k % 2 ? 0.8 : 0.2]); o.push([l / 2, n % 2 ? 1 : 0]); return o; };
    this.rect(x, z, ux, uz, c(w), c(d), y, rgb, LAYER.patch, 0, 1);
  }
  finish(): DecalArrays { const n = new Float32Array(this.p.length); for (let k = 1; k < n.length; k += 3) n[k] = 1; return { position: new Float32Array(this.p), normal: n, uv: new Float32Array(this.uv), color: new Float32Array(this.c), decal: new Float32Array(this.d), index: new Uint32Array(this.i) }; }
}

/** the curb's section from the back of its top round to below the gutter: [out past the edge, height above the road, normal out, normal up] */
const PROFILE: [number, number, number, number][] = [[-CURB_TOP, WALK + LIFT, 0, 1], [-0.028, WALK + LIFT, 0, 1], [-0.004, WALK - 0.004, 0.5, 0.866], [0.012, WALK - 0.028, 0.94, 0.34], [0.018, -0.04, 1, 0.03]];
const ROUND = [0, CURB_TOP - 0.028, CURB_TOP, CURB_TOP + 0.03, CURB_TOP + 0.19];

function curbs(data: ChunkData, half: number, hf: HeightFn, ox: number, oz: number, wide: (x: number, z: number) => number, counts: Record<string, number>): MeshArrays {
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
          const s0 = (e.L * s) / stones, s1 = (e.L * (s + 1)) / stones, wx = e.x + e.dx * (s0 + s1) / 2 + ox, wz = e.z + e.dz * (s0 + s1) / 2 + oz, q = hash(wx, wz), steel = road >= 15 ? hash(Math.floor(wx / 60), Math.floor(wz / 60), 3) < 0.6 : hash(Math.floor(wx / 60), Math.floor(wz / 60), 3) < 0.12;
          const sink = steel ? 0 : (hash(wx, wz, 1) - 0.4) * 0.011, chip = !steel && hash(wx, wz, 2) < 0.4, C = 0.1 + 0.25 * hash(wx, wz, 4), at = s0 + 0.15 + hash(wx, wz, 5) * Math.max(0, s1 - s0 - C - 0.3);
          const st = chip && s1 - s0 > C + 0.35 ? [s0, at, at + C * 0.45, at + C, s1] : [s0, s1]; // a broken-off bit of nose
          const v0 = p.length / 3;
          st.forEach((t, c) => {
            const d: V2 = t < 0.001 ? m0 : t > e.L - 0.001 ? m1 : [e.nx, e.nz], x = e.x + e.dx * t, z = e.z + e.dz * t, broke = st.length === 5 && c === 2 ? 1 : 0, y0 = hf(x, z);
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

const IRON: RGB = [1, 0.95, 0.9], TAR: RGB = [0.44, 0.42, 0.405];
/** subways under the avenues in 1974 whose vents open in the sidewalk */
const SUBWAY = /^(Broadway|6th Avenue|7th Avenue|8th Avenue|Lexington Avenue|Park Avenue South)$/;

export function buildDressing(data: ChunkData, size: number, hf: HeightFn, ox: number, oz: number, o: { streets: DressStreet[]; avoid?: Avoid[]; vents?: { x: number; z: number }[]; openings?: (id: number, x0: number, z0: number, x1: number, z1: number) => Span[] }): Dressing {
  const half = size / 2, counts: Record<string, number> = {}, D = new Decals(hf), mine = (x: number, z: number) => Math.abs(x) < half && Math.abs(z) < half;
  const avoid = (o.avoid ?? []).map((a) => ({ x: a.x - ox, z: a.z - oz, r: a.r })).filter((a) => Math.abs(a.x) < half + 6 && Math.abs(a.z) < half + 6);
  const taken: Avoid[] = [], free = (x: number, z: number, r: number) => avoid.every((a) => Math.hypot(a.x - x, a.z - z) > a.r + r) && taken.every((a) => Math.hypot(a.x - x, a.z - z) > a.r + r);
  const put = (what: string, x: number, z: number, r: number) => { counts[what] = (counts[what] ?? 0) + 1; taken.push({ x, z, r }); };
  // street segments near this chunk, chunk-local
  const segs: { ax: number; az: number; ux: number; uz: number; L: number; h: number; st: DressStreet; first: boolean }[] = [];
  for (const st of o.streets) { if (st.g) continue; for (let k = 2; k < st.p.length; k += 2) { const ax = st.p[k - 2] - ox, az = st.p[k - 1] - oz, bx = st.p[k] - ox, bz = st.p[k + 1] - oz, m = half + 24; if (Math.max(ax, bx) < -m || Math.min(ax, bx) > m || Math.max(az, bz) < -m || Math.min(az, bz) > m) continue; const L = Math.hypot(bx - ax, bz - az); if (L < 0.5) continue; segs.push({ ax, az, ux: (bx - ax) / L, uz: (bz - az) / L, L, h: st.w / 2, st, first: k === 2 }); } }
  /** distance inside the roadway (+) of any street but `not`; and that street's width */
  const road = (x: number, z: number, not?: string): [number, number] => { let d = -99, w = -1; for (const s of segs) { if (not !== undefined && s.st.n === not) continue; const t = Math.min(s.L, Math.max(0, (x - s.ax) * s.ux + (z - s.az) * s.uz)), e = s.h - Math.hypot(x - s.ax - s.ux * t, z - s.az - s.uz * t); if (e > d) { d = e; w = s.st.w; } } return [d, w]; };
  const curb = curbs(data, half, hf, ox, oz, (x, z) => { const [d, w] = road(x - ox, z - oz); return d > 0.15 ? w : -1; }, counts);
  const slabs = data.ground.filter((g) => g.kind === GroundKind.Sidewalk || g.kind === GroundKind.Plaza), onWalk = (x: number, z: number) => slabs.some((g) => inRing(x, z, g.rings[0]) && !g.rings.slice(1).some((r) => inRing(x, z, r)));
  const bb = data.buildings.map((b) => { const r = b.rings[0]; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let k = 0; k < r.length; k += 2) { x0 = Math.min(x0, r[k]); x1 = Math.max(x1, r[k]); z0 = Math.min(z0, r[k + 1]); z1 = Math.max(z1, r[k + 1]); } return [x0, x1, z0, z1]; });
  const built = (x: number, z: number) => data.buildings.some((b, k) => x >= bb[k][0] && x <= bb[k][1] && z >= bb[k][2] && z <= bb[k][3] && inRing(x, z, b.rings[0]));

  // ---- the roadway. Under 23rd Street's steam the covers are vented, where weather's plumes come up
  for (const v of o.vents ?? []) { const x = v.x - ox, z = v.z - oz; if (mine(x, z)) { D.stamp(x, z, 1, 0, 0.84, 0.84, LIFT + 0.004, IRON, LAYER.vented, 0.55); put('manhole', x, z, 0.6); } }
  for (const s of segs) {
    const nx = -s.uz, nz = s.ux, R = seq(strHash(`${s.st.n ?? ''}|${Math.round(s.ax + ox)}|${Math.round(s.az + oz)}`)), S = strHash(s.st.n ?? ''), at = (t: number, off: number): V2 => [s.ax + s.ux * t + nx * off, s.az + s.uz * t + nz * off];
    const lane = s.st.w / Math.max(2, Math.round(s.st.w / 3.5)), tone = (): RGB => { const v = R() < 0.55 ? 0.24 + R() * 0.1 : 0.34 + R() * 0.12; return [v * 0.92, v * 0.9, v * 0.875]; };
    const other = (t: number, off: number, m: number) => { const [x, z] = at(t, off); return road(x, z, s.st.n)[0] > -m; }; // in or by a crossing
    // the picture's own middle tone is 0.30, so a patch at 0.3 is asphalt's 9%
    // utility runs keep to their own line along a street, so the covers stand in rows
    const runs: [number, number, number][] = [[((S % 100) / 100 - 0.5) * s.h * 0.9, LAYER.waffle, 26], [(((S >>> 8) % 100) / 100 - 0.5) * s.h * 1.3, LAYER.vented, 44]];
    for (const [off, layer, gap] of runs) for (let t = R() * gap; t < s.L; t += gap * (0.75 + R() * 0.6)) {
      const [x, z] = at(t, Math.max(-s.h + 1, Math.min(s.h - 1, off))), collar = R(), spin = R() * 6.28, col = tone(); if (!mine(x, z) || !free(x, z, 0.5)) continue;
      if (collar < 0.55) D.patch(x, z, s.ux, s.uz, 1.5 + collar, 1.4 + collar * 0.8, LIFT, col); // cut out and refilled round the frame
      D.stamp(x, z, Math.cos(spin), Math.sin(spin), 0.84, 0.84, LIFT + 0.004, IRON, layer, 0.55); put('manhole', x, z, 0.9);
    }
    for (let t = R() * 9; t < s.L; t += 8 + R() * 14) { const side = R() < 0.5 ? -1 : 1, [x, z] = at(t, side * (s.h - 1.6 - R() * 1.6)), r = R(); if (!mine(x, z) || !free(x, z, 0.3)) continue; D.stamp(x, z, s.ux, s.uz, 0.24, 0.24, LIFT + 0.004, IRON, LAYER.cap, 0.5); if (r < 0.4) D.stamp(x + s.ux * 0.5, z + s.uz * 0.5, nx, nz, 0.18, 0.18, LIFT + 0.004, IRON, LAYER.cap, 0.5); put('cap', x, z, 0.4); }
    // repairs: many small, some long; a cable cut runs along the lane or straight across to a building's service
    for (let t = R() * 8; t < s.L; t += 6 + R() * 15) {
      const w = 0.7 + R() * R() * 4.5, d = 0.5 + R() * 1.5, k = Math.floor(R() * 8), off = (R() * 2 - 1) * (s.h - 0.5 - d / 2), sq = (R() - 0.5) * 0.09, c = tone(), [x, z] = at(t, k < 5 ? (Math.floor((off + s.h) / lane) + 0.5) * lane - s.h + (R() < 0.5 ? -0.8 : 0.8) : off); R(); if (!mine(x, z) || !free(x, z, 0.2)) continue;
      D.patch(x, z, s.ux - s.uz * sq, s.uz + s.ux * sq, w, d, LIFT * 0.6, c); counts.patch = (counts.patch ?? 0) + 1;
    }
    if (s.L > 24) {
      if (R() < 0.6) { const l = Math.min(s.L - 6, 10 + R() * 26), t = 3 + l / 2 + R() * (s.L - 6 - l), [x, z] = at(t, (R() * 2 - 1) * (s.h - 1.5)), c = tone(); if (mine(x, z)) { D.patch(x, z, s.ux, s.uz, l, 0.55 + R() * 0.35, LIFT * 0.4, c); counts.cut = (counts.cut ?? 0) + 1; } }
      for (let t = 6 + R() * 18; t < s.L - 5; t += 22 + R() * 34) { const side = R() < 0.5 ? -1 : 1, l = s.h * (0.7 + R() * 0.9), off = side * (s.h - l / 2 - 0.05), [x, z] = at(t, off), w = 0.5 + R() * 0.3, c = tone(); if (mine(x, z) && !other(t, off, 2)) { D.patch(x, z, nx, nz, l, w, LIFT * 0.5, c); counts.cut = (counts.cut ?? 0) + 1; } }
    }
    // tar run into the cracks, a wandering line
    for (let t = R() * 14; t < s.L - 4; t += 12 + R() * 22) {
      const l = 3 + R() * 9, across = R() < 0.3, x0 = (R() * 2 - 1) * (s.h - 1.2), n = Math.round(l / 1.1); let off = x0, tt = t, [px, pz] = at(tt, off), u = R(); if (!mine(px, pz)) continue;
      for (let k = 0; k < n; k++) { if (across) { off += x0 < 0 ? 1 : -1; tt += (R() - 0.5) * 0.7; } else { tt += 1.1; off += (R() - 0.5) * 0.6; } if (Math.abs(off) > s.h - 0.5) break; const [qx, qz] = at(tt, off), e = Math.hypot(qx - px, qz - pz); D.rect((px + qx) / 2, (pz + qz) / 2, (qx - px) / e, (qz - pz) / e, [[-e / 2 - 0.03, u], [e / 2 + 0.03, u + 0.9]], [[-0.15, 0], [0.15, 1]], LIFT * 0.8, TAR, LAYER.tar); u += 0.9; px = qx; pz = qz; }
      counts.tar = (counts.tar ?? 0) + 1;
    }
    for (let t = R() * 60; t < s.L; t += 34 + R() * 60) { const off = (Math.floor(R() * Math.round(s.st.w / lane)) + 0.5) * lane - s.h + (R() < 0.5 ? -0.8 : 0.8), [x, z] = at(t, off), w = 0.5 + R() * 0.45, sp = R() * 6.28; if (!mine(x, z) || !free(x, z, 0.5)) continue; D.stamp(x, z, Math.cos(sp), Math.sin(sp), w, w * 0.8, LIFT * 0.9, [0.95, 0.92, 0.87], LAYER.pothole, 0, 1); put('pothole', x, z, 0.4); }
    // oil where cars stand at the curb
    for (const side of [-1, 1]) for (let t = 4 + R() * 5; t < s.L - 4; t += 5.6 + R() * 1.4) { const r = R(), w = 0.5 + R() * 0.8, sp = R() * 6.28, off = side * (s.h - 1.25), [x, z] = at(t, off); if (r > 0.45 || !mine(x, z) || other(t, off, 3)) continue; D.stamp(x, z, Math.cos(sp), Math.sin(sp), w, w, LIFT * 0.7, [0.3, 0.3, 0.3], LAYER.stain); counts.oil = (counts.oil ?? 0) + 1; }
    // catch basins, where the gutter reaches the crossing
    for (const side of [-1, 1]) { const off = side * (s.h - 0.31); let was = other(0, off, 6); for (let t = 0.5; t < s.L; t += 0.5) { const now = other(t, off, 6); if (now === was) continue; was = now; const [x, z] = at(t + (now ? -0.6 : 0.6), off); if (mine(x, z) && !built(x, z) && road(x, z, s.st.n)[0] < 0 && free(x, z, 0.5)) { D.stamp(x, z, s.ux, s.uz, 0.95, 0.6, LIFT + 0.004, IRON, LAYER.basin, 0.55); put('basin', x, z, 0.7); } } }

    // ---- the sidewalk by the curb
    D.base = WALK;
    if (s.st.n && SUBWAY.test(s.st.n)) for (const side of [-1, 1]) for (let t = R() * 30; t < s.L; t += 38 + R() * 26) { const w = 6 + R() * 3, off = side * (s.h + 1.45), [x, z] = at(t, off); if (t + w / 2 > s.L && s.L > 10) continue; const e = Array.from({ length: 9 }, (_, q) => (q / 8 - 0.5) * w); if (!mine(x, z) || !e.every((q) => { const [a, b] = at(t + q, off), [a2, b2] = at(t + q, off + side * 1.6); return onWalk(a, b) && !built(a, b) && !built(a2, b2) && free(a, b, 0.95) && road(a, b)[0] < -0.4; })) continue;
      const m = Math.max(2, Math.round(w / 1.55)); for (let k = 0; k < m; k++) { const [a, b] = at(t - w / 2 + (w * (k + 0.5)) / m, off); D.tiled(a, b, s.ux, s.uz, w / m - 0.09, 1.25, 0.5, LIFT + 0.002, IRON, LAYER.grating, 0.4); } for (const q of e) { const [a, b] = at(t + q, off); taken.push({ x: a, z: b, r: 0.9 }); } counts.grating = (counts.grating ?? 0) + 1; }
    for (const side of [-1, 1]) for (let t = R() * 12; t < s.L; t += 9 + R() * 16) { const r = R(), off = side * (s.h + 0.55 + R() * 0.5), [x, z] = at(t, off); if (!mine(x, z) || !onWalk(x, z) || built(x, z) || road(x, z)[0] > -0.35 || !free(x, z, 0.35)) continue; if (r < 0.4) { D.stamp(x, z, s.ux, s.uz, 0.42, 0.42, LIFT + 0.002, IRON, LAYER.chute, 0.5); put('chute', x, z, 0.35); } else { D.stamp(x, z, s.ux, s.uz, 0.2, 0.2, LIFT + 0.002, IRON, LAYER.cap, 0.5); put('cap', x, z, 0.25); } }
    D.base = 0;
  }

  // ---- along the building line
  D.base = WALK;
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
      for (const [s, w] of doors) { const [x, z] = at(s, 0.55 + R() * 0.3), v = 0.75 + R() * 0.5; if (mine(x, z)) { D.stamp(x, z, ux, uz, w * 2 + 0.9 + R() * 0.6, 1.5 + R(), LIFT * 0.5, [v, v * 0.97, v * 0.92], LAYER.stain); counts.doorstain = (counts.doorstain ?? 0) + 1; } }
      const loft = b.style === Style.CastIronLoft || b.style === Style.MasonryLoft, shop = loft || b.style === Style.Tenement || b.style === Style.LowCommercial || b.style === Style.Generic;
      if (!shop) continue;
      if (loft && b.year < 1915 && R() < 0.35) for (let s = 1.6; s < L - 1.6; s += 3.1) { const [x, z] = at(s, 0.75); if (clear(s, 1.35) && mine(x, z) && free(x, z, 1.2)) { D.tiled(x, z, ux, uz, 2.6, 1.05, 0.6, LIFT, [1, 0.99, 0.95], LAYER.vault, 0.1); put('vault', x, z, 1.1); } }
      for (let s = 1.4 + R() * 3; s < L - 1.4; s += 7 + R() * 9) {
        if (R() > 0.62) continue; const w = 1.25 + R() * 0.45, d = 1.35 + R() * 0.45, [x, z] = at(s, d / 2 + 0.12); if (!clear(s, w / 2) || !mine(x, z) || !free(x, z, 0.9) || road(x, z)[0] > -d / 2 - 1.3) continue;
        const v = 1.2 + R() * 0.7, c: RGB = R() < 0.35 ? [v * 1.25, v * 0.85, v * 0.62] : [v, v * 0.98, v * 0.95]; // rust, or bare and painted steel
        D.rect(x, z, ux, uz, [[-w / 2 - 0.07, 0.45], [w / 2 + 0.07, 0.5]], [[-d / 2 - 0.07, 0.45], [d / 2 + 0.07, 0.5]], LIFT * 0.8, [0.5, 0.48, 0.45], LAYER.plate, 0.4); // the iron frame, then two leaves with a gap between
        for (const h of [-1, 1]) { const [a, e] = [x + ux * h * (w / 4), z + uz * h * (w / 4)]; D.tiled(a, e, ux, uz, w / 2 - 0.018, d, 0.4, LIFT + 0.002, c, LAYER.plate, 0.45); }
        put('cellar', x, z, 0.95);
      }
    }
  }
  return { curb, decals: D.finish(), counts };
}
