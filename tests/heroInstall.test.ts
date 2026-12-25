import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { uniform, vec3 } from 'three/tsl';

/** A merged hero set replaces the one before it, and its buildings count as installed, only once the build budget has drawn
 *  it whole (engine 9.4's rule, for exteriors' shared draws). The worker, the page and the budget are stand-ins. */
type Job = { kind: string; id: string; lod: number; detail?: boolean };
const jobs: Job[] = []; let reply: (m: unknown) => void = () => undefined;
const G = globalThis as Record<string, unknown>;
G.location = { href: 'http://x/', search: '' };
G.Worker = class { onmessage: ((e: { data: unknown }) => void) | null = null; constructor() { reply = (data) => this.onmessage?.({ data }); } postMessage(j: Job) { jobs.push(j); } };
G.fetch = () => Promise.reject(new Error('no files in this test')); console.warn = () => undefined; // (street clutter needs the terrain)
const { ExteriorHeroes } = await import('../src/world/ExteriorHeroes');
const { HERO_GROUPS } = await import('../src/world/exteriors/buildings');
const [A, B] = Object.keys(HERO_GROUPS);

const tri = () => ({ position: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), normal: new Float32Array(9), uv: new Float32Array(6), color: new Float32Array(9).fill(1), index: new Uint32Array([0, 1, 2]) });
const arrays = () => ({ brick: { position: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), normal: new Float32Array(9), uv: new Float32Array(6), color: new Float32Array(9).fill(1), index: new Uint32Array([0, 1, 2]) } });
const result = (id: string, detail = false) => ({ ok: true, kind: 'hero', id, detail, arrays: arrays(), stats: { tris: 1, ms: 1, oy: 0 } });
const soon = async () => { for (let i = 0; i < 12; i++) await new Promise((r) => setTimeout(r, 5)); };
function setup(budget: boolean, lod: 0 | 1 | 2 = 1, more: object = {}) {
  const parent = new THREE.Group(), whole = new Set<THREE.Object3D>(), changes: string[][] = [];
  const h = new ExteriorHeroes({ lod, parent, base: '/data/', loadTexture: async () => new THREE.Texture(), lightsOn: uniform(1), lampE: vec3(0), ...more, ...(budget ? { shown: (g: THREE.Object3D) => whole.has(g) } : {}) } as never);
  h.onHeroesChanged.add((ids) => changes.push([...ids]));
  // World: a chunk stays a plain shell (not lod0) until its hero is installed
  const step = (cam = { x: 1e4, z: 1e4 }) => h.update(() => true, cam);
  const sets = () => parent.children.filter((o) => o.name === 'exteriors_merged');
  return { h, parent, whole, changes, step, sets };
}
const part = (g: THREE.Object3D, key: string) => g.children.find((o) => o.userData.key === key) as THREE.Mesh;
const runs = (g: THREE.Object3D) => (g.children[0] as THREE.Mesh).geometry.drawRange.count;

test('a building is installed only once its merged set has been drawn whole', async () => {
  const t = setup(true);
  t.h.chunkFull('c', [A]); reply(result(A)); await soon();
  for (let i = 0; i < 5; i++) t.step();
  assert.equal(t.h.heroIds.size, 0, 'waits for the budget');
  assert.equal(runs(t.sets()[0]), 3, 'but is offered for drawing, or it would never link');
  assert.ok(t.sets()[0].userData.whole, 'and is held as one');
  t.whole.add(t.sets()[0]); t.step(); await soon(); t.step();
  assert.deepEqual([...t.h.heroIds], [A]); assert.deepEqual(t.changes, [[A]]);
  assert.equal(runs(t.sets()[0]), 3);
});

test('the set before stands until the next one is complete, and exactly one is left', async () => {
  const t = setup(true);
  t.h.chunkFull('c', [A]); reply(result(A)); await soon(); t.step(); t.whole.add(t.sets()[0]); t.step(); await soon();
  const first = t.sets()[0];
  t.h.chunkFull('d', [B]); reply(result(B)); await soon(); t.step(); t.step();
  assert.equal(t.sets().length, 2); assert.equal(runs(first), 3, 'the first building stays'); assert.deepEqual([...t.h.heroIds], [A]);
  t.whole.add(t.sets()[1]); t.step(); await soon(); t.step();
  assert.equal(t.sets().length, 1); assert.notEqual(t.sets()[0], first); assert.equal(runs(t.sets()[0]), 6); assert.deepEqual([...t.h.heroIds].sort(), [A, B].sort());
});

test('a building that leaves while it waits holds up nobody', async () => {
  const t = setup(true);
  t.h.chunkFull('c', [A]); reply(result(A)); await soon(); t.step(); t.h.chunkGone('c'); t.step(); await soon();
  t.h.chunkFull('d', [B]); reply(result(B)); await soon(); for (let i = 0; i < 4; i++) { t.step(); await soon(); }
  const last = t.sets().at(-1)!; assert.equal(runs(last), 3); t.whole.add(last); t.step(); await soon(); t.step();
  assert.deepEqual([...t.h.heroIds], [B]); assert.equal(t.sets().length, 1);
});

test('a set that never completes gives way after 600 frames', async () => {
  const t = setup(true);
  t.h.chunkFull('c', [A]); reply(result(A)); await soon(); for (let i = 0; i < 599; i++) t.step();
  assert.equal(t.h.heroIds.size, 0); t.step(); t.step(); assert.deepEqual([...t.h.heroIds], [A]);
});

test('without a build budget a building is installed at once', async () => {
  const t = setup(false);
  t.h.chunkFull('c', [A]); reply(result(A)); await soon(); t.step();
  assert.deepEqual([...t.h.heroIds], [A]); assert.equal(runs(t.sets()[0]), 3);
});

test("Ultra's close-up replaces the building only once it is complete", async () => {
  const t = setup(true, 0);
  t.h.chunkFull('c', [A]); reply(result(A)); await soon(); t.step(); t.whole.add(t.sets()[0]); t.step(); await soon();
  const b = t.h.cuts.find((c) => c.id === A)!.detailRects[0], cam = { x: (b[0] + b[1]) / 2, z: (b[2] + b[3]) / 2 };
  t.step(cam); assert.ok(jobs.some((j) => j.id === A && j.detail), 'asked for'); reply(result(A, true)); await soon();
  const near = t.parent.children.find((o) => o.name.endsWith('_near'))!; t.step(cam); t.step(cam);
  assert.ok(near.visible, 'offered for drawing'); assert.equal(runs(t.sets()[0]), 3, 'the building behind it stays');
  t.whole.add(near); t.step(cam); assert.ok(near.visible); assert.equal(t.sets()[0].children[0].visible, false, 'then it takes over');
  t.step({ x: cam.x + 500, z: cam.z }); assert.equal(t.sets()[0].children[0].visible, true);
});

test("Ultra's close-ups share one draw per material, and the set before stands until the next is complete", async () => {
  const t = setup(true, 0), mid = (id: string) => { const b = t.h.cuts.find((c) => c.id === id)!.detailRects[0]; return { x: (b[0] + b[1]) / 2, z: (b[2] + b[3]) / 2 }; };
  const cam = mid(A), C = Object.keys(HERO_GROUPS).filter((id) => id !== A).sort((p, q) => Math.hypot(mid(p).x - cam.x, mid(p).z - cam.z) - Math.hypot(mid(q).x - cam.x, mid(q).z - cam.z))[0];
  t.h.chunkFull('c', [A, C]); reply(result(A)); reply(result(C)); await soon(); t.step(); for (const s of t.sets()) t.whole.add(s); t.step(); await soon(); for (const s of t.sets()) t.whole.add(s); t.step(); await soon();
  const near = () => t.parent.children.filter((o) => o.name === 'exteriors_near');
  t.step(cam); reply(result(A, true)); await soon(); t.step(cam); t.whole.add(near()[0]); t.step(cam); await soon(); const first = near()[0]; assert.equal(runs(first), 3);
  reply(result(C, true)); await soon(); t.step(cam); assert.equal(near().length, 2); assert.ok(first.visible, 'the first close-up stays while the next links');
  t.whole.add(near()[1]); t.step(cam); await soon(); t.step(cam);
  assert.equal(near().length, 1, 'one set'); assert.equal(near()[0].children.length, 1, 'one draw for both'); assert.equal(runs(near()[0]), 6);
});

test('nothing is uploaded again while nothing changes, and one building switching sends only its own materials', async () => {
  const t = setup(false); let show = true;
  t.h.chunkFull('c', [A]); reply({ ...result(A), arrays: { brick: tri() } }); t.h.chunkFull('d', [B]); reply({ ...result(B), arrays: { stone: tri() } }); await soon();
  const step = () => t.h.update((k) => k === 'c' || show, { x: 1e4, z: 1e4 }); step();
  const set = t.sets()[0], brick = part(set, 'brick').geometry.index!, stone = part(set, 'stone').geometry.index!, v0 = [brick.version, stone.version];
  for (let i = 0; i < 5; i++) step();
  assert.deepEqual([brick.version, stone.version], v0);
  show = false; step(); assert.equal(part(set, 'stone').visible, false); assert.equal(brick.version, v0[0]);
  show = true; step(); assert.equal(part(set, 'stone').visible, true); assert.equal(part(set, 'stone').geometry.drawRange.count, 3); assert.equal(brick.version, v0[0], 'the other building was left alone');
});

test('light pools: off by day, on at night, also in a set that has just taken over', async () => {
  const t = setup(true), light = (t.h as unknown as { host: { lightsOn: { value: number } } }).host.lightsOn; light.value = 1;
  t.h.chunkFull('c', [A]); reply({ ...result(A), arrays: { brick: tri(), spill: tri() } }); await soon(); t.step(); t.whole.add(t.sets()[0]); t.step(); await soon(); t.step();
  assert.equal(part(t.sets()[0], 'spill').visible, true);
  t.h.chunkFull('d', [B]); reply({ ...result(B), arrays: { brick: tri(), spill: tri() } }); await soon(); t.step();
  assert.equal(part(t.sets()[1], 'spill').visible, false, 'not twice while both sets stand');
  t.whole.add(t.sets()[1]); t.step(); await soon(); t.step();
  assert.equal(t.sets().length, 1); assert.equal(part(t.sets()[0], 'spill').visible, true);
  light.value = 0; t.step(); assert.equal(part(t.sets()[0], 'spill').visible, false); light.value = 1; t.step(); assert.equal(part(t.sets()[0], 'spill').visible, true);
});

test('a building behind the camera is not drawn, and comes back when the camera turns to it', async () => {
  const t = setup(false); t.h.chunkFull('c', [A]); reply(result(A)); await soon();
  const b = (t.h as unknown as { boxOf(id: string): number[] }).boxOf(A), x = b[1] + 40, z = (b[2] + b[3]) / 2, eye = new THREE.PerspectiveCamera(); // 40 m east of it
  const look = (dx: number) => { eye.position.set(x, 2, z); eye.lookAt(x + dx, 2, z); eye.updateMatrixWorld(); t.h.update(() => true, { x, z }, eye); };
  look(-1); assert.equal(runs(t.sets()[0]), 3, 'in front');
  look(1); assert.equal(runs(t.sets()[0]), 0, 'behind');
  look(-1); assert.equal(runs(t.sets()[0]), 3, 'in front again');
});

test('the closed stand-in casts at any distance; real ironwork takes over from the simple one up close', async () => {
  const t = setup(true), b = t.h.cuts.find((c) => c.id === A)!.detailRects[0], one = () => ({ position: new Float32Array([b[0], 0, b[2], b[1], 0, b[2], b[0], 9, b[3]]), index: new Uint32Array([0, 1, 2]), parts: new Float32Array([0, 3, b[0], b[1], b[2], b[3]]) });
  t.h.chunkFull('c', [A]); reply({ ...result(A), cast: { stand: one(), iron: one(), near: one() } }); await soon(); t.step(); t.whole.add(t.sets()[0]); t.step(); await soon();
  const split = 'SHADOW_NEAR_LAYER' in (await import('../src/render/warmup'));
  const g = t.parent.children.find((o) => o.name === `exteriors_${A}`)!, casts = () => (g.children as THREE.Mesh[]).map((m) => m.visible && m.geometry.drawRange.count > 0);
  t.step({ x: b[0], z: b[2] }); assert.deepEqual(casts(), [true, split, true], 'close: stand-in and real ironwork (with engine\'s split layers the simple one stays too: only the farther cascades see it)');
  t.step({ x: b[0] - 60, z: b[2] }); assert.deepEqual(casts(), [true, true, false], 'farther off: stand-in and simple ironwork');
  t.step({ x: b[0] - 130, z: b[2] }); assert.deepEqual(casts(), [true, false, false], 'past 110 m: the stand-in alone');
  t.step({ x: b[0] - 1500, z: b[2] }); assert.deepEqual(casts(), [false, false, false], 'out of reach of any shadow: nothing');
  t.step({ x: b[0] - 60, z: b[2] }); assert.deepEqual(casts(), [true, true, false], 'and back');
});

test('a set with nothing in view does not hold up the fronts that come back', async () => {
  // the player leaves A's street, B stays installed but out of sight, and returns: nothing of the set in between is ever drawn, so the budget never calls it complete
  const t = setup(true), [near] = [new Set(['c'])], budget = () => { for (const s of t.sets()) if (s.visible && (s.children as THREE.Mesh[]).some((m) => m.visible && m.geometry.drawRange.count > 0)) t.whole.add(s); };
  const frame = async (n: number) => { for (let i = 0; i < n; i++) { t.h.update((k) => near.has(k), { x: 1e4, z: 1e4 }); budget(); await soon(); } };
  near.add('d'); t.h.chunkFull('c', [A]); reply(result(A)); await soon(); t.h.chunkFull('d', [B]); reply(result(B)); await frame(6);
  assert.deepEqual([...t.h.heroIds].sort(), [A, B].sort(), 'both stand');
  near.clear(); t.h.chunkGone('c'); await frame(3); assert.deepEqual([...t.h.heroIds], [B]);
  near.add('c'); t.h.chunkFull('c', [A]); reply(result(A)); await frame(8);
  assert.ok(t.h.heroIds.has(A), 'back within a few frames, not after the 600 a stuck set may take'); assert.equal(t.sets().length, 1);
});

test('after a street is left, the drawn set stands until the new one has been seen whole', async () => {
  const t = setup(true), near = new Set(['c', 'd']), frame = async (n: number) => { for (let i = 0; i < n; i++) { t.h.update((k) => near.has(k), { x: 1e4, z: 1e4 }); await soon(); } };
  t.h.chunkFull('c', [A]); reply(result(A)); await soon(); t.h.chunkFull('d', [B]); reply(result(B)); await frame(2);
  for (let i = 0; i < 3; i++) { for (const s of t.sets()) t.whole.add(s); await frame(2); }
  const old = t.sets()[0]; assert.equal(t.sets().length, 1); assert.equal(runs(old), 6);
  near.clear(); t.h.chunkGone('c'); for (let i = 0; i < 650; i++) t.h.update(() => false, { x: 1e4, z: 1e4 }); await frame(1); // longer than any limit
  assert.ok(t.sets().includes(old), 'nobody has seen the new set: the old one is not thrown away');
  near.add('d'); await frame(1); assert.equal(runs(old), 3, 'B is drawn by the old set at once'); assert.equal(t.sets().length, 2);
  t.whole.add(t.sets().find((s) => s !== old)!); await frame(2); assert.equal(t.sets().length, 1); assert.notEqual(t.sets()[0], old); assert.equal(runs(t.sets()[0]), 3);
});

test('a set without anybody new gives way at once, also while part of it is in view', async () => {
  const t = setup(true), near = new Set(['c', 'd']), frame = async (n: number) => { for (let i = 0; i < n; i++) { t.h.update((k) => near.has(k), { x: 1e4, z: 1e4 }); await soon(); } };
  t.h.chunkFull('c', [A]); reply(result(A)); await soon(); t.h.chunkFull('d', [B]); reply(result(B)); await frame(2);
  for (let i = 0; i < 3; i++) { for (const s of t.sets()) t.whole.add(s); await frame(2); }
  const old = t.sets()[0]; near.delete('c'); t.h.chunkGone('c'); await frame(3); assert.equal(t.sets().length, 2, 'the set without A waits, and B is in view');
  near.add('c'); t.h.chunkFull('c', [A]); reply(result(A)); await frame(4);
  const last = t.sets().find((s) => s !== old)!; assert.equal(t.sets().length, 2); assert.equal(runs(last), 6, 'the waiting set is now the one with A in it'); assert.ok(t.sets().includes(old));
  t.whole.add(last); await frame(2); assert.deepEqual([...t.h.heroIds].sort(), [A, B].sort()); assert.equal(t.sets().length, 1);
});

test('fullIn: a front in the given view is drawn whole at any distance, the others as before, and null gives it back', async () => {
  const t = setup(false), far = (id: string) => ({ ...result(id), far: { brick: { ...tri(), index: new Uint32Array([0, 1, 2, 0, 1, 2]) } } });
  t.h.chunkFull('c', [A]); reply(far(A)); t.h.chunkFull('d', [B]); reply(far(B)); await soon();
  const box = (id: string) => (t.h as unknown as { boxOf(id: string): number[] }).boxOf(id), a = box(A), cam = { x: a[1] + 150, z: (a[2] + a[3]) / 2 }, st = (id: string) => (t.h as unknown as { heroes: Map<string, { farShown?: boolean }> }).heroes.get(id)!.farShown;
  t.step(cam); assert.equal(st(A), true, '150 m off: the far version');
  const eye = new THREE.PerspectiveCamera(10, 1, 1, 1000), look = (x: number) => { eye.position.set(cam.x, 10, cam.z); eye.lookAt(x, 10, cam.z); eye.updateMatrixWorld(); return new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse)); };
  t.h.fullIn(look(a[0])); t.step(cam); assert.equal(st(A), false, 'in the view: whole');
  t.h.fullIn(look(cam.x + 50)); t.step(cam); assert.equal(st(A), true, 'out of the view: as before');
  t.h.fullIn(look(a[0])); t.step(cam); t.h.fullIn(null); t.step(cam); assert.equal(st(A), true, 'given back');
});

test('a tier without shadows builds nothing to cast one', async () => {
  const count = async (shadows: boolean) => { const t = setup(true, 2, { shadows }); jobs.length = 0; t.h.chunkFull('c', [A]); const cast = (jobs.find((j) => j.kind === 'hero') as { cast?: boolean } | undefined)?.cast; reply(result(A)); await soon(); t.step(); t.whole.add(t.sets()[0]); t.step(); await soon(); t.step();
    let n = 0, casting = 0; t.parent.traverse((o) => { if (o.name === 'ext_caster') n++; if (o.castShadow) casting++; }); assert.deepEqual([...t.h.heroIds], [A]); return { cast, n, casting }; };
  assert.deepEqual(await count(false), { cast: false, n: 0, casting: 0 }); const on = await count(true); assert.equal(on.cast, true); assert.ok(on.n > 0, JSON.stringify(on));
});
