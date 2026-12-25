/**
 * Getting away on foot on the real streets (oversight, 25 Dec: about half the time at level one when he plays well, rarely at three). The real sim with its people and
 * traffic, the city's real building outlines between him and the police, gameplay bound to the sim as in the game. An officer `cop` meters off sees the blow; the player
 * needs a second, runs along the sidewalks and crosswalks (5 m/s while he has the wind, then 3.2), at every corner takes the way that leads out of sight and away from
 * the police he can see, and once nobody has seen him for three seconds does what his plan says: `walk` on, or `door`: in at the next public door within twenty meters of walking.
 *   npx tsx tools/gameplay/footEscape.ts [--seeds 4] [--levels 1,2,3] [--cop 12] [--trace 1:0:walk:0]     (level:place:plan:seed)
 */
import fs from 'node:fs'; import path from 'node:path';
import { Simulation, SIM_DT } from '../../src/sim/index'; import { setTerrainData } from '../../src/shared/terrain'; import { readChunk } from '../../src/shared/chunkFormat'; import { Gameplay } from '../../src/gameplay/index'; import { Places } from '../../src/mission/places'; import { sampleAt } from '../../src/sim/geom'; import { PLACES } from './policeChain';
const read = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8')), bin = async (p: string) => { const b = fs.readFileSync(path.join('public/data', p)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
export const HEAT: Record<number, number> = { 1: 1, 2: 2.3, 3: 3.3 };
/** building outlines as wall pieces in a 25 m grid: what stops a look */
let walls: Map<string, number[][]> | null = null;
function city() {
  if (walls) return walls; walls = new Map();
  for (const f of fs.readdirSync('public/data/chunks')) { const m = /^(-?\d+)_(-?\d+)\.bin$/.exec(f); if (!m) continue; const b = fs.readFileSync(`public/data/chunks/${f}`), c = readChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer), ox = (c.i + 0.5) * 200, oz = (c.j + 0.5) * 200;
    for (const q of c.buildings) if (q.minHeight < 2) for (const r of q.rings) for (let k = 0, j = r.length - 2; k < r.length; j = k, k += 2) { const s = [r[j] + ox, r[j + 1] + oz, r[k] + ox, r[k + 1] + oz], n = Math.ceil(Math.hypot(s[2] - s[0], s[3] - s[1]) / 12) || 1, seen = new Set<string>(); for (let i = 0; i <= n; i++) { const key = `${Math.floor((s[0] + ((s[2] - s[0]) * i) / n) / 25)},${Math.floor((s[1] + ((s[3] - s[1]) * i) / n) / 25)}`; if (!seen.has(key)) { seen.add(key); (walls.get(key) ?? walls.set(key, []).get(key)!).push(s); } } } }
  return walls;
}
/** how far one sees from (x,z) along (dx,dz), at most `max` */
export function look(x: number, z: number, dx: number, dz: number, max: number): number {
  const W = city(); let best = max; const done = new Set<number[]>();
  for (let t = 0; t < max + 12; t += 10) for (const [a, b] of [[0, 0], [6, 0], [-6, 0], [0, 6], [0, -6]]) for (const s of W.get(`${Math.floor((x + dx * Math.min(t, max) + a) / 25)},${Math.floor((z + dz * Math.min(t, max) + b) / 25)}`) ?? []) { if (done.has(s)) continue; done.add(s);
    const ex = s[2] - s[0], ez = s[3] - s[1], den = dx * ez - dz * ex; if (Math.abs(den) < 1e-9) continue; const u = ((s[0] - x) * ez - (s[1] - z) * ex) / den, v = ((s[0] - x) * dz - (s[1] - z) * dx) / den; if (u > 0.05 && u < best && v >= 0 && v <= 1) best = u; }
  return best;
}
export interface Escape { result: 'caught' | 'away' | 'still out'; t: number; units: string; /** seconds until nobody saw him the first time */ lost: number | null; stops: number }
export async function footEscape(at: string, level: number, plan: 'walk' | 'door', seed: number, o: { cop?: number; trace?: boolean; cap?: number } = {}): Promise<Escape> {
  setTerrainData(await bin('terrain.bin')); const q = new Places(read('public/data/streets.json'), new Map(), new Map()).resolve(at)!;
  const sim = new Simulation({ seed: 1974 + seed, maxVehicles: 150, maxPeds: 400, fetchBinary: bin }); await sim.load(); sim.setClock(14 * 60);
  const core = (sim as unknown as { core: { net: { g: { walkEdges: { a: number; b: number; kind: number; pts: Float32Array }[]; walkNodes: { x: number; z: number }[] }; walkCum: Float32Array[]; walkLen: Float32Array; sidewalksNear(x: number, z: number, r: number, s: Set<number>): Set<number> } } }).core, net = core.net, E = net.g.walkEdges, out = [0, 0, 0, 0] as [number, number, number, number];
  const at2 = new Map<number, number[]>(); E.forEach((e, i) => { for (const n of [e.a, e.b]) (at2.get(n) ?? at2.set(n, []).get(n)!).push(i); });
  let edge = -1, s = 0, dir = 1, bd = 1e9; for (const i of net.sidewalksNear(q.x + 9, q.z + 9, 60, new Set())) for (let t = 2; t < net.walkLen[i]; t += 4) { sampleAt(E[i].pts as never, net.walkCum[i] as never, t, out); const d = Math.hypot(out[0] - q.x - 9, out[1] - q.z - 9); if (d < bd) { bd = d; edge = i; s = t; } }
  const pos: [number, number, number] = [0, 0, 0], place = () => { sampleAt(E[edge].pts as never, net.walkCum[edge] as never, s, out); pos[0] = out[0]; pos[2] = out[1]; }; place();
  let v = 0; const step = () => { sim.setExternalActors([{ id: 'player', x: pos[0], z: pos[2], vx: out[2] * v * dir, vz: out[3] * v * dir, radius: 0.4, kind: 'player' }]); sim.setView(pos[0], pos[2], 0, 1); sim.update(SIM_DT, { x: pos[0], z: pos[2] }); };
  for (let t = 0; t < 12; t += SIM_DT) step();
  const g = new Gameplay({ quality: 'high', seed: 1974 + seed, content: { items: null, shops: null, weapons: null } } as never); g.bindPlayer({ id: 'player', lead: 'char.teddy_arce', position: () => pos, aim: () => ({ origin: [pos[0], 1.5, pos[2]], dir: [0, 0, -1] }) } as never); g.bindSim(sim as never); g.setClock({ minutes: 14 * 60 });
  let door = -1; g.bindWorld({ ground: () => 0, ray: (a: number[], d: number[], max: number) => { if (door >= 0 && Math.hypot(a[0] - pos[0], a[2] - pos[2]) < 8.5) return null; const h = Math.hypot(d[0], d[2]); if (h < 1e-3) return null; const L = look(a[0], a[2], d[0] / h, d[2] / h, max * h) / h; return L < max - 1e-6 ? { t: L, dist: L, point: [a[0] + d[0] * L, a[1] + d[1] * L, a[2] + d[2] * L], normal: [0, 0, 1], material: 'brick', id: 'wall' } : null; } } as never);
  // the officer who sees it, down the same sidewalk, a man who takes nothing
  { const far = s + (o.cop ?? 12) < net.walkLen[edge] ? 1 : -1; sampleAt(E[edge].pts as never, net.walkCum[edge] as never, Math.max(0, Math.min(net.walkLen[edge], s + far * (o.cop ?? 12))), out); const c = g.registerPolice('foot', g.policeSys.precinctAt(pos[0], pos[2]).id, out[0], out[1], { corrupt: 0 } as never); c.yaw = Math.atan2(-(pos[0] - out[0]), -(pos[2] - out[1])); dir = -far; place(); }
  g.crime('assault', { victim: 'ped:x', visible: true, noise: 10 } as never); let r = g.policeSys.reports.find((x) => x.perp === 'player'); for (let t = 0; t < 8 && !r; t += SIM_DT) { step(); g.update(SIM_DT); r = g.policeSys.reports.find((x) => x.perp === 'player'); } if (!r) return { result: 'still out', t: 0, units: 'no report', lost: null, stops: 0 }; r.heat = Math.max(r.heat, HEAT[level]); if (level === 1) r.heat = HEAT[1];
  let cuffed = false, stops = 0, unseen = 0, lost: number | null = null, t = 0, lt = 0; const kinds = new Set<string>(); g.policeSys.on('arrested', () => { cuffed = true; }); g.policeSys.on('stop', () => { stops++; }); g.on('arrested' as never, (() => { cuffed = true; }) as never);
  const sees = (u: { x: number; z: number }, x: number, z: number) => { const dx = u.x - x, dz = u.z - z, d = Math.hypot(dx, dz) || 1; return d < 80 && look(x, z, dx / d, dz / d, d) >= d - 0.3; };
  for (; t < (o.cap ?? 420) && !cuffed && g.policeSys.reports.some((x) => x.perp === 'player'); t += SIM_DT) {
    const us = [...g.policeSys.units.values()].filter((u) => u.state !== 'down' && u.state !== 'leave' && u.report !== null); for (const u of us) kinds.add(u.kind);
    const eyes = door < 0 && us.some((u) => u.lostFor < 0.5 && u.lastSeen !== null && sees(u, pos[0], pos[2]) && Math.hypot(u.x - pos[0], u.z - pos[2]) < 60); unseen = eyes ? 0 : unseen + SIM_DT; if (unseen > 3 && lost === null) lost = t;
    if (door < 0 && t > 1) {
      if (plan === 'door' && unseen > 3) { door = unseen > 7 ? t : -1; if (door >= 0) { v = 0; const w = [90, -90].map((k) => { const y = Math.atan2(out[2], out[3]) + (k * Math.PI) / 180; return [Math.sin(y), Math.cos(y)]; }).sort((p, q) => look(pos[0], pos[2], p[0], p[1], 30) - look(pos[0], pos[2], q[0], q[1], 30))[0], d = [pos[0], pos[2]]; g.publicRoom = { key: 'room', y: 0, door: d, in: [d[0] + w[0] * 1.2, d[1] + w[1] * 1.2], middle: [d[0] + w[0] * 5, d[1] + w[1] * 5] } as never; pos[0] += w[0] * 8; pos[2] += w[1] * 8; /* (a bar with an open door: whoever looks in sees him) */ g.setContext({ indoors: true, indoorsPublic: true, speed: 0, sprinting: false } as never); } }
      const run = unseen < 6, sp = run && g.canSprint(); v = door >= 0 ? 0 : run ? (sp ? 5 : 3.2) : 1.4; g.setContext({ speed: v, sprinting: sp } as never); s += dir * v * SIM_DT;
      if (s < 0 || s > net.walkLen[edge]) { // a corner: out of their sight and away from them, not back
        const n = dir > 0 ? E[edge].b : E[edge].a, near = us.filter((u) => sees(u, pos[0], pos[2])); let best = -1e9, pick = edge, pd = -dir;
        for (const i of at2.get(n) ?? []) { if (i === edge) continue; const e = E[i], d = e.a === n ? 1 : -1; sampleAt(e.pts as never, net.walkCum[i] as never, d > 0 ? Math.min(net.walkLen[i], 14) : Math.max(0, net.walkLen[i] - 14), out); const x = out[0], z = out[1], far = near.length ? Math.min(...near.map((u) => Math.hypot(u.x - x, u.z - z))) : 60, hid = near.length ? near.filter((u) => !sees(u, x, z)).length / near.length : 0, m = far + hid * 25 + (net.walkLen[i] < 6 ? -4 : 0) + (at2.get(e.a === n ? e.b : e.a)!.length < 2 ? -200 : 0) + ((seed * 7 + i) % 5); if (m > best) { best = m; pick = i; pd = d; } }
        edge = pick; dir = pd; s = dir > 0 ? 0.01 : net.walkLen[edge] - 0.01;
      }
      if (door < 0) place();
    }
    step(); g.update(SIM_DT);
    if (o.trace && (lt -= SIM_DT) <= 0) { lt = 3; const x = g.policeSys.reports.find((y) => y.perp === 'player'); console.log(t.toFixed(0).padStart(4), `me ${pos[0].toFixed(0)},${pos[2].toFixed(0)} v${v}`, eyes ? 'seen' : `unseen ${unseen.toFixed(0)}`, door >= 0 ? 'indoors' : '', `heat ${x?.heat.toFixed(2)}`, us.map((u) => `${u.kind[0]}:${u.state} ${Math.hypot(u.x - pos[0], u.z - pos[2]).toFixed(0)}m v${u.speed.toFixed(1)}`).join(' | ')); }
  }
  return { result: cuffed ? 'caught' : g.policeSys.reports.some((x) => x.perp === 'player') ? 'still out' : 'away', t, units: [...kinds].join('+'), lost, stops };
}
if (process.argv[1]?.endsWith('footEscape.ts')) {
  const A = process.argv, arg = (k: string, d: string) => { const i = A.indexOf(`--${k}`); return i > 0 ? A[i + 1] : d; }, tr = arg('trace', ''), cop = +arg('cop', '12');
  if (tr) { const [l, p, w, q] = tr.split(':'); console.log(await footEscape(PLACES[+p][1], +l, w as 'walk', +q, { trace: true, cop })); process.exit(0); }
  for (const l of arg('levels', '1,2,3').split(',').map(Number)) for (const w of arg('plans', 'walk,door').split(',') as ('walk' | 'door')[]) { const rs: Escape[] = []; for (const [, at] of PLACES) for (let q = 0; q < +arg('seeds', '2'); q++) rs.push(await footEscape(at, l, w, q, { cop })); const n = (k: string) => rs.filter((r) => r.result === k).length, md = (a: number[]) => (a.length ? a.sort((x, y) => x - y)[a.length >> 1].toFixed(0) : '-'); console.log(`level ${l} ${w.padEnd(5)} away ${n('away')} of ${rs.length}, caught ${n('caught')}, still out ${n('still out')}; away after ${md(rs.filter((r) => r.result === 'away').map((r) => r.t))} s, caught after ${md(rs.filter((r) => r.result === 'caught').map((r) => r.t))} s, first unseen after ${md(rs.filter((r) => r.lost !== null).map((r) => r.lost!))} s`); }
}
