import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { mergeDishes, readDish } from '../src/food/dish'; import { shapeLight } from '../src/food/light'; import { FOOD_PLACES } from '../src/food/places'; import { MAX_FULL, STEPS_HIGH, chooseSteps } from '../src/food/FoodSet';
const load = (n: string) => { const b = fs.readFileSync(`public/food/${n}.bin`); return readDish(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer); };
const names = [...new Set(Object.values(FOOD_PLACES).flat().map((p) => p.dish))];

test('every dish that stands in a room is baked, sits on its table and gets lighter with distance', () => {
  assert.ok(names.length); for (const n of names) {
    const d = load(n); assert.equal(d.steps.length, 3, n); assert.ok(fs.existsSync(`public/food/${d.sheet}.webp`) && fs.existsSync(`public/food/${d.sheet}_low.webp`));
    assert.ok(d.min[1] > -0.002 && d.min[1] < 0.004, `${n} floats or sinks: ${d.min[1]}`);
    d.steps.forEach((s, i) => { assert.ok(s.index.length / 3 <= [14000, 1800, 320][i], `${n} step ${i}: ${s.index.length / 3}`); assert.ok(Math.max(...s.index) < s.n); });
  }
});
test('a turned dish keeps its shape and its shadows turn with it', () => {
  const d = load(names[0]), a = mergeDishes([{ d, p: { dish: '', x: 0, y: 0, z: 0, yaw: 0 }, step: 2 }]), b = mergeDishes([{ d, p: { dish: '', x: 0, y: 0, z: 0, yaw: Math.PI / 2 }, step: 2 }]);
  for (let i = 0; i < 40; i++) {
    assert.ok(Math.abs(b.pos[i * 3] - a.pos[i * 3 + 2]) < 1e-5 && Math.abs(b.pos[i * 3 + 2] + a.pos[i * 3]) < 1e-5);
    assert.equal(b.b[i * 4], a.b[i * 4 + 1], 'what the room has at +x is what the dish has at +z'); assert.equal(b.b[i * 4 + 3], a.b[i * 4]);
  }
});
test('only the nearest dish is drawn in full, none beyond the last band', () => {
  const s = chooseSteps([0.9, 0.5, 3, 9, 40], [-1, -1, -1, -1, -1], STEPS_HIGH); assert.deepEqual(s, [1, 0, 1, 2, -1]); assert.equal(s.filter((q) => q === 0).length, MAX_FULL);
});
test('measured light passes unchanged; a room without a direction gets lamps from above', () => {
  const m = { fillUp: [0.3, 0.3, 0.3], fillDown: [0.2, 0.2, 0.2], key: [0.5, 0.5, 0.5], dir: [1, 0, 0] }; assert.equal(shapeLight(m), m); const q = shapeLight({ ...m, key: [0, 0, 0] }); assert.ok(q.dir[1] > 0.7 && q.key[0] > 0.1);
});
