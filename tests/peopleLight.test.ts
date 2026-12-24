import test from 'node:test'; import assert from 'node:assert/strict';
import { lightInVolume, personLight, softLimit } from '../src/interiors/runtime/peopleLight';
const vol = (lamp: number, win: number, d: number[]) => ({ origin: [0, 0, 0] as [number, number, number], cell: 1, dims: [2, 2, 2] as [number, number, number], data: new Float32Array(Array.from({ length: 8 }, () => [lamp, lamp, lamp, win]).flat()), dirs: new Int8Array(Array.from({ length: 8 }, () => [...d, 0, 0].slice(0, 8)).flat()) });
const look = (lampPower: number, w: number) => ({ lampPower, lampTint: { r: 1, g: 1, b: 1 }, window: { r: w, g: w, b: w }, ambient: 0 }), near = (a: number, b: number, e = 0.02) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
test('light from all round is all fill', () => { const o = lightInVolume(vol(0.5, 0, [0, 0, 0, 0, 0, 0]), 0.5, 0.5, 0.5, look(1, 1), personLight()); near(o.fillUp[0], 0.5); near(o.fillDown[0], 0.5); near(o.key[0], 0); });
test('one lamp to the side is all key, at the strength a surface turned to it gets', () => { const o = lightInVolume(vol(0.25, 0, [127, 0, 0, 0, 0, 0]), 0.3, 0.9, 0.5, look(1, 1), personLight()); near(o.fillUp[0], 0); near(o.key[0], 1); near(o.dir[0], 1); });
test('the stronger source of the hour leads: window by day, lamp at night', () => { const v = vol(0.2, 0.2, [127, 0, 0, 0, 0, 127]); assert.ok(lightInVolume(v, 0.5, 0.5, 0.5, look(1, 4), personLight()).dir[2] > 0.9); assert.ok(lightInVolume(v, 0.5, 0.5, 0.5, look(1, 0.1), personLight()).dir[0] > 0.9); });
test('no power, no window: dark, and nothing is NaN', () => { const o = lightInVolume(vol(0.5, 0.5, [127, 0, 0, 0, 127, 0]), 9, -9, 0.5, look(0, 0), personLight()); for (const q of [...o.fillUp, ...o.fillDown, ...o.key, ...o.dir]) assert.ok(Number.isFinite(q)); near(o.fillUp[0] + o.key[0], 0); });
test('light is never made or lost: fill + key / 4 = the probe', () => { const o = lightInVolume(vol(0.4, 0.3, [60, 30, 0, 0, -40, 80, 50, -30]), 0.5, 0.5, 0.5, look(1, 1), personLight()); near((o.fillUp[0] + o.fillDown[0]) / 2 + o.key[0] / 4, 0.7); });
test('light from the ceiling: tops brighter than undersides', () => { const o = lightInVolume(vol(0.5, 0, [0, 0, 0, 0, 0, 0, 64, 0]), 0.5, 0.5, 0.5, look(1, 1), personLight()); near(o.fillUp[0], 0.75); near(o.fillDown[0], 0.25); });
test('Low builds a coarse volume for every room, so people there take its light too', async () => {
  const fs = await import('node:fs'), { decodeIndex } = await import('../src/interiors/indexFormat'), { buildInterior } = await import('../src/interiors/build');
  const idx = decodeIndex(JSON.parse(fs.readFileSync('public/data/interiors/index.json', 'utf8')), () => undefined), b = idx.buildings.find((q) => q.units.some((u) => u.id === 'interior.corwin_lobby'))!, u = b.units.find((q) => q.id === 'interior.corwin_lobby')!;
  const out = buildInterior({ unit: u, building: b, quality: 'low', ring: null, street: '' }), rooms = out.cells.filter((c) => !c.variant && !c.outdoor); let bytes = 0;
  for (const c of rooms) { assert.ok(c.irradiance, c.name); assert.ok(c.irradiance.data.every(Number.isFinite), c.name); bytes += c.irradiance.data.byteLength; }
  assert.ok(bytes < 100_000, `${bytes} bytes`);
  const o = lightInVolume(rooms[0].irradiance!, 2.7, 1.6, 6, look(1, 0), personLight()); assert.ok(o.fillUp[0] > 0.02, `lobby at night ${o.fillUp[0]}`);
});
test('strong light is held back as on the walls, weak light is left alone', () => {
  const dim = { fillUp: [0.3, 0.25, 0.2], fillDown: [0.2, 0.2, 0.2], key: [0.1, 0.1, 0.1], dir: [0, 1, 0] } as ReturnType<typeof personLight>, was = JSON.stringify(dim); assert.equal(JSON.stringify(softLimit(dim)), was);
  const hot = softLimit({ fillUp: [2, 2, 2], fillDown: [1, 1, 1], key: [6, 6, 6], dir: [0, 0, 1] }), side = (hot.fillUp[0] + hot.fillDown[0]) / 2 + hot.key[0]; assert.ok(side < 1.5 && side > 1.2, `${side}`); near(hot.key[0] / hot.fillUp[0], 3);
});
