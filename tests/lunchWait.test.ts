/** M12 o1b: a stool at a counter is a wait one spends eating; who stands about is asked by the card, a little later than elsewhere. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MissionRuntime, type MissionDef, type MissionHost } from '../src/mission/MissionRuntime';
import { Places } from '../src/mission/places';
const rig = (text: string) => {
  const c = { date: '1974-07-15', minutes: 10 * 60, weather: 'clear' }, p = { x: 0, z: 0, lead: 'char.teddy_arce', inCar: false, interior: null }, q = { table: 'free' as 'free' | 'eats' | 'done' | null, asked: 0 };
  const def = { id: 'mission.t', title: 'T', number: 12, act: 2, start: { type: 'auto' }, objectives: [{ id: 'a', type: 'wait', until: '12:30', text }, { id: 'b', type: 'wait', seconds: 999 }] } as unknown as MissionDef;
  const host = { player: () => p, clock: () => c, state: () => ({ act: 2, flags: {}, missions: {}, relationships: {} }), objective() {}, notify() {}, discover() {}, addMoney() {}, missionEnd() {}, loadDialogue: async () => null, say: async () => {}, stage: () => () => {}, atTable: () => q.table, waitTo: (t: string) => { c.minutes = +t.slice(0, 2) * 60 + +t.slice(3); }, askWait: () => { q.asked++; return new Promise(() => {}); } } as unknown as MissionHost;
  const rt = new MissionRuntime(host, new Places([] as never, new Map(), new Map()), new Map([[def.id, def]]), [], new Map()); rt.begin(def); const run = (s: number) => { for (let t = 0; t < s; t += 0.1) rt.update(0.1); }; return { rt, q, c, run, cur: () => rt.active?.idx };
};
test('he eats: nobody asks, and with the plate empty it is half past twelve', () => { const r = rig("Take a stool, Mercy's. Wait for 12:30"); r.run(10); assert.equal(r.q.asked, 0, 'time to find his stool'); r.q.table = 'eats'; r.run(60); assert.deepEqual([r.q.asked, r.cur(), r.c.minutes], [0, 0, 600]); r.q.table = 'done'; r.run(1); assert.deepEqual([r.cur(), r.c.minutes, r.q.asked], [1, 750, 0]); });
test('he stands about: the card asks after a while, once', () => { const r = rig("Take a stool, Mercy's. Wait for 12:30"); r.run(40); assert.equal(r.q.asked, 1); });
test('any other wait asks at once; a door he watches is watched for a while first (M5)', () => { const r = rig('Use the desk to wait for 11 p.m.'); r.run(4); assert.equal(r.q.asked, 1); const w = rig("Watch Lisle's door, Fifth & 36th"); w.run(15); assert.equal(w.q.asked, 0); w.run(8); assert.equal(w.q.asked, 1); });
