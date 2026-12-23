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
