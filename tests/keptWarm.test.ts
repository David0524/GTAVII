import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { keepWarm } from '../src/render/keptWarm';

const setup = () => {
  let release!: () => void, disposed = 0; const gate = new Promise<void>((r) => { release = r; });
  const p = keepWarm(async (g) => { await gate; g.add(new THREE.Mesh()); return () => { disposed++; }; });
  const pass = (tag: string) => { const g = new THREE.Group(), ac = new AbortController(); return { g, ac, done: Promise.resolve(p(g, { signal: ac.signal, tag })) }; };
  return { p, pass, release, disposed: () => disposed };
};

test('a pass that gave up leaves the people to the one that resumes it: built once, disposed once', async () => {
  const s = setup(), a = s.pass('arrival'); await Promise.resolve(); a.ac.abort();
  const b = s.pass('resume'); s.release();
  assert.equal(await a.done, undefined); assert.equal(a.g.children.length, 0);
  const d = await b.done; assert.equal(b.g.children.length, 1); assert.equal(b.g.children[0].children.length, 1);
  assert.equal(s.p.builds, 1); assert.equal(s.disposed(), 0);
  d!(); assert.equal(s.disposed(), 1); assert.equal(b.g.children.length, 0);
});
test("the title's pass lends them on to the arrival's", async () => {
  const s = setup(); s.release(); const a = s.pass('title'); (await a.done)!(); assert.equal(s.disposed(), 0); assert.equal(a.g.children.length, 0);
  const b = s.pass('arrival'), d = await b.done; assert.equal(b.g.children.length, 1); d!(); assert.equal(s.disposed(), 1); assert.equal(s.p.builds, 1);
  await s.pass('late').done; assert.equal(s.p.builds, 2); // gone: a later pass builds anew
});
test('a failed build is tried again', async () => {
  let n = 0; const p = keepWarm(async () => { if (!n++) throw new Error('404'); return () => undefined; }), ctx = () => ({ signal: new AbortController().signal, tag: 'arrival' });
  await assert.rejects(Promise.resolve(p(new THREE.Group(), ctx()))); await p(new THREE.Group(), ctx()); assert.equal(p.builds, 2);
});
