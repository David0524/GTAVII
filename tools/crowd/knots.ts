/**
 * Where people stand in tight knots: the simulation alone, no pictures. A knot is 4 or more people linked by gaps under 1.3 m.
 *   npx tsx tools/crowd/knots.ts [--hours 12.5,17.5] [--root <another checkout>]
 * Prints for each spot who is in the knots and what they are doing, and how the walkers away from corners are spread:
 * alone, in twos and threes, or more, and the gaps between groups.
 */
import fs from 'node:fs';
import path from 'node:path';
const args = process.argv.slice(2), arg = (k: string, d: string) => (args.includes(k) ? args[args.indexOf(k) + 1] : d), ROOT = path.resolve(arg('--root', path.resolve(import.meta.dirname, '../..')));
const { Simulation } = await import(path.join(ROOT, 'src/sim/index.ts')), { setTerrainData } = await import(path.join(ROOT, 'src/shared/terrain.ts'));
const DATA = path.join(ROOT, 'public/data'), fetchBinary = async (u: string) => { const b = fs.readFileSync(path.join(DATA, u.replace(/^.*data\//, ''))); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
setTerrainData(await fetchBinary('terrain.bin'));
interface P { id: number; x: number; z: number; state: string; archetype: string; mate?: number }
const groups = (l: P[], gap: number) => { const left = new Set(l), out: P[][] = []; while (left.size) { const a = [...left][0], g = [a]; left.delete(a); for (let k = 0; k < g.length; k++) for (const q of left) if (Math.hypot(q.x - g[k].x, q.z - g[k].z) < gap) { left.delete(q); g.push(q); } out.push(g); } return out; };
const spots: [number, number][] = [[2, -14], [-7, -31], [62, -92], [-29, -42], [-10, -60], [40, -40], [-60, -10], [90, -20], [-120, -40], [20, -160], [-318, -852]], all = new Map<string, number>(), sizes = [0, 0, 0, 0]; let inKnots = 0, people = 0;
for (const t of arg('--hours', '12.5,17.5').split(',').map(Number)) for (const [x, z] of spots) {
  const sim = new Simulation({ seed: 1974 + Math.round(x), maxVehicles: 60, maxPeds: 400, fetchBinary }); await sim.load(); sim.setClock(t * 60);
  const knots = new Map<string, number>();
  for (let f = 0; f < 60 * 20; f++) {
    sim.update(1 / 20, { x, y: 1.7, z, dx: 0, dz: -1 }); if (f < 400 || f % 200) continue;
    const near = (sim.peds as P[]).filter((p) => Math.hypot(p.x - x, p.z - z) < 60); people += near.length;
    for (const g of groups(near, 1.3)) if (g.length >= 4) { inKnots += g.length; const c = new Map<string, number>(); for (const p of g) { c.set(p.state, (c.get(p.state) ?? 0) + 1); all.set(p.state, (all.get(p.state) ?? 0) + 1); } const k = `${g.length} at ${g[0].x.toFixed(0)},${g[0].z.toFixed(0)}: ${[...c].sort((a, b) => b[1] - a[1]).map(([s, n]) => `${n} ${s}`).join(', ')}`; knots.set(k, f / 20); }
    const walk = near.filter((p) => p.state === 'walk' && !near.some((q) => q.state === 'waitCross' && Math.hypot(p.x - q.x, p.z - q.z) < 5)); for (const g of groups(walk, 1.3)) sizes[Math.min(3, g.length - 1)] += g.length;
  }
  console.log(`${x},${z} at ${t}: ${knots.size ? [...knots].map(([k, s]) => `${s}s ${k}`).join(' | ') : 'no knots'}`);
}
const w = sizes.reduce((a, b) => a + b, 0);
console.log(`in knots of 4 or more: ${(100 * inKnots / people).toFixed(0)}% of ${people}; by what they do: ${[...all].sort((a, b) => b[1] - a[1]).map(([s, n]) => `${s} ${n}`).join(', ')}`);
console.log(`walkers away from the lights: alone ${(100 * sizes[0] / w).toFixed(0)}%, twos ${(100 * sizes[1] / w).toFixed(0)}%, threes ${(100 * sizes[2] / w).toFixed(0)}%, more ${(100 * sizes[3] / w).toFixed(0)}%`);
