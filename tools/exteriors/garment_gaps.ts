/** Is every setback loft closed? At each part's edge, metre by metre, at mid height of its part: some wall must stand there unless a neighbor or the
 *  building's own taller part covers it.   npx tsx tools/exteriors/garment_gaps.ts */
import fs from 'node:fs'; import { GARMENT_SETBACKS as S } from '../../src/world/exteriors/garment/setbacks';
import { readChunk } from '../../src/shared/chunkFormat';
const M = JSON.parse(fs.readFileSync('docs/exteriors/garment_massing.json', 'utf8')).buildings as { building: number; parts: { bottom: number; top: number; ring: number[][] }[] }[];
const dir = 'public/data/chunks/', B = fs.readdirSync(dir).filter((f) => /^-?\d+_-?\d+\.bin$/.test(f)).flatMap((f) => { const u = fs.readFileSync(dir + f), d = readChunk(u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength) as ArrayBuffer); return d.i < -7 || d.i > -1 || d.j < -8 || d.j > -4 ? [] : d.buildings.map((b) => ({ id: b.id, h: b.height, w: Array.from(b.rings[0], (v, i) => v + ((i % 2 ? d.j : d.i) + 0.5) * 200) })); });
const hit = (p: number[], x: number, z: number) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
const roof = (x: number, z: number, not: number) => Math.max(0, ...B.filter((b) => b.id !== not && hit(b.w, x, z)).map((b) => { const m = M.find((q) => q.building === b.id); return m ? Math.max(0, ...m.parts.filter((p) => hit(p.ring.flat(), x, z)).map((p) => p.top)) : b.h; }));
let bad = 0;
for (const m of M) { if (!S.some((q) => q.id === m.building)) continue; const s = S.find((q) => q.id === m.building)!;
  for (const p of m.parts) for (let i = 0; i + 1 < p.ring.length; i++) { const [a, b] = [p.ring[i], p.ring[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), N = Math.max(1, Math.round(L * 10)), y = p.top - 1.6; let open = 0, at = '';
    for (let q = 0; q < N; q++) { const t = (q + 0.5) / N, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L, out = hit(p.ring.flat(), x + nx * 0.7, z + nz * 0.7) ? -1 : 1;
      if (roof(x + nx * 0.7 * out, z + nz * 0.7 * out, m.building) > y) continue;
      const ok = s.walls.some((w) => { const dx = w[2] - w[0], dz = w[3] - w[1], l = Math.hypot(dx, dz), u = ((x - w[0]) * dx + (z - w[1]) * dz) / l; return u > -0.03 && u < l + 0.03 && Math.abs((x - w[0]) * dz - (z - w[1]) * dx) / l < 0.3 && w[4] <= y && w[5] >= y; });
      if (!ok) { open += L / N; at ||= `${x.toFixed(1)},${z.toFixed(1)}`; } }
    if (open > 0.25) { bad++; console.log(m.building, `part ${p.bottom}-${p.top}: ${open.toFixed(1)} m open at ${at}`); } } }
console.log(bad, 'open edges'); if (bad) process.exitCode = 1;
