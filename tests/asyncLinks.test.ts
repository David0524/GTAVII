import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { frameBudget, installAsyncLinks } from '../src/render/asyncLinks';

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
  assert.deepEqual(issued, ['post'], 'inside the frame only the full-screen pass is linked, on the spot: without it there is no picture');
  links.run(() => undefined); // next frame drains
  assert.deepEqual(issued, ['post', 'heroHead', 'near', 'mid', 'far']);
  assert.equal(links.stats.prioritised, 1); assert.equal(links.stats.screen, 1);
});

test('asyncLinks: a program somebody waits for goes before trees and traffic that are never culled, whoever queued it', () => {
  const { issued, links, backend, mesh } = rig(), road = {}, ros = [mesh('trees', 40), mesh('people', 30), mesh('otherBlock', 400), mesh('post', 0)].map((object, i) => ({ object, pipeline: i === 2 ? road : {} }));
  ros[0].object.frustumCulled = false; ros[1].object.userData.linkPriority = 1; Object.assign(ros[3].object, { isQuadMesh: true }); links.first = new WeakSet([road]);
  links.run(() => { for (const ro of ros) backend.createRenderPipeline(ro, null); }); assert.deepEqual(issued, ['post']); links.run(() => undefined);
  assert.deepEqual(issued, ['post', 'otherBlock', 'people', 'trees']);
});
test('asyncLinks: links get a share of the frame, more where nobody sees it', () => {
  assert.equal(frameBudget(16, false), 6); assert.equal(frameBudget(1000, false), 50); assert.equal(frameBudget(16, true), 6); assert.equal(frameBudget(400, true), 100); assert.equal(frameBudget(5000, true), 250);
});

test('asyncLinks: a link is given up only after 15 s AND 40 pictures', () => {
  const { mesh } = rig(), real = performance.now; let t = 1000; performance.now = () => t;
  try {
    const never = new Promise(() => undefined), ro = { object: mesh('slow', 5) };
    const b2 = { isWebGPUBackend: true, createRenderPipeline(_r: unknown, ps: Promise<unknown>[] | null) { ps?.push(never); } }, l2 = installAsyncLinks({ backend: b2 } as unknown as THREE.WebGPURenderer, 'scoped');
    l2.run(() => b2.createRenderPipeline(ro, null)); l2.run(() => undefined); assert.equal(l2.pending(), 1);
    t += 20_000; assert.equal(l2.pending(), 1, '20 s, but one picture'); for (let i = 0; i < 41; i++) l2.run(() => undefined); assert.equal(l2.pending(), 0); assert.equal(l2.stats.stale, 1);
  } finally { performance.now = real; }
});

test('asyncLinks: all that was built from what a refused pipeline was built from is taken down together, twice a material at most; sound objects stay', async () => {
  const gone: string[] = [], data = new Map<object, { pipeline?: object; error?: boolean }>(), all = new Set<any>(), cache = new Map<string, object>(), bad = {}, good = {}, refusedPl = {}, soundPl = {}, material = { name: 'letters' };
  const add = (name: string, pipeline: object, state: object) => { const ro = { object: { name }, material, pipeline, _nodeBuilderState: state, dispose() { gone.push(name); all.delete(ro); } }; all.add(ro); return ro; };
  const backend = { isWebGPUBackend: true, get: (o: object) => { let d = data.get(o); if (!d) data.set(o, (d = {})); return d; }, createRenderPipeline(ro: any, ps: Promise<unknown>[] | null) { const d = backend.get(ro.pipeline); d.pipeline = {}; if (ro.pipeline === refusedPl) d.error = true; ps?.push(Promise.resolve()); } };
  const links = installAsyncLinks({ backend, _objects: { _renderObjects: all }, _nodes: { nodeBuilderCache: cache } } as unknown as THREE.WebGPURenderer, 'scoped'), warn = console.warn; console.warn = () => undefined;
  try {
    for (let i = 0; i < 3; i++) {
      cache.set('a', bad); cache.set('b', good); data.delete(refusedPl); backend.get(soundPl).pipeline = {};
      const a = add(`a${i}`, refusedPl, bad); add(`twin${i}`, refusedPl, bad); if (!i) { add('unlinked', {}, bad); add('sound', soundPl, bad); add('other', {}, good); }
      links.run(() => { backend.createRenderPipeline.call(backend, a, null); }); links.run(() => undefined); await new Promise((r) => setTimeout(r, 5));
      if (i < 2) assert.deepEqual([...cache.keys()], ['b']);
    }
    // the same through three's own compileAsync, which hands in its list of promises
    material.name = 'warm'; cache.set('a', bad); data.delete(refusedPl); const w = add('w', refusedPl, bad), ps: Promise<unknown>[] = []; backend.createRenderPipeline.call(backend, w, ps); assert.equal(ps.length, 1); await new Promise((r) => setTimeout(r, 5));
    assert.equal(gone.pop(), 'w'); assert.equal(gone.pop(), 'twin2'); assert.equal(gone.pop(), 'a2'); assert.equal(links.stats.rebuilt, 3);
  } finally { console.warn = warn; }
  assert.deepEqual(gone, ['a0', 'twin0', 'unlinked', 'a1', 'twin1']);
});

test('asyncLinks: no more on their way than can be worked on; the next is the most wanted by then, compileAsync in the same line', async () => {
  const begun: string[] = [], land = new Map<string, () => void>();
  const backend = { isWebGPUBackend: true, createRenderPipeline(ro: { object: THREE.Object3D }, ps: Promise<unknown>[] | null) { begun.push(ro.object.name); ps?.push(new Promise<void>((r) => land.set(ro.object.name, r))); } };
  const links = installAsyncLinks({ backend } as unknown as THREE.WebGPURenderer, 'scoped', 2), tick = () => new Promise((r) => setTimeout(r, 2));
  const ro = (name: string, x: number, prio = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1)); o.name = name; o.position.x = x; o.geometry.computeBoundingSphere(); o.updateMatrixWorld(true); if (prio) o.userData.linkPriority = prio; return { object: o, pipeline: {} }; };
  links.run(() => { for (const r of [ro('a', 10), ro('b', 20), ro('c', 30), ro('d', 40)]) backend.createRenderPipeline(r, null); }); links.run(() => undefined);
  assert.deepEqual(begun, ['a', 'b']);
  const mine: Promise<unknown>[] = []; let ready = false; backend.createRenderPipeline(ro('lead', 500, 3), mine); void Promise.all(mine).then(() => { ready = true; }); await tick(); // asked for last, outside a frame
  assert.equal(begun.length, 2, 'full'); assert.equal(links.pending(), 5);
  land.get('a')!(); await tick(); assert.deepEqual(begun, ['a', 'b', 'lead']); assert.equal(ready, false);
  land.get('lead')!(); await tick(); assert.equal(ready, true); assert.deepEqual(begun, ['a', 'b', 'lead', 'c']);
  land.get('b')!(); land.get('c')!(); await tick(); land.get('d')!(); await tick(); assert.equal(links.pending(), 0);
});
