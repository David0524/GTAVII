/** essential_died end to end without a browser: the real gameplay, the real mission runtime and the body between them. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three/webgpu';
import { Places, type PlaceRec } from '../src/mission/places';
import { MissionRuntime, type MissionDef, type MissionHost, type NarrativeState } from '../src/mission/MissionRuntime';
import { createCastBodies, type CastHandle } from '../src/engine/CastBodies';
import { rig } from '../src/gameplay/tests/harness';

const read = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8'));
const placeRecs = new Map((read('content/places.json').places as PlaceRec[]).map((p) => [p.id, p]));
const places = new Places(read('public/data/streets.json'), placeRecs, new Map(read('public/data/world.json').heroes.map((h: { id: string }) => [h.id, h])));

function world(file: string, act = 1) {
  const m = read(`content/missions/${file}.json`) as MissionDef, r = rig();
  const p = { x: 1e4, z: 1e4, lead: m.playAs ?? 'char.teddy_arce', inCar: false, interior: null as string | null };
  const st: NarrativeState = { act, flags: {}, missions: {}, relationships: {} }, ends: (string | undefined)[] = [];
  const bodies = new Map<string, { downed: string | null; cast: CastHandle }>(), releasedDead: boolean[] = [];
  let rt!: MissionRuntime;
  const cast = createCastBodies(() => r.g as never, (id) => rt.castDied(id, 'Name'), () => {});
  const spawn = (id: string) => {
    const b = { downed: null as string | null, cast: null as unknown as CastHandle };
    b.cast = cast.add(id, { object: new THREE.Object3D(), setDowned: (k) => { b.downed = k; } }); bodies.set(id, b);
    return () => { releasedDead.push(b.cast.down); b.cast.release(); };
  };
  const host: MissionHost = {
    player: () => p, clock: () => ({ minutes: 720, date: '1974-06-24' }), state: () => st, loadDialogue: () => new Promise(() => {}), say: async () => {}, choose: async () => '0',
    objective: () => {}, notify: () => {}, discover: () => {}, missionEnd: (e) => ends.push(e.reason), addMoney: () => {}, companion: spawn, placeGiver: spawn,
  };
  rt = new MissionRuntime(host, places, new Map([[m.id, m]]), read('content/interiors.json').interiors, placeRecs);
  const kill = (id: string) => { for (let i = 0; i < 9; i++) (r.g as unknown as { applyDamage(id: string, d: object): unknown }).applyDamage(id, { amount: 60, type: 'bullet', region: 'torso' }); };
  return { m, rt, p, st, ends, bodies, releasedDead, kill, g: r.g };
}

test('M1: Mayhew killed on the walk fails the mission; he is already lying down when it lets go of him; retry brings him back', () => {
  const w = world('dusk_on_broadway'), id = 'char.carl_mayhew';
  w.rt.begin(w.m, w.m.objectives.findIndex((o) => o.id === 'o2'));
  assert.ok(w.bodies.has(id)); w.kill(id);
  assert.deepEqual(w.ends, ['Name died']); assert.equal(w.rt.active, null);
  assert.equal(w.bodies.get(id)!.downed, 'lie'); assert.deepEqual(w.releasedDead, [true], 'the engine is told he is dead, so he does not walk off');
  assert.ok(w.rt.retry()); assert.equal(w.bodies.get(id)!.downed, null);
  assert.ok(w.g.hitboxes().some((h) => h.id === id), 'the new one can be hurt too');
  assert.equal(w.ends.length, 1);
});

test('the march: Mrs. Pruitt is there for the fight to protect her', () => {
  const w = world('the_march'), i = w.m.objectives.findIndex((o) => o.type === 'combat' && o.protect);
  w.rt.begin(w.m, i); assert.ok(w.bodies.has('char.odessa_pruitt'));
  w.kill('char.odessa_pruitt'); assert.deepEqual(w.ends, ['Name died']);
});

test('a giver shot before the job cannot be talked to; he is back after the player leaves and returns', () => {
  const w = world('hack'), id = 'char.delroy_tate', at = places.resolve('loc.penn_hack_stand')!;
  Object.assign(w.m, { requires: {} }); w.p.x = at.x; w.p.z = at.z;
  w.rt.checkT = 0; w.rt.update(1); assert.ok(w.rt.nearestTalkable(at.x, at.z, 5));
  w.kill(id); assert.equal(w.rt.nearestTalkable(at.x, at.z, 5), null); assert.deepEqual(w.ends, [], 'no mission was running');
  w.rt.checkT = 0; w.rt.update(1); assert.equal(w.rt.nearestTalkable(at.x, at.z, 5), null, 'not replaced in front of the player');
  w.p.x += 300; w.rt.checkT = 0; w.rt.update(1); w.p.x -= 300; w.rt.checkT = 0; w.rt.update(1);
  assert.ok(w.rt.nearestTalkable(at.x, at.z, 5));
});

test('a giver shot in his own opening scene fails the mission; someone who has left it does not', () => {
  const w = world('hack'), id = 'char.delroy_tate', at = places.resolve('loc.penn_hack_stand')!;
  Object.assign(w.m, { requires: {} }); w.p.x = at.x; w.p.z = at.z; w.rt.checkT = 0; w.rt.update(1);
  w.rt.talk(w.m.id); assert.ok(w.rt.active);
  w.rt.castDied('char.someone_else', 'X'); assert.ok(w.rt.active);
  w.kill(id); assert.deepEqual(w.ends, ['Name died']);
});
