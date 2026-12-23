/**
 * Baked transfer × the light of this moment = the volume the GPU reads (pure; runs in relightWorker.ts, tested in
 * tests/gi.test.ts). Irradiance for each colour channel c is E_c(n) = a_c · (1 + r_c · n); the texel is [a_c, r_c] in RGBA8:
 *   a   log2 coded over 12 stops (2^-9 .. 2^3), so night has as fine steps as noon: 3.3% a step, dithered per probe so a
 *       slowly moving sun never steps a whole wall at once
 *   r   -1 .. 1, linear
 * Layout: one 3D texture (one binding), 3 channel blocks stacked in y for level 0, side by side in x for level 1 behind it.
 */
import { fromS8, LAYER_BYTES, probeCount, SKY_BYTES, sunBlend, type GiGrid, type GiHeader } from './format';

export const A_MIN = -9, A_STOPS = 12;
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
  /** lit shop windows' radiance (layer 'shops': their direct and bounced light; older bakes have none) */
  shops?: number;
  /** how much of the sky's light is gone at FADE[1] metres up (night: the city's glow comes from the streets; 0 by day) */
  skyFade?: number;
}
/** world heights between which `skyFade` sets in */
export const FADE = [8, 60];
export interface GiAtlas { width: number; height: number; depth: number; /** per level: texel of probe (0,0,0) of channel c = base + c × step */ base: [number, number, number][]; step: [number, number, number][] }
export function atlasOf(grids: GiGrid[]): GiAtlas {
  const [a, b] = grids, w = Math.max(a.dims[0], b ? b.dims[0] * 3 : 0), h = Math.max(a.dims[1] * 3, b ? b.dims[1] : 0);
  return { width: w, height: h, depth: a.dims[2] + (b ? b.dims[2] : 0), base: [[0, 0, 0], [0, 0, a.dims[2]]], step: [[0, a.dims[1], 0], [b ? b.dims[0] : 0, 0, 0]] };
}
/** the records of one bake: per grid, the reachable-probe bits, sky (4 B) then each layer (6 B), interleaved per probe */
export type GiRecords = { mask: Uint8Array; sky: Uint8Array; layers: Uint8Array[] }[];

const jitter = (p: number) => { let h = Math.imul(p ^ 0x9e3779b9, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function relight(h: GiHeader, rec: GiRecords, at: GiAtlas, L: GiLight, out: Uint8Array): void {
  const li = (n: string) => h.layers.findIndex((l) => l.name === n), bl = sunBlend(h.sunKeys, L.minutes);
  // [layer, r, g, b]: what each bounce layer is multiplied by now
  const use: [number, number, number, number][] = [[li('skyB'), ...L.sky]];
  if (L.sun[1] > 1e-5) { use.push([li(`sun${bl.i}`), L.sun[0] * (1 - bl.t), L.sun[1] * (1 - bl.t), L.sun[2] * (1 - bl.t)]); if (bl.t > 0) use.push([li(`sun${bl.j}`), L.sun[0] * bl.t, L.sun[1] * bl.t, L.sun[2] * bl.t]); }
  if (L.lamps > 0) use.push([li('lamps'), L.lamps, L.lamps, L.lamps]);
  if (L.shops) use.push([li('shops'), L.shops, L.shops, L.shops]);
  const on = use.filter(([i]) => i >= 0), a = [0, 0, 0], b = [0, 0, 0, 0, 0, 0, 0, 0, 0], S = [0, 0, 0], fade = L.skyFade ?? 0, lg = 255 / A_STOPS;
  h.grids.forEach((g, gi) => {
    const { mask, sky, layers } = rec[gi], [nx, ny] = g.dims, n = probeCount(g), base = at.base[gi], st = at.step[gi];
    const off = [0, 1, 2].map((c) => (((base[2] + c * st[2]) * at.height + base[1] + c * st[1]) * at.width + base[0] + c * st[0]) * 4);
    // the sky's level per row of probes (layer 0 of `on` is its bounce)
    const rows = Array.from({ length: ny }, (_, j) => { const t = Math.min(1, Math.max(0, (g.origin[1] + j * g.cell[1] - FADE[0]) / (FADE[1] - FADE[0]))); return 1 - fade * t * t * (3 - 2 * t); });
    for (let p = 0; p < n; p++) {
      const hk = rows[((p / nx) | 0) % ny]; for (let c = 0; c < 3; c++) { S[c] = L.sky[c] * hk; use[0][1 + c] = S[c]; }
      const s = p * SKY_BYTES, v = sky[s] / 255;
      const vx = v * fromS8(sky[s + 1]), vy = v * fromS8(sky[s + 2]), vz = v * fromS8(sky[s + 3]);
      if (!((mask[p >> 3] >> (p & 7)) & 1)) for (let c = 0; c < 3; c++) { a[c] = (L.fill[c] + L.ground[c]) / 2; b[c * 3] = b[c * 3 + 2] = 0; b[c * 3 + 1] = (L.fill[c] - L.ground[c]) / 2; }
      else {
      for (let c = 0; c < 3; c++) { a[c] = v * S[c]; b[c * 3] = vx * S[c]; b[c * 3 + 1] = vy * S[c]; b[c * 3 + 2] = vz * S[c]; }
      for (let k = 0; k < on.length; k++) {
        const u = on[k], q = layers[u[0]], o = p * LAYER_BYTES, pk = h.layers[u[0]].peak / 65025, dx = fromS8(q[o + 3]), dy = fromS8(q[o + 4]), dz = fromS8(q[o + 5]);
        for (let c = 0; c < 3; c++) { const e = q[o + c] * q[o + c] * pk * u[1 + c]; a[c] += e; b[c * 3] += e * dx; b[c * 3 + 1] += e * dy; b[c * 3 + 2] += e * dz; }
      }
      }
      const i = p % nx, r = (p - i) / nx, j = r % ny, k = (r - j) / ny, t = ((k * at.height + j) * at.width + i) * 4, jt = jitter(p);
      for (let c = 0; c < 3; c++) {
        const o = off[c] + t, y = a[c], inv = y > 1e-6 ? 127 / y : 0, lv = y > 0 ? (Math.log2(y) - A_MIN) * lg + jt : 0;
        out[o] = lv <= 0 ? 0 : lv >= 255 ? 255 : lv; // Uint8Array truncates: with the jitter that rounds up or down in proportion
        out[o + 1] = b[c * 3] * inv + 127.5; out[o + 2] = b[c * 3 + 1] * inv + 127.5; out[o + 3] = b[c * 3 + 2] * inv + 127.5;
      }
    }
  });
}
/** CPU twin of the shader's lookup, without the edge fade (tests, and per-object light if anyone wants it) */
export function sampleAtlas(h: GiHeader, at: GiAtlas, tex: Uint8Array, level: number, p: number[], n: number[]): [number, number, number] {
  const g = h.grids[level], f = [0, 1, 2].map((e) => Math.min(g.dims[e] - 1, Math.max(0, (p[e] - g.origin[e]) / g.cell[e]))), i0 = f.map(Math.floor), out: [number, number, number] = [0, 0, 0];
  for (let c = 0; c < 3; c++) {
    const q = [0, 0, 0, 0];
    for (let m = 0; m < 8; m++) {
      const d = [m & 1, (m >> 1) & 1, m >> 2], i = i0.map((v, e) => Math.min(g.dims[e] - 1, v + d[e])), w = d.reduce((s, v, e) => s * (v ? f[e] - i0[e] : 1 - (f[e] - i0[e])), 1);
      const [x, y, z] = i.map((v, e) => v + at.base[level][e] + c * at.step[level][e]), o = ((z * at.height + y) * at.width + x) * 4; for (let e = 0; e < 4; e++) q[e] += (tex[o + e] / 255) * w;
    }
    out[c] = 2 ** (q[0] * A_STOPS + A_MIN) * Math.max(0, 1 + 2 * ((q[1] - 0.498) * n[0] + (q[2] - 0.498) * n[1] + (q[3] - 0.498) * n[2]));
  }
  return out;
}

/**
 * Eye adaptation from the bake (stops, 0..max): how far the light round (x, y, z), averaged over all directions, lies under an
 * open square's. The street floor in the middle of an avenue gets next to nothing; deep shade under tall fronts up to `max` (a stop).
 */
export function adaptStops(h: GiHeader, at: GiAtlas, tex: Uint8Array, masks: Uint8Array[], points: number[][], L: GiLight, max = 1): number {
  const Y = (c: number[]) => c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722, open = Y(L.sky) / 2 + Y(L.sun) * 0.03;
  let a = 0, n = 0;
  for (const p of points) {
    const v = p[1] < 7 ? 0 : 1, g = h.grids[v], [i, j, k] = [0, 1, 2].map((e) => Math.round((p[e] - g.origin[e]) / g.cell[e])); if (i < 0 || j < 0 || k < 0 || i >= g.dims[0] || j >= g.dims[1] || k >= g.dims[2]) continue;
    const q = (k * g.dims[1] + j) * g.dims[0] + i; if (!((masks[v][q >> 3] >> (q & 7)) & 1)) break; // the view has gone into a building, where the volume holds indoor light
    a += Y(sampleAtlas(h, at, tex, v, p, [0, 0, 0])); n++;
  }
  return n && open > 1e-4 ? Math.min(max, Math.max(0, 1.2 * Math.log2((0.75 * open) / Math.max(a / n, 1e-4)))) : 0;
}
