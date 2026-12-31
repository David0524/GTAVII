import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
test('one press is asked for once: in the car F gets him out (c148e0ec1 read it before the car did, and nobody got out)', () => {
  const src = readFileSync('src/main.ts', 'utf8'), at = src.indexOf('const goUse = two ?'), block = src.slice(at, at + 1400); assert.ok(at > 0);
  assert.equal(block.match(/input\.pressed\('vehicle'\)/g)?.length, 1); assert.match(block, /if \(inCar\) \{ if \(goCar/);
});
