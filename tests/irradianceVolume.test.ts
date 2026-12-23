import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { cellVolume, sampleVolume, volumeTexture, volumeUVW, type IrradianceVolume } from '../src/render/irradianceVolume';

/** a 3 x 2 x 2 volume, x fastest (interiors' layout): rgb = (x index, y index, z index), a = 1 */
function vol(): IrradianceVolume {
  const dims: [number, number, number] = [3, 2, 2], data = new Float32Array(3 * 2 * 2 * 4);
  for (let k = 0; k < 2; k++) for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) data.set([i, j, k, 1], ((k * 2 + j) * 3 + i) * 4);
  return { origin: [1, 0, -2], cell: 0.5, dims, data };
}

test('probe (i, j, k) sits at origin + (i, j, k) * cell and samples exactly', () => {
  const v = vol();
  assert.deepEqual(sampleVolume(v, [1 + 2 * 0.5, 0.5, -2]), [2, 1, 0, 1]);
  assert.deepEqual(sampleVolume(v, [1, 0, -1.5]), [0, 0, 1, 1]);
});

test('between probes is trilinear, outside the box clamps to the face', () => {
  const v = vol(), s = sampleVolume(v, [1.25, 0.25, -1.75]);
  for (const [a, b] of s.map((q, c) => [q, [0.5, 0.5, 0.5, 1][c]])) assert.ok(Math.abs(a - b) < 1e-6);
  assert.deepEqual(sampleVolume(v, [-50, 9, 40]), [0, 1, 1, 1]);
});

test('texture coordinates put probe centres on texel centres', () => {
  const v = vol(), first = volumeUVW(v, [1, 0, -2]), last = volumeUVW(v, [2, 0.5, -1.5]);
  assert.deepEqual(first, [0.5 / 3, 0.25, 0.25]);
  assert.ok(Math.abs(last[0] - 2.5 / 3) < 1e-9 && last[1] === 0.75 && last[2] === 0.75);
});

test('the 3D texture is half float RGBA, linear and clamped, values round-trip', () => {
  const v = vol(), t = volumeTexture(v);
  assert.equal(t.type, THREE.HalfFloatType); assert.equal(t.magFilter, THREE.LinearFilter); assert.equal(t.wrapR, THREE.ClampToEdgeWrapping);
  const h = t.image.data as Uint16Array;
  assert.equal(h.length, v.data.length);
  for (let i = 0; i < h.length; i++) assert.equal(THREE.DataUtils.fromHalfFloat(h[i]), v.data[i]);
});

test('a story-state variant cell uses its parent cell volume', () => {
  const v = vol();
  const cells = [{ id: 4, irradiance: v }, { id: 9, variant: { of: 4 } }, { id: 11 }];
  assert.equal(cellVolume(cells, 1), v);
  assert.equal(cellVolume(cells, 2), null);
});
