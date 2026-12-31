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
  return { p, w, rt, run: async (s: number) => { for (let t = 0; t < s; t += 0.5) { rt.update(0.5); await new Promise((r) => setImmediate(r)); } } };
}
test('it waits, with the marker on him, and begins when the player is there', async () => {
  const r = rig({}); await r.run(20); assert.equal(r.w.said, 0); assert.deepEqual(r.w.marks, ['Augie']); r.p.x = 14; await r.run(2); assert.equal(r.w.said, 0, 'six metres off is not a talk'); r.p.x = 17.2; await r.run(2); assert.equal(r.w.said, 1);
});
test('whom he is to talk to is marked, and the key begins it though he stands no nearer (M1: Mrs. Pruitt three metres off, half a minute of nothing)', async () => {
  const r = rig({}); await r.run(3); assert.deepEqual([r.rt.wantsMark?.label, r.rt.wantsMark?.d], ['Talk to Augie', 20]); r.p.x = 16; await r.run(1); assert.equal(r.rt.wantsMark?.d, 4); assert.equal(r.w.said, 0); assert.ok(r.rt.talkNow()); await r.run(1); assert.equal(r.w.said, 1); assert.equal(r.rt.wantsMark, null); assert.equal(r.rt.talkNow(), false);
});
test('from a car he need not get out; indoors nothing changes', async () => {
  const c = rig({ at: { x: 10, z: 0 }, inCar: true }); await c.run(4); assert.equal(c.w.said, 1); const f = rig({ at: { x: 10, z: 0 } }); await f.run(4); assert.equal(f.w.said, 0); const i = rig({ interior: 'hero' }); await i.run(4); assert.equal(i.w.said, 1);
});
test('a lobby on his way to them is not the place: it waits (M26, Prentiss); also while they are too far off to be there', async () => {
  const r = rig({ at: { x: 90, z: 0 }, interior: 'lobby' }); await r.run(100); assert.equal(r.w.said, 0); r.p.x = 88; r.p.interior = null; await r.run(2); assert.equal(r.w.said, 1);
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
  await run(60); assert.equal(said, 0, 'in the street hall'); assert.equal(hud.at(-1), 'Go up to Feld Frocks'); p.y = 30.6; await run(2); assert.equal(said, 0, 'up there, and four metres from him'); p.x = 2; await run(2); assert.equal(said, 1);
});

test('the step names the very room: not in the corridor outside it, and never stuck for a cell this build calls something else', async () => {
  const d2 = { ...def, objectives: [def.objectives[0], { id: 'a', type: 'dialogue', script: 'dlg.x', text: 'Talk to Mr. Hollis, room 1112', place: 'interior.eleven', room: 'room_1112' }, def.objectives[2]] } as unknown as MissionDef;
  const make = () => { const p = { x: 0, y: 0, z: 0, lead: 'char.teddy_arce', inCar: false, interior: 'hero', where: { ids: ['interior.hotel', 'interior.eleven', 'floor11_corridor'], units: ['interior.eleven'] } }, w = { said: 0, cells: [] as (string | undefined)[] };
    const host = { player: () => p, clock: () => ({ minutes: 1, date: '1974-06-24' }), state: () => ({ act: 1, flags: {}, missions: {}, relationships: {} }), objective() {}, notify() {}, discover() {}, addMoney() {}, missionEnd() {}, switchLead: async () => true, room: () => ({ x: 0, z: 0, exact: true }), loadDialogue: async () => ({ lines: [{ id: 'l1', speaker: 'char.walter', text: 'Shipmate!' }] }), say: async () => { w.said++; }, stage: (_p: unknown, _a: unknown, _r: unknown, c?: string) => { w.cells.push(c); return () => {}; }, staging: () => ({ mission: 'm', objective: 'a', people: [{ who: 'char.walter' }] }), stagedAt: () => ({ x: 2, y: 0, z: 0 }) } as unknown as MissionHost;
    const rt = new MissionRuntime(host, new Places([] as never, new Map(), new Map()), new Map([['m', d2]]), [{ id: 'interior.eleven', address: 'x' }, { id: 'interior.hotel', address: 'x' }], new Map()); rt.begin(d2); return { p, w, rt, run: async (s: number) => { for (let t = 0; t < s; t += 0.5) { rt.update(0.5); await new Promise((r) => setImmediate(r)); } } }; };
  const a = make(); await a.run(30); assert.equal(a.w.said, 0); assert.deepEqual(a.w.cells, ['room_1112']); assert.equal(a.rt.roomWanted, 'interior.eleven', 'its door is open to him'); a.p.where.ids[2] = 'room_1112'; await a.run(2); assert.equal(a.w.said, 1); const b = make(); await b.run(110); assert.equal(b.w.said, 1);
});

/** a lobby scene: Mrs. Pruitt sits at x 8; the street door is at x 0 */
function lobby(o: { type?: string; built?: boolean; pillar?: (x: number) => boolean } = {}) {
  const d2 = { ...def, objectives: [def.objectives[0], { id: 'a', type: o.type ?? 'dialogue', script: 'dlg.x', text: 'Talk to Mrs. Pruitt', marker: 'interior.lobby' }, def.objectives[2]] } as unknown as MissionDef;
  const p = { x: 0, y: 0, z: 0, lead: 'char.teddy_arce', inCar: false, interior: 'hero' as string | null, where: { ids: ['interior.lobby', 'interior.lobby', 'lobby'], units: ['interior.lobby'] } as { ids: string[]; units: string[] } | undefined }, w = { said: 0, fights: 0, labels: [] as (string | undefined)[], hud: [] as string[] };
  const host = { player: () => p, clock: () => ({ minutes: 1, date: '1974-06-24' }), state: () => ({ act: 1, flags: {}, missions: {}, relationships: {} }), objective: (h: { text: string; target?: { label?: string } } | null) => { if (h) { w.hud.push(h.text); w.labels.push(h.target?.label); } }, notify() {}, discover() {}, addMoney() {}, missionEnd() {}, switchLead: async () => true,
    room: (id: string) => (o.built === false || id !== 'interior.lobby' ? null : { x: 0, z: 0, exact: true }), inDoorway: () => p.interior !== null && p.x < 1.3, inPicture: () => !o.pillar?.(p.x), combatBegin: () => { w.fights++; return true; }, combatState: () => ({ remaining: 1 }), nameOf: () => 'Mrs. Pruitt',
    loadDialogue: async () => ({ lines: [{ id: 'l1', speaker: 'char.odessa_pruitt', text: 'Mr. Arce.' }] }), say: async () => { w.said++; }, stage: () => () => {}, staging: () => ({ mission: 'm', objective: 'a', people: [{ who: 'char.odessa_pruitt' }] }), stagedAt: () => ({ x: 8, y: 0, z: 0 }) } as unknown as MissionHost;
  const rt = new MissionRuntime(host, new Places([] as never, new Map(), new Map([['interior.lobby', { x: 0, z: 0 }]]) as never), new Map([['m', d2]]), [{ id: 'interior.lobby', address: 'x', name: 'Hotel Corwin' }], new Map()); rt.begin(d2);
  return { p, w, run: async (s: number) => { for (let t = 0; t < s; t += 0.5) { rt.update(0.5); await new Promise((r) => setImmediate(r)); } } };
}
test('in the room but in its doorway, or across it from her: the marker is on her, and it begins when he has come up', async () => {
  const r = lobby(); await r.run(20); assert.equal(r.w.said, 0, 'in the doorway'); assert.equal(r.w.labels.at(-1), 'Mrs. Pruitt'); r.p.x = 2; await r.run(5); assert.equal(r.w.said, 0, 'six metres off'); r.p.x = 5; await r.run(2); assert.equal(r.w.said, 1);
  const s = lobby(); await s.run(60); assert.equal(s.w.said, 1, 'never stuck');
  const t = lobby(); t.p.x = -6; await t.run(120); assert.equal(t.w.said, 0, 'far off on their floor he is still on his way: the dinner began on the stair landing (M7)'); t.p.x = 6; await t.run(2); assert.equal(t.w.said, 1);
});
test('a fight at the desk waits for him to be past the door, not to be near anybody', async () => {
  const r = lobby({ type: 'combat' }); await r.run(10); assert.equal(r.w.fights, 0); r.p.x = 2; await r.run(2); assert.equal(r.w.fights, 1);
});
test('out on the sidewalk before the lobby: it waits minutes for him, not one; a build without the lobby plays it there', async () => {
  const warn = console.warn, said: string[] = []; console.warn = (...a: unknown[]) => { said.push(String(a[0])); };
  try {
    const r = lobby(); r.p.interior = null; r.p.where = undefined; await r.run(300); assert.equal(r.w.said, 0); assert.equal(r.w.hud.at(-1), 'Go into Hotel Corwin'); await r.run(320); assert.equal(r.w.said, 1); assert.equal(said.filter((x) => x.includes('played outside')).length, 1, 'and says so once');
  } finally { console.warn = warn; }
});

test('whoever walked here with him is still at his side for the scene, and gone after it; one of its people who did not walk is brought', async () => {
  const d2 = { id: 'm', title: 'M', start: { type: 'auto', who: 'char.mayhew' }, objectives: [{ id: 'w', type: 'escort', who: 'char.mayhew', to: 'lm.end', text: 'walk' }, { id: 'a', type: 'dialogue', script: 'dlg.x', text: 'Hear him out' }, { id: 'z', type: 'wait', seconds: 99, text: 'z' }] } as unknown as MissionDef;
  const p = { x: 0, z: 0, lead: 'char.teddy_arce', inCar: false, interior: null }, log: string[] = [], staged: string[][] = []; let said = 0;
  const host = { player: () => p, clock: () => ({ minutes: 1, date: '1974-06-24' }), state: () => ({ act: 1, flags: {}, missions: {}, relationships: {} }), objective() {}, notify() {}, discover() {}, addMoney() {}, missionEnd() {}, switchLead: async () => true, companion: (w: string) => { log.push(`+${w}`); return () => log.push(`-${w}`); },
    loadDialogue: async () => ({ lines: [{ id: 'l1', speaker: 'char.mayhew', text: 'So.' }] }), say: async () => { said++; }, stage: (q: { who: string }[]) => { staged.push(q.map((x) => x.who)); return () => {}; }, staging: () => ({ mission: 'm', objective: 'a', people: [{ who: 'char.mayhew' }, { who: 'char.other' }] }), stagedAt: () => ({ x: 41, y: 0, z: 0 }) } as unknown as MissionHost;
  const rt = new MissionRuntime(host, new Places([] as never, new Map(), new Map([['lm.end', { x: 40, z: 0, name: 'End' }]])), new Map([['m', d2]]), [], new Map()); rt.begin(d2);
  const run = async (s: number) => { for (let t = 0; t < s; t += 0.5) { rt.update(0.5); await new Promise((r) => setImmediate(r)); } };
  await run(2); p.x = 40; await run(8); assert.equal(said, 1); assert.deepEqual(log, ['+char.mayhew', '-char.mayhew'], 'one body, from the walk to the end of the scene'); assert.deepEqual(staged.at(-1), ['char.other']);
});

test('the desk telephone is answered at the desk, and a fight in the corridor has its marker there', async () => {
  const make = (o: object, extra: object) => { const d2 = { ...def, objectives: [def.objectives[0], { id: 'a', place: 'interior.lobby', ...o }, def.objectives[2]] } as unknown as MissionDef, p = { x: 9, y: 0, z: 0, lead: 'char.teddy_arce', inCar: false, interior: 'hero', where: { ids: ['interior.lobby', 'interior.lobby', 'room_1112'], units: ['interior.lobby'] } }, w = { said: 0, fights: 0, at: [] as ({ x: number } | undefined)[] };
    const host = { player: () => p, clock: () => ({ minutes: 1, date: '1974-06-24' }), state: () => ({ act: 1, flags: {}, missions: {}, relationships: {} }), objective: (h: { target?: { x: number } } | null) => { if (h) w.at.push(h.target); }, notify() {}, discover() {}, addMoney() {}, missionEnd() {}, switchLead: async () => true, room: () => ({ x: 0, z: 0, exact: true }), stage: () => () => {}, staging: () => ({ mission: 'm', objective: 'a', mode: 'voice' }),
      loadDialogue: async () => ({ lines: [{ id: 'l1', speaker: 'char.carmen', text: 'Mijo.' }] }), say: async () => { w.said++; }, combatBegin: () => { w.fights++; return true; }, combatState: () => ({ remaining: 1 }), ...extra } as unknown as MissionHost;
    const rt = new MissionRuntime(host, new Places([] as never, new Map(), new Map()), new Map([['m', d2]]), [{ id: 'interior.lobby', address: 'x', name: 'Hotel' }], new Map()); rt.begin(d2); return { p, w, run: async (s: number) => { for (let t = 0; t < s; t += 0.5) { rt.update(0.5); await new Promise((r) => setImmediate(r)); } } }; };
  const a = make({ type: 'dialogue', script: 'dlg.x', text: 'Answer the desk phone' }, { deskSpot: () => ({ x: 4, z: 0 }) }); await a.run(20); assert.equal(a.w.said, 0); assert.equal(a.w.at.at(-1)?.x, 4); a.p.x = 5; await a.run(2); assert.equal(a.w.said, 1);
  const b = make({ type: 'combat', room: 'corridor', text: 'Throw them off' }, { cellSpot: () => ({ x: 1, z: 0 }) }); await b.run(20); assert.equal(b.w.fights, 0); assert.equal(b.w.at.at(-1)?.x, 1); b.p.where.ids[2] = 'corridor'; await b.run(2); assert.equal(b.w.fights, 1);
});

test('three metres off but with a pillar before her: not yet; past it, and it begins', async () => {
  const r = lobby({ pillar: (x) => x < 6 }); r.p.x = 5.2; await r.run(15); assert.equal(r.w.said, 0); assert.equal(r.w.labels.at(-1), 'Mrs. Pruitt'); r.p.x = 6.3; await r.run(2); assert.equal(r.w.said, 1);
});

test("a man who was followed and then rode off stands at the next scene like anyone else; one followed right up to it comes along (M5: Lisle's cab)", () => {
  const follow = { id: 'f', type: 'follow', target: 'char.lisle', text: 'f' }, ride = { id: 'g', type: 'goto', to: 'x', text: 'g' }, photo = { id: 'p', type: 'photo', subject: 'char.mayhew', with: 'char.lisle', text: 'p' };
  const staged = (objectives: unknown[], upTo: number) => { const seen: string[][] = [], d = { ...def, objectives } as unknown as MissionDef;
    const host = { player: () => ({ x: 0, z: 0, lead: 'char.teddy_arce', inCar: false, interior: null }), clock: () => ({ minutes: 1, date: '1974-06-27' }), state: () => ({ act: 1, flags: {}, missions: {}, relationships: {} }), objective() {}, notify() {}, discover() {}, addMoney() {}, missionEnd() {}, agentBegin: () => {}, agentState: () => null, agentEnd() {}, photoBegin: () => false, photoState: () => null, photoEnd() {},
      stage: (l: { who: string }[]) => { seen.push(l.map((q) => q.who)); return () => {}; } } as unknown as MissionHost;
    const rt = new MissionRuntime(host, new Places([] as never, new Map(), new Map()), new Map([['m', d]]), [], new Map()) as unknown as { begin(d: MissionDef, i?: number): void; active: { idx: number } | null; bringPeople(a: unknown): void };
    rt.begin(d); for (let i = 0; i <= upTo; i++) { rt.active!.idx = i; rt.bringPeople(rt.active); } return seen; };
  assert.deepEqual(staged([follow, ride, photo], 0), [], 'not at the hotel while he is still being followed'); assert.deepEqual(staged([follow, ride, photo], 1), [['char.mayhew', 'char.lisle']], 'both of them, once he is gone');
  assert.deepEqual(staged([follow, photo], 1), [['char.mayhew']], 'he walks there himself');
});

test('two men in one picture: the one who was followed here walks on up to the other, once, and stops at arm\'s length (M5: 26 m apart, on two corners)', () => {
  const photo = { id: 'p', type: 'photo', subject: 'char.mayhew', with: 'char.lisle', text: 'p' }, d = { ...def, objectives: [{ id: 'f', type: 'follow', target: 'char.lisle', text: 'f' }, photo] } as unknown as MissionDef;
  const ask = (held: string | null, lisle: { x: number; z: number }, mayhew: { x: number; y: number; z: number } | null) => { const sent: number[][] = [];
    const host = { player: () => ({ x: 0, z: 0, lead: 'char.teddy_arce', inCar: false, interior: null }), clock: () => ({ minutes: 1, date: '1974-06-27' }), state: () => ({ act: 1, flags: {}, missions: {}, relationships: {} }), objective() {}, notify() {}, discover() {}, addMoney() {}, missionEnd() {}, agentBegin: () => {}, agentState: () => lisle, agentEnd() {},
      stagedAt: (w: string) => (w === 'char.mayhew' ? mayhew : null), agentWalk: (x: number, z: number) => { sent.push([+x.toFixed(1), +z.toFixed(1)]); return true; }, photoBegin: () => false, photoState: () => null, photoEnd() {} } as unknown as MissionHost;
    const rt = new MissionRuntime(host, new Places([] as never, new Map(), new Map()), new Map([['m', d]]), [], new Map()) as unknown as { begin(d: MissionDef, i?: number): void; active: { idx: number }; heldAgent: string | null; meet(a: unknown, o: unknown): boolean };
    rt.begin(d); rt.active.idx = 1; rt.heldAgent = held; for (let i = 0; i < 3; i++) ready = rt.meet(rt.active, photo); return sent; }; let ready = false;
  assert.deepEqual(ask('char.lisle', { x: 25, z: 0 }, { x: 0, y: 0, z: 0 }), [[1.4, 0]]); assert.equal(ready, false, 'no picture while he is on his way'); assert.deepEqual(ask('char.lisle', { x: 2, z: 0 }, { x: 0, y: 0, z: 0 }), [], 'already with him'); assert.equal(ready, true);
  assert.deepEqual(ask('char.lisle', { x: 25, z: 0 }, null), [], 'the other is not there yet'); assert.deepEqual(ask(null, { x: 25, z: 0 }, { x: 0, y: 0, z: 0 }), [], 'nobody was followed here');
});

test('a scene watched from afar: who stands behind the one that was followed stands behind him, and only once he has stopped (M9: Lonnie stood at Delphine\'s elbow)', () => {
  const run = (watch: number | undefined, idx: number, held: string | null) => { const at: number[][] = [], d = { ...def, objectives: [{ id: 'f', type: 'follow', target: 'char.teddy_arce', text: 'f' }, { id: 'w', type: 'dialogue', place: 'here', text: 'w' }] } as unknown as MissionDef;
    const host = { player: () => ({ x: 0, z: 0, lead: 'char.delphine_moore', inCar: false, interior: null }), clock: () => ({ minutes: 1, date: '1974-07-04' }), state: () => ({ act: 1, flags: {}, missions: {}, relationships: {} }), objective() {}, notify() {}, discover() {}, addMoney() {}, missionEnd() {}, agentBegin: () => {}, agentState: () => ({ x: 14, z: 0 }), agentEnd() {},
      staging: (_m: string, o: string) => (o === 'w' ? { people: [{ who: 'char.teddy_arce' }, { who: 'char.lonnie_gage', spot: 'in a doorway behind teddy_arce' }], watch } : null), stage: (_l: unknown, q: { x: number; z: number }) => { at.push([q.x, q.z]); return () => {}; } } as unknown as MissionHost;
    const rt = new MissionRuntime(host, new Places([] as never, new Map(), new Map()), new Map([['m', d]]), [], new Map()) as unknown as { begin(d: MissionDef, i?: number): void; active: { idx: number } | null; heldAgent: string | null; bringPeople(a: unknown): void };
    rt.begin(d); at.length = 0; rt.active!.idx = idx; rt.heldAgent = held; (rt as unknown as { staged: unknown }).staged = null; rt.bringPeople(rt.active); return at; };
  assert.deepEqual(run(16, 0, null), [], 'he is still walking'); assert.deepEqual(run(16, 1, 'char.teddy_arce'), [[17.5, 0]]); assert.equal(run(undefined, 1, 'char.teddy_arce')[0]?.[0] === 17.5, false, 'only where the scene is watched');
});

test('an escape that begins indoors: he comes after her when she is out of the door, from a quarter farther behind (M11: caught in the cafeteria\'s own door)', () => {
  const run = (indoors: boolean, road = false) => { const p = { x: 0, z: 0, lead: 'char.delphine_moore', inCar: false, interior: indoors ? 'interior.r' : null as string | null }, asked: { x: number; z: number }[] = [];
    const d = { ...def, objectives: [{ id: 'e', type: 'evade', from: ['char.lonnie_gage'], safeZones: ['far'], place: 'here', text: 'e' }] } as unknown as MissionDef;
    const host = { player: () => p, clock: () => ({ minutes: 1, date: '1974-07-10' }), state: () => ({ act: 1, flags: {}, missions: {}, relationships: {} }), objective() {}, notify() {}, discover() {}, addMoney() {}, missionEnd() {}, agentBegin: (s: { x: number; z: number }) => { asked.push(s); }, agentState: () => null, agentEnd() {}, roadway: () => road } as unknown as MissionHost;
    const rt = new MissionRuntime(host, new Places([] as never, new Map(), new Map()), new Map([['m', d]]), [], new Map()); rt.begin(d); for (let i = 0; i < 10; i++) rt.update(0.1); const waited = asked.length; p.interior = null; rt.update(0.1); return { waited, m: Math.hypot(asked[0].x, asked[0].z) }; };
  const inn = run(true), out = run(false); assert.equal(inn.waited, 0, 'not while she is still inside'); assert.ok(Math.abs(out.m - 36) < 0.5, String(out.m)); assert.ok(Math.abs(inn.m - 36 * 1.25) < 0.5, String(inn.m));
  assert.ok(Math.abs(run(false, true).m - 54) < 0.5, 'and from half as far again when he stands among the cars (M5, Seventh Avenue)');
});

test('nobody talks to a cab that rolls past him: he waits until it has stopped (M3: Delroy\'s last words were said behind it)', () => {
  const p = { x: 8, z: 0, lead: 'char.teddy_arce', inCar: true, interior: null, speed: 6 } as { x: number; z: number; lead: string; inCar: boolean; interior: null; speed: number };
  const d = { ...def, objectives: [{ id: 't', type: 'dialogue', place: 'here', text: 't' }] } as unknown as MissionDef;
  const host = { player: () => p, clock: () => ({ minutes: 1, date: '1974-06-25' }), state: () => ({ act: 1, flags: {}, missions: {}, relationships: {} }), objective() {}, notify() {}, discover() {}, addMoney() {}, missionEnd() {}, staging: () => ({ people: [{ who: 'char.delroy_tate' }] }), stage: () => () => {}, stagedAt: () => ({ x: 0, y: 0, z: 0 }) } as unknown as MissionHost;
  const rt = new MissionRuntime(host, new Places([] as never, new Map(), new Map()), new Map([['m', d]]), [], new Map()) as unknown as { begin(d: MissionDef): void; active: unknown; staged: unknown; apart(a: unknown, p: unknown, dt: number): boolean };
  rt.begin(d); assert.ok(rt.staged); assert.equal(rt.apart(rt.active, p, 0.1), true, 'still rolling'); p.speed = 0; assert.equal(rt.apart(rt.active, p, 0.1), false, 'now');
});

test('who stands aside in a scene is not whom he has come up to (M23: Brannock on the station stairs, the token clerk below)', async () => {
  const p = { x: 0, z: 0, lead: 'char.teddy_arce', inCar: false, interior: null }, st: NarrativeState = { act: 1, flags: {}, missions: {}, relationships: {} }; let said = 0;
  const host = { player: () => p, clock: () => ({ minutes: 1, date: '1974-06-24' }), state: () => st, objective() {}, notify() {}, discover() {}, addMoney() {}, missionEnd() {}, loadDialogue: async () => ({ lines: [{ id: 'l1', speaker: 'char.clerk', text: 'Thirty-five cents.' }] }), say: async () => { said++; }, stage: () => () => {},
    staging: () => ({ mission: 'm', objective: 'a', people: [{ who: 'char.clerk' }, { who: 'char.watcher', aside: true }] }), stagedAt: (w: string) => ({ x: w === 'char.clerk' ? 13 : 1, y: 0, z: 0 }) } as unknown as MissionHost;
  const rt = new MissionRuntime(host, new Places([] as never, new Map(), new Map()), new Map([['m', def]]), [], new Map()); rt.begin(def); const run = async (s: number) => { for (let t = 0; t < s; t += 0.5) { rt.update(0.5); await new Promise((r) => setImmediate(r)); } };
  await run(20); assert.equal(said, 0); p.x = 11; await run(2); assert.equal(said, 1);
});

test('a place with an exact point is there, not at the corner its address names (M6: the staff door of the Pennsylvania)', () => {
  const p = new Places([] as never, new Map([['loc.door', { id: 'loc.door', name: 'Staff door', at: 'W 33rd St & 7th Ave', world: [-575.4, -815.6] }]]) as never, new Map());
  assert.deepEqual(p.resolve('loc.door'), { x: -575.4, z: -815.6, name: 'Staff door' });
});

test('nor does he count for the floor: he stands up on the stairs beside her, the clerk is a floor below (M23)', async () => {
  const d2 = { ...def, objectives: [def.objectives[0], { ...def.objectives[1], marker: 'interior.station' }, def.objectives[2]] } as unknown as MissionDef, p = { x: 0, y: 4, z: 0, lead: 'char.teddy_arce', inCar: false, interior: 'hero', where: { ids: ['interior.station', 'interior.station', 'entrance'], units: [] } }; let said = 0; const hud: string[] = [];
  const host = { player: () => p, clock: () => ({ minutes: 1, date: '1974-06-24' }), state: () => ({ act: 1, flags: {}, missions: {}, relationships: {} }), objective: (h: { text: string } | null) => { if (h) hud.push(h.text); }, notify() {}, discover() {}, addMoney() {}, missionEnd() {}, switchLead: async () => true, room: () => ({ x: 0, z: 0, exact: true }), loadDialogue: async () => ({ lines: [{ id: 'l1', speaker: 'char.clerk', text: 'Thirty-five cents.' }] }), say: async () => { said++; }, stage: () => () => {},
    staging: () => ({ mission: 'm', objective: 'a', people: [{ who: 'char.clerk' }, { who: 'char.watcher', aside: true }] }), stagedAt: (w: string) => (w === 'char.clerk' ? { x: 2, y: 0, z: 0 } : { x: 1, y: 3, z: 0 }) } as unknown as MissionHost;
  const rt = new MissionRuntime(host, new Places([] as never, new Map(), new Map()), new Map([['m', d2]]), [{ id: 'interior.station', address: 'x', name: 'the station' }], new Map()); rt.begin(d2); const run = async (s: number) => { for (let t = 0; t < s; t += 0.5) { rt.update(0.5); await new Promise((r) => setImmediate(r)); } };
  await run(20); assert.equal(said, 0); assert.equal(hud.at(-1), 'Go down to the station'); p.y = 0; await run(2); assert.equal(said, 1);
});

test('a place on the street is not reached twenty floors over it (M27, the loading dock); the locker scene plays at the lockers', async () => {
  const d2 = { ...def, objectives: [{ id: 'g', type: 'goto', to: 'W 30th St & 7th Ave', radius: 15, text: 'Down to the loading dock' }, { id: 'a', type: 'dialogue', script: 'dlg.x', text: 'Open the locker', place: 'interior.hall', beside: 'coin locker' }, def.objectives[2]] } as unknown as MissionDef;
  const p = { x: 0, y: 71, z: 0, lead: 'char.teddy_arce', inCar: false, interior: 'hero' as string | null, where: { ids: ['interior.hall', 'interior.hall', 'hall'], units: ['interior.hall'] } }, w = { said: 0 };
  const host = { player: () => p, clock: () => ({ minutes: 1, date: '1974-06-24' }), state: () => ({ act: 1, flags: {}, missions: {}, relationships: {} }), objective() {}, notify() {}, discover() {}, addMoney() {}, missionEnd() {}, switchLead: async () => true, streetY: () => 0, room: () => ({ x: 0, z: 0, exact: true }), markSpot: (_r: string, what: string) => (what === 'coin locker' ? { x: 12, y: 0, z: 0 } : null),
    loadDialogue: async () => ({ lines: [{ id: 'l1', speaker: 'char.teddy_arce', text: 'He wrote it all down.' }] }), say: async () => { w.said++; } } as unknown as MissionHost;
  const rt = new MissionRuntime(host, { resolve: () => ({ x: 0, z: 0 }) } as never, new Map([['m', d2]]), [{ id: 'interior.hall', address: 'x' }], new Map()); rt.begin(d2); const run = async (s: number) => { for (let t = 0; t < s; t += 0.5) { rt.update(0.5); await new Promise((r) => setImmediate(r)); } };
  await run(5); assert.equal(rt.current()?.id, 'g'); p.y = 0.2; await run(1); assert.equal(rt.current()?.id, 'a'); await run(20); assert.equal(w.said, 0, 'across the hall from it'); p.x = 11; await run(2); assert.equal(w.said, 1);
});

test('at the end of a walk they finish their talk before the next step; and it does not hold him for ever', async () => {
  const d2 = { ...def, objectives: [{ id: 'w', type: 'escort', text: 'w', route: ['a', 'b', 'c'], dialogue: ['dlg.1', 'dlg.2'] }, def.objectives[2]] } as unknown as MissionDef; let open: (() => void)[] = []; const said: string[] = [];
  const host = { player: () => ({ x: 0, z: 0, lead: 'char.teddy_arce', inCar: false, interior: null }), clock: () => ({ minutes: 1, date: '1974-08-23' }), state: () => ({ act: 1, flags: {}, missions: {}, relationships: {} }), objective() {}, notify() {}, discover() {}, addMoney() {}, missionEnd() {}, loadDialogue: async (s: string) => ({ lines: [{ id: s, speaker: 'char.o', text: 'x' }] }), say: (l: { id: string }) => { said.push(l.id); return new Promise<void>((r) => open.push(r)); } } as unknown as MissionHost;
  const make = () => { open = []; said.length = 0; const rt = new MissionRuntime(host, { resolve: () => ({ x: 0, z: 0 }) } as never, new Map([['m', d2]]), [], new Map()); rt.begin(d2); return { rt, run: async (s: number) => { for (let t = 0; t < s; t += 0.5) { rt.update(0.5); await new Promise((r) => setImmediate(r)); } } }; };
  const a = make(); await a.run(10); assert.deepEqual(said, ['dlg.1'], 'one after the other'); assert.equal(a.rt.current()?.id, 'w'); open[0](); await a.run(3); assert.deepEqual(said, ['dlg.1', 'dlg.2']); assert.equal(a.rt.current()?.id, 'w'); open[1](); await a.run(2); assert.equal(a.rt.current()?.id, 'z');
  const b = make(); await b.run(60); assert.equal(b.rt.current()?.id, 'z');
});

test('a scene on the street does not begin from inside the house beside it; one in a room waits a moment for people who are on their way', async () => {
  const st: NarrativeState = { act: 1, flags: {}, missions: {}, relationships: {} };
  const make = (place: string | undefined, marker: string | undefined, at: { x: number; y: number; z: number } | null) => { const p = { x: 0, y: 0, z: 0, lead: 'char.teddy_arce', inCar: false, interior: 'hero' as string | null, where: { ids: ['interior.r', 'interior.r', 'hall'], units: ['interior.r'] } }, w = { said: 0, at };
    const d2 = { ...def, objectives: [def.objectives[0], { id: 'a', type: 'dialogue', script: 'dlg.x', text: 'Talk', ...(place ? { place } : {}), ...(marker ? { marker } : {}) }, def.objectives[2]] } as unknown as MissionDef;
    const host = { player: () => p, clock: () => ({ minutes: 1, date: '1974-08-22' }), state: () => st, objective() {}, notify() {}, discover() {}, addMoney() {}, missionEnd() {}, switchLead: async () => true, room: () => ({ x: 0, z: 0, exact: true }), loadDialogue: async () => ({ lines: [{ id: 'l1', speaker: 'char.w', text: 'x' }] }), say: async () => { w.said++; }, stage: () => () => {}, staging: () => ({ mission: 'm', objective: 'a', people: [{ who: 'char.w' }] }), stagedAt: () => w.at } as unknown as MissionHost;
    const rt = new MissionRuntime(host, { resolve: () => ({ x: 9, z: 0 }), place: () => undefined } as never, new Map([['m', d2]]), [{ id: 'interior.r', address: 'x' }], new Map()); rt.begin(d2); return { p, w, run: async (s: number) => { for (let t = 0; t < s; t += 0.5) { rt.update(0.5); await new Promise((r) => setImmediate(r)); } } }; };
  const dock = make('W 30th St & 7th Ave', undefined, { x: 9, y: 0, z: 0 }); await dock.run(15); assert.equal(dock.w.said, 0); dock.p.x = 7; dock.p.interior = null; await dock.run(2); assert.equal(dock.w.said, 1);
  const room = make(undefined, 'interior.r', null); await room.run(6); assert.equal(room.w.said, 0, 'nobody there yet'); room.w.at = { x: 1, y: 0, z: 0 }; await room.run(2); assert.equal(room.w.said, 1);
  const never = make(undefined, 'interior.r', null); await never.run(20); assert.equal(never.w.said, 1, 'never stuck');
});

test('a bargain face to face: he gets out of the car for it (M15, the ice man), and is told so', async () => {
  const p = { x: 0, z: 0, lead: 'char.nick_varelas', inCar: true, interior: null }, d3 = { ...def, objectives: [def.objectives[0], { ...def.objectives[1], text: 'Buy every block of ice', onFoot: true }, def.objectives[2]] } as unknown as MissionDef, hud: string[] = []; let said = 0;
  const host = { player: () => p, clock: () => ({ minutes: 1, date: '1974-07-19' }), state: () => ({ act: 1, flags: {}, missions: {}, relationships: {} }), objective: (h: { text: string } | null) => { if (h) hud.push(h.text); }, notify() {}, discover() {}, addMoney() {}, missionEnd() {},
    loadDialogue: async () => ({ lines: [{ id: 'l1', speaker: 'char.augie', text: 'Hold on.' }] }), say: async () => { said++; }, stage: () => () => {}, staging: () => ({ mission: 'm', objective: 'a', people: [{ who: 'char.augie' }] }), stagedAt: () => ({ x: 5, y: 0, z: 0 }), nameOf: () => 'the ice man' } as unknown as MissionHost;
  const rt = new MissionRuntime(host, new Places([] as never, new Map(), new Map()), new Map([['m', d3]]), [], new Map()); rt.begin(d3); const run = async (s: number) => { for (let t = 0; t < s; t += 0.5) { rt.update(0.5); await new Promise((r) => setImmediate(r)); } };
  await run(90); assert.equal(said, 0); assert.equal(hud.at(-1), 'Get out and buy every block of ice'); p.inCar = false; p.x = 3; await run(2); assert.equal(said, 1);
});
