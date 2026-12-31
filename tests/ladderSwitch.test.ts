import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MissionRuntime, type MissionDef, type MissionHost } from '../src/mission/MissionRuntime';
import { Places } from '../src/mission/places';

test('M19: standing in the shaft is not enough, the step ends with the switch', async () => {
  const def = { id: 'm', title: 'M', number: 19, start: { type: 'talk' }, objectives: [{ id: 'a', type: 'enter_interior', marker: 'interior.shaft', use: { marker: 'main', label: 'Throw the switch' }, onComplete: { setFlags: ['flag.on'] } }, { id: 'b', type: 'wait', seconds: 90 }] } as unknown as MissionDef;
  const st = { act: 2, flags: {} as Record<string, unknown>, missions: {}, relationships: {} };
  const host = { player: () => ({ x: 0, y: 0, z: 0, lead: 'a', inCar: false, interior: 'interior.shaft' }), clock: () => ({ minutes: 1, date: '1974-07-29' }), state: () => st, objective() {}, notify() {}, discover() {}, addMoney() {}, missionEnd() {} } as unknown as MissionHost;
  const rt = new MissionRuntime(host, new Places([] as never, new Map(), new Map()), new Map([['m', def]]), [], new Map()), run = async () => { for (let i = 0; i < 6; i++) { rt.update(0.5); await new Promise((r) => setImmediate(r)); } };
  rt.useDone(); rt.begin(def); await run(); assert.equal(rt.active?.idx, 0); assert.equal(rt.useWanted?.marker, 'main'); assert.ok(!st.flags['flag.on']);
  rt.useDone(); await run(); assert.equal(rt.active?.idx, 1); assert.ok(st.flags['flag.on']); assert.equal(rt.useWanted, null); rt.useDone(); assert.ok(!rt.active?.used);
});

test('the dead shaft of the Corwin is three climbs, with a rest on the ledge and on the car: at each a step takes one to the next (M19)', async () => {
  const { room } = await import('../tools/gameplay/walkRoom'), { Ladders } = await import('../src/engine/Ladders'), m = (room('interior.corwin_lobby') as unknown as { traversal: { kind: string; a: number[]; n: number[] }[] }).traversal.filter((t) => t.kind === 'ladder').sort((a, b) => a.a[1] - b.a[1]);
  const P = { x: m[0].a[0] + 0.5, y: m[0].a[1], z: m[0].a[2], heading: 0 }, L = new Ladders({ marks: () => m as never, player: () => P, place: (x, y, z, h) => { Object.assign(P, { x, y, z, heading: h }); } }); assert.equal(m.length, 3);
  for (const [k, t] of m.entries()) { for (let s = 0; s < 12 && L.prompt() !== 'Climb up'; s++) { P.x += (t.a[0] - P.x) * 0.12; P.z += (t.a[2] - P.z) * 0.12; } assert.equal(L.prompt(), 'Climb up', `ladder ${k + 1}`); assert.ok(L.use()); for (let n = 0; L.climbing && n < 9000; n++) L.update(1 / 60, 1); }
  assert.ok(P.y > 19, `${P.y}`);
});
