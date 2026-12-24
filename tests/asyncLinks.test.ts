import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { installAsyncLinks } from '../src/render/asyncLinks';

// A fake backend: records the order pipelines are issued in.
function rig() {
  const issued: string[] = [];
  const backend = { isWebGPUBackend: true, createRenderPipeline(ro: { object: THREE.Object3D }, ps: Promise<unknown>[] | null) { issued.push(ro.object.name); ps?.push(Promise.resolve()); } };
  const links = installAsyncLinks({ backend } as unknown as THREE.WebGPURenderer, 'scoped');
  const mesh = (name: string, x: number, parent?: THREE.Object3D) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1)); m.name = name; m.position.x = x; m.geometry.computeBoundingSphere();
    (parent ?? new THREE.Group()).add(m); m.parent!.updateMatrixWorld(true); return m;
  };
  return { issued, links, backend, mesh };
}

test('asyncLinks: nearest first; linkPriority on an ancestor goes ahead of everything', () => {
  const { issued, links, backend, mesh } = rig();
  const hero = new THREE.Group(); hero.userData.linkPriority = 1;
  const ros = [mesh('far', 300), mesh('near', 5), mesh('heroHead', 900, hero), mesh('mid', 50), Object.assign(mesh('post', 0), { isQuadMesh: true })].map((object) => ({ object }));
  links.run(() => { for (const ro of ros) backend.createRenderPipeline(ro, null); });
  assert.equal(issued.length, 0, 'queued, not issued, inside the frame');
  links.run(() => undefined); // next frame drains
  assert.deepEqual(issued, ['post', 'heroHead', 'near', 'mid', 'far'], 'the full-screen pass first: without it there is no picture');
  assert.equal(links.stats.prioritised, 1);
});
