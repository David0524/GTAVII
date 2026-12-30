/**
 * The whole way from a blow to an arrest on the real streets (playtest B26: the police never came). The real sim, gameplay bound to it as in the game; a player
 * who hits somebody, or is reported, and then stands still. Used by tests/policeChain.test.ts; alone it prints a table:
 *   npx tsx tools/gameplay/policeChain.ts [seconds]
 */
import fs from 'node:fs'; import path from 'node:path';
import { Simulation, SIM_DT } from '../../src/sim/index'; import { setTerrainData } from '../../src/shared/terrain'; import { Gameplay } from '../../src/gameplay/index'; import { Places } from '../../src/mission/places'; import { spawnPedNear } from '../../src/sim/peds'; import { observe } from '../../src/gameplay/police/description'; import { Rng } from '../../src/gameplay/core/rng';
const read = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8')), bin = async (p: string) => { const b = fs.readFileSync(path.join('public/data', p)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
export const PLACES: [string, string][] = [['Eighth Avenue', 'W 38th St & 8th Ave'], ['Broadway', 'Broadway & W 28th St'], ['a side street', 'W 30th St & 8th Ave'], ['Times Square', 'W 42nd St & 7th Ave'], ['the Flatiron', 'Broadway & W 23rd St'], ['Madison', 'E 26th St & Madison Ave']];
export interface Chain { reported: number | null; sent: number | null; near: number | null; spotted: number | null; stop: number | null; arrested: number | null; units: string; closest: number }
export async function chain(at: string, minutes: number, o: { seconds: number; seed?: number; /** a beat cop of the street this far off who sees the blow */ cop?: number; kind?: string; /** he waits in a public room, 8 m behind its street door */ room?: boolean }): Promise<Chain> {
  setTerrainData(await bin('terrain.bin')); const streets = new Places(read('public/data/streets.json'), new Map(), new Map()), q = streets.resolve(at); if (!q) throw new Error(`no such corner: ${at}`);
  const sim = new Simulation({ seed: o.seed ?? 1974, maxVehicles: 150, maxPeds: 400, fetchBinary: bin }); await sim.load(); sim.setClock(minutes);
  const c = (sim as unknown as { sidewalkNear?(x: number, z: number): { x: number; z: number } | null }).sidewalkNear?.(q.x + 9, q.z + 9), pos: [number, number, number] = [c?.x ?? q.x + 9, 0, c?.z ?? q.z + 9];
  const step = () => { sim.setExternalActors([{ id: 'player', x: pos[0], z: pos[2], vx: 0, vz: 0, radius: 0.4, kind: 'player' }]); sim.setView(pos[0], pos[2], 0, 1); sim.update(SIM_DT, { x: pos[0], z: pos[2] }); };
  for (let t = 0; t < 12; t += SIM_DT) step();
  const g = new Gameplay({ quality: 'high', content: { items: null, shops: null, weapons: null } } as never); g.bindPlayer({ id: 'player', lead: 'char.teddy_arce', position: () => pos, aim: () => ({ origin: [pos[0], 1.5, pos[2]], dir: [0, 0, -1] }) } as never); g.bindSim(sim as never); g.setClock({ minutes });
  if (o.room) { const d = pos.slice() as typeof pos; g.publicRoom = { key: 'lobby', y: 0, door: [d[0], d[2]], in: [d[0] + 1.2, d[2]], middle: [d[0] + 5, d[2]] } as never; pos[0] += 8; g.setContext({ indoors: true, indoorsPublic: true } as never); }
  const r: Chain = { reported: null, sent: null, near: null, spotted: null, stop: null, arrested: null, units: '', closest: Infinity }; let t = 0; const kinds = new Set<string>();
  g.on('police', (e: { kind: string; unitKind?: string }) => { if (e.kind === 'reported') r.reported ??= t; if (e.kind === 'dispatched') { r.sent ??= t; kinds.add(e.unitKind ?? '?'); } if (e.kind === 'spotted') r.spotted ??= t; if (e.kind === 'stop' || e.kind === 'pursuit') r.stop ??= t; if (e.kind === 'arrested') r.arrested ??= t; });
  g.policeSys.on('reported' as never, () => { r.reported ??= t; }); g.policeSys.on('spotted' as never, () => { r.spotted ??= t; }); g.policeSys.on('stop' as never, () => { r.stop ??= t; }); g.policeSys.on('pursuit' as never, () => { r.stop ??= t; }); g.policeSys.on('arrested' as never, () => { r.arrested ??= t; });
  if (o.cop) { const S = (sim as unknown as { core: { reg: { list: { def: { id: string } }[] } } }).core, a = S.reg.list.find((q) => q.def.id === 'npc.beat_cop'); const p = spawnPedNear(S as never, pos[0] + o.cop, pos[2], a as never, 30) as unknown as { x: number; z: number; yaw: number } | null; if (!p) throw new Error('no beat cop');
    pos[0] = p.x - Math.sin(p.yaw) * o.cop; pos[2] = p.z - Math.cos(p.yaw) * o.cop; for (let i = 0; i < 6; i++) { step(); g.update(SIM_DT); } g.crime('assault', { victim: 'ped:x' } as never); }
  else g.policeSys.file({ witness: 'ped:w', perp: 'player', kinds: [(o.kind ?? 'assault') as never], desc: observe(g.suspect()!.appearance, 0.85, new Rng(7)), lastKnown: [pos[0], pos[2]], crimeAt: [pos[0], pos[2]], via: 'phone', time: 0 } as never);
  if (g.policeSys.reports.length) r.reported ??= 0;
  const log: string[] = []; let lt = 0;
  for (; t < o.seconds && r.arrested === null; t += SIM_DT) { step(); g.update(SIM_DT); if (process.env.TRACE && (lt -= SIM_DT) <= 0) { lt = 4; log.push(`${t.toFixed(0)} me ${pos[0].toFixed(0)},${pos[2].toFixed(0)} ` + [...g.policeSys.units.values()].map((u) => { const p = (sim as unknown as { core: { peds: { id: number; cop2?: { id: number }; state: string; goal: unknown }[] } }).core.peds.find((q) => q.cop2 && (g.mirror as unknown as { agentOf: Map<string, number> }).agentOf.get(u.id) === q.id) as { state: string; goal: { kind: string; x: number; z: number } | null; path?: unknown[] } | undefined; return `${u.id} ${u.kind} ${u.state} ${u.x.toFixed(0)},${u.z.toFixed(0)} v${u.speed.toFixed(1)} -> ${u.target?.map((v) => v.toFixed(0))} rc${u.recog.toFixed(1)} [${p?.state} ${p?.goal?.kind} ${p?.path?.length}]`; }).join(" | ")); } for (const u of g.policeSys.units.values()) { const d = Math.hypot(u.x - pos[0], u.z - pos[2]); if (u.report !== null && u.kind !== 'roadblock') { r.closest = Math.min(r.closest, d); if (d < 25) r.near ??= t; } } }
  if (process.env.TRACE) console.log(log.join("\n"));
  r.units = [...kinds].join('+') || [...g.policeSys.units.values()].map((u) => `${u.kind}:${u.state}`).join(' '); return r;
}
if (process.argv[1]?.endsWith('policeChain.ts')) {
  const s = Number(process.argv[2] ?? 240), f = (v: number | null) => (v === null ? '   -' : v.toFixed(0).padStart(4));
  console.log('place'.padEnd(20), 'case'.padEnd(18), 'hour  rep sent near spot stop arrest closest units');
  for (const [n, at] of PLACES) for (const h of [14, 23]) for (const [w, o] of [['reported', { kind: 'assault' }], ['reported, armed', { kind: 'assault_weapon' }], ['cop 4 m off', { cop: 4 }], ['in a lobby', { kind: 'assault', room: true }]] as const) { try { const r = await chain(at, h * 60, { seconds: s, ...o }); console.log(n.padEnd(20), w.padEnd(18), `${h}:00`, f(r.reported), f(r.sent), f(r.near), f(r.spotted), f(r.stop), f(r.arrested), r.closest.toFixed(0).padStart(6), r.units); } catch (e) { console.log(n, w, String((e as Error).message).slice(0, 200)); } }
}
