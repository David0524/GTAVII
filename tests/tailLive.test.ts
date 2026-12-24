/**
 * Every tail of the main story on foot, in the real street: the real MissionRuntime and the sim's mission agents, with a
 * player who walks along behind him. He has to set off, go where the job goes, and get there. Skipped without sim agents.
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
import { decodeIndex, unitDoor } from '../src/interiors/indexFormat';
import { HERO_CHILDREN } from '../src/interiors/heroChildren';

const read = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8')), C = process.env.STORY_CONTENT ?? 'content', interiors = read(`${C}/interiors.json`).interiors;
const recs = new Map((read(`${C}/places.json`).places as PlaceRec[]).map((p) => [p.id, p])), places = new Places(read('public/data/streets.json'), recs, new Map(read('public/data/world.json').heroes.map((h: { id: string }) => [h.id, h])));
const doors = new Map<string, { x: number; z: number }>(); for (const b of decodeIndex(read('public/data/interiors/index.json'), () => undefined).buildings) for (const u of b.units) if (u.id.startsWith('interior.')) { const d = unitDoor(u, b); doors.set(u.id, { x: d.x - u.nx * 1.5, z: d.z - u.nz * 1.5 }); }
const bin = async (p: string) => { const b = fs.readFileSync(path.join('public/data', p)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
const has = typeof (Simulation.prototype as unknown as { startAgent?: unknown }).startAgent === 'function';
const TAILS = fs.readdirSync(`${C}/missions`).filter((f) => f.endsWith('.json')).map((f) => read(`${C}/missions/${f}`) as MissionDef).sort((a, b) => a.number! - b.number!).flatMap((m) => m.objectives.map((o, idx) => ({ m, o, idx })).filter(({ o }) => o.type === 'follow' && /^(char|npc)\./.test(o.target ?? '')));

async function follow({ m, o, idx }: (typeof TAILS)[number], seed: number) {
  const sim = new Simulation({ seed, maxVehicles: 120, maxPeds: 350, fetchBinary: bin }); await sim.load(); sim.setClock(13 * 60);
  const st: NarrativeState = { act: 1, flags: {}, missions: {}, relationships: {} }, ends: (string | undefined)[] = [], agents = createMissionAgents(sim as never, () => 'sedan')!;
  const p = { x: 0, z: 0, lead: o.character ?? m.playAs ?? 'char.teddy_arce', inCar: false, vehicleId: null, interior: null };
  const host = { player: () => p, clock: () => ({ minutes: 780, date: '1974-06-26' }), state: () => st, loadDialogue: () => new Promise(() => {}), say: async () => {}, choose: async () => '0', objective: () => {}, notify: () => {}, discover: () => {}, missionEnd: (e: { reason?: string }) => ends.push(e.reason), addMoney: () => {},
    room: (id: string) => { const d = doors.get(HERO_CHILDREN[id] ?? id); return d ? { ...d, exact: true } : null; }, agentBegin: (s: never) => agents.begin(s), agentState: () => agents.state(), agentEnd: (h: never) => agents.end(h) } as unknown as MissionHost;
  const rt = new MissionRuntime(host, places, new Map([[m.id, m]]), interiors, recs);
  let at: { x: number; z: number } | null = null; for (let k = idx - 1; k >= 0 && !at; k--) { const q = m.objectives[k]; at = rt.resolve(q.route?.at(-1) ?? q.to ?? q.at ?? q.marker ?? ''); } at ??= rt.resolve(m.start.at ?? m.start.marker ?? ''); Object.assign(p, { x: at!.x, z: at!.z });
  let vx = 0, vz = 0; const step = () => { sim.setExternalActors([{ id: 'player', x: p.x, z: p.z, vx, vz, radius: 0.4, kind: 'player' }]); sim.setView(p.x, p.z, 0, 1); sim.update(SIM_DT, { x: p.x, z: p.z }); };
  for (let t = 0; t < 6; t += SIM_DT) step();
  rt.begin(m, idx); let t = 0, walked = 0, last: { x: number; z: number } | null = null, still = 0, stood = 0, far = 0; const track: [number, number][] = [];
  for (; t < 900 && rt.active?.idx === idx; t += SIM_DT) {
    const a = agents.state(), q = a && a !== 'failed' ? a : null; vx = vz = 0;
    if (q) {
      if (last) { const d = Math.hypot(q.x - last.x, q.z - last.z); walked += d; still = d < 0.004 ? still + SIM_DT : 0; stood = Math.max(stood, still); } last = { x: q.x, z: q.z }; far = Math.max(far, q.distance);
      const l = track.at(-1); if (!l || Math.hypot(l[0] - q.x, l[1] - q.z) > 1) track.push([q.x, q.z]); while (track.length > 1 && Math.hypot(track[0][0] - p.x, track[0][1] - p.z) < 1.2) track.shift();
      if (q.distance > 15 && track.length) { const d = Math.hypot(track[0][0] - p.x, track[0][1] - p.z) || 1, sp = q.distance > 24 ? 3.4 : 1.6; vx = (track[0][0] - p.x) / d * sp; vz = (track[0][1] - p.z) / d * sp; p.x += vx * SIM_DT; p.z += vz * SIM_DT; }
    }
    step(); rt.update(SIM_DT);
  }
  return { ok: !!rt.active && rt.active.idx !== idx, t: Math.round(t), walked: Math.round(walked), stood: Math.round(stood), far: Math.round(far), ends, agents, step };
}

test('every tail of the main story sets off and arrives, with a player walking behind', { skip: !has && 'this sim has no mission agents' }, async () => {
  setTerrainData(await bin('terrain.bin')); assert.ok(TAILS.length > 3); const bad: string[] = [], only = process.env.TAIL;
  for (const T of TAILS) { const name = `M${T.m.number} ${T.o.id} ${T.o.target}`; if (only && !name.startsWith(only)) continue;
    const r = await follow(T, 1974); console.log(`# ${name}: ${r.ok ? 'there' : `NOT there (${r.ends})`} after ${r.t} s; he walked ${r.walked} m, stood still ${r.stood} s at most, up to ${r.far} m off`); if (!r.ok) bad.push(name); }
  assert.deepEqual(bad, []);
});

test('followed right up to the man he came to meet, he walks straight on to him: not back to the curb and round by three crossings (M5: 25 m off after a minute)', { skip: !has && 'this sim has no mission agents' }, async () => {
  setTerrainData(await bin('terrain.bin')); const T = TAILS.find((q) => q.m.number === 5 && q.o.id === 'o6')!, at = { x: -593.3, z: -840.9 }, slow: string[] = []; // where Mayhew stood in the run
  for (const seed of [1974, 7, 42]) {
    const r = await follow(T, seed); assert.ok(r.ok); r.agents.end('hold'); let leg = 0, t = 0, d = 99; const track: string[] = [];
    for (; t < 60; t += SIM_DT) { const s = r.agents.state(); assert.ok(s && s !== 'failed'); const dx = s.x - at.x, dz = s.z - at.z; d = Math.hypot(dx, dz); if (d < 2) break; const l = d < 14 ? 2 : 1; if (leg < l && r.agents.walk!(at.x + dx / d * 1.4, at.z + dz / d * 1.4)) leg = l; r.step(); if (Math.round(t / SIM_DT) % 60 === 0) track.push(`${s.x.toFixed(0)},${s.z.toFixed(0)}`); }
    console.log(`# seed ${seed}: with him after ${t.toFixed(0)} s, ${d.toFixed(1)} m; ${track.join(' ')}`); if (t > 40) slow.push(`${seed}: ${d.toFixed(1)} m off`);
    for (let k = 0; k < 10; k += SIM_DT) r.step(); const s = r.agents.state(); assert.ok(s && s !== 'failed' && Math.hypot(s.x - at.x, s.z - at.z) < 2.6, 'and stays there');
  }
  assert.deepEqual(slow, []);
});
