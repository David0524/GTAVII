/** A retry goes on where the step began, on its floor, not where the hospital left him. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MissionRuntime, type MissionDef, type MissionHost } from '../src/mission/MissionRuntime';
import { Places } from '../src/mission/places';

test('knocked out on eleven: Retry puts him back on eleven, where that step began', async () => {
  const def = { id: 'm', title: 'M', start: { type: 'auto' }, checkpoints: ['b'], objectives: [{ id: 'a', type: 'wait', seconds: 1, text: 'a' }, { id: 'b', type: 'combat', mode: 'melee', targets: [], text: 'b' }, { id: 'c', type: 'wait', seconds: 9, text: 'c' }] } as unknown as MissionDef;
  const p = { x: 5, y: 0, z: 5, lead: 'char.teddy_arce', inCar: false, interior: null }, back: { x: number; y: number }[] = [], fights: { level?: string }[] = [];
  const host = { player: () => p, clock: () => ({ minutes: 1, date: '1974-06-24' }), state: () => ({ act: 1, flags: {}, missions: {}, relationships: {} }), objective() {}, notify() {}, discover() {}, addMoney() {}, missionEnd() {}, combatBegin: (o: { level?: string }) => { fights.push(o); return true; }, combatState: () => ({ remaining: 1 }), combatEnd() {}, putBack: (q: { x: number; y: number }) => { back.push(q); } } as unknown as MissionHost;
  const rt = new MissionRuntime(host, new Places([] as never, new Map(), new Map()), new Map([['m', def]]), [], new Map()); const run = async (s: number) => { for (let t = 0; t < s; t += 0.5) { rt.update(0.5); await new Promise((r) => setImmediate(r)); } };
  rt.begin(def); Object.assign(p, { x: 40, y: 45.4 }); await run(4); assert.equal(fights.length, 1); assert.equal(fights[0].level, 'normal', 'no number, no act: neither easy nor hard'); const at = { ...p };
  Object.assign(p, { x: 44, y: 45.4 }); (rt as unknown as { fail(r: string): void }).fail('player_down'); Object.assign(p, { x: -600, y: 0 }); assert.ok(rt.retry()); assert.deepEqual([back.at(-1)?.x, back.at(-1)?.y], [at.x, 45.4]);
});

test('Retry asks for the step\'s own save; a step first reached after a retry has a place and a save of its own', async () => {
  const def = { id: 'm', title: 'M', start: { type: 'auto' }, checkpoints: ['b', 'c'], objectives: [{ id: 'a', type: 'wait', seconds: 1, text: 'a' }, { id: 'b', type: 'wait', seconds: 2, text: 'b' }, { id: 'c', type: 'wait', seconds: 90, text: 'c' }] } as unknown as MissionDef;
  const p = { x: 5, y: 0, z: 5, lead: 'char.teddy_arce', inCar: false, interior: null }, back: number[] = [], saved: string[] = [], asked: string[] = [], now = { minutes: 1290, date: '1974-06-22' };
  const host = { player: () => p, clock: () => ({ ...now }), setClock: (c: typeof now) => Object.assign(now, c), state: () => ({ act: 1, flags: {}, missions: {}, relationships: {} }), objective() {}, notify() {}, discover() {}, addMoney() {}, missionEnd() {}, putBack: (at: { x: number }) => back.push(at.x), stepCheckpoint: (k: string) => saved.push(k), retryStep: (k: string) => { asked.push(k); return true; } } as unknown as MissionHost;
  const rt = new MissionRuntime(host, new Places([] as never, new Map(), new Map()), new Map([['m', def]]), [], new Map()), fail = () => (rt as unknown as { fail(r: string): void }).fail('player_down'); const until = async (i: number) => { for (let t = 0; t < 60 && rt.active?.idx !== i; t++) { rt.update(0.5); await new Promise((r) => setImmediate(r)); } assert.equal(rt.active?.idx, i); };
  rt.begin(def); p.x = 10; await until(1); assert.deepEqual(saved, ['m#0', 'm#1']); fail(); Object.assign(now, { minutes: 243, date: '1974-06-23' }); /* six hours in the hospital */ assert.ok(rt.retry()); assert.deepEqual(now, { minutes: 1290, date: '1974-06-22' }, 'and the hour'); assert.deepEqual(asked, ['m#1']); assert.deepEqual(saved, ['m#0', 'm#1'], 'the save of that step is kept as it was');
  p.x = 20; await until(2); assert.deepEqual(saved, ['m#0', 'm#1', 'm#2']); p.x = 99; fail(); assert.ok(rt.retry()); assert.deepEqual(asked, ['m#1', 'm#2']); assert.deepEqual(back, [10, 20]);
});

test('a wait for an hour: asked before it, over at once when he comes late, still asked half a day before', async () => {
  for (const [minutes, asks] of [[1330, 1], [1395, 0], [120, 0], [600, 1]] as const) {
    const def = { id: 'm', title: 'M', start: { type: 'auto' }, objectives: [{ id: 'a', type: 'wait', until: '23:00', text: 'a' }, { id: 'b', type: 'wait', seconds: 90, text: 'b' }] } as unknown as MissionDef; let n = 0;
    const p = { x: 5, y: 0, z: 5, lead: 'char.teddy_arce', inCar: false, interior: null };
    const host = { player: () => p, clock: () => ({ minutes, date: '1974-07-17' }), state: () => ({ act: 2, flags: {}, missions: {}, relationships: {} }), objective() {}, notify() {}, discover() {}, addMoney() {}, missionEnd() {}, waitTo() {}, askWait: () => { n++; return new Promise(() => {}); } } as unknown as MissionHost;
    const rt = new MissionRuntime(host, new Places([] as never, new Map(), new Map()), new Map([['m', def]]), [], new Map()); rt.begin(def); for (let t = 0; t < 10; t++) { rt.update(0.5); await new Promise((r) => setImmediate(r)); }
    assert.equal(n, asks, `at ${minutes}`); assert.equal(rt.active?.idx, asks ? 0 : 1, `at ${minutes}`);
  }
});

test('a night job stays open past midnight and opens again every evening until it is done; the calendar runs on', async () => {
  const { worldClock, advance } = await import('../src/world/Clock'); const was = { ...worldClock }, def = { id: 'n', title: 'N', number: 13, start: { type: 'talk' }, requires: { dateRange: ['1974-07-17', '1974-07-17'], timeWindow: ['22:00', '03:00'] }, objectives: [] } as unknown as MissionDef, st = { act: 2, flags: {}, missions: {} as Record<string, string>, relationships: {} };
  const rt = new MissionRuntime({ player: () => ({ x: 0, z: 0, lead: 'a' }), clock: () => ({ minutes: worldClock.minutes, date: worldClock.date }), state: () => st } as unknown as MissionHost, new Places([] as never, new Map(), new Map()), new Map([['n', def]]), [], new Map());
  try {
    Object.assign(worldClock, { date: '1974-07-17', minutes: 23 * 60 + 30, paused: false }); const pass = (m: number) => advance(m);
    assert.equal(rt.status('n'), 'available'); pass(72); assert.equal(worldClock.date, '1974-07-18'); assert.equal(rt.status('n'), 'available', 'at 0:42'); pass(180); assert.equal(rt.status('n'), 'locked', 'after three'); pass(19 * 60); assert.equal(rt.status('n'), 'available', 'the next evening');
    pass(24 * 60); assert.equal(worldClock.date, '1974-07-19', 'no day comes twice'); assert.equal(rt.status('n'), 'available', 'and another evening on'); assert.equal(rt.pinnedDate(), '1974-07-17', 'the day the story names');
  } finally { Object.assign(worldClock, was); }
});

test('nothing begins by itself while he is asked to try again, and Retry drops what did', () => {
  const mk = (id: string, x: object) => ({ id, title: id, start: { type: 'auto' }, objectives: [{ id: 'o1', type: 'wait', seconds: 90, text: 'a' }], ...x }) as unknown as MissionDef, story = mk('m', { number: 13, start: { type: 'talk' } }), side = mk('s', { kind: 'side' });
  const host = { player: () => ({ x: 0, y: 0, z: 0, lead: 'a', inCar: false, interior: null }), clock: () => ({ minutes: 1, date: '1974-07-17' }), state: () => ({ act: 2, flags: {}, missions: {}, relationships: {} }), objective() {}, notify() {}, discover() {}, addMoney() {}, missionEnd() {} } as unknown as MissionHost;
  const rt = new MissionRuntime(host, new Places([] as never, new Map(), new Map()), new Map([['m', story], ['s', side]]), [], new Map()), fail = () => (rt as unknown as { fail(r: string): void }).fail('Spotted');
  rt.begin(story); fail(); assert.equal(rt.beginTriggered('s'), false, 'the card is up'); assert.ok(rt.retry()); assert.equal(rt.active?.def.id, 'm');
  fail(); rt.begin(side); assert.ok(rt.retry(), 'a small job was on'); assert.equal(rt.active?.def.id, 'm'); fail(); for (let t = 0; t < 26; t++) rt.update(1); assert.ok(rt.beginTriggered('s'), 'later the street is itself again');
});

test('a small job that began on the way steps back where a story job waits, unless he is at what it wants', () => {
  const p = { x: 0, y: 0, z: 0, lead: 'a', inCar: false, interior: null }, st = { act: 2, flags: {}, missions: {} as Record<string, string>, relationships: {} }, said: string[] = [], spots: Record<string, { x: number; z: number }> = { story: { x: 600, z: 0 }, poster: { x: 0, z: 0 }, office: { x: 0, z: 300 } };
  const story = { id: 'm', title: 'M', number: 14, start: { type: 'talk', at: 'story', who: 'char.w' }, objectives: [{ id: 'o1', type: 'goto', to: 'office' }] } as unknown as MissionDef, side = { id: 's', title: 'Wanted', kind: 'side', start: { type: 'auto', at: 'poster' }, objectives: [{ id: 'o1', type: 'goto', to: 'office' }] } as unknown as MissionDef;
  const host = { player: () => p, clock: () => ({ minutes: 700, date: '1974-07-18' }), state: () => st, objective() {}, notify: (t: string) => { said.push(t); }, discover() {}, addMoney() {}, missionEnd() {}, placeGiver: () => () => {} } as unknown as MissionHost;
  const rt = new MissionRuntime(host, new Places([] as never, new Map(), new Map()), new Map([['s', side], ['m', story]]), [], new Map()); (rt as unknown as { where(r?: string): unknown }).where = (r?: string) => (r && spots[r]) || null; const run = (s: number) => { for (let t = 0; t < s; t += 0.5) rt.update(0.5); };
  run(1); assert.equal(rt.active?.def.id, 's'); p.x = 400; run(1); assert.equal(rt.active?.def.id, 's', 'still far from the story'); p.x = 520; run(2); assert.equal(rt.active, null); assert.deepEqual(said, ['Wanted: later']); assert.equal(st.missions.s, 'available'); assert.ok(rt.nearestTalkable(600, 0, 5), 'and he who gives the story job is there');
  Object.assign(p, { x: 0, z: 0 }); run(1); spots.story = { x: 40, z: 280 }; p.z = 260; run(2); assert.equal(rt.active?.def.id, 's', 'at the small job\'s own place it stays');
});

test('a scene with a car of its own: it is parked there once, stays over the steps after it, and goes with the job; the lead is put where he can watch', async () => {
  const p = { x: 0, y: 0, z: 0, lead: 'char.d', inCar: false, interior: null }, log: string[] = [], at = { x: 100, z: 0 };
  const def = { id: 'm', title: 'M', number: 18, start: { type: 'talk' }, objectives: [{ id: 'a', type: 'switch_to', character: 'char.e', cut: 'hard', at: 'spot' }, { id: 'b', type: 'dialogue', script: 'dlg.b', place: 'spot', text: 'b' }, { id: 'c', type: 'wait', seconds: 90, text: 'c' }] } as unknown as MissionDef;
  const host = { player: () => p, clock: () => ({ minutes: 1, date: '1974-07-26' }), state: () => ({ act: 2, flags: {}, missions: {}, relationships: {} }), objective() {}, notify() {}, discover() {}, addMoney() {}, missionEnd() {}, say: async () => {}, loadDialogue: async () => ({ id: 'dlg.b', lines: [] }),
    staging: (_m: string, o: string) => (o === 'b' ? { mission: 'm', objective: 'b', people: [{ who: 'char.x' }], watch: 16, car: { paint: '#00ff00' } } : null), stage: () => () => {}, stagedAt: () => ({ x: 100, y: 0, z: 0 }), watchSpot: (x: number, z: number, m: number) => ({ x: x - m, z }),
    sceneCar: (c: { id: string; x: number; paint?: number }) => { log.push(`car ${c.x} ${c.paint}`); return 'v'; }, sceneCarGone: () => { log.push('gone'); }, switchLead: async (lead: string, to: { x: number; z: number }) => { log.push(`to ${to.x}`); Object.assign(p, to, { lead }); return true; } } as unknown as MissionHost;
  const rt = new MissionRuntime(host, new Places([] as never, new Map(), new Map()), new Map([['m', def]]), [], new Map()); (rt as unknown as { where(r?: string): unknown }).where = (r?: string) => (r === 'spot' ? { ...at, name: 'x' } : null);
  rt.begin(def); for (let t = 0; t < 12; t++) { rt.update(0.5); await new Promise((r) => setImmediate(r)); }
  assert.equal(rt.active?.idx, 2, 'the scene played from 16 m off'); assert.deepEqual(log, ['car 100 65280', 'to 84'], 'the car first, then he sees it'); (rt as unknown as { fail(r: string): void }).fail('x'); assert.deepEqual(log.slice(2), ['gone']);
});

test('a small job is on and he talks to somebody of the story: the story begins, the small one waits; a story job is never dropped for another', () => {
  const st = { act: 2, flags: {}, missions: {} as Record<string, string>, relationships: {} }, said: string[] = [], mk = (id: string, x: object) => ({ id, title: id, start: { type: 'talk' }, objectives: [{ id: 'o1', type: 'wait', seconds: 90, text: 'a' }], ...x }) as unknown as MissionDef;
  const host = { player: () => ({ x: 0, y: 0, z: 0, lead: 'a', inCar: false, interior: null }), clock: () => ({ minutes: 1, date: '1974-07-18' }), state: () => st, objective() {}, notify: (t: string) => { said.push(t); }, discover() {}, addMoney() {}, missionEnd() {} } as unknown as MissionHost;
  const side = mk('s', { kind: 'side' }), a = mk('a', { number: 14 }), b = mk('b', { number: 15 }), rt = new MissionRuntime(host, new Places([] as never, new Map(), new Map()), new Map([['s', side], ['a', a], ['b', b]]), [], new Map());
  const g = (rt as unknown as { givers: Map<string, object> }).givers; for (const k of ['a', 's']) g.set(k, { x: k === 'a' ? 1 : 0.5, z: 0, who: k, remove() {} });
  assert.equal(rt.nearestTalkable(0, 0, 2)?.id, 'a', 'both in reach: the story, though the other stands nearer (Bernard and Mrs. Pruitt, M21)'); assert.equal(rt.nearestTalkable(-1.2, 0, 2)?.id, 's', 'only the other in reach'); rt.begin(side); assert.equal(rt.nearestTalkable(0, 0, 2)?.id, 'a', 'the story may interrupt, another small one not'); rt.talk('a'); assert.equal(rt.nearestTalkable(0, 0, 2), null, 'in a story job nobody offers one'); assert.equal(rt.active?.def.id, 'a'); assert.deepEqual(said, ['s: later']); assert.equal(st.missions.s, 'available'); rt.talk('b'); assert.equal(rt.active?.def.id, 'a');
});

test('an office on the eleventh floor is not entered in the street lobby: up first, and the words say so', async () => {
  const p = { x: 0, y: 8, z: 0, lead: 'a', inCar: false, interior: 'interior.o', where: { ids: ['interior.o', 'interior.o', 'lobby'] } }, hud: string[] = [], flags: Record<string, boolean> = { wire: true };
  const def = { id: 'm', title: 'M', number: 21, start: { type: 'talk' }, objectives: [{ id: 'a', type: 'enter_interior', marker: 'interior.o', text: 'in' }, { id: 'b', type: 'wait', seconds: 90, place: 'interior.o', room: 'corridor', if: 'burned', text: 'b' }, { id: 'c', type: 'wait', seconds: 90, place: 'interior.o', room: 'corridor', if: 'wire', text: 'c' }] } as unknown as MissionDef;
  const host = { player: () => p, clock: () => ({ minutes: 1, date: '1974-08-06' }), state: () => ({ act: 2, flags, missions: {}, relationships: {} }), objective: (o: { text: string } | null) => { if (o) hud.push(o.text); }, notify() {}, discover() {}, addMoney() {}, missionEnd() {}, cellSpot: () => ({ x: 0, y: 60, z: 0 }) } as unknown as MissionHost;
  const rt = new MissionRuntime(host, new Places([] as never, new Map(), new Map()), new Map([['m', def]]), [{ id: 'interior.o', name: 'Law office' }] as never, new Map()); rt.begin(def); for (let t = 0; t < 6; t++) rt.update(0.5);
  assert.equal(rt.active?.idx, 0, 'the lobby is not the office'); assert.match(hud.at(-1)!, /^Go up to/); p.y = 60; rt.update(0.5); rt.update(0.5); assert.ok((rt.active?.idx ?? 9) > 0, 'upstairs it is done');
});

test('the room a step is played in is wanted, not only the building: its locked door opens (the records in M21)', () => {
  const def = { id: 'm', title: 'M', number: 21, start: { type: 'talk' }, objectives: [{ id: 'a', type: 'enter_interior', marker: 'interior.o', text: 'in' }, { id: 'c', type: 'wait', seconds: 90, place: 'interior.o', room: 'interior.records', text: 'c' }, { id: 'd', type: 'wait', seconds: 9, text: 'd' }] } as unknown as MissionDef;
  const host = { player: () => ({ x: 0, y: 0, z: 0, lead: 'a', inCar: false, interior: null }), clock: () => ({ minutes: 1, date: '1974-08-06' }), state: () => ({ act: 2, flags: {}, missions: {}, relationships: {} }), objective() {}, notify() {}, discover() {}, addMoney() {}, missionEnd() {} } as unknown as MissionHost;
  const rt = new MissionRuntime(host, new Places([] as never, new Map(), new Map()), new Map([['m', def]]), [], new Map()); assert.equal(rt.cellWanted, null);
  rt.begin(def); assert.equal(rt.cellWanted, 'interior.records'); rt.begin(def, 1); assert.equal(rt.cellWanted, 'interior.records'); rt.begin(def, 2); assert.equal(rt.cellWanted, null);
});

test('the lights a job puts out: dark again on Retry, not told twice after Continue, back on however it ends', async () => {
  const zone = 'm15', def = { id: 'm', title: 'M', number: 15, start: { type: 'talk' }, checkpoints: ['b', 'c'], objectives: [{ id: 'a', type: 'wait', seconds: 1, text: 'a', power: { zone, state: 'dim' } }, { id: 'b', type: 'wait', seconds: 1, text: 'b', power: { zone, state: 'off' } }, { id: 'x', if: 'never', type: 'wait', seconds: 1, power: { zone, state: 'on' } }, { id: 'c', type: 'wait', seconds: 5, text: 'c' }] } as unknown as MissionDef;
  const told: string[] = [], st = { act: 2, flags: {}, missions: {} as Record<string, string>, relationships: {} };
  const host = { player: () => ({ x: 0, y: 0, z: 0, lead: 'a', inCar: false, interior: null }), clock: () => ({ minutes: 1, date: '1974-07-19' }), state: () => st, objective() {}, notify() {}, discover() {}, addMoney() {}, missionEnd() {}, power: (z: string, s: string) => { told.push(`${z} ${s}`); } } as unknown as MissionHost;
  const mk = () => new MissionRuntime(host, new Places([] as never, new Map(), new Map()), new Map([['m', def]]), [], new Map()), take = () => told.splice(0).join(', ');
  const until = async (rt: MissionRuntime, done: () => boolean) => { for (let t = 0; t < 60 && !done(); t++) { rt.update(0.5); await new Promise((r) => setImmediate(r)); } assert.ok(done()); };
  let rt = mk(); rt.begin(def); await until(rt, () => rt.active?.idx === 3); assert.equal(take(), 'm15 dim, m15 off');
  (rt as unknown as { fail(r: string): void }).fail('timeout'); assert.equal(take(), 'm15 on', 'failed'); assert.ok(rt.retry()); assert.equal(take(), 'm15 off', 'as the step before left it');
  const saved = rt.capture(); rt.loaded(saved); assert.equal(take(), '', 'the job dropped by a load leaves the loaded street alone');
  st.missions = { m: 'active' }; rt = mk(); rt.loaded(saved); await until(rt, () => !!rt.active); assert.equal(take(), '', 'the save has it'); await until(rt, () => !rt.active); assert.equal(take(), 'm15 on', 'passed');
  st.missions = {}; rt = mk(); rt.begin(def); rt.abandon(); assert.equal(take(), 'm15 dim, m15 on', 'dropped');
});

test('M18 passed at half past midnight: the block stays dark until three, also when the hour comes by a jump of the clock; failed, it is lit at once', () => {
  const def = { id: 'm', title: 'M', number: 18, start: { type: 'talk' }, objectives: [{ id: 'a', type: 'wait', seconds: 90, power: { zone: 'm18', state: 'off', until: '03:00' } }] } as unknown as MissionDef, told: string[] = [], now = { minutes: 30, date: '1974-07-27' };
  const host = { player: () => ({ x: 0, y: 0, z: 0, lead: 'a', inCar: false, interior: null }), clock: () => ({ ...now }), state: () => ({ act: 2, flags: {}, missions: {}, relationships: {} }), objective() {}, notify() {}, discover() {}, addMoney() {}, missionEnd() {}, power: (z: string, s: string, sec?: number) => { told.push(`${z} ${s}${sec ? ` ${sec}` : ''}`); } } as unknown as MissionHost;
  const rt = new MissionRuntime(host, new Places([] as never, new Map(), new Map()), new Map([['m', def]]), [], new Map()), x = rt as unknown as { finish(p: boolean): void; fail(r: string): void };
  rt.begin(def); x.finish(true); assert.deepEqual(told.splice(0), ['m18 off', 'm18 off 300']); rt.update(1); assert.equal(told.length, 0); now.minutes = 181; rt.update(1); rt.update(1); assert.deepEqual(told.splice(0), ['m18 on']);
  now.minutes = 30; rt.begin(def); x.fail('timeout'); assert.deepEqual(told.splice(0), ['m18 off', 'm18 on']);
  now.minutes = 200; rt.begin(def); x.finish(true); assert.deepEqual(told, ['m18 off', 'm18 on'], 'past three already');
});

test('no scene behind the elevator\'s dial; a call from a phone booth waits for the booth', async () => {
  const p = { x: 0, y: 0, z: 0, lead: 'a', inCar: false, interior: null }, st = { act: 2, flags: {}, missions: {}, relationships: {} }, goals: { text: string; target?: { x: number } }[] = []; let ride = true, played = 0;
  const def = { id: 'm', title: 'M', number: 20, start: { type: 'talk' }, objectives: [{ id: 'a', type: 'dialogue', script: 's', text: 'Talk' }, { id: 'b', type: 'dialogue', script: 's', text: 'Call Eleni: phone booth, 36th & 7th', place: 'corner' }, { id: 'c', type: 'wait', seconds: 90 }] } as unknown as MissionDef;
  const host = { player: () => p, clock: () => ({ minutes: 1, date: '1974-08-01' }), state: () => st, objective: (o: { text: string }) => { if (o) goals.push(o); }, notify() {}, discover() {}, addMoney() {}, missionEnd() {}, riding: () => ride, nearestPhone: () => ({ x: 150, z: 0 }), loadDialogue: async () => ({ id: 's', lines: [{ id: 'l1', speaker: 'a', text: 'x' }] }), say: async () => { played++; } } as unknown as MissionHost;
  const rt = new MissionRuntime(host, new Places([] as never, new Map(), new Map()), new Map([['m', def]]), [], new Map()); (rt as unknown as { where(r?: string): unknown }).where = (r?: string) => (r === 'corner' ? { x: 148, z: 3 } : null);
  const run = async (n = 8) => { for (let i = 0; i < n; i++) { rt.update(0.5); await new Promise((r) => setImmediate(r)); } };
  rt.begin(def); await run(); assert.equal(played, 0, 'still in the elevator'); ride = false; await run(); assert.equal(played, 1); assert.equal(rt.active?.idx, 1); await run(400); assert.equal(played, 1, 'two blocks off'); assert.equal(goals.at(-1)?.target?.x, 150);
  p.x = 149; await run(); assert.equal(played, 2); assert.equal(rt.active?.idx, 2);
});
