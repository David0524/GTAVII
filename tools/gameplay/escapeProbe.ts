/**
 * Every escape on foot of the story, in the real sim: how far off the pursuer appears, when he has a player who stands still, and how it goes
 * for one who runs for the marked refuge after `react` seconds, as stamina lets him (by the way the map shows; CORNER=1: by the corner content names first. The player has no walls here).
 * (AT=x,z puts him there)
 *   npx tsx tools/gameplay/escapeProbe.ts [mission#objective ...]   (SPEED=4.6: every pursuer at that pace; WIND=60: the lead's stamina)
 */
import fs from 'node:fs';
import path from 'node:path';
import { Simulation, SIM_DT } from '../../src/sim/index';
import { sidewalkAt } from '../../src/sim/peds';
import { setTerrainData } from '../../src/shared/terrain';
import { Places, type PlaceRec } from '../../src/mission/places';
import { MissionRuntime, type MissionDef, type MissionHost, type NarrativeState } from '../../src/mission/MissionRuntime';
import { createMissionAgents } from '../../src/engine/MissionAgents';
import { ESCAPE_RUN, type AgentSpec } from '../../src/mission/chase';
import { RouteGraph } from '../../src/ui/map/Route';

const read = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8')), recs = new Map((read('content/places.json').places as PlaceRec[]).map((p) => [p.id, p]));
const graph = new RouteGraph(read('public/data/streets.json')), wayOnFoot = (f: { x: number; z: number }, t: { x: number; z: number }) => { const r = graph.find(f.x, f.z, t.x, t.z, 'foot'); if (!r) return null; const out: { x: number; z: number }[] = []; for (let i = 0; i < r.pts.length; i += 2) out.push({ x: r.pts[i], z: r.pts[i + 1] }); return out; };
const near = (s: string) => { const p = base.resolve(s)!; return { x: p.x, z: p.z }; };
const base = new Places(read('public/data/streets.json'), recs, new Map(read('public/data/world.json').heroes.map((h: { id: string }) => [h.id, h])));
/** rooms the game knows by their street doors: here the corner they are at */
const DOOR: Record<string, string> = { 'interior.arden_back_stairs': 'W 39th St & 8th Ave', 'interior.arden_lobby': 'W 39th St & 8th Ave', 'interior.penn_station_concourse': 'W 33rd St & 8th Ave', 'interior.penn_ind_platform': 'W 34th St & 8th Ave' };
const places = Object.assign(Object.create(base) as Places, { resolve: (r: string) => (DOOR[r] ? near(DOOR[r]) : base.resolve(r)) });
const bin = async (p: string) => { const b = fs.readFileSync(path.join('public/data', p)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
if (process.env.SPEED) for (const k of ['easy', 'normal', 'hard'] as const) ESCAPE_RUN[k] = Number(process.env.SPEED);
setTerrainData(await bin('terrain.bin'));
const AT = process.env.AT?.split(',').map(Number); // AT=-604,-841: he stands there
const START: Record<string, { x: number; z: number }> = { 'contact_sheet#o8': { x: -616, z: -834 }, 'independence_day#o9': { x: -905, z: -1215 }, 'tax_day#o4': { x: -894, z: -1502 }, 'shoebox#o6': { x: -480, z: -960 } }; // where a run stood, or near the place before it
const CLUMSY = Number(process.env.CLUMSY ?? 0); // 1 or -1: he runs into something and stands 1.2 s, then runs 2.5 s to that side by mistake
const WIND = Number(process.env.WIND ?? 100);
const all = process.argv.slice(2).length ? process.argv.slice(2) : ['contact_sheet#o8', 'back_stairs#o4', 'independence_day#o9', 'tax_day#o4', 'shoebox#o6'];
for (const key of all) {
  const [m, id] = key.split('#'), def = read(`content/missions/${m}.json`) as MissionDef, idx = def.objectives.findIndex((o) => o.id === id), O = def.objectives;
  let from = AT ? { x: AT[0], z: AT[1] } : START[key]; for (let k = idx; k >= 0 && !from; k--) { const o = O[k] as { at?: string; place?: string; to?: string; marker?: string }; const w = (k < idx ? places.resolve(o.to ?? '') : null) ?? places.resolve(o.at ?? o.place ?? o.marker ?? ''); if (w) from = { x: w.x, z: w.z }; }
  if (!from) { console.log(key, 'no place'); continue; }
  for (const react of [Infinity, 3]) {
    const sim = new Simulation({ seed: 1974, maxVehicles: 100, maxPeds: 300, fetchBinary: bin }); await sim.load(); sim.setClock(19 * 60);
    const kerb = sidewalkAt((sim as unknown as { core: Parameters<typeof sidewalkAt>[0] }).core, from.x, from.z, 60); if (kerb && !AT) from = { x: kerb[0], z: kerb[1] }; // on the street, not in the house beside it
    const p = { x: from.x, ...(process.env.LADDER ? { y: 0 } : {}), z: from.z, vx: 0, vz: 0, lead: 'char.teddy_arce', inCar: false, vehicleId: null, interior: null }, st: NarrativeState = { act: 1, flags: {}, missions: {}, relationships: {} };
    const step = () => { sim.setExternalActors([{ id: 'player', x: p.x, z: p.z, vx: p.vx, vz: p.vz, radius: 0.4, kind: 'player' }]); sim.setView(p.x, p.z, 0, 1); sim.update(SIM_DT, { x: p.x, z: p.z }); };
    for (let t = 0; t < 4; t += SIM_DT) step();
    const agents = createMissionAgents(sim as never, () => 'sedan')!, ends: (string | undefined)[] = []; let mark = null as { x: number; z: number } | null, asked = null as AgentSpec | null;
    const LADDER = process.env.LADDER?.split(',').map(Number); /* LADDER=x,z: over the roofs, and the ladder stands there (M8): once at its foot he is up it at 1.25 m/s */ const hop = { a: [LADDER?.[0] ?? 0, 0, LADDER?.[1] ?? 0], b: [LADDER?.[0] ?? 0, 4.7, LADDER?.[1] ?? 0] };
    const host: MissionHost = { ...(LADDER ? { climb: () => hop } : {}), wayOnFoot, roadway: () => !!process.env.ROADWAY, player: () => p, clock: () => ({ minutes: 1140, date: '1974-06-27' }), state: () => st, loadDialogue: () => new Promise(() => {}), say: async () => {}, choose: async () => '0', objective: (o) => { if (o?.target) mark = o.target; }, notify: () => {}, discover: () => {}, missionEnd: (e) => ends.push(e.reason), addMoney: () => {}, agentBegin: (s) => { asked = s; agents.begin(s); }, agentState: () => agents.state(), agentEnd: (h) => agents.end(h) };
    const rt = new MissionRuntime(host, places, new Map([[def.id, def]]), [], recs); rt.begin(def, idx);
    let t = 0, seen: number | null = null, first = 0, min = 1e9, wind = WIND, spent = false; const d3: string[] = []; const mid = places.resolve((O[idx] as { midCheckpoint?: { at?: string } }).midCheckpoint?.at ?? ''); let via = mid && Math.hypot(mid.x - from.x, mid.z - from.z) > 15 ? { x: mid.x, z: mid.z } : null; if (!process.env.CORNER) via = null; let legs: { x: number; z: number }[] | null = null; // else by the way the map shows
    for (; t < 180 && rt.active?.idx === idx; t += SIM_DT) {
      const a = agents.state(), q = a && a !== 'failed' ? a : null; if (q) { if (seen === null) { seen = t; first = q.distance; } min = Math.min(min, q.distance); const s = Math.floor(t - seen); if (d3.length <= s && s < 8) d3.push(q.distance.toFixed(0)); }
      if (seen !== null && t - seen > react && mark) { if (via && Math.hypot(via.x - p.x, via.z - p.z) < 8) via = null; if (!via && !legs && !process.env.DIRECT) legs = wayOnFoot(p, mark) ?? []; while (legs?.length && Math.hypot(legs[0].x - p.x, legs[0].z - p.z) < 6) legs.shift(); const go = via ?? legs?.[0] ?? mark, dx = go.x - p.x, dz = go.z - p.z, d = Math.hypot(dx, dz) || 1, run = t - seen - react, bump = CLUMSY && run > 5 && run < 6.2, sp = bump ? 0 : spent ? 3.4 : 6; wind += spent || bump ? 2 * SIM_DT : -11 * SIM_DT; if (wind <= 0) spent = true; else if (wind >= 30) spent = false; const wrong = CLUMSY && run > 8 && run < 10.5 ? CLUMSY : 0; p.vx = (wrong ? -dz * wrong : dx) / d * sp; p.vz = (wrong ? dx * wrong : dz) / d * sp; p.x += p.vx * SIM_DT; p.z += p.vz * SIM_DT; } else p.vx = p.vz = 0;
      if (LADDER && Math.hypot(p.x - LADDER[0], p.z - LADDER[1]) < 6.5 && (p.y ?? 0) < 4.7) { p.vx = p.vz = 0; p.x = LADDER[0]; p.z = LADDER[1]; if (!p.y) console.log(`   at the ladder after ${(t - seen!).toFixed(0)} s, he is ${q?.distance.toFixed(0)} m off`); p.y = (p.y ?? 0) + 1.25 * SIM_DT; if (p.y >= 4.7) { console.log(`   UP after ${(t - seen!).toFixed(0)} s, he is ${q?.distance.toFixed(0)} m off`); break; } }
      step(); rt.update(SIM_DT); if (process.env.WHERE && q && Math.floor(t / 5) !== Math.floor((t - SIM_DT) / 5)) console.log(`   ${(t - seen!).toFixed(0)} s: he ${q.x.toFixed(0)},${q.z.toFixed(0)} ${q.state}, ${q.distance.toFixed(0)} m off, unseen ${q.unseenS.toFixed(0)} s; me ${p.x.toFixed(0)},${p.z.toFixed(0)}`);
    }
    const A = asked as AgentSpec | null; console.log(key, react === Infinity ? 'stands still' : `runs after ${react} s`, '| asked', A ? Math.hypot(A.x - from.x, A.z - from.z).toFixed(0) : '-', 'm, appeared', first.toFixed(0), 'm | by second', d3.join(' '), '|', ends.length && ends[0] ? `FAILED (${ends})` : !ends.length && rt.active?.idx === idx ? 'still on' : 'got away', 'at', (t - (seen ?? 0)).toFixed(0), 's, nearest', min.toFixed(1));
  }
}
