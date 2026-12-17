import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PrebuildPool, type PrebuildBody } from '../src/characters/prebuild';

/** a body that records what happened to it; builds resolve when the test says so */
function harness() {
  const bodies: (PrebuildBody & { id: string; disposed: boolean; removed: boolean })[] = [];
  const pending = new Map<string, { resolve: () => void; signal: AbortSignal }>();
  const build = (id: string, signal: AbortSignal) => new Promise<PrebuildBody & { id: string; disposed: boolean; removed: boolean }>((res, rej) => {
    const b = { id, disposed: false, removed: false, object: { visible: true, removeFromParent() { b.removed = true; } }, dispose() { b.disposed = true; } };
    bodies.push(b);
    signal.addEventListener('abort', () => rej(new DOMException('aborted', 'AbortError')));
    pending.set(id, { resolve: () => res(b), signal });
  });
  return { bodies, pending, build };
}
const tick = () => new Promise((r) => setTimeout(r, 0));

test('prebuild: a landed body is hidden until taken, then shown', async () => {
  const h = harness(), pool = new PrebuildPool(h.build);
  pool.start('char.carl_mayhew'); h.pending.get('char.carl_mayhew')!.resolve(); await tick();
  assert.equal(h.bodies[0].object.visible, false);
  assert.equal(pool.settled, true);
  const b = await pool.take('char.carl_mayhew', new AbortController().signal)!;
  assert.equal(b.object.visible, true); assert.equal(b.disposed, false); assert.equal(pool.has('char.carl_mayhew'), false);
});

test('prebuild: a request aborted after the build landed disposes the body (engine: the leak in castBody)', async () => {
  const h = harness(), pool = new PrebuildPool(h.build);
  pool.start('char.carl_mayhew'); h.pending.get('char.carl_mayhew')!.resolve(); await tick();
  const ac = new AbortController(); const p = pool.take('char.carl_mayhew', ac.signal)!;
  ac.abort();
  await assert.rejects(p, { name: 'AbortError' });
  assert.equal(h.bodies[0].disposed, true); assert.equal(h.bodies[0].removed, true);
});

test('prebuild: a request aborted while the build runs aborts the build; nothing is left', async () => {
  const h = harness(), pool = new PrebuildPool(h.build);
  pool.start('char.carl_mayhew');
  const ac = new AbortController(); const p = pool.take('char.carl_mayhew', ac.signal)!;
  ac.abort();
  await assert.rejects(p, { name: 'AbortError' });
  assert.equal(h.pending.get('char.carl_mayhew')!.signal.aborted, true);
  assert.equal(pool.size, 0);
});

test('prebuild: an unclaimed body is disposed after unclaimedMs of play time only', async () => {
  const h = harness(), pool = new PrebuildPool(h.build, { unclaimedMs: 1000 });
  pool.start('char.carl_mayhew'); h.pending.get('char.carl_mayhew')!.resolve(); await tick();
  pool.sweep(5000, false); // the card and the opening cutscene don't age it
  assert.equal(h.bodies[0].disposed, false);
  pool.sweep(600, true); assert.equal(h.bodies[0].disposed, false);
  pool.sweep(600, true); assert.equal(h.bodies[0].disposed, true);
  assert.equal(pool.size, 0);
  assert.equal(pool.take('char.carl_mayhew', new AbortController().signal), null);
});

test('prebuild: disposeAll (a loaded save) disposes landed bodies and aborts running builds', async () => {
  const h = harness(), pool = new PrebuildPool(h.build);
  pool.start('a'); pool.start('b'); h.pending.get('a')!.resolve(); await tick();
  pool.disposeAll();
  assert.equal(h.bodies[0].disposed, true);
  assert.equal(h.pending.get('b')!.signal.aborted, true);
  assert.equal(pool.size, 0);
});

test('prebuild: a build that lands after its entry was released is disposed, not leaked', async () => {
  const h = harness();
  // a build that ignores its abort signal (a staged build past the point where it checks)
  const pool = new PrebuildPool((id) => new Promise<PrebuildBody & { disposed: boolean }>((res) => { const b = { disposed: false, object: { visible: true, removeFromParent() {} }, dispose() { b.disposed = true; } }; h.pending.set(id, { resolve: () => res(b as never), signal: new AbortController().signal }); (h.bodies as unknown[]).push(b); }));
  pool.start('a'); pool.disposeAll();
  h.pending.get('a')!.resolve(); await tick(); await tick();
  assert.equal((h.bodies[0] as { disposed: boolean }).disposed, true);
});

test('prebuild: a body taken while it builds is shown when it lands, not disposed', async () => {
  const h = harness(), pool = new PrebuildPool(h.build);
  pool.start('char.carl_mayhew');
  const p = pool.take('char.carl_mayhew', new AbortController().signal)!;
  h.pending.get('char.carl_mayhew')!.resolve();
  const b = await p;
  assert.equal(b.object.visible, true); assert.equal(b.disposed, false);
});
