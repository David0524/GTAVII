/**
 * Shops that lost their wall when a building got its measured outline (tools/pipeline/massing/rooms.ts flags them GONE) come back onto the new one:
 * the nearest street wall facing the same way, in the stretch no other shop holds, a little narrower if need be. What has no such wall stays out.
 * Run after data:shapes, then clearHeroes.ts, bakeCuts.ts and doorsOpen.ts.
 *   npx tsx tools/interiors/refit.ts <the index before the change> [--dry]
 */
import fs from 'node:fs';
import path from 'node:path';
import { GONE, type WireIndex } from '../../src/interiors/indexFormat';
import { readChunk } from '../../src/shared/chunkFormat';
import { floorHeight } from '../../src/shared/facade';
import { decodeTerrain } from '../../src/shared/terrain';
const D = path.resolve(import.meta.dirname, '../../public/data'), F = path.join(D, 'interiors/index.json'), raw = fs.readFileSync(F, 'utf8'), I = JSON.parse(raw) as WireIndex, B = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')) as WireIndex;
const buf = (p: string) => { const b = fs.readFileSync(p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; }, T = decodeTerrain(buf(path.join(D, 'terrain.bin')));
const ground = (x: number, z: number) => { const fx = Math.min(Math.max((x - T.minX) / T.cell, 0), T.nx - 1.001), fz = Math.min(Math.max((z - T.minZ) / T.cell, 0), T.nz - 1.001), i = Math.floor(fx), j = Math.floor(fz), a = fx - i, b = fz - j, k = j * T.nx + i; return ((T.h[k] * (1 - a) + T.h[k + 1] * a) * (1 - b) + (T.h[k + T.nx] * (1 - a) + T.h[k + T.nx + 1] * a) * b) / 100; };
type House = { id: number; i: number; j: number; ring: number[]; q: ReturnType<typeof readChunk>['buildings'][number] };
const houses: House[] = []; for (const f of fs.readdirSync(path.join(D, 'chunks'))) { const m = /^(-?\d+)_(-?\d+)\.bin$/.exec(f); if (!m) continue; const i = +m[1], j = +m[2]; for (const q of readChunk(buf(path.join(D, 'chunks', f))).buildings) if (q.minHeight < 1) houses.push({ id: q.id, i, j, q, ring: Array.from(q.rings[0], (v, k) => v + ((k % 2 ? j : i) + 0.5) * 200) }); }
const inside = (r: number[], x: number, z: number) => { let c = false; for (let a = 0, b = r.length - 2; a < r.length; b = a, a += 2) if (r[a + 1] > z !== r[b + 1] > z && x < (r[b] - r[a]) * (z - r[a + 1]) / (r[b + 1] - r[a + 1]) + r[a]) c = !c; return c; };
const rows = I.b as unknown[][], units = (r: unknown[]) => r[14] as (number | string)[][], byId = new Map(rows.map((r) => [r[0] as number, r])), old = new Map((B.b as unknown[][]).map((r) => [r[0] as number, r]));
const R = (v: number, p = 100) => Math.round(v * p) / p, open = () => rows.flatMap((r) => units(r).filter((u) => !((u[11] as number) & GONE)));
let back = 0; const out: string[] = [];
for (const r of [...rows]) units(r).forEach((u, k) => {
  const was = old.get(r[0] as number); if (!((u[11] as number) & GONE) || !was || !units(was)[k] || (units(was)[k][11] as number) & GONE || u[13]) return;
  const kind = I.kinds[u[0] as number], ang = u[3] as number, ux = Math.cos(ang), uz = Math.sin(ang), s = (u[11] as number) & 4 ? 1 : -1, nx = -uz * s, nz = ux * s, w0 = u[4] as number, mx = (u[1] as number) + ux * w0 / 2, mz = (u[2] as number) + uz * w0 / 2;
  let best: { cost: number; h: House; a: number; b: number; ex: number; ez: number; x0: number; z0: number; along: number; inX: number; inZ: number } | null = null;
  for (const h of houses) { const g = h.ring, n = g.length; if (Math.min(...[0, 1, 2, 3].map((e) => Math.hypot(g[(e * 2 * Math.ceil(n / 8)) % n] - mx, g[(e * 2 * Math.ceil(n / 8) + 1) % n] - mz))) > 160) continue;
    let area = 0; for (let a = 0; a < n; a += 2) area += g[a] * g[(a + 3) % n] - g[(a + 2) % n] * g[a + 1]; let along = 0;
    for (let a = 0; a < n; a += 2) { const x0 = g[a], z0 = g[a + 1], x1 = g[(a + 2) % n], z1 = g[(a + 3) % n], L = Math.hypot(x1 - x0, z1 - z0), here = along; along += L; if (L < 3) continue;
      const ex = (x1 - x0) / L, ez = (z1 - z0) / L, inX = area > 0 ? -ez : ez, inZ = area > 0 ? ex : -ex; if (inX * nx + inZ * nz < 0.97) continue;
      const off = (x0 - mx) * inX + (z0 - mz) * inZ, t = (mx - x0) * ex + (mz - z0) * ez; if (Math.abs(off) > 12 || t < -w0 || t > L + w0) continue;
      const px = x0 + ex * Math.min(Math.max(t, 1.5), L - 1.5), pz = z0 + ez * Math.min(Math.max(t, 1.5), L - 1.5); if (houses.some((o) => Math.abs(o.ring[0] - px) < 200 && Math.abs(o.ring[1] - pz) < 200 && inside(o.ring, px - inX * 1.2, pz - inZ * 1.2))) continue;   // it looks into a neighbor
      // the free stretch of this wall round t
      let free: [number, number][] = [[0.15, L - 0.15]];
      for (const o of open()) { const cx = o[1] as number, cz = o[2] as number; if (Math.abs((cx - x0) * inX + (cz - z0) * inZ) > 1.5) continue; const ca = Math.cos(o[3] as number), sa = Math.sin(o[3] as number); if (Math.abs(ca * ex + sa * ez) < 0.97) continue; const q0 = (cx - x0) * ex + (cz - z0) * ez, q1 = q0 + (ca * ex + sa * ez) * (o[4] as number), lo = Math.min(q0, q1) - 0.05, hi = Math.max(q0, q1) + 0.05; free = free.flatMap(([p, q]): [number, number][] => (hi <= p || lo >= q ? [[p, q]] : [[p, lo], [hi, q]])); }
      for (const [p, q] of free) { if (q - p < Math.max(3, Math.min(w0, 3.2))) continue; const W = Math.min(w0, q - p), a0 = Math.min(Math.max(t - W / 2, p), q - W), cost = Math.abs(off) + Math.abs(a0 + W / 2 - t) * 0.5 + (w0 - W) + (h.id === r[0] ? 0 : 1); if (Math.abs(a0 + W / 2 - t) < 9 && (!best || cost < best.cost)) best = { cost, h, a: a0, b: a0 + W, ex, ez, x0, z0, along: here, inX, inZ }; } } }
  if (!best) { out.push(`b${r[0]}u${k} ${kind}`); return; }
  const { h, a, b, ex, ez, x0, z0, inX, inZ } = best, fwd = ex * ux + ez * uz > 0, W = b - a, c0 = fwd ? a : b, ax = fwd ? ex : -ex, az = fwd ? ez : -ez, ox = x0 + ex * c0, oz = z0 + ez * c0;
  let deep = 30; for (const f of [0.15, 0.5, 0.85]) { const px = ox + ax * W * f, pz = oz + az * W * f; let d = 0.5; while (d < 30 && inside(h.ring, px + inX * d, pz + inZ * d)) d += 0.25; deep = Math.min(deep, d); } if (deep < 4) { out.push(`b${r[0]}u${k} ${kind} (${deep} m deep)`); return; }
  const dw = u[7] as number, t = Math.min(Math.max((u[6] as number) * W / w0, dw / 2 + 0.4), W - dw / 2 - 0.4), left = Math.abs(inX + az) < 0.02 && Math.abs(inZ - ax) < 0.02, dx = ox + ax * t, dz = oz + az * t;
  const v = [...u]; v[1] = R(ox); v[2] = R(oz); v[3] = R(Math.atan2(az, ax), 10000); v[4] = R(W); v[5] = R(Math.min(u[5] as number, deep - 0.3)); v[6] = R(t); v[9] = R(ground(dx - inX * 0.4, dz - inZ * 0.4) + 0.15); v[11] = ((u[11] as number) & ~(GONE | 4)) | (left ? 4 : 0); v[14] = R(best.along + c0); v[15] = fwd ? 1 : -1;
  if (h.id === r[0]) units(r)[k] = v; else {   // the wall is another part's now: that part has the shop
    let p = byId.get(h.id); if (!p) { const g = h.ring, n = g.length / 2, gy = g.reduce((q, _, e) => (e % 2 ? q : q + ground(g[e], g[e + 1])), 0) / n, x1 = x0 + ex * Math.hypot(b, 0), z1 = z0 + ez * b;
      p = [h.id, h.i, h.j, h.q.use, h.q.style, h.q.year, h.q.floors, R(floorHeight(h.q.height, h.q.minHeight, h.q.floors), 1000), R(gy + Math.max(h.q.height, h.q.minHeight + 0.5), 1000), R(gy, 1000), r[10], 0, r[12], [R(x0), R(z0), R(x1), R(z1), u[10]], [], r[15], []]; rows.push(p); byId.set(h.id, p); }
    units(p).push(v); }
  back++; });
if (!process.argv.includes('--dry')) fs.writeFileSync(F, JSON.stringify(I) + (raw.endsWith('\n') ? '\n' : ''));
console.log(`${back} shops back on a wall; ${out.length} have none: ${out.join(', ')}`);
