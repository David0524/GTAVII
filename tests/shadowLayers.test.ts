/** Each shadow cascade sees its own distance's casters: a detailed front near, its plain stand-in beyond, never both. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { SHADOW_FAR_LAYER, SHADOW_NEAR_LAYER, SHADOW_ONLY_LAYER, sunShadowLayers } from '../src/render/warmup';

test('the nearest cascade sees near casters, the others far ones; all see the ordinary and shadow-only ones; the picture sees neither', () => {
  const on = (n: number) => { const l = new THREE.Layers(); l.set(n); return l; }, near = new THREE.Layers(), far = new THREE.Layers();
  sunShadowLayers(near, true); far.mask = near.mask; sunShadowLayers(far, false); // a cascade's camera starts as a copy of the sun's own
  for (const l of [near, far]) for (const n of [0, SHADOW_ONLY_LAYER]) assert.ok(l.test(on(n)));
  assert.ok(near.test(on(SHADOW_NEAR_LAYER)) && !near.test(on(SHADOW_FAR_LAYER)));
  assert.ok(far.test(on(SHADOW_FAR_LAYER)) && !far.test(on(SHADOW_NEAR_LAYER)));
  const main = new THREE.Layers(); for (const n of [SHADOW_NEAR_LAYER, SHADOW_FAR_LAYER, SHADOW_ONLY_LAYER]) assert.ok(!main.test(on(n)));
  assert.equal(new Set([SHADOW_NEAR_LAYER, SHADOW_FAR_LAYER, SHADOW_ONLY_LAYER]).size, 3);
});
