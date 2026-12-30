import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { decodeLamp, decodeWindow, encodeLamp, encodeWindow } from '../src/interiors/lightBlocks';
import { LM_RANGE } from '../src/interiors/bake';
const room = (id: string) => { const b = gunzipSync(fs.readFileSync(`public/data/interiors/light/${id}.bin.gz`)), n = b.readUInt32LE(0), head = JSON.parse(b.subarray(4, 4 + n).toString()), d = new Uint8Array(b.buffer, b.byteOffset + 4 + n), T = head.w * head.h * 4; return { w: head.w as number, h: head.h as number, lamp: d.subarray(0, T), win: d.subarray(T, 2 * T) }; };
test('flat, black and very bright blocks come back right', () => {
  for (const [r, g, b, m] of [[0, 0, 0, 1], [255, 255, 255, 255], [255, 180, 90, 128], [12, 9, 5, 3]]) { const px = new Uint8Array(64); for (let i = 0; i < 16; i++) px.set([r, g, b, m], i * 4); const out = encodeLamp(px, 4, 4, LM_RANGE, new Uint8Array(16)), got = decodeLamp(out, 4, 2, 3), k = (m / 65025) * LM_RANGE; [r, g, b].forEach((v, c) => assert.ok(Math.abs(got[c] - v * k) <= 0.02 * v * k + 0.0006, `${got} for ${[r, g, b].map((q) => q * k)}`)); }
});
test('a shadow edge inside a block stays an edge', () => { const px = new Uint8Array(64); for (let i = 0; i < 16; i++) px.set((i & 3) < 2 ? [255, 200, 140, 160] : [255, 200, 140, 8], i * 4); const out = encodeLamp(px, 4, 4, LM_RANGE, new Uint8Array(16)); assert.ok(decodeLamp(out, 4, 1, 1)[0] / decodeLamp(out, 4, 2, 1)[0] > 17); });
for (const id of ['interior.corwin_lobby', 'interior.arden_lobby']) test(`${id}: blocks look like the plain pixels`, () => {
  const R = room(id), t0 = performance.now(), L = encodeLamp(R.lamp, R.w, R.h, LM_RANGE, new Uint8Array(R.w * R.h)), t1 = performance.now(), W = encodeWindow(R.win, R.w, R.h, new Uint8Array(R.w * R.h)), t2 = performance.now(); const el: number[] = [], ew: number[] = [];
  for (let y = 1; y < R.h; y += 7) for (let x = 3; x < R.w; x += 11) { const o = (y * R.w + x) * 4, k = (R.lamp[o + 3] / 65025) * LM_RANGE, a = [0, 1, 2].map((c) => R.lamp[o + c] * k), b = decodeLamp(L, R.w, x, y), lum = (q: number[]) => 0.3 * q[0] + 0.59 * q[1] + 0.11 * q[2]; el.push(Math.abs(lum(b) - lum(a)) / (lum(a) + 0.02)); const v = decodeWindow(W, R.w, x, y); ew.push(Math.max(...[0, 1, 2].map((c) => Math.abs(v[c] - R.win[o + c])))); }
  el.sort((p, q) => p - q); ew.sort((p, q) => p - q); const mean = (q: number[]) => q.reduce((s, v) => s + v, 0) / q.length, at = (q: number[], f: number) => q[Math.floor(q.length * f)];
  console.log(`${id}: lamp mean ${(100 * mean(el)).toFixed(2)}%, 99% ${(100 * at(el, 0.99)).toFixed(1)}%, worst ${(100 * at(el, 0.9999)).toFixed(0)}%; window mean ${mean(ew).toFixed(2)}, 99% ${at(ew, 0.99)} of 255; ${(t1 - t0).toFixed(0)} + ${(t2 - t1).toFixed(0)} ms`);
  assert.ok(mean(el) < 0.01 && at(el, 0.99) < 0.06); assert.ok(mean(ew) < 2.5);
});
