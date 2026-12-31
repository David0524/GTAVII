import { test } from 'node:test';
import assert from 'node:assert/strict';
import { along, ladderAt, ladderRuns, wayLength, type LadderMark } from '../src/engine/ladderRuns';
import { MissionRuntime, type MissionDef, type MissionHost } from '../src/mission/MissionRuntime';
import { Places } from '../src/mission/places';

/** as interiors marks the Corwin's shaft: three ladders on one wall, the hatch beside the top */
const marks: LadderMark[] = [
  { kind: 'hatch', a: [0.1, 20, -0.6], b: [-0.6, 18, -0.6], n: [-1, 0] }, { kind: 'ladder', a: [0.16, 6.6, 0], b: [0.16, 20, 0], n: [1, 0] },
  { kind: 'ladder', a: [0.16, 4.5, 0], b: [0.9, 6.6, -0.6], n: [1, 0] }, { kind: 'ladder', a: [0.16, -2.8, 0], b: [0.16, 4.5, 0], n: [1, 0] }, { kind: 'ledge', a: [9, 30, 9], b: [12, 30, 9] }];

test('three marks up one wall are one ladder, off through the hatch onto the floor beyond', () => {
  const runs = ladderRuns(marks); assert.equal(runs.length, 1); const [{ pts, yaw }] = runs, L = wayLength(pts);
  assert.deepEqual(along(pts, 0).map((v) => +v.toFixed(2)), [0.52, -2.8, 0]); assert.equal(along(pts, 10)[1].toFixed(2), '7.20'); assert.deepEqual(along(pts, L), [-0.6, 18, -0.6]);
  assert.ok(Math.abs(-Math.sin(yaw) + 1) < 1e-6, 'he faces the wall'); assert.ok(L < 28);
  assert.ok(ladderAt(runs, { x: 0.7, y: -2.75, z: 0.3 })); assert.equal(ladderAt(runs, { x: 0.7, y: 3, z: 0.3 }), null); assert.equal(ladderAt(runs, { x: 2, y: -2.8, z: 0 }), null);
});

test('M19: standing in the shaft is not enough, the step ends with the switch', async () => {
  const def = { id: 'm', title: 'M', number: 19, start: { type: 'talk' }, objectives: [{ id: 'a', type: 'enter_interior', marker: 'interior.shaft', use: { marker: 'main', label: 'Throw the switch' }, onComplete: { setFlags: ['flag.on'] } }, { id: 'b', type: 'wait', seconds: 90 }] } as unknown as MissionDef;
  const st = { act: 2, flags: {} as Record<string, unknown>, missions: {}, relationships: {} };
  const host = { player: () => ({ x: 0, y: 0, z: 0, lead: 'a', inCar: false, interior: 'interior.shaft' }), clock: () => ({ minutes: 1, date: '1974-07-29' }), state: () => st, objective() {}, notify() {}, discover() {}, addMoney() {}, missionEnd() {} } as unknown as MissionHost;
  const rt = new MissionRuntime(host, new Places([] as never, new Map(), new Map()), new Map([['m', def]]), [], new Map()), run = async () => { for (let i = 0; i < 6; i++) { rt.update(0.5); await new Promise((r) => setImmediate(r)); } };
  rt.useDone(); rt.begin(def); await run(); assert.equal(rt.active?.idx, 0); assert.equal(rt.useWanted?.marker, 'main'); assert.ok(!st.flags['flag.on']);
  rt.useDone(); await run(); assert.equal(rt.active?.idx, 1); assert.ok(st.flags['flag.on']); assert.equal(rt.useWanted, null); rt.useDone(); assert.ok(!rt.active?.used);
});

test('a fire escape\'s ladder that hangs over the sidewalk is climbed from it, one too high is not (M8)', () => {
  const m: LadderMark[] = [{ kind: 'drop_ladder', a: [0, 2.55, -1.6], b: [0, 4.7, -1.05], n: [0, -1] }], [r] = ladderRuns(m, () => 0); assert.ok(r); assert.equal(r.pts[0][1], 0); assert.ok(r.pts[0][2] < -1.6, 'before the rungs'); assert.deepEqual(r.pts[2], [0, 4.7, -1.05]); assert.ok(ladderAt([r], { x: 0.4, y: 0, z: -2.2 }));
  assert.equal(ladderRuns(m, () => -2).length, 0); assert.equal(ladderRuns(m).length, 0);
});
