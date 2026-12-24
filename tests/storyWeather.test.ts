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
import { goInto } from '../src/mission/MissionRuntime';
test('"Go into …" fits the HUD for every room, and says nothing meant for the writers', () => {
  for (const i of (JSON.parse(fs.readFileSync('content/interiors.json', 'utf8')).interiors as { name?: string }[])) { const t = goInto(i.name); assert.ok(t.length <= 40, t); assert.doesNotMatch(t, /invented|\(/); }
  assert.equal(goInto('Grand Central: the whispering arches'), 'Go into the whispering arches'); assert.equal(goInto('Eighth Avenue Teletrack (OTB parlor, invented)'), 'Go into Eighth Avenue Teletrack');
});
test('M24 o1b and M23 o1 are not done in the hall in front of the room', () => {
  for (const [f, id, hall, room] of [['flip', 'o1b', 'interior.grand_central_concourse', 'interior.gc_whispering_gallery'], ['shoebox', 'o1', 'interior.arden_lobby', 'interior.arden_back_stairs']]) {
    const d = read(`content/missions/${f}.json`), i = d.objectives.findIndex((o) => o.id === id);
    for (const [ids, done] of [[[hall, hall, 'c'], false], [[hall, room, 'c'], true]] as [string[], boolean][]) {
      const host = { state: () => ({ act: 3, flags: {}, missions: {}, relationships: {} }), clock: () => ({ minutes: 800, date: '1974-08-14' }), player: () => ({ x: 0, z: 0, y: 0, lead: d.playAs, inCar: false, vehicleId: null, interior: hall, where: { ids, units: [hall, room] } }), notify() {}, objective() {}, say: async () => {}, choose: async () => '0', missionEnd() {}, addMoney() {}, loadDialogue: () => new Promise(() => {}) } as unknown as MissionHost;
      const m = new MissionRuntime(host, { resolve: () => ({ x: 0, z: 0 }) } as never, new Map([[d.id, d]]), [hall, room].map((q) => ({ id: q, address: 'x' })), new Map()); m.begin(d, i); m.update(0.5); m.update(0.5);
      assert.equal(m.active!.idx > i, done, `${d.id} ${id} in ${ids[1]}`);
    }
  }
});
