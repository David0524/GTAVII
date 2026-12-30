/** Walls and roofs of the setback lofts, from their measured steps (docs/exteriors/garment_massing.json) and what stands around them, for
 *  src/world/exteriors/setback.ts.   npx tsx tools/exteriors/garment_rows.ts -> src/world/exteriors/garment/setbacks.ts */
import fs from 'node:fs'; import { readChunk } from '../../src/shared/chunkFormat';
type P = [number, number]; interface Part { bottom: number; top: number; ring: P[] }
const M = JSON.parse(fs.readFileSync('docs/exteriors/garment_massing.json', 'utf8')) as { buildings: { building: number; was: number; address: string; built?: string; /** the map's ids of one tower cut into slices */ slices?: number[]; parts: Part[] }[] };
const dir = 'public/data/chunks/', D = fs.readdirSync(dir).filter((f) => /^-?\d+_-?\d+\.bin$/.test(f)).map((f) => { const u = fs.readFileSync(dir + f); return readChunk(u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength) as ArrayBuffer); }).filter((d) => d.i >= -7 && d.i <= -1 && d.j >= -8 && d.j <= -4);
const W = (d: { i: number; j: number }, r: ArrayLike<number>) => Array.from(r, (v, i) => v + ((i % 2 ? d.j : d.i) + 0.5) * 200);
const hit = (p: number[], x: number, z: number) => { let c = false; for (let i = 0, j = p.length / 2 - 1; i < p.length / 2; j = i++) { const xi = p[i * 2], zi = p[i * 2 + 1], xj = p[j * 2], zj = p[j * 2 + 1]; if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; };
const boxed = <T extends { w: number[] }>(o: T) => { const x = o.w.filter((_, i) => !(i % 2)), z = o.w.filter((_, i) => i % 2); return { ...o, x0: Math.min(...x), x1: Math.max(...x), z0: Math.min(...z), z1: Math.max(...z) }; };
const byId = new Map(M.buildings.map((b) => [b.building, b])), B = D.flatMap((d) => d.buildings.filter((b) => b.height >= 0.5).map((b) => boxed({ id: b.id, h: b.height, w: W(d, b.rings[0]) }))), G = D.flatMap((d) => d.ground.filter((g) => (g.kind as number) === 0).map((g) => boxed({ w: W(d, g.rings[0]) })));
const within = (o: { x0: number; x1: number; z0: number; z1: number; w: number[] }, x: number, z: number) => x >= o.x0 && x <= o.x1 && z >= o.z0 && z <= o.z1 && hit(o.w, x, z);
/** the roof over a point, the steps counted; `not`: leave this building out */
const roof = (x: number, z: number, not: number) => { let h = 0; const own = byId.get(not)?.slices; for (const b of B) { if (b.id === not || own?.includes(b.id) || !within(b, x, z)) continue; const m = byId.get(b.id); h = Math.max(h, m ? Math.max(0, ...m.parts.filter((p) => hit(p.ring.flat(), x, z)).map((p) => p.top)) : b.h); } return h; };
const road = (x: number, z: number) => G.some((g) => within(g, x, z)), r2 = (v: number) => +v.toFixed(2);
const lines: string[] = []; let count = [0, 0, 0];
for (const m of M.buildings) {
  if (m.built) continue; // (its own file draws it; the others still see its outline and height)
  const parts = m.parts.map((p) => { const o = p.ring.slice(0, -1), a = o.reduce((s, v, i) => { const q = o[(i + 1) % o.length]; return s + v[0] * q[1] - q[0] * v[1]; }, 0); let q = a > 0 ? [...o].reverse() : o;
    for (let i = 0; q.length > 3 && i < q.length; ) { const u = q[(i + q.length - 1) % q.length], v = q[i], w = q[(i + 1) % q.length], L = Math.hypot(w[0] - u[0], w[1] - u[1]); if (L > 0.01 && Math.abs((v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0])) / L < 0.12) { q = q.filter((_, j) => j !== i); i = 0; } else i++; } // corners that turn nothing
    return { ...p, o: q }; }); // so that n = (-tz, tx) points out
  type Run = { a: P; b: P; from: number; to: number; k: 0 | 1 | 2 }; const runs: Run[] = [];
  for (const p of parts) p.o.forEach((a, i) => {
    const b = p.o[(i + 1) % p.o.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.3) return; const t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-t[1], t[0]], at = (s: number, o: number): P => [a[0] + t[0] * s + n[0] * o, a[1] + t[1] * s + n[1] * o];
    // the neighbor's roof along the wall, metre by metre; stretches with one roof stay together
    // (breaks lie on whole metres of the map, not of the edge, so that the walls of two tiers on one line break at the same places)
    const ax = Math.abs(t[0]) > Math.abs(t[1]) ? 0 : 1, cuts = [0]; { const u = a[ax], v = b[ax], lo = Math.min(u, v), hi = Math.max(u, v), g: number[] = []; for (let c = Math.ceil(lo + 0.05); c < hi - 0.05; c++) g.push(((c - u) / (v - u)) * L); g.sort((p2, q2) => p2 - q2); cuts.push(...g, L); }
    const N = cuts.length - 1, hs = Array.from({ length: N }, (_, q) => { return Math.min(...[0.03, 0.27, 0.5, 0.73, 0.97].map((u) => roof(...at(cuts[q] + (cuts[q + 1] - cuts[q]) * u, 0.7), m.building))); }); // the lowest roof along each metre: rather a wall too many than a slit
    let s0 = 0; for (let q = 1; q <= N; q++) { if (q < N && Math.abs(hs[q] - hs[s0]) < 1.5) continue;
      const h = Math.min(...hs.slice(s0, q)), A = at(cuts[s0], 0), Bp = at(cuts[q], 0), l = cuts[q] - cuts[s0]; s0 = q; if (h > p.top - 1.5) continue;
      const mid = (o: number): P => [(A[0] + Bp[0]) / 2 + n[0] * o, (A[1] + Bp[1]) / 2 + n[1] * o], street = h < 1 && l > 2.8 && [4, 6, 9, 12, 16, 20].some((o) => road(...mid(o))) && [2, 4].every((o) => roof(...mid(o), m.building) < 1);
      // an upper wall that a street can see across low roofs or its own terrace counts as a street wall too
      const over = p.bottom > 1 && h < p.bottom + 1 && [6, 10, 14, 18, 24, 30].some((o) => road(...mid(o)) && ![2, 5, 8, 12, 16, 20, 26].filter((q2) => q2 < o).some((q2) => roof(...mid(q2), m.building) > p.bottom - 6));
      runs.push({ a: A, b: Bp, from: Math.max(p.bottom, h > 1 ? h : 0), to: p.top, k: l < 2.8 ? 2 : street || over ? 0 : h > p.bottom + 1 || p.bottom < 1 ? 2 : 1 }); } });
  const same = (p: P, q: P) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.9, merged: Run[] = [];
  for (const w of runs.sort((p, q) => p.from - q.from)) { const o = merged.find((q) => Math.abs(q.to - w.from) < 0.2 && q.k === w.k && same(q.a, w.a) && same(q.b, w.b)); if (o) o.to = w.to; else merged.push({ ...w }); }
  merged.forEach((w) => count[w.k]++);
  lines.push(`  { id: ${m.building}, h: ${m.was},${m.slices ? ` slices: ${JSON.stringify(m.slices)},` : ''} ring: ${JSON.stringify(parts[0].o.flat())}, walls: ${JSON.stringify(merged.map((w) => [...w.a.map(r2), ...w.b.map(r2), r2(w.from), r2(w.to), w.k]))}, roofs: ${JSON.stringify(parts.map((p) => [p.top, ...p.o.flat()]))} },`);
}
fs.writeFileSync('src/world/exteriors/garment/setbacks.ts', `/** Generated by tools/exteriors/garment_rows.ts from docs/exteriors/garment_massing.json: walls [ax, az, bx, bz, foot, top, kind], roofs [height, x, z …]. */\nimport type { SetbackData } from '../setback';\nexport const GARMENT_SETBACKS: SetbackData[] = [\n${lines.join('\n')}\n];\n`);
console.log(M.buildings.length, 'buildings; walls on streets', count[0], 'courts', count[1], 'blind', count[2]);
