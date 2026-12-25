/** Rooms' arrays: 512 maps first, the 1024 ones slot by slot, and the page's copy let go at the end, whenever the uploads fall. */
import test from 'node:test';
import assert from 'node:assert/strict';
import type * as THREE from 'three/webgpu';
import { resetFine, startFineTextures, fineSettled, fineStats } from '../src/render/fineTextures';

/** the renderer's part: uploads a changed array, whole or by layers, then calls onUpdate */
const upload = (t: THREE.DataArrayTexture & { sent?: number }, log: (number | 'all')[]) => {
  if (t.version === (t.sent ?? 0)) return; t.sent = t.version;
  if (t.layerUpdates.size) log.push(...t.layerUpdates); else log.push('all'); t.clearLayerUpdates(); t.onUpdate?.(t as never);
};
for (const [name, drawnFirst, everyFrame] of [['drawn before the full maps come', true, true], ['first drawn after them', false, false], ['drawn before, uploads late', true, false]] as [string, boolean, boolean][]) test(`rooms ${name}`, async () => {
  const G = globalThis as unknown as Record<string, unknown>, urls: string[] = [];
  G.location = { search: '', href: 'http://x/' };
  G.OffscreenCanvas = class { constructor(public w: number, public h: number) {} getContext() { let v = 0; return { drawImage: (b: { v: number }) => { v = b.v; }, getImageData: () => ({ data: new Uint8ClampedArray(this.w * this.h * 4).fill(v) }) }; } };
  G.createImageBitmap = async (b: { v: number }) => ({ v: b.v, close() {} });
  G.fetch = async (u: string) => { if (/first\.json$/.test(u)) return { ok: false }; urls.push(u); return { ok: true, blob: async () => ({ v: /\/512\//.test(u) ? 50 : 200 }) }; };
  const M = await import(`../src/interiors/runtime/surfaceTextures.ts?${name}`) as typeof import('../src/interiors/runtime/surfaceTextures');
  const n = M.SLOTS.length, a: (number | 'all')[] = [], d: (number | 'all')[] = [];
  resetFine((cb) => { setTimeout(() => { if (everyFrame) { upload(M.albedoArray, a); upload(M.detailArray, d); } cb(); }, 0); });
  await M.loadSurfaceTextures('/', 1024);
  assert.equal(fineStats.queued, n); assert.ok(urls.every((u) => /\/512\//.test(u)));
  assert.equal((M.albedoArray.image.data as Uint8Array)[0], 50);
  if (drawnFirst) { upload(M.albedoArray, a); upload(M.detailArray, d); assert.deepEqual([a, d], [['all'], ['all']]); }
  startFineTextures(); await fineSettled();
  upload(M.albedoArray, a); upload(M.detailArray, d);
  for (const log of [a, d]) if (drawnFirst) assert.deepEqual(new Set(log), new Set(['all', ...Array(n).keys()]), 'every layer went up'); else assert.deepEqual(log, ['all']);
  assert.equal(M.albedoArray.image.data, null, 'albedo copy let go'); assert.equal(M.detailArray.image.data, null, 'detail copy let go'); assert.equal(fineStats.broken, 0);
});
