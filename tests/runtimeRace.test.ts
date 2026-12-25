import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Places, type PlaceRec } from '../src/mission/places';
import { MissionRuntime, type MissionDef, type MissionHost, type NarrativeState } from '../src/mission/MissionRuntime';

const streets = JSON.parse(fs.readFileSync('public/data/streets.json', 'utf8'));
const world = JSON.parse(fs.readFileSync('public/data/world.json', 'utf8'));
const placeRecs = new Map((JSON.parse(fs.readFileSync('content/places.json', 'utf8')).places as PlaceRec[]).map((p) => [p.id, p]));
const places = new Places(streets, placeRecs, new Map(world.heroes.map((h: { id: string }) => [h.id, h])));
const tick = () => new Promise((r) => setTimeout(r, 0));

test("a dialogue still playing when its mission ends never advances the next mission (gameplay probe, M1 -> M2 o4b)", async () => {
  const A: MissionDef = { id: 'mission.a', title: 'A', start: { type: 'auto', at: 'Broadway & W 34th St' }, objectives: [{ id: 'a1', type: 'dialogue', script: 'dlg.a' }, { id: 'a2', type: 'goto', to: 'Broadway & W 34th St' }] };
  const B: MissionDef = { id: 'mission.b', title: 'B', start: { type: 'auto', at: 'Broadway & W 34th St' }, objectives: [{ id: 'b1', type: 'goto', to: 'Broadway & W 34th St' }, { id: 'b2', type: 'wait' }, { id: 'b3', type: 'goto', to: 'Broadway & W 34th St' }] };
  const st: NarrativeState = { act: 1, flags: {}, missions: {}, relationships: {} };
  let release: () => void = () => {};
  const p = { x: 9999, z: 9999, lead: 'char.teddy_arce', inCar: false, interior: null as string | null };
  const said: string[] = [];
  const host: MissionHost = {
    player: () => p, clock: () => ({ minutes: 720, date: '1974-06-21' }), state: () => st,
    loadDialogue: async () => ({ lines: [{ id: 'l1', text: 'One.' }, { id: 'l2', text: 'Two.' }] }),
    say: (l) => { said.push(l.id); return new Promise<void>((r) => { release = r; }); },
    choose: async () => '0', objective: () => {}, notify: () => {}, discover: () => {}, missionEnd: () => {}, addMoney: () => {},
  };
  const rt = new MissionRuntime(host, places, new Map([[A.id, A], [B.id, B]]), [], placeRecs);
  rt.begin(A);
  await tick(); await tick();
  assert.deepEqual(said, ['l1'], 'A is mid-dialogue');
  rt.fail('Skipped');
  rt.begin(B, 1); // a skip / debug start lands on B's second objective while A's line is still playing
  assert.equal(rt.active?.def.id, 'mission.b');
  release(); await tick(); await tick(); await tick();
  assert.equal(rt.active?.def.id, 'mission.b');
  assert.equal(rt.active?.def.objectives[rt.active.idx].id, 'b2', "A's dialogue continuation must not advance B");
  assert.deepEqual(said, ['l1'], "A's remaining lines are dropped once A has ended");
});
