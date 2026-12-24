/** Which plain buildings does a player see most round 42nd Street, Bryant Park, Grand Central and Fifth Avenue? rowrank.ts's method over this
 *  area's walks; building parts that start above the street count too (setback towers), under the lowest part standing on the same spot.
 *    npx tsx tools/exteriors/north_rank.ts [count] [walk,walk…]   score = roughly the solid angle a building's walls fill, summed over eye points
 *    npx tsx tools/exteriors/north_rank.ts list <x0> <x1> <z0> <z1>   every building part in a box, west to east */
import fs from 'node:fs'; import { readChunk } from '../../src/shared/chunkFormat'; import { HERO_BUILDINGS } from '../../src/world/exteriors/buildings';
const HERO = new Set(Object.values(HERO_BUILDINGS).map((b) => b.gameId));
const dir = 'public/data/chunks/', D = fs.readdirSync(dir).filter((f) => /^-?\d+_-?\d+\.bin$/.test(f)).map((f) => { const u = fs.readFileSync(dir + f); return readChunk(u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength) as ArrayBuffer); }).filter((d) => d.j <= -4);
export const B = D.flatMap((d) => d.buildings.map((b) => ({ id: b.id, h: b.height, from: b.minHeight, year: b.year, style: b.style, w: Array.from(b.rings[0], (v, i) => v + ((i % 2 ? d.j : d.i) + 0.5) * 200) })));
const G = D.flatMap((d) => d.ground.map((g) => ({ k: g.kind as number, w: Array.from(g.rings[0], (v, i) => v + ((i % 2 ? d.j : d.i) + 0.5) * 200) })));
/** [x0, z0, x1, z1, eye points, weight]: both sidewalks; weights follow missions, places and side work (8th and 7th Ave on 42nd St first) */
const WALKS: Record<string, number[][]> = {
  deuce: [[-866, -1536, -624, -1536, 16, 3], [-866, -1562, -624, -1562, 16, 3]],
  west42: [[-1290, -1536, -900, -1536, 14, 0.7], [-1290, -1562, -900, -1562, 14, 0.7]],
  times: [[-592, -1536, -350, -1536, 12, 1.5], [-592, -1562, -350, -1562, 12, 1.5]],
  bryant: [[-318, -1536, -45, -1536, 14, 1.5], [-318, -1562, -45, -1562, 14, 1.5], [-318, -1520, -318, -1400, 6, 1.5], [-300, -1400, -120, -1400, 8, 1], [-250, -1465, -130, -1465, 6, 1.5]],
  fifth: [[-40, -1640, -40, -1000, 26, 1.5], [-4, -1640, -4, -1000, 26, 1.5]],
  eighth: [[-895, -1660, -895, -1320, 10, 1.5], [-868, -1660, -868, -1320, 10, 1.5]],
  seventh: [[-620, -1660, -620, -1400, 8, 1.2], [-595, -1660, -595, -1400, 8, 1.2]],
  east42: [[-2, -1536, 215, -1536, 11, 1.2], [-2, -1562, 215, -1562, 11, 1.2]],
  gc: [[215, -1536, 460, -1536, 12, 2], [215, -1562, 460, -1562, 12, 2], [209, -1570, 209, -1700, 6, 1.2], [228, -1570, 228, -1700, 6, 1.2]],
};
const inB = (b: { w: number[] }, x: number, z: number) => { let c = false; const p = b.w; for (let i = 0, j = p.length / 2 - 1; i < p.length / 2; j = i++) if (p[i * 2 + 1] > z !== p[j * 2 + 1] > z && x < ((p[j * 2] - p[i * 2]) * (z - p[i * 2 + 1])) / (p[j * 2 + 1] - p[i * 2 + 1]) + p[i * 2]) c = !c; return c; };
const box = B.map((b) => { const xs = b.w.filter((_, i) => !(i % 2)), zs = b.w.filter((_, i) => i % 2), a = Math.min(...xs), c = Math.max(...xs), e = Math.min(...zs), f = Math.max(...zs); return [(a + c) / 2, (e + f) / 2, Math.hypot(c - a, f - e) / 2, a, c, e, f]; });
const idx = JSON.parse(fs.readFileSync('public/data/interiors/index.json', 'utf8')) as { kinds: string[]; b: any[][] };
const label = (k: number) => { const b = B[k], g = box[k], ix = idx.b.find((q) => q[0] === b.id); return `h ${b.h.toFixed(0)}${b.from > 0 ? ` from ${b.from.toFixed(0)}` : ''} ${b.year} st${b.style} x ${g[3].toFixed(0)}..${g[4].toFixed(0)} z ${g[5].toFixed(0)}..${g[6].toFixed(0)} ${ix?.[12] ?? ''} units ${(ix?.[14] ?? []).length}`; };
if (process.argv[2] === 'list') {
  const [x0, x1, z0, z1] = process.argv.slice(3).map(Number);
  B.map((b, k) => ({ b, k })).filter(({ k }) => box[k][3] < x1 && box[k][4] > x0 && box[k][5] < z1 && box[k][6] > z0).sort((p, q) => box[p.k][3] - box[q.k][3]).forEach(({ b, k }) => console.log(b.id, label(k)));
} else {
  const N = +(process.argv[2] ?? 60), only = process.argv[3]?.split(',');
  const score = new Map<number, number>(), by = new Map<number, Record<string, number>>(), near = new Map<number, number>(), RAYS = 720; let blocked = 0, eyes = 0;
  for (const [walk, segs] of Object.entries(WALKS)) { if (only && !only.includes(walk)) continue; for (const [x0, z0, x1, z1, n, wt] of segs) for (let e = 0; e < n; e++) {
    let ex = x0 + ((x1 - x0) * e) / Math.max(1, n - 1), ez = z0 + ((z1 - z0) * e) / Math.max(1, n - 1); const ey = 1.65; eyes++;
    const open = (x: number, z: number) => !B.some((b) => b.from < 3 && inB(b, x, z)) && G.some((g) => g.k <= 1 && inB(g, x, z));
    if (!open(ex, ez)) seek: for (let r = 1; r <= 14; r++) for (let q = 0; q < 16; q++) { const x = ex + Math.cos((q * Math.PI) / 8) * r, z = ez + Math.sin((q * Math.PI) / 8) * r; if (open(x, z)) { ex = x; ez = z; break seek; } }
    if (!open(ex, ez)) { blocked++; console.log('blocked', walk, ex.toFixed(0), ez.toFixed(0)); continue; }
    for (let r = 0; r < RAYS; r++) {
      const a = (r / RAYS) * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a), hits: [number, number][] = [];
      B.forEach((b, k) => { const [cx, cz, R] = box[k], u = (cx - ex) * dx + (cz - ez) * dz; if (u < -R || Math.abs((cx - ex) * dz - (cz - ez) * dx) > R) return;
        let best = Infinity; const p = b.w; for (let i = 0, j = p.length / 2 - 1; i < p.length / 2; j = i++) { const ax = p[j * 2] - ex, az = p[j * 2 + 1] - ez, sx = p[i * 2] - p[j * 2], sz = p[i * 2 + 1] - p[j * 2 + 1], q = dx * sz - dz * sx; if (Math.abs(q) < 1e-9) continue; const t = (ax * sz - az * sx) / q, s = (ax * dz - az * dx) / q; if (t > 0.1 && s >= 0 && s <= 1 && t < best) best = t; }
        if (best < 700) hits.push([best, k]); });
      hits.sort((m, q) => m[0] - q[0]); let top = -0.02;
      for (const [t, k] of hits) { const el = Math.atan2(B[k].h - ey, t); if (el <= top) continue; const v = (el - Math.max(0, top)) * wt, id = B[k].id; score.set(id, (score.get(id) ?? 0) + v); const o = by.get(id) ?? {}; o[walk] = (o[walk] ?? 0) + v; by.set(id, o); near.set(id, Math.min(near.get(id) ?? 1e9, t)); top = el; }
    }
  } }
  const all = [...score.values()].reduce((a, b) => a + b, 0), kit = [...score].filter(([id]) => HERO.has(id)).reduce((a, [, v]) => a + v, 0);
  console.log(`eyes ${eyes}, inside buildings ${blocked}; buildings seen ${score.size}; already built by exteriors ${((kit / all) * 100).toFixed(1)}%`); let cum = kit;
  for (const [id, v] of [...score].filter(([id]) => !HERO.has(id)).sort((a, b) => b[1] - a[1]).slice(0, N)) { cum += v; const o = by.get(id)!; console.log(id, `${((v / all) * 100).toFixed(2)}% cum ${((cum / all) * 100).toFixed(1)}% near ${near.get(id)!.toFixed(0)} ${label(B.findIndex((q) => q.id === id))} [${Object.entries(o).sort((a, b) => b[1] - a[1]).map(([w, q]) => `${w} ${((q / all) * 100).toFixed(1)}`).join(', ')}]`); }
}
