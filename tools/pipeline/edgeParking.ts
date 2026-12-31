/**
 * Curb where cars can stand on the streets just beyond the traffic map (W 21st, W 20th, the avenues' next blocks, the far
 * sides of the edge): the player looks down them and they were bare. Rows of parking places, measured on the drawn road;
 * src/sim/edgeParking.ts fills them. No lanes, no traffic, nothing else out there.
 *   npx tsx tools/pipeline/edgeParking.ts   -> public/data/edgeparking.json: [[x of the first car's middle, z, x of the last, z, how many, toward the curb x, z, 1 if the curb is on the driver's left (one-way)], ...]
 */
import fs from 'node:fs'; import path from 'node:path';
import { readChunk, GroundKind } from '../../src/shared/chunkFormat.ts'; import { CHUNK_SIZE } from '../../src/shared/geo.ts';
import { simEdge } from '../../src/sim/simBounds.ts'; import { readLaneGraph, LinkKind } from '../../src/sim/laneFormat.ts';
import { projectOnPoly, pointInPolygon } from '../../src/sim/geom.ts';
const ROOT = path.resolve(import.meta.dirname, '../..'), DATA = path.join(ROOT, 'public/data'), PITCH = 6.3, REACH = 270;
const ab = (f: string) => { const b = fs.readFileSync(path.join(DATA, f)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
type P = { r: Float32Array[]; b: number[] }; const cells = new Map<string, { road: P[]; house: P[] }>(), CS = 40;
const put = (kind: 'road' | 'house', rings: Float32Array[], ox: number, oz: number) => {
  const r = rings.map((q) => q.map((v, i) => v + (i % 2 ? oz : ox))), b = [Infinity, Infinity, -Infinity, -Infinity]; for (let i = 0; i < r[0].length; i += 2) { b[0] = Math.min(b[0], r[0][i]); b[1] = Math.min(b[1], r[0][i + 1]); b[2] = Math.max(b[2], r[0][i]); b[3] = Math.max(b[3], r[0][i + 1]); }
  for (let i = Math.floor(b[0] / CS); i <= Math.floor(b[2] / CS); i++) for (let j = Math.floor(b[1] / CS); j <= Math.floor(b[3] / CS); j++) { const k = `${i},${j}`; let c = cells.get(k); if (!c) cells.set(k, c = { road: [], house: [] }); c[kind].push({ r, b }); }
};
const world = JSON.parse(fs.readFileSync(path.join(DATA, 'world.json'), 'utf8'));
for (const c of world.chunks) { const d = readChunk(ab(`chunks/${c.key}.bin`)), ox = (d.i + 0.5) * CHUNK_SIZE, oz = (d.j + 0.5) * CHUNK_SIZE; for (const g of d.ground) if (g.kind === GroundKind.Road) put('road', g.rings, ox, oz); for (const h of d.buildings) if (h.minHeight < 3) put('house', h.rings, ox, oz); }
const has = (kind: 'road' | 'house', x: number, z: number) => { const c = cells.get(`${Math.floor(x / CS)},${Math.floor(z / CS)}`); return !!c && c[kind].some((p) => x >= p.b[0] && x <= p.b[2] && z >= p.b[1] && z <= p.b[3] && pointInPolygon(p.r, x, z)); };
const g = readLaneGraph(ab('lanes.bin')), lanes = g.links.filter((l) => l.kind === LinkKind.Lane);
/** a lane of the traffic map here: its own parking sees to it */
const served = (x: number, z: number) => simEdge(x, z) > 40 || lanes.some((l) => { const p = l.pts, n = p.length, m = 9; if (Math.max(p[0], p[n - 2]) < x - m - 5 || Math.min(p[0], p[n - 2]) > x + m + 5 || Math.max(p[1], p[n - 1]) < z - m - 5 || Math.min(p[1], p[n - 1]) > z + m + 5) return false; return projectOnPoly(p, x, z).d < m; });
const streets = (JSON.parse(fs.readFileSync(path.join(DATA, 'streets.json'), 'utf8')) as { n: string; c: string; w: number; p: number[]; g?: number; o?: number }[]).filter((s) => !s.g && s.n && !/motorway|trunk|link|service|foot|pedestrian/.test(s.c));
const taken: [number, number][] = [], rows: number[][] = []; let cars = 0; const by: Record<string, number> = {};
for (const s of streets) for (const side of [1, -1]) {
  let row: { x: number; z: number; ux: number; uz: number }[] = [];
  const flush = () => { if (row.length) { const a = row[0], b = row[row.length - 1]; rows.push([a.x, a.z, b.x, b.z].map((v) => Math.round(v * 10) / 10).concat(row.length, Math.round(-a.uz * side * 100) / 100, Math.round(a.ux * side * 100) / 100, (s.o === 1 && side < 0) || (s.o === -1 && side > 0) ? 1 : 0)); cars += row.length; by[s.n] = (by[s.n] ?? 0) + row.length; } row = []; };
  for (let i = 0; i + 3 < s.p.length; i += 2) {
    const x0 = s.p[i], z0 = s.p[i + 1], dx = s.p[i + 2] - x0, dz = s.p[i + 3] - z0, L = Math.hypot(dx, dz); if (L < 1) continue; const ux = dx / L, uz = dz / L, nx = -uz * side, nz = ux * side;
    /** from the middle to the curb (NaN: none within reach: a junction) */
    const curb = (a: number) => { const x = x0 + ux * a, z = z0 + uz * a; if (!has('road', x, z)) return NaN; for (let d = 2.5; d < s.w / 2 + 4; d += 0.1) if (!has('road', x + nx * d, z + nz * d)) return d; return NaN; };
    for (let a = PITCH / 2; a <= L - PITCH / 2; a += PITCH) {
      const c = curb(a), x = x0 + ux * a + nx * (c - 1.2), z = z0 + uz * a + nz * (c - 1.2);
      const ok = c > s.w / 2 - 1.3 && simEdge(x, z) > -REACH && [-8, -5, -2.8, 2.8, 5, 8].every((q) => Math.abs(curb(a + q) - c) < 0.35) && !has('house', x, z) && !served(x, z) && !taken.some((t) => Math.abs(t[0] - x) < 6 && Math.abs(t[1] - z) < 6 && Math.hypot(t[0] - x, t[1] - z) < 5.9);
      const p = row[row.length - 1], q = row[0];
      if (ok && p && (Math.abs(Math.hypot(x - p.x, z - p.z) - PITCH) > 0.15 || Math.abs((x - q.x) * -q.uz + (z - q.z) * q.ux) > 0.12)) flush();
      if (ok) { row.push({ x, z, ux, uz }); taken.push([x, z]); } else flush();
    }
    flush();
  }
}
fs.writeFileSync(path.join(DATA, 'edgeparking.json'), JSON.stringify(rows)); console.log(`edge parking: ${cars} places in ${rows.length} rows, ${(JSON.stringify(rows).length / 1024).toFixed(1)} KB`); console.log(Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 25).map(([n, c]) => `${n} ${c}`).join(', '));
