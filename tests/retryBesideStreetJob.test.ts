/** The Failed card is up and a small street job begins by itself: Retry has to take the player back to the job he failed, not do nothing (M23, twice). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { MissionRuntime, type MissionDef, type MissionHost, type NarrativeState } from '../src/mission/MissionRuntime';
const read = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8')) as MissionDef, m23 = read('content/missions/shoebox.json'), purse = read('content/side/purse_snatch.json');
function failed() {
  const st: NarrativeState = { act: 3, flags: {}, missions: {}, relationships: {} };
  const host = { state: () => st, clock: () => ({ minutes: 1300, date: '1974-08-12' }), player: () => ({ x: 0, z: 0, lead: 'char.delphine_moore', inCar: false, vehicleId: null, interior: null }), notify() {}, objective() {}, say: async () => {}, choose: async () => '0', missionEnd() {}, addMoney() {}, loadDialogue: () => new Promise(() => {}) } as unknown as MissionHost;
  const m = new MissionRuntime(host, { resolve: () => ({ x: 0, z: 0 }) } as never, new Map([m23, purse].map((d) => [d.id, d])), [], new Map());
  m.begin(m23, m23.objectives.findIndex((o) => o.id === 'o6')); m.fail('They caught up with you'); assert.equal(m.active, null); return { m, st };
}
test('Retry with a street job begun meanwhile', () => {
  const { m, st } = failed(); assert.equal(m.beginTriggered(purse.id, { x: 5, z: 5 }), false, 'nothing begins by itself behind the card'); m.begin(purse, 0); assert.equal(m.active!.def.id, purse.id);
  assert.equal(m.retry(), true); assert.equal(m.active!.def.id, m23.id); assert.equal(m.current()?.id, 'o5', 'its last checkpoint'); assert.notEqual(st.missions[purse.id], 'active');
});
test('Retry with nothing else on is as before', () => { const { m } = failed(); assert.equal(m.retry(), true); assert.equal(m.current()?.id, 'o5'); });
