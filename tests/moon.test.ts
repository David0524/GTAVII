import { test } from 'node:test';
import assert from 'node:assert/strict';
import { moonAt } from '../src/world/moon';
// look critic's table, PyEphem for W 23rd at 22:30 New York summer time: height, azimuth, part lit
const T: [string, number, number, number][] = [['1974-06-24', 11, 263, 0.31], ['1974-06-27', 24, 224, 0.64], ['1974-06-30', 26, 184, 0.89], ['1974-07-02', 23, 159, 0.98], ['1974-07-04', 16, 137, 1], ['1974-07-06', 8, 116, 0.94]];
test('the moon stands where it stood in the summer of 1974', () => {
  for (const [d, el, az, lit] of T) { const m = moonAt(d, 22.5 * 60); assert.ok(Math.abs(m.elevation - el) < 1.2 && Math.abs(m.azimuth - az) < 1.5 && Math.abs(m.lit - lit) < 0.02, `${d}: ${JSON.stringify(m)}`); assert.ok(m.lux < 0.25); }
  for (const d of ['1974-06-21', '1974-07-09', '1974-07-12', '1974-07-16']) assert.equal(moonAt(d, 22.5 * 60).lux, 0, d);
  assert.ok(moonAt('1974-06-20', 55).lit < 0.002 && moonAt('1974-07-04', 520).lit > 0.997);
});
