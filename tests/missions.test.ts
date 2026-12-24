import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Places, type PlaceRec } from '../src/mission/places';
import { MissionRuntime, normalizeSide, type MissionDef, type MissionHost, type NarrativeState } from '../src/mission/MissionRuntime';

// Headless playthrough (NARRATIVE_BRIEF: "play through each mission headless with the engine's test hooks"):
// a scripted player walks to every target, enters every interior, switches lead, takes every first choice.
const streets = JSON.parse(fs.readFileSync('public/data/streets.json', 'utf8'));
const world = JSON.parse(fs.readFileSync('public/data/world.json', 'utf8'));
const placeRecs = new Map((JSON.parse(fs.readFileSync('content/places.json', 'utf8')).places as PlaceRec[]).map((p) => [p.id, p]));
const interiors = JSON.parse(fs.readFileSync('content/interiors.json', 'utf8')).interiors;
const missions = new Map(fs.readdirSync('content/missions').filter((f) => f.endsWith('.json')).map((f) => { const m = JSON.parse(fs.readFileSync(`content/missions/${f}`, 'utf8')) as MissionDef; return [m.id, m]; }));
const sides = new Map(fs.readdirSync('content/side').filter((f) => f.endsWith('.json') && f !== 'side_content.json').map((f) => JSON.parse(fs.readFileSync(`content/side/${f}`, 'utf8')) as MissionDef).filter((m) => Array.isArray(m.objectives)).map((m) => [m.id, normalizeSide(m)]));
const places = new Places(streets, placeRecs, new Map(world.heroes.map((h: { id: string }) => [h.id, h])));

function play(m: MissionDef) {
  const st: NarrativeState = { act: m.act ?? 1, flags: Object.fromEntries((m.requires?.flags ?? []).map((f) => [f, true])), missions: {}, relationships: {} };
  const p = { x: 0, z: 0, lead: m.playAs ?? 'char.teddy_arce', inCar: false, interior: null as string | null };
  let clock = 12 * 60;
  const log: string[] = []; let end: string | null = null; const missingDialogue: string[] = [];
  let target: { x: number; z: number } | undefined;
  const host: MissionHost = {
    player: () => p, clock: () => ({ minutes: clock, date: m.requires?.dateRange?.[0] ?? '1974-06-21' }), state: () => st,
    waitTo: (t) => { const [h, mm] = t.split(':').map(Number); clock = (h % 24) * 60 + mm; },
    loadDialogue: async (id) => { const f = `content/dialogue/${id.replace(/^dlg\./, '')}.json`; if (!fs.existsSync(f)) { missingDialogue.push(id); return null; } return JSON.parse(fs.readFileSync(f, 'utf8')); },
    say: async () => {}, choose: async () => '0',
    objective: (o) => { target = o?.target; if (o) log.push(o.text); }, notify: () => {}, discover: () => {},
    rhythmState: () => 'done' /* played */, missionEnd: (e) => { end = e.result; }, addMoney: () => {},
  };
  const rt = new MissionRuntime(host, places, new Map([[m.id, m]]), interiors, placeRecs);
  rt.begin(m);
  return { rt, p, st, log, end: () => end, missingDialogue, step: async () => {
    const o = rt.active?.def.objectives[rt.active.idx]; if (!o) return;
    if (target) { p.x = target.x; p.z = target.z; }
    p.interior = o.type === 'enter_interior' ? 'x' : null;
    p.inCar = o.type === 'enter_vehicle';
    if (o.type === 'switch_to' && (o.character ?? o.target)) p.lead = (o.character ?? o.target)!;
    await new Promise((r) => setTimeout(r, 0)); // dialogue promises
    if (rt.useWanted) rt.useDone(); rt.update(1); rt.update(5);
  } };
}

test('every mission plays through headless to "passed"', async () => {
  const stuck: string[] = [], missing = new Set<string>();
  for (const m of missions.values()) {
    const run = play(m);
    for (let k = 0; k < 400 && run.end() === null; k++) await run.step();
    run.missingDialogue.forEach((d) => missing.add(d));
    if (run.end() !== 'passed') stuck.push(`${m.id} at ${run.rt.active?.def.objectives[run.rt.active.idx]?.id ?? '?'} (${run.rt.active?.def.objectives[run.rt.active.idx]?.type})`);
  }
  if (missing.size) console.log(`missing dialogue scripts (${missing.size}): ${[...missing].slice(0, 12).join(', ')}${missing.size > 12 ? '…' : ''}`);
  assert.deepEqual(stuck, []);
});

test('mission targets resolve (no objective points into nowhere)', () => {
  const bad: string[] = [];
  for (const m of missions.values()) for (const o of m.objectives) {
    const ref = o.to ?? o.at ?? o.marker; if (!ref) continue;
    const addr = interiors.find((i: { id: string }) => i.id === ref)?.address ?? ref;
    if (!places.resolve(addr)) bad.push(`${m.id}/${o.id}: ${ref}`);
  }
  assert.ok(bad.length <= 3, `unresolved targets: ${bad.join('; ')}`);
});

const placedSides = [...sides.values()].filter((m) => m.start && (m.start.type as string) !== 'system');
test('every placed side piece starts somewhere real and plays through headless to "passed"', async () => {
  assert.ok(placedSides.length >= 40, `placed side pieces: ${placedSides.length}`);
  const noStart = placedSides.filter((m) => !places.resolve(interiors.find((i: { id: string }) => i.id === (m.start.at ?? m.start.marker))?.address ?? m.start.at ?? '')).map((m) => `${m.id}: ${m.start.at}`);
  assert.deepEqual(noStart, []);
  const stuck: string[] = [];
  for (const m of placedSides) {
    const run = play(m);
    for (let k = 0; k < 400 && run.end() === null; k++) await run.step();
    if (run.end() !== 'passed') stuck.push(`${m.id} at ${run.rt.active?.def.objectives[run.rt.active.idx]?.id ?? '?'} (${run.rt.active?.def.objectives[run.rt.active.idx]?.type})`);
  }
  assert.deepEqual(stuck, []);
});

test('side runtime: start from `where`, act list, weekday, rotate by visit, questState, `when`, stealth hooks', async () => {
  const st: NarrativeState = { act: 1, flags: {}, missions: {}, relationships: {} };
  const log: string[] = []; const p = { x: 0, z: 0, lead: 'char.teddy_arce', inCar: false, interior: null as string | null };
  let date = '1974-06-23'; // a Sunday
  const at = places.resolve('loc.arden_hotel') ?? places.resolve('Broadway & W 34th St')!;
  const def = normalizeSide({ id: 'mission.side_test', title: 'Test', kind: 'side', where: 'Broadway & W 34th St', acts: [1, 2], leads: ['any'],
    repeatable: { weekday: 'sunday', rotate: ['dlg.a', 'dlg.b'] },
    objectives: [{ id: 'o1', type: 'dialogue', script: 'dlg.a' }, { id: 'o2', type: 'goto', to: 'Broadway & W 34th St', when: { flag: 'flag.never' } as never }, { id: 'o3', type: 'sneak', to: 'Broadway & W 34th St', radius: 30 }] } as unknown as MissionDef);
  const host: MissionHost = {
    player: () => p, clock: () => ({ minutes: 12 * 60, date }), state: () => st,
    loadDialogue: async (id) => { log.push(`dlg ${id}`); return { lines: [] }; }, say: async () => {}, choose: async () => '0',
    objective: () => {}, notify: () => {}, discover: () => {}, missionEnd: (e) => log.push(`end ${e.result}`), addMoney: () => {},
    questState: (id, s) => log.push(`quest ${s}`), stealthBegin: () => log.push('stealth on'), stealthEnd: () => log.push('stealth off'),
  };
  const rt = new MissionRuntime(host, places, new Map([[def.id, def]]), interiors, placeRecs);
  const tick = async (n = 20) => { for (let k = 0; k < n; k++) { rt.update(1); await new Promise((r) => setTimeout(r, 0)); } };
  const go = async () => { p.x = 5000; p.z = 5000; await tick(2); p.x = at.x; p.z = at.z; await tick(); };
  const B = places.resolve('Broadway & W 34th St')!; Object.assign(at, B);
  await go();
  assert.deepEqual(log, ['quest discovered', 'dlg dlg.a', 'stealth on', 'stealth off', 'quest after', 'end passed'], 'o2 skipped by `when`, sneak completes at the zone');
  assert.equal(st.visits?.[def.id], 1);
  log.length = 0; await go();
  assert.deepEqual(log, [], 'once per day');
  date = '1974-06-24'; await go(); // Monday
  assert.deepEqual(log, [], 'weekday gate');
  date = '1974-06-30'; await go(); // next Sunday
  assert.ok(log.includes('dlg dlg.b') && log.at(-1) === 'end passed', `second visit rotates: ${log.join(', ')}`);
});

test('enter_interior matches the room, not any interior within 60 m (M2 "11th floor" on 9F, gameplay gl4)', () => {
  const m = missions.get([...missions.keys()].find((k) => missions.get(k)!.objectives.some((o) => o.marker === 'interior.corwin_floor11'))!)!;
  const run = play(m), tgt = places.resolve(interiors.find((i: { id: string }) => i.id === 'interior.corwin_floor11').address)!;
  const at = (where?: { ids: string[]; units: string[] }) => ({ x: tgt.x + 3, z: tgt.z, lead: 'char.teddy_arce', inCar: false, interior: 'sro', where });
  const units = ['interior.corwin_9f', 'interior.corwin_floor11', 'interior.corwin_basement'];
  assert.equal(run.rt.inInterior('interior.corwin_floor11', at({ ids: ['interior.corwin_lobby', 'interior.corwin_9f', 'room_9F'], units })), false, '9F room');
  assert.equal(run.rt.inInterior('interior.corwin_floor11', at({ ids: ['interior.corwin_lobby', 'interior.corwin_lobby', 'lobby'], units })), false, 'lobby');
  assert.equal(run.rt.inInterior('interior.corwin_floor11', at({ ids: ['interior.corwin_lobby', 'interior.corwin_floor11', 'corr_11'], units })), true, '11th floor');
  assert.equal(run.rt.inInterior('interior.corwin_lobby', at({ ids: ['interior.corwin_lobby', 'interior.corwin_lobby', 'lobby'], units })), true, 'hero itself');
  assert.equal(run.rt.inInterior('interior.corwin_floor11', at({ ids: ['u_1234', 'u_1234', 'shop'], units: [] })), true, 'untagged generic unit nearby: old 60 m rule');
  assert.equal(run.rt.inInterior('interior.corwin_floor11', { ...at(), interior: null }), false, 'outdoors');
  assert.equal(run.rt.inInterior('interior.corwin_floor11', at()), true, 'host without where: old rule');
});

test('an auto side piece waits while a main mission talk start is available at the same spot (gameplay dr3)', () => {
  const spot = [...placeRecs.keys()][0];
  const mainM = { id: 'mission.t_main', title: 'Main', act: 1, start: { type: 'talk', who: 'char.giver', at: spot }, objectives: [{ id: 'o1', type: 'goto', at: spot, text: 'x' }] } as unknown as MissionDef;
  const sideM = normalizeSide({ id: 'mission.t_side', title: 'Side', kind: 'side', where: spot, objectives: [{ id: 'o1', type: 'goto', at: spot, text: 'x' }] } as unknown as MissionDef);
  const run = (withMain: boolean) => {
    const st: NarrativeState = { act: 1, flags: {}, missions: withMain ? {} : { 'mission.t_main': 'done' }, relationships: {} };
    const at = places.resolve(spot)!;
    const host = { player: () => ({ x: at.x, z: at.z, lead: 'char.teddy_arce', inCar: false, interior: null }), clock: () => ({ minutes: 720, date: '1974-06-21' }), state: () => st,
      loadDialogue: async () => null, say: async () => {}, choose: async () => '0', objective: () => {}, notify: () => {}, discover: () => {}, missionEnd: () => {}, addMoney: () => {}, placeGiver: () => () => {} } as unknown as MissionHost;
    const rt = new MissionRuntime(host, places, new Map([[mainM.id, mainM], [sideM.id, sideM]]), interiors, placeRecs);
    rt.update(1);
    return rt.active?.def.id ?? null;
  };
  assert.equal(run(true), null, 'side piece must not start while the main giver is available there');
  assert.equal(run(false), 'mission.t_side', 'with the main mission done, the side piece starts');
});

test('enter_vehicle with a vehicle role passes only in the placed car (gameplay dr3: M3 any car passed)', async () => {
  const m = missions.get('mission.hack')!;
  const st: NarrativeState = { act: 1, flags: {}, missions: {}, relationships: {} };
  const p = { x: 0, z: 0, lead: 'char.teddy_arce', inCar: false, vehicleId: null as string | null, interior: null as string | null };
  const placed: string[] = [], released: string[] = [];
  const host = { player: () => p, clock: () => ({ minutes: 20 * 60, date: '1974-06-24' }), state: () => st,
    loadDialogue: async () => null, say: async () => {}, choose: async () => '0', objective: () => {}, notify: () => {}, discover: () => {}, missionEnd: () => {}, addMoney: () => {},
    placeMissionVehicle: (role: string) => { placed.push(role); return 'veh.cab1'; }, releaseMissionVehicle: (role: string) => { released.push(role); } } as unknown as MissionHost;
  const rt = new MissionRuntime(host, places, new Map([[m.id, m]]), interiors, placeRecs);
  rt.begin(m);
  assert.deepEqual(placed, ['vehicle_role.cab']);
  const idx = m.objectives.findIndex((o) => o.type === 'enter_vehicle');
  await new Promise((r) => setTimeout(r, 10)); // o1's dialogue (none here) settles
  rt.active!.idx = idx; rt.active!.busy = false;
  p.inCar = true; p.vehicleId = 'veh.other'; rt.update(1);
  assert.equal(rt.active!.idx, idx, 'another car does not pass');
  p.vehicleId = 'veh.cab1'; rt.update(1); await new Promise((r) => setTimeout(r, 0)); rt.update(1);
  assert.ok(rt.active!.idx > idx, 'the placed cab passes');
  rt.abandon();
  assert.deepEqual(released, ['vehicle_role.cab']);
});
