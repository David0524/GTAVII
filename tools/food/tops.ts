/** Where a room has table and counter tops free for a plate: npx tsx tools/food/tops.ts <interior id>. Prints a height map (cm, 20 cm steps) of level surfaces between 0.65 and 1.2 m. */
import fs from 'node:fs'; import { decodeIndex } from '../../src/interiors/indexFormat'; import { buildInterior } from '../../src/interiors/build'; import { ringOf } from '../gameplay/ringOf';
const id = process.argv[2], b = decodeIndex(JSON.parse(fs.readFileSync('public/data/interiors/index.json', 'utf8')), () => undefined).buildings.find((q) => q.units.some((u) => u.id === id))!, u = b.units.find((q) => q.id === id)!;
const B = buildInterior({ unit: u, building: b, quality: 'high', ring: ringOf(b as never), street: '', noBake: true } as never) as unknown as { cells: { box: number[]; opaque: { pos: Float32Array; index: Uint32Array } }[] };
const c = B.cells[0], P = (c.opaque as unknown as Record<string, ArrayLike<number>>), pos = P.position ?? P.pos, ix = P.index, W = c.box[3], D = c.box[5], S = +(process.argv[3] ?? 0.2), nx = Math.ceil(W / S), nz = Math.ceil(D / S), H = new Float32Array(nx * nz);
for (let t = 0; t < ix.length; t += 3) {
  const [a, q, r] = [ix[t], ix[t + 1], ix[t + 2]], y = pos[a * 3 + 1]; if (y < 0.65 || y > 1.2 || Math.abs(pos[q * 3 + 1] - y) > 1e-3 || Math.abs(pos[r * 3 + 1] - y) > 1e-3) continue; const X = [a, q, r].map((k) => pos[k * 3]), Z = [a, q, r].map((k) => pos[k * 3 + 2]);
  for (let i = Math.max(0, Math.floor(Math.min(...X) / S)); i <= Math.min(nx - 1, Math.max(...X) / S); i++) for (let k = Math.max(0, Math.floor(Math.min(...Z) / S)); k <= Math.min(nz - 1, Math.max(...Z) / S); k++) {
    const px = (i + 0.5) * S, pz = (k + 0.5) * S, e = [0, 1, 2].map((n) => (X[(n + 1) % 3] - X[n]) * (pz - Z[n]) - (Z[(n + 1) % 3] - Z[n]) * (px - X[n])); if (e.every((v) => v >= 0) || e.every((v) => v <= 0)) H[k * nx + i] = Math.max(H[k * nx + i], y);
  }
}
console.log(id, 'box', c.box.map((v) => +v.toFixed(2)).join(' ')); for (let k = 0; k < nz; k++) { const row = Array.from({ length: nx }, (_, i) => { const h = H[k * nx + i]; return h ? String(Math.round(h * 100)).padStart(4) : '   .'; }).join(''); if (/\d/.test(row)) console.log(`z${((k + 0.5) * S).toFixed(1).padStart(5)}`, row); }
