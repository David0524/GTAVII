/** A scene on the street waits until the player has come up to somebody in it: no talking across an avenue. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MissionRuntime, type MissionDef, type MissionHost, type NarrativeState } from '../src/mission/MissionRuntime';
import { Places } from '../src/mission/places';

const def = { id: 'm', title: 'M', start: { type: 'auto' }, objectives: [{ id: 'g', type: 'wait', seconds: 1, text: 'w' }, { id: 'a', type: 'dialogue', script: 'dlg.x', text: 'Augie wants a word' }, { id: 'z', type: 'wait', seconds: 99, text: 'z' }] } as unknown as MissionDef;
function rig(o: { at?: { x: number; z: number } | null; inCar?: boolean; interior?: string | null }) {
  const p = { x: 0, z: 0, lead: 'char.teddy_arce', inCar: !!o.inCar, interior: o.interior ?? null }, st: NarrativeState = { act: 1, flags: {}, missions: {}, relationships: {} }, w = { at: o.at === undefined ? { x: 20, z: 0 } : o.at, said: 0, marks: [] as (string | undefined)[] };
  const host = { player: () => p, clock: () => ({ minutes: 1, date: '1974-06-24' }), state: () => st, objective: (h: { target?: { label?: string } } | null) => { if (h?.target) w.marks.push(h.target.label); }, notify() {}, discover() {}, addMoney() {}, missionEnd() {},
    loadDialogue: async () => ({ lines: [{ id: 'l1', speaker: 'char.augie', text: 'Hold on.' }] }), say: async () => { w.said++; }, stage: () => () => {}, staging: () => ({ mission: 'm', objective: 'a', people: [{ who: 'char.augie' }] }), stagedAt: () => (w.at ? { ...w.at, y: 0 } : null), nameOf: () => 'Augie' } as unknown as MissionHost;
  const rt = new MissionRuntime(host, new Places([] as never, new Map(), new Map()), new Map([['m', def]]), [], new Map()); rt.begin(def);
  return { p, w, run: async (s: number) => { for (let t = 0; t < s; t += 0.5) { rt.update(0.5); await new Promise((r) => setImmediate(r)); } } };
}
test('it waits, with the marker on him, and begins when the player is there', async () => {
  const r = rig({}); await r.run(20); assert.equal(r.w.said, 0); assert.deepEqual(r.w.marks, ['Augie']); r.p.x = 14; await r.run(2); assert.equal(r.w.said, 1);
});
test('from a car he need not get out; indoors nothing changes', async () => {
  const c = rig({ at: { x: 10, z: 0 }, inCar: true }); await c.run(4); assert.equal(c.w.said, 1); const f = rig({ at: { x: 10, z: 0 } }); await f.run(4); assert.equal(f.w.said, 0); const i = rig({ interior: 'hero' }); await i.run(4); assert.equal(i.w.said, 1);
});
test('never stuck: nobody to be seen, or no way to him, and it plays after a while; far away it waits', async () => {
  const n = rig({ at: null }); await n.run(8); assert.equal(n.w.said, 0); await n.run(10); assert.equal(n.w.said, 1);
  const b = rig({}); await b.run(70); assert.equal(b.w.said, 1); const f = rig({ at: { x: 200, z: 0 } }); await f.run(200); assert.equal(f.w.said, 0);
});

test('the right building but the wrong floor: up first, with the marker on them', async () => {
  const d2 = { ...def, objectives: [def.objectives[0], { ...def.objectives[1], marker: 'interior.loft' }, def.objectives[2]] } as unknown as MissionDef, p = { x: 0, y: 0, z: 0, lead: 'char.teddy_arce', inCar: false, interior: 'hero', where: { ids: ['interior.loft', 'interior.loft', 'hall'], units: [] } }, hud: string[] = []; let said = 0;
  const host = { player: () => p, clock: () => ({ minutes: 1, date: '1974-06-24' }), state: () => ({ act: 1, flags: {}, missions: {}, relationships: {} }), objective: (h: { text: string } | null) => { if (h) hud.push(h.text); }, notify() {}, discover() {}, addMoney() {}, missionEnd() {}, switchLead: async () => true, room: () => ({ x: 0, z: 0, exact: true }),
    loadDialogue: async () => ({ lines: [{ id: 'l1', speaker: 'char.sam', text: 'Arce.' }] }), say: async () => { said++; }, stage: () => () => {}, staging: () => ({ mission: 'm', objective: 'a', people: [{ who: 'char.sam' }] }), stagedAt: () => ({ x: 4, y: 30.6, z: 0 }) } as unknown as MissionHost;
  const rt = new MissionRuntime(host, new Places([] as never, new Map(), new Map()), new Map([['m', d2]]), [{ id: 'interior.loft', address: 'x', name: 'Feld Frocks' }], new Map()); rt.begin(d2);
  const run = async (s: number) => { for (let t = 0; t < s; t += 0.5) { rt.update(0.5); await new Promise((r) => setImmediate(r)); } };
  await run(60); assert.equal(said, 0, 'in the street hall'); assert.equal(hud.at(-1), 'Go up to Feld Frocks'); p.y = 30.6; await run(2); assert.equal(said, 1);
});
