/** A story job brings its weather, and no street encounter begins where the next story job is about to (M23 could not start for a mugging). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { MissionRuntime, type MissionDef, type MissionHost, type NarrativeState } from '../src/mission/MissionRuntime';

const read = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8')) as MissionDef;
const m23 = read('content/missions/shoebox.json'), m24 = read('content/missions/flip.json'), mugging = read('content/side/ev_mugging.json');
function runtime(lead: string) {
  const st: NarrativeState = { act: 3, flags: {}, missions: { 'mission.the_address': 'done' }, relationships: {} }, sky: string[] = [], at = { x: 0, z: 0 };
  const host = { state: () => st, clock: () => ({ minutes: 21 * 60 + 5, date: '1974-08-12' }), player: () => ({ ...at, lead, inCar: false, vehicleId: null, interior: null }),
    setWeather: (w: string) => { sky.push(w); }, notify() {}, objective() {}, say: async () => {}, choose: async () => '0', missionEnd() {}, addMoney() {}, loadDialogue: async () => null } as unknown as MissionHost;
  const m = new MissionRuntime(host, { resolve: () => ({ x: 0, z: 0 }) } as never, new Map([m23, m24, mugging].map((d) => [d.id, d])), [], new Map()); return { m, sky, at };
}
test('M23 begins in the rain, a job for any weather in the clear', () => {
  const a = runtime('char.delphine_moore'); a.m.begin(m23); assert.deepEqual(a.sky, ['rain']);
  const b = runtime('char.nick_varelas'); b.m.begin(m24); assert.deepEqual(b.sky, ['clear']);
});
test('a mugging does not begin on the corner where M23 waits for its lead', () => {
  const a = runtime('char.delphine_moore'); assert.equal(a.m.status(m23.id), 'available');
  assert.equal(a.m.beginTriggered(mugging.id, { x: 20, z: 0 }), false); assert.equal(a.m.active, null);
  assert.equal(a.m.beginTriggered(mugging.id, { x: 200, z: 0 }), true, 'three blocks on it does');
  assert.equal(runtime('char.teddy_arce').m.beginTriggered(mugging.id, { x: 20, z: 0 }), true, 'and it does for a lead who has no job there');
});
