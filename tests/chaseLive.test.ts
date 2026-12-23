/**
 * hack o6b and what follows it, in the real street: the real MissionRuntime, the sim with its mission agents, and a player
 * who runs as gameplay's stamina lets him. Skipped with a sim that has no agents yet.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { Simulation, SIM_DT } from '../src/sim/index';
import { setTerrainData } from '../src/shared/terrain';
import { Places, type PlaceRec } from '../src/mission/places';
import { MissionRuntime, type MissionDef, type MissionHost, type NarrativeState } from '../src/mission/MissionRuntime';
import { createMissionAgents } from '../src/engine/MissionAgents';

const read = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8')), C = process.env.STORY_CONTENT ?? 'content';
const recs = new Map((read(`${C}/places.json`).places as PlaceRec[]).map((p) => [p.id, p])), places = new Places(read('public/data/streets.json'), recs, new Map(read('public/data/world.json').heroes.map((h: { id: string }) => [h.id, h])));
const bin = async (p: string) => { const b = fs.readFileSync(path.join('public/data', p)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
const has = typeof (Simulation.prototype as unknown as { startAgent?: unknown }).startAgent === 'function';

/** `chase`: he runs where the other ran, sprinting while he has wind (11 a second; again from 30%). Else he stands there. */
async function play(seed: number, chase: boolean, seconds: number) {
  const def = read(`${C}/missions/hack.json`) as MissionDef, idx = def.objectives.findIndex((o) => o.id === 'o6b'), from = places.resolve('W 42nd St & 8th Ave')!;
  const sim = new Simulation({ seed, maxVehicles: 150, maxPeds: 500, fetchBinary: bin }); await sim.load(); sim.setClock(20 * 60);
  const p = { x: from.x + 10, z: from.z + 9, vx: 0, vz: 0, lead: 'char.teddy_arce', inCar: false, vehicleId: null, interior: null }, st: NarrativeState = { act: 1, flags: {}, missions: {}, relationships: {} };
  const step = (q?: { x: number; z: number }) => { sim.setExternalActors([{ id: 'player', x: p.x, z: p.z, vx: p.vx, vz: p.vz, radius: 0.4, kind: 'player' }]); sim.setView(p.x, p.z, q ? q.x - p.x : 0, q ? q.z - p.z : 1); sim.update(SIM_DT, { x: p.x, z: p.z }); };
  for (let t = 0; t < 8; t += SIM_DT) step();
  const agents = createMissionAgents(sim as never, () => 'sedan')!, ends: (string | undefined)[] = [], staged: string[] = [];
  const host: MissionHost = { player: () => p, clock: () => ({ minutes: 1200, date: '1974-06-24' }), state: () => st, loadDialogue: () => new Promise(() => {}), say: async () => {}, choose: async () => '0', objective: () => {}, notify: () => {}, discover: () => {}, missionEnd: (e) => ends.push(e.reason), addMoney: () => {}, stage: (q) => { staged.push(...q.map((x) => x.who)); return () => {}; },
    agentBegin: (s) => agents.begin(s), agentState: () => agents.state(), agentEnd: (h) => agents.end(h) };
  const rt = new MissionRuntime(host, places, new Map([[def.id, def]]), [], recs); rt.begin(def, idx);
  let wind = 100, spent = false, t = 0, first: number | null = null; const track: [number, number][] = [];
  for (; t < seconds && rt.active?.idx === idx; t += SIM_DT) {
    const a = agents.state(), q = a && a !== 'failed' ? a : null; if (q) first ??= q.distance;
    if (q && chase && t > 1.5) {
      const l = track.at(-1); if (!l || Math.hypot(l[0] - q.x, l[1] - q.z) > 1) track.push([q.x, q.z]);
      const direct = q.distance < 9; while (track.length > 1 && (direct || Math.hypot(track[0][0] - p.x, track[0][1] - p.z) < 1.5)) track.shift();
      const [x, z] = direct ? [q.x, q.z] : track[0], d = Math.hypot(x - p.x, z - p.z) || 1, sp = Math.min(spent ? 3.4 : 6, d / SIM_DT);
      wind += spent ? 2 * SIM_DT : -11 * SIM_DT; if (wind <= 0) spent = true; else if (wind >= 30) spent = false;
      p.vx = (x - p.x) / d * sp; p.vz = (z - p.z) / d * sp; p.x += p.vx * SIM_DT; p.z += p.vz * SIM_DT;
    } else p.vx = p.vz = 0;
    step(q ?? undefined); rt.update(SIM_DT);
  }
  const held = agents.state();
  return { t: +t.toFixed(1), at: rt.active?.def.objectives[rt.active.idx].id ?? null, ends, first, held: held && held !== 'failed' ? held : null, staged, rt, step, agents };
}

test('hack o6b: a player who chases well catches him, and he is standing there for the scene after', { skip: !has && 'this sim has no mission agents' }, async () => {
  setTerrainData(await bin('terrain.bin'));
  for (const seed of [1974, 7, 23, 5, 11]) {
    const r = await play(seed, true, 180); console.log(`# seed ${seed}: started ${r.first?.toFixed(1)} m ahead, ${r.at ?? `ended (${r.ends})`} after ${r.t} s`);
    assert.equal(r.at, 'o6c', `seed ${seed}`); assert.ok(r.first! > 4 && r.t > 4, 'not caught at the start'); assert.deepEqual(r.staged, []);
    const q = r.held!; for (let i = 0; i < 90; i++) r.step(); const n = r.agents.state(); assert.ok(n && n !== 'failed' && Math.hypot(n.x - q.x, n.z - q.z) < 3, 'he stays put');
  }
});

test('hack o6b: a player who stands there loses him', { skip: !has && 'this sim has no mission agents' }, async () => { const r = await play(1974, false, 150); console.log(`# lost after ${r.t} s`); assert.deepEqual(r.ends, ['lost']); });
