import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Places, type PlaceRec } from '../src/mission/places';
import { MissionRuntime, type MissionDef, type MissionHost, type NarrativeState } from '../src/mission/MissionRuntime';

const streets = JSON.parse(fs.readFileSync('public/data/streets.json', 'utf8'));
const world = JSON.parse(fs.readFileSync('public/data/world.json', 'utf8'));
const placeRecs = new Map((JSON.parse(fs.readFileSync('content/places.json', 'utf8')).places as PlaceRec[]).map((p) => [p.id, p]));
const places = new Places(streets, placeRecs, new Map(world.heroes.map((h: { id: string }) => [h.id, h])));

const M: MissionDef = { id: 'side.horse', title: 'Horse', start: { type: 'auto', at: 'Broadway & W 34th St' }, objectives: [
  { id: 'o1', type: 'goto', to: 'W 37th St & 7th Ave', pickup: 'item.sugar_cubes' },
  { id: 'o2', type: 'herd', target: 'npc.show_horse', herd: { from: 'W 37th St & 7th Ave', to: 'W 33rd St & 7th Ave' } },
  { id: 'o3', type: 'wait', seconds: 12, calm: { target: 'npc.show_horse' } },
  { id: 'o4', type: 'escort', target: 'npc.show_horse', to: 'W 33rd St & 7th Ave' },
] };

function setup(withSystem: boolean) {
  const st: NarrativeState = { act: 1, flags: {}, missions: {}, relationships: {} };
  const p = { x: 0, z: 0, lead: 'char.teddy_arce', inCar: false, interior: null as string | null };
  const log: string[] = [];
  let state = { done: false, failed: null as string | null };
  const host: MissionHost = {
    player: () => p, clock: () => ({ minutes: 720, date: '1974-06-21' }), state: () => st,
    loadDialogue: async () => null, say: async () => {}, choose: async () => '0', objective: () => {}, notify: () => {}, discover: () => {}, missionEnd: () => {}, addMoney: () => {},
    pickup: (i) => log.push(`pickup ${i}`),
    ...(withSystem ? {
      systemPrepare: (o, pl) => log.push(`prepare ${o.id} ${pl.from ? 'from' : '-'}`),
      systemBegin: (o, pl) => { log.push(`begin ${o.id} ${pl.from && pl.to ? 'from,to' : pl.to ? 'to' : '-'}`); state = { done: false, failed: null }; return true; },
      systemState: () => state,
      systemEnd: (o) => log.push(`end ${o.id}`),
    } : {}),
  };
  const rt = new MissionRuntime(host, places, new Map([[M.id, M]]), [], placeRecs);
  const at = (ref: string) => { const w = places.resolve(ref)!; p.x = w.x; p.z = w.z; };
  return { rt, p, log, at, finish: () => { state = { done: true, failed: null }; } };
}

test('systemic objectives: prepare before, begin with resolved places, poll state, end, pickup on arrival', () => {
  const { rt, log, at, finish } = setup(true);
  rt.begin(M);
  assert.ok(log.includes('prepare o2 from'), 'the herd is prepared while the player heads for its start');
  at('W 37th St & 7th Ave'); rt.update(0.1);
  assert.ok(log.includes('pickup item.sugar_cubes'));
  rt.update(0.1);
  assert.ok(log.includes('begin o2 from,to'));
  rt.update(5); assert.equal(rt.active?.def.objectives[rt.active.idx].id, 'o2', 'herd waits on the system, not a timer');
  finish(); rt.update(0.1);
  assert.ok(log.includes('end o2'));
  rt.update(0.1); assert.ok(log.includes('begin o3 -'));
  finish(); rt.update(0.1); rt.update(0.1);
  assert.ok(log.includes('begin o4 to'));
  at('W 33rd St & 7th Ave'); rt.update(0.1);
  assert.ok(log.includes('end o4'), 'an escort completes on reaching `to` while the system runs');
});

test('systemic objectives fall back when the host has no system (herd → reach `to`, calm-wait → seconds)', () => {
  const { rt, at } = setup(false);
  rt.begin(M);
  at('W 37th St & 7th Ave'); rt.update(0.1);
  rt.update(0.1); assert.equal(rt.active?.def.objectives[rt.active.idx].id, 'o2');
  at('W 33rd St & 7th Ave'); rt.update(0.1);
  assert.equal(rt.active?.def.objectives[rt.active.idx].id, 'o3');
  rt.update(6); assert.equal(rt.active?.def.objectives[rt.active.idx].id, 'o3');
  rt.update(7); assert.equal(rt.active?.def.objectives[rt.active.idx].id, 'o4');
});
