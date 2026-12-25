import test from 'node:test'; import assert from 'node:assert/strict'; import { HeadLibrary } from '../src/characters/heads/rocketbox';
test('a head changes size without ever being gone, and a failed swap keeps the old one', async () => {
  const H = HeadLibrary.prototype as any, lib: any = Object.create(H), old = Promise.resolve({ id: 'a', old: true }); lib.cache = new Map([['a', old]]); lib.index = [];
  lib.load = function (id: string) { const p = Promise.reject(new Error('net')); this.cache.set(id, p); p.catch(() => this.cache.delete(id)); return p; };
  await assert.rejects(lib.reload('a')); assert.equal(lib.cache.get('a'), old, 'the old head is back');
});
