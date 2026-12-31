import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PowerGrid, POWER_ZONES, NO_POWER, flicker, type PowerRect } from '../src/world/PowerGrid';

const rig = () => {
  const lamps = [{ x: -600, z: -500, jitter: 0.3 }, { x: -600, z: -100, jitter: 0.6 }, { x: -100, z: -500, jitter: 0.9 }], log: string[] = [];
  const s = { lamps, lampsChanged: (ids: readonly number[]) => log.push(`lamps ${ids}`), signals: (_: PowerRect, on: boolean) => log.push(`signals ${on}`), rooms: (_: PowerRect, st: string) => log.push(`rooms ${st}`), sound: (_: PowerRect, st: string) => log.push(`sound ${st}`) };
  return { p: new PowerGrid(s), lamps, log, s, run: (p: PowerGrid, t: number, x = -600, z = -500) => { for (let i = 0; i < t * 60; i++) p.update(1 / 60, x, z); } };
};

test('off: the zone goes dark after a flicker, the rest of the city stays lit, and it comes back as it was', () => {
  const r = rig(); r.p.set('m18', 'off'); r.run(r.p, 2);
  assert.deepEqual(r.lamps.map((l) => l.jitter), [NO_POWER, 0.6, 0.9]);
  assert.equal(r.p.level(-600, -500), 0); assert.equal(r.p.level(-600, -100), 1); assert.equal(r.p.state(-600, -500), 'off');
  r.p.set('m18', 'on'); r.run(r.p, 2);
  assert.deepEqual(r.lamps.map((l) => l.jitter), [0.3, 0.6, 0.9]); assert.equal(r.p.capture().zones.length, 0);
  assert.deepEqual(r.log.filter((l) => l.startsWith('signals')), ['signals false', 'signals true']);
});
test('with seconds the light comes back by itself; a pause does not count', () => {
  const r = rig(); r.p.set('m15', 'off', 5); r.run(r.p, 4); r.p.update(0, 0, 0); assert.equal(r.p.level(-600, -500), 0);
  r.run(r.p, 3); assert.equal(r.p.level(-600, -500), 1); assert.equal(r.lamps[0].jitter, 0.3);
});
test('a save made in the dark loads dark, at once and without the noise; one made with the lights on puts them on', () => {
  const r = rig(); r.p.set('m18', 'off', 60); r.run(r.p, 10); const saved = JSON.parse(JSON.stringify(r.p.capture()));
  assert.ok(Math.abs(saved.zones[0].left - 50) < 0.1);
  const q = rig(); q.p.restore(saved); assert.equal(q.lamps[0].jitter, NO_POWER); assert.ok(!q.log.includes('sound off'));
  q.log.length = 0; q.p.tell(); assert.deepEqual(q.log, ['signals false', 'rooms off', 'sound off']);
  q.p.restore({ zones: [] }); assert.equal(q.lamps[0].jitter, 0.3); assert.equal(q.p.level(-600, -500), 1); q.p.restore(undefined);
});
test('eyes get used to the dark slowly, and to light quickly', () => {
  const r = rig(); r.p.set('m18', 'off'); r.run(r.p, 4); assert.ok(r.p.adapted < 0.6, `${r.p.adapted}`); r.run(r.p, 14); assert.ok(r.p.adapted > 0.9);
  r.run(r.p, 3, 0, 0); assert.ok(r.p.adapted < 0.1);
});
test('dim: the lamps burn on, everything else is at 45%; a third zone puts the oldest back on', () => {
  const r = rig(); r.p.set('m18', 'dim'); r.run(r.p, 2); assert.equal(r.lamps[0].jitter, 0.3); assert.equal(r.p.level(-600, -500), 0.45);
  r.p.set({ x0: -110, x1: -90, z0: -510, z1: -490 }, 'off'); r.p.set({ x0: 0, x1: 1, z0: 0, z1: 1 }, 'off'); r.run(r.p, 2);
  assert.equal(r.p.level(-600, -500), 1); assert.equal(r.lamps[2].jitter, NO_POWER);
});
test('the flicker starts from what was and ends at what will be', () => { assert.equal(flicker(1, 0, 0.2), 1); assert.equal(flicker(1, 0, 0.99), 0); assert.equal(flicker(0, 1, 0.2), 0); assert.equal(flicker(0, 1, 0.99), 1); assert.ok(POWER_ZONES.m18.x0 < POWER_ZONES.m18.x1); });
test('cuts: the level a zone ends at, from the first moment, and the same list until something is switched', () => {
  const r = rig(); const none = r.p.cuts(); assert.deepEqual(none, []); r.p.set('m18', 'off'); r.p.update(0.2, 0, 0); const a = r.p.cuts();
  assert.deepEqual(a, [{ rect: [-892, -918, -318, -264], level: 0 }]); r.run(r.p, 2); assert.equal(r.p.cuts(), a, 'the flicker asks for nothing new');
  r.p.set('m18', 'dim'); assert.equal(r.p.cuts()[0].level, 0.45); r.p.set('m18', 'on'); assert.deepEqual(r.p.cuts(), []); r.run(r.p, 2); assert.deepEqual(r.p.cuts(), []);
});
test('a street without power gets no exposure to make up for it: it stays darker than one with lamps', async () => {
  const src = (await import('node:fs')).readFileSync('src/main.ts', 'utf8'), line = src.split('\n').filter((l) => /renderer\.toneMappingExposure = /.test(l)); assert.equal(line.length, 1); assert.doesNotMatch(line[0], /power/);
  assert.match(src, /eyeOpen = \(\) => power\.adapted/); // (and the night eye is held back there; the pictures: tools/dev/powerStreets.ts)
});
