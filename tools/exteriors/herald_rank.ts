/** Which plain buildings does a player in the Herald Square and Penn area see most? rowrank.ts's method over this area's walks.
 *    [WALKS=other_area.json] npx tsx tools/exteriors/herald_rank.ts [count] [walk,walk…]   score = roughly the solid angle a building's walls fill, summed over eye points */
import fs from 'node:fs'; import { readChunk } from '../../src/shared/chunkFormat'; import { HERO_BUILDINGS } from '../../src/world/exteriors/buildings';
const HERO = new Set(Object.values(HERO_BUILDINGS).map((b) => b.gameId)), N = +(process.argv[2] ?? 60), only = process.argv[3]?.split(',');
const dir = 'public/data/chunks/', D = fs.readdirSync(dir).filter((f) => /^-?\d+_-?\d+\.bin$/.test(f)).map((f) => { const u = fs.readFileSync(dir + f); return readChunk(u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength) as ArrayBuffer); }).filter((d) => d.i >= -7 && d.i <= 1 && d.j >= -7 && d.j <= 0);
export const B = D.flatMap((d) => d.buildings.filter((b) => b.minHeight < 3).map((b) => ({ id: b.id, h: b.height, year: b.year, style: b.style, w: Array.from(b.rings[0], (v, i) => v + ((i % 2 ? d.j : d.i) + 0.5) * 200) })));
const G = D.flatMap((d) => d.ground.map((g) => ({ k: g.kind as number, w: Array.from(g.rings[0], (v, i) => v + ((i % 2 ? d.j : d.i) + 0.5) * 200) })));
/** [x0, z0, x1, z1, eye points, weight]: both sidewalks and the crossings; weights follow the missions (shoebox, hack, the march, lunch counter, Penn) */
const WALKS: Record<string, number[][]> = process.env.WALKS ? JSON.parse(fs.readFileSync(process.env.WALKS, 'utf8')) : {
  herald: [[-352, -985, -350, -835, 9, 3], [-306, -985, -308, -835, 9, 3], [-345, -921, -300, -894, 4, 3], [-330, -870, -330, -850, 2, 3]],
  w34: [[-360, -921, -590, -921, 12, 2], [-360, -894, -590, -894, 12, 2], [-620, -921, -865, -921, 9, 1.5], [-620, -894, -865, -894, 9, 1.5]],
  penn: [[-618, -985, -618, -640, 14, 2.5], [-593, -985, -593, -640, 14, 2.5], [-891, -920, -891, -640, 8, 1.5], [-868, -920, -868, -640, 8, 1.5], [-620, -833, -860, -833, 7, 1.2], [-620, -656, -860, -656, 7, 1.2], [-590, -745, -360, -745, 7, 1]],
  bway: [[-134, -345, -309, -820, 18, 1.5], [-112, -345, -284, -820, 18, 1.5]],
};
const inB = (b: { w: number[] }, x: number, z: number) => { let c = false; const p = b.w; for (let i = 0, j = p.length / 2 - 1; i < p.length / 2; j = i++) if (p[i * 2 + 1] > z !== p[j * 2 + 1] > z && x < ((p[j * 2] - p[i * 2]) * (z - p[i * 2 + 1])) / (p[j * 2 + 1] - p[i * 2 + 1]) + p[i * 2]) c = !c; return c; };
const box = B.map((b) => { const xs = b.w.filter((_, i) => !(i % 2)), zs = b.w.filter((_, i) => i % 2), a = Math.min(...xs), c = Math.max(...xs), e = Math.min(...zs), f = Math.max(...zs); return [(a + c) / 2, (e + f) / 2, Math.hypot(c - a, f - e) / 2, a, c, e, f]; });
const score = new Map<number, number>(), by = new Map<number, Record<string, number>>(), near = new Map<number, number>(), RAYS = 720; const bad: string[] = []; let blocked = 0, eyes = 0;
for (const [walk, segs] of Object.entries(WALKS)) { if (only && !only.includes(walk)) continue; for (const [x0, z0, x1, z1, n, wt] of segs) for (let e = 0; e < n; e++) {
  let ex = x0 + ((x1 - x0) * e) / Math.max(1, n - 1); let ez = z0 + ((z1 - z0) * e) / Math.max(1, n - 1); const ey = 1.65; eyes++;
  // a walk's straight line can cut a corner: step to the nearest open sidewalk or road
  const open = (x: number, z: number) => !B.some((b) => inB(b, x, z)) && G.some((g) => g.k <= 1 && inB(g, x, z));
  if (!open(ex, ez)) seek: for (let r = 1; r <= 14; r++) for (let q = 0; q < 16; q++) { const x = ex + Math.cos((q * Math.PI) / 8) * r, z = ez + Math.sin((q * Math.PI) / 8) * r; if (open(x, z)) { ex = x; ez = z; break seek; } }
  if (!open(ex, ez)) { blocked++; bad.push(`${walk}:${ex.toFixed(0)},${ez.toFixed(0)}`); continue; }
  for (let r = 0; r < RAYS; r++) {
    const a = (r / RAYS) * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a), hits: [number, number][] = [];
    B.forEach((b, k) => { const [cx, cz, R] = box[k], u = (cx - ex) * dx + (cz - ez) * dz; if (u < -R || Math.abs((cx - ex) * dz - (cz - ez) * dx) > R) return;
      let best = Infinity; const p = b.w; for (let i = 0, j = p.length / 2 - 1; i < p.length / 2; j = i++) { const ax = p[j * 2] - ex, az = p[j * 2 + 1] - ez, sx = p[i * 2] - p[j * 2], sz = p[i * 2 + 1] - p[j * 2 + 1], q = dx * sz - dz * sx; if (Math.abs(q) < 1e-9) continue; const t = (ax * sz - az * sx) / q, s = (ax * dz - az * dx) / q; if (t > 0.1 && s >= 0 && s <= 1 && t < best) best = t; }
      if (best < 600) hits.push([best, k]); });
    hits.sort((m, q) => m[0] - q[0]); let top = -0.02;
    for (const [t, k] of hits) { const el = Math.atan2(B[k].h - ey, t); if (el <= top) continue; const v = (el - Math.max(0, top)) * wt, id = B[k].id; score.set(id, (score.get(id) ?? 0) + v); const o = by.get(id) ?? {}; o[walk] = (o[walk] ?? 0) + v; by.set(id, o); near.set(id, Math.min(near.get(id) ?? 1e9, t)); top = el; }
  }
} }
const all = [...score.values()].reduce((a, b) => a + b, 0), kit = [...score].filter(([id]) => HERO.has(id)).reduce((a, [, v]) => a + v, 0);
console.log('blocked eyes', bad.join(' '));
console.log(`eyes ${eyes}, inside buildings ${blocked}; buildings seen ${score.size}; already built by exteriors ${((kit / all) * 100).toFixed(1)}%`);
const idx = JSON.parse(fs.readFileSync('public/data/interiors/index.json', 'utf8')) as { b: any[][] }; let cum = kit;
for (const [id, v] of [...score].filter(([id]) => !HERO.has(id)).sort((a, b) => b[1] - a[1]).slice(0, N)) { cum += v; const k = B.findIndex((q) => q.id === id), b = B[k], o = by.get(id)!, g = box[k], ix = idx.b.find((q) => q[0] === id); console.log(id, `${((v / all) * 100).toFixed(2)}% cum ${((cum / all) * 100).toFixed(1)}% near ${near.get(id)!.toFixed(0)} h ${b.h.toFixed(0)} ${b.year} st${b.style} x ${g[3].toFixed(0)}..${g[4].toFixed(0)} z ${g[5].toFixed(0)}..${g[6].toFixed(0)} ${ix?.[12] ?? ''} [${Object.entries(o).map(([w, q]) => `${w} ${((q / all) * 100).toFixed(1)}`).join(', ')}] units ${(ix?.[14] ?? []).length}`); }
