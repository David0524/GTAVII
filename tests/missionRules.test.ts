/** Waits, refused spawns, timers and the skip after repeated fails. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Places } from '../src/mission/places';
import { MissionRuntime, SKIP_AFTER, type MissionDef, type MissionHost, type NarrativeState, type Objective } from '../src/mission/MissionRuntime';

const read = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8'));
const places = new Places(read('public/data/streets.json'), new Map(), new Map());
const HERE = 'Broadway & W 34th St', at = places.resolve(HERE)!;

function rig(objectives: Partial<Objective>[], extra: Partial<MissionDef> = {}, hooks: Partial<MissionHost> = {}) {
  const def = { id: 'mission.t', title: 'T', start: { type: 'talk', at: HERE }, objectives, ...extra } as MissionDef;
  const p = { x: at.x, z: at.z, lead: 'l', inCar: false, interior: null }, st: NarrativeState = { act: 1, flags: {}, missions: {}, relationships: {} };
  const hud: string[] = [], ends: { result: string; reason?: string; canSkip?: boolean }[] = [];
  const host: MissionHost = { player: () => p, clock: () => ({ minutes: 720, date: '1974-06-21' }), state: () => st, loadDialogue: () => new Promise(() => {}), say: async () => {}, choose: async () => '0',
    objective: (o) => { if (o) hud.push(o.text); }, notify: () => {}, discover: () => {}, missionEnd: (e) => ends.push(e), addMoney: () => {}, ...hooks };
  const rt = new MissionRuntime(host, places, new Map([[def.id, def]]), [], new Map());
  return { rt, def, p, hud, ends, run: (s: number) => { for (let t = 0; t < s; t += 0.5) rt.update(0.5); }, cur: () => rt.active?.def.objectives[rt.active.idx]?.id ?? null };
}
const END = { id: 'end', type: 'goto', to: 'W 23rd St & 7th Ave' };

test('a wait lasts its seconds, shows what is left, and stands still while the player is away', () => {
  const r = rig([{ id: 'w', type: 'wait', seconds: 20, text: 'Mind the door' }, END]); r.rt.begin(r.def);
  r.run(10); assert.equal(r.cur(), 'w'); assert.deepEqual([...new Set(r.hud)], ['Mind the door', 'Mind the door · 20 s', 'Mind the door · 15 s', 'Mind the door · 10 s']);
  r.p.x += 200; r.run(60); assert.equal(r.cur(), 'w'); assert.equal(r.hud.at(-1), 'Go back and stay close');
  r.p.x -= 200; r.run(8); assert.equal(r.cur(), 'w', 'the time away did not count'); r.run(3); assert.equal(r.cur(), 'end');
});

test('a refused squad is tried at other spots; if none ever comes the job fails, it is never won', () => {
  const asked: string[] = []; let ok = false; const warn = console.warn, said: string[] = []; console.warn = (m) => said.push(m);
  try {
    const hooks: Partial<MissionHost> = { combatBegin: (_o, w) => { asked.push(`${w!.x.toFixed(0)},${w!.z.toFixed(0)}`); return ok; }, combatState: () => ({ done: false, failed: null }) };
    const r = rig([{ id: 'c', type: 'combat', to: HERE }, END], {}, hooks); r.rt.begin(r.def); r.run(20);
    assert.ok(new Set(asked).size >= 5, asked.join(' ')); assert.deepEqual(r.ends.map((e) => [e.result, e.reason]), [['failed', 'They never showed']]);
    assert.ok(said.some((s) => /squad could not be placed/.test(s)));
    const q = rig([{ id: 'c', type: 'combat', to: HERE }, END], {}, hooks); q.rt.begin(q.def); q.run(5); ok = true; q.run(30);
    assert.equal(q.cur(), 'c', 'it came on a later try: the fight is on'); assert.equal(q.ends.length, 0);
  } finally { console.warn = warn; }
});

test('timer: seconds from the start of its objective, or of the mission', () => {
  const o = [{ id: 'a', type: 'goto', to: 'W 23rd St & 7th Ave' }, { ...END, to: 'W 42nd St & 8th Ave' }];
  const r = rig(o, { fail: [{ type: 'timer', objective: 'end', seconds: 10 }] }); r.rt.begin(r.def); r.run(60); assert.equal(r.cur(), 'a');
  const w = places.resolve('W 23rd St & 7th Ave')!; r.p.x = w.x; r.p.z = w.z; r.run(5); assert.equal(r.cur(), 'end'); r.run(8);
  assert.deepEqual(r.ends.map((e) => e.reason), ['timeout']);
  const m = rig(o, { fail: [{ type: 'timer', seconds: 10 }] }); m.rt.begin(m.def); m.run(12); assert.equal(m.ends.length, 1);
});

test('three fails in a row at one objective offer a skip past it; two, or a pass between, do not', () => {
  const r = rig([{ id: 'a', type: 'goto', to: 'W 23rd St & 7th Ave' }, END], { checkpoints: ['a'] }); r.rt.begin(r.def);
  for (let n = 1; n <= SKIP_AFTER; n++) { assert.equal(r.rt.canSkip, false); r.rt.fail('Wasted'); assert.equal(!!r.ends.at(-1)!.canSkip, n === SKIP_AFTER, `fail ${n}`); if (n < SKIP_AFTER) assert.ok(r.rt.retry()); }
  assert.ok(r.rt.canSkip); assert.ok(r.rt.skip()); assert.equal(r.cur(), 'end'); assert.equal(r.rt.canSkip, false); assert.equal(r.rt.skip(), false);
  r.rt.fail('Wasted'); assert.ok(!r.ends.at(-1)!.canSkip, 'the count starts again at the next objective');
  const last = rig([{ id: 'only', type: 'goto', to: 'W 23rd St & 7th Ave' }]); last.rt.begin(last.def);
  for (let n = 0; n < SKIP_AFTER; n++) { last.rt.fail('x'); if (n < SKIP_AFTER - 1) last.rt.retry(); }
  assert.ok(last.rt.skip()); assert.equal(last.ends.at(-1)!.result, 'passed', 'skipping the last objective finishes the job');
});
