/** Which plain buildings does a player on the block see most? npx tsx tools/exteriors/rowrank.ts [count]
 *  2D rays from walkable eye points over the block; a ray passes over a building only where the next one stands higher in the view.
 *  Score = the solid angle (roughly) each building's walls fill, summed over the eye points. */
import fs from 'node:fs'; import { readChunk } from '../../src/shared/chunkFormat'; import { ROW_FRONTS } from '../../src/world/exteriors/rowFronts';
const HERO = new Set([3742, 436, 4914, 4915, 4916, 4917, 4354, 669, ...ROW_FRONTS.map((f) => f.id)]), N = +(process.argv[2] ?? 40);
const dir = 'public/data/chunks/', D = fs.readdirSync(dir).filter((f) => /^-?[0-4]_-?[0-4]\.bin$/.test(f)).map((f) => { const u = fs.readFileSync(dir + f); return readChunk(u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength) as ArrayBuffer); });
const B = D.flatMap((d) => d.buildings.filter((b) => b.minHeight < 3).map((b) => ({ id: b.id, h: b.height as number, year: b.year as number, w: Array.from(b.rings[0] as ArrayLike<number>, (v, i) => v + ((i % 2 ? d.j : d.i) + 0.5) * 200) })));
const E: [number, number, number][] = [];
for (const [x0, z0, x1, z1] of [[-140, -19, 90, -19], [-140, -40, -30, -40], [-29, 40, -29, -200], [-5, -60, -40, -190], [96, -18, 96, -190], [10, -70, 80, -170], [-28, 0, -30, 120], [0, 10, 30, 110]]) for (let i = 0; i <= 5; i++) E.push([x0 + ((x1 - x0) * i) / 5, z0 + ((z1 - z0) * i) / 5, 1.65]);
const boxes = B.map((b) => { const xs = b.w.filter((_, i) => !(i % 2)), zs = b.w.filter((_, i) => i % 2); return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...zs) + Math.max(...zs)) / 2, Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)) / 2]; });
const score = new Map<number, number>(), near = new Map<number, number>(), RAYS = 720;
for (const [ex, ez, ey] of E) {
  if (B.some((b) => { let c = false; const p = b.w; for (let i = 0, j = p.length / 2 - 1; i < p.length / 2; j = i++) if (p[i * 2 + 1] > ez !== p[j * 2 + 1] > ez && ex < ((p[j * 2] - p[i * 2]) * (ez - p[i * 2 + 1])) / (p[j * 2 + 1] - p[i * 2 + 1]) + p[i * 2]) c = !c; return c; })) continue;
  for (let r = 0; r < RAYS; r++) {
    const a = (r / RAYS) * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a), hits: [number, number][] = [];
    B.forEach((b, k) => { const [cx, cz, R] = boxes[k], u = (cx - ex) * dx + (cz - ez) * dz; if (u < -R || Math.abs((cx - ex) * dz - (cz - ez) * dx) > R) return;
      let best = Infinity; const p = b.w; for (let i = 0, j = p.length / 2 - 1; i < p.length / 2; j = i++) { const ax = p[j * 2] - ex, az = p[j * 2 + 1] - ez, sx = p[i * 2] - p[j * 2], sz = p[i * 2 + 1] - p[j * 2 + 1], q = dx * sz - dz * sx; if (Math.abs(q) < 1e-9) continue; const t = (ax * sz - az * sx) / q, s = (ax * dz - az * dx) / q; if (t > 0.1 && s >= 0 && s <= 1 && t < best) best = t; }
      if (best < 600) hits.push([best, k]); });
    hits.sort((m, n) => m[0] - n[0]); let top = -0.02;
    for (const [t, k] of hits) { const el = Math.atan2(B[k].h - ey, t); if (el > top) { score.set(B[k].id, (score.get(B[k].id) ?? 0) + el - Math.max(0, top)); near.set(B[k].id, Math.min(near.get(B[k].id) ?? 1e9, t)); top = el; } }
  }
}
const all = [...score.values()].reduce((a, b) => a + b, 0), kit = [...score].filter(([id]) => HERO.has(id)).reduce((a, [, v]) => a + v, 0);
console.log(`share of all wall seen that is already built by exteriors: ${((kit / all) * 100).toFixed(1)}%`);
const idx = JSON.parse(fs.readFileSync('public/data/interiors/index.json', 'utf8')) as { b: any[][] }; let cum = kit;
for (const [id, v] of [...score].filter(([id]) => !HERO.has(id)).sort((a, b) => b[1] - a[1]).slice(0, N)) { cum += v; const b = B.findIndex((q) => q.id === id); console.log(id, `${((v / all) * 100).toFixed(2)}%`, `cum ${((cum / all) * 100).toFixed(1)}%`, `near ${near.get(id)!.toFixed(0)}m`, `h ${B[b].h.toFixed(0)}`, B[b].year, `at ${boxes[b][0].toFixed(0)},${boxes[b][1].toFixed(0)} r${boxes[b][2].toFixed(0)}`, idx.b.find((q) => q[0] === id)?.[12] ?? ''); }
