/** Interiors surface slots: the worker's packing gives the bytes the page used to make. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { packSlot } from '../src/interiors/runtime/surfacePack';

const px = (v: number[]) => new Uint8ClampedArray(v);
test('packs normal.xy, AO, roughness and the mean colour', () => {
  const r = packSlot(2, px([10, 20, 30, 255, 30, 40, 50, 255]), px([1, 2, 3, 255, 4, 5, 6, 255]), px([200, 100, 0, 255, 201, 101, 1, 255]));
  assert.deepEqual([...r.albedo!], [10, 20, 30, 128, 30, 40, 50, 128]);
  assert.deepEqual([...r.detail], [1, 2, 200, 100, 4, 5, 201, 101]);
  assert.deepEqual(r.mean, [20, 30, 40]);
});
test('missing maps keep the neutral values', () => {
  const r = packSlot(1, null, null, null);
  assert.equal(r.albedo, null); assert.deepEqual([...r.detail], [128, 128, 255, 180]); assert.deepEqual(r.mean, [0, 0, 0]);
});
