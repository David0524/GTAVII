import test from 'node:test';
import assert from 'node:assert/strict';
import { crownLight, setCrowns } from '../src/vegetation/crowns';
const up = { x: 0, y: 1, z: 0 }, low = (el: number) => ({ x: -Math.cos(el * Math.PI / 180), y: Math.sin(el * Math.PI / 180), z: 0 });
test('crowns let some sun through, a row of them hardly any, and open ground gets it all', () => {
  setCrowns([{ x: 0, y: 14, z: 0, r: 8, h: 6 }]);
  const under = crownLight(0, 2, 0, up); assert.ok(under > 0.2 && under < 0.5, `${under}`); assert.equal(crownLight(30, 2, 0, up), 1); assert.ok(crownLight(40, 2, 0, low(17)) < 1, 'its long shadow'); assert.equal(crownLight(40, 2, 30, low(17)), 1);
  setCrowns(Array.from({ length: 6 }, (_, i) => ({ x: -i * 10, y: 14, z: 0, r: 8, h: 6 }))); assert.ok(crownLight(40, 2, 0, low(17)) < 0.4); setCrowns([]); assert.equal(crownLight(0, 2, 0, up), 1);
});
