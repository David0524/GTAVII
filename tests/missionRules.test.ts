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

test('requireNoHeat: arriving with the police behind you does not count, and nobody talks until they give up', async () => {
  let hot = true; const said: string[] = [], hooks: Partial<MissionHost> = { wanted: () => hot, loadDialogue: async () => ({ lines: [{ id: 'l', text: 'Hello.' }] }), say: async (l) => { said.push(l.id); } };
  const r = rig([{ id: 'd', type: 'deliver', to: HERE, requireNoHeat: true, text: 'Bring it' }, { id: 't', type: 'dialogue', script: 'dlg.x', requireNoHeat: true, text: 'Talk' }, END], {}, hooks);
  r.rt.begin(r.def); r.run(10); assert.equal(r.cur(), 'd'); assert.equal(r.hud.at(-1), 'Lose the police first'); assert.equal(r.hud.length, 2, 'said once');
  hot = false; r.run(0.5); hot = true; assert.equal(r.cur(), 't');
  const flush = async () => { for (let i = 0; i < 8; i++) { r.run(0.5); await new Promise((f) => setTimeout(f, 0)); } };
  await flush(); assert.equal(r.cur(), 'end', 'calm when it began: it plays on'); assert.deepEqual(said, ['l']);
  const q = rig([{ id: 't', type: 'dialogue', script: 'dlg.x', requireNoHeat: true, text: 'Talk' }, END], {}, hooks); said.length = 0;
  q.rt.begin(q.def); for (let i = 0; i < 5; i++) { q.run(0.5); await new Promise((f) => setTimeout(f, 0)); }
  assert.deepEqual(said, []); hot = false; for (let i = 0; i < 8; i++) { q.run(0.5); await new Promise((f) => setTimeout(f, 0)); }
  assert.deepEqual(said, ['l']); assert.equal(q.cur(), 'end');
});

test('a print earned before the checkpoint is still in the pocket after a retry, and never twice', () => {
  let pocket: string[] = [];
  const near = { type: 'goto', to: HERE }, r = rig([{ id: 'a', ...near, onComplete: { items: ['item.print'], setFlags: ['flag.p'] } }, { id: 'b', ...near }, END], { checkpoints: ['end'] }, { giveItem: (i) => { pocket.push(i); return true; } });
  r.rt.begin(r.def); r.run(2); assert.equal(r.cur(), 'end'); assert.deepEqual(pocket, ['item.print']); assert.ok(r.rt.active);
  r.rt.fail('x'); pocket = []; /* gameplay's retry: the pockets as at the start of the job */ r.rt.retry(); assert.equal(r.cur(), 'end'); assert.deepEqual(pocket, ['item.print']);
  r.rt.fail('x'); r.rt.retry({ objective: 'end', elapsed: 1 }); assert.deepEqual(pocket, ['item.print'], 'a mid-objective save kept it');
});

test('a cutscene that stands in for a dialogue: its lines stay unspoken, their effects count, its choice is asked once', async () => {
  const lines = [{ id: 'l1', text: 'a', setFlags: ['flag.heard'] }, { id: 'c1', choices: [{ text: 'A', goto: 'x', setFlags: ['flag.a'], requires: { all: ['flag.no'] }, disabledText: 'Not yet.' }, { text: 'B', goto: 'x', setFlags: ['flag.b'] }] }, { id: 'x', text: 'z' }];
  const said: string[] = []; let asked = 0, shown: unknown;
  const r = rig([{ id: 'd', type: 'dialogue', script: 'dlg.x' }, END], {}, { loadDialogue: async () => ({ lines }), say: async (l) => { said.push(l.id); }, choose: async () => { asked++; return '1'; },
    scene: async (m, o, s) => { assert.deepEqual([m, o, s], ['mission.t', 'd', 'dlg.x']); const set = await r.rt.choiceSet('dlg.x#c1'); shown = set!.choices.map((c) => (c as { disabled?: string }).disabled ?? null); assert.equal(set!.pick(0), 1, 'a locked pick falls to an open one'); return true; } });
  const flags: Record<string, boolean> = (r.rt as unknown as { host: MissionHost }).host.state().flags;
  r.rt.begin(r.def); for (let i = 0; i < 12; i++) await new Promise((f) => setTimeout(f, 0));
  assert.deepEqual(shown, ['Not yet.', null]); assert.deepEqual([said, asked, r.cur()], [[], 0, 'end']); assert.ok(flags['flag.heard'] && flags['flag.b'] && !flags['flag.a']);
});

test('switch_to with a cut: the lead changes by itself, at the next scene; without one the player does it', async () => {
  const flush = async () => { for (let i = 0; i < 6; i++) { r.run(0.5); await new Promise((f) => setTimeout(f, 0)); } };
  const asked: unknown[] = []; let r = rig([{ id: 's', type: 'switch_to', character: 'b', cut: 'transition' }, { id: 'd', type: 'photo', at: HERE }], { playAs: 'l' }, { switchLead: async (l, to, cut) => { asked.push([l, to && Math.round(to.x), cut]); r.p.lead = l; return true; } });
  r.rt.begin(r.def); await flush(); assert.deepEqual(asked, [['b', Math.round(at.x), 'transition']]); assert.notEqual(r.cur(), 's');
  r = rig([{ id: 's', type: 'switch_to', character: 'b' }, END], {}, { switchLead: async () => { throw new Error('not asked for'); } }); r.rt.begin(r.def); await flush(); assert.equal(r.cur(), 's');
  r.p.lead = 'b'; await flush(); assert.equal(r.cur(), 'end');
  const w = console.error; console.error = () => {}; r = rig([{ id: 's', type: 'switch_to', character: 'b', cut: 'hard' }, END], {}, { switchLead: async () => { throw new Error('x'); } }); r.rt.begin(r.def); await flush(); console.error = w;
  assert.equal(r.cur(), 's'); r.p.lead = 'b'; await flush(); assert.equal(r.cur(), 'end', 'a switch that breaks can still be made by hand');
});

test('a scene set in a room waits until the player is in it, and still plays if the room cannot be entered', async () => {
  const said: string[] = [], hooks: Partial<MissionHost> = { switchLead: async () => true, loadDialogue: async () => ({ lines: [{ id: 'l', text: 'Hello.' }] }), say: async (l) => { said.push(l.id); } };
  const mk = () => { const r = rig([{ id: 'd', type: 'dialogue', script: 'dlg.x', marker: 'interior.room', text: 'Talk' }, END], {}, hooks); (r.rt as unknown as { interiorsById: Map<string, unknown> }).interiorsById.set('interior.room', { address: HERE, name: 'The Room' }); said.length = 0; return r; };
  const flush = async (r: ReturnType<typeof mk>, s: number) => { for (let i = 0; i < s * 2; i++) { r.run(0.5); await new Promise((f) => setTimeout(f, 0)); } };
  const a = mk(); a.p.x += 300; a.rt.begin(a.def); await flush(a, 70); assert.deepEqual(said, []); assert.equal(a.hud.at(-1), 'Go into The Room');
  Object.assign(a.p, { x: at.x, interior: 'hero', where: { ids: ['interior.room'], units: [] } }); await flush(a, 3); assert.deepEqual(said, ['l']); assert.equal(a.cur(), 'end');
  const warn = console.warn; console.warn = () => {}; const b = mk(); b.rt.begin(b.def); await flush(b, 50); assert.deepEqual(said, []); await flush(b, 15); console.warn = warn; assert.deepEqual(said, ['l'], 'at the door for a minute: the story goes on');
});

test('a thought about somebody he is about to photograph: that one is there before it is said; if he never shows, it is said all the same (M12: "There\'s my new collector", over an empty stool)', async () => {
  for (const comes of [true, false]) {
    const log: string[] = []; let since = -1;
    const r = rig([{ id: 'd', type: 'dialogue', script: 'dlg.x', place: HERE }, { id: 'p', type: 'photo', at: HERE, subject: 'char.w', with: 'char.v' }], {}, { loadDialogue: async () => ({ lines: [{ id: 'l', text: 'There.' }] }), say: async (l) => { log.push(l.id); },
      staging: (_m, o) => (o === 'd' ? { mission: 'm', objective: 'd', people: [] } : null) as never, stage: (l) => { since = 0; log.push(l.map((q) => q.who).join()); return () => log.push('gone'); }, stagedAt: () => (comes && since > 3 ? { x: at.x, y: 0, z: at.z } : null), photoBegin: () => true, photoState: () => null as never });
    r.rt.begin(r.def); const go = async (n: number) => { for (let i = 0; i < n * 2; i++) { r.run(0.5); if (since >= 0) since += 0.5; await new Promise((f) => setTimeout(f, 0)); } };
    await go(2); assert.deepEqual(log, ['char.w,char.v'], 'not a word yet'); await go(comes ? 3 : 8); assert.deepEqual(log, ['char.w,char.v', 'l'], 'said, and the same two stay for the picture'); assert.equal(r.cur(), 'p');
  }
});

test('photo: done by the picture only; being seen fails it; an optional one can be walked away from, and then brings nothing', () => {
  let state: 'pending' | 'taken' | 'spotted' = 'pending', here = true; const began: unknown[] = [], given: string[] = [];
  const hooks: Partial<MissionHost> = { photoBegin: (o) => { began.push(o); return here; }, photoState: () => state, giveItem: (i) => { given.push(i); return true; } };
  const shot: Partial<Objective> = { id: 'p', type: 'photo', at: HERE, subject: 'char.w', avoidSpottedM: 12, onComplete: { items: ['item.print'] } };
  const a = rig([shot, END], { fail: [{ type: 'spotted', by: 'char.w' }] }, hooks); a.rt.begin(a.def); a.run(120); assert.equal(a.cur(), 'p'); assert.equal((began[0] as { spottedM: number }).spottedM, 12);
  state = 'taken'; a.run(1); assert.equal(a.cur(), 'end'); assert.deepEqual(given, ['item.print']);
  state = 'spotted'; const b = rig([shot, END], {}, hooks); b.rt.begin(b.def); b.run(1); assert.equal(b.ends[0].reason, 'Spotted');
  state = 'pending'; given.length = 0; const c = rig([{ ...shot, optional: true }, END], {}, hooks); c.rt.begin(c.def); c.run(5); c.p.x += 100; c.run(1); assert.equal(c.cur(), 'end'); assert.deepEqual(given, []);
  const d = rig([shot, END], {}, hooks); d.rt.begin(d.def); d.run(5); d.p.x += 100; d.run(5); assert.equal(d.cur(), 'p', 'not optional: it waits');
  const warn = console.warn; console.warn = () => {}; here = false; const e = rig([shot, END], {}, hooks); e.p.x += 500; e.rt.begin(e.def); e.run(120); assert.equal(e.ends.length, 0, 'far off: nobody is expected yet'); e.p.x -= 500; e.run(60); console.warn = warn; assert.equal(e.ends[0]?.reason, 'They never showed');
});

test('the people of the next scene are on their way before the player is, stay through it, and are let go after', async () => {
  const log: string[] = [], hooks: Partial<MissionHost> = { stage: (p, at2, room) => { const n = p.map((x) => x.who).join(); log.push(`+${n}${room ? ` in ${room}` : ''}`); return () => log.push(`-${n}`); }, loadDialogue: async () => ({ lines: [{ id: 'l', speaker: 'char.a', text: 'Hi.' }, { id: 'm', speaker: 'l', text: 'Hi.' }] }) };
  const r = rig([{ id: 'go', type: 'goto', to: 'W 23rd St & 7th Ave' }, { id: 'd', type: 'dialogue', script: 'dlg.x' }, { ...END, to: 'W 42nd St & 8th Ave' }], {}, hooks), flush = async () => { for (let i = 0; i < 6; i++) { r.run(0.5); await new Promise((f) => setTimeout(f, 0)); } };
  r.rt.begin(r.def); await flush(); assert.deepEqual(log, ['+char.a'], 'while he is still walking there');
  const w = places.resolve('W 23rd St & 7th Ave')!; Object.assign(r.p, { x: w.x, z: w.z }); await flush(); assert.equal(r.cur(), 'end'); assert.deepEqual(log, ['+char.a'], 'one body, not two');
  r.rt.fail('x'); assert.deepEqual(log, ['+char.a', '-char.a']);
});

test('an evade indoors: they come in at the gate once he is on his way, the far door ends it and takes him to the other room; knocked down or shut out it fails', async () => {
  for (const ok of [true, false]) {
    const gate = { x: at.x, y: 0, z: at.z }, far = { x: at.x + 38, y: 0, z: at.z }, begun: { o: Objective; w: unknown }[] = [], went: string[] = []; let over = 0;
    const r = rig([{ id: 'e', type: 'evade', from: ['char.b', 'npc.plainclothes'], text: 'Run', indoors: { room: 'R', gate: 'g', far: 'f', startM: 10, to: { room: 'S', slot: 't' } } }, END], {}, {
      roomSlot: (_r, s) => (s === 'g' ? gate : far), combatBegin: (o, w) => { begun.push({ o, w }); return true; }, combatEnd: () => { over++; }, combatState: () => ({ done: false, failed: null }), takeTo: async (room, slot) => { went.push(`${room}/${slot}`); return ok; } });
    r.rt.begin(r.def); r.run(5); assert.equal(begun.length, 0, 'he has only just come in'); r.p.x -= 12; r.run(5); assert.equal(begun.length, 0, 'out by the way he came: nobody comes for him there'); r.p.x += 24; r.run(5); assert.equal(begun.length, 1); assert.deepEqual(begun[0].w, gate);
    assert.deepEqual((begun[0].o as { targets?: unknown }).targets, [{ character: 'char.b' }, { archetype: 'npc.plainclothes', count: 1 }]); assert.equal(r.cur(), 'e');
    r.p.x = far.x - 1; r.run(1); assert.equal(over, 1); assert.deepEqual(went, ['S/t']); await new Promise((f) => setImmediate(f));
    if (ok) assert.equal(r.cur(), 'end'); else assert.deepEqual(r.ends.map((e) => e.result), ['failed']);
  }
});

test("a talk in a car: it stands there from the step before with him at the wheel, the lead rides while they talk, and it goes once he has walked off; a film brings its own", async () => {
  for (const film of [false, true]) {
    const log: string[] = []; let loaded = false;
    const r = rig([{ id: 'a', type: 'goto', to: HERE, radius: 5 }, { id: 'b', type: 'dialogue', script: 'dlg.t', car: { id: 'c1', x: at.x, z: at.z, driver: 'char.d', since: 'a' } }, END], {}, {
      loadDialogue: async () => ({ id: 'dlg.t', lines: [{ id: '1', speaker: 'char.d', text: 'Get in.' }] }) as never, say: async () => { log.push('line'); }, scene: async () => film,
      sceneCar: (c) => { if (!loaded) return null; log.push(`car ${c.id}`); return c.id; }, sceneCarGone: (id) => log.push(`gone ${id}`), seatInCar: (w, c, s) => log.push(`${w} ${s} ${c}`), ride: (c) => { log.push(c ? 'in' : 'out'); return true; } });
    r.p.x += 100; r.rt.begin(r.def); r.run(3); assert.deepEqual(log, [], 'its street is not there yet'); loaded = true; r.run(3); assert.deepEqual(log, ['car c1', 'char.d driver c1']);
    r.p.x -= 100; for (let i = 0; i < 40 && r.cur() !== 'end'; i++) { r.run(1); await new Promise((f) => setImmediate(f)); } assert.equal(r.cur(), 'end');
    assert.deepEqual(log.slice(2), film ? [] : ['in', 'line', 'out']); r.run(3); assert.ok(!log.includes('gone c1'), 'he still stands beside it'); r.p.x += 90; r.run(3); assert.equal(log.at(-1), 'gone c1');
  }
});

test('the stairs do not count as standing about: a minute\'s climb, and he still has to walk up to their table (M7: dinner on the fire stairs)', async () => {
  const said: string[] = [], r = rig([{ id: 'd', type: 'dialogue', script: 'dlg.x', marker: 'interior.room', text: 'Talk' }, END], {}, { switchLead: async () => true, loadDialogue: async () => ({ lines: [{ id: 'l', text: 'Eat.' }] }), say: async (l) => { said.push(l.id); },
    staging: () => ({ mission: 'm', objective: 'd', people: [{ who: 'char.ma' }] }) as never, stage: () => () => {}, stagedAt: () => ({ x: at.x, y: 9, z: at.z }), inPicture: () => true });
  (r.rt as unknown as { interiorsById: Map<string, unknown> }).interiorsById.set('interior.room', { address: HERE, name: 'The Room' });
  const go = async (n: number) => { for (let i = 0; i < n * 2; i++) { r.run(0.5); await new Promise((f) => setTimeout(f, 0)); } };
  Object.assign(r.p, { x: at.x + 11, y: 0, interior: 'hero', where: { ids: ['interior.room'], units: [] } }); r.rt.begin(r.def); await go(60); assert.deepEqual(said, [], 'four floors below');
  Object.assign(r.p, { y: 9 }); await go(20); assert.deepEqual(said, [], 'on their floor, through a wall'); r.p.x = at.x + 1; await go(2); assert.deepEqual(said, ['l']);
});

test('a fist fight waits until he is out of his car, though not for ever; a gunfight does not (M10)', () => {
  let began = 0; const hooks: Partial<MissionHost> = { combatBegin: () => { began++; return true; }, combatState: () => ({ done: false, failed: null }) };
  const mk = (mode: string) => { began = 0; const r = rig([{ id: 'c', type: 'combat', to: HERE, mode } as Partial<Objective>, END], {}, hooks); r.p.inCar = true; r.rt.begin(r.def); return r; };
  let r = mk('melee'); r.run(10); assert.equal(began, 0); r.p.inCar = false; r.run(1); assert.equal(began, 1);
  r = mk('melee'); r.run(40); assert.equal(began, 1, 'he will not get out: they come'); r = mk('shootout'); r.run(1); assert.equal(began, 1);
});

test('over the roofs and in at the stairhead he has shaken him, however near the man stands in the street below (M8)', async () => {
  const hops: Record<string, { a: number[]; b: number[] }> = { L: { a: [0, 0, 0], b: [0, 5, 0] }, G: { a: [0, 17, 10], b: [-4, 16, 10] }, H: { a: [-6, 16, 20], b: [-6, 16, 22] } };
  const r = rig([{ id: 'e', type: 'evade', from: ['char.b'], text: 'Up', traversal: [{ move: 'drop_ladder', marker: 'L' }, { move: 'roof_jump', marker: 'G' }, { move: 'hang_drop', marker: 'H' }] } as never, END], {}, {
    climb: (m: string) => hops[m] ?? null, streetY: () => 0, agentBegin: () => true, agentState: () => ({ x: 0, z: 9, state: 'moving', distance: 12, visible: true, closeS: 0, notice: 0, unseenS: 0 }), agentEnd: () => {} } as never);
  const p = r.p as { x: number; y?: number; z: number }; p.x = 0; p.y = 0; p.z = 1; r.rt.begin(r.def); r.run(6); assert.equal(r.cur(), 'e');
  Object.assign(p, { x: 0, y: 5, z: 0 }); r.run(2); Object.assign(p, { x: -4, y: 16, z: 10 }); r.run(2); assert.equal(r.cur(), 'e', 'on the low roof, not in yet');
  Object.assign(p, { x: -6, y: 16, z: 22 }); r.run(2); assert.equal(r.cur(), 'end'); assert.deepEqual(r.ends, []);
});

test("a scene's car whose street is not there yet is put down once it is, and only once (M12: Calloway stood beside no car)", () => {
  let loaded = false; const log: string[] = []; const r = rig([{ id: 'a', type: 'goto', to: HERE, radius: 5 }, { id: 'd', type: 'dialogue', script: 'dlg.x', place: HERE, text: 'Ask' }, END], {}, { loadDialogue: () => new Promise(() => {}), stage: () => () => {}, stagedAt: () => null,
    staging: ((_m: string, o: string) => (o === 'd' ? { mission: 'm', objective: 'd', people: [{ who: 'char.ruth' }], car: { vclass: 'sedan', paint: '#b59a72' } } : null)) as never, sceneCar: (c) => { if (!loaded) return null; log.push(c.vclass!); return c.id; }, sceneCarGone: () => { log.push('gone'); } });
  r.p.x += 200; r.rt.begin(r.def); r.run(4); assert.deepEqual(log, []); loaded = true; r.run(6); assert.deepEqual(log, ['sedan']);
});
