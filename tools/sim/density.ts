/**
 * How full our sidewalks are, beside research 2's table (docs/research/buildings/SIDEWALK_CROWDS.md on claude/building-research-74-west):
 * people on one sidewalk per 30 m, by place and hour, mean of ten looks over a minute and a half. The table's own numbers are mostly advice,
 * not counts; a report, not a check. npx tsx tools/sim/density.ts [--seed N]
 */
import fs from 'node:fs';
import path from 'node:path';
import { Simulation, SIM_DT } from '../../src/sim/index';
import { WalkKind } from '../../src/sim/laneFormat';
import { projectOnPoly } from '../../src/sim/geom';

const bytes = async (p: string) => { const b = fs.readFileSync('public/data/' + p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
const DIR = 'content/npc_archetypes', archetypes = fs.readdirSync(DIR).filter((n) => n.endsWith('.json')).sort().map((n) => JSON.parse(fs.readFileSync(path.join(DIR, n), 'utf8')));
const HOURS = [9, 13, 18, 21.5];
/** name, middle of the stretch, half its length, the table's people per 30 m at the four hours */
const PLACES: [string, number, number, number, number[]][] = [
  ['W 34th at Herald Square', -400, -893, 45, [25, 50, 45, 10]], ['W 42nd, Seventh to Eighth, north', -850, -1553, 60, [15, 30, 35, 35]],
  ['Fifth at W 23rd', -20, -60, 45, [15, 12, 15, 3]], ['Broadway, W 28th to W 31st', -215, -560, 60, [8, 6, 6, 1]], ['side street of the Tenderloin, W 29th', -500, -430, 60, [3, 5, 4, 1]],
];
const seed = process.argv.includes('--seed') ? +process.argv[process.argv.indexOf('--seed') + 1] : 7;
for (const [name, x, z, half, want] of PLACES) for (let h = 0; h < 4; h++) {
  const s = new Simulation({ archetypes, seed, maxVehicles: 120, maxPeds: 500, fetchBinary: bytes } as never); await s.load(); s.setClock(HOURS[h] * 60);
  const C = (s as any).core, net = C.net; let e = -1, bd = 60;
  for (const k of net.sidewalksNear(x, z, 60, new Set())) { const E = net.g.walkEdges[k]; if (E.kind !== WalkKind.Sidewalk || net.walkLen[k] < 45) continue; const d = projectOnPoly(E.pts, x, z).d; if (d < bd) { bd = d; e = k; } }
  if (e < 0) { console.log(name, 'no sidewalk'); continue; }
  const E = net.g.walkEdges[e], s0 = projectOnPoly(E.pts, x, z).s, a = Math.max(0, s0 - half), b = Math.min(net.walkLen[e], s0 + half); let n = 0, stand = 0, looks = 0;
  for (let k = 0; k < 90 / SIM_DT; k++) {
    s.setView(x, z, 0, -1); s.update(SIM_DT, { x, z }); if (k < 45 / SIM_DT || k % Math.round(4.5 / SIM_DT)) continue; looks++;
    for (const p of C.peds) { if (!p.alive || p.onRoad || p.edge !== e) continue; const q = projectOnPoly(E.pts, p.x, p.z); if (q.d < 7 && q.s >= a && q.s <= b) { n++; if (p.v < 0.2) stand++; } }
  }
  console.log(`${name.padEnd(38)} ${String(HOURS[h]).padStart(4)}  e${e} ${net.g.roads[E.owner]?.name ?? ''} ${(b - a).toFixed(0)} m  ours ${(n / looks / (b - a) * 30).toFixed(1).padStart(5)}  table ${String(want[h]).padStart(3)}  standing ${(100 * stand / Math.max(1, n)).toFixed(0)}%`);
}
