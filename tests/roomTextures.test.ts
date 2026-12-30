/** Rooms' compressed maps: which card gets them, 512 first, 1024 beside them one map a frame, shown together, page copies let go. */
import test from 'node:test';
import assert from 'node:assert/strict';
import type * as THREE from 'three/webgpu';
import { packBlocks } from '../src/interiors/runtime/surfacePack';
import { resetFine, startFineTextures, fineSettled, fineStats } from '../src/render/fineTextures';

const G = globalThis as unknown as Record<string, unknown>;
const px = (n: number, v: number) => new Uint8ClampedArray(n * n * 4).fill(v);

test('a slot packs to full mip chains of 16 bytes a block, missing maps to neutral ones', () => {
  const r = packBlocks(16, null, px(16, 128), null);
  for (const m of ['albedo', 'relief', 'wear'] as const) assert.deepEqual(r.blocks[m].map((b) => b.length), [256, 64, 16, 16, 16]);
  assert.deepEqual([...r.blocks.wear[0].subarray(0, 2), ...r.blocks.wear[0].subarray(8, 10)], [255, 255, 180, 180], 'AO 1, roughness 180'); assert.deepEqual(r.mean, [0, 0, 0]);
});
test('compressed only where both formats exist', async () => {
  G.location = { search: '', href: 'http://x/' };
  const R = await import('../src/interiors/runtime/roomTextures.ts?card') as typeof import('../src/interiors/runtime/roomTextures'), initTexture = () => undefined;
  const gl = (...have: string[]) => ({ initTexture, backend: { gl: { getExtension: (n: string) => (have.includes(n) ? {} : null) } } });
  assert.equal(R.useCompressedRooms(gl('EXT_texture_compression_bptc', 'EXT_texture_compression_rgtc')), true);
  assert.equal(R.useCompressedRooms(gl('EXT_texture_compression_bptc')), false);
  assert.equal(R.useCompressedRooms({ initTexture, hasFeature: (n: string) => n === 'texture-compression-bc', backend: { isWebGPUBackend: true } }), true);
  assert.equal(R.useCompressedRooms({ initTexture, hasFeature: () => false, backend: { isWebGPUBackend: true } }), false);
  G.location = { search: '?roombc=0', href: 'http://x/' }; assert.equal(R.useCompressedRooms(gl('EXT_texture_compression_bptc', 'EXT_texture_compression_rgtc')), false);
});
test('256 first, then 1024 shown at once, no page copies left', { timeout: 110_000 }, async () => {
  G.location = { search: '', href: 'http://x/' };
  G.OffscreenCanvas = class { constructor(public w: number, public h: number) {} getContext() { let v = 0; return { drawImage: (b: { v: number }) => { v = b.v; }, getImageData: () => ({ data: px(this.w, v) }) }; } };
  G.createImageBitmap = async (b: { v: number }) => ({ v: b.v, close() {} });
  const asked: string[] = [];
  G.fetch = async (u: string) => /first\.json$/.test(u) ? { ok: true, headers: new Headers({ 'content-type': 'application/json' }), json: async () => new Proxy({}, { get: () => ({ k: 'color', t: [], f: 256 }) }) } : (asked.push(u), { ok: true, blob: async () => ({ v: /\/256\//.test(u) ? 50 : 200 }) });
  const R = await import('../src/interiors/runtime/roomTextures'), M = await import('../src/interiors/runtime/surfaceTextures'), sent: string[] = []; let inFrame = 0, most = 0;
  assert.equal(R.useCompressedRooms({ hasFeature: () => true, backend: { isWebGPUBackend: true }, initTexture(t: THREE.CompressedArrayTexture) { sent.push(`${t.name} ${t.mipmaps[0].width} ${[...t.layerUpdates]}`); most = Math.max(most, ++inFrame); t.clearLayerUpdates(); } }), true);
  M.SLOTS.splice(3); // three slots are enough here
  resetFine((cb) => { setTimeout(() => { inFrame = 0; cb(); }, 0); });
  const loading = M.loadSurfaceTextures('/', 1024), { uv } = await import('three/tsl');
  R.roomColour(M.albedoArray, uv(), 0); R.roomDetail(M.detailArray, uv(), 0);
  await loading; const now = () => R.roomsShown()!; const first = now();
  assert.equal(first.albedo.image.width, 256); assert.equal(asked.length, 9); assert.ok(asked.every((u) => /\/256\//.test(u))); assert.equal(sent.length, 12, 'three grey sets, then nine maps'); assert.equal(first.albedo.mipmaps.length, 0); let gone = 0; first.albedo.addEventListener('dispose', () => { gone++; });
  inFrame = most = 0; startFineTextures(); await fineSettled(); const full = now();
  assert.equal(full.albedo.image.width, 1024); assert.equal(sent.length, 21); assert.equal(most, 1, 'one upload a frame'); assert.equal(gone, 1); assert.equal(fineStats.broken, 0);
  assert.equal(full.wear.mipmaps.length, 0); assert.deepEqual([...(M.meanTex.image.data as Uint8Array).slice(0, 4)], [200, 200, 200, 255]);
});
test('a slot whose map never came is grey on the card, not black: the set goes up whole and grey before any slot', async () => {
  const R = await import('../src/interiors/runtime/roomTextures.ts?grey') as typeof import('../src/interiors/runtime/roomTextures'), sent: { name: string; layers: number; black: boolean }[] = [];
  R.setRoomLayers(3); R.useCompressedRooms({ hasFeature: () => true, initTexture: (t: THREE.CompressedArrayTexture) => { const d = t.mipmaps[0].data as unknown as Uint8Array, one = d.length / 3; sent.push({ name: t.name, layers: t.layerUpdates.size, black: d.subarray(one * 2, one * 2 + 16).every((v) => v === 0) }); t.layerUpdates.clear(); } });
  R.roomSet(8, true); assert.equal(sent.length, 3); assert.ok(sent.every((s) => s.layers === 0 && !s.black), JSON.stringify(sent));
});
