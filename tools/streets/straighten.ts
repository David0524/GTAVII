/** Square steps in the curb line (0.25 to 1.6 m, where two pieces of map data met) become 4 m tapers, as a real curb is laid.
 *    npx tsx tools/streets/straighten.ts [--write]     Run after tools/pipeline/build.ts, then furniture.ts and curbTrash.ts.
 *  One corner of the step slides along its own edge, in the sidewalk's outline and in the roadway's alike: only its coordinates change in
 *  public/data/chunks/*.bin, no counts and no offsets. A step that only one of the two has is left alone. */
import fs from 'node:fs'; import { readChunk } from '../../src/shared/chunkFormat';
const w = JSON.parse(fs.readFileSync('public/data/world.json', 'utf8')), S = w.chunkSize as number; let n = 0, left = 0; const list: string[] = [];
for (const c of w.chunks as { key: string; i: number; j: number }[]) {
  const file = `public/data/chunks/${c.key}.bin`, bytes = fs.readFileSync(file), ox = (c.i + 0.5) * S, oz = (c.j + 0.5) * S, d = readChunk(new Uint8Array(bytes).buffer), cm = (v: number) => Math.round(v * 100), id = (x: number, z: number) => `${cm(x)},${cm(z)}`, road = new Set<string>(); let changed = false;
  for (const g of d.ground) if (g.kind === 0) for (const r of g.rings) for (let k = 0; k < r.length; k += 2) road.add(id(r[k], r[k + 1]));
  const pair = (a: number[], b: number[]) => { const q = Buffer.alloc(8); q.writeInt16LE(cm(a[0]), 0); q.writeInt16LE(cm(a[1]), 2); q.writeInt16LE(cm(b[0]), 4); q.writeInt16LE(cm(b[1]), 6); return q; };
  const find = (q: Buffer) => { const o: number[] = []; for (let k = bytes.indexOf(q); k >= 0; k = bytes.indexOf(q, k + 1)) o.push(k); return o; };
  for (const g of d.ground) if (g.kind === 1) for (const r of g.rings) { const m = r.length / 2; if (m < 6) continue; const P = (i: number) => [r[2 * ((i + m) % m)], r[2 * ((i + m) % m) + 1]];
    for (let i = 0; i < m; i++) { const [a, b, e, f] = [P(i - 1), P(i), P(i + 1), P(i + 2)], u = [b[0] - a[0], b[1] - a[1]], v = [e[0] - b[0], e[1] - b[1]], t = [f[0] - e[0], f[1] - e[1]], L = Math.hypot(...v), lu = Math.hypot(...u), lt = Math.hypot(...t);
      if (L > 1.6 || L < 0.25 || lu < 2.5 || lt < 2.5 || Math.abs((u[0] * v[0] + u[1] * v[1]) / lu / L) > 0.5 || Math.abs((t[0] * v[0] + t[1] * v[1]) / lt / L) > 0.5 || (u[0] * t[0] + u[1] * t[1]) / lu / lt < 0.94) continue;
      if (!road.has(id(b[0], b[1])) || !road.has(id(e[0], e[1]))) { left++; continue; }
      // the corner with the longer edge behind it slides
      const far = lt >= lu, q = far ? e : b, l = far ? lt : lu, s = Math.min(4, l * 0.7) / l, to = far ? [e[0] + t[0] * s, e[1] + t[1] * s] : [b[0] - u[0] * s, b[1] - u[1] * s];
      const at = [...find(pair(b, e)).map((k) => k + (far ? 4 : 0)), ...find(pair(e, b)).map((k) => k + (far ? 0 : 4))]; if (at.length !== 2) { left++; continue; } // the sidewalk's ring and the roadway's
      for (const k of at) { bytes.writeInt16LE(cm(to[0]), k); bytes.writeInt16LE(cm(to[1]), k + 2); } changed = true; n++; list.push(`${(q[0] + ox).toFixed(0)}, ${(q[1] + oz).toFixed(0)} (${L.toFixed(2)} m)`); } }
  if (changed) { readChunk(new Uint8Array(bytes).buffer); if (process.argv.includes('--write')) fs.writeFileSync(file, bytes); }
}
console.log(`${n} steps laid as tapers, ${left} left as they are:`, list.join(' | '));
