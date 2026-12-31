/**
 * Baked light volume: the file format and the arithmetic shared by the bake tool (tools/gi), the relight worker and the
 * tests. Pure data, no three.js.
 *
 * What is stored is TRANSFER, never a time of day. Each probe holds, for a unit of each light source, the irradiance that
 * arrives there as a function of the surface normal n, in the L1 form
 *       E(n) = a + b · n          (a = π·mean(L), b = 2π·mean(L·ω) over the sphere)
 * for these layers:
 *   sky      direct sky visibility: one scalar a and b (the live sky colour multiplies it)
 *   skyB     sky light after 1..n bounces, RGB
 *   sun0..   bounced sun at each keyframe hour, RGB, for a sun of unit irradiance (its direct light stays real-time)
 *   lamps    bounced street-lamp light, RGB, for the lamp field at full power (the lamps' direct light stays real-time)
 *   shops    bounced light of lit shop windows and signs; shopsDirect: their direct light (files before 2026-12-30: both in `shops`)
 * An open, level surface under a full sky gets E_sky = 1, so `sky` × (hemisphere colour × intensity) keeps the levels the
 * hemisphere light had in the open.
 *
 * Bounce layers keep a per channel (sqrt coded against the layer's own peak) and one b direction for the luminance, coded
 * as b/a: 6 bytes a probe unpacked. In the file every channel is transform coded (codec.ts), then the lot is deflated.
 */
export const GI_MAGIC = 'T74GI5';
export interface GiGrid {
  /** probe (0,0,0): world x and z; y counts from the GROUND under each column (streets run from -11 to +12 m over the map) */
  origin: [number, number, number];
  cell: [number, number, number];
  dims: [number, number, number];
}
export interface GiHeader {
  /** deflated length of each section of the body: the ground, then per grid its probe bits with the sky, and each layer */
  sections?: number[];
  /** in a coarse boot file: the grids of the fine file it stands in for (the texture is made at that size at once) */
  fine?: GiGrid[];
  magic: string; block: string; seed: number;
  /** level 0: street level, fine; level 1: the walls above it, coarse */
  grids: GiGrid[];
  /** sun keyframes: clock minutes on `date` */
  date: string; sunKeys: number[];
  /** RGB bounce layers in file order, with each one's peak (a of the brightest probe channel) */
  layers: { name: string; peak: number }[];
}
/**
 * The light at a probe, as irradiance on a face with normal n:  E(n) = a + b·n + c (n.y² - 1/3) + d (n.x² - n.z²).
 * a and b alone (an average and one direction) left everything that looks up in a street a third too dark: the sky there is a bright strip overhead
 * (tools/gi/ballTruth.mts against a path trace, 2026-12-24). c is how much more comes from above and below than from the sides, d how much more
 * along x than along z (a street is open at its ends); the bake fits them to the six axes, so those are exact.
 */
export const SKY_BYTES = 6, LAYER_BYTES = 8;
/** (Madison: 3.19 MB as it is; 4.69 MB with steps half as wide, no nearer to the path trace) */
/** quantizer budgets (in 1/255) per channel: [a, bx, by, bz, c, d] of the sky, [r - g, g, b - g, bx, by, bz, c, d] of a layer; b, c and d are shares of a, ±2 over the byte */
export const QUANT = { sky: [1.5, 2.5, 2.5, 2.5, 4, 4], layer: [1.6, 2.4, 1.6, 5, 5, 5, 6, 6] };
/** a layer whose brightest probe is dim (dawn's sun) gets coarser steps in proportion: its light is lost in the sky's anyway */
export const quantOf = (l: { peak: number }) => { const k = Math.min(6, Math.max(1, 0.1 / l.peak)); return QUANT.layer.map((q) => q * k); };
/**
 * In the file a layer's red and blue are kept as their distance from green. Each channel is rounded on its own there, and with
 * plain RGB that turned dim lamp- and shop-lit pavement pink and green in patches; now green's rounding moves all three.
 */
export const toDiff = (u: Uint8Array) => { for (let o = 0; o < u.length; o += LAYER_BYTES) for (const c of [0, 2]) u[o + c] = Math.min(255, Math.max(0, u[o + c] - u[o + 1] + 128)); return u; };
export const fromDiff = (u: Uint8Array) => { for (let o = 0; o < u.length; o += LAYER_BYTES) for (const c of [0, 2]) u[o + c] = Math.min(255, Math.max(0, u[o + c] + u[o + 1] - 128)); return u; };
/** the ground height under each street column, a byte: 1/8 m steps from GROUND_MIN. It shapes the grid (bake) and undoes it (shader) */
export const GROUND_MIN = -14, GROUND_RANGE = 255 / 8;
export const groundCode = (h: number) => Math.min(255, Math.max(0, Math.round((h - GROUND_MIN) * 8)));
export const groundOf = (code: number) => GROUND_MIN + code / 8;
/** height of the ground at world (x, z) from the columns of street grid g, as the texture filter gives it */
export function groundAt(g: GiGrid, ground: Uint8Array, x: number, z: number): number {
  const [nx, , nz] = g.dims, fx = Math.min(nx - 1, Math.max(0, (x - g.origin[0]) / g.cell[0])), fz = Math.min(nz - 1, Math.max(0, (z - g.origin[2]) / g.cell[2])), i = Math.min(nx - 2, Math.floor(fx)), k = Math.min(nz - 2, Math.floor(fz)), u = fx - i, v = fz - k, h = (a: number, b: number) => ground[b * nx + a];
  return groundOf((h(i, k) * (1 - u) + h(i + 1, k) * u) * (1 - v) + (h(i, k + 1) * (1 - u) + h(i + 1, k + 1) * u) * v);
}
/** neighbour differences: a few KB once deflated */
export const packGround = (g: Uint8Array) => g.map((v, i) => (v - (i ? g[i - 1] : 0)) & 255);
export const unpackGround = (d: Uint8Array) => { const o = new Uint8Array(d.length); let v = 0; d.forEach((x, i) => { o[i] = v = (v + x) & 255; }); return o; };
/** a bit per probe, in probe order */
export const packBits = (m: Uint8Array) => { const o = new Uint8Array(Math.ceil(m.length / 8)); m.forEach((v, i) => { if (v) o[i >> 3] |= 1 << (i & 7); }); return o; };
export const probeCount = (g: GiGrid) => g.dims[0] * g.dims[1] * g.dims[2];

const u8 = (v: number) => (v <= 0 ? 0 : v >= 1 ? 255 : Math.round(v * 255));
/** b / a, c / a and d / a, -2 .. 2; 127 is zero */
const s8 = (v: number) => Math.max(0, Math.min(254, Math.round(v * 63.5) + 127));
export const fromS8 = (q: number) => (q - 127) / 63.5;
export function encodeSky(a: number, bx: number, by: number, bz: number, c: number, d: number, out: Uint8Array, o: number) {
  const k = a > 1e-6 ? 1 / a : 0; out[o] = u8(a); out[o + 1] = s8(bx * k); out[o + 2] = s8(by * k); out[o + 3] = s8(bz * k); out[o + 4] = s8(c * k); out[o + 5] = s8(d * k);
}
/** `calm`, a share of the layer's peak: below it a probe's direction fades out. For the windows' and signs' direct light, which has no ray noise and a peak right at the glass, 0.015
 *  took a third of the direction away meters from a sign, and its light leaked onto the wall behind it (2026-12-30) */
export const calmOf = (name: string) => (name === 'shopsDirect' ? 0.0005 : name === 'lamps' || name === 'shops' ? 0.004 : 0.015);
export function encodeLayer(rgb: ArrayLike<number>, i: number, b: ArrayLike<number>, j: number, c2: number, d2: number, peak: number, out: Uint8Array, o: number, calm = 0.015) {
  const y = lum(rgb[i], rgb[i + 1], rgb[i + 2]), k = 1 / (y + calm * peak); // where a layer brings next to nothing, its direction is only ray noise
  for (let c = 0; c < 3; c++) { out[o + c] = u8(Math.sqrt(Math.max(0, rgb[i + c]) / peak)); out[o + 3 + c] = s8(b[j + c] * k); }
  out[o + 6] = s8(c2 * k); out[o + 7] = s8(d2 * k);
}
export const lum = (r: number, g: number, b: number) => r * 0.2126 + g * 0.7152 + b * 0.0722;

/** File = u32 header length, header JSON, then the body, one deflate-raw stream per section (`sections`), so a reader inflates only what it needs: the ground under the street columns (of the fine grid, in a boot file too), then per grid, a bit per probe (1: some lookup
 *  from the street can reach it), the sky's 6 channels then each
 *  layer's 8, every channel coded by codec.ts with the step QUANT gives it. */
export function packFile(h: GiHeader, body: Uint8Array): Uint8Array {
  const j = new TextEncoder().encode(JSON.stringify(h)), out = new Uint8Array(4 + j.length + body.length);
  new DataView(out.buffer).setUint32(0, j.length, true); out.set(j, 4); out.set(body, 4 + j.length); return out;
}
export function readHeader(buf: ArrayBuffer): { header: GiHeader; body: Uint8Array } {
  const n = new DataView(buf).getUint32(0, true); if (n > 1 << 16) throw new Error('not a light volume');
  const header = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))) as GiHeader;
  if (header.magic !== GI_MAGIC) throw new Error(`light volume ${header.magic}, expected ${GI_MAGIC}`);
  return { header, body: new Uint8Array(buf, 4 + n) };
}

/** The two sun keyframes around a clock time and the blend between them. Before the first or after the last: that one. */
export function sunBlend(keys: number[], minutes: number): { i: number; j: number; t: number } {
  const n = keys.length; if (minutes <= keys[0]) return { i: 0, j: 0, t: 0 }; if (minutes >= keys[n - 1]) return { i: n - 1, j: n - 1, t: 0 };
  let i = 0; while (keys[i + 1] < minutes) i++;
  return { i, j: i + 1, t: (minutes - keys[i]) / (keys[i + 1] - keys[i]) };
}
