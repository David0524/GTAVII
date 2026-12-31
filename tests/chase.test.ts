/** Chases, tails, escapes and races: the plan from content's words, how each ends, and the runner with someone in it. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { judgeChase, planChase, refuge, roofWay, type AgentSpec, type AgentState } from '../src/mission/chase';
import { Places, type PlaceRec } from '../src/mission/places';
import { MissionRuntime, type MissionDef, type MissionHost, type NarrativeState } from '../src/mission/MissionRuntime';
import { createMissionAgents, simClass } from '../src/engine/MissionAgents';
import { VEHICLE_CLASSES } from '../src/shared/traffic';

const read = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8'));
const recs = new Map((read('content/places.json').places as PlaceRec[]).map((p) => [p.id, p]));
const places = new Places(read('public/data/streets.json'), recs, new Map(read('public/data/world.json').heroes.map((h: { id: string }) => [h.id, h])));
const at = (r?: string) => (r ? places.resolve(r) : null), O = { x: 0, z: 0 };
const st = (o: Partial<AgentState>): AgentState => ({ x: 0, z: 0, distance: 20, visible: true, unseenS: 0, closeS: 0, notice: 0, state: 'x', ...o });
const plan = (o: object, after: { x: number; z: number } | null = null, minds = false) => planChase(o as never, O, (r) => (r === 'E' ? { x: 100, z: 0 } : null), after, minds)!;

test('content\'s words become a man on the street', () => {
  const c = plan({ type: 'chase', target: 'npc.fare_runner', midCheckpoint: { at: 'E' } }); assert.deepEqual([c.kind, c.spec.role, c.spec.body, c.spec.x, c.spec.route], ['catch', 'quarry', 'foot', 12, [{ x: 100, z: 0 }]]);
  const t = plan({ type: 'follow', target: 'char.lisle' }, { x: 0, z: 200 }, true); assert.deepEqual([t.kind, t.spec.role, t.spec.z, t.spec.noticeM, t.dest], ['tail', 'tail', 18, 9, { x: 0, z: 200 }]); assert.equal(plan({ type: 'follow', target: 'char.dwayne' }).spec.noticeM, 0);
  const s = plan({ type: 'evade', from: ['char.gage'], safeZones: ['E'] }, { x: 100, z: 0 }); assert.deepEqual([s.kind, s.spec.role, s.spec.body, s.spec.x < 0, s.safe.length], ['shake', 'pursuer', 'foot', true, 1]);
  assert.deepEqual([plan({ type: 'chase', invert: true, vehicleAllowed: true, target: 'npc.kallis_driver' }).spec.body, plan({ type: 'chase', race: { to: 'E' }, target: 'npc.cab_driver' }).kind, plan({ type: 'follow', target: 'vehicle_role.ice_truck', to: 'E' }).spec.role], ['car', 'race', 'driver']);
  for (const who of ['prop.sample_hat', 'npc.pigeon_flock']) assert.equal(plan({ type: 'follow', target: who }), null);
});

test('a pursuer starts behind him on the way he is shown, not round the corner that way leads to (M5: they met in fifteen seconds)', () => {
  const o = { type: 'evade', from: ['char.g'], safeZones: ['E'], midCheckpoint: { at: 'S' } }, where = (r?: string) => ({ E: { x: 100, z: 0 }, S: { x: 0, z: 20 } })[r as 'E'] ?? null;
  const by = planChase(o as never, { x: 0, z: 0 }, where, null, false, () => [{ x: 0, z: 5 }, { x: 0, z: -60 }, { x: 100, z: -60 }])!; // his way: a few steps south, then north and round
  assert.ok(by.spec.z > 20 && Math.abs(by.spec.x) < 1, `south of him: ${by.spec.x},${by.spec.z}`);
  const none = planChase(o as never, { x: 0, z: 0 }, where, null, false, () => null)!; assert.ok(none.spec.z < -20, 'no way known: away from the corner content names');
});
test('a tail ends when he has stopped where he was going, in sight', () => {
  /** he walks up to E at 1.4 m/s and stops `short` m from it; when does it end? */
  const end = (seen: (t: number) => boolean, distance = 30, roll = 0) => { const o = { type: 'follow', target: 'char.l', keepWithinM: 60, to: 'E' }, c = plan(o); for (let t = 0; t < 120; t += 0.1) { const x = Math.min(98, 60 + 1.4 * t); if (judgeChase(c, o as never, st({ x: x + roll * Math.sin(t * 6), distance, visible: seen(t) }), O, t, false) === 'done') return +(t - 38 / 1.4).toFixed(1); } return null; };
  const at = end(() => true)!; assert.ok(at >= 1 && at < 2.2, `${at} s after he stops`); // (it ended 14 m short, with him still walking)
  const late = end((t) => t > 32)!; assert.ok(late > 4.5 && late < 5.5, `round the corner, then in sight: ${late}`);
  assert.ok(end(() => false, 10)! < 2.2, 'this near he need not be in plain sight'); const never = end(() => false)!; assert.ok(never > 5 && never < 26, `never in sight, and still it ends: ${never}`);
  assert.ok(end(() => true, 30, 1.5) !== null, 'a car that rolls about on the spot');
});

test('how each ends', () => {
  const j = (o: object, s: Partial<AgentState>, p = O, t = 5, minds = false) => judgeChase(plan(o, null, minds), o as never, st(s), p, t, minds);
  const run = { type: 'chase', target: 'npc.a', catchDistanceM: 4, loseDistanceM: 120 }; assert.deepEqual([j(run, { distance: 3.9 }), j(run, { distance: 60 }), j(run, { distance: 121 })], ['done', null, 'lost']);
  const inv = { type: 'chase', invert: true, target: 'npc.a', breakDistanceM: 80, caughtDistanceM: 6 }; assert.deepEqual([j(inv, { distance: 90, visible: false }), j(inv, { distance: 90 }), j(inv, { distance: 5, closeS: 3 }), j(inv, { distance: 5, closeS: 1 }), j(inv, { state: 'lost' })], ['done', null, 'caught', null, 'done']);
  const ev = { type: 'evade', from: ['char.g'], safeZones: ['E'], seconds: 30 }; assert.deepEqual([j(ev, {}, O), j(ev, {}, O, 30)], [null, 'done']);
  { // a refuge he runs to counts; the one he stands at when it begins does not, until he has been away from it (M5: the hotel's own door)
    const c = plan(ev), go = (x: number, z = 0) => judgeChase(c, ev as never, st({}), { x, z }, 5, false); assert.deepEqual([go(0), go(60), go(95)], [null, null, 'done']);
    const two = { type: 'evade', from: ['char.g'], safeZones: ['E', 'F'] }, d = planChase(two as never, { x: 100, z: 0 }, (r) => ({ E: { x: 100, z: 0 }, F: { x: 100, z: 200 } })[r as 'E'] ?? null, null, false)!, at2 = (x: number, z: number) => judgeChase(d, two as never, st({}), { x, z }, 5, false);
    assert.equal(at2(100, 2), null, 'at its door as it begins'); assert.deepEqual(refuge(d), { x: 100, z: 200 }, 'the marker shows the one that is open'); assert.equal(at2(100, 100), null); assert.equal(at2(100, 3), 'done', 'back again, after he had been away'); assert.equal(at2(100, 195), 'done');
  }
  const f = { type: 'follow', target: 'char.l', keepWithinM: 60, to: 'E' }, after = (q: Partial<AgentState>) => { const c = plan(f), go = (z: Partial<AgentState>) => judgeChase(c, f as never, st(z), O, 5, false); assert.equal(go({ distance: 30 }), null); return go(q); }; // (he has been behind him once: before that he is not lost so soon)
  assert.deepEqual([after({ distance: 100 }), after({ distance: 70, unseenS: 11 }), j(f, { distance: 100 }), j(f, { distance: 130 })], ['lost', 'lost', null, 'lost']);
  assert.deepEqual([j(f, { x: 95, distance: 30, state: 'arrived' }), j(f, { x: 95, distance: 70, state: 'arrived' }), j(f, { notice: 1 }), j(f, { notice: 1 }, O, 5, true)], ['done', null, null, 'spotted']);
  const race = { type: 'chase', target: 'npc.c', race: { to: 'E' } }; assert.deepEqual([j(race, {}, { x: 85, z: 0 }), j(race, { state: 'arrived' }), j(race, {})], ['done', 'rivalFirst', null]);
});

function rig(def: MissionDef, begin: (s: AgentSpec) => AgentState | 'failed' | null) {
  const p = { x: 0, z: 0, lead: 'char.teddy_arce', inCar: true, vehicleId: 'veh' as string | null, interior: null }, state: NarrativeState = { act: 1, flags: {}, missions: {}, relationships: {} };
  const log: string[] = [], ends: (string | undefined)[] = [], specs: AgentSpec[] = [], staged: string[] = []; let now: AgentState | 'failed' | null = null;
  const host: MissionHost = { player: () => p, clock: () => ({ minutes: 720, date: '1974-06-24' }), state: () => state, loadDialogue: () => new Promise(() => {}), say: async () => {}, choose: async () => '0', objective: () => {}, notify: (t) => log.push(t), discover: () => {}, missionEnd: (e) => ends.push(e.reason), addMoney: () => {},
    placeMissionVehicle: () => 'veh', stage: (q) => { staged.push(...q.map((x) => x.who)); return () => {}; }, staging: () => ({ mission: '', objective: '', people: [{ who: 'npc.fare_runner' }] }),
    agentBegin: (s) => { specs.push(s); now = begin(s); }, agentState: () => now, agentEnd: (h) => log.push(h) };
  const rt = new MissionRuntime(host, places, new Map([[def.id, def]]), [], recs);
  return { rt, p, log, ends, specs, staged, state, set: (s: typeof now) => { now = s; }, run: (s: number) => { for (let t = 0; t < s; t += 0.5) rt.update(0.5); }, cur: () => rt.active?.def.objectives[rt.active.idx].id ?? null };
}
const hack = read('content/missions/hack.json') as MissionDef, i = (id: string) => hack.objectives.findIndex((o) => o.id === id);

test('hack o6b, the reference: he runs, he is caught, and he is the one in the scene after it', () => {
  const r = rig(hack, () => st({ distance: 8 })), w = at('W 42nd St & 8th Ave')!; Object.assign(r.p, w); r.rt.begin(hack, i('o6b')); r.run(30);
  assert.equal(r.cur(), 'o6b', 'it no longer ends by itself'); assert.equal(r.specs.length, 1); const s = r.specs[0], mid = at('8th Ave & W 38th St')!;
  assert.deepEqual([s.who, s.role, s.body], ['npc.fare_runner', 'quarry', 'foot']); assert.ok(Math.hypot(s.x - mid.x, s.z - mid.z) < Math.hypot(w.x - mid.x, w.z - mid.z), 'on the downtown side'); assert.ok(Math.hypot(s.x - w.x, s.z - w.z) >= 6);
  r.set(st({ distance: 3 })); r.run(1); assert.equal(r.cur(), 'o6c'); assert.deepEqual(r.log, ['hold']); assert.deepEqual(r.staged, [], 'no second one of him');
});

test('he gets away: the job fails, and can be tried again', () => {
  const r = rig(hack, () => st({ distance: 8 })); r.rt.begin(hack, i('o6b')); r.run(2); r.set(st({ distance: 130 })); r.run(1); assert.deepEqual(r.ends, ['lost']);
  assert.ok(r.rt.retry({ objective: 'o6b', elapsed: 0 })); r.run(5); assert.equal(r.cur(), 'o6b'); assert.equal(r.specs.length, 2); r.set(null); r.run(1); assert.deepEqual(r.ends, ['lost', 'lost'], 'run over by a truck: he is no more');
});

test('refused, or no word of him: other spots, then the job is called off; never a silent pass', () => {
  const warn = console.warn; console.warn = () => {};
  for (const answer of ['failed', null] as const) { const r = rig(hack, () => answer); r.rt.begin(hack, i('o6b')); r.run(60); assert.deepEqual(r.ends, ['They never showed'], String(answer)); assert.ok(new Set(r.specs.map((s) => `${s.x.toFixed(0)},${s.z.toFixed(0)}`)).size >= 5); }
  let n = 0; const r = rig(hack, () => (++n < 3 ? 'failed' : st({ distance: 8 }))); r.rt.begin(hack, i('o6b')); r.run(60); console.warn = warn; assert.equal(r.cur(), 'o6b'); assert.equal(r.ends.length, 0);
});

test('a race lost is not a job lost, but its flag is set, once', () => {
  const five = { ...read('content/missions/five_am.json') } as MissionDef, k = five.objectives.findIndex((o) => o.id === 'o2c'), r = rig(five, () => st({}));
  r.rt.begin(five, k); r.run(3); assert.equal(r.cur(), 'o2c'); r.set(st({ state: 'arrived' })); r.run(5); assert.ok(r.state.flags['flag.five_am_race_lost']); assert.equal(r.log.filter((x) => /first/.test(x)).length, 1); assert.equal(r.cur(), 'o2c');
  Object.assign(r.p, at((five.objectives[k] as { race?: { to?: string } }).race!.to)!); r.run(1); assert.equal(r.cur(), 'o2d', 'the fight that only a lost race brings');
});

test('who won the race drives on: he does not block the finish for whoever comes second, and his being gone loses nothing (M3: 27 m short behind him for good)', () => {
  const five = { ...read('content/missions/five_am.json') } as MissionDef, k = five.objectives.findIndex((o) => o.id === 'o2c'), r = rig(five, () => st({}));
  r.rt.begin(five, k); r.run(3); r.set(st({ state: 'arrived' })); r.run(2); assert.ok(r.log.includes('ambient')); r.set(null); r.run(20); assert.deepEqual(r.ends, []); assert.equal(r.cur(), 'o2c');
  Object.assign(r.p, at((five.objectives[k] as { race?: { to?: string } }).race!.to)!); r.run(1); assert.equal(r.cur(), 'o2d');
});

test('the bridge to the sim: a refusal is heard, a late word about the last one is not', () => {
  let cb!: (e: { id: string; what: string }) => void; const calls: string[] = [], views: { id: string; agentId: number }[] = [], held: unknown[] = [];
  const a = createMissionAgents({ startAgent: (s) => { calls.push(`${(s as { id: string }).id} ${(s as { vclass?: string }).vclass ?? (s as { cast: string }).cast}`); return -1; }, stopAgent: (id, how) => { calls.push(`${id} ${how}`); return true; }, get agentStates() { return views as never; }, on: (_t, f) => { cb = f; } }, () => 'truck', (w, p) => held.push([w, p]))!;
  a.begin({ who: 'npc.x', role: 'quarry', body: 'foot', x: 0, z: 0 }); assert.equal(a.state(), null); cb({ id: 'mission1', what: 'failed' }); assert.equal(a.state(), 'failed');
  a.begin({ who: 'vehicle_role.ice_truck', role: 'driver', body: 'car', x: 0, z: 0 }); cb({ id: 'mission1', what: 'failed' }); assert.equal(a.state(), null); views.push({ id: 'mission2', agentId: 7 }); assert.ok(a.state());
  a.end('hold'); assert.deepEqual(held.at(-1), ['vehicle_role.ice_truck', 7]); assert.deepEqual(calls, ['mission1 npc.x', 'mission1 remove', 'mission2 box_truck', 'mission2 hold']); assert.equal(createMissionAgents({}, () => ''), undefined, 'a sim without agents');
});

test('a chase that ends in a tackle: reach is not enough, bringing him down is; without a tackle in the build, reach will do', () => {
  const o = { type: 'chase', target: 'npc.a', catchDistanceM: 3, loseDistanceM: 120, finish: 'tackle' }, j = (s: Partial<AgentState>, q: object = o) => judgeChase(plan(q), q as never, st(s), O, 5, false);
  assert.deepEqual([j({ distance: 1, tackled: false }), j({ distance: 1, tackled: true }), j({ distance: 1 }), j({ distance: 130, tackled: false })], [null, 'done', 'done', 'lost']);
  assert.equal(j({ distance: 5, tackled: true }, { ...o, finish: undefined }), 'done', 'a tackle ends any chase'); assert.equal(plan({ type: 'chase', race: { to: 'E' }, target: 'npc.cab_driver' }).spec.race, true);
  const calls: (number | null)[] = []; let hit = false, views: object[] = [];
  const m = createMissionAgents({ startAgent: () => 1, stopAgent: () => true, get agentStates() { return views as never; } }, () => 'sedan', () => {}, { on: (p) => { calls.push(p); hit = false; }, hit: () => hit })!;
  m.begin(plan(o).spec); assert.equal(m.state(), null); assert.deepEqual(calls, []); views = [{ id: 'mission1', agentId: 77, ...st({}) }];
  assert.equal((m.state() as AgentState).tackled, false); m.state(); assert.deepEqual(calls, [77], 'marked once'); hit = true; assert.equal((m.state() as AgentState).tackled, true);
  m.end('hold'); assert.deepEqual(calls, [77, null]); m.begin(plan({ type: 'follow', target: 'char.l' }).spec); views = [{ id: 'mission2', agentId: 5, ...st({}) }]; assert.equal((m.state() as AgentState).tackled, undefined, 'a man to follow is not one to tackle');
});

test('it is on the street and he is still upstairs: it sets off when he comes out, not nine floors below him', () => {
  const r = rig(hack, () => st({ distance: 8 })), w = at('W 42nd St & 8th Ave')!; Object.assign(r.p, w, { interior: 'hero' }); r.rt.begin(hack, i('o6b')); r.run(120);
  assert.equal(r.cur(), 'o6b'); assert.equal(r.specs.length, 0, 'nobody runs yet'); assert.deepEqual(r.ends, []); Object.assign(r.p, { interior: null }); r.run(1); assert.equal(r.specs.length, 1);
  const q = rig(hack, () => st({ distance: 8 })); Object.assign(q.p, w, { interior: 'hero' }); q.rt.begin(hack, i('o6b')); q.run(310); assert.equal(q.specs.length, 1, 'not for ever');
});

test('an escape on foot leaves time to read what is asked: a pursuer at 5.4 m/s is not upon a player who starts running after four seconds', () => {
  const s = plan({ type: 'evade', from: ['char.gage'], safeZones: ['E'] }, { x: 100, z: 0 }), d = Math.hypot(s.spec.x, s.spec.z);
  assert.ok(d - 4 * 5.4 > 2.5, `${d.toFixed(0)} m off at the start`); assert.ok(d < 60, 'and not shaken off before it begins');
});

test('every car a job can put on the street has a name the sim knows (M10: the race asked for a truck and never began)', () => {
  for (const [role, r] of Object.entries(read('content/vehicle_roles.json').roles as Record<string, { class: string }>)) { const c = simClass(r.class); assert.ok((VEHICLE_CLASSES as readonly string[]).includes(c), role); assert.ok(c !== 'sedan' || r.class === 'sedan', `${role}: ${r.class} became a sedan`); }
  const asked: { vclass?: string }[] = []; createMissionAgents({ startAgent: (s: object) => { asked.push(s); return 0; } } as never, () => 'boxtruck')!.begin({ who: 'npc.flower_truck_driver', role: 'driver', body: 'car', x: 0, z: 0 }); assert.equal(asked[0].vclass, 'box_truck');
});

test('a thought on a long tail: once, when she has come half way, and the walk goes on (M12 o5)', () => {
  const def = read('content/missions/lunch_counter.json') as MissionDef, k = def.objectives.findIndex((o) => o.id === 'o5'), a = at('W 34th St & Broadway')!, z = at('loc.calloway_car')!, asked: string[] = [];
  const way = (f: number) => st({ x: a.x + (z.x - a.x) * f, z: a.z + (z.z - a.z) * f, distance: 15 }), r = rig(def, () => way(0));
  (r.rt as unknown as { host: MissionHost }).host.loadDialogue = (s: string) => { asked.push(s); return new Promise(() => {}); };
  Object.assign(r.p, a, { inCar: false }); r.rt.begin(def, k); asked.length = 0; const heard = () => asked.filter((s) => s === 'dlg.m12_follow').length;
  r.run(3); assert.equal(heard(), 0, 'not at the start'); r.set(way(0.4)); r.run(2); assert.equal(heard(), 0); r.set(way(0.6)); r.run(2); assert.equal(heard(), 1); r.set(way(0.8)); r.run(5); assert.equal(heard(), 1, 'once'); assert.equal(r.cur(), 'o5');
});

test('a thought on the run: once, half way to safety or well off the ground (M8 o4, the sweep seen from the fire escape)', () => {
  const def = read('content/missions/back_stairs.json') as MissionDef, k = def.objectives.findIndex((o) => o.id === 'o4'), a = at('8th Ave & W 38th St')!;
  for (const how of ['street', 'up', 'roofs'] as const) {
    const asked: string[] = [], r = rig(def, () => st({ x: a.x, z: a.z - 30, distance: 30 })), host = (r.rt as unknown as { host: MissionHost }).host; host.streetY = () => 0;
    host.loadDialogue = (s: string) => { asked.push(s); return new Promise(() => {}); }; if (how === 'roofs') host.climb = (n) => ({ a: [a.x - 90, n.includes('ladder') ? 0 : 17, a.z - 90], b: [a.x - 90, 17, a.z - 80] }); Object.assign(r.p, a, { inCar: false, y: 0 }); r.rt.begin(def, k); asked.length = 0; const heard = () => asked.filter((s) => s === 'dlg.m08_roofs').length;
    r.run(8); assert.equal(heard(), 0, 'not before she has run'); const c = r.rt.active!.chase!, q = refuge(c)!;
    if (how === 'up') Object.assign(r.p, { y: 9 }); else Object.assign(r.p, { x: a.x + (q.x - a.x) * 0.5, z: a.z + (q.z - a.z) * 0.5 });
    if (how === 'roofs') { r.run(4); assert.equal(heard(), 0, 'her way is over the roofs: not on the run to the ladder'); Object.assign(r.p, { y: 9 }); }
    r.run(2); assert.equal(heard(), 1, how); r.run(3); assert.equal(heard(), 1, 'once'); assert.equal(r.cur(), 'o4');
  }
});

test('the men who wait where he arrives stand eight metres off, on the sidewalk, not in him (M10: half dead before he had raised a hand)', async () => {
  const { offHim } = await import('../src/mission/chase'), p = { x: 0, z: 0 }, d = (q: { x: number; z: number }) => Math.hypot(q.x, q.z);
  assert.ok(Math.abs(d(offHim(p, { x: 0.3, z: 0 })) - 8) < 0.01); assert.deepEqual(offHim(p, { x: 0, z: 12 }), { x: 0, z: 12 }, 'far enough: as written');
  const q = offHim(p, { x: 3, z: 0 }, (_x, z) => (z > 4 ? { x: 1, z: 9 } : null)); assert.deepEqual(q, { x: 1, z: 9 }, 'the kerb on his side');
});

test('who stands about where they can see him is boxed in: soon by men at his elbow, later by a car across the street; who keeps moving is not', () => {
  const o = { type: 'chase', target: 'npc.a', invert: true, vehicleAllowed: true, breakDistanceM: 120 }, run = (dist: number, step: number, seen = true) => { const c = plan(o); for (let t = 0; t < 60; t += 0.5) { const e = judgeChase(c, o as never, st({ distance: dist, visible: seen }), { x: t * step, z: 0 }, t, false); if (e) return [e, t]; } return null; };
  assert.deepEqual(run(10, 0), ['caught', 8]); assert.deepEqual(run(40, 0), ['caught', 20]); assert.equal(run(40, 1), null); assert.equal(run(40, 0, false), null);
});

test('over the roofs: up the ladder, up the stairs, across the gap, in at the stairhead; one who crosses elsewhere is across (M8 o4)', () => {
  const hops = [{ a: [0, 0, 0], b: [0, 4, 0.4] }, { a: [1, 4, 1], b: [5, 17, 1] }, { a: [5, 17, 10], b: [-3, 16, 10] }, { a: [-4, 16, 12], b: [-4, 16, 14] }], go = (n: number, x: number, y: number, z: number) => roofWay(hops, n, { x, y, z });
  assert.deepEqual(go(0, 40, 0, 0), { n: 0, next: { x: 0, y: 0, z: 0 } }, 'to its foot'); assert.deepEqual(go(0, 0.5, 0, 0.5).next, { x: 0, y: 4, z: 0.4 }, 'and up'); assert.equal(go(0, 0, 4, 0.4).n, 1); assert.equal(go(1, 5, 17, 1).n, 2);
  assert.equal(go(1, -3, 16, 10.5).n, 3, 'a leap from elsewhere counts'); assert.deepEqual(go(3, -4, 16, 14), { n: 4, next: null }); assert.equal(go(0, 5, 0, 1).n, 0, 'under the stairs is not on them');
});

test('where the roofs stand the street door round the corner is no way out, and the marks lead over them; where they do not, it is as before (M8 o4)', () => {
  const def = read('content/missions/back_stairs.json') as MissionDef, k = def.objectives.findIndex((o) => o.id === 'o4'), a = at('8th Ave & W 38th St')!, H: Record<string, { a: number[]; b: number[] }> = { 'tv.arden_fe_ladder': { a: [a.x - 50, 0, a.z - 70], b: [a.x - 50, 4, a.z - 70] }, 'tv.arden_fe_stairs': { a: [a.x - 50, 4, a.z - 70], b: [a.x - 45, 17, a.z - 70] }, 'tv.w39_shaft_gap': { a: [a.x - 55, 17, a.z - 60], b: [a.x - 60, 16, a.z - 60] }, 'tv.w39_bulkhead': { a: [a.x - 62, 16, a.z - 50], b: [a.x - 62, 16, a.z - 48] } };
  for (const built of [true, false]) {
    const r = rig(def, () => st({ x: a.x, z: a.z - 40, distance: 40 })), host = (r.rt as unknown as { host: MissionHost }).host; host.climb = (n) => (built ? H[n] ?? null : null); host.streetY = () => 0; host.loadDialogue = () => new Promise(() => {});
    Object.assign(r.p, a, { inCar: false, y: 0 }); r.rt.begin(def, k); r.run(8); const q = refuge(r.rt.active!.chase!)!; Object.assign(r.p, { x: q.x, z: q.z }); r.run(3); assert.equal(r.cur(), built ? 'o4' : 'o5', `by the street, roofs ${built}`); if (!built) continue;
    r.set(st({ x: a.x - 50, z: a.z - 70, distance: 1, closeS: 9, visible: true })); Object.assign(r.p, { x: a.x - 50, y: 3, z: a.z - 70 }); r.run(4); assert.equal(r.cur(), 'o4', 'he stands under the ladder and has not got her'); r.set(st({ x: a.x, z: a.z - 40, distance: 40 }));
    for (const h of Object.values(H)) { Object.assign(r.p, { x: h.a[0], y: h.a[1], z: h.a[2] }); r.run(1); Object.assign(r.p, { x: h.b[0], y: h.b[1], z: h.b[2] }); r.run(1); }
    Object.assign(r.p, { x: q.x, y: 0, z: q.z }); r.run(3); assert.equal(r.cur(), 'o5', 'over the roofs and in');
  }
});

test('a drive behind a truck ends with the dark, and he stands where it goes on; the next step waits for it (M15 o7)', async () => {
  const def = read('content/missions/brownout.json') as MissionDef, k = def.objectives.findIndex((o) => o.id === 'o7'), end = at('W 33rd St & 9th Ave')!, r = rig(def, () => st({ x: end.x, z: end.z, distance: 12, state: 'arrived', visible: true })), host = (r.rt as unknown as { host: MissionHost }).host, to: number[][] = []; let go = () => {};
  host.carryTo = (x, z) => { to.push([x, z]); return new Promise((y) => { go = () => y(true); }); }; Object.assign(r.p, end, { inCar: true }); r.rt.begin(def, k); r.run(6);
  const w = at('loc.varelas_loft')!; assert.deepEqual(to, [[w.x, w.z]], 'once, to the dock'); assert.equal(r.cur(), 'o7', 'still dark'); go(); await new Promise((y) => setImmediate(y)); assert.equal(r.cur(), 'o8');
});

test('the dark waits till he has said his say on the drive (M15 o7, the ice is there before the last line)', async () => {
  const def = read('content/missions/brownout.json') as MissionDef, k = def.objectives.findIndex((o) => o.id === 'o7'), end = at('W 33rd St & 9th Ave')!, from = { x: end.x, z: end.z - 345 }; const r = rig(def, () => st({ ...from, distance: 12, visible: true })), host = (r.rt as unknown as { host: MissionHost }).host; let dark = 0, asked = 0;
  host.carryTo = () => { dark++; return new Promise(() => {}); }; host.loadDialogue = (q: string) => { if (q === 'dlg.m15_ice_drive') asked++; return new Promise(() => {}); }; Object.assign(r.p, from, { inCar: true }); r.rt.begin(def, k); r.run(4); assert.equal(asked, 0);
  r.set(st({ x: end.x, z: end.z - 180, distance: 12, visible: true })); Object.assign(r.p, { z: end.z - 192 }); r.run(2); assert.equal(asked, 1, 'on the way'); r.set(st({ ...end, distance: 12, visible: true, state: 'arrived' })); Object.assign(r.p, { z: end.z - 12 }); r.run(10); assert.equal(dark, 0, 'he is still speaking'); r.run(30); assert.equal(dark, 1, 'but not for ever');
});

test('a truck that waits for him is not lost before he has caught up with it; after that it is (M15 o7, his car a block away)', () => {
  const o = { type: 'follow', target: 'vehicle_role.ice_truck', keepWithinM: 80 } as never, c = { kind: 'tail', dest: null, safe: [], spec: { who: 'vehicle_role.ice_truck', role: 'driver', body: 'car', x: 0, z: 0, waits: 40, route: [{ x: 0, z: 400 }] } } as never;
  const s = (distance: number) => ({ x: 0, z: 0, distance, visible: false, state: 'going', notice: 0, unseenS: 30, closeS: 0 }) as never, j = (d: number) => judgeChase(c, o, s(d), { x: 0, z: -d }, 5, false);
  assert.equal(j(66), null); assert.equal(j(140), null, 'round the block'); assert.equal(j(400), 'lost', 'he drove away'); assert.equal(j(30), null); assert.equal(j(140), null, 'round the block to come behind it'); assert.equal(j(210), 'lost', 'he had it and let it go');
});

test('who falls from the roofs is not caught in the moment she comes down, and begins again on the ledge, whatever was saved in the street (M8 o4)', () => {
  const def = read('content/missions/back_stairs.json') as MissionDef, k = def.objectives.findIndex((o) => o.id === 'o4'), a = at('8th Ave & W 38th St')!, H: Record<string, { a: number[]; b: number[]; kind?: string }> = { 'tv.arden_fe_ladder': { a: [a.x - 50, 0, a.z - 70], b: [a.x - 50, 4, a.z - 70] }, 'tv.arden_fe_stairs': { a: [a.x - 50, 4, a.z - 70], b: [a.x - 45, 17, a.z - 70] }, 'tv.w39_shaft_gap': { kind: 'roof_gap', a: [a.x - 55, 17, a.z - 60], b: [a.x - 60, 16, a.z - 60] }, 'tv.w39_bulkhead': { a: [a.x - 62, 16, a.z - 50], b: [a.x - 62, 16, a.z - 48] } };
  const r = rig(def, () => st({ x: a.x, z: a.z - 40, distance: 40 })), host = (r.rt as unknown as { host: MissionHost }).host, saves: number[] = [], back: number[][] = []; host.climb = (n) => H[n] ?? null; host.streetY = () => 0; host.midCheckpoint = () => { saves.push((r.p as unknown as { y: number }).y); }; host.putBack = (q) => { back.push([q.x, q.y, q.z]); };
  Object.assign(r.p, a, { inCar: false, y: 0 }); r.rt.begin(def, k); r.run(3); assert.ok(saves.length > 0, 'in the street it may be saved');
  for (const h of [H['tv.arden_fe_ladder'], H['tv.arden_fe_stairs']]) for (const q of [h.a, h.b]) { Object.assign(r.p, { x: q[0], y: q[1], z: q[2] }); r.run(1); }
  r.set(st({ x: a.x - 50, z: a.z - 70, distance: 2, closeS: 30, visible: true })); saves.length = 0; Object.assign(r.p, { x: a.x - 57, y: 17, z: a.z - 60 }); r.run(20); Object.assign(r.p, { y: 1 }); r.run(1);
  assert.equal(r.cur(), 'o4', 'not caught in the air'); assert.deepEqual(saves, [], 'and nothing saved on the way down'); r.run(5); assert.equal(r.cur(), null, 'who stays down there with him is');
  assert.ok(r.rt.retry({ objective: 'o4', elapsed: 90 })); assert.deepEqual(back.at(-1), H['tv.arden_fe_stairs'].b, 'back on the ledge, not where the street save was made');
  // the roof belongs to the house there: the way goes on from it all the same, and he is after her again
  const say: string[] = []; host.objective = (q) => { say.push(q?.text ?? ''); }; const b = H['tv.arden_fe_stairs'].b; Object.assign(r.p, { x: b[0], y: b[1], z: b[2], interior: 'hero' }); r.set(st({ x: a.x, z: a.z - 40, distance: 40 })); const before = r.specs.length; r.run(3);
  assert.equal(r.cur(), 'o4'); assert.equal(r.rt.active!.hops, 2); assert.ok(r.specs.length > before, 'the chase is on'); assert.ok(!say.some((q) => /to the street/.test(q)), say.join(' | '));
});

test('who drives ahead of the truck leads it: it is not lost behind him, unless he leaves it streets away (M15 o7 is called "Lead the ice truck")', () => {
  const o = { type: 'follow', target: 'vehicle_role.ice_truck', keepWithinM: 80 } as never, c = { kind: 'tail', dest: { x: 0, z: 400 }, safe: [], had: true, spec: { who: 'vehicle_role.ice_truck', role: 'driver', body: 'car', x: 0, z: 0, waits: 40, route: [{ x: 0, z: 400 }] } } as never;
  const j = (truck: number, me: number) => judgeChase(c, o, { x: 0, z: truck, distance: Math.abs(truck - me), visible: false, state: 'going', notice: 0, unseenS: 30, closeS: 0 } as never, { x: 0, z: me }, 5, false);
  assert.equal(j(50, 200), null, '150 m ahead'); assert.equal(j(200, 50), null, '150 m behind: it crawls and waits'); assert.equal(j(260, 50), 'lost', '210 m behind'); assert.equal(j(-300, 390), 'lost', 'he has left it');
});

test('thoughts on the way: each at its share of it, once in a playthrough, not over a line, never later than the step (M9, M7)', () => {
  const def = (type: string, extra: object) => ({ id: 'mission.t', title: 'T', number: 9, act: 1, start: { type: 'talk' }, objectives: [{ id: 'a', type, radius: 10, thoughts: [{ at: 0.1, script: 'dlg.one' }, { at: 0.45, script: 'dlg.two', event: 'monte_folds' }, { at: 0.8, script: 'dlg.three' }], ...extra }, { id: 'b', type: 'wait', seconds: 999 }] }) as unknown as MissionDef;
  const a = at('8th Ave & W 40th St')!, z = at('8th Ave & W 30th St')!, D = def('goto', { to: '8th Ave & W 30th St' }), r = rig(D, () => null), host = (r.rt as unknown as { host: MissionHost }).host, asked: string[] = [], events: string[] = [];
  host.loadDialogue = async (s: string) => { asked.push(s); return null as never; }; host.onTheWay = (e, _who, ahead) => { events.push(ahead === undefined ? e : `${e} set up at ${ahead}`); }; const go = (k: number) => { Object.assign(r.p, { x: a.x + (z.x - a.x) * k, z: a.z + (z.z - a.z) * k, inCar: false }); r.run(8); };
  go(0); r.rt.begin(D); r.run(8); assert.deepEqual(asked, []); go(0.2); assert.deepEqual(asked, ['dlg.one']); go(0.3); assert.deepEqual(asked, ['dlg.one'], 'once'); go(0.5); assert.deepEqual([asked.at(-1), events], ['dlg.two', ['monte_folds set up at 0.45', 'monte_folds']]);
  go(1); assert.equal(r.cur(), 'b'); assert.ok(!asked.includes('dlg.three'), 'he was there before it was due'); r.rt.abandon(); go(0); r.rt.begin(D); go(0.5); assert.equal(asked.filter((s) => s === 'dlg.one').length, 1, 'not again after a retry');
  const F = def('combat', {}), q = rig(F, () => null), h2 = (q.rt as unknown as { host: MissionHost }).host, said: string[] = []; let gone = 0; h2.loadDialogue = async (s: string) => { said.push(s); return null as never; }; h2.combatBegin = () => true; h2.combatState = () => ({ done: false, failed: null, gone }) as never;
  q.rt.begin(F); q.run(8); assert.deepEqual(said, []); gone = 0.5; q.run(4); assert.ok(said.includes('dlg.one'), 'in a fight: of their strength');
});

test('enough of a long way: once what was due is said the picture goes dark and he is where it goes on (M6 o4, M12 o5)', async () => {
  const D = { id: 'mission.t', title: 'T', number: 6, act: 1, start: { type: 'talk' }, objectives: [{ id: 'a', type: 'goto', radius: 10, to: '8th Ave & W 30th St', cutTo: '8th Ave & W 30th St', cutAt: 0.5, thoughts: [{ at: 0.35, script: 'dlg.one' }] }, { id: 'b', type: 'wait', seconds: 999 }] } as unknown as MissionDef;
  const a = at('8th Ave & W 40th St')!, z = at('8th Ave & W 30th St')!, r = rig(D, () => null), host = (r.rt as unknown as { host: MissionHost }).host, carried: number[][] = [], asked: string[] = []; host.loadDialogue = async (s: string) => { asked.push(s); return null as never; }; host.carryTo = async (x, y) => { carried.push([x, y]); return true; };
  const go = async (k: number) => { Object.assign(r.p, { x: a.x + (z.x - a.x) * k, z: a.z + (z.z - a.z) * k, inCar: false }); for (let i = 0; i < 16; i++) { r.rt.update(0.5); await new Promise((q) => setImmediate(q)); } };
  await go(0); r.rt.begin(D); await go(0); await go(0.4); assert.deepEqual([asked, carried, r.cur()], [['dlg.one'], [], 'a']); await go(0.6); assert.deepEqual(carried, [[z.x, z.z]]); assert.equal(r.cur(), 'b');
});

test('the dark on the way to a house sets him down before it once, and he goes in himself (M10 o5)', async () => {
  const D = { id: 'mission.t', title: 'T', number: 10, act: 1, start: { type: 'talk' }, objectives: [{ id: 'a', type: 'enter_interior', marker: '8th Ave & W 31st St', cutTo: '8th Ave & W 31st St', cutAt: 0.5 }, { id: 'b', type: 'wait', seconds: 999 }] } as unknown as MissionDef;
  const a = at('8th Ave & W 40th St')!, z = at('8th Ave & W 31st St')!, r = rig(D, () => null), host = (r.rt as unknown as { host: MissionHost }).host, carried: number[][] = []; host.carryTo = async (x, y) => { carried.push([x, y]); return true; };
  const go = async (k: number) => { Object.assign(r.p, { x: a.x + (z.x - a.x) * k, z: a.z + (z.z - a.z) * k, inCar: false }); for (let i = 0; i < 16; i++) { r.rt.update(0.5); await new Promise((q) => setImmediate(q)); } };
  await go(0); r.rt.begin(D); await go(0); assert.equal(carried.length, 0); await go(0.6); await go(0.7); assert.deepEqual([carried.length, r.cur()], [1, 'a']);
});
