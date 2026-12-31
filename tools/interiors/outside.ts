/** Things that stick out of their room: vertices farther than 0.35 m outside every cell of the unit (a bench laid the wrong way round
 *  its own end runs out through the wall and stands on the sidewalk, as the station house's did).
 *   npx tsx tools/interiors/outside.ts [unit ids | --story | --city] [--part a/b] */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { decodeIndex } from '../../src/interiors/indexFormat'; import { buildInterior } from '../../src/interiors/build'; import { readChunk } from '../../src/shared/chunkFormat';
const ROOT = path.resolve(import.meta.dirname, '../..'), idx = decodeIndex(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/interiors/index.json'), 'utf8')), () => undefined);
export const units = idx.buildings.flatMap((b) => b.units.filter((u) => !(u as { gone?: boolean }).gone).map((u) => ({ b, u })));
const rings = new Map<string, Map<number, number[]>>();
const ring = (b: (typeof units)[number]['b']) => { const k = `${b.i}_${b.j}`; let m = rings.get(k); if (!m) { const q = fs.readFileSync(path.join(ROOT, `public/data/chunks/${k}.bin`)); m = new Map(readChunk(q.buffer.slice(q.byteOffset, q.byteOffset + q.byteLength) as ArrayBuffer).buildings.map((r) => [r.id, Array.from(r.rings[0], (v, a) => v + ((a % 2 ? b.j : b.i) + 0.5) * 200)])); rings.set(k, m); } return m.get(b.id) ?? null; };
/** clusters of vertices outside the room, half a meter apart, with the greatest distance out */
export function outside({ b, u }: (typeof units)[number], by = 0.35): string[] {
  const B = buildInterior({ unit: u, building: b as never, quality: 'high', ring: ring(b) as never, street: '' } as never) as unknown as { cells: ({ name: string; box: number[] } & Record<string, unknown>)[] };
  const at = new Map<string, number>(), boxes = B.cells.map((c) => c.box);
  for (const c of B.cells) for (const m of Object.values(c)) { const p = (m as { position?: Float32Array } | null)?.position; if (!p) continue;
    for (let i = 0; i < p.length; i += 3) { let d = Infinity; for (const q of boxes) { const e = Math.max(q[0] - p[i], p[i] - q[3], q[1] - p[i + 1], p[i + 1] - q[4], q[2] - p[i + 2], p[i + 2] - q[5]); if (e < d) d = e; if (d <= by) break; }
      if (d > by) { const k = `${c.name} ${Math.round(p[i])},${Math.round(p[i + 1])},${Math.round(p[i + 2])}`; at.set(k, Math.max(at.get(k) ?? 0, d)); } } }
  return [...at].map(([k, d]) => `${k} by ${d.toFixed(2)}`);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const A = process.argv.slice(2), [pa, pb] = (A[A.indexOf('--part') + 1] ?? '').split('/').map(Number), ids = A.filter((a, i) => !a.startsWith('--') && A[i - 1] !== '--part');
  const list = units.filter(({ u }) => (ids.length ? ids.includes(u.id) : A.includes('--story') ? u.kind === 'hero' : true)).filter((_, i) => !A.includes('--part') || i % pb === pa); let n = 0;
  for (const q of list) { const o = outside(q); if (o.length) { n++; console.log(`${q.u.id} (${q.u.kind}): ${o.slice(0, 6).join('; ')}${o.length > 6 ? ` and ${o.length - 6} more` : ''}`); } }
  console.log(`${list.length} rooms, ${n} with something outside`);
}
