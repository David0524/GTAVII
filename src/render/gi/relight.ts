/**
 * Baked transfer × the light of this moment = the volume the GPU reads (pure; runs in relightWorker.ts, tested in
 * tests/gi.test.ts). Irradiance for each colour channel c is E_c(n) = a_c · (1 + r_c · n); the texel is [a_c, r_c] in RGBA8:
 *   a   log2 coded over 12 stops (2^-9 .. 2^3), so night has as fine steps as noon: 3.3% a step, dithered per probe so a
 *       slowly moving sun never steps a whole wall at once
 *   r   -1 .. 1, linear
 * Layout: one 3D texture (one binding), 3 channel blocks stacked in y for level 0, side by side in x for level 1 behind it.
 */
import { fromS8, LAYER_BYTES, probeCount, SKY_BYTES, sunBlend, type GiGrid, type GiHeader } from './format';

const LUM = [0.2126, 0.7152, 0.0722];
export const A_MIN = -9, A_STOPS = 12;
/** the least a face gets, as a share of the light passing its point, per colour: next to a strong warm window the two-term light goes negative on the far side
 *  in red and green first, and piers turned navy blue (Corwin block, 2026-12-24) */
export const BACK = 0.06;
/**
 * A probe in the texture: three texels (red, green, blue), 12 bytes. Each has its colour's a (log2) and vertical lean b.y / a. The sideways lean is kept once for
 * the light as a whole (x and z in the first texel) and once for how red's differs from blue's (x and z in the third), which leaves room for c and d.
 *   [a_r, bx, by_r, bz]  [a_g, c, by_g, d]  [a_b, kx, by_b, kz]      red leans by b + k, green by b, blue by b - k
 * Leans are shares of a, ±2 over the byte.
 * `c` comes per colour, but the texture keeps one for all three. Whatever a colour is off by lands equally on the face up and the face down, and under a low sun
 * that made dim undersides far too warm; its b.y is moved so that the brighter of the two takes the error, where it is a few percent (2026-12-24).
 */
export const LEAN = 255 / 63.5;
export function pack(a: number[], b: number[], C: number[], d: number, jt: number, t: number[]): void {
  const c = C[0] * 0.2126 + C[1] * 0.7152 + C[2] * 0.0722;
  const y = a[0] * 0.2126 + a[1] * 0.7152 + a[2] * 0.0722, k = y > 1e-6 ? 63.5 / y : 0, lg = 255 / A_STOPS, l = (e: number) => (b[e] * 0.2126 + b[3 + e] * 0.7152 + b[6 + e] * 0.0722) * k + 127.5, r = a[0] > 1e-6 ? 31.75 / a[0] : 0, q = a[2] > 1e-6 ? 31.75 / a[2] : 0;
  for (let e = 0; e < 3; e++) { const v = a[e]; t[e * 4] = v > 0 ? (Math.log2(v) - A_MIN) * lg + jt : 0; t[e * 4 + 2] = 127; if (v > 1e-6) { const by = b[e * 3 + 1], m = v + C[e] * (2 / 3), U = (m + by) ** 2, D = (m - by) ** 2, off = (2 / 3) * (v * c * k / 63.5 - C[e]); t[e * 4 + 2] = ((by + off * (U - D) / (U + D + 1e-12)) / v) * 63.5 + 127.5; } }
  t[1] = l(0); t[3] = l(2); t[5] = c * k + 127.5; t[7] = d * k + 127.5; t[9] = b[0] * r - b[6] * q + 127.5; t[11] = b[2] * r - b[8] * q + 127.5;
  for (let e = 0; e < 12; e++) t[e] = t[e] <= 0 ? 0 : t[e] >= 255 ? 255 : t[e];
}
/** irradiance on a face with normal n from a probe's 12 texture values (0..1); n = 0 gives the average */
export function unpackE(t: ArrayLike<number>, n: ArrayLike<number>): [number, number, number] {
  const s = (e: number) => (t[e] - 127 / 255) * LEAN, side = s(1) * n[0] + s(3) * n[2], hue = s(9) * n[0] + s(11) * n[2], up = s(5) * (n[1] * n[1] - (n[0] * n[0] + n[1] * n[1] + n[2] * n[2]) / 3) + s(7) * (n[0] * n[0] - n[2] * n[2]);
  return [0, 1, 2].map((c) => 2 ** (t[c * 4] * A_STOPS + A_MIN) * Math.max(BACK, 1 + side + (1 - c) * hue + s(c * 4 + 2) * n[1] + up)) as [number, number, number];
}
export interface GiLight {
  /** irradiance of an open level surface from the sky, RGB */
  sky: [number, number, number];
  /** the hemisphere fill from above and below, for probes shut inside buildings: people indoors keep the light they had */
  fill: [number, number, number]; ground: [number, number, number];
  /** the sun's normal irradiance, RGB (0 under the moon) */
  sun: [number, number, number];
  minutes: number;
  /** street lamps, 0..1 */
  lamps: number;
  /** lit shop windows' and signs' radiance (layer 'shops': their bounced light, and in files without a layer 'shopsDirect' their direct light too; the oldest have none) */
  shops?: number;
  /** 0: without their direct light, for a renderer that has it itself (files with a layer 'shopsDirect'); 1 when absent */
  shopsDirect?: number;
  /** parts of town without power: there the light of lamps and windows is `level` of itself (0 a blackout). x0, z0, x1, z1 in world metres */
  dark?: readonly { readonly rect: readonly [number, number, number, number]; readonly level: number }[];
  /** how much of the sky's light is gone at FADE[1] metres up (night: the city's glow comes from the streets; 0 by day) */
  skyFade?: number;
}
/** the share of lamp and window light left at (x, z): over EDGE metres across a zone's border, as light from the lit side reaches in */
export const EDGE = 12;
export function powerOf(dark: GiLight['dark'], x: number, z: number): number {
  let p = 1; if (dark) for (const { rect: r, level } of dark) { const t = Math.min(1, Math.max(0, Math.min(x - r[0], r[2] - x, z - r[1], r[3] - z) / EDGE + 0.5)); p = Math.min(p, 1 - (1 - level) * t * t * (3 - 2 * t)); }
  return p;
}
/** world heights between which `skyFade` sets in */
export const FADE = [8, 60];
export interface GiAtlas { width: number; height: number; depth: number; /** the row (y) that holds the ground's height code under each street column */ ground: number; /** per level: texel of probe (0,0,0) of channel c = base + c × step */ base: [number, number, number][]; step: [number, number, number][] }
export function atlasOf(grids: GiGrid[]): GiAtlas {
  const [a, b] = grids, w = Math.max(a.dims[0], b ? b.dims[0] * 3 : 0), h = Math.max(a.dims[1] * 3, b ? b.dims[1] : 0);
  return { width: w, height: h + 1, ground: h, depth: a.dims[2] + (b ? b.dims[2] : 0), base: [[0, 0, 0], [0, 0, a.dims[2]]], step: [[0, a.dims[1], 0], [b ? b.dims[0] : 0, 0, 0]] };
}
/** the records of one bake: per grid, the reachable-probe bits; then sky (6 B) and each layer (8 B; null: not unpacked), for the reachable probes only, in order */
export type GiRecords = { mask: Uint8Array; sky: Uint8Array; layers: (Uint8Array | null)[] }[];

/** the ground row, into a mixed volume (every buffer needs it once) */
export function writeGround(g: GiGrid, at: GiAtlas, ground: Uint8Array, out: Uint8Array): void {
  for (let k = 0; k < g.dims[2]; k++) for (let i = 0; i < g.dims[0]; i++) out[((k * at.height + at.ground) * at.width + i) * 4] = ground[k * g.dims[0] + i];
}
const jitter = (p: number) => { let h = Math.imul(p ^ 0x9e3779b9, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Returns the sun's share of the light in the volume (street probes the light reaches, luminance): what a cloud over the block takes away. */
export function relight(h: GiHeader, rec: GiRecords, at: GiAtlas, L: GiLight, out: Uint8Array): number {
  const li = (n: string) => h.layers.findIndex((l) => l.name === n), bl = sunBlend(h.sunKeys, L.minutes);
  // [layer, r, g, b]: what each bounce layer is multiplied by now
  const use: [number, number, number, number][] = [[li('skyB'), ...L.sky]];
  if (L.sun[1] > 1e-5) { use.push([li(`sun${bl.i}`), L.sun[0] * (1 - bl.t), L.sun[1] * (1 - bl.t), L.sun[2] * (1 - bl.t)]); if (bl.t > 0) use.push([li(`sun${bl.j}`), L.sun[0] * bl.t, L.sun[1] * bl.t, L.sun[2] * bl.t]); }
  if (L.lamps > 0) use.push([li('lamps'), L.lamps, L.lamps, L.lamps]);
  if (L.shops) { use.push([li('shops'), L.shops, L.shops, L.shops]); const d = L.shops * (L.shopsDirect ?? 1); if (d > 0) use.push([li('shopsDirect'), d, d, d]); }
  const suns = new Set(use.slice(1).filter(([i]) => h.layers[i]?.name.startsWith('sun')).map(([i]) => i)); let sunY = 0, allY = 0;
  const on = use.filter(([i]) => i >= 0), a = [0, 0, 0], b = [0, 0, 0, 0, 0, 0, 0, 0, 0], S = [0, 0, 0], fade = L.skyFade ?? 0, T: number[] = Array(12).fill(0); const cc = [0, 0, 0]; let cd = 0;
  h.grids.forEach((g, gi) => {
    const { mask, sky, layers } = rec[gi], [nx, ny] = g.dims, n = probeCount(g), base = at.base[gi], st = at.step[gi];
    const off = [0, 1, 2].map((c) => (((base[2] + c * st[2]) * at.height + base[1] + c * st[1]) * at.width + base[0] + c * st[0]) * 4);
    // the sky's level per row of probes (layer 0 of `on` is its bounce)
    const rows = Array.from({ length: ny }, (_, j) => { const t = Math.min(1, Math.max(0, (g.origin[1] + j * g.cell[1] - FADE[0]) / (FADE[1] - FADE[0]))); return 1 - fade * t * t * (3 - 2 * t); });
    let r = -1; // place of probe p among the reachable ones
    for (let p = 0; p < n; p++) {
      const seen = (mask[p >> 3] >> (p & 7)) & 1; if (seen) r++;
      const hk = rows[((p / nx) | 0) % ny]; for (let c = 0; c < 3; c++) { S[c] = L.sky[c] * hk; use[0][1 + c] = S[c]; }
      const s = r * SKY_BYTES, v = seen ? sky[s] / 255 : 0;
      const vx = v * fromS8(sky[s + 1]), vy = v * fromS8(sky[s + 2]), vz = v * fromS8(sky[s + 3]);
      const sl = seen ? v * (S[0] * LUM[0] + S[1] * LUM[1] + S[2] * LUM[2]) : 0, sc = seen ? v * fromS8(sky[s + 4]) : 0; for (let c = 0; c < 3; c++) cc[c] = sc * S[c]; cd = seen ? sl * fromS8(sky[s + 5]) : 0;
      if (!seen) for (let c = 0; c < 3; c++) { a[c] = (L.fill[c] + L.ground[c]) / 2; b[c * 3] = b[c * 3 + 2] = 0; b[c * 3 + 1] = (L.fill[c] - L.ground[c]) / 2; }
      else {
      for (let c = 0; c < 3; c++) { a[c] = v * S[c]; b[c * 3] = vx * S[c]; b[c * 3 + 1] = vy * S[c]; b[c * 3 + 2] = vz * S[c]; }
      for (let k = 0; k < on.length; k++) {
        const u = on[k], q = layers[u[0]]!, o = r * LAYER_BYTES, pk = h.layers[u[0]].peak / 65025, dx = fromS8(q[o + 3]), dy = fromS8(q[o + 4]), dz = fromS8(q[o + 5]), d2 = fromS8(q[o + 6]), d3 = fromS8(q[o + 7]);
        if (gi === 0 && suns.has(u[0])) sunY += q[o + 1] * q[o + 1] * pk * u[2];
        for (let c = 0; c < 3; c++) { const e = q[o + c] * q[o + c] * pk * u[1 + c]; a[c] += e; b[c * 3] += e * dx; b[c * 3 + 1] += e * dy; b[c * 3 + 2] += e * dz; cc[c] += e * d2; cd += e * d3 * LUM[c]; }
      }
      if (gi === 0) allY += a[1];
      }
      const i = p % nx, row = (p - i) / nx, j = row % ny, k = (row - j) / ny, t = ((k * at.height + j) * at.width + i) * 4, jt = jitter(p);
      pack(a, b, cc, cd, jt, T); for (let c = 0; c < 3; c++) { const o = off[c] + t; for (let e = 0; e < 4; e++) out[o + e] = T[c * 4 + e]; } // Uint8Array truncates: with the jitter a rounds up or down in proportion
    }
  });
  return allY > 0 ? sunY / allY : 0;
}
/**
 * A coarse bake's light spread over the fine one's texture, so the picture starts from a few hundred KB and the shader never knows.
 * Trilinear between coarse probes, leaving out those shut inside buildings (`mask`); returns the fine layout's masks (`out` null: only those).
 */
export function spread(from: GiGrid[], atC: GiAtlas, tex: Uint8Array, masks: Uint8Array[], to: GiGrid[], at: GiAtlas, out: Uint8Array | null): Uint8Array[] {
  return to.map((g, v) => {
    const c = from[v], [nx, ny, nz] = g.dims, [cx, cy] = c.dims, m = masks[v], open = new Uint8Array(Math.ceil((nx * ny * nz) / 8)), bc = atC.base[v], sc = atC.step[v], bf = at.base[v], sf = at.step[v];
    const axis = (e: number) => Array.from({ length: g.dims[e] }, (_, i) => { const f = Math.min(c.dims[e] - 1, Math.max(0, (g.origin[e] + i * g.cell[e] - c.origin[e]) / c.cell[e])), a = Math.min(c.dims[e] - 1, Math.floor(f)); return [a, Math.min(c.dims[e] - 1, a + 1), f - a]; });
    const X = axis(0), Y = axis(1), Z = axis(2), w = new Float64Array(8), o = new Int32Array(8), q = new Float64Array(4);
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const [x0, x1, fx] = X[i], [y0, y1, fy] = Y[j], [z0, z1, fz] = Z[k]; let sum = 0;
      for (let n = 0; n < 8; n++) {
        const x = n & 1 ? x1 : x0, y = n & 2 ? y1 : y0, z = n & 4 ? z1 : z0, p = (z * cy + y) * cx + x, ok = (m[p >> 3] >> (p & 7)) & 1;
        w[n] = ok ? (n & 1 ? fx : 1 - fx) * (n & 2 ? fy : 1 - fy) * (n & 4 ? fz : 1 - fz) + 1e-6 : 0; sum += w[n]; o[n] = ((z * atC.height + y) * atC.width + x) * 4;
      }
      const inside = sum === 0; if (inside) { w[0] = sum = 1; } else { const p = (k * ny + j) * nx + i; open[p >> 3] |= 1 << (p & 7); }
      if (out) for (let ch = 0; ch < 3; ch++) {
        const oc = (((bc[2] + ch * sc[2]) * atC.height + bc[1] + ch * sc[1]) * atC.width + bc[0] + ch * sc[0]) * 4, of = (((bf[2] + ch * sf[2] + k) * at.height + bf[1] + ch * sf[1] + j) * at.width + bf[0] + ch * sf[0] + i) * 4;
        q.fill(0); for (let n = 0; n < 8; n++) if (w[n]) for (let e = 0; e < 4; e++) q[e] += tex[oc + o[n] + e] * w[n];
        for (let e = 0; e < 4; e++) out[of + e] = q[e] / sum + 0.5;
      }
    }
    return open;
  });
}
/** CPU twin of the shader's lookup (p's y counts from the ground: groundAt), without the edge fade (tests, and per-object light if anyone wants it) */
export function sampleAtlas(h: GiHeader, at: GiAtlas, tex: Uint8Array, level: number, p: number[], n: number[]): [number, number, number] {
  const g = h.grids[level], f = [0, 1, 2].map((e) => Math.min(g.dims[e] - 1, Math.max(0, (p[e] - g.origin[e]) / g.cell[e]))), i0 = f.map(Math.floor), q: number[] = Array(12).fill(0);
  for (let c = 0; c < 3; c++) for (let m = 0; m < 8; m++) {
    const d = [m & 1, (m >> 1) & 1, m >> 2], i = i0.map((v, e) => Math.min(g.dims[e] - 1, v + d[e])), w = d.reduce((s, v, e) => s * (v ? f[e] - i0[e] : 1 - (f[e] - i0[e])), 1);
    const [x, y, z] = i.map((v, e) => v + at.base[level][e] + c * at.step[level][e]), o = ((z * at.height + y) * at.width + x) * 4; for (let e = 0; e < 4; e++) q[c * 4 + e] += (tex[o + e] / 255) * w;
  }
  return unpackE(q, n);
}

