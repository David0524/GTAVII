/** How far the drawn curb lines sit from the street centrelines' half width (what the street map assumes). */
import fs from 'node:fs'; import { readChunk, GroundKind } from '../../src/shared/chunkFormat';
const w = JSON.parse(fs.readFileSync('public/data/world.json', 'utf8')), streets = JSON.parse(fs.readFileSync('public/data/streets.json', 'utf8')) as { n: string; w: number; p: number[]; g?: number }[], S = w.chunkSize;
const segs = streets.filter((s) => !s.g).flatMap((s) => { const o = []; for (let k = 2; k < s.p.length; k += 2) o.push([s.p[k - 2], s.p[k - 1], s.p[k], s.p[k + 1], s.w / 2]); return o; });
const sdf = (x: number, z: number) => { let m = -99; for (const [ax, az, bx, bz, h] of segs) { const dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); m = Math.max(m, h - Math.hypot(x - ax - dx * t, z - az - dz * t)); } return m; };
const near = (process.argv[2] ?? '-600,150,-1100,100').split(',').map(Number), hist: Record<string, number> = {}; let L = 0, polys = 0; const nv: number[] = [];
for (const c of w.chunks) {
  const cx = (c.i + 0.5) * S, cz = (c.j + 0.5) * S; if (cx < near[0] || cx > near[1] || cz < near[2] || cz > near[3]) continue;
  const d = readChunk(new Uint8Array(fs.readFileSync(`public/data/chunks/${c.key}.bin`)).buffer);
  for (const g of d.ground) if (g.kind !== GroundKind.Road && g.kind !== GroundKind.Lot) for (const r of g.rings) { polys++; nv.push(r.length / 2); for (let k = 0, n = r.length / 2; k < n; k++) { const j = (k + 1) % n, x = (r[2 * k] + r[2 * j]) / 2, z = (r[2 * k + 1] + r[2 * j + 1]) / 2, l = Math.hypot(r[2 * j] - r[2 * k], r[2 * j + 1] - r[2 * k + 1]);
    if (Math.abs(Math.abs(x) - S / 2) < 0.03 || Math.abs(Math.abs(z) - S / 2) < 0.03) continue; const e = sdf(x + cx, z + cz), b = e < -0.5 ? '<-0.5' : e > 0.5 ? '>0.5' : (Math.round(e * 20) / 20).toFixed(2); hist[b] = (hist[b] ?? 0) + l; L += l; } }
}
console.log('polys', polys, 'verts/ring max', Math.max(...nv), 'curb m', L | 0); for (const [k, v] of Object.entries(hist).sort((a, b) => +a[0] - +b[0])) if (v / L > 0.003) console.log(k, (100 * v / L).toFixed(1) + '%');
