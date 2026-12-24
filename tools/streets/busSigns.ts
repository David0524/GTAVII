/** A bus stop sign at the head of every stop the sim's buses serve (public/data/lanes.bin), 0.45 m in from the curb, facing the traffic.
 *    npx tsx tools/streets/busSigns.ts   ->  public/data/busstops.json  ["busstop", x, z, yaw][]
 *  Run after furniture.ts and curbTrash.ts: a sign keeps clear of what stands there, sliding up to 8 m back along the zone. */
import fs from 'node:fs'; import { readLaneGraph } from '../../src/sim/laneFormat'; import { onWalk } from './onWalk'; import { placeStreetLights } from '../../src/world/StreetLights';
const J = (f: string) => JSON.parse(fs.readFileSync(`public/data/${f}`, 'utf8')), buf = (f: string) => new Uint8Array(fs.readFileSync(f)).buffer as ArrayBuffer, g = readLaneGraph(buf('public/data/lanes.bin')), furn = J('furniture.json');
const things = [...furn.items.map((q: number[]) => [q[1], q[2], String(q[0]) === 'newsstand' ? 2 : 0.7]), ...furn.signals.map((q: number[]) => [q[0], q[1], 0.6]), ...furn.signs.map((q: number[]) => [q[0], q[1], 0.6]), ...J('curbtrash.json').map((q: number[]) => [q[1], q[2], 0.7]), ...J('shopwork.json').map((q: number[]) => [q[1], q[2], 0.8]), ...placeStreetLights(J('streets.json')).map((p) => [p.x, p.z, 0.6])] as number[][];
const out: [string, number, number, number][] = [], had = furn.items.filter((q: unknown[]) => q[0] === 'busstop') as [string, number, number, number][]; let none = 0, there = 0;
for (const b of g.busStops) {
  const L = g.links[b.link], P = L.pts as unknown as ArrayLike<number>, pt = (s: number) => { let d = 0; const st = 2; for (let k = st; k < P.length; k += st) { const dx = P[k] - P[k - st], dz = P[k + st - 1] - P[k - 1], l = Math.hypot(dx, dz); if (d + l >= s || k + st >= P.length) { const t = Math.min(1, Math.max(0, (s - d) / (l || 1))); return [P[k - st] + dx * t, P[k - 1] + dz * t, dx / l, dz / l]; } d += l; } return null; };
  const side = L.laneIndex === 0 ? 1 : -1; let best: [number, number, number] | null = null;
  for (let back = -1; back < 8 && !best; back += 0.5) { const o = pt(Math.max(0, b.s - back)); if (!o) break; const [x, z, dx, dz] = o; for (let e = L.width / 2; e < L.width / 2 + 5; e += 0.05) { const a = x - dz * side * e, c = z + dx * side * e; if (!onWalk(a, c)) continue; const qx = x - dz * side * (e + 0.45), qz = z + dx * side * (e + 0.45); if (onWalk(qx, qz) && things.every((t) => Math.hypot(t[0] - qx, t[1] - qz) > t[2])) best = [qx, qz, Math.atan2(-dx, -dz)]; break; } }
  if (!best) { none++; continue; } if (had.some((q) => Math.hypot(q[1] - best![0], q[2] - best![1]) < 25)) { there++; continue; }
  things.push([best[0], best[1], 1]); out.push(['busstop', +best[0].toFixed(2), +best[1].toFixed(2), +best[2].toFixed(3)]);
}
fs.writeFileSync('public/data/busstops.json', JSON.stringify(out)); console.log(`${g.busStops.length} stops: ${out.length} signs set, ${there} had one within 25 m, ${none} without room`);
