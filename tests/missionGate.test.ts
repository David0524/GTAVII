/**
 * The mission gate: no objective may finish without the player doing it, and no declared fail type may go unread.
 * It drives the real MissionRuntime over every objective in content/missions and content/side, three ways:
 *  - idle:    the player is nowhere near and does nothing for two minutes. Finishing is a silent pass.
 *  - refused: as idle, but the host cannot spawn the squad, quarry or horse. Finishing is a silent pass too.
 *  - arrived: the player stands on the marker. A photo, tail, chase or escape that finishes on that alone is not playable.
 *  - a `wait`: finishing is its job, so it is held to its `seconds`, and to the player staying near.
 * A mission that ends as failed has not been passed: that is the right answer when a scene cannot be set up.
 * tests/fixtures/mission_debt.json lists what still fails. It must match exactly: a new silent pass fails the test, and
 * so does a fixed one left on the list, so the list can only be brought down to zero. EXEMPT is for cases that are
 * right as they are, each with its reason.
 * To rewrite the list after a fix: MISSION_DEBT=write node --import tsx --test tests/missionGate.test.ts
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Places, type PlaceRec } from '../src/mission/places';
import { speakersOf, type SceneStaging, type StagePerson } from '../src/mission/staging';
import { FAILS_READ, leadAt, MissionRuntime, normalizeSide, type DialogueLine, type MissionDef, type MissionHost, type NarrativeState } from '../src/mission/MissionRuntime';

const DEBT = 'tests/fixtures/mission_debt.json';
const EXEMPT: Record<string, string> = {
  'mission.dusk_on_broadway o7b chase: finishes when its spawn is refused': 'no witness can be placed: it counts as the call being made, the worse outcome for the player, and is logged',
};
/** types whose whole point is something other than reaching the marker */
const NOT_BY_ARRIVING = new Set(['photo', 'follow', 'chase', 'evade']);

/** STORY_CONTENT=<dir>: hold another checkout's content to the same rules (the lists are for this one's) */
const C = process.env.STORY_CONTENT ?? 'content';
const read = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8'));
const placeRecs = new Map((read(`${C}/places.json`).places as PlaceRec[]).map((p) => [p.id, p]));
const places = new Places(read('public/data/streets.json'), placeRecs, new Map(read('public/data/world.json').heroes.map((h: { id: string }) => [h.id, h])));
const interiors = read(`${C}/interiors.json`).interiors as { id: string; address: string; kind?: string }[];
type Def = MissionDef;
const defs = [`${C}/missions`, `${C}/side`].flatMap((dir) => fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort()
  .map((f) => read(`${dir}/${f}`) as Def).filter((m) => m.id && Array.isArray(m.objectives) && m.objectives.length && !m.blockedOn?.length)); // blockedOn: not offered to anyone yet

/** does objective i finish within two minutes? */
function finishes(def: Def, i: number, how: 'idle' | 'refused' | 'arrived' | 'early' | 'walkedOff'): boolean {
  // conditions off: every branch has to be playable, whichever flags lead to it
  const m = normalizeSide({ ...def, objectives: def.objectives.map((o) => ({ ...o, if: undefined, when: undefined })) } as Def), ok = how !== 'refused', o = m.objectives[i];
  let passed = false, role = '', since = 0;
  const p = { x: 1e5, z: 1e5, lead: 'nobody', inCar: false, vehicleId: null, interior: null };
  // a wait for an hour is met an hour before it, as in play; come long after it, the hour counts as past (tests/missionRetry.test.ts)
  const till = o.type === 'wait' && o.until ? o.until.split(':').map(Number) : null, minutes = till ? (till[0] * 60 + till[1] + 1380) % 1440 : 240;
  const st: NarrativeState = { act: 1, flags: {}, missions: {}, relationships: {} };
  const host: MissionHost = {
    player: () => p, clock: () => ({ minutes, date: '1974-06-21' }), state: () => st, loadDialogue: () => new Promise(() => {}),
    say: async () => {}, choose: () => new Promise(() => {}), objective: () => {}, notify: () => {}, discover: () => {}, missionEnd: (e) => { passed = e.result === 'passed'; }, addMoney: () => {},
    combatBegin: () => ok, combatState: () => ({ done: false, failed: null }), systemBegin: () => ok, systemState: () => ({ done: false, failed: null }),
    // someone who does not wait for a player who does nothing: he is off at a walk, or, if he is the one after him, on him
    agentBegin: (a) => { role = a.role; since = 0; }, agentState: () => { since += 0.5; const on = role === 'pursuer'; return ok ? { x: 5e4, z: 5e4, distance: on ? Math.max(1, 18 - since * 3) : 18 + since * 1.4, visible: true, unseenS: 0, closeS: on ? Math.max(0, since - 5) : 0, notice: 0, state: 'walk' } : 'failed'; }, stage: () => () => {}, photoBegin: () => ok, photoState: () => 'pending', witnessBegin: () => ok, witnessOutcome: () => 'pending', witnessInfo: () => ({ timeoutS: 600 }),
  };
  const rt = new MissionRuntime(host, places, new Map([[m.id, m]]), interiors, placeRecs);
  if (how === 'arrived') { const w = rt.resolve(o.to ?? o.at ?? o.marker ?? ''); if (!w) return false; p.x = w.x; p.z = w.z; }
  rt.begin(m, i);
  for (let t = 0, end = how === 'early' ? (o.seconds ?? 10) - 1 : 120; t < end; t += 0.5) {
    rt.update(0.5); if (how === 'walkedOff' && t === 1) p.x += 200;
    if (rt.active?.def !== m || rt.active.idx !== i) return passed || !!rt.active;
  }
  return false;
}

test('every objective needs the player, and every declared fail type is read', () => {
  const found: string[] = [], quiet = console.warn; console.warn = () => {};
  try {
    for (const m of defs) {
      m.objectives.forEach((o, i) => {
        const key = (why: string) => `${m.id} ${o.id} ${o.type}: ${why}`;
        if (o.type === 'wait' && !o.until) {
          if (finishes(m, i, 'early')) found.push(key('ends before its time'));
          if (finishes(m, i, 'walkedOff')) found.push(key('finishes with the player gone'));
        } else if (finishes(m, i, 'idle')) found.push(key('finishes by itself'));
        else if (finishes(m, i, 'refused')) found.push(key('finishes when its spawn is refused'));
        else if (NOT_BY_ARRIVING.has(o.type) && !o.witness && !o.race && finishes(m, i, 'arrived')) found.push(key('finishes on reaching the marker'));
      });
      for (const f of m.fail ?? []) {
        if (f.type === 'timer' ? !f.seconds : !FAILS_READ.has(f.type)) found.push(`${m.id} fail ${f.type}: ${f.type === 'timer' ? 'has no seconds' : 'nothing reads it'}`);
      }
    }
  } finally { console.warn = quiet; }
  const debt = [...new Set(found)].filter((k) => !EXEMPT[k]).sort();
  for (const k of Object.keys(EXEMPT)) assert.ok(found.includes(k), `EXEMPT entry no longer needed: ${k}`);
  if (process.env.MISSION_DEBT === 'write') fs.writeFileSync(DEBT, JSON.stringify(debt, null, 1) + '\n');
  const known = read(DEBT) as string[];
  assert.deepEqual(debt.filter((k) => !known.includes(k)), [], 'new silent passes or unread fail types');
  assert.deepEqual(known.filter((k) => !debt.includes(k)), [], `fixed: take these off ${DEBT}`);
});

test('every dialogue has the people who speak in it, there before it begins', async () => {
  const file = `${C}/scene_staging.json`, staging = new Map(((fs.existsSync(file) ? read(file).scenes : []) as SceneStaging[]).map((x) => [`${x.mission}#${x.objective}`, x])), missing: string[] = [];
  const warn = console.warn; console.warn = () => {};
  for (const def of defs) for (const [i, o] of def.objectives.entries()) {
    const f = `${C}/dialogue/${o.script?.replace(/^dlg\./, '')}.json`; if (o.type !== 'dialogue' || !o.script || !fs.existsSync(f)) continue;
    const m = normalizeSide({ ...def, objectives: def.objectives.map((x) => ({ ...x, if: undefined, when: undefined })) } as Def), lines = read(f).lines as DialogueLine[], here = new Set<string>();
    const st: NarrativeState = { act: 1, flags: {}, missions: {}, relationships: {} }; let anywhere = false;
    const host: MissionHost = { player: () => ({ x: 1e5, z: 1e5, lead: leadAt(m, i) ?? 'nobody', inCar: false, interior: null }), clock: () => ({ minutes: 240, date: '1974-06-21' }), state: () => st, loadDialogue: async () => ({ lines }), say: async () => {}, choose: () => new Promise(() => {}),
      objective: () => {}, notify: () => {}, discover: () => {}, missionEnd: () => {}, addMoney: () => {}, companion: (w) => { here.add(w); return () => here.delete(w); }, staging: (a, b) => staging.get(`${a}#${b}`) ?? null,
      stage: (people: StagePerson[]) => { anywhere = true; for (const p of people) here.add(p.who); return () => {}; } };
    new MissionRuntime(host, places, new Map([[m.id, m]]), interiors, placeRecs).begin(m, i);
    for (let k = 0; k < 4; k++) await new Promise((r) => setImmediate(r));
    const s = staging.get(`${m.id}#${o.id}`), off = new Set([...(s?.offstage ?? []), ...(o.offstage ?? [])]); if (s?.mode === 'voice') continue;
    const lead = leadAt(m, i), need = speakersOf(lines, { flags: {} }).filter((w) => w !== lead && !off.has(w) && !here.has(w));
    if (need.length) missing.push(`${m.id} ${o.id} dialogue: ${anywhere ? 'without' : 'nowhere to stand for'} ${need.join(', ')}`);
  }
  console.warn = warn;
  assert.deepEqual(missing, []);
});

test('an open side job never keeps the story from beginning: its giver comes, the talk is offered, an automatic one starts, and the side job can be taken up again (M11, M12)', async () => {
  const { MissionRuntime } = await import('../src/mission/MissionRuntime'), { Places } = await import('../src/mission/places');
  const at = (x: number) => ({ id: `loc.p${x}`, name: `p${x}`, x, z: 0 });
  const job = (id: string, o: object) => ({ id, title: id, objectives: [{ id: 'o1', type: 'goto', to: 'loc.p900', text: 'go' }], requires: {}, ...o });
  const play = (start: object, talk: boolean) => { const said: string[] = [], put: string[] = [], st = { act: 1, flags: {}, missions: {} as Record<string, string>, relationships: {} };
    const host = { player: () => ({ x: 0, z: 0, lead: 'char.teddy_arce', inCar: false, interior: null }), clock: () => ({ minutes: 800, date: '1974-07-10' }), state: () => st, objective() {}, notify: (t: string) => said.push(t), discover() {}, addMoney() {}, missionEnd() {}, loadDialogue: () => new Promise(() => {}), placeGiver: (w: string) => { put.push(w); return () => {}; } };
    const side = job('side.cart', { kind: 'side', start: { type: 'auto', at: 'nowhere' } }), main = job('mission.m', { number: 11, start });
    const recs = [at(20), at(900)] as never[], places = Object.assign(Object.create(new Places([] as never, new Map(), new Map())), { resolve: (r: string) => (recs as unknown as { id: string }[]).find((q) => q.id === r) ?? null });
    const rt = new MissionRuntime(host as never, places as never, new Map([['side.cart', side], ['mission.m', main]]) as never, [], new Map()) as unknown as { begin(m: unknown): void; update(dt: number): void; talk(id: string): void; active: { def: { id: string } } | null; nearestTalkable(x: number, z: number, r: number): { id: string } | null };
    rt.begin(side); for (let i = 0; i < 4; i++) rt.update(0.6); const offered = rt.nearestTalkable(20, 0, 5)?.id ?? null; if (talk) rt.talk('mission.m'); return { put, offered, said, now: rt.active?.def.id, side: st.missions['side.cart'] }; };
  assert.deepEqual(play({ type: 'talk', who: 'char.rita_haines', at: 'loc.p20' }, true), { put: ['char.rita_haines'], offered: 'mission.m', said: ['side.cart: later'], now: 'mission.m', side: 'available' });
  const a = play({ type: 'auto', at: 'loc.p20' }, false); assert.deepEqual([a.now, a.said, a.side], ['mission.m', ['side.cart: later'], 'available']);
});

test('who waits with a side job of her own steps aside when the scene brings her (M10: two Mrs. Baeks at the shop door)', () => {
  const gone: string[] = [], put: string[] = [], staged: string[] = [];
  const m = { id: 'm', title: 'M', number: 10, start: { type: 'auto', at: 'here' }, objectives: [{ id: 'a', type: 'dialogue', script: undefined, place: 'here', text: 'a' }] } as never;
  const host = { player: () => ({ x: 0, z: 0, lead: 'char.teddy_arce', inCar: false, interior: null }), clock: () => ({ minutes: 800, date: '1974-07-10' }), state: () => ({ act: 1, flags: {}, missions: {}, relationships: {} }), objective() {}, notify() {}, discover() {}, addMoney() {}, missionEnd() {}, loadDialogue: () => new Promise(() => {}),
    staging: () => ({ people: [{ who: 'char.mi_sook_baek' }] }), stage: (l: { who: string }[]) => { staged.push(...l.map((q) => q.who)); return () => {}; } };
  const rt = new MissionRuntime(host as never, new Places([] as never, new Map(), new Map()), new Map([['m', m]]) as never, [], new Map()) as unknown as { givers: Map<string, { remove(): void; x: number; z: number; who: string }>; begin(m: unknown): void };
  for (const [id, who] of [['side.a', 'char.mi_sook_baek'], ['side.b', 'char.sam_feld']]) { put.push(who); rt.givers.set(id, { remove: () => { gone.push(who); }, x: 0, z: 0, who }); }
  rt.begin(m); assert.deepEqual(staged, ['char.mi_sook_baek']); assert.deepEqual(gone, ['char.mi_sook_baek'], 'she, and nobody else'); assert.ok(rt.givers.has('side.b'));
});

test('the map shows where the story goes on, at the door of the room he waits in; side jobs, and what is not open yet, are not on it (M11: Rita is in her bar, the marked corner was empty)', () => {
  const def = (id: string, o: object = {}) => ({ id, title: id.toUpperCase(), number: 11, start: { type: 'talk', who: 'char.rita_haines', at: 'street' }, objectives: [{ id: 'a', type: 'dialogue', marker: 'interior.bar', text: 'a' }], ...o });
  const host = { player: () => ({ x: 0, z: 0, lead: 'char.teddy_arce', inCar: false, interior: null }), clock: () => ({ minutes: 800, date: '1974-07-10' }), state: () => ({ act: 1, flags: {}, missions: { m: 'available', later: 'locked', s: 'available' }, relationships: {} }), objective() {}, notify() {}, discover() {}, addMoney() {}, missionEnd() {}, room: () => ({ x: 30, z: 4, exact: true }), stagedAt: () => null, stage: () => () => {}, staging: () => ({ people: [{ who: 'char.rita_haines' }] }) };
  const rt = new MissionRuntime(host as never, new Places([] as never, new Map(), new Map()), new Map([['m', def('m')], ['s', def('s', { kind: 'side' })]]) as never, [{ id: 'interior.bar', address: 'x' }], new Map());
  (rt as unknown as { where(r?: string): unknown }).where = (r?: string) => (r === 'street' ? { x: 0, z: 0, name: '' } : r === 'interior.bar' ? { x: 30, z: 4, name: '' } : null);
  assert.deepEqual(rt.startMarkers().map((q) => [q.id, q.x, q.z]), [['m', 30, 4]]);
});

test('a story job that is only out of its hours stays on the map, with the hours (after a death at 7 PM it is 1 AM, and the star was gone); one whose day has not come, or that waits for another job, is not on it', () => {
  const def = (id: string, requires: object) => ({ id, title: id, number: 3, start: { type: 'talk', who: 'char.delroy_tate', at: 'stand' }, objectives: [], requires });
  const at = (minutes: number, date: string) => {
    const host = { player: () => ({ x: 0, z: 0, lead: 'char.teddy_arce', inCar: false, interior: null }), clock: () => ({ minutes, date }), state: () => ({ act: 1, flags: {}, missions: {}, relationships: {} }), objective() {}, notify() {} };
    const rt = new MissionRuntime(host as never, new Places([] as never, new Map(), new Map()), new Map([['hack', def('hack', { dateRange: ['1974-06-24', '1974-06-24'], timeWindow: ['19:00', '23:00'] })], ['next', def('next', { missionsDone: ['hack'], timeWindow: ['08:00', '10:00'] })]]) as never, [], new Map());
    (rt as unknown as { where(r?: string): unknown }).where = () => ({ x: 5, z: 6, name: '' }); return rt.startMarkers().map((q) => [q.id, q.window]);
  };
  const star = [['hack', ['19:00', '23:00']]];
  assert.deepEqual(at(1145, '1974-06-24'), star); assert.deepEqual(at(65, '1974-06-25'), star); assert.deepEqual(at(540, '1974-06-24'), star); assert.deepEqual(at(1145, '1974-06-21'), []);
});

test('he stands where a story job begins, hours too soon: he is asked once whether he waits, and the clock goes to its hour; far off, in a car, or on the right hour he is not', async () => {
  const run = async (minutes: number, me: { x: number; inCar?: boolean }, yes = true, film = false) => {
    const asked: string[] = [], set: string[] = []; const p = { x: me.x, z: 0, lead: 'char.teddy_arce', inCar: !!me.inCar, interior: null };
    const host = { player: () => p, clock: () => ({ minutes, date: '1974-06-24' }), state: () => ({ act: 1, flags: {}, missions: {}, relationships: {} }), objective() {}, notify() {}, covered: () => film,
      askWait: async (id: string, _t: string, from: string) => { asked.push(`${id} ${from}`); return yes; }, waitTo: (t: string) => { set.push(t); } };
    const m = { id: 'hack', title: 'Hack', number: 3, start: { type: 'talk', who: 'char.delroy_tate', at: 'stand' }, objectives: [], requires: { timeWindow: ['19:00', '23:00'] } };
    const rt = new MissionRuntime(host as never, new Places([] as never, new Map(), new Map()), new Map([['hack', m]]) as never, [], new Map()); (rt as unknown as { where(r?: string): unknown }).where = () => ({ x: 0, z: 0, name: '' });
    for (let i = 0; i < 6; i++) { rt.update(0.6); await Promise.resolve(); } return { asked, set, p, rt };
  };
  let r = await run(65, { x: 5 }); assert.deepEqual([r.asked, r.set], [['hack 19:00'], ['19:00']]);
  r = await run(65, { x: 5 }, false); assert.deepEqual([r.asked, r.set], [['hack 19:00'], []], 'no: not again while he stays');
  r.p.x = 60; r.rt.update(0.6); r.p.x = 5; r.rt.update(0.6); assert.equal(r.asked.length, 2, 'he came back');
  assert.deepEqual((await run(65, { x: 5 }, true, true)).asked, [], 'not over a film');
  assert.deepEqual((await run(65, { x: 30 })).asked, []); assert.deepEqual((await run(65, { x: 5, inCar: true })).asked, []); assert.deepEqual((await run(1150, { x: 5 })).asked, []);
});

test("somebody with a side job at the kitchen table: E is theirs, the chair does not offer to wait (the_pot)", () => {
  const st = { act: 2, flags: {}, missions: {}, relationships: {} }, me = { x: 0, z: 0 }, d = { id: 'mission.side_x', kind: 'side', title: 'X', start: { type: 'talk', who: 'char.carmen_arce', at: 'here' }, checkpoints: [], objectives: [{ id: 'a', type: 'goto', to: 'here', text: 'x' }] };
  const host = { player: () => ({ ...me, lead: 'char.teddy_arce', inCar: false, interior: null }), clock: () => ({ minutes: 800, date: '1974-07-30' }), state: () => st, objective() {}, notify() {}, discover() {}, addMoney() {}, missionEnd() {}, loadDialogue: () => new Promise(() => {}), placeGiver: () => () => {} };
  const rt = new MissionRuntime(host as never, Object.assign(Object.create(new Places([] as never, new Map(), new Map())), { resolve: () => ({ id: 'here', name: 'here', x: 3, z: 0 }) }), new Map([[d.id, d]]) as never, [], new Map()); for (let i = 0; i < 4; i++) rt.update(0.6);
  assert.equal(rt.mayShop(), true, 'three metres off: the counter'); me.x = 1.5; assert.equal(rt.mayShop(), false, 'before her: not the menu'); me.x = 0;
  assert.equal(rt.waitsHere(), true); me.x = 40; assert.equal(rt.waitsHere(), false);
});

test('a talk of the street he has walked away from keeps nobody of the story waiting (M13: the cart vendors talked on, and Earl was not at his stand)', async () => {
  const { MissionRuntime } = await import('../src/mission/MissionRuntime'), { Places } = await import('../src/mission/places'), p = { x: 0, z: 0, lead: 'char.teddy_arce', inCar: false, interior: null }, put: string[] = [], said: string[] = [];
  const host = { player: () => p, clock: () => ({ minutes: 800, date: '1974-07-10' }), state: () => ({ act: 1, flags: {}, missions: {}, relationships: {} }), objective() {}, notify: (t: string) => said.push(t), discover() {}, addMoney() {}, missionEnd() {}, loadDialogue: () => new Promise(() => {}), placeGiver: (w: string) => { put.push(w); return () => {}; } };
  const side = { id: 's', title: 'S', kind: 'side', start: { type: 'auto', at: 'nowhere' }, requires: {}, objectives: [{ id: 'o1', type: 'dialogue', script: 'dlg.x', text: 'a' }] }, main = { id: 'm', title: 'M', number: 13, start: { type: 'talk', who: 'char.earl_poole', at: 'stand' }, requires: {}, objectives: [] };
  const rt = new MissionRuntime(host as never, new Places([] as never, new Map(), new Map()), new Map([['s', side], ['m', main]]) as never, [], new Map()) as unknown as { begin(m: unknown): void; update(dt: number): void; active: { busy: boolean } | null; where(r?: string): unknown };
  rt.where = (r?: string) => (r === 'stand' ? { x: 700, z: 0, name: '' } : null); rt.begin(side); for (let i = 0; i < 6; i++) rt.update(0.6);
  assert.equal(rt.active?.busy, true); p.x = 40; for (let i = 0; i < 4; i++) rt.update(0.6); assert.ok(rt.active, 'a few steps aside: it goes on'); p.x = 698; for (let i = 0; i < 6; i++) rt.update(0.6);
  assert.deepEqual([rt.active, said, put], [null, ['S: later'], ['char.earl_poole']]);
});

test('a street game he has only walked past lets him go; one he has begun to play does not', () => {
  const play = (first: object[]) => { const at = { x: 0 }, st = { act: 1, flags: {}, missions: {} as Record<string, string>, relationships: {} }, rec = { id: 'loc.p0', name: 'p0', x: 0, z: 0 };
    const host = { player: () => ({ x: at.x, z: 0, lead: 'char.teddy_arce', inCar: false, interior: null }), clock: () => ({ minutes: 800, date: '1974-07-10' }), state: () => st, objective() {}, notify() {}, discover() {}, addMoney() {}, missionEnd() {}, loadDialogue: () => new Promise(() => {}), placeGiver: () => () => {} };
    const def = { id: 'side.monte', title: 'Monte', kind: 'side', requires: {}, start: { type: 'auto', at: 'loc.p0' }, objectives: [...first, { id: 'o2', type: 'wait', text: 'Watch', seconds: 15 }] }, places = Object.assign(Object.create(new Places([] as never, new Map(), new Map())), { resolve: (r: string) => (r === 'loc.p0' ? rec : null) });
    const rt = new MissionRuntime(host as never, places as never, new Map([['side.monte', def]]) as never, [], new Map()) as unknown as { begin(m: unknown): void; update(dt: number): void; active: unknown }, go = (x: number) => { at.x = x; for (let i = 0; i < 4; i++) rt.update(0.6); return !!rt.active; };
    rt.begin(def); return [go(0), go(40), go(80), st.missions['side.monte'] === 'available'];
  };
  assert.deepEqual(play([]), [true, true, false, true]); assert.deepEqual(play([{ id: 'o1', type: 'goto', to: 'loc.p0', radius: 20 }]).slice(0, 3), [true, true, true]);
});

test('a story job that begins and one that is done lay a small police case aside; a side job does not (M1\'s clerk telephones, M2 begins in the same lobby)', () => {
  const run = (kind: 'main' | 'side') => { let n = 0; const st = { act: 1, flags: {}, missions: {} as Record<string, string>, relationships: {} };
    const host = { settleLaw: () => { n++; }, player: () => ({ x: 0, z: 0, lead: 'char.teddy_arce', inCar: false, interior: null }), clock: () => ({ minutes: 800, date: '1974-07-10' }), state: () => st, objective() {}, notify() {}, discover() {}, addMoney() {}, missionEnd() {}, loadDialogue: () => new Promise(() => {}), placeGiver: () => () => {} };
    const def = { id: `${kind}.a`, title: 'A', ...(kind === 'side' ? { kind } : { number: 2 }), requires: {}, start: { type: 'talk', at: 'loc.p0' }, objectives: [{ id: 'o1', type: 'goto', to: 'loc.p0', radius: 20 }] }, places = Object.assign(Object.create(new Places([] as never, new Map(), new Map())), { resolve: () => ({ id: 'loc.p0', name: 'p0', x: 0, z: 0 }) });
    const rt = new MissionRuntime(host as never, places as never, new Map([[def.id, def]]) as never, [], new Map()) as unknown as { begin(m: unknown): void; update(dt: number): void; active: unknown }; rt.begin(def); const begun = n; for (let i = 0; i < 6 && rt.active; i++) rt.update(0.6); return [begun, n, !!rt.active]; };
  assert.deepEqual(run('main'), [1, 2, false]); assert.deepEqual(run('side'), [0, 0, false]);
});

test('a job has just been passed where the next one begins: no card comes up over it; he is asked when he has been away, or at the desk', async () => {
  const asked: string[] = [], p = { x: 5, z: 0, lead: 'char.teddy_arce', inCar: false, interior: null }, ends: string[] = [];
  const host = { player: () => p, clock: () => ({ minutes: 65, date: '1974-06-24' }), state: () => st, objective() {}, notify() {}, discover() {}, addMoney() {}, missionEnd: () => { ends.push('end'); }, askWait: async (id: string) => { asked.push(id); return false; }, waitTo() {} }, st = { act: 1, flags: {}, missions: {} as Record<string, string>, relationships: {} };
  const one = { id: 'one', title: 'One', number: 1, start: { type: 'talk', at: 'x' }, objectives: [{ id: 'a', type: 'wait', seconds: 1, text: 'w' }] }, next = { id: 'next', title: 'Next', number: 2, start: { type: 'talk', who: 'char.d', at: 'x' }, objectives: [], requires: { timeWindow: ['19:00', '23:00'] } };
  const rt = new MissionRuntime(host as never, new Places([] as never, new Map(), new Map()), new Map([['one', one], ['next', next]]) as never, [], new Map()); (rt as unknown as { where(r?: string): unknown }).where = () => ({ x: 0, z: 0, name: '' });
  rt.begin(one as never); const run = async (s: number) => { for (let t = 0; t < s; t += 0.5) { rt.update(0.5); await Promise.resolve(); } };
  await run(30); assert.equal(ends.length, 1); assert.deepEqual(asked, []); assert.ok(rt.waitHere()); assert.deepEqual(asked, ['next']); p.x = 60; await run(2); p.x = 5; await run(2); assert.equal(asked.length, 2); p.x = 90; assert.equal(rt.waitHere(), false);
});

test('the talk of a walk waits while he is in a shop: the line ends, a word when he is back two seconds, then the next line; nothing lost, nothing twice', async () => {
  const st = { act: 1, flags: {}, missions: {} as Record<string, string>, relationships: {} }, said: string[] = []; let apart = false, x = 0; const flush = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };
  const host = { walkApart: () => apart, walkResume: async () => { said.push('resume'); }, say: async (l: { id: string }) => { said.push(l.id); if (l.id === 'l2') apart = true; }, player: () => ({ x, z: 0, lead: 'char.teddy_arce', inCar: false, interior: null }), clock: () => ({ minutes: 800, date: '1974-07-10' }), state: () => st, objective() {}, notify() {}, discover() {}, addMoney() {}, missionEnd() {}, placeGiver: () => () => {},
    loadDialogue: async () => ({ id: 'dlg.w', lines: ['l1', 'l2', 'l3', 'l4'].map((id) => ({ id, speaker: 'char.b', text: id })) }) };
  const def = { id: 'mission.w', title: 'W', number: 1, requires: {}, start: { type: 'talk', at: 'loc.p0' }, objectives: [{ id: 'o1', type: 'goto', route: ['loc.p0', 'loc.p0', 'loc.p900'], dialogue: ['dlg.w'] }] }, places = Object.assign(Object.create(new Places([] as never, new Map(), new Map())), { resolve: (r: string) => ({ id: r, name: r, x: r === 'loc.p900' ? 900 : 0, z: 0 }) });
  const rt = new MissionRuntime(host as never, places as never, new Map([[def.id, def]]) as never, [], new Map()) as unknown as { begin(m: unknown): void; update(dt: number): void }; rt.begin(def);
  for (let i = 0; i < 10; i++) { rt.update(0.5); await flush(); } assert.deepEqual(said, ['l1', 'l2']); apart = false; rt.update(0.5); await flush(); assert.equal(said.length, 2, 'not at once'); for (let i = 0; i < 6; i++) { rt.update(0.5); await flush(); } assert.deepEqual(said, ['l1', 'l2', 'resume', 'l3', 'l4']); void x;
});

test('a side job\'s last talk is at her stand, not wherever he took his last picture (Fire-Escape Gardens)', async () => {
  const st = { act: 2, flags: {}, missions: {}, relationships: {} }, me = { x: 700, z: 0 }, asked: string[] = [], shown: { text?: string; target?: { x: number } }[] = [];
  const d = { id: 'mission.side_y', kind: 'side', title: 'Y', start: { type: 'auto', at: 'far' }, checkpoints: [], objectives: [{ id: 'a', type: 'dialogue', script: 'dlg.y', place: 'loc.stand', text: 'Show her' }] };
  const host = { player: () => ({ ...me, lead: 'char.teddy_arce', inCar: false, interior: null }), clock: () => ({ minutes: 800, date: '1974-07-30' }), state: () => st, objective: (o: object) => shown.push(o), notify() {}, discover() {}, addMoney() {}, missionEnd() {}, loadDialogue: (s: string) => { asked.push(s); return new Promise(() => {}); }, placeGiver: () => () => {} };
  const rt = new MissionRuntime(host as never, Object.assign(Object.create(new Places([] as never, new Map(), new Map())), { resolve: (r: string) => (r === 'loc.stand' ? { id: r, name: 'Moretti', x: 0, z: 0 } : null) }), new Map([[d.id, d]]) as never, [], new Map());
  rt.begin(d as never); const go = async (n: number) => { for (let i = 0; i < n; i++) { rt.update(0.6); await new Promise((r) => setImmediate(r)); } }; await go(200); assert.deepEqual(asked, []); assert.equal(shown.at(-1)?.target?.x, 0); me.x = 30; await go(6); assert.deepEqual(asked, [], 'up to her'); me.x = 8; await go(6); assert.deepEqual(asked, ['dlg.y']);
});
