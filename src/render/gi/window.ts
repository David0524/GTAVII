/**
 * The boxes of baked light that follow the player (docs/GI_STREAMING.md). One texture of fixed size holds three of them:
 *   near    street, 1 m probes, from the blocks' full files
 *   far     street, 4 m probes, from their boot files: a ring of real light round the near box
 *   walls   4 m probes from 6 m up
 * A probe's texel depends only on its place in the WORLD (lattice index modulo the box), so when a box moves everything that
 * stays inside keeps its texel and its value, and only what came in is new. One extra column and row repeat the first, for the
 * filter. Pure; runs in the worker, and its CPU lookup is the shader's twin.
 */
import { fromS8, GROUND_RANGE, groundOf, LAYER_BYTES, SKY_BYTES, sunBlend, type GiGrid, type GiHeader } from './format';
import { A_MIN, A_STOPS, FADE, type GiLight, type GiRecords } from './relight';

export type BoxName = 'near' | 'far' | 'walls';
export interface Box { name: BoxName; /** probes across, up, across */ dims: [number, number, number]; cell: [number, number, number]; /** first probe's height above the ground */ y: number; /** texel of channel 0's probe (0, 0, 0), and the step to the next channel */ base: [number, number, number]; step: [number, number, number] }
/** the ground rows (y) of the near and far boxes, and the texture's size */
export const TEX = { w: 257, h: 45, d: 257 + 129, groundNear: 39, groundFar: 44 };
export const BOXES: Record<BoxName, Box> = {
  near: { name: 'near', dims: [256, 13, 256], cell: [1, 1, 1], y: -3.5, base: [0, 0, 0], step: [0, 13, 0] },
  far: { name: 'far', dims: [128, 7, 128], cell: [4, 2, 4], y: -3, base: [0, 0, 257], step: [0, 7, 0] },
  walls: { name: 'walls', dims: [84, 23, 84], cell: [4, 4, 4], y: 6, base: [0, 21, 257], step: [85, 0, 0] },
};
export const NAMES = Object.keys(BOXES) as BoxName[];
/** lattice index of the probe at world coordinate v (probes stand at (n + 1/2) cells) */
export const latticeOf = (v: number, cell: number) => Math.round(v / cell - 0.5);
export const mod = (a: number, n: number) => ((a % n) + n) % n;
/** first lattice index of each box, x and z */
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
 * best source first. Probes no block covers get `L.fill`/`L.ground`, as do those shut inside buildings. Returns the sun's share.
 */
export function fillBoxes(src: Record<BoxName, Block[]>, at: Place, L: GiLight, out: Uint8Array): number {
  let sunY = 0, allY = 0; const lg = 255 / A_STOPS, inside = L.fill.map((f, c) => [(f + L.ground[c]) / 2, (f - L.ground[c]) / 2]);
  const put = (B: Box, ix: number, iy: number, iz: number, a: number[], b: number[], jt: number) => {
    const tx = mod(ix, B.dims[0]), tz = mod(iz, B.dims[2]);
    for (let c = 0; c < 3; c++) {
      const y = a[c], inv = y > 1e-6 ? 127 / y : 0, lv = y > 0 ? (Math.log2(y) - A_MIN) * lg + jt : 0, v0 = lv <= 0 ? 0 : lv >= 255 ? 255 : lv, v1 = b[c * 3] * inv + 127.5, v2 = b[c * 3 + 1] * inv + 127.5, v3 = b[c * 3 + 2] * inv + 127.5;
      for (let rz = 0; rz < (tz ? 1 : 2); rz++) for (let rx = 0; rx < (tx ? 1 : 2); rx++) {
        const o = (((B.base[2] + c * B.step[2] + tz + rz * B.dims[2]) * TEX.h + B.base[1] + c * B.step[1] + iy) * TEX.w + B.base[0] + c * B.step[0] + tx + rx * B.dims[0]) * 4;
        out[o] = v0; out[o + 1] = v1; out[o + 2] = v2; out[o + 3] = v3;
      }
    }
  };
  const a = [0, 0, 0], b = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  for (const name of NAMES) {
    const B = BOXES[name], [nx, ny, nz] = B.dims, [px, pz] = at[name], v = name === 'walls' ? 1 : 0, done = new Uint8Array(nx * nz); // columns filled
    const rows = Array.from({ length: ny }, (_, j) => { const t = Math.min(1, Math.max(0, (B.y + j * B.cell[1] - FADE[0]) / (FADE[1] - FADE[0]))); return 1 - (L.skyFade ?? 0) * t * t * (3 - 2 * t); });
    for (const { header: h, rec, ground } of src[name]) {
      const g = h.grids[v]; if (g.cell.some((c, e) => c !== B.cell[e])) continue; // (another resolution: not this box's)
      const { mask, sky, layers } = rec[v], [gx, gy, gz] = g.dims, ox = latticeOf(g.origin[0], g.cell[0]), oz = latticeOf(g.origin[2], g.cell[2]);
      const i0 = Math.max(0, px - ox), i1 = Math.min(gx, px + nx - ox), k0 = Math.max(0, pz - oz), k1 = Math.min(gz, pz + nz - oz); if (i0 >= i1 || k0 >= k1) continue;
      const bl = sunBlend(h.sunKeys, L.minutes), li = (n: string) => h.layers.findIndex((l) => l.name === n), use: [number, number, number, number, boolean][] = [];
      const add = (n: string, r: number, gg: number, bb: number, sun = false) => { const i = li(n); if (i >= 0 && layers[i]) use.push([i, r, gg, bb, sun]); };
      if (L.sun[1] > 1e-5) { add(`sun${bl.i}`, L.sun[0] * (1 - bl.t), L.sun[1] * (1 - bl.t), L.sun[2] * (1 - bl.t), true); if (bl.t > 0) add(`sun${bl.j}`, L.sun[0] * bl.t, L.sun[1] * bl.t, L.sun[2] * bl.t, true); }
      if (L.lamps > 0) add('lamps', L.lamps, L.lamps, L.lamps); if (L.shops) add('shops', L.shops, L.shops, L.shops);
      const skyB = li('skyB'), pk = use.map((u) => h.layers[u[0]].peak / 65025), skyPk = skyB >= 0 && layers[skyB] ? h.layers[skyB].peak / 65025 : 0;
      const rank = ranks(mask, gx * gy);
      for (let k = k0; k < k1; k++) for (let j = 0; j < Math.min(gy, ny); j++) {
        let p = (k * gy + j) * gx + i0, r = rank[k] - 1; for (let e = k * gy * gx; e < p; e++) r += (mask[e >> 3] >> (e & 7)) & 1;
        const hk = rows[j];
        for (let i = i0; i < i1; i++, p++) {
          const cx = ox + i - px, cz = oz + k - pz, col = cz * nx + cx, seen = (mask[p >> 3] >> (p & 7)) & 1; if (seen) r++;
          if (done[col] === 2) continue; done[col] = 1;
          if (!seen) for (let c = 0; c < 3; c++) { a[c] = inside[c][0]; b[c * 3] = b[c * 3 + 2] = 0; b[c * 3 + 1] = inside[c][1]; }
          else {
            const s = r * SKY_BYTES, vis = sky[s] / 255, vx = vis * fromS8(sky[s + 1]), vy = vis * fromS8(sky[s + 2]), vz = vis * fromS8(sky[s + 3]);
            for (let c = 0; c < 3; c++) { const S = L.sky[c] * hk; a[c] = vis * S; b[c * 3] = vx * S; b[c * 3 + 1] = vy * S; b[c * 3 + 2] = vz * S; }
            const o = r * LAYER_BYTES;
            for (let m = -1; m < use.length; m++) {
              const q = m < 0 ? layers[skyB] : layers[use[m][0]]; if (!q) continue; const P = m < 0 ? skyPk : pk[m], dx = fromS8(q[o + 3]), dy = fromS8(q[o + 4]), dz = fromS8(q[o + 5]);
              if (m >= 0 && use[m][4] && name === 'near') sunY += q[o + 1] * q[o + 1] * P * use[m][2];
              for (let c = 0; c < 3; c++) { const e = q[o + c] * q[o + c] * P * (m < 0 ? L.sky[c] * hk : (use[m][1 + c] as number)); a[c] += e; b[c * 3] += e * dx; b[c * 3 + 1] += e * dy; b[c * 3 + 2] += e * dz; }
            }
            if (name === 'near') allY += a[1];
          }
          put(B, ox + i, j, oz + k, a, b, jitter(ox + i, j, oz + k));
        }
      }
      // these columns are taken: a later block doesn't write over them. And the ground under them
      for (let k = k0; k < k1; k++) for (let i = i0; i < i1; i++) {
        const col = (oz + k - pz) * nx + ox + i - px; if (done[col] === 2) continue; done[col] = 2;
        if (name !== 'walls') writeGround(B, ox + i, oz + k, groundUnder(h, ground, g, i, k), out);
      }
    }
    for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) if (!done[k * nx + i]) {
      for (let c = 0; c < 3; c++) { a[c] = inside[c][0]; b[c * 3] = b[c * 3 + 2] = 0; b[c * 3 + 1] = inside[c][1]; }
      for (let j = 0; j < ny; j++) put(B, px + i, j, pz + k, a, b, 0.5);
    }
  }
  return allY > 0 ? sunY / allY : 0;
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
function writeGround(B: Box, ix: number, iz: number, code: number, out: Uint8Array) {
  const tx = mod(ix, B.dims[0]), tz = mod(iz, B.dims[2]), y = B.name === 'near' ? TEX.groundNear : TEX.groundFar;
  for (let rz = 0; rz < (tz ? 1 : 2); rz++) for (let rx = 0; rx < (tx ? 1 : 2); rx++) out[(((B.base[2] + tz + rz * B.dims[2]) * TEX.h + y) * TEX.w + tx + rx * B.dims[0]) * 4] = code;
}
/** the shader's lookup: texel coordinates of world (x, z) in box B, wrapped */
export const wrapped = (B: Box, x: number, z: number): [number, number] => [mod(x / B.cell[0] - 0.5, B.dims[0]), mod(z / B.cell[2] - 0.5, B.dims[2])];
export function sampleGround(tex: Uint8Array, B: Box, x: number, z: number): number {
  const [fx, fz] = wrapped(B, x, z), i = Math.floor(fx), k = Math.floor(fz), u = fx - i, v = fz - k, y = B.name === 'near' ? TEX.groundNear : TEX.groundFar, at = (a: number, b: number) => tex[(((B.base[2] + b) * TEX.h + y) * TEX.w + a) * 4];
  return groundOf((at(i, k) * (1 - u) + at(i + 1, k) * u) * (1 - v) + (at(i, k + 1) * (1 - u) + at(i + 1, k + 1) * u) * v);
}
/** irradiance at world x, z and height above ground y, normal n */
export function sampleBox(tex: Uint8Array, B: Box, x: number, y: number, z: number, n: number[]): [number, number, number] {
  const [fx, fz] = wrapped(B, x, z), fy = Math.min(B.dims[1] - 1, Math.max(0, (y - B.y) / B.cell[1])), f = [fx, fy, fz], i0 = f.map(Math.floor), out: [number, number, number] = [0, 0, 0];
  for (let c = 0; c < 3; c++) {
    const q = [0, 0, 0, 0];
    for (let m = 0; m < 8; m++) {
      const d = [m & 1, (m >> 1) & 1, m >> 2], w = d.reduce((s, v, e) => s * (v ? f[e] - i0[e] : 1 - (f[e] - i0[e])), 1); if (!w) continue;
      const [tx, ty, tz] = [i0[0] + d[0], Math.min(B.dims[1] - 1, i0[1] + d[1]), i0[2] + d[2]].map((v, e) => v + B.base[e] + c * B.step[e]), o = ((tz * TEX.h + ty) * TEX.w + tx) * 4; for (let e = 0; e < 4; e++) q[e] += (tex[o + e] / 255) * w;
    }
    out[c] = 2 ** (q[0] * A_STOPS + A_MIN) * Math.max(0, 1 + 2 * ((q[1] - 0.498) * n[0] + (q[2] - 0.498) * n[1] + (q[3] - 0.498) * n[2]));
  }
  return out;
}
export const GROUND_SPAN = GROUND_RANGE;
