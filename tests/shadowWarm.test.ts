import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { ShadowWarmer, SHADOW_WARM_LAYER } from '../src/render/warmup';

// PERF heap diff 05e75c7f (Low: 37 MB held by queued jobs that never ran) and a5b2c0c8 (High car-enter: the queue behind)
const light = () => ({ shadow: { camera: new THREE.OrthographicCamera(), needsUpdate: false } });
function caster(n: number, x = 0) {
  const g = new THREE.Group(); g.position.x = x;
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial()); m.castShadow = true; g.add(m); }
  g.updateMatrixWorld(true); return g;
}
const scene = () => new THREE.Scene() as unknown as ConstructorParameters<typeof ShadowWarmer>[0];

test('shadows off: nothing is queued, nothing is held', () => {
  const w = new ShadowWarmer(scene(), () => ({ lights: [light()] }), 4, () => false);
  w.add(caster(5));
  assert.equal(w.jobCount, 0); assert.equal(w.stats.queued, 0);
});

test('urgent first, then nearest the focus; a finished job is released', () => {
  const s = scene(), focus = new THREE.Vector3(0, 0, 0);
  const w = new ShadowWarmer(s, () => ({ lights: [light()] }), 4, () => true, () => focus);
  const far = caster(2, 100), near = caster(2, 5), staged = caster(2, 300);
  (s as unknown as THREE.Scene).add(far, near, staged);
  w.add(far); w.add(near); w.add(staged, true);
  const order: THREE.Object3D[] = [];
  for (let f = 0; f < 3; f++) {
    w.begin();
    for (const r of [far, near, staged]) if (r.children.some((c) => c.layers.isEnabled(SHADOW_WARM_LAYER))) order.push(r);
    w.end();
  }
  assert.deepEqual(order, [staged, near, far]);
  assert.equal(w.jobCount, 0, 'no job (or reference) left once warmed');
  for (const r of [far, near, staged]) for (const c of r.children) assert.equal(c.layers.mask, 1, 'layers restored');
});

test('a root removed from the scene is dropped, not drawn', () => {
  const s = scene(), w = new ShadowWarmer(s, () => ({ lights: [light()] }), 4, () => true);
  const r = caster(3); (s as unknown as THREE.Scene).add(r); w.add(r);
  (s as unknown as THREE.Scene).remove(r);
  w.begin(); w.end();
  assert.equal(w.jobCount, 0); assert.equal(w.stats.warmed, 0); assert.equal(w.stats.dropped, 3);
});

test('a long queue takes more a frame', () => {
  const s = scene(), w = new ShadowWarmer(s, () => ({ lights: [light()] }), 4, () => true);
  const r = caster(120); (s as unknown as THREE.Scene).add(r); w.add(r);
  w.begin(); w.end();
  assert.equal(w.stats.warmed, 16);
});

test('warming never refreshes the cached far cascades (PERF 5c1504a4: 146 -> 831 shadow draws)', () => {
  const s = scene(), lights = [light(), light(), light()], w = new ShadowWarmer(s, () => ({ lights }), 4, () => true);
  const r = caster(3); (s as unknown as THREE.Scene).add(r); w.add(r);
  w.begin(); w.end();
  assert.deepEqual(lights.map((l) => l.shadow.needsUpdate), [true, false, false]);
  assert.equal(w.stats.warmed, 3);
});

test('solid parts merge into one shadow-only caster per side; cut-outs keep their own', async () => {
  const W = await import('three/webgpu'); const { mergeCasters } = await import('../src/render/shadowCaster');
  const part = (o: object) => { const m = new W.Mesh(new W.BoxGeometry(), new W.MeshStandardNodeMaterial(o)); m.castShadow = true; return m; };
  const parts = [part({}), part({}), part({ side: W.DoubleSide }), part({ alphaTest: 0.5 }), part({ transparent: true })];
  const cs = mergeCasters(parts, (g, m) => new W.Mesh(g, m));
  assert.equal(cs.length, 2);
  assert.deepEqual(parts.map((m) => m.castShadow), [false, false, false, true, true]);
  assert.equal(cs[0].geometry.attributes.position.count, 48); assert.equal(cs[0].geometry.index!.count, 72);
  assert.equal(Math.max(...cs[0].geometry.index!.array), 47);
  for (const c of cs) { assert.ok(c.castShadow); assert.equal(c.layers.mask, (1 << SHADOW_WARM_LAYER) | 0); }
});
