import test from 'node:test';
import assert from 'node:assert/strict';
import { lotCars, lotFill } from '../src/vehicles/lotCars';
import LOTS from '../src/vehicles/lotSpots.json';

const gone = () => false, one = (id: number) => (LOTS as { house: number; spots: number[][] }[]).find((l) => l.house === id)!;
test('a lot stays empty while its house stands', () => { const [x, z] = one(453).spots[0]; assert.equal(lotCars(x, z, 200, 720, () => true).length, 0); });
test('full at noon, few at night, the same cars each time', () => {
  const [x, z] = one(453).spots[0], far = [x + 150, z] as const;
  const noon = lotCars(...far, 260, 720, gone), night = lotCars(...far, 260, 180, gone);
  assert.ok(noon.length > night.length * 2, `${noon.length} against ${night.length}`);
  assert.deepEqual(lotCars(...far, 260, 720, gone), noon);
  assert.ok(lotFill(1439) < 0.25 && lotFill(720) > 0.9);
});
test('nothing leaves while the player stands by', () => {
  const [x, z] = one(453).spots[0], a = lotCars(x, z, 40, 720, gone);
  assert.deepEqual(lotCars(x, z, 40, 180, gone), a);
});
test('no two cars overlap', () => {
  for (const l of LOTS as { house: number; spots: number[][] }[]) for (let i = 0; i < l.spots.length; i++) for (let k = 0; k < i; k++) {
    const a = l.spots[i], b = l.spots[k], half = (s: number[], ax: 0 | 1) => ((s[2] === 90) === (ax === 0) ? 5.7 : 2.05) / 2;
    assert.ok(Math.abs(a[0] - b[0]) >= half(a, 0) + half(b, 0) - 0.01 || Math.abs(a[1] - b[1]) >= half(a, 1) + half(b, 1) - 0.01, `${l.house}: ${k} and ${i}`);
  }
});
