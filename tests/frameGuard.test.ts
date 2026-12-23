import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FrameGuard } from '../src/engine/FrameGuard.ts';

/** The shape of main.ts's loop: each stream's step through guard.run, then the render. */
function frame(guard: FrameGuard, systems: [string, () => void][], render: () => void) {
  for (const [n, f] of systems) guard.run(n, f);
  guard.run('render', render);
}

test('a throwing system does not stop later systems or the render, every frame', () => {
  let t = 0; const logs: string[] = [];
  const guard = new FrameGuard((m) => logs.push(m), () => t, 5000);
  let rendered = 0, sim = 0, audio = 0;
  const systems: [string, () => void][] = [
    ['sim', () => { sim++; }],
    ['gameplay', () => { const d = { clothes: undefined as unknown as string[] }; for (const c of d.clothes) void c; }], // "d.clothes is not iterable"
    ['audio', () => { audio++; }],
  ];
  for (let i = 0; i < 600; i++) { t = i * 16.7; frame(guard, systems, () => { rendered++; }); }
  assert.equal(rendered, 600); assert.equal(sim, 600); assert.equal(audio, 600);
  const e = guard.errors.get('gameplay')!;
  assert.equal(e.count, 600); assert.match(e.message, /not iterable/);
  assert.equal(logs.length, 2, 'logged once per 5 s, not every frame'); // t = 0 and t ≈ 5010
  assert.equal(guard.total, 600);
});

test('run returns the value, or undefined after a throw', () => {
  const guard = new FrameGuard(() => {});
  assert.equal(guard.run('x', () => 42), 42);
  assert.equal(guard.run('x', () => { throw new Error('boom'); }), undefined);
  assert.equal(guard.errors.get('x')?.count, 1);
});
