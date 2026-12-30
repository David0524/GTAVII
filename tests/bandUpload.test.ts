/** Uploads in bands: every byte once, no step too large, and the filled texture takes the visible one's place cleanly. */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { BAND_BYTES, bands, blockRow, canBand, reserve, sendBands, trade, type Mip } from '../src/render/bandUpload';

const chain = (w: number, h: number, block: number): Mip[] => { const o: Mip[] = []; let v = 1; for (;;) { o.push({ data: new Uint8Array(Math.ceil(w / 4) * Math.ceil(h / 4) * block).map(() => (v = (v * 73 + 41) & 255)), width: w, height: h }); if (w === 1 && h === 1) return o; w = Math.max(1, w >> 1); h = Math.max(1, h >> 1); } };

for (const [w, h, block, steps] of [[2048, 2048, 16, 4], [2048, 2048, 8, 2], [1024, 1024, 16, 1], [512, 128, 16, 1], [2048, 1024, 16, 2]]) test(`${w}x${h}, ${block} bytes a block: ${steps} steps, every byte once, in order`, () => {
  const mips = chain(w, h, block), cut = bands(mips), back = mips.map((m) => new Uint8Array(m.data.length)), seen = mips.map(() => 0);
  assert.equal(cut.length, steps);
  for (const s of cut) { assert.ok(s.reduce((n, b) => n + b.data.length, 0) <= BAND_BYTES); for (const b of s) { assert.equal(b.y % 4, 0); assert.ok(b.h % 4 === 0 || b.y + b.h === mips[b.level].height); back[b.level].set(b.data, (b.y / 4) * b.row); seen[b.level] += b.data.length; } }
  mips.forEach((m, l) => { assert.equal(seen[l], m.data.length); assert.deepEqual(back[l], m.data); });
});
test('plain pixels are not blocks, and then nothing is banded', () => {
  const px = [{ data: new Uint8Array(64 * 64 * 4), width: 64, height: 64 }]; assert.equal(blockRow(px[0]), 0);
  assert.equal(canBand({ backend: { isWebGPUBackend: true, device: {}, get() {} } }, px), false); assert.equal(canBand({ backend: { isWebGPUBackend: true, device: {}, get() {} } }, chain(64, 64, 16)), true); assert.equal(canBand({ backend: {} }, chain(64, 64, 16)), false);
});
for (const gpu of [true, false]) test(`trade, ${gpu ? 'WebGPU' : 'WebGL2'}: the visible texture gets the filled memory, the spare is freed, nothing is sent twice`, () => {
  // as much of three as the bands use: creates on initTexture, uploads only when dataReady, forgets on dispose
  const rec = new Map<object, Record<string, unknown>>(), live = new Set<object>(), sent: object[] = []; let whole = 0; const key = gpu ? 'texture' : 'textureGPU';
  const forget = (e: { target: unknown }) => { const t = e.target as THREE.Texture; live.delete(rec.get(t)![key] as object); rec.delete(t); t.removeEventListener('dispose', forget); };
  let bound: object | null = null;
  const renderer = { initTexture(t: THREE.Texture) { if (!rec.has(t)) { const h = { id: live.size }; live.add(h); rec.set(t, { [key]: h, glTextureType: 1, glFormat: 2 }); t.addEventListener('dispose', forget); } if (t.source.dataReady) whole++; },
    backend: gpu ? { isWebGPUBackend: true, get: (t: object) => rec.get(t) ?? {}, device: { queue: { writeTexture: (to: { texture: object }) => sent.push(to.texture) } } } : { get: (t: object) => rec.get(t) ?? {}, state: { bindTexture: (_: number, h: object) => { bound = h; } }, gl: { compressedTexSubImage2D: () => sent.push(bound!) } } };
  const make = (px: number) => new THREE.CompressedTexture(chain(px, px, 16) as never, px, px, THREE.RGBA_BPTC_Format as never), shown = make(256), full = make(1024);
  shown.needsUpdate = true; renderer.initTexture(shown); assert.equal(whole, 1); const old = rec.get(shown)![key] as object, v = shown.version;
  reserve(renderer, full); assert.equal(whole, 1); const steps = bands(full.mipmaps as never); let bytes = 0; for (const s of steps) bytes += sendBands(renderer, full, s);
  const filled = rec.get(full)![key] as object; assert.equal(bytes, full.mipmaps.reduce((n, m) => n + (m.data as unknown as Uint8Array).length, 0)); assert.ok(sent.every((x) => x === filled));
  trade(renderer, shown, full);
  assert.equal(rec.get(shown)![key], filled); assert.deepEqual([...live], [filled]); assert.ok(!live.has(old)); assert.equal(whole, 1); assert.ok(shown.version > v); assert.equal(shown.image.width, 1024); assert.equal(shown.mipmaps.length, 11); assert.equal(shown.source.dataReady, true);
});
