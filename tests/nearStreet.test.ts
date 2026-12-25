/** Nobody is let go over a half-drawn street: what counts as near, drawn whichever way the camera looks, a cap, and everything put back. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { CATCHUP_FRAMES, HOLD_LAST_MS, HOLD_MAX_MS, HOLD_MIN_FRAMES, HOLD_MS, NearStreet, streetLine, type Track } from '../src/engine/nearStreet';
import { installBuildBudget } from '../src/render/buildBudget';

const rig = (holdMs?: number, coming?: () => string[], frames?: () => number) => {
  let t = 1000; const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(), budget: { track?: Track | null } = {}, people: THREE.Object3D[] = [];
  const mesh = (name: string, x: number, size = 2) => { const m = new THREE.Mesh(new THREE.BoxGeometry(size, 1, 1)); m.name = name; m.position.x = x; scene.add(m); m.updateMatrixWorld(true); return m; };
  const near = new NearStreet({ scene, camera, budget, at: () => ({ x: 0, z: 0 }), people: () => people, now: () => t, holdMs, coming, frames });
  return { scene, budget, people, mesh, near, wait: (ms: number) => { t += ms; }, draw: (...ms: THREE.Object3D[]) => { for (const m of ms) { const s = budget.track?.get(m); if (s) s.ok = true; } } };
};
test('the street within 60 m holds; far, hidden, empty and other things do not', () => {
  const r = rig(), road = r.mesh('ground', 10), front = r.mesh('ext_brick', 59), wide = r.mesh('buildings', 150, 200), far = r.mesh('ext_stone', 200), cat = r.mesh('cat', 1), off = r.mesh('plugs', 5), none = r.mesh('props', 5);
  off.visible = false; none.geometry.setDrawRange(0, 0);
  assert.equal(r.near.done(), false); assert.deepEqual(r.near.missing().sort(), ['buildings', 'ext_brick', 'ground']);
  assert.ok([road, front, wide].every((m) => !m.frustumCulled)); assert.ok([far, cat].every((m) => m.frustumCulled));
  r.draw(road, front); assert.equal(r.near.done(), false); r.draw(wide); assert.equal(r.near.done(), true);
  assert.ok([road, front, wide].every((m) => m.frustumCulled)); assert.equal(r.budget.track, null); assert.equal(r.near.last.capped, false); assert.equal(r.near.last.meshes, 3); assert.equal(r.near.last.drawn, 3);
});
test('the hold ends after 5 s at most and names what was missing; the time counts from when the other gates open', () => {
  const r = rig(), road = r.mesh('ground', 0); r.mesh('ext_iron', 3); r.near.begin(); r.wait(20_000); assert.equal(r.near.done(), false); r.draw(road);
  r.wait(HOLD_MS - 1); assert.equal(r.near.done(), false); r.wait(1); assert.equal(r.near.done(), true); assert.deepEqual(r.near.last.missing, ['ext_iron']); assert.equal(r.near.last.capped, true); assert.ok(r.near.last.drawn < r.near.last.meshes); assert.match(streetLine('at the card', r.near.last, { nearLeft: 2, queued: 98, done: 5 }), /^\[near street\] at the card: \d+ of \d+ meshes .*missing ext_iron.*2 of the nearest still to come, 5 of 98/); assert.equal(r.near.last.heldMs, HOLD_MS);
  assert.equal(r.near.done(), false, 'the next trip gets its own 5 s');
});
test('few pictures in 5 s: it holds on for 40 of them, 20 s at most', () => {
  let n = 100; const slow = rig(undefined, undefined, () => n); slow.mesh('ground', 0); assert.equal(slow.near.done(), false); slow.wait(HOLD_MS); n += 6; assert.equal(slow.near.done(), false, '6 pictures'); slow.wait(3000); n += 34; assert.equal(slow.near.done(), true); assert.equal(slow.near.last.frames, 40);
  const still = rig(undefined, undefined, () => n); still.mesh('ground', 0); still.near.done(); still.wait(HOLD_MAX_MS + 1); assert.equal(still.near.done(), false, 'no picture yet'); n += HOLD_MIN_FRAMES; assert.equal(still.near.done(), true);
  assert.equal(still.near.catchingUp, true); n += CATCHUP_FRAMES; assert.equal(still.near.catchingUp, false);
  still.near.done(); still.wait(HOLD_LAST_MS - 1); assert.equal(still.near.done(), false); still.wait(1); assert.equal(still.near.done(), true, 'a minute at the very most');
});
test('what arrives meanwhile is waited for too', () => {
  const r = rig(), road = r.mesh('ground', 0); r.near.begin(); r.draw(road); r.wait(300); const hero = r.mesh('ext_glass', 8);
  assert.equal(r.near.done(), false); r.draw(hero); assert.equal(r.near.done(), true);
});
test('blocks that have not arrived are waited for, though nothing of theirs is on the list', () => {
  let left = ['blocks still loading', 'lm.flatiron']; const r = rig(undefined, () => left), road = r.mesh('ground', 0); r.near.begin(); r.draw(road); assert.equal(r.near.done(), false); assert.deepEqual(r.near.missing(), left);
  left = []; assert.equal(r.near.done(), true);
});
test('hidden people are drawn meanwhile and hidden again, unless they went on stage', () => {
  const r = rig(), who = ['character:char.mayhew', 'character:char.rita'].map((n) => { const g = new THREE.Group(); g.name = n; g.add(new THREE.Mesh(new THREE.BoxGeometry())); g.visible = false; r.scene.add(g); r.people.push(g); return g; });
  assert.equal(r.near.done(), false); assert.deepEqual(r.near.missing(), who.map((g) => g.name)); assert.ok(who.every((g) => g.visible));
  r.draw(who[0].children[0], who[1].children[0]); r.near.stillHidden = (o) => o !== who[1]; assert.equal(r.near.done(), true); assert.deepEqual(who.map((g) => g.visible), [false, true]);
});
test('?nearhold=0 never holds and touches nothing', () => { const r = rig(0), road = r.mesh('ground', 0); assert.equal(r.near.done(), true); assert.ok(road.frustumCulled); assert.equal(r.budget.track, undefined); });
test('the build budget says when every material of a mesh is built and linked', () => {
  const built = new Set<unknown>(), linked = new Set<unknown>(), mesh = new THREE.Mesh(new THREE.BoxGeometry()); let t = 0;
  const r = { _currentRenderContext: {}, _objects: { get: (o: object, material: string) => ({ object: o, material, camera: null }) }, _pipelines: { isReady: (ro: { material: string }) => linked.has(ro.material) },
    _nodes: { nodeBuilderCache: new Map(), get: (ro: { material: string }) => ({ nodeBuilderState: built.has(ro.material) ? {} : undefined }), getForRenderCacheKey: (ro: { material: string }) => ro.material },
    _renderObjectDirect: (_: object, m: string) => { if (!built.has(m)) { t += 10; built.add(m); } }, _handleObjectFunction: null as unknown };
  r._handleObjectFunction = r._renderObjectDirect;
  const b = installBuildBudget(r as unknown as THREE.WebGPURenderer, true, () => t); const track: Track = b.track = new Map([[mesh, { frame: -1, ok: false }]]);
  const frame = () => { b.frame(4, () => { for (const m of ['brick', 'glass']) (r._handleObjectFunction as (o: object, m: string) => void)(mesh, m); }); return track.get(mesh)!.ok; };
  assert.equal(frame(), false); linked.add('brick'); assert.equal(frame(), false); assert.equal(frame(), false, 'glass is built, not linked'); linked.add('glass'); assert.equal(frame(), true);
});
