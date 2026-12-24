import test from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../src/world/World';

test('what still shows its plain shell nearby: a block on its way to full, a hero not installed; not what is far, or not wanted yet', () => {
  const chunk = (cx: number, o: object) => ({ key: `${cx}`, cx, cz: 0, status: 'ready', full: true, ...o });
  const w = Object.create(World.prototype) as World; Object.assign(w, { manifest: { chunkSize: 200 }, heroes: { heroIds: new Set(['lm.done']) }, chunks: new Map(Object.entries({
    a: chunk(0, { heroWait: true, heroCut: ['lm.done', 'lm.flatiron'] }), b: chunk(200, { full: false, upgrading: true }), far: chunk(800, { heroWait: true, heroCut: ['lm.far'] }), unasked: chunk(-200, { heroWait: false, heroCut: ['lm.later'] }), coming: chunk(0, { status: 'loading' }),
  })) });
  assert.deepEqual(w.shellsNear(50, 0, 60).sort(), ['a block', 'lm.flatiron']); assert.deepEqual(w.shellsNear(0, 0, 60), ['lm.flatiron']);
  (w.heroes!.heroIds as Set<string>).add('lm.flatiron'); assert.deepEqual(w.shellsNear(0, 0, 60), []);
});
