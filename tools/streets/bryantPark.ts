/** Bryant Park's benches and lamps in rows along its walks (the 1934 plan, still there in 1974), in place of the map data's loose grid.
 *    npx tsx tools/streets/bryantPark.ts [--write]     public/data/parks.json; run after tools/pipeline/build.ts
 *  Lawn x -272..-198, z -1490..-1442; hedges and plane rows as in vegetation's src/vegetation/bryant.ts, openings at the middle of each side.
 *  A bench [x, z, yaw] faces (sin yaw, cos yaw). Only benches and lamps inside the park change; what the rows have no room for goes. */
import fs from 'node:fs'; import { GroundKind, readChunk } from '../../src/shared/chunkFormat';
const F = 'public/data/parks.json', P = JSON.parse(fs.readFileSync(F, 'utf8')) as { benches: number[][]; lamps: number[][]; trees: number[][] }, S = 200, C = new Map<string, ReturnType<typeof readChunk>>();
const inRing = (x: number, z: number, r: ArrayLike<number>) => { let s = false; for (let i = 0, n = r.length / 2, j = n - 1; i < n; j = i++) { const a = r[2 * i + 1], b = r[2 * j + 1]; if (a > z !== b > z && x < ((r[2 * j] - r[2 * i]) * (z - a)) / (b - a) + r[2 * i]) s = !s; } return s; };
const paved = (x: number, z: number) => { const i = Math.floor(x / S), j = Math.floor(z / S), k = `${i}_${j}`; if (!C.has(k)) C.set(k, readChunk(new Uint8Array(fs.readFileSync(`public/data/chunks/${k}.bin`)).buffer)); const d = C.get(k)!, X = x - (i + 0.5) * S, Z = z - (j + 0.5) * S; if (d.buildings.some((b) => inRing(X, Z, b.rings[0]))) return false; const at = d.ground.filter((g) => inRing(X, Z, g.rings[0]) && !g.rings.slice(1).some((r) => inRing(X, Z, r))); return at.some((g) => g.kind === GroundKind.Plaza || g.kind === GroundKind.Sidewalk) && !at.some((g) => g.kind === GroundKind.Park || g.kind === GroundKind.Road); };
const inPark = (q: number[]) => q[0] > -313 && q[0] < -167 && q[1] > -1526 && q[1] < -1400, N = 0, E = Math.PI / 2;
/** rows: from a to b, the way the sitters face; best places first */
const ROWS: { x0: number; z0: number; x1: number; z1: number; yaw: number }[] = [
  { x0: -271, z0: -1492.4, x1: -199, z1: -1492.4, yaw: Math.PI }, { x0: -271, z0: -1504.2, x1: -199, z1: -1504.2, yaw: N },  // north promenade, both sides
  { x0: -271, z0: -1440.2, x1: -199, z1: -1440.2, yaw: N }, { x0: -271, z0: -1428.2, x1: -199, z1: -1428.2, yaw: Math.PI }, // south promenade
  { x0: -195.2, z0: -1486, x1: -195.2, z1: -1446, yaw: E }, { x0: -183.2, z0: -1486, x1: -183.2, z1: -1446, yaw: -E },      // below the library terrace
  { x0: -276.6, z0: -1486, x1: -276.6, z1: -1446, yaw: -E },                                                                // the lawn's west end, toward the fountain
  { x0: -300, z0: -1519.5, x1: -186, z1: -1519.5, yaw: N }, { x0: -300, z0: -1404.4, x1: -186, z1: -1404.4, yaw: Math.PI },  // the walks inside 42nd and 40th Streets
  { x0: -300, z0: -1414.6, x1: -186, z1: -1414.6, yaw: N }, { x0: -300, z0: -1507.8, x1: -186, z1: -1507.8, yaw: Math.PI },
];
const STEP = 2.9, benches: number[][] = [], lamps: number[][] = [], trees = P.trees.filter((t) => t[2] < 13 || t[0] < -296 || t[0] > -150 || t[1] < -1494 || t[1] > -1428); // vegetation replants the tall ones on the lawn
for (const r of ROWS) {
  const L = Math.hypot(r.x1 - r.x0, r.z1 - r.z0), ux = (r.x1 - r.x0) / L, uz = (r.z1 - r.z0) / L, n = Math.floor(L / STEP);
  for (let i = 0; i <= n; i++) {
    const t = (L - n * STEP) / 2 + i * STEP, x = r.x0 + ux * t, z = r.z0 + uz * t, gap = Math.abs(uz) > 0.5 ? Math.abs(z + 1466) < 4.6 : Math.abs(x + 235) < 4.6, lamp = i % 5 === 2; if (gap) continue; // the openings in the hedges
    const w = lamp ? 0.3 : 1.05, foot = [[-w, -0.45], [w, -0.45], [-w, 0.45], [w, 0.45], [0, 0]].map(([a, b]) => [x + ux * a - uz * b, z + uz * a + ux * b]);
    if (!foot.every(([a, b]) => paved(a, b)) || trees.some((q) => Math.hypot(q[0] - x, q[1] - z) < w + 0.7)) continue;
    if (lamp) lamps.push([+x.toFixed(2), +z.toFixed(2)]); else benches.push([+x.toFixed(2), +z.toFixed(2), +r.yaw.toFixed(3)]);
  }
}
const was = P.benches.filter(inPark).length, wasL = P.lamps.filter(inPark).length; let k = 0;
P.benches = P.benches.flatMap((q) => (inPark(q) ? (k < benches.length ? [benches[k++]] : []) : [q])); let m = 0; P.lamps = P.lamps.flatMap((q) => (inPark(q) ? (m < lamps.length ? [lamps[m++]] : []) : [q]));
console.log(`room for ${benches.length} benches and ${lamps.length} lamps; benches ${was} -> ${k}, lamps ${wasL} -> ${m}`);
if (process.argv.includes('--write')) fs.writeFileSync(F, JSON.stringify(P));
