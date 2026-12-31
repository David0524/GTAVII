import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { installBuildBudget, staged } from '../src/render/buildBudget';
import { warmClasses } from '../src/render/warmup';

const obj = <T extends object>(p: T) => Object.assign(new THREE.Object3D(), p);
function fake(costMs: number) {
  let t = 0; const cache = new Map<unknown, unknown>(), drawn: string[] = [];
  const r = {
    _currentRenderContext: {}, _objects: { get: (o: { name: string }) => o as never },
    _nodes: { nodeBuilderCache: cache, get: () => ({}), getForRenderCacheKey: (o: { name: string }) => o.name },
    _renderObjectDirect: (o: { name: string }) => { if (!cache.has(o.name)) { t += costMs; cache.set(o.name, 1); } drawn.push(o.name); }, _handleObjectFunction: null as unknown,
  };
  r._handleObjectFunction = r._renderObjectDirect;
  return { r, drawn, now: () => t, draw: (names: string[], quad = false) => { for (const n of names) (r._handleObjectFunction as (o: unknown) => void)(obj({ name: n, isQuadMesh: quad })); } };
}
test('new shaders are spread over frames; built ones always draw', () => {
  const f = fake(10), b = installBuildBudget(f.r as unknown as THREE.WebGPURenderer, true, f.now), names = ['a', 'b', 'c', 'd'];
  const per: number[] = [];
  for (let k = 0; k < 4; k++) { f.drawn.length = 0; b.frame(4, () => f.draw(names)); per.push(f.drawn.length); }
  assert.deepEqual(per, [1, 2, 3, 4]); assert.equal(b.skipped, 0);
});
test('cheap builds share a frame, and full-screen passes and renders outside a frame are never put off', () => {
  const f = fake(1), b = installBuildBudget(f.r as unknown as THREE.WebGPURenderer, true, f.now);
  b.frame(3, () => f.draw(['a', 'b', 'c', 'd', 'e'])); assert.equal(b.skipped, 2);
  b.frame(0, () => { f.draw(['x']); f.draw(['quad'], true); }); assert.ok(f.drawn.includes('quad'));
  f.drawn.length = 0; f.draw(['p', 'q', 'r']); assert.equal(f.drawn.length, 3);
});
test("only the warm slice's own put-off builds hold the slice", () => {
  const f = fake(10), b = installBuildBudget(f.r as unknown as THREE.WebGPURenderer, true, f.now), o = (name: string) => obj({ name }), mine = o('mine'), h = (x: unknown) => (f.r._handleObjectFunction as (o: unknown) => void)(x);
  b.watch = new Set([mine]);
  b.frame(4, () => { h(mine); h(o('street')); }); assert.equal(b.skipped, 1); assert.equal(b.watchedSkipped, 0);
  const late = o('late'); b.watch = new Set([late]);
  b.frame(4, () => { h(o('street')); h(late); }); assert.equal(b.watchedSkipped, 1);
});
test('a put-off mesh that frees its arrays after drawing is uploaded whole first; one named by drawNow is not put off', () => {
  const f = fake(10), up: [number, number][] = [], has = new Set<object>();
  (f.r as unknown as { _attributes: unknown })._attributes = { has: (a: object) => has.has(a), update: (a: THREE.BufferAttribute, t: number) => { has.add(a); up.push([a.array.length, t]); }, delete: () => 0 };
  const b = installBuildBudget(f.r as unknown as THREE.WebGPURenderer, true, f.now, (o) => o.name === 'hooked'), h = (x: unknown) => (f.r._handleObjectFunction as (o: unknown) => void)(x);
  const m = new THREE.Mesh(new THREE.BoxGeometry()); m.name = 'cell'; m.onAfterRender = () => undefined;
  const hooked = obj({ name: 'hooked' });
  b.frame(0, () => { h(obj({ name: 'first' })); h(m); h(hooked); });
  assert.equal(b.skipped, 1); assert.deepEqual(f.drawn, ['first', 'hooked']);
  const il = new THREE.InterleavedBuffer(new Float32Array(12), 4), g2 = new THREE.BufferGeometry(), before = up.length;
  g2.setAttribute('position', new THREE.InterleavedBufferAttribute(il, 3, 0)); g2.setAttribute('w', new THREE.InterleavedBufferAttribute(il, 1, 3));
  const m2 = new THREE.Mesh(g2); m2.onAfterRender = () => undefined; b.frame(0, () => h(m2)); assert.equal(up.length, before + 1, 'one upload per shared buffer'); up.pop();
  assert.equal(up.length, 4); assert.ok(up.every(([n]) => n > 0)); assert.equal(up.filter(([, t]) => t === 2).length, 1);
});
test('a person is drawn whole or not at all', () => {
  const f = fake(10), b = installBuildBudget(f.r as unknown as THREE.WebGPURenderer, true, f.now), h = (x: unknown) => (f.r._handleObjectFunction as (o: unknown) => void)(x);
  const who = (n: string) => { const g = new THREE.Group(); g.name = `character:${n}`; const parts = ['body', 'head', 'hair'].map((p) => obj({ name: `${n} ${p}` })); g.add(...parts); return parts; };
  const x = who('x'), y = who('y'), street = obj({ name: 'street' }), frame = () => { f.drawn.length = 0; b.frame(4, () => { h(street); for (const p of [...x, ...y]) h(p); }); return f.drawn.join(','); };
  assert.equal(frame(), 'street'); // the budget went on the street
  assert.equal(frame(), 'street,x body,x head,x hair'); assert.equal(frame(), 'street,x body,x head,x hair,y body,y head,y hair');
  const hat = obj({ name: 'x hat' }); x[0].parent!.add(hat); x.push(hat); // a new part of someone already in the picture
  f.drawn.length = 0; b.frame(0, () => { h(obj({ name: 'new' })); for (const p of x) h(p); }); assert.ok(f.drawn.includes('x hat'));
});
test('with no budget at all, everyone is complete or absent in every frame, and all of them arrive', () => {
  const f = fake(10), b = installBuildBudget(f.r as unknown as THREE.WebGPURenderer, true, f.now), PARTS = ['body', 'head', 'hands', 'hair', 'shoes'];
  const crowd = Array.from({ length: 6 }, (_, i) => { const g = new THREE.Group(); g.name = `character:ped:${i}`; g.add(...PARTS.map((p) => obj({ name: `${i} ${p}` }))); return g; });
  // three draws by depth and material, not person by person: parts of different people interleave, another way each frame
  const all = crowd.flatMap((g) => g.children); let whole = 0;
  for (let n = 0; n < 200 && whole < crowd.length; n++) {
    f.drawn.length = 0; const order = all.map((o, i) => [((i * 7 + n * 11) % 31) + i / 100, o] as const).sort((x, y) => x[0] - y[0]);
    b.frame(0, () => { for (const [, o] of order) (f.r._handleObjectFunction as (o: unknown) => void)(o); });
    whole = 0; for (let i = 0; i < crowd.length; i++) { const k = f.drawn.filter((d) => d.startsWith(`${i} `)).length; assert.ok(k === 0 || k === PARTS.length, `frame ${n}, person ${i}: ${k} of ${PARTS.length} parts`); if (k) whole++; }
  }
  assert.equal(whole, crowd.length);
});
test("a person's programs link one by one, but the person appears whole; a second one of the same kind at once", () => {
  const f = fake(0), links = new Set<string>(), seen: string[] = [], P = { isReady: (ro: { object: { name: string } }) => links.has(ro.object.name.split(' ')[1]) };
  const r = f.r as unknown as Record<string, unknown> & typeof f.r; r._pipelines = P;
  r._objects = { get: (o: { name: string }) => Object.assign(o, { object: o }) as never }; r._nodes.getForRenderCacheKey = (o) => o.name.split(' ')[1];
  r._renderObjectDirect = (o) => { r._nodes.nodeBuilderCache.set(o.name.split(' ')[1], 1); if (P.isReady(o as never)) seen.push(o.name); }; r._handleObjectFunction = r._renderObjectDirect;
  const b = installBuildBudget(r as unknown as THREE.WebGPURenderer, true, f.now), PARTS = ['body', 'head', 'hair'];
  const who = (n: string) => { const g = new THREE.Group(); g.name = `character:${n}`; g.add(...PARTS.map((p) => Object.assign(new THREE.Mesh(), { name: `${n} ${p}` }))); return g; };
  const x = who('x'), y = who('y'), frame = (...g: THREE.Group[]) => { seen.length = 0; b.frame(4, () => { for (const o of g) for (const c of o.children) (r._handleObjectFunction as (o: unknown) => void)(c); }); return seen.length; };
  assert.equal(frame(x), 0); links.add('body'); assert.equal(frame(x), 0); links.add('head'); assert.equal(frame(x), 0);
  links.add('hair'); frame(x); assert.equal(frame(x), 3);
  assert.equal(frame(x, y), 6, 'y is made of programs already linked');
  const z = who('z'); z.add(Object.assign(new THREE.Mesh(), { name: 'z never' })); let n = 0; while (!frame(z) && n < 1000) n++;
  assert.ok(n > 100 && n < 400, `a part that never links hid them for ${n} frames`);
});
test('a building marked whole builds part by part, draws nothing until all have linked, then says so', () => {
  const f = fake(10), P = { isReady: () => true }, seen: string[] = [], r = f.r as unknown as Record<string, unknown> & typeof f.r; r._pipelines = P;
  r._objects = { get: (o: { name: string }) => Object.assign(o, { object: o }) as never };
  const build = r._renderObjectDirect; r._renderObjectDirect = (o) => { build(o); if ((P.isReady as (o: unknown) => boolean)(o)) seen.push(o.name); }; r._handleObjectFunction = r._renderObjectDirect;
  const b = installBuildBudget(r as unknown as THREE.WebGPURenderer, true, f.now), hero = new THREE.Group(); hero.userData.whole = true;
  hero.add(...['wall', 'glass', 'roof', 'sign'].map((n) => Object.assign(new THREE.Mesh(), { name: n })));
  const per: number[] = [];
  for (let n = 0; n < 6; n++) { seen.length = 0; const was = b.shown(hero); b.frame(0, () => { for (const o of hero.children) (r._handleObjectFunction as (o: unknown) => void)(o); }); per.push(seen.length); if (was) assert.equal(seen.length, 4); }
  assert.ok(per.every((n) => n === 0 || n === 4), per.join()); assert.equal(per[5], 4); assert.ok(b.shown(hero));
});
test('a set whose meshes were met before it was marked whole is still reported complete, and draws nothing until then', () => {
  // the merged fronts wait in the scene, drawing nothing, while the set is put together; only then does it become a set
  const f = fake(10), ready = new Set<string>(), P = { isReady: (o: { name: string }) => ready.has(o.name) }, seen: string[] = [], r = f.r as unknown as Record<string, unknown> & typeof f.r; r._pipelines = P;
  r._objects = { get: (o: { name: string }) => Object.assign(o, { object: o }) as never };
  const build = r._renderObjectDirect; r._renderObjectDirect = (o) => { build(o); if ((P.isReady as (o: unknown) => boolean)(o)) seen.push(o.name); }; r._handleObjectFunction = r._renderObjectDirect;
  const b = installBuildBudget(r as unknown as THREE.WebGPURenderer, true, f.now), set = new THREE.Group(), names = ['wall', 'glass', 'roof'];
  set.add(...names.map((n) => Object.assign(new THREE.Mesh(), { name: n })));
  const frame = () => { seen.length = 0; b.frame(100, () => { for (const o of set.children) (r._handleObjectFunction as (o: unknown) => void)(o); }); return seen.length; };
  ready.add('wall').add('glass'); frame(); frame(); assert.equal(b.shown(set), false); // two of them linked for the set before
  b.hold(set); for (let n = 0; n < 4; n++) { assert.equal(frame(), 0, 'drawn in part'); assert.equal(b.shown(set), false); }
  ready.add('roof'); for (let n = 0; n < 4; n++) frame();
  assert.ok(b.shown(set)); assert.equal(seen.length, 3);
});
test('what takes a shell\'s place is drawn only once it was said to be complete, and complete means in every pass', () => {
  const f = fake(0), late = new Set(['main glass']), seen: string[] = [], r = f.r as unknown as Record<string, unknown> & typeof f.r; let pass = 'pre';
  const P = { isReady: (o: { name: string }) => !late.has(`${pass} ${o.name}`) }; r._pipelines = P; r._objects = { get: (o: { name: string }) => Object.assign(o, { object: o }) as never };
  const ctx: Record<string, object> = { pre: {}, main: {} }, build = r._renderObjectDirect; r._renderObjectDirect = (o) => { build(o); if (P.isReady(o)) seen.push(`${pass} ${o.name}`); }; r._handleObjectFunction = r._renderObjectDirect;
  const b = installBuildBudget(r as unknown as THREE.WebGPURenderer, true, f.now), hero = new THREE.Group(); hero.userData.whole = true; hero.add(...['wall', 'glass'].map((n) => Object.assign(new THREE.Mesh(), { name: n })));
  const frame = () => { seen.length = 0; const said = b.shown(hero); b.frame(9, () => { for (pass of ['pre', 'main']) { r._currentRenderContext = ctx[pass]; for (const o of hero.children) (r._handleObjectFunction as (o: unknown) => void)(o); } }); assert.equal(seen.length, said ? 4 : 0, `said ${said}, drawn ${seen.join()}`); return said; };
  for (let n = 0; n < 5; n++) assert.equal(frame(), false, 'the pre-pass alone does not make it complete');
  late.clear(); let n = 0; while (!frame()) assert.ok(++n < 5);
});
test('what is put off is served by nearness and size, people and cars first, not in drawing order', () => {
  const f = fake(10), eye = new THREE.PerspectiveCamera(), b = installBuildBudget(f.r as unknown as THREE.WebGPURenderer, true, f.now, (o) => o.name === 'player', eye);
  const at = (o: THREE.Object3D, x: number) => { o.position.x = x; o.updateMatrixWorld(true); return o; };
  const box = (n: string, x: number, size = 1) => { const m = new THREE.Mesh(new THREE.BoxGeometry(size, size, size)); m.name = n; return at(m, x); };
  const ped = new THREE.Group(); ped.name = 'character:ped:1'; const pb = obj({ name: 'ped body' }), ph = obj({ name: 'ped head' }); ped.add(pb, ph); at(ped, 12);
  const cast = new THREE.Group(); cast.name = 'character:char.carl_mayhew:11'; const cb = obj({ name: 'cast body' }); cast.add(cb); at(cast, 30);
  const list = [box('far detail', 90), box('near detail', 10), box('building', 30, 40), pb, ph, cb, obj({ name: 'player' })], order: string[] = [];
  for (let n = 0; n < 8; n++) { const was = new Set(f.drawn); f.drawn.length = 0; b.frame(0, () => { for (const o of list) (f.r._handleObjectFunction as (...a: unknown[]) => void)(o, 0, 0, eye); }); for (const d of f.drawn) if (!was.has(d) && !order.includes(d)) order.push(d); if (n === 0) assert.ok(f.drawn.includes('player')); }
  // the first frame knows no better than drawing order; after that a story character comes first, then the building's shell and the person, then the near detail
  assert.deepEqual(order, ['far detail', 'player', 'cast body', 'building', 'ped body', 'ped head', 'near detail']);
});
test('shadow passes cannot starve the picture, and nothing casts a shadow before it is drawn itself', () => {
  const f = fake(10), eye = new THREE.PerspectiveCamera(), sun = new THREE.OrthographicCamera(), b = installBuildBudget(f.r as unknown as THREE.WebGPURenderer, true, f.now, undefined, eye);
  const mk = (n: string) => { const m = new THREE.Mesh(new THREE.BoxGeometry()); m.name = n; return m; }, h = f.r as { _handleObjectFunction: unknown };
  const names = ['a', 'b', 'c', 'd', 'e'], pics = names.map(mk);
  // the caster and the picture are one object with two materials: two names in the fake, one key in the budget
  const draw = (o: THREE.Object3D, n: string, cam: THREE.Camera) => { const was = o.name; o.name = n; (h._handleObjectFunction as (...a: unknown[]) => void)(o, 0, 0, cam); o.name = was; };
  let frames = 0;
  for (; frames < 40; frames++) {
    f.drawn.length = 0;
    b.frame(0, () => { for (const o of pics) draw(o, `shadow ${o.name}`, sun); for (const o of pics) draw(o, o.name, eye); });
    if (frames > 0) for (const d of f.drawn) if (d.startsWith('shadow ')) assert.ok(f.drawn.includes(d.slice(7)), `frame ${frames}: ${d} without its body`);
    if (names.every((n) => f.drawn.includes(n))) break;
  }
  assert.ok(frames <= 6, `the picture was complete after ${frames} frames`);
  for (let n = 0; n < 40; n++) { f.drawn.length = 0; b.frame(0, () => { for (const o of pics) draw(o, `shadow ${o.name}`, sun); for (const o of pics) draw(o, o.name, eye); }); }
  assert.equal(f.drawn.length, 10); // and the shadows all arrive
});
test('an object disposed before it was ever built does not release bindings it never took', () => {
  const f = fake(1), released: object[] = [], dropped: object[] = [], done = {}, never = {}, data = new Map<object, object>([[done, { initialized: true }]]);
  const B = { get: (o: object) => data.get(o) ?? {}, delete: (o: object) => { dropped.push(o); }, deleteForRender: (o: object) => { released.push(o); } };
  (f.r as unknown as { _bindings: unknown })._bindings = B; installBuildBudget(f.r as unknown as THREE.WebGPURenderer, true, f.now);
  B.deleteForRender(never); B.deleteForRender(done);
  assert.deepEqual(released, [done]); assert.deepEqual(dropped, [never]);
});
test("three still has the internals the budget relies on", () => {
  assert.equal(typeof (THREE.WebGPURenderer.prototype as unknown as Record<string, unknown>)._renderObjectDirect, 'function');
});
test("the warm pass draws its providers' classes first", () => {
  const s = new THREE.Scene(), g = new THREE.Group(), geo = new THREE.BoxGeometry(), mk = (n: string) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial()); m.name = n; return m; };
  s.add(mk('world')); g.add(mk('car')); s.add(g);
  assert.match(warmClasses(s, 400, g).classes[0], /car/); assert.equal(warmClasses(s, 400, g).count, 2);
});

test('an object drawn complete once goes straight to three, until something its shader depends on changes', () => {
  const f = fake(10); let looked = 0, env = 1; const get = f.r._objects.get, ro = new Map<object, object>();
  const r = f.r as unknown as { _objects: { get: (o: object) => unknown }; _nodes: Record<string, unknown>; _pipelines: { isReady: (x: { object: THREE.Object3D }) => boolean }; _renderObjectDirect: (...a: unknown[]) => void; _handleObjectFunction: unknown };
  r._objects.get = (o) => { looked++; let q = ro.get(o); if (!q) ro.set(o, (q = { object: o, name: (o as { name: string }).name, camera: undefined })); void get; return q; };
  r._nodes.getCacheKey = () => env; const linked = new Set<unknown>();
  r._pipelines = { isReady: (x) => linked.has(x.object) }; const plain = r._renderObjectDirect; r._renderObjectDirect = (o, ...a) => { plain(o, ...a); r._pipelines.isReady(ro.get(o as object) as { object: THREE.Object3D }); }; r._handleObjectFunction = r._renderObjectDirect;
  const b = installBuildBudget(r as unknown as THREE.WebGPURenderer, true, f.now), h = r._handleObjectFunction as (...a: unknown[]) => void, mat = new THREE.MeshBasicMaterial(), wall = obj({ name: 'wall' }), draw = () => { looked = 0; b.frame(5, () => h(wall, mat)); return looked; };
  draw(); assert.equal(draw(), 1, 'built, not linked: still checked'); linked.add(wall); draw();
  assert.equal(draw(), 0, 'complete: no second look'); assert.equal(f.drawn.length, 4, 'and drawn every time');
  mat.version++; assert.equal(draw(), 1, 'the material changed'); assert.equal(draw(), 0);
  env = 2; assert.equal(draw(), 1, 'the lights or the environment changed'); assert.equal(draw(), 0);
});

test('a staged double is reported ready once it has been drawn whole, or once it is gone', async () => {
  const root = new THREE.Group(), o = new THREE.Object3D(), gone = new THREE.Object3D(); root.add(o, gone); o.visible = false;
  let drawn = false, ready = 0; const frames: (() => void)[] = [], tick = (f: () => void) => { frames.push(f); }, step = async () => { for (const f of frames.splice(0)) f(); await Promise.resolve(); await Promise.resolve(); };
  void staged(o, { shown: () => drawn }, tick).then(() => { ready++; }); let left = 0; void staged(gone, { shown: () => false }, tick).then(() => { left++; });
  for (let k = 0; k < 5; k++) await step();
  assert.equal(ready, 0); assert.equal(o.visible, true, 'it has to be drawn to get ready'); assert.ok(o.userData.whole);
  drawn = true; gone.removeFromParent(); await step(); assert.equal(ready, 1); assert.equal(left, 1); assert.equal(frames.length, 0);
});
