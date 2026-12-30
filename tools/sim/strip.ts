/**
 * Eighth Avenue and Times Square's corner by the hour (src/sim/strip.ts): who stands there, on the sidewalk, in twos, and gone in the morning.
 *   npx tsx tools/sim/strip.ts [--seed 1974]
 */
import fs from 'node:fs'; import path from 'node:path';
import { Simulation, SIM_DT } from '../../src/sim/index.ts'; import { roadway } from '../../src/sim/peds.ts';
const ROOT = path.resolve(import.meta.dirname, '../..'), DATA = path.join(ROOT, 'public/data'), i0 = process.argv.indexOf('--seed'), SEED = i0 > 0 ? +process.argv[i0 + 1] : 1974, V = process.argv.includes('-v');
const fetchBinary = async (p: string) => { const b = fs.readFileSync(path.join(DATA, p)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); }, problems: string[] = [];
const PEOPLE = path.join(ROOT, 'content/npc_archetypes'), GAME = fs.readdirSync(PEOPLE).filter((n) => n.endsWith('.json')).sort().map((n) => JSON.parse(fs.readFileSync(path.join(PEOPLE, n), 'utf8')));
/** hour, place, rows that have to be there: [fewest, most] */
const CASES: [string, number, number, number, number, number, Record<string, [number, number]>][] = [
  ['Eighth 12:30', 12.5, -877, -1310, 0, 500, { 'strip.eighth_day': [2, 3] }],
  ['Eighth 21:30', 21.5, -877, -1370, 0, 500, { 'strip.eighth_night': [6, 14], 'strip.plainclothes': [2, 2] }],
  ['Eighth 21:30, Low', 21.5, -877, -1370, 0, 240, { 'strip.eighth_night': [2, 8] }],
  ['Eighth 3:00', 3, -877, -1260, 0, 500, { 'strip.eighth_late': [2, 6] }],
  ['Eighth 7:00', 7, -877, -1370, 0, 500, {}],
  ['42nd 20:00', 20, -740, -1560, 0, 500, { 'strip.deuce_doorman': [3, 4] }],
  ['Times Square 20:00', 20, -590, -1590, 0, 500, { 'strip.ts_doorman': [1, 5], 'strip.barker': [1, 2], 'strip.handbills': [1, 3] }],
];
for (const [name, h, x, z, , mp, need] of CASES) {
  const sim = new Simulation({ archetypes: GAME, seed: SEED, maxVehicles: 90, maxPeds: mp, fetchBinary }); await sim.load(); sim.setClock(h * 60); const C = (sim as any).core, most: Record<string, number> = {}, sum: Record<string, number> = {}; let n = 0, road = 0, close = 0, alone = 0, women = 0, moved = 0; const start = new Map<number, [number, number]>(); let calls = 0; sim.on('pedGreets', (e: any) => { if (e.pool === 'barks.door_calls') calls++; });
  for (let k = 0; k < 240 / SIM_DT; k++) {
    sim.setExternalActors([{ id: 'player', x, z, vx: 0, vz: 0, radius: 0.4, kind: 'player' }]); sim.setView(x, z, 0, 1); sim.update(SIM_DT, { x, z }); if (k % 30) continue; n++;
    const S = sim.strip.standing, by: Record<string, number> = {}; for (const q of S) by[q.row] = (by[q.row] ?? 0) + 1; for (const r in by) { most[r] = Math.max(most[r] ?? 0, by[r]); sum[r] = (sum[r] ?? 0) + by[r]; }
    const P = S.map((q) => ({ ...q, p: C.pedById.get(q.id) })).filter((q) => q.p?.alive);
    for (const q of P) { const p = q.p; if (roadway(C, p.x, p.z)) road++; if (!start.has(p.id)) start.set(p.id, [p.x, p.z]); else { const s = start.get(p.id)!; if (Math.hypot(p.x - s[0], p.z - s[1]) > 3) { moved++; } } for (const o of P) if (o.id > q.id && Math.hypot(o.p.x - p.x, o.p.z - p.z) < 0.5) close++; if (/eighth|plain/.test(q.row)) { women++; if (!P.some((o) => o !== q && o.row === q.row && Math.hypot(o.p.x - p.x, o.p.z - p.z) < 3)) alone++; } }
  }
  const avg: Record<string, number> = {}; for (const r in sum) avg[r] = +(sum[r] / n).toFixed(1); console.log(name, JSON.stringify(avg), JSON.stringify({ road, close, alonePct: +(100 * alone / Math.max(1, women)).toFixed(1), moved, calls, peds: sim.peds.length }));
  if (V) console.log((sim.strip.posts ?? []).map((q) => `${q.row.id.slice(6)}#${q.n}${q.ped >= 0 ? '*' : ''}`).join(' '));
  for (const r in need) if ((avg[r] ?? 0) < need[r][0] * 0.7 || (most[r] ?? 0) > need[r][1]) problems.push(`${name}, ${r}: ${avg[r] ?? 0} on average, at most ${most[r] ?? 0} (want ${need[r].join('-')})`);
  if (!Object.keys(need).length && Object.keys(sum).length) problems.push(`${name}: still there ${JSON.stringify(avg)}`); if (road || close) problems.push(`${name}: ${road} in the road, ${close} inside each other`); if (alone > women * 0.05) problems.push(`${name}: ${alone} of ${women} alone`);
  if (/42nd|Times/.test(name) && calls < 4) problems.push(`${name}: ${calls} calls in four minutes`);
}
console.log(problems.length ? `FAIL\n  ${problems.join('\n  ')}` : 'PASS'); process.exit(problems.length ? 1 : 0);
