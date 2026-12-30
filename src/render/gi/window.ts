/**
 * The boxes of baked light that follow the player (docs/GI_STREAMING.md). One texture of fixed size holds three of them:
 *   near    street, 1 m probes, from the blocks' full files
 *   far     street, 4 m probes, from their boot files: a ring of real light round the near box
 *   walls   4 m probes from 6 m up
 *   high    8 m probes from 8 m up, from the boot files: the walls beyond
 * A probe's texel depends only on its place in the WORLD (lattice index modulo the box), so when a box moves everything that
 * stays inside keeps its texel and its value, and only what came in is new. One extra column and row repeat the first, for the
 * filter. Pure; runs in the worker, and its CPU lookup is the shader's twin.
 */
import { INCANDESCENT_GAIN, INCANDESCENT_RANGE, LAMP_RANGE } from '../../world/lampField';
import { fromS8, GROUND_RANGE, groundOf, LAYER_BYTES, SKY_BYTES, sunBlend, type GiGrid, type GiHeader } from './format';
import { FADE, pack, powerOf, unpackE, type GiLight, type GiRecords } from './relight';

export type BoxName = 'near' | 'far' | 'walls' | 'high';
export interface Box { name: BoxName; /** probes across, up, across */ dims: [number, number, number]; cell: [number, number, number]; /** first probe's height above the ground */ y: number; /** texel of channel 0's probe (0, 0, 0), and the step to the next channel */ base: [number, number, number]; step: [number, number, number] }
/** the ground rows (y) of the near and far boxes, and the texture's size */
export const TEX = { w: 257, h: 45, d: 257 + 129 + 65, groundNear: 39, groundFar: 44 };
export const BOXES: Record<BoxName, Box> = {
  near: { name: 'near', dims: [256, 13, 256], cell: [1, 1, 1], y: -3.5, base: [0, 0, 0], step: [0, 13, 0] },
  far: { name: 'far', dims: [128, 7, 128], cell: [4, 2, 4], y: -3, base: [0, 0, 257], step: [0, 7, 0] },
  high: { name: 'high', dims: [64, 12, 64], cell: [8, 8, 8], y: 8, base: [0, 0, 386], step: [65, 0, 0] },
  walls: { name: 'walls', dims: [84, 23, 84], cell: [4, 4, 4], y: 6, base: [0, 21, 257], step: [85, 0, 0] },
};
export const NAMES = Object.keys(BOXES) as BoxName[];
/** lattice index of the probe at world coordinate v (probes stand at (n + 1/2) cells) */
export const latticeOf = (v: number, cell: number) => Math.round(v / cell - 0.5);
export const mod = (a: number, n: number) => ((a % n) + n) % n;
/** first lattice index of each box, x and z */
const LUM = [0.2126, 0.7152, 0.0722];
export type Place = Record<BoxName, [number, number]>;
/** the boxes round (x, z), moved in whole steps of `step` metres */
export function placeAt(x: number, z: number, step = 32): Place {
  const c = [Math.round(x / step) * step, Math.round(z / step) * step];
  return Object.fromEntries(NAMES.map((n) => { const b = BOXES[n]; return [n, [0, 1].map((e) => Math.round(c[e] / b.cell[0] - b.dims[0] / 2))]; })) as Place;
}
/** a loaded block: its header and records, and the ground under its FINE street columns */
export interface Block { header: GiHeader; rec: GiRecords; ground: Uint8Array }

const jitter = (x: number, y: number, z: number) => { let h = Math.imul(x ^ Math.imul(y, 0x27d4eb2d) ^ Math.imul(z, 0x165667b1), 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

/**
 * Mixes the light of now into the boxes at `at`. Each box takes a probe from the first block in its list that has it: list the
 * best source first. Probes shut inside buildings get `L.fill`/`L.ground`. A column no block covers is left at coverage 0: the shader
 * uses the analytic light there. Returns the sun's share and a bit per near probe that light reaches.
 */
export function fillBoxes(src: Record<BoxName, Block[]>, at: Place, L: GiLight, out: Uint8Array): { sunShare: number; open: Uint8Array } {
  const open = new Uint8Array((BOXES.near.dims[0] * BOXES.near.dims[1] * BOXES.near.dims[2]) / 8); let sunY = 0, allY = 0, cd = 0; const cc = [0, 0, 0], T: number[] = Array(12).fill(0), inside = L.fill.map((f, c) => [(f + L.ground[c]) / 2, (f - L.ground[c]) / 2]);
  const put = (B: Box, ix: number, iy: number, iz: number, a: number[], b: number[], jt: number) => {
    const tx = mod(ix, B.dims[0]), tz = mod(iz, B.dims[2]); pack(a, b, cc, cd, jt, T);
    for (let c = 0; c < 3; c++) {
      const v0 = T[c * 4], v1 = T[c * 4 + 1], v2 = T[c * 4 + 2], v3 = T[c * 4 + 3];
      for (let rz = 0; rz < (tz ? 1 : 2); rz++) for (let rx = 0; rx < (tx ? 1 : 2); rx++) {
        const o = (((B.base[2] + c * B.step[2] + tz + rz * B.dims[2]) * TEX.h + B.base[1] + c * B.step[1] + iy) * TEX.w + B.base[0] + c * B.step[0] + tx + rx * B.dims[0]) * 4;
        out[o] = v0; out[o + 1] = v1; out[o + 2] = v2; out[o + 3] = v3;
      }
    }
  };
  const a = [0, 0, 0], b = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  for (const name of NAMES) {
    const B = BOXES[name], [nx, ny, nz] = B.dims, [px, pz] = at[name], v = name === 'walls' || name === 'high' ? 1 : 0, done = new Uint8Array(nx * nz), shut = new Uint8Array(nx * nz); // columns filled; those inside a building at a person's height
    const rows = Array.from({ length: ny }, (_, j) => { const t = Math.min(1, Math.max(0, (B.y + j * B.cell[1] - FADE[0]) / (FADE[1] - FADE[0]))); return 1 - (L.skyFade ?? 0) * t * t * (3 - 2 * t); });
    for (const { header: h, rec, ground } of src[name]) {
      const g = h.grids[v]; if (g.cell.some((c, e) => c !== B.cell[e])) continue; // (another resolution: not this box's)
      const { mask, sky, layers } = rec[v], [gx, gy, gz] = g.dims, ox = latticeOf(g.origin[0], g.cell[0]), oz = latticeOf(g.origin[2], g.cell[2]);
      const i0 = Math.max(0, px - ox), i1 = Math.min(gx, px + nx - ox), k0 = Math.max(0, pz - oz), k1 = Math.min(gz, pz + nz - oz); if (i0 >= i1 || k0 >= k1) continue;
      const bl = sunBlend(h.sunKeys, L.minutes), li = (n: string) => h.layers.findIndex((l) => l.name === n), use: [number, number, number, number, boolean][] = []; let first = 99; // from here on: lamps and windows
      const add = (n: string, r: number, gg: number, bb: number, sun = false) => { const i = li(n); if (i >= 0 && layers[i]) use.push([i, r, gg, bb, sun]); };
      if (L.sun[1] > 1e-5) { add(`sun${bl.i}`, L.sun[0] * (1 - bl.t), L.sun[1] * (1 - bl.t), L.sun[2] * (1 - bl.t), true); if (bl.t > 0) add(`sun${bl.j}`, L.sun[0] * bl.t, L.sun[1] * bl.t, L.sun[2] * bl.t, true); }
      first = use.length; if (L.lamps > 0) add('lamps', L.lamps, L.lamps, L.lamps); if (L.shops) { add('shops', L.shops, L.shops, L.shops); const d = L.shops * (L.shopsDirect ?? 1); if (d > 0) add('shopsDirect', d, d, d); }
      const skyB = li('skyB'), pk = use.map((u) => h.layers[u[0]].peak / 65025), skyPk = skyB >= 0 && layers[skyB] ? h.layers[skyB].peak / 65025 : 0;
      const rank = ranks(mask, gx * gy), power = L.dark?.length ? Float32Array.from({ length: gx * gz }, (_, q) => powerOf(L.dark, g.origin[0] + (q % gx) * g.cell[0], g.origin[2] + Math.floor(q / gx) * g.cell[2])) : null;
      for (let k = k0; k < k1; k++) for (let j = 0; j < Math.min(gy, ny); j++) {
        let p = (k * gy + j) * gx + i0, r = rank[k] - 1; for (let e = k * gy * gx; e < p; e++) r += (mask[e >> 3] >> (e & 7)) & 1;
        const hk = rows[j];
        for (let i = i0; i < i1; i++, p++) {
          const cx = ox + i - px, cz = oz + k - pz, col = cz * nx + cx, seen = (mask[p >> 3] >> (p & 7)) & 1; if (seen) r++;
          if (done[col] === 2) continue; done[col] = 1; if (!seen && j === CHEST) shut[col] = 255;
          cc[0] = cc[1] = cc[2] = cd = 0; if (!seen) for (let c = 0; c < 3; c++) { a[c] = inside[c][0]; b[c * 3] = b[c * 3 + 2] = 0; b[c * 3 + 1] = inside[c][1]; }
          else {
            const s = r * SKY_BYTES, vis = sky[s] / 255, vx = vis * fromS8(sky[s + 1]), vy = vis * fromS8(sky[s + 2]), vz = vis * fromS8(sky[s + 3]);
            for (let c = 0; c < 3; c++) { const S = L.sky[c] * hk; a[c] = vis * S; b[c * 3] = vx * S; b[c * 3 + 1] = vy * S; b[c * 3 + 2] = vz * S; cc[c] = vis * fromS8(sky[s + 4]) * S; cd += vis * fromS8(sky[s + 5]) * S * LUM[c]; }
            const o = r * LAYER_BYTES;
            for (let m = -1; m < use.length; m++) {
              const q = m < 0 ? layers[skyB] : layers[use[m][0]]; if (!q) continue; const W = power && m >= first ? power[k * gx + i] : 1; if (!W) continue; const P = m < 0 ? skyPk : pk[m], dx = fromS8(q[o + 3]), dy = fromS8(q[o + 4]), dz = fromS8(q[o + 5]), d2 = fromS8(q[o + 6]), d3 = fromS8(q[o + 7]);
              if (m >= 0 && use[m][4] && name === 'near') sunY += q[o + 1] * q[o + 1] * P * use[m][2];
              for (let c = 0; c < 3; c++) { const e = q[o + c] * q[o + c] * P * (m < 0 ? L.sky[c] * hk : (use[m][1 + c] as number)) * W; a[c] += e; b[c * 3] += e * dx; b[c * 3 + 1] += e * dy; b[c * 3 + 2] += e * dz; cc[c] += e * d2; cd += e * d3 * LUM[c]; }
            }
            if (name === 'near') { allY += a[1]; const q = (mod(oz + k, nz) * ny + j) * nx + mod(ox + i, nx); open[q >> 3] |= 1 << (q & 7); }
          }
          put(B, ox + i, j, oz + k, a, b, jitter(ox + i, j, oz + k));
        }
      }
      // these columns are taken: a later block doesn't write over them. And the ground under them
      for (let k = k0; k < k1; k++) for (let i = i0; i < i1; i++) {
        const col = (oz + k - pz) * nx + ox + i - px; if (done[col] === 2) continue; done[col] = 2;
        if (v === 0) writeGround(B, ox + i, oz + k, groundUnder(h, ground, g, i, k), cover(g, B, src[name], ox + i, oz + k), shut[col], out);
      }
    }
    if (v === 0) for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) if (!done[k * nx + i]) writeGround(B, px + i, pz + k, 0, 0, 0, out);
  }
  return { sunShare: allY > 0 ? sunY / allY : 0, open };
}
/** the street box's row 1.5 m up */
const CHEST = 5;
/** metres over which a block's light hands over to the analytic light at an edge with no block beyond */
const EDGE = 12;
/** 0..255: how much of the baked light counts in this column */
function cover(g: GiGrid, B: Box, all: Block[], ix: number, iz: number): number {
  const v = 0, x = (ix + 0.5) * B.cell[0], z = (iz + 0.5) * B.cell[2], x0 = g.origin[0], z0 = g.origin[2], x1 = x0 + (g.dims[0] - 1) * g.cell[0], z1 = z0 + (g.dims[2] - 1) * g.cell[2];
  const has = (X: number, Z: number) => all.some(({ header: h }) => { const q = h.grids[v]; return q !== g && X >= q.origin[0] && Z >= q.origin[2] && X <= q.origin[0] + (q.dims[0] - 1) * q.cell[0] && Z <= q.origin[2] + (q.dims[2] - 1) * q.cell[2]; });
  let d = EDGE; for (const [e, X, Z] of [[x - x0, x0 - 2 * B.cell[0], z], [x1 - x, x1 + 2 * B.cell[0], z], [z - z0, x, z0 - 2 * B.cell[2]], [z1 - z, x, z1 + 2 * B.cell[2]]]) if (e < d && !has(X, Z)) d = Math.max(0, e);
  const t = d / EDGE; return Math.round(255 * t * t * (3 - 2 * t));
}
/** a boot file's 8 m wall probes on the walls box's 4 m lattice (records, once at load), so the box can take either file */
export function refineWalls(b: Block): Block {
  const g = b.header.grids[1], [nx, ny, nz] = g.dims, r = b.rec[1], G: GiGrid = { origin: g.origin.map((o, e) => o - g.cell[e] / 4) as GiGrid['origin'], cell: g.cell.map((c) => c / 2) as GiGrid['cell'], dims: [nx * 2, ny * 2 - 1, nz * 2] };
  const N = nx * ny * nz, place = new Int32Array(N).fill(-1); let n = 0; for (let p = 0; p < N; p++) if ((r.mask[p >> 3] >> (p & 7)) & 1) place[p] = n++;
  const [MX, MY, MZ] = G.dims, mask = new Uint8Array(Math.ceil((MX * MY * MZ) / 8)), from: number[][] = [];
  for (let k = 0, q = 0; k < MZ; k++) for (let j = 0; j < MY; j++) for (let i = 0; i < MX; i++, q++) {
    const ax = (i: number, n: number): [number, number, number] => { const f = Math.min(n - 1, Math.max(0, i / 2 - 0.25)), a = Math.floor(f); return [a, Math.min(n - 1, a + 1), f - a]; }, [x0, x1, u] = ax(i, nx), [y0, y1, v] = ax(j, ny), [z0, z1, w] = ax(k, nz), l: number[] = []; let s = 0;
    for (let m = 0; m < 8; m++) { const p = place[((m & 4 ? z1 : z0) * ny + (m & 2 ? y1 : y0)) * nx + (m & 1 ? x1 : x0)], e = (m & 1 ? u : 1 - u) * (m & 2 ? v : 1 - v) * (m & 4 ? w : 1 - w); if (p >= 0 && e > 1e-3) { l.push(p, e); s += e; } }
    if (s > 0) { for (let m = 1; m < l.length; m += 2) l[m] /= s; mask[q >> 3] |= 1 << (q & 7); from.push(l); }
  }
  const up = (d: Uint8Array | null, st: number) => { if (!d) return null; const o = new Uint8Array(from.length * st); from.forEach((l, i) => { for (let c = 0; c < st; c++) { let s = 0; for (let m = 0; m < l.length; m += 2) s += d[l[m] * st + c] * l[m + 1]; o[i * st + c] = s + 0.5; } }); return o; };
  const layers: (Uint8Array | null)[] = r.layers.map((l) => up(l, LAYER_BYTES)); // (asked again after the sun's hours change)
  return { header: { ...b.header, grids: [b.header.grids[0], G], fine: b.header.fine ?? b.header.grids }, rec: [b.rec[0], { mask, sky: up(r.sky, SKY_BYTES)!, layers }], ground: b.ground };
}
/** how many set bits come before each z slice */
function ranks(mask: Uint8Array, slice: number): Uint32Array {
  const n = Math.floor((mask.length * 8) / slice), o = new Uint32Array(n + 1); let r = 0;
  for (let k = 0, p = 0; k < n; k++) { o[k] = r; for (const e = p + slice; p < e; p++) r += (mask[p >> 3] >> (p & 7)) & 1; }
  return o;
}
/** height code under column (i, k) of grid g: read from the block's 1 m columns (nearest) */
function groundUnder(h: GiHeader, ground: Uint8Array, g: GiGrid, i: number, k: number): number {
  const f = (h.fine ?? h.grids)[0]; if (f === g) return ground[k * f.dims[0] + i];
  const x = Math.min(f.dims[0] - 1, Math.max(0, Math.round((g.origin[0] + i * g.cell[0] - f.origin[0]) / f.cell[0]))), z = Math.min(f.dims[2] - 1, Math.max(0, Math.round((g.origin[2] + k * g.cell[2] - f.origin[2]) / f.cell[2])));
  return ground[z * f.dims[0] + x];
}
function writeGround(B: Box, ix: number, iz: number, code: number, cov: number, shut: number, out: Uint8Array) {
  const tx = mod(ix, B.dims[0]), tz = mod(iz, B.dims[2]), y = B.name === 'near' ? TEX.groundNear : TEX.groundFar;
  for (let rz = 0; rz < (tz ? 1 : 2); rz++) for (let rx = 0; rx < (tx ? 1 : 2); rx++) { const o = (((B.base[2] + tz + rz * B.dims[2]) * TEX.h + y) * TEX.w + tx + rx * B.dims[0]) * 4; out[o] = code; out[o + 1] = cov; out[o + 2] = shut; }
}
/** the shader's lookup: texel coordinates of world (x, z) in box B, wrapped */
export const wrapped = (B: Box, x: number, z: number): [number, number] => [mod(x / B.cell[0] - 0.5, B.dims[0]), mod(z / B.cell[2] - 0.5, B.dims[2])];
export function sampleGround(tex: Uint8Array, B: Box, x: number, z: number): number {
  const [fx, fz] = wrapped(B, x, z), i = Math.floor(fx), k = Math.floor(fz), u = fx - i, v = fz - k, y = B.name === 'near' ? TEX.groundNear : TEX.groundFar, at = (a: number, b: number) => tex[(((B.base[2] + b) * TEX.h + y) * TEX.w + a) * 4];
  return groundOf((at(i, k) * (1 - u) + at(i + 1, k) * u) * (1 - v) + (at(i, k + 1) * (1 - u) + at(i + 1, k + 1) * u) * v);
}
/** does the box hold baked light in the column at world x, z? (outside a baked block its light is zero, which is no darkness) */
export function hasLight(tex: Uint8Array, B: Box, x: number, z: number): boolean {
  const [fx, fz] = wrapped(B, x, z), y = B.name === 'near' ? TEX.groundNear : TEX.groundFar; return tex[(((B.base[2] + Math.round(fz)) * TEX.h + y) * TEX.w + Math.round(fx)) * 4 + 1] > 127;
}
/** irradiance at world x, z and height above ground y, normal n */
export function sampleBox(tex: Uint8Array, B: Box, x: number, y: number, z: number, n: number[]): [number, number, number] {
  const [fx, fz] = wrapped(B, x, z), fy = Math.min(B.dims[1] - 1, Math.max(0, (y - B.y) / B.cell[1])), f = [fx, fy, fz], i0 = f.map(Math.floor), q: number[] = Array(12).fill(0);
  for (let c = 0; c < 3; c++) for (let m = 0; m < 8; m++) {
    const d = [m & 1, (m >> 1) & 1, m >> 2], w = d.reduce((s, v, e) => s * (v ? f[e] - i0[e] : 1 - (f[e] - i0[e])), 1); if (!w) continue;
    const [tx, ty, tz] = [i0[0] + d[0], Math.min(B.dims[1] - 1, i0[1] + d[1]), i0[2] + d[2]].map((v, e) => v + B.base[e] + c * B.step[e]), o = ((tz * TEX.h + ty) * TEX.w + tx) * 4; for (let e = 0; e < 4; e++) q[c * 4 + e] += (tex[o + e] / 255) * w;
  }
  return unpackE(q, n);
}
export const GROUND_SPAN = GROUND_RANGE;
/**
 * `to` part of the way (k) from `from`: when a block's file arrives. A column `from` had nothing for takes `to`'s light at once and only
 * its coverage grows, so it fades in over what is shown without it (the near box over the far one, the far one over the analytic light).
 */
export function blend(from: Uint8Array, to: Uint8Array, k: number): void {
  const cov = (B: Box, y: number, x: number, z: number) => (((B.base[2] + z) * TEX.h + y) * TEX.w + x) * 4 + 1;
  for (const B of Object.values(BOXES)) {
    const y0 = B.name === 'near' ? TEX.groundNear : TEX.groundFar;
    for (let z = 0; z <= B.dims[2]; z++) for (let x = 0; x <= B.dims[0]; x++) {
      if (B.name === 'near' || B.name === 'far') {
        const c = cov(B, y0, x, z), had = from[c] > 0; to[c] = from[c] + (to[c] - from[c]) * k + 0.5;
        if (B.name === 'near' || !had) continue; // (a near column doesn't change its light, only appears)
      }
      for (let c = 0; c < 3; c++) for (let y = 0; y < B.dims[1]; y++) {
        const o = (((B.base[2] + c * B.step[2] + z) * TEX.h + B.base[1] + c * B.step[1] + y) * TEX.w + B.base[0] + c * B.step[0] + x) * 4;
        if (from[o] + from[o + 1] + from[o + 2] + from[o + 3] === 0) continue;
        for (let e = 0; e < 4; e++) to[o + e] = from[o + e] + (to[o + e] - from[o + e]) * k + 0.5;
      }
    }
  }
}
/** stops the eye opens at `points` (world), from the near box; `open`: fillBoxes's bits */
export function eyeStops(tex: Uint8Array, open: Uint8Array, at: Place, points: number[][], L: GiLight, max: number): number {
  const Y = (c: number[]) => c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722, sky = Y(L.sky) / 2 + Y(L.sun) * 0.03, B = BOXES.near, [nx, ny, nz] = B.dims; let a = 0, n = 0;
  for (const [x, wy, z] of points) {
    const i = latticeOf(x, 1), k = latticeOf(z, 1); if (i < at.near[0] || k < at.near[1] || i >= at.near[0] + nx - 1 || k >= at.near[1] + nz - 1) continue;
    const y = Math.max(1.2, wy - sampleGround(tex, B, x, z)), q = (mod(k, nz) * ny + Math.min(ny - 1, Math.round(y - B.y))) * nx + mod(i, nx); if (!((open[q >> 3] >> (q & 7)) & 1)) break; // the view has gone into a building
    a += Y(sampleBox(tex, B, x, y, z, [0, 0, 0])); n++;
  }
  return n && sky > 1e-4 ? Math.min(max, Math.max(0, 1.2 * Math.log2((0.75 * sky) / Math.max(a / n, 1e-4)))) : 0;
}
/**
 * How far the eye opens at night, in stops: from the light on the ground along the view, the live lamps included (the volume holds only their bounce), so a lit
 * street stays as it is and a dark park or side street opens up, `max` at most. Points without a bake don't count: read as pitch dark, they held the eye wide open in most of the city (look critic, 2026-12-30). `lamps` are lampField.ts's, `k` their intensity; the falloff is lampLight.ts's.
 */
export function nightStops(tex: Uint8Array, at: Place, points: number[][], lamps: { x: number; y: number; z: number; kind: number }[], k: number, max = 1.5): number {
  const B = BOXES.near, f = footprint(at, 'near'); let sum = 0, n = 0;
  for (const [x, , z] of points) {
    if (x < f[0] || x > f[2] || z < f[1] || z > f[3] || !hasLight(tex, B, x, z)) continue; const g = sampleGround(tex, B, x, z), c = sampleBox(tex, B, x, 0.5, z, [0, 1, 0]); let E = c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722;
    for (const l of lamps) { const dx = l.x - x, dz = l.z - z, R = l.kind === 2 ? INCANDESCENT_RANGE : LAMP_RANGE; if (dx * dx + dz * dz > R * R) continue; const h = Math.max(0.5, l.y - g), d2 = dx * dx + dz * dz + h * h, c2 = (h * h) / d2, w = Math.max(0, 1 - (d2 / (R * R)) ** 2) ** 2; E += (k * (l.kind === 2 ? INCANDESCENT_GAIN * (0.5 + 0.5 * c2) : 0.05 + 0.95 * c2) * Math.sqrt(c2) * w) / d2; }
    sum += Math.log2(Math.max(E, 1e-3)); n++;
  }
  return n ? Math.min(max, Math.max(0, 0.8 * (Math.log2(0.2) - sum / n))) : 0;
}
/** the boxes' footprints [x0, z0, x1, z1] between their outer probes */
export const footprint = (at: Place, n: BoxName): [number, number, number, number] => { const b = BOXES[n], c = b.cell[0], [i, k] = at[n]; return [(i + 0.5) * c, (k + 0.5) * c, (i + b.dims[0] - 0.5) * c, (k + b.dims[2] - 0.5) * c]; };
/**
 * How far from the camera (m, along x or z) each box is used, fading over the last FADE_W. It follows the camera and not the box, whose 32 m steps would
 * show; and it stays inside what a box surely holds: half its size less about 52 m, the worst of a simulated minute at 80 km/h
 * with a hard stop and turns (tests/giWindow.test.ts), the boxes being asked for where the camera will be when they are ready (Lead).
 */
export const RADIUS: Record<BoxName, number> = { near: 74, walls: 112, far: 200, high: 200 };
export const FADE_W: Record<BoxName, number> = { near: 16, walls: 32, far: 32, high: 32 };
/** the camera's speed over the last moments, and where it will be when a refill asked for now is up (about `ahead` s from now) */
export class Lead {
  private x = NaN; private z = NaN; vx = 0; vz = 0;
  /** true when it was a jump (a cab ride, a mission start, a save), not a movement */
  move(x: number, z: number, dt: number): boolean {
    const dx = x - this.x, dz = z - this.z; this.x = x; this.z = z; if (!(Math.hypot(dx, dz) < JUMP)) { this.vx = this.vz = 0; return Number.isFinite(dx); }
    if (dt > 0) { const k = 1 - Math.exp(-dt / 0.4), c = (v: number) => Math.min(45, Math.max(-45, v)); this.vx += (c(dx / dt) - this.vx) * k; this.vz += (c(dz / dt) - this.vz) * k; }
    return false;
  }
  at(ahead: number): [number, number] { return [this.x + this.vx * ahead, this.z + this.vz * ahead]; }
}
/** further than this in one frame (m) is a jump: 160 km/h is under a metre at 60 frames a second, and under 15 in a stall of a third of a second */
const JUMP = 40;
