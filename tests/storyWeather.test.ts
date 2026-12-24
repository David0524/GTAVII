/** A story job brings its weather: after New Game nothing ever changed it. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { MissionRuntime, type MissionDef, type MissionHost, type NarrativeState } from '../src/mission/MissionRuntime';

const read = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8')) as MissionDef;
const m23 = read('content/missions/shoebox.json'), m24 = read('content/missions/flip.json');
function runtime(lead: string) {
  const st: NarrativeState = { act: 3, flags: {}, missions: { 'mission.the_address': 'done' }, relationships: {} }, sky: string[] = [], at = { x: 0, z: 0 };
  const host = { state: () => st, clock: () => ({ minutes: 21 * 60 + 5, date: '1974-08-12' }), player: () => ({ ...at, lead, inCar: false, vehicleId: null, interior: null }),
    setWeather: (w: string) => { sky.push(w); }, notify() {}, objective() {}, say: async () => {}, choose: async () => '0', missionEnd() {}, addMoney() {}, loadDialogue: async () => null } as unknown as MissionHost;
  const m = new MissionRuntime(host, { resolve: () => ({ x: 0, z: 0 }) } as never, new Map([m23, m24].map((d) => [d.id, d])), [], new Map()); return { m, sky, at };
}
test('M23 begins in the rain, a job for any weather in the clear', () => {
  const a = runtime('char.delphine_moore'); a.m.begin(m23); assert.deepEqual(a.sky, ['rain']);
  const b = runtime('char.nick_varelas'); b.m.begin(m24); assert.deepEqual(b.sky, ['clear']);
});
