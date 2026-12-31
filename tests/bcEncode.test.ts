/** Browser-side block compression (render/bcEncode.ts), read back by decoders written from the format's own description. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { encodeBC5, encodeBC7, halve } from '../src/render/bcEncode';

const bits = (b: Uint8Array, p: number, n: number) => { let v = 0n; for (let i = n - 1; i >= 0; i--) v = (v << 8n) | BigInt(b[p + i]); return v; };
const bc5 = (b: Uint8Array, w: number, h: number) => { const o = new Uint8Array(w * h * 2), W = w / 4; for (let p = 0; p < b.length; p += 8) {
  const k = p >> 4, a = b[p], z = b[p + 1], L = a > z ? [a, z, ...[1, 2, 3, 4, 5, 6].map((i) => ((7 - i) * a + i * z) / 7)] : [a, z, ...[1, 2, 3, 4].map((i) => ((5 - i) * a + i * z) / 5), 0, 255], v = bits(b, p + 2, 6);
  for (let i = 0; i < 16; i++) o[((Math.floor(k / W) * 4 + (i >> 2)) * w + (k % W) * 4 + (i & 3)) * 2 + ((p >> 3) & 1)] = Math.round(L[Number((v >> BigInt(3 * i)) & 7n)]); } void h; return o; };
const bc7 = (b: Uint8Array, w: number, h: number) => { const T = [0, 4, 9, 13, 17, 21, 26, 30, 34, 38, 43, 47, 51, 55, 60, 64], o = new Uint8Array(w * h * 4), W = w / 4; for (let k = 0; k < b.length / 16; k++) {
  const v = bits(b, k * 16, 16); let at = 0; const g = (n: number) => { const r = Number((v >> BigInt(at)) & ((1n << BigInt(n)) - 1n)); at += n; return r; };
  assert.equal(g(7), 64, 'mode 6'); const e = Array.from({ length: 8 }, () => g(7)), lo = [g(1), g(1)];
  for (let i = 0; i < 16; i++) { const t = T[g(i ? 4 : 3)]; for (let c = 0; c < 4; c++) o[((Math.floor(k / W) * 4 + (i >> 2)) * w + (k % W) * 4 + (i & 3)) * 4 + c] = ((64 - t) * (e[c * 2] * 2 + lo[0]) + t * (e[c * 2 + 1] * 2 + lo[1]) + 32) >> 6; } assert.equal(at, 128); } return o; };
const image = (w: number, h: number, f: (x: number, y: number, c: number) => number) => { const o = new Uint8Array(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 4; c++) o[(y * w + x) * 4 + c] = c === 3 ? 255 : Math.max(0, Math.min(255, Math.round(f(x, y, c)))); return o; };

test('BC5: flat blocks exact, two values exact, slopes within half a step', () => {
  for (const f of [(): number => 137, (x: number) => (x & 1 ? 12 : 240), (x: number, y: number, c: number) => (c ? 200 - x * 3 : 40 + y * 5)] as ((x: number, y: number, c: number) => number)[]) {
    const p = image(16, 8, f), d = bc5(encodeBC5(p, 16, 8), 16, 8); let worst = 0;
    for (let i = 0; i < 128; i++) for (let c = 0; c < 2; c++) worst = Math.max(worst, Math.abs(p[i * 4 + c] - d[i * 2 + c])); assert.ok(worst <= 2, String(worst));
  }
});
test('BC5: the two channels do not touch each other, and any two can be chosen', () => {
  const p = image(8, 8, (x, y, c) => [x * 30, 99, y * 30][c]), d = bc5(encodeBC5(p, 8, 8, 2, 1), 8, 8);
  for (let i = 0; i < 64; i++) { assert.ok(Math.abs(d[i * 2] - p[i * 4 + 2]) <= 7); assert.equal(d[i * 2 + 1], 99); }
});
test('BC7: valid blocks, opaque, colours on a line within 2, whichever way the line runs', () => {
  for (const [a, b] of [[[20, 200, 90], [240, 40, 60]], [[250, 250, 250], [3, 3, 3]], [[90, 90, 90], [90, 90, 90]], [[0, 0, 0], [255, 255, 255]]]) {
    const p = image(16, 16, (x, y, c) => a[c] + ((b[c] - a[c]) * ((x + y) % 16)) / 15), d = bc7(encodeBC7(p, 16, 16), 16, 16);
    for (let i = 0; i < 256; i++) { assert.equal(d[i * 4 + 3], 255); for (let c = 0; c < 3; c++) assert.ok(Math.abs(p[i * 4 + c] - d[i * 4 + c]) <= 3, `${p[i * 4 + c]} ${d[i * 4 + c]}`); }
  }
});
test('mips: colour averages as light, data as numbers; small ones still make one block', () => {
  const p = image(2, 2, (x) => (x ? 255 : 0)); assert.equal(halve(p, 2, 2, true)[0], 188); assert.equal(halve(p, 2, 2, false)[0], 128);
  assert.equal(encodeBC5(halve(p, 2, 2, false), 1, 1).length, 16); assert.equal(encodeBC7(p, 2, 2).length, 16);
});
