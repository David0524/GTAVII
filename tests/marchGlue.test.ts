/** The march of M28 follows the story's steps. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createMarchGlue, type MarchWish } from '../src/engine/marchGlue';

const rig = () => {
  const log: string[] = []; let on = false, front = 0, odessa: { x: number; z: number } | null = { x: 0, z: 0 }; const pl = { x: 0, z: 0 };
  const g = createMarchGlue({ sim: () => ({ begin: (o) => { log.push(`begin ${o.route.map((q) => Math.round(q.z)).join(' ')}`); on = true; front = o.route[0].z; return 40; }, view: () => ({ front: { x: 0, z: front } }), lead: (_x, z) => { log.push(`lead ${z}`); front = z; }, walk: (v) => { log.push(`walk ${v}`); }, gather: (_x, z, r) => { log.push(`gather ${z} ${r}`); }, end: () => { log.push('end'); on = false; }, get running() { return on; } }),
    place: (r) => ({ x: 0, z: Number(r) }), who: () => odessa, player: () => pl });
  return { g, log, pl, at: (z: number) => { front = z; }, move: (z: number | null) => { odessa = z === null ? null : { x: 0, z }; } };
};
const route = ['0', '-80', '-160'], lead: MarchWish = { route, lead: 'char.odessa_pruitt' };

test('it begins once, follows her, stands with her in the fight, and is gone in the step that has none', () => {
  const r = rig(); r.g.update(0.1, 'o2', lead); r.move(-30); r.g.update(0.1, 'o2', lead); r.g.update(0.1, 'o2b', lead); r.g.update(0.1, 'o3', null); r.g.update(0.1, 'o3', null);
  assert.deepEqual(r.log, ['begin 0 -80 -160', 'lead 0', 'lead -30', 'lead -30', 'end']);
});
test('it comes to where he stands, walks by, and gathers round her once', () => {
  const r = rig(), walk = { route, walk: 1.2, ahead: 26 }, end = { route, gather: 'char.odessa_pruitt', r: 11 }; r.move(-160); r.pl.z = -80; r.g.update(0.1, 'o5b', walk); assert.equal(Math.round(r.g.distance()), 26);
  r.at(-150); r.g.update(0.1, 'o6', walk); r.g.update(0.1, 'o7', end); r.g.update(0.1, 'o7', end); r.g.update(0.1, '', null); assert.equal(r.g.distance(), Infinity);
  assert.deepEqual(r.log, ['begin -54 -80 -160', 'walk 1.2', 'walk 1.2', 'gather -160 11', 'end']);
});
test('he runs ahead: it is there before him; and whatever is still a street away is brought to her', () => {
  const r = rig(), go = { route, walk: 1.2, ahead: 26, meet: true }; r.pl.z = -80; r.g.update(0.1, 'o6', go); r.at(-80); r.pl.z = -100; r.g.update(0.1, 'o6', go); assert.ok(!r.log.some((q) => q.startsWith('lead')), 'beside it: it walks on');  r.pl.z = -115; r.g.update(0.1, 'o6', go); assert.deepEqual(r.log.slice(-2), ['lead -148', 'walk 0']);
  const q = rig(); q.move(-160); q.pl.z = -80; q.g.update(0.1, 'o5b', { route, walk: 1.2, ahead: 26 }); q.g.update(0.1, 'o7', { route, gather: 'char.odessa_pruitt' }); assert.deepEqual(q.log.slice(-3), ['end', 'begin -146 -160', 'gather -160 12']);
});
test('continued in the square: they come the last steps only; she not there yet: they wait', () => {
  const r = rig(), end = { route, gather: 'char.odessa_pruitt' }; r.move(null); r.g.update(0.1, 'o7', end); assert.deepEqual(r.log, ['begin -146 -160']); r.move(-160); r.g.update(0.1, 'o7', end); assert.equal(r.log.at(-1), 'gather -160 12');
});
test('the job has it from the walk with Mrs. Pruitt to the square', () => {
  const d = JSON.parse(fs.readFileSync('content/missions/the_march.json', 'utf8')) as { objectives: { id: string; march?: MarchWish }[] }, m = (id: string) => d.objectives.find((o) => o.id === id)!.march;
  assert.equal(m('o2')!.lead, 'char.odessa_pruitt'); assert.ok(m('o2b')!.lead); assert.ok(m('o5b')!.walk! > 0.8); assert.ok(m('o7')!.gather); assert.equal(m('o4'), undefined);
});

test('who carries what: a sign over its bearer, the banner between the two in front, the sheet between two behind them', async () => {
  const { held, BOARDS } = await import('../src/engine/marchSigns'); const b = (x: number, carry?: string) => ({ x, y: 0, z: 0, yaw: 0, carry });
  const h = held([b(-1.5, 'march.banner'), b(1.5, 'march.banner'), b(4, 'march.hollis'), b(6), b(8, 'nothing.such')], [b(-1), b(1)]); assert.deepEqual(h.map((q) => q.board.id), ['march.hollis', 'march.banner', 'march.sheet']);
  assert.deepEqual([h[1].x, h[0].x], [0, 4]); assert.ok(h[0].y > 2 && h[0].z < 0, 'before and above him'); assert.equal(new Set(BOARDS.map((q) => q.id)).size, BOARDS.length);
});

test('the player is still somebody else, streets away: it waits until he stands where he is to see it (M28 run 3)', () => {
  const r = rig(), walk = { route, walk: 1.2, ahead: 26 }; r.pl.x = 300; r.pl.z = -160; r.g.update(0.1, 'o5', walk); assert.deepEqual(r.log, []); r.pl.x = 12; r.pl.z = -80; r.g.update(0.1, 'o5', walk); assert.equal(r.log[0], 'begin -54 -80 -160');
});

test('he went so far that they were taken away: it forms up anew', () => {
  let n = 40; const log: string[] = [], g = createMarchGlue({ sim: () => ({ begin: () => { log.push('begin'); n = 40; return 40; }, lead: () => {}, walk: () => {}, gather: () => { log.push('gather'); }, end: () => { log.push('end'); }, running: true, get size() { return n; }, view: () => ({ front: { x: 0, z: -150 } }) }), place: (r) => ({ x: 0, z: Number(r) }), who: () => ({ x: 0, z: -160 }), player: () => ({ x: 0, z: -150 }) });
  g.update(0.1, 'o6', { route, walk: 1 }); n = 0; g.update(0.1, 'o7', { route, gather: 'char.odessa_pruitt' }); assert.deepEqual(log, ['begin', 'end', 'begin', 'gather']);
});

test('she stands somewhere else than the step said at first: they come round her, not round an empty spot (M28 runs 2 to 5)', () => {
  const r = rig(), end = { route, gather: 'char.odessa_pruitt' }; r.move(-160); r.g.update(0.1, 'o7', end); r.move(-190); r.g.update(0.1, 'o7', end); r.g.update(0.1, 'o7', end); assert.deepEqual(r.log.slice(-2), ['gather -160 12', 'gather -190 12']);
});

test('the fight is lost: they close round her till the card is up, then they are gone; a step without a march ends it at once', () => {
  const r = rig(); r.move(-30); r.g.update(0.1, 'o2b', lead); r.g.update(0.1, '', null); assert.equal(r.log.at(-1), 'gather -30 8'); r.g.update(4, '', null); assert.equal(r.log.at(-1), 'gather -30 8'); r.g.update(5, '', null); assert.equal(r.log.at(-1), 'end');
  const q = rig(); q.g.update(0.1, 'o2b', lead); q.g.update(0.1, 'o3', null); assert.equal(q.log.at(-1), 'end');
  const t = rig(); t.move(-30); t.g.update(0.1, 'o2b', lead); t.g.update(0.1, '', null); t.g.update(0.1, 'o2b', lead); assert.deepEqual(t.log.slice(-3), ['end', 'begin 0 -80 -160', 'lead -30'], 'Retry: a column again');
});

test('on the way to her: they walk until they are with her, come together round her before he is there, and stay so when the talk begins (M28 o6, o7)', () => {
  const r = rig(), on = { route, walk: 1.2, ahead: 26, gather: 'char.odessa_pruitt' }; r.pl.z = -80; r.move(-160); r.g.update(0.1, 'o6', on); assert.match(r.log.at(-1)!, /^walk/, 'she is a street away: not yet'); r.at(-150); r.g.update(0.1, 'o6', on); assert.match(r.log.at(-1)!, /^gather -160/);
  const n = r.log.length; r.g.update(0.1, 'o7', { route, gather: 'char.odessa_pruitt' }); assert.equal(r.log.length, n); r.at(-60); r.g.update(0.1, 'o7', { route, gather: 'char.odessa_pruitt' }); assert.match(r.log.slice(n).join(' '), /end begin/, 'left behind on the way: brought there');
});
