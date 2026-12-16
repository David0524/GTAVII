import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MODEL_BY_ID } from '../src/vehicles/models';
import { generate } from '../src/vehicles/gen/body';
import { addDamageMorphs, DMG_P, DMG_N } from '../src/vehicles/gen/morphs';

test('the worker morph job bakes the same zone morphs as the main thread', async () => {
  let reply: { key: string; morphs?: { p: Float32Array[]; n: Float32Array[] }[]; error?: string } | null = null;
  const g = globalThis as unknown as { self: { postMessage(m: unknown): void; onmessage?: (e: { data: unknown }) => void } };
  g.self = { postMessage: (m) => { reply = m as typeof reply; } };
  await import('../src/vehicles/heroWorker');
  const spec = MODEL_BY_ID.get('bancroft')!;
  const l = generate(spec, { lod: 0, vinyl: 'none', whitewall: false, wheelStyle: 'hubcap' as never });
  const geo = l.hood ?? l.body;
  const job = { position: (geo.getAttribute('position').array as Float32Array).slice(), normal: (geo.getAttribute('normal').array as Float32Array).slice(), index: geo.index ? (geo.index.array as Uint32Array).slice() : null };
  g.self.onmessage!({ data: { key: 'M|1', morphs: { geos: [job], e: { minZ: l.minZ, maxZ: l.maxZ, halfW: l.halfW, height: l.height }, seed: 7 } } });
  assert.ok(reply && !reply!.error && reply!.morphs, String(reply?.error));
  addDamageMorphs(geo, l, 7);
  const m = reply!.morphs![0];
  DMG_P.forEach((n, k) => assert.deepEqual(m.p[k], geo.getAttribute(n).array));
  DMG_N.forEach((n, k) => assert.deepEqual(m.n[k], geo.getAttribute(n).array));
});

test('damageMorphBake waits on the worker and sets the morphs when they land', async () => {
  const g = globalThis as unknown as { self: { postMessage(m: unknown): void; onmessage?: (e: { data: unknown }) => void }; Worker?: unknown };
  const listeners: ((e: { data: unknown }) => void)[] = [];
  let posted = 0;
  g.Worker = class {
    addEventListener(_t: string, f: (e: { data: unknown }) => void) { listeners.push(f); }
    postMessage(data: unknown) {
      posted++;
      g.self.postMessage = (m) => setTimeout(() => listeners.forEach((f) => f({ data: m })), 0);
      g.self.onmessage!({ data });
    }
  };
  const { getAsset, damageMorphBake, variantOf } = await import('../src/vehicles/assets');
  const { hasDamageMorphs } = await import('../src/vehicles/gen/morphs');
  const spec = MODEL_BY_ID.get('bancroft')!;
  const a = getAsset(spec, variantOf(spec, 0));
  const it = damageMorphBake(a);
  assert.equal(it.next().value, 'wait', 'waits on the worker, nothing baked on this thread');
  assert.equal(posted, 1);
  assert.ok(!hasDamageMorphs(a.lod0.body));
  await new Promise((r) => setTimeout(r, 5));
  assert.ok(it.next().done, 'done once the reply lands');
  assert.ok(hasDamageMorphs(a.lod0.body) && hasDamageMorphs(a.lod0.doors[0]?.geo));
  delete g.Worker;
});

test('a spawn that cannot wait bakes at once with a worker present (no hang), fresh or mid-wait', async () => {
  const g = globalThis as unknown as { self: { postMessage(m: unknown): void; onmessage?: (e: { data: unknown }) => void }; Worker?: unknown };
  let posted = 0;
  // a worker that never answers: anything that waits on it would spin forever
  g.Worker = class { addEventListener() {} postMessage() { posted++; } };
  const { getAsset, holdAsset, releaseAsset, damageMorphBake, variantOf } = await import('../src/vehicles/assets');
  const { MODEL_BY_ID: M } = await import('../src/vehicles/models');
  const { hasDamageMorphs } = await import('../src/vehicles/gen/morphs');
  // fresh: nothing staged
  const s1 = M.get('ferris')!, a1 = getAsset(s1, variantOf(s1, 0));
  holdAsset(a1);
  assert.ok(hasDamageMorphs(a1.lod0.body), 'baked synchronously');
  // mid-wait: a staged bake posted its job and is waiting on the worker
  const s2 = M.get('fareway')!, a2 = getAsset(s2, variantOf(s2, 0));
  const it = damageMorphBake(a2);
  assert.equal(it.next().value, 'wait');
  const before = posted;
  holdAsset(a2);
  assert.ok(hasDamageMorphs(a2.lod0.body), 'baked synchronously over a waiting job');
  assert.equal(posted, before, 'the sync path posts nothing');
  assert.ok(it.next().done, 'the staged generator finds it done');
  releaseAsset(a1); releaseAsset(a2);
  delete g.Worker;
});
