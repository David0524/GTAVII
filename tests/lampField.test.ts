import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildLampGrid, lampWeight, LAMP_SLOTS, LAMP_ROW, LAMP_RANGE, type Lamp } from '../src/world/lampField';

const lamp = (x: number, z: number, kind: 0 | 1 = 0): Lamp => ({ x, y: 8.5, z, ax: 1, az: 0, kind, jitter: 0.5 });

test('each cell lists its strongest lamps first, and far cells are empty', () => {
  const lamps = [lamp(0, 0), lamp(30, 0), lamp(0, 30, 1), lamp(200, 200)];
  const g = buildLampGrid(lamps);
  const cellAt = (x: number, z: number) => {
    const i = Math.floor((x - g.ox) / g.cell), j = Math.floor((z - g.oz) / g.cell), o = (j * g.nx + i) * LAMP_SLOTS;
    return [...g.cells.subarray(o, o + LAMP_SLOTS)];
  };
  assert.equal(cellAt(1, 1)[0], 0, 'under lamp 0');
  assert.equal(cellAt(29, 1)[0], 1, 'under lamp 1');
  assert.ok(cellAt(1, 1).includes(-1) || cellAt(1, 1).length === LAMP_SLOTS);
  assert.ok(!cellAt(1, 1).includes(3), 'the lamp 280 m away is not listed');
  assert.deepEqual(cellAt(100, 100), [-1, -1, -1, -1], 'nothing lights the gap');
});

test('weights fall off with distance and end at the range', () => {
  const l = lamp(0, 0);
  assert.ok(lampWeight(l, 0, 0) > lampWeight(l, 6, 0));
  assert.ok(lampWeight(l, 6, 0) > lampWeight(l, 14, 0));
  assert.equal(lampWeight(l, LAMP_RANGE + 20, 0), 0);
});

test('lamp texels hold head, kind, arm and jitter', () => {
  const lamps = Array.from({ length: LAMP_ROW + 3 }, (_, i) => lamp(i * 10, 0, (i % 2) as 0 | 1));
  const g = buildLampGrid(lamps);
  assert.equal(g.lampRows, 2);
  const i = LAMP_ROW + 1, o = (LAMP_ROW * 2 + 1 * 2) * 4;
  assert.deepEqual([...g.lamps.subarray(o, o + 8)], [i * 10, 8.5, 0, 1, 1, 0, 0.5, 0]);
});
