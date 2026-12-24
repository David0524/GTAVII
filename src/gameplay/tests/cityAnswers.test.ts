import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CityAnswers, nextMorning } from '../meta/cityAnswers';
import { rig } from './harness';

const FILE = JSON.parse(fs.readFileSync('content/next_day.json', 'utf8')), H = 60, D = 1440;
test('a mission is talked about at its place from six the next morning, inside its hours, once, for three days', () => {
  const c = new CityAnswers(); c.load(FILE, () => [100, 0]); c.mission('mission.dusk_on_broadway', 21 * H); const w = (at: number, x = 100, busy = false) => c.tick({ x, z: 0, at, busy });
  assert.equal(w(23 * H), null, 'the same night'); assert.equal(w(D + 7 * H), null, 'not before eight'); assert.equal(w(D + 9 * H, 300), null, 'elsewhere'); assert.equal(w(D + 9 * H, 100, true), null, 'a scene is on');
  assert.equal(w(D + 9 * H)?.script, 'dlg.amb_next_dusk_on_broadway'); assert.equal(w(D + 10 * H), null, 'once'); const e = new CityAnswers(); e.load(FILE, () => [100, 0]); e.mission('mission.dusk_on_broadway', 21 * H); assert.equal(e.tick({ x: 100, z: 0, at: 5 * D + 9 * H, busy: false }), null, 'old news');
});
test('a deed is talked about near where he did it, another talk the next time; it is saved', () => {
  const c = new CityAnswers(); c.load(FILE, () => null); assert.ok(c.deed('officer', 0, 0, 10 * H)); assert.ok(!c.deed('officer', 5, 5, 11 * H), 'one a day'); assert.ok(c.deed('officer', 900, 0, D + 10 * H)); assert.equal(nextMorning(10 * H), D + 6 * H);
  const b = new CityAnswers(); b.load(FILE, () => null); b.restore(JSON.parse(JSON.stringify(c.serialize()))); assert.equal(b.tick({ x: 200, z: 0, at: D + 12 * H, busy: false }), null); const one = b.tick({ x: 100, z: 0, at: D + 12 * H, busy: false }), two = b.tick({ x: 900, z: 0, at: 2 * D + 12 * H, busy: false }); assert.ok(one && two && one.script !== two.script);
});
test('every script and every deed the file names is there', () => {
  for (const s of [...FILE.missions.map((m: { talk?: { script: string } }) => m.talk?.script), ...FILE.deeds.flatMap((d: { talk?: string[] }) => d.talk)]) if (s) assert.ok(fs.existsSync(`content/dialogue/${s.slice(4)}.json`), s);
  for (const d of FILE.deeds) assert.ok(['officer', 'shop_wrecked', 'shop_robbed', 'hero', 'fire', 'crash'].includes(d.deed), d.deed);
});
test('the game hears of his deeds: an officer hit, a window broken, a cart robbed; and says so the next day', () => {
  const r = rig(), g = r.g as unknown as { emit(k: string, e: object): void }, said: string[] = []; r.g.loadNextDay(FILE, () => null); const cop = r.g.policeSys.addUnit('foot', r.g.policeSys.precinctAt(0, 0).id, 5, 0); (r.g as unknown as { registerCop(id: string): void }).registerCop(cop.id); r.g.on('notice', (e: { kind: string; do?: { script: string }[] }) => { if (e.kind === 'randomEvent') said.push(e.do![0].script); });
  g.emit('hit', { target: cop.id, shooter: r.g.suspect()!.id, damage: 10 }); g.emit('propBroken', { id: 'w', type: 'storefront_glass', by: r.g.suspect()!.id, at: [0, 0, 0] }); g.emit('notice', { kind: 'vendorRobbed', cents: 100 }); assert.deepEqual(r.g.city.deeds.map((d) => d.kind).sort(), ['officer', 'shop_robbed', 'shop_wrecked']);
  r.g.policeSys.units.clear(); r.g.policeSys.reports.length = 0; const c = r.g.clock.clock; c.day++; c.minutes = 12 * 60; r.step(4); assert.ok(said.length >= 1 && said[0].startsWith('dlg.amb_next_'), said.join());
});
