/**
 * Transform coding for the light volume (pure; the bake encodes, the relight worker decodes). Light in open air is smooth,
 * so each 4×4×4 brick of probes becomes one average and a few low frequencies; what the quantizer drops is mostly ray noise.
 * A channel is stored as 64 planes, one per frequency (all bricks' averages first, delta coded), a byte each with a 2-byte
 * escape; deflate then removes the zeros.
 */
const C = [0, 1, 2, 3].map((k) => [0, 1, 2, 3].map((n) => Math.sqrt((k ? 2 : 1) / 4) * Math.cos((Math.PI * (2 * n + 1) * k) / 8)));
/** frequencies from flat to fine */
const ORDER = Array.from({ length: 64 }, (_, i) => i).sort((a, b) => { const f = (i: number) => (i & 3) + ((i >> 2) & 3) + (i >> 4); return f(a) - f(b) || a - b; });
const FREQ = Array.from({ length: 64 }, (_, i) => (i & 3) + ((i >> 2) & 3) + (i >> 4));
/** quantizer step of a frequency: an orthonormal 4³ average is 8× the mean, and fine detail is allowed coarser steps */
const stepOf = (q: number, i: number) => (i === 0 ? q * 2 : q * 4 * (1 + 0.35 * FREQ[i]));
export const bricks = (d: number[]) => d.map((n) => Math.ceil(n / 4));

function dct(v: Float32Array, inverse: boolean) {
  const t = [0, 0, 0, 0];
  for (let ax = 0; ax < 3; ax++) { const s = 1 << (2 * ax); for (let i = 0; i < 64; i++) { if ((i >> (2 * ax)) & 3) continue;
    for (let k = 0; k < 4; k++) { let a = 0; for (let n = 0; n < 4; n++) a += v[i + n * s] * (inverse ? C[n][k] : C[k][n]); t[k] = a; } for (let k = 0; k < 4; k++) v[i + k * s] = t[k]; } }
}
/** `get(p)` the coded value (0..255 scale) of probe p, NaN where nobody ever looks; q: the average's error budget */
export function encodeChannel(dims: number[], get: (p: number) => number, q: number): Uint8Array {
  const [nx, ny, nz] = dims, [bx, by, bz] = bricks(dims), nb = bx * by * bz, co = new Int32Array(nb * 64), v = new Float32Array(64); let last = 0;
  for (let b = 0; b < nb; b++) {
    const i0 = (b % bx) * 4, j0 = (Math.floor(b / bx) % by) * 4, k0 = Math.floor(b / (bx * by)) * 4; let s = 0, n = 0;
    for (let e = 0; e < 64; e++) { const i = Math.min(nx - 1, i0 + (e & 3)), j = Math.min(ny - 1, j0 + ((e >> 2) & 3)), k = Math.min(nz - 1, k0 + (e >> 4)), a = get((k * ny + j) * nx + i); v[e] = a; if (!Number.isNaN(a)) { s += a; n++; } }
    if (!n) { co[b * 64] = last; continue; }
    for (let e = 0; e < 64; e++) if (Number.isNaN(v[e])) v[e] = s / n;
    dct(v, false); for (let e = 0; e < 64; e++) { const x = v[e] / stepOf(q, e); co[b * 64 + e] = e ? Math.sign(x) * Math.floor(Math.abs(x) + 0.38) : Math.round(x); } // a dead zone round zero
    last = co[b * 64];
  }
  const out: number[] = [], put = (x: number) => { if (x > -127 && x < 127) out.push(x & 255); else out.push(128, x & 255, (x >> 8) & 255); };
  for (const e of ORDER) { let p = 0; for (let b = 0; b < nb; b++) { const x = co[b * 64 + e]; put(e ? x : x - p); p = x; } }
  return Uint8Array.from(out);
}
/** Decodes one channel from `src` at `o` into `dst[p × stride + at]`; returns the next offset. */
export function decodeChannel(dims: number[], src: Uint8Array, o: number, q: number, dst: Uint8Array, stride: number, at: number): number {
  const [nx, ny, nz] = dims, [bx, by, bz] = bricks(dims), nb = bx * by * bz, co = new Int16Array(nb * 64), v = new Float32Array(64), live = new Uint8Array(nb);
  for (const e of ORDER) { let p = 0; for (let b = 0; b < nb; b++) { let x = (src[o++] << 24) >> 24; if (x === -128) { x = ((src[o] | (src[o + 1] << 8)) << 16) >> 16; o += 2; } if (e) { if (x) live[b] = 1; } else { x += p; p = x; } co[b * 64 + e] = x; } }
  for (let b = 0; b < nb; b++) {
    const i0 = (b % bx) * 4, j0 = (Math.floor(b / bx) % by) * 4, k0 = Math.floor(b / (bx * by)) * 4;
    if (live[b]) { for (let e = 0; e < 64; e++) v[e] = co[b * 64 + e] * stepOf(q, e); dct(v, true); } else v.fill((co[b * 64] * stepOf(q, 0)) / 8);
    for (let k = k0; k < Math.min(nz, k0 + 4); k++) for (let j = j0; j < Math.min(ny, j0 + 4); j++) for (let i = i0; i < Math.min(nx, i0 + 4); i++) { const a = v[(k - k0) * 16 + (j - j0) * 4 + i - i0] + 0.5; dst[((k * ny + j) * nx + i) * stride + at] = a < 0 ? 0 : a > 255 ? 255 : a; }
  }
  return o;
}
