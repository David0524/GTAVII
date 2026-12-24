/**
 * The repeatable jobs (content/activities.json) and the side pieces that begin with them (start type `system`) can all be
 * offered, begun and finished, shift after shift. Real: the runtime, the clock, places, dialogue. Simulated: a player who
 * does what each step asks. STORY_CONTENT=<dir> plays another checkout's content.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Places, type PlaceRec } from '../src/mission/places';
import { MissionRuntime, legVehicle, type MissionDef, type MissionHost, type NarrativeState } from '../src/mission/MissionRuntime';
import { buildShift, isDimNight, specialEditions, type ActivityDef } from '../src/mission/activities';
import { judgePhoto } from '../src/gameplay/missions/photo';

const C = process.env.STORY_CONTENT ?? 'content', read = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8'));
const recs = new Map((read(`${C}/places.json`).places as PlaceRec[]).map((p) => [p.id, p])), interiors = read(`${C}/interiors.json`).interiors as { id: string; address: string }[];
const places = new Places(read('public/data/streets.json'), recs, new Map(read('public/data/world.json').heroes.map((h: { id: string }) => [h.id, h])));
const JOBS = read(`${C}/activities.json`).activities as ActivityDef[];
const PIECES = fs.readdirSync(`${C}/side`).filter((f) => f.endsWith('.json') && f !== 'side_content.json').map((f) => read(`${C}/side/${f}`) as MissionDef).filter((m) => m.start?.type === 'system');
const roles = read(`${C}/vehicle_roles.json`).roles as Record<string, unknown>;
const file = (id: string) => `${C}/dialogue/${id.replace(/^dlg\./, '')}.json`, turn = () => new Promise((r) => setImmediate(r));
const refs = (m: MissionDef) => [m.start.at, m.start.marker, ...m.objectives.flatMap((o) => [o.to, o.at, o.marker, ...(o.route ?? []), o.race?.to])].filter((r): r is string => !!r);
const where = (r: string) => places.resolve(interiors.find((i) => i.id === r)?.address ?? r);

test('every job makes a playable shift, many times over: places, words, cars and people all exist', () => {
  assert.ok(JOBS.length >= 20);
  for (const a of JOBS) for (let n = 0; n < 12; n++) {
    const m = buildShift(a, n, (r) => !!where(r)); assert.ok(m, a.id); assert.ok(!/\{\w+\}/.test(JSON.stringify(m)), `${a.id}: a placeholder left`);
    for (const r of refs(m)) assert.ok(where(r), `${a.id}: nowhere called ${r}`);
    for (const o of m.objectives) {
      if (o.type === 'dialogue') assert.ok(fs.existsSync(file(o.script!)), `${a.id}: ${o.script} is not written`);
      if (o.vehicle) assert.ok(roles[o.vehicle], `${a.id}: ${o.vehicle}`);
      assert.ok((o.text ?? '').length <= 60 && o.text, `${a.id} ${o.id}`);
    }
    assert.equal(new Set(m.objectives.map((o) => o.id)).size, m.objectives.length);
    if (m.start.type === 'talk') assert.match(m.start.who ?? '', /^(char|npc)\./, `${a.id}: nobody to talk to`);
    assert.deepEqual(buildShift(a, n, (r) => !!where(r)), m, 'a save comes back to the same shift');
  }
});

test('shifts differ, and a one-stop job never repeats itself two times running', () => {
  for (const a of JOBS) if (Object.values(a.pool ?? {}).some((p) => p.length > 1)) for (let n = 0; n < 8; n++) if (buildShift(a, 0)!.objectives.length <= 4) assert.notDeepEqual(buildShift(a, n)!.objectives, buildShift(a, n + 1)!.objectives, a.id);
  const cab = JOBS.find((a) => a.id === 'activity.cab_fares')!; assert.equal(buildShift(cab, 0)!.objectives.length, 11); // in the cab, five fares of two legs
  for (let n = 0; n < 30; n++) { const m = buildShift(cab, n)!.rewards!.money!; assert.ok(m >= 15 && m <= 35, `$${m} for five fares at 3 to 7`); }
});

/** Offered at its start, begun there and seen through; the days go by until it is. */
async function play(rt: MissionRuntime, st: NarrativeState, w: { min: number; date: string; weather: string; p: ReturnType<MissionHost['player']>; phone: { x: number; z: number } | null; money: number }, id: string): Promise<string | null> {
  let t = 0; for (; t < 48 * 90 && rt.status(id) !== 'available'; t++) { w.min += 30; if (w.min >= 1440) { w.min -= 1440; w.date = new Date(Date.parse(`${w.date}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10); } }
  if (rt.status(id) !== 'available') return 'never offered';
  const go = (r?: string) => { const q = r ? where(r) : null; if (q) { w.p.x = q.x; w.p.z = q.z; } w.p.interior = r?.startsWith('interior.') ? 'hero' : null; w.p.where = r?.startsWith('interior.') ? { ids: [r], units: [] } : undefined; };
  const m = rt.missions.get(id)!; w.p.lead = m.playAs ?? w.p.lead; w.p.inCar = false; w.phone = m.start.type === 'phone' ? { x: 5, z: 5 } : null; if (w.phone) { go(); w.p.x = 5; w.p.z = 5; } else go(m.start.marker ?? m.start.at);
  for (let k = 0; k < 6 && !rt.active; k++) { rt.checkT = 0; rt.update(0.5); if (!rt.active) { const g = (rt as unknown as { givers: Map<string, { x: number; z: number }> }).givers.get(id); if (!g) continue; w.p.x = g.x; w.p.z = g.z; const near = rt.nearestTalkable(g.x, g.z, 2); assert.equal(near?.id, id, 'the one next to you is the one you talk to'); rt.talk(id); } }
  if (rt.active?.def.id !== id) return `did not begin (${rt.active?.def.id ?? 'nothing did'})`;
  for (let k = 0; k < 3000 && rt.active; k++) {
    const a = rt.active, o = a.def.objectives[a.idx], car = o.type === 'enter_vehicle' ? o.vehicle! : legVehicle(a.def, a.idx); w.p.inCar = !!car; w.p.vehicleId = car;
    const at = o.route ? o.route[a.leg ?? 0] : o.to ?? o.at ?? o.marker; if (o.type !== 'enter_vehicle' && at) go(at); rt.update(0.5); await turn();
  }
  return rt.active ? `stuck at ${rt.active.def.objectives[rt.active.idx].id}` : null;
}
function world(done: string[]) {
  const st: NarrativeState = { act: 2, flags: {}, missions: Object.fromEntries(done.map((d) => [d, 'done'])), relationships: {} };
  const w = { min: 600, date: '1974-07-08', weather: 'clear', phone: null as { x: number; z: number } | null, money: 0, items: new Set<string>(), p: { x: 0, z: 0, lead: 'char.teddy_arce', inCar: false, vehicleId: null as string | null, interior: null as string | null, where: undefined as { ids: string[]; units: string[] } | undefined } };
  const failed: string[] = [], host: MissionHost = {
    player: () => w.p, clock: () => ({ minutes: w.min, date: w.date, weather: w.weather }), state: () => st, loadDialogue: async (id) => read(file(id)), say: async () => {}, choose: async (_p, c) => String(Math.max(0, c.findIndex((x) => !x.disabled))),
    objective: () => {}, notify: () => {}, discover: () => {}, missionEnd: (e) => { if (e.result === 'failed') failed.push(e.reason ?? '?'); }, addMoney: (c) => { w.money += c; }, money: () => 1e6, hasItem: (i) => w.items.has(i), nearestPhone: () => w.phone, placeGiver: () => () => {},
    placeMissionVehicle: (r) => r, missionVehicle: () => ({ x: w.p.x, z: w.p.z, state: 'ok' }), photoBegin: () => true, photoState: () => 'taken', combatBegin: () => true, combatState: () => ({ done: true, failed: null }),
  };
  const rt = new MissionRuntime(host, places, new Map(), interiors, recs); rt.addActivities(JOBS, PIECES); return { rt, st, w, failed };
}
const UNLOCKS = JOBS.map((a) => a.unlockedBy!);

test('each job is offered in its hours, played through, paid, and offered again after its rest', async () => {
  for (const a of JOBS) {
    const { rt, st, w, failed } = world(UNLOCKS); if (a.acts && !a.acts.includes(2)) st.act = a.acts[0];
    for (const m of PIECES) st.missions[m.id] = 'done'; // the special editions are the next test's
    for (let n = 0; n < 2; n++) { const pay = rt.missions.get(a.id)!.rewards!.money!, had = w.money; assert.equal(await play(rt, st, w, a.id), null, `${a.id}, shift ${n + 1}`); assert.equal(w.money - had, pay * 100, `${a.id}'s pay, to the cent`); if (a.cooldownMin) assert.equal(rt.status(a.id), 'done', `${a.id} rests`); }
    assert.equal(st.visits![a.id], 2); assert.deepEqual(failed, []);
  }
});

test('all nine side pieces that wait for a job come up with it and can be finished', async () => {
  assert.equal(specialEditions(PIECES, new Map(JOBS.map((a) => [a.id, a]))).length, PIECES.length); assert.ok(PIECES.length >= 9);
  for (const m of PIECES) {
    const { rt, st, w, failed } = world(UNLOCKS); if (m.acts && !m.acts.includes(2)) st.act = m.acts[0]; for (const f of (m as { requires?: { flags?: string[] } }).requires?.flags ?? []) st.flags[f] = true;
    for (const a of JOBS) (st.visits ??= {})[a.id] = 3; for (const i of m.objectives.map((o) => o.item)) if (i) w.items.add(i);
    for (const o of PIECES) if (o !== m) st.missions[o.id] = 'done';
    for (const f of (m.requires as { flags?: string[] } | undefined)?.flags ?? []) st.flags[f] = true; // what the story has to have brought first (Marked Money: the wire)
    assert.equal(await play(rt, st, w, m.id), null, m.id); assert.equal(st.missions[m.id], 'done'); assert.deepEqual(failed, []);
  }
});

test('nothing is offered before the story opens it, out of its hours, or by the wrong lead', () => {
  const { rt } = world([]); for (const a of JOBS) assert.equal(rt.status(a.id), 'locked', a.id); for (const m of PIECES) if (!m.objectives[0].item) assert.equal(rt.status(m.id), 'locked', m.id);
  const y = world(UNLOCKS); y.w.min = 12 * 60; assert.equal(y.rt.status('activity.cab_fares'), 'locked', 'nights only'); y.w.min = 21 * 60; assert.equal(y.rt.status('activity.cab_fares'), 'available');
  const card = PIECES.find((m) => m.id === 'mission.side_hollis_postcards'); if (card) { assert.equal(y.rt.status(card.id), 'locked', 'no postcard yet'); y.w.items.add('item.hollis_postcard'); assert.equal(y.rt.status(card.id), 'available'); }
});

test('brownout nights: some of July and August, never June, one night the same all through', () => {
  const nights = Array.from({ length: 62 }, (_, i) => new Date(Date.parse('1974-07-01T12:00:00Z') + i * 86_400_000).toISOString().slice(0, 10)).filter((d) => isDimNight(d, 21 * 60));
  assert.ok(nights.length >= 8 && nights.length <= 24, `${nights.length}`); assert.ok(!isDimNight('1974-06-28', 21 * 60)); assert.ok(!isDimNight(nights[0], 15 * 60));
  const next = new Date(Date.parse(`${nights[0]}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10); assert.ok(isDimNight(next, 60), 'after midnight it is still that night');
});

test('a landmark: in the frame, from across the street; not with your back to it', () => {
  const at = { x: 0, z: -60 }, cam = (dir: [number, number, number], z = 0) => ({ origin: [0, 1.6, z] as [number, number, number], dir }), j = (c: ReturnType<typeof cam>) => judgePhoto({ subject: 'loc.x', place: at }, c, () => null, () => false);
  assert.equal(j(cam([0, 0.1, -1])), null); assert.equal(j(cam([0, 0, 1])), 'frame'); assert.equal(j(cam([0, 0, -1], 400)), 'far'); assert.equal(j(cam([0, 0, -1], -55)), 'frame');
});

test('a race for money: won it pays the stake, lost it costs it; late work is paid short', async () => {
  const run = async (id: string, how: (rt: MissionRuntime) => void) => {
    const { rt, w } = world(UNLOCKS); let lost = 0; (rt as unknown as { host: MissionHost }).host.payLead = (_l, c) => { lost += c; };
    const m = rt.missions.get(id)!; w.p.lead = m.playAs!; w.p.inCar = true; rt.begin(m); how(rt);
    for (let k = 0; k < 500 && rt.active; k++) { const a = rt.active, o = a.def.objectives[a.idx], at = where(o.to ?? m.start.at!)!; w.p.x = at.x; w.p.z = at.z; w.p.vehicleId = legVehicle(a.def, a.idx) ?? o.vehicle ?? null; rt.update(0.5); await turn(); }
    assert.equal(rt.active, null); return { got: w.money, lost, pay: m.rewards!.money! * 100 };
  };
  const won = await run('activity.gentlemens_wager', () => {}); assert.equal(won.got, won.pay); assert.equal(won.lost, 0);
  const beat = await run('activity.gentlemens_wager', (rt) => { rt.active!.lostRace = true; }); assert.equal(beat.got, 0); assert.equal(beat.lost, -beat.pay);
  const slow = await run('activity.garment_rush', (rt) => { rt.active!.total = 1e5; }); assert.ok(slow.got > 0 && slow.got < slow.pay);
});

test('a side piece that names its own first place begins there, not at the job\'s', () => {
  const jobs = new Map(JOBS.map((a) => [a.id, a])), p = structuredClone(PIECES.find((m) => m.id === 'mission.side_collections_marked')!);
  p.objectives[0].at = 'W 33rd St & 5th Ave'; assert.deepEqual(specialEditions([p], jobs)[0].start, { type: 'auto', at: 'W 33rd St & 5th Ave' });
  delete p.objectives[0].at; assert.equal(specialEditions([p], jobs)[0].start.at, 'loc.cop_bar');
});
