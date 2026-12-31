/** Hair keeps its vertices until the graphics card has them (src/characters/render/releaseCpu.ts): leads were bald whose first draw had been put off. */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { releaseWhenUploaded } from '../src/characters/render/releaseCpu';

const hair = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(9), 3)); g.setIndex([0, 1, 2]); return new THREE.Mesh(g); };
const card = () => { const up = new Map<object, object>(); return { up, backend: { has: (o: object) => up.has(o), get: (o: object) => up.get(o) ?? {} } }; };
const after = (m: THREE.Mesh, r: unknown) => (m.onAfterRender as (...a: unknown[]) => void)(r, null, null, m.geometry, m.material, null);
const len = (m: THREE.Mesh, k: string) => (m.geometry.attributes[k] as THREE.BufferAttribute).array.length;

for (const kind of ['bufferGPU', 'buffer']) test(`a draw that was put off frees nothing; one that uploaded does (${kind === 'buffer' ? 'WebGPU' : 'WebGL2'})`, () => {
  const m = hair(), r = card(); releaseWhenUploaded(m);
  after(m, r); after(m, r); assert.equal(len(m, 'position'), 9, 'kept while the card has nothing');
  r.up.set(m.geometry.attributes.position, {}); after(m, r); assert.equal(len(m, 'position'), 9, 'known to three, but no buffer yet');
  r.up.set(m.geometry.attributes.position, { [kind]: {} }); after(m, r); // a shadow: positions alone
  assert.equal(len(m, 'position'), 0); assert.equal(len(m, 'normal'), 9, 'what the shadow did not need waits for the picture'); assert.ok(m.geometry.boundingSphere!.radius > 0.5);
  r.up.set(m.geometry.attributes.normal, { [kind]: {} }); after(m, r); assert.equal(len(m, 'normal'), 0); assert.ok(Number.isFinite(m.geometry.boundingSphere!.radius)); assert.equal(m.geometry.index!.count, 3);
});

test('a bald head has no sideburns of its own; a moustache or a beard stays', async () => {
  const { underBald, BEARDS } = await import('../src/characters/hair/beard');
  assert.ok(!BEARDS.test(underBald('sideburns'))); assert.equal(underBald('moustacheSideburns'), 'moustache'); for (const k of ['beard', 'goatee', 'moustache', 'horseshoe', 'none']) assert.equal(underBald(k), k);
});
