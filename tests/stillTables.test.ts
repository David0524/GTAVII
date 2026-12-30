import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { installStillTables } from '../src/render/stillTables';

/* eslint-disable @typescript-eslint/no-explicit-any */
/** What the graphics card holds must equal what three's own path (send at every draw) would have put there, at every draw. */
test('a dynamic attribute goes up when it changed, when it is new or made afresh, and otherwise not', () => {
  const gpu = new Map<any, Float32Array>(), data = new Map<any, any>(); let ups = 0;
  const R: any = { _attributes: { has: (a: any) => data.has(a), get: (a: any) => data.get(a), update(a: any) { ups++; data.set(a, { version: a.version }); gpu.set(a, a.array.slice()); } } };
  const S = installStillTables(R), at = new THREE.InstancedBufferAttribute(new Float32Array(32), 4).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute;
  const draw = () => { R._attributes.update(at, 1); assert.deepEqual(gpu.get(at), at.array); };
  let seed = 5, moved = 0, fresh = 0; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let f = 0; f < 500; f++) {
    if (rnd() < 0.1) { moved++; at.setX(Math.floor(rnd() * 8), rnd()); at.needsUpdate = true; }
    if (rnd() < 0.02) { fresh++; data.delete(at); gpu.delete(at); } // disposed: the next draw makes it again
    draw(); if (rnd() < 0.5) draw();
  }
  assert.ok(ups <= moved + fresh + 1, `${ups} uploads for ${moved} changes and ${fresh} new buffers`);
  const plain = new THREE.InstancedBufferAttribute(new Float32Array(4), 1); ups = 0; R._attributes.update(plain, 1); R._attributes.update(plain, 1); assert.equal(ups, 2, 'attributes three looks after itself are passed on');
  S.off(); ups = 0; draw(); draw(); assert.equal(ups, 2, 'off: at every draw again');
});
