/** The march of M28 follows the story's steps. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createMarchGlue, type MarchWish } from '../src/engine/marchGlue';

const rig = () => {
  const log: string[] = []; let on = false, odessa: { x: number; z: number } | null = { x: 0, z: 0 };
  const g = createMarchGlue({ sim: () => ({ begin: (o) => { log.push(`begin ${o.route.map((q) => Math.round(q.z)).join(' ')}`); on = true; return 40; }, lead: (_x, z) => { log.push(`lead ${z}`); }, walk: (v) => { log.push(`walk ${v}`); }, gather: (_x, z, r) => { log.push(`gather ${z} ${r}`); }, end: () => { log.push('end'); on = false; }, get running() { return on; } }),
    place: (r) => ({ x: 0, z: Number(r) }), who: () => odessa });
  return { g, log, move: (z: number | null) => { odessa = z === null ? null : { x: 0, z }; } };
};
const route = ['0', '-80', '-160'], lead: MarchWish = { route, lead: 'char.odessa_pruitt' };

test('it begins once, follows her, stands with her in the fight, and is gone in the step that has none', () => {
  const r = rig(); r.g.update(0.1, 'o2', lead); r.move(-30); r.g.update(0.1, 'o2', lead); r.g.update(0.1, 'o2b', lead); r.g.update(0.1, 'o3', null); r.g.update(0.1, 'o3', null);
  assert.deepEqual(r.log, ['begin 0 -80 -160', 'lead 0', 'lead -30', 'lead -30', 'end']);
});
test('it walks by on its own, and gathers round her once', () => {
  const r = rig(), walk = { route, walk: 1.2 }, end = { route, gather: 'char.odessa_pruitt', r: 11 }; r.move(-160); r.g.update(0.1, 'o5b', walk); r.g.update(0.1, 'o6', walk); r.g.update(0.1, 'o7', end); r.g.update(0.1, 'o7', end); r.g.update(0.1, '', null);
  assert.deepEqual(r.log, ['begin 0 -80 -160', 'walk 1.2', 'walk 1.2', 'gather -160 11', 'end']);
});
test('continued in the square: they come the last steps only; she not there yet: they wait', () => {
  const r = rig(), end = { route, gather: 'char.odessa_pruitt' }; r.move(null); r.g.update(0.1, 'o7', end); assert.deepEqual(r.log, ['begin -146 -160']); r.move(-160); r.g.update(0.1, 'o7', end); assert.equal(r.log.at(-1), 'gather -160 12');
});
test('the job has it from the walk with Mrs. Pruitt to the square', () => {
  const d = JSON.parse(fs.readFileSync('content/missions/the_march.json', 'utf8')) as { objectives: { id: string; march?: MarchWish }[] }, m = (id: string) => d.objectives.find((o) => o.id === id)!.march;
  assert.equal(m('o2')!.lead, 'char.odessa_pruitt'); assert.ok(m('o2b')!.lead); assert.ok(m('o5b')!.walk! > 0.8); assert.ok(m('o7')!.gather); assert.equal(m('o4'), undefined);
});
