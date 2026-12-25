// the four faults the check was written after: npx tsx --test tests/stageCheck.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { judge } = createRequire(import.meta.url)('../tools/gameplay/stageCheck.cjs') as { judge(q: object): string[] };

const p = (who: string, x: number, z: number, y = 0, tall = 1.6) => ({ who, x, y, z, tall }), base = { slots: [], indoors: true, room: { lead: 'a', speaker: 'a' }, wall: false };
test('all well: across a table, over the lead\'s shoulder', () => {
  const lead = p('del', 0, 0), tina = p('tina', 0, 2, 0, 1.2); assert.deepEqual(judge({ ...base, lead, speaker: tina, lens: { x: 0.5, y: 1.7, z: -0.8 }, people: [lead, tina, p('lonnie', 2, 2)] }), []);
});
test('Lonnie before Tina at her own table (M11)', () => {
  const lead = p('del', 0, 0), tina = p('tina', 0, 2.5, 0, 1.2), f = judge({ ...base, lead, speaker: tina, lens: { x: 0.5, y: 1.7, z: -0.8 }, people: [lead, tina, p('lonnie', 0.1, 1.6)] }); assert.deepEqual(f, ['lonnie stands before tina']);
});
test('behind the bar: she, and he, but not who keeps it (M8, M11)', () => {
  const slots = [{ role: 'bartender_rita', x: 0, y: 0, z: 0, yaw: Math.PI / 2 }], rita = p('rita', 0, 0), lens = { x: 3, y: 1.7, z: -3 };
  assert.deepEqual(judge({ ...base, slots, lead: p('del', -0.1, 1.6), speaker: rita, lens, people: [rita] }), ['del is behind the counter (bartender_rita\'s side)']);
  assert.deepEqual(judge({ ...base, slots, lead: p('del', 1.2, 0.4, 0.3), speaker: rita, lens, people: [rita] }), [], 'on a stool');
  assert.equal(judge({ ...base, slots, lead: p('del', 1.2, 0.4), speaker: p('brannock', -0.6, -1.3), lens, people: [] }).length, 1);
});
test('dinner from the fire stairs, and a scene on another floor (M7)', () => {
  const ma = p('carmen', 10, 0); assert.match(judge({ ...base, lead: p('teddy', 0, 0), speaker: ma, lens: { x: -1, y: 1.7, z: 0 }, people: [ma], wall: true, room: { lead: 'fire_stair3', speaker: 'carmen' } })[0], /solid between them \(fire_stair3 \/ carmen\)/);
  assert.match(judge({ ...base, lead: p('teddy', 0, 0), speaker: p('carmen', 2, 0, 9), lens: { x: -1, y: 1.7, z: 0 }, people: [] })[0], /another floor/); assert.deepEqual(judge({ ...base, lead: p('t', 0, 0), speaker: null, people: [], lens: {} }), ['the speaker is nowhere']);
});
