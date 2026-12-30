/**
 * Room light in blocks the graphics card reads directly: a quarter to an eighth of the plain pixels' memory. Made in the build worker from the
 * same light file, so there is nothing extra to download and a card without these formats keeps the plain arrays (runtime/lightmaps.ts).
 *   lamp light: BC6H (HDR color), one line through a block's colors in half-float space, 10-bit ends, 16 steps (mode 11)
 *   window light and the light's direction along the face: BC7 mode 6, opaque
 * No three import: tested in Node (tests/lightBlocks.test.ts), with a decoder for both.
 */
const W4 = [0, 4, 9, 13, 17, 21, 26, 30, 34, 38, 43, 47, 51, 55, 60, 64];
const P = new Float32Array(48), IX = new Uint8Array(16), BI = new Uint8Array(16), a = new Float32Array(3), b = new Float32Array(3), qa = new Float32Array(3), qb = new Float32Array(3), ba = new Int32Array(3), bb = new Int32Array(3), ca = new Int32Array(3), cb = new Int32Array(3), sa = new Float32Array(3), sb = new Float32Array(3);
interface Space { /** nearest code of a value */ code(v: number): number; /** a code's value */ value(q: number): number }

/** Fits one line through the 16 colors in P: codes of its ends in ba and bb, steps in BI (the first step's top bit is 0: it is not stored) */
function fit(S: Space) {
  let mx = 0, my = 0, mz = 0; for (let i = 0; i < 48; i += 3) { mx += P[i]; my += P[i + 1]; mz += P[i + 2]; } mx /= 16; my /= 16; mz /= 16;
  let xx = 0, xy = 0, xz = 0, yy = 0, yz = 0, zz = 0; for (let i = 0; i < 48; i += 3) { const x = P[i] - mx, y = P[i + 1] - my, z = P[i + 2] - mz; xx += x * x; xy += x * y; xz += x * z; yy += y * y; yz += y * z; zz += z * z; }
  let vx = xx + 1e-3, vy = yy + 1e-3, vz = zz + 1e-3; if (xy < 0 && xx > yy) vy = -vy; if (xz < 0 && xx > zz) vz = -vz;
  for (let k = 0; k < 6; k++) { const x = xx * vx + xy * vy + xz * vz, y = xy * vx + yy * vy + yz * vz, z = xz * vx + yz * vy + zz * vz, m = Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) || 1; vx = x / m; vy = y / m; vz = z / m; }
  const vl = Math.hypot(vx, vy, vz) || 1; vx /= vl; vy /= vl; vz /= vl; let t0 = Infinity, t1 = -Infinity;
  for (let i = 0; i < 48; i += 3) { const t = (P[i] - mx) * vx + (P[i + 1] - my) * vy + (P[i + 2] - mz) * vz; if (t < t0) t0 = t; if (t > t1) t1 = t; }
  a[0] = mx + vx * t0; a[1] = my + vy * t0; a[2] = mz + vz * t0; b[0] = mx + vx * t1; b[1] = my + vy * t1; b[2] = mz + vz * t1; let best = Infinity;
  for (let pass = 0; pass < 4; pass++) {
    for (let c = 0; c < 3; c++) { ca[c] = S.code(a[c]); cb[c] = S.code(b[c]); qa[c] = S.value(ca[c]); qb[c] = S.value(cb[c]); }
    const dx = qb[0] - qa[0], dy = qb[1] - qa[1], dz = qb[2] - qa[2], len = dx * dx + dy * dy + dz * dz; let e = 0, ss = 0, st = 0, tt = 0; sa.fill(0); sb.fill(0);
    for (let i = 0; i < 16; i++) {
      const x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2], t = len ? Math.min(64, Math.max(0, (((x - qa[0]) * dx + (y - qa[1]) * dy + (z - qa[2]) * dz) / len) * 64)) : 0; let q = Math.round((t / 64) * 15); if (q < 15 && Math.abs(W4[q + 1] - t) < Math.abs(W4[q] - t)) q++; else if (q > 0 && Math.abs(W4[q - 1] - t) < Math.abs(W4[q] - t)) q--; IX[i] = q;
      const w = W4[q] / 64, s = 1 - w, ex = x - qa[0] - dx * w, ey = y - qa[1] - dy * w, ez = z - qa[2] - dz * w; e += ex * ex + ey * ey + ez * ez; ss += s * s; st += s * w; tt += w * w; sa[0] += s * x; sa[1] += s * y; sa[2] += s * z; sb[0] += w * x; sb[1] += w * y; sb[2] += w * z;
    }
    if (e >= best) break; best = e; ba.set(ca); bb.set(cb); BI.set(IX);
    const det = ss * tt - st * st; if (Math.abs(det) < 1e-6) break; for (let c = 0; c < 3; c++) { a[c] = (sa[c] * tt - sb[c] * st) / det; b[c] = (sb[c] * ss - sa[c] * st) / det; }
  }
  if (BI[0] > 7) { for (let c = 0; c < 3; c++) { const t = ba[c]; ba[c] = bb[c]; bb[c] = t; } for (let i = 0; i < 16; i++) BI[i] = 15 - BI[i]; }
}
let O: Uint8Array, op = 0, acc = 0, nb = 0;
const put = (v: number, bits: number) => { acc |= v << nb; nb += bits; while (nb >= 8) { O[op++] = acc & 255; acc >>>= 8; nb -= 8; } };
const steps = () => { put(BI[0], 3); for (let i = 1; i < 16; i++) put(BI[i], 4); };

/** half-float bits of a value 0 .. 65504, as a number that can sit between two of them (so averages stay smooth) */
const F = new Float32Array(1), U = new Uint32Array(F.buffer);
const toHalf = (v: number) => { if (v <= 0) return 0; if (v < 6.103515625e-5) return v * 16777216; F[0] = Math.min(65504, v); return (U[0] - 0x38000000) / 8192; };
const fromHalf = (h: number) => { const e = h >> 10, m = h & 1023; return e ? (1 + m / 1024) * 2 ** (e - 15) : m * 2 ** -24; };
const unq = (q: number) => (q === 0 ? 0 : q === 1023 ? 0xffff : ((q << 16) + 0x8000) >> 10);
const HDR: Space = { code: (h) => Math.max(0, Math.min(1023, Math.round(h / 31 - 0.5))), value: (q) => (unq(q) * 31) / 64 };
const LDR: Space = { code: (v) => Math.max(0, Math.min(127, Math.round((v - 1) / 2))), value: (q) => q * 2 + 1 };

/** RGBM pixels (rgb x a x range) as BC6H unsigned; w and h multiples of 4 */
export function encodeLamp(px: Uint8Array, w: number, h: number, range: number, out: Uint8Array): Uint8Array {
  O = out; op = 0; acc = 0; nb = 0; const k = range / 65025;
  for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) {
    for (let i = 0; i < 16; i++) { const o = ((y + (i >> 2)) * w + x + (i & 3)) * 4, m = px[o + 3] * k; P[3 * i] = toHalf(px[o] * m); P[3 * i + 1] = toHalf(px[o + 1] * m); P[3 * i + 2] = toHalf(px[o + 2] * m); }
    fit(HDR); put(3, 5); for (const E of [ba, bb]) for (let c = 0; c < 3; c++) put(E[c], 10); steps();
  }
  return out;
}
/** the first three channels of RGBA pixels as BC7 mode 6 */
export function encodeWindow(px: Uint8Array, w: number, h: number, out: Uint8Array): Uint8Array {
  O = out; op = 0; acc = 0; nb = 0;
  for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) {
    for (let i = 0; i < 16; i++) { const o = ((y + (i >> 2)) * w + x + (i & 3)) * 4; P[3 * i] = px[o]; P[3 * i + 1] = px[o + 1]; P[3 * i + 2] = px[o + 2]; }
    fit(LDR); put(64, 7); for (let c = 0; c < 3; c++) { put(ba[c], 7); put(bb[c], 7); } put(127, 7); put(127, 7); put(1, 1); put(1, 1); steps();
  }
  return out;
}
/** A room's light in blocks, in place. An atlas whose size is no multiple of 4 (the quick bake's) is filled up with its last row and column. */
export function toBlocks(lm: { w: number; h: number; rgbm: Uint8Array; win: Uint8Array; blocks?: boolean }, range: number) {
  if (lm.blocks) return; const w = Math.ceil(lm.w / 4) * 4, h = Math.ceil(lm.h / 4) * 4;
  const whole = (px: Uint8Array) => { if (w === lm.w && h === lm.h) return px; const q = new Uint8Array(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (Math.min(y, lm.h - 1) * lm.w + Math.min(x, lm.w - 1)) * 4; q.set(px.subarray(o, o + 4), (y * w + x) * 4); } return q; };
  lm.rgbm = encodeLamp(whole(lm.rgbm), w, h, range, new Uint8Array(w * h)); lm.win = encodeWindow(whole(lm.win), w, h, new Uint8Array(w * h)); lm.w = w; lm.h = h; lm.blocks = true;
}
const reader = (d: Uint8Array, o: number) => { let p = o * 8; return (n: number) => { let v = 0; for (let i = 0; i < n; i++, p++) v |= ((d[p >> 3] >> (p & 7)) & 1) << i; return v; }; };
/** One pixel's rgb, as the card decodes it (tests) */
export function decodeLamp(d: Uint8Array, w: number, x: number, y: number): [number, number, number] {
  const g = reader(d, ((y >> 2) * (w >> 2) + (x >> 2)) * 16); if (g(5) !== 3) throw new Error('mode'); const e = [0, 1, 2, 3, 4, 5].map(() => unq(g(10))), at = (y & 3) * 4 + (x & 3); let q = 0; for (let i = 0; i <= at; i++) q = g(i ? 4 : 3);
  return [0, 1, 2].map((c) => fromHalf((((e[c] * (64 - W4[q]) + e[c + 3] * W4[q] + 32) >> 6) * 31) >> 6)) as [number, number, number];
}
export function decodeWindow(d: Uint8Array, w: number, x: number, y: number): [number, number, number] {
  const g = reader(d, ((y >> 2) * (w >> 2) + (x >> 2)) * 16); if (g(7) !== 64) throw new Error('mode'); const e = Array.from({ length: 8 }, () => g(7)), p0 = g(1), p1 = g(1), at = (y & 3) * 4 + (x & 3); let q = 0; for (let i = 0; i <= at; i++) q = g(i ? 4 : 3);
  return [0, 1, 2].map((c) => ((e[2 * c] * 2 + p0) * (64 - W4[q]) + (e[2 * c + 1] * 2 + p1) * W4[q] + 32) >> 6) as [number, number, number];
}
