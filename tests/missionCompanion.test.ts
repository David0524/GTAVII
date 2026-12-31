import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Places, type PlaceRec } from '../src/mission/places';
import { MissionRuntime, type MissionDef, type MissionHost, type NarrativeState } from '../src/mission/MissionRuntime';

// Gameplay's first-hour bot: "Mayhew not in the M1 hand-off". The auto start's `who` walks with the player from
// begin() (he speaks o1), and the o2 escort keeps the same character instead of popping a new one in.
const streets = JSON.parse(fs.readFileSync('public/data/streets.json', 'utf8'));
const world = JSON.parse(fs.readFileSync('public/data/world.json', 'utf8'));
const placeRecs = new Map((JSON.parse(fs.readFileSync('content/places.json', 'utf8')).places as PlaceRec[]).map((p) => [p.id, p]));
const interiors = JSON.parse(fs.readFileSync('content/interiors.json', 'utf8')).interiors;
const places = new Places(streets, placeRecs, new Map(world.heroes.map((h: { id: string }) => [h.id, h])));
const m1 = JSON.parse(fs.readFileSync('content/missions/dusk_on_broadway.json', 'utf8')) as MissionDef;

test('M1: Mayhew is in the world from begin() and is carried, not respawned, into the escort', async () => {
  assert.equal(m1.start.type, 'auto');
  const who = m1.start.who!;
  const st: NarrativeState = { act: m1.act ?? 1, flags: {}, missions: {}, relationships: {} };
  const p = { x: 0, z: 0, lead: 'char.teddy_arce', inCar: false, interior: null as string | null };
  const live = new Set<string>(); let spawns = 0; let end: string | null = null;
  let target: { x: number; z: number } | undefined;
  const host: MissionHost = {
    player: () => p, clock: () => ({ minutes: 20 * 60 + 15, date: '1974-06-21' }), state: () => st, waitTo: () => {},
    loadDialogue: async () => null, say: async () => {}, choose: async () => '0',
    objective: (o) => { target = o?.target; }, notify: () => {}, discover: () => {}, missionEnd: (e) => { end = e.result; }, addMoney: () => {},
    companion: (c) => { spawns++; live.add(c); return () => { live.delete(c); }; },
  };
  const rt = new MissionRuntime(host, places, new Map([[m1.id, m1]]), interiors, placeRecs);
  rt.begin(m1);
  assert.ok(live.has(who), 'the opening speaker stands with the player from begin()');
  const firstEscort = m1.objectives.findIndex((o) => o.type === 'escort' || o.type === 'follow');
  for (let k = 0; k < 400 && end === null && rt.active && rt.active.idx <= firstEscort; k++) {
    if (target) { p.x = target.x; p.z = target.z; }
    await new Promise((r) => setTimeout(r, 0)); rt.update(1); rt.update(5);
    if (rt.active && rt.active.idx <= firstEscort) assert.ok(live.has(who), `present at objective ${rt.active.idx}`);
  }
  assert.equal(spawns, 1, 'one character from the opening through the hand-off (no pop)');
});

test('M1: a fail mid-escort releases Mayhew (UI board 16: he walked on with the lead after the fail card)', async () => {
  const who = m1.start.who!;
  const st: NarrativeState = { act: m1.act ?? 1, flags: {}, missions: {}, relationships: {} };
  const p = { x: 0, z: 0, lead: 'char.teddy_arce', inCar: false, interior: null as string | null };
  const live = new Set<string>(); let target: { x: number; z: number } | undefined;
  const host: MissionHost = {
    player: () => p, clock: () => ({ minutes: 20 * 60 + 15, date: '1974-06-21' }), state: () => st, waitTo: () => {},
    loadDialogue: async () => null, say: async () => {}, choose: async () => '0',
    objective: (o) => { target = o?.target; }, notify: () => {}, discover: () => {}, missionEnd: () => {}, addMoney: () => {},
    companion: (c) => { live.add(c); return () => { live.delete(c); }; },
  };
  const rt = new MissionRuntime(host, places, new Map([[m1.id, m1]]), interiors, placeRecs);
  rt.begin(m1);
  const firstEscort = m1.objectives.findIndex((o) => o.type === 'escort' || o.type === 'follow');
  for (let k = 0; k < 400 && rt.active && rt.active.idx < firstEscort; k++) {
    if (target) { p.x = target.x; p.z = target.z; }
    await new Promise((r) => setTimeout(r, 0)); rt.update(1);
  }
  assert.equal(rt.active?.idx, firstEscort, 'reached the escort');
  assert.ok(live.has(who), 'walking with the lead before the fail');
  rt.fail('test');
  assert.ok(!live.has(who), 'released by fail()');
  assert.equal(st.missions[m1.id], 'available');
});

test('the man to follow is one man: he walks ahead (the sim\'s agent) and not at the player\'s shoulder as well', () => {
  const m4 = JSON.parse(fs.readFileSync('content/missions/surcharge.json', 'utf8')) as MissionDef, i = m4.objectives.findIndex((o) => o.type === 'follow');
  const run = (agents: boolean) => {
    const st: NarrativeState = { act: 1, flags: {}, missions: {}, relationships: {} }, at = places.resolve('W 37th St & 7th Ave')!, live: string[] = [], begun: string[] = [];
    const host: MissionHost = {
      player: () => ({ x: at.x, z: at.z, lead: 'char.teddy_arce', inCar: false, interior: null }), clock: () => ({ minutes: 600, date: '1974-06-26' }), state: () => st, waitTo: () => {},
      loadDialogue: async () => null, say: async () => {}, choose: async () => '0', objective: () => {}, notify: () => {}, discover: () => {}, missionEnd: () => {}, addMoney: () => {},
      companion: (c) => { live.push(c); return () => { live.splice(live.indexOf(c), 1); }; },
      ...(agents ? { agentBegin: (s: { who: string }) => { begun.push(s.who); }, agentState: () => null, agentEnd: () => {} } : {}),
    } as unknown as MissionHost;
    const rt = new MissionRuntime(host, places, new Map([[m4.id, m4]]), interiors, placeRecs); rt.begin(m4, i); for (let k = 0; k < 5; k++) rt.update(0.2); return { live: [...live], begun };
  };
  assert.deepEqual(run(true), { live: [], begun: ['char.dwayne_little'] });
  assert.deepEqual(run(false).live, ['char.dwayne_little'], 'a build without agents: he walks with the player, as before');
});

test('a giver is talked to on his own floor: not from the diner under his loft, nor from upstairs to the sidewalk', () => {
  let y = 0; const host = { player: () => ({ x: 0, y, z: 0, lead: 'char.teddy_arce', inCar: false, interior: null }), clock: () => ({ minutes: 600, date: '1974-06-26' }), state: () => ({ act: 1, flags: {}, missions: {}, relationships: {} }), streetY: () => 0 } as unknown as MissionHost;
  const rt = new MissionRuntime(host, places, new Map(), interiors, placeRecs), g = (rt as unknown as { givers: Map<string, object> }).givers;
  g.set('up', { x: 1, z: 0, who: 'char.sam_feld', remove() {}, at: () => ({ x: 1, y: 30.6, z: 0 }) }); assert.equal(rt.nearestTalkable(0, 0, 2), null); y = 30.6; assert.equal(rt.nearestTalkable(0, 0, 2)?.id, 'up');
  g.clear(); g.set('street', { x: 1, z: 0, who: 'char.x', remove() {} }); assert.equal(rt.nearestTalkable(0, 0, 2), null); y = 0.15; assert.equal(rt.nearestTalkable(0, 0, 2)?.id, 'street');
});

test('M1: the player leaves the walk. Mayhew stops, says his four lines one by one, goes on alone, and the step is done where he waits; back in time, they walk on', async () => {
  const lines = JSON.parse(fs.readFileSync('content/dialogue/m01_stray.json', 'utf8')) as { lines: { text: string }[] };
  const play = async (back: boolean) => {
    const st: NarrativeState = { act: 1, flags: {}, missions: {}, relationships: {} }, p = { x: 0, z: 0, lead: 'char.teddy_arce', inCar: false, interior: null as string | null }, said: string[] = [], live = new Set<string>(); let target: { x: number; z: number } | undefined, stays = false; const him = { x: 0, z: 0 };
    const rt = new MissionRuntime({ player: () => p, clock: () => ({ minutes: 1215, date: '1974-06-21' }), state: () => st, waitTo: () => {}, loadDialogue: async (s) => (s === 'dlg.m01_stray' ? lines as never : null), say: async (l) => { said.push(l.text ?? ''); }, choose: async () => '0',
      objective: (o) => { target = o?.target; }, notify: () => {}, discover: () => {}, missionEnd: () => {}, addMoney: () => {}, companion: (c) => { live.add(c); return () => { live.delete(c); }; }, companionStay: (_c, s) => { stays = s; if (s) { him.x = p.x; him.z = p.z; } return him; } }, places, new Map([[m1.id, m1]]), interiors, placeRecs);
    const go = async (s: number) => { for (let t = 0; t < s; t++) { rt.update(1); await new Promise((r) => setTimeout(r, 0)); } }, step = () => m1.objectives[rt.active!.idx].id;
    rt.begin(m1); for (let k = 0; k < 60 && !(step() === 'o2' && (rt.active!.leg ?? 0) >= 2); k++) { if (target) { p.x = target.x; p.z = target.z; } await go(2); }
    assert.equal(step(), 'o2'); const on = { ...p }; p.x += 60; await go(2); assert.ok(stays, 'he stops'); p.x += 300; await go(50); assert.deepEqual(said, [lines.lines[0].text]);
    if (back) { p.x = on.x; p.z = on.z; await go(2); assert.ok(!stays, 'and comes along again'); await go(60); assert.equal(said.length, 1); return; }
    await go(150); assert.deepEqual(said, lines.lines.map((l) => l.text)); assert.equal(live.size, 0, 'he has gone ahead'); assert.equal(step(), 'o2', 'the goal stays'); await go(200); assert.equal(said.length, 4);
    p.x = target!.x; p.z = target!.z; await go(3); assert.notEqual(step(), 'o2', 'done where he waits');
  };
  await play(true); await play(false);
});

test('M1: a coffee before the walk and a wide way past 24th Street (B44): Mayhew waits before the shop, comes along when the player is out, and is still there at 26th', async () => {
  const st: NarrativeState = { act: 1, flags: {}, missions: {}, relationships: {} }, p = { x: 0, z: 0, lead: 'char.teddy_arce', inCar: false, interior: null as string | null }, him = { x: -9, z: -3 }; let stays = false, lines = 0; const left: string[] = [];
  const rt = new MissionRuntime({ player: () => p, clock: () => ({ minutes: 1215, date: '1974-06-21' }), state: () => st, waitTo: () => {}, loadDialogue: async (s) => (s === 'dlg.m01_stray' ? JSON.parse(fs.readFileSync('content/dialogue/m01_stray.json', 'utf8')) : null), say: async () => { lines++; }, choose: async () => '0',
    objective: () => {}, notify: () => {}, discover: () => {}, missionEnd: () => {}, addMoney: () => {}, companion: () => () => {}, companionStay: (_c, s) => { stays = s; return him; }, companionLeaves: (_c, to) => { left.push(`${Math.round(to.x)},${Math.round(to.z)}`); } }, places, new Map([[m1.id, m1]]), interiors, placeRecs);
  const go = async (s: number) => { for (let t = 0; t < s; t++) { rt.update(1); await new Promise((r) => setTimeout(r, 0)); } }, at = (q: string) => places.resolve(q)!;
  const prow = at('loc.flatiron_prow'); p.x = prow.x; p.z = prow.z; rt.begin(m1, m1.objectives.findIndex((o) => o.id === 'o2')); await go(4);
  p.x = -4; p.z = 3; p.interior = 'coffee_shop'; await go(90); assert.ok(stays, 'he waits outside'); assert.equal(lines, 0, 'and does not nag over a coffee');
  p.x = -9; p.z = 2; p.interior = null; await go(2); assert.ok(!stays, 'out again: he comes along');
  // up the far sidewalk, 21 m from the middle of the crossing
  const way = [prow, at('Broadway & W 24th St'), at('Broadway & W 25th St'), at('Broadway & W 26th St')];
  for (let i = 0; i < 3; i++) for (let k = 0; k <= 60; k++) { p.x = way[i].x + (way[i + 1].x - way[i].x) * k / 60 + 21; p.z = way[i].z + (way[i + 1].z - way[i].z) * k / 60; await go(1); assert.ok(!stays, `along at ${i} ${k}`); }
  assert.ok((rt.active!.leg ?? 0) >= 4, `the way counts as walked: ${rt.active!.leg}`);
  // away for good: the first word within about ten seconds, and at the end he goes the right way
  p.x += 300; await go(14); assert.equal(lines, 1); await go(200); const end = at('Broadway & W 31st St'); assert.deepEqual(left, [`${Math.round(end.x)},${Math.round(end.z)}`]);
});
