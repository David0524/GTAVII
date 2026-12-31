/**
 * Writes src/vehicles/lotSpots.json: where cars stand on the lots left where a house was taken out (engine's tools/pipeline/massing/asked.json,
 * "lot": true). Run while the city data still holds those houses, whose outlines are the lots: `npx tsx tools/vehicles/lots.ts [chunks dir]`.
 * Attendant parking: two rows square to an aisle where the lot is wide enough, one row where it is not, cars in file on a narrow one.
 * The gas station's two (2408, 2409) are left to whoever builds it.
 */
import fs from 'node:fs';
import path from 'node:path';
import { readChunk } from '../../src/shared/chunkFormat';
import { CHUNK_SIZE } from '../../src/shared/geo';

const ROOT = path.resolve(import.meta.dirname, '../..'), DIR = process.argv[2] ?? path.join(ROOT, 'public/data/chunks');
const LOTS = new Set([42, 453, 351, 1917, 1083, 1023, 2811, 160, 323, 3919, 334, 3915, 595, 2056, 4014]);
const LEN = 5.7, WID = 2.05, PITCH = 2.65, AISLE = 5.8, EDGE = 0.45, MOUTH = 1.2; // meters
type P = [number, number];
const streets = (JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/streets.json'), 'utf8')) as { c: string; p: number[] }[]).filter((s) => /^(primary|secondary|tertiary|residential|trunk|unclassified|living_street)$/.test(s.c)).map((s) => s.p);
const toStreet = (x: number, z: number) => { let m = Infinity; for (const p of streets) for (let i = 0; i + 3 < p.length; i += 2) { const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], t = Math.max(0, Math.min(1, ((x - p[i]) * dx + (z - p[i + 1]) * dz) / (dx * dx + dz * dz || 1))); m = Math.min(m, Math.hypot(x - p[i] - dx * t, z - p[i + 1] - dz * t)); } return m; };
const inside = (r: P[], x: number, z: number) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
/** a car's outline, with 0.2 m to spare, wholly on the lot */
const fits = (r: P[], x: number, z: number, alongX: boolean) => { const a = (alongX ? LEN : WID) / 2 + 0.2, b = (alongX ? WID : LEN) / 2 + 0.2; for (let i = 0; i <= 4; i++) for (let k = 0; k <= 4; k++) if (!inside(r, x - a + (a * i) / 2, z - b + (b * k) / 2)) return false; return true; };

const out: { house: number; spots: [number, number, number][] }[] = [];
for (const f of fs.readdirSync(DIR).sort()) {
  if (!f.endsWith('.bin')) continue;
  const b = fs.readFileSync(path.join(DIR, f)), c = readChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
  for (const h of c.buildings) {
    if (!LOTS.has(h.id)) continue;
    LOTS.delete(h.id);
    const q = h.rings[0], r: P[] = []; /* measured from the tile's middle */ for (let i = 0; i < q.length; i += 2) r.push([q[i] + (c.i + 0.5) * CHUNK_SIZE, q[i + 1] + (c.j + 0.5) * CHUNK_SIZE]);
    const x0 = Math.min(...r.map((p) => p[0])), x1 = Math.max(...r.map((p) => p[0])), z0 = Math.min(...r.map((p) => p[1])), z1 = Math.max(...r.map((p) => p[1])), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    // the side toward the nearest roadway is the mouth; u runs across it, v from it inward
    const d = [toStreet(mx, z0), toStreet(mx, z1), toStreet(x0, mz), toStreet(x1, mz)], side = d.indexOf(Math.min(...d)), acrossX = side < 2;
    const W = acrossX ? x1 - x0 : z1 - z0, D = acrossX ? z1 - z0 : x1 - x0;
    const at = (u: number, v: number): P => (side === 0 ? [x0 + u, z0 + v] : side === 1 ? [x0 + u, z1 - v] : side === 2 ? [x0 + v, z0 + u] : [x1 - v, z0 + u]);
    const spots: [number, number, number][] = [], add = (u: number, v: number, square: boolean) => { const [x, z] = at(u, v), alongX = square === acrossX; if (fits(r, x, z, alongX)) spots.push([+x.toFixed(2), +z.toFixed(2), alongX ? 90 : 0]); };
    // rows across the lot's width: a row, the aisle, two rows back to back, the aisle, ...
    const rows: number[] = [], R = LEN + 0.3;
    if (W >= R + AISLE) { let u = EDGE + LEN / 2; rows.push(u); for (;;) { u += R + AISLE; if (u + LEN / 2 + EDGE > W + 0.01) break; rows.push(u); if (u + R + LEN / 2 + EDGE + AISLE <= W) { u += R; rows.push(u); } else break; } }
    if (rows.length > 1) { const slack = W - EDGE - LEN / 2 - rows[rows.length - 1]; rows[rows.length - 1] += slack; } // the last row stands along the far wall
    if (rows.length) { for (const u of rows) for (let v = MOUTH + WID / 2 + EDGE; v + WID / 2 < D; v += PITCH) add(u, v, true); }
    else for (let u = EDGE + WID / 2 + 0.2; u + WID / 2 < W; u += PITCH) for (let v = MOUTH + LEN / 2 + 1; v + LEN / 2 < D; v += LEN + 0.5) add(u, v, false);
    out.push({ house: h.id, spots });
    console.log(`${h.id}: ${W.toFixed(0)} x ${D.toFixed(0)} m, mouth ${['z-', 'z+', 'x-', 'x+'][side]} (${Math.min(...d).toFixed(0)} m from the street's middle), ${rows.length} rows, ${spots.length} spots`);
  }
}
if (LOTS.size) { console.error('not in the city data:', [...LOTS].join(', ')); process.exit(1); }
fs.writeFileSync(path.join(ROOT, 'src/vehicles/lotSpots.json'), '[\n' + out.sort((a, b) => a.house - b.house).map((l) => JSON.stringify(l)).join(',\n') + '\n]\n');
