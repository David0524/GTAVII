/**
 * Every escape on foot of the story, in the real sim: how far off the pursuer appears, when he has a player who stands still, and how it goes
 * for one who runs for the marked refuge after `react` seconds, as stamina lets him (in a straight line: the player has no walls here).
 *   npx tsx tools/gameplay/escapeProbe.ts [mission#objective ...]   (SPEED=4.6: every pursuer at that pace; WIND=60: the lead's stamina)
 */
import fs from 'node:fs';
import path from 'node:path';
import { Simulation, SIM_DT } from '../../src/sim/index';
import { setTerrainData } from '../../src/shared/terrain';
import { Places, type PlaceRec } from '../../src/mission/places';
import { MissionRuntime, type MissionDef, type MissionHost, type NarrativeState } from '../../src/mission/MissionRuntime';
import { createMissionAgents } from '../../src/engine/MissionAgents';
import { ESCAPE_RUN, type AgentSpec } from '../../src/mission/chase';

const read = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8')), recs = new Map((read('content/places.json').places as PlaceRec[]).map((p) => [p.id, p]));
const near = (s: string) => { const p = base.resolve(s)!; return { x: p.x, z: p.z }; };
const base = new Places(read('public/data/streets.json'), recs, new Map(read('public/data/world.json').heroes.map((h: { id: string }) => [h.id, h])));
/** rooms the game knows by their street doors: here the corner they are at */
const DOOR: Record<string, string> = { 'interior.arden_back_stairs': 'W 39th St & 8th Ave', 'interior.arden_lobby': 'W 39th St & 8th Ave', 'interior.penn_station_concourse': 'W 33rd St & 8th Ave', 'interior.penn_ind_platform': 'W 34th St & 8th Ave' };
const places = Object.assign(Object.create(base) as Places, { resolve: (r: string) => (DOOR[r] ? near(DOOR[r]) : base.resolve(r)) });
const bin = async (p: string) => { const b = fs.readFileSync(path.join('public/data', p)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
if (process.env.SPEED) for (const k of ['easy', 'normal', 'hard'] as const) ESCAPE_RUN[k] = Number(process.env.SPEED);
setTerrainData(await bin('terrain.bin'));
const START: Record<string, { x: number; z: number }> = { 'contact_sheet#o8': { x: -616, z: -834 }, 'independence_day#o9': { x: -905, z: -1215 }, 'tax_day#o4': { x: -905, z: -1490 }, 'shoebox#o6': { x: -480, z: -960 } }; // where a run stood, or near the place before it
const WIND = Number(process.env.WIND ?? 100);
const all = process.argv.slice(2).length ? process.argv.slice(2) : ['contact_sheet#o8', 'back_stairs#o4', 'independence_day#o9', 'tax_day#o4', 'shoebox#o6'];
for (const key of all) {
  const [m, id] = key.split('#'), def = read(`content/missions/${m}.json`) as MissionDef, idx = def.objectives.findIndex((o) => o.id === id), O = def.objectives;
  let from = START[key]; for (let k = idx; k >= 0 && !from; k--) { const o = O[k] as { at?: string; place?: string; to?: string; marker?: string }; const w = (k < idx ? places.resolve(o.to ?? '') : null) ?? places.resolve(o.at ?? o.place ?? o.marker ?? ''); if (w) from = { x: w.x, z: w.z }; }
  if (!from) { console.log(key, 'no place'); continue; }
  for (const react of [Infinity, 3]) {
    const sim = new Simulation({ seed: 1974, maxVehicles: 100, maxPeds: 300, fetchBinary: bin }); await sim.load(); sim.setClock(19 * 60);
    const p = { x: from.x, z: from.z, vx: 0, vz: 0, lead: 'char.teddy_arce', inCar: false, vehicleId: null, interior: null }, st: NarrativeState = { act: 1, flags: {}, missions: {}, relationships: {} };
    const step = () => { sim.setExternalActors([{ id: 'player', x: p.x, z: p.z, vx: p.vx, vz: p.vz, radius: 0.4, kind: 'player' }]); sim.setView(p.x, p.z, 0, 1); sim.update(SIM_DT, { x: p.x, z: p.z }); };
    for (let t = 0; t < 4; t += SIM_DT) step();
    const agents = createMissionAgents(sim as never, () => 'sedan')!, ends: (string | undefined)[] = []; let mark = null as { x: number; z: number } | null, asked = null as AgentSpec | null;
    const host: MissionHost = { player: () => p, clock: () => ({ minutes: 1140, date: '1974-06-27' }), state: () => st, loadDialogue: () => new Promise(() => {}), say: async () => {}, choose: async () => '0', objective: (o) => { if (o?.target) mark = o.target; }, notify: () => {}, discover: () => {}, missionEnd: (e) => ends.push(e.reason), addMoney: () => {}, agentBegin: (s) => { asked = s; agents.begin(s); }, agentState: () => agents.state(), agentEnd: (h) => agents.end(h) };
    const rt = new MissionRuntime(host, places, new Map([[def.id, def]]), [], recs); rt.begin(def, idx);
    let t = 0, seen: number | null = null, first = 0, min = 1e9, wind = WIND, spent = false; const d3: string[] = [];
    for (; t < 150 && rt.active?.idx === idx; t += SIM_DT) {
      const a = agents.state(), q = a && a !== 'failed' ? a : null; if (q) { if (seen === null) { seen = t; first = q.distance; } min = Math.min(min, q.distance); const s = Math.floor(t - seen); if (d3.length <= s && s < 8) d3.push(q.distance.toFixed(0)); }
      if (seen !== null && t - seen > react && mark) { const dx = mark.x - p.x, dz = mark.z - p.z, d = Math.hypot(dx, dz) || 1, sp = spent ? 3.4 : 6; wind += spent ? 2 * SIM_DT : -11 * SIM_DT; if (wind <= 0) spent = true; else if (wind >= 30) spent = false; p.vx = dx / d * sp; p.vz = dz / d * sp; p.x += p.vx * SIM_DT; p.z += p.vz * SIM_DT; } else p.vx = p.vz = 0;
      step(); rt.update(SIM_DT);
    }
    const A = asked as AgentSpec | null; console.log(key, react === Infinity ? 'stands still' : `runs after ${react} s`, '| asked', A ? Math.hypot(A.x - from.x, A.z - from.z).toFixed(0) : '-', 'm, appeared', first.toFixed(0), 'm | by second', d3.join(' '), '|', ends.length && ends[0] ? `FAILED (${ends})` : !ends.length && rt.active?.idx === idx ? 'still on' : 'got away', 'at', (t - (seen ?? 0)).toFixed(0), 's, nearest', min.toFixed(1));
  }
}
