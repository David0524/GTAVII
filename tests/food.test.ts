import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { mergeDishes, readDish } from '../src/food/dish'; import { shapeLight } from '../src/food/light'; import { FOOD_PLACES } from '../src/food/places'; import { BUDGET, STEPS_HIGH, chooseSteps } from '../src/food/FoodSet';
const load = (n: string) => { const b = fs.readFileSync(`public/food/${n}.bin`); return readDish(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer); };
const names = [...new Set(Object.values(FOOD_PLACES).flat().map((p) => p.dish))];

test('every dish that stands in a room is baked, sits on its table and gets lighter with distance', () => {
  assert.ok(names.length);
  // Hanyang's table is six dishes in one file: 20,000 / 4,500 / 1,100
  for (const n of names) {
    const d = load(n); assert.equal(d.steps.length, 3, n); assert.ok(d.sheet === '*' || fs.existsSync(`public/food/${d.sheet}.webp`) && fs.existsSync(`public/food/${d.sheet}_low.webp`));
    assert.ok(d.min[1] > -0.002 && d.min[1] < 0.004, `${n} floats or sinks: ${d.min[1]}`);
    d.steps.forEach((s, i) => { assert.ok(s.index.length / 3 <= (n === 'hanyang' ? [20000, 4500, 1100] : [14000, 1850, 340])[i], `${n} step ${i}: ${s.index.length / 3}`); assert.ok(Math.max(...s.index) < s.n); });
  }
});
test('one picture sheet per place', () => {
  for (const [room, list] of Object.entries(FOOD_PLACES)) {
    const d = list.map((p) => load(p.dish)), sheets = new Set(d.map((q) => q.sheet).filter((s) => s !== '*')); assert.equal(sheets.size, 1, room);
  }
});
test('a turned dish keeps its shape and its shadows turn with it', () => {
  const d = load(names[0]), a = mergeDishes([{ d, p: { dish: '', x: 0, y: 0, z: 0, yaw: 0 }, step: 2 }]), b = mergeDishes([{ d, p: { dish: '', x: 0, y: 0, z: 0, yaw: Math.PI / 2 }, step: 2 }]);
  for (let i = 0; i < 40; i++) {
    assert.ok(Math.abs(b.pos[i * 3] - a.pos[i * 3 + 2]) < 1e-5 && Math.abs(b.pos[i * 3 + 2] + a.pos[i * 3]) < 1e-5);
    assert.equal(b.b[i * 4], a.b[i * 4 + 1], 'what the room has at +x is what the dish has at +z'); assert.equal(b.b[i * 4 + 3], a.b[i * 4]);
  }
});
test('near dishes are drawn in full while the budget lasts, the nearest first; none beyond the last band', () => {
  const T = [12000, 1500, 200], small = [2000, 500, 300]; assert.deepEqual(chooseSteps([0.9, 0.5, 3, 9, 40, 1.0], [-1, -1, -1, -1, -1, -1], STEPS_HIGH, [T, T, T, T, T, small]), [1, 0, 1, 2, -1, 0]);
  for (const list of Object.values(FOOD_PLACES)) for (let k = 0; k < 40; k++) { const t = list.map((p) => load(p.dish).steps.map((s) => s.index.length / 3)), s = chooseSteps(list.map((_, i) => ((i * 7 + k * 3) % 11) / 4), list.map(() => -1), STEPS_HIGH, t); assert.ok(s.reduce((n, q, i) => n + (q < 0 ? 0 : t[i][q]), 0) <= BUDGET); }
});
test('measured light passes unchanged; a room without a direction gets lamps from above', () => {
  const m = { fillUp: [0.3, 0.3, 0.3], fillDown: [0.2, 0.2, 0.2], key: [0.5, 0.5, 0.5], dir: [1, 0, 0] }; assert.equal(shapeLight(m), m); const q = shapeLight({ ...m, key: [0, 0, 0] }); assert.ok(q.dir[1] > 0.7 && q.key[0] > 0.1);
});
