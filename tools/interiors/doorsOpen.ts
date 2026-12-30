/**
 * A door that opens must let him in (playtest, 24 Dec: the cigar store at the Flatiron's prow opened on an old shell wall 0.7 m behind it).
 * For every unlocked street door in the index: does any wall of the city's own collider (all chunks, the shells exteriors' fronts replaced
 * included, since physics keeps them) cross the way from 1.0 m outside to 1.6 m inside, 0.6 m wide, 0.45 to 1.7 m up?
 *   npx tsx tools/interiors/doorsOpen.ts [ids | --fix]      lists the blocked ones; exit 1 if there is any. Also used by tests/doorsOpen.test.ts
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodeIndex, GONE, unitId, type WireIndex } from '../../src/interiors/indexFormat';
import { readChunk } from '../../src/shared/chunkFormat';
import { decodeTerrain } from '../../src/shared/terrain';
import { buildChunk } from '../../src/world/meshBuilder';
import { edgeOpenings, setOpeningsIndex } from '../../src/world/openings';
import { SLICE } from '../../src/interiors/slice';
import { setWallCuts } from '../../src/interiors/wallCuts';
const D = path.resolve(import.meta.dirname, '../../public/data'), S = 200, CELL = 4, buf = (f: string) => { const b = fs.readFileSync(path.join(D, f)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };

export function blockedDoors(only?: (id: string) => boolean): { doors: number; blocked: { id: string; kind: string; building: number; at: number }[] } {
  const idx = decodeIndex(JSON.parse(fs.readFileSync(path.join(D, 'interiors/index.json'), 'utf8')) as WireIndex, () => undefined); setOpeningsIndex(idx.buildings); setWallCuts(JSON.parse(fs.readFileSync(path.join(D, 'interiors/cuts.json'), 'utf8')));
  const T = decodeTerrain(buf('terrain.bin')), h = (x: number, z: number) => { const fx = Math.min(Math.max((x - T.minX) / T.cell, 0), T.nx - 1.001), fz = Math.min(Math.max((z - T.minZ) / T.cell, 0), T.nz - 1.001), i = Math.floor(fx), j = Math.floor(fz), a = fx - i, b = fz - j, k = j * T.nx + i; return ((T.h[k] * (1 - a) + T.h[k + 1] * a) * (1 - b) + (T.h[k + T.nx] * (1 - a) + T.h[k + T.nx + 1] * a) * b) / 100; };
  // the ways in, filed by 4 m squares
  type Way = { id: string; kind: string; building: number; x: number; z: number; nx: number; nz: number; y: number; hit: number }; const ways: Way[] = [], grid = new Map<string, Way[]>(), need = new Set<string>();
  for (const b of idx.buildings) for (const u of b.units) { if (u.locked || (only && !only(u.id))) continue; const x = u.ox + u.ux * u.door.t, z = u.oz + u.uz * u.door.t, w: Way = { id: u.id, kind: u.kind, building: b.id, x, z, nx: u.nx, nz: u.nz, y: u.y, hit: NaN }; ways.push(w);
    for (let a = Math.floor((x - 2) / CELL); a <= Math.floor((x + 2) / CELL); a++) for (let c = Math.floor((z - 2) / CELL); c <= Math.floor((z + 2) / CELL); c++) { const k = `${a}_${c}`, l = grid.get(k); if (l) l.push(w); else grid.set(k, [w]); }
    for (const p of [-1, 0, 1]) for (const q of [-1, 0, 1]) need.add(`${Math.floor(x / S) + p}_${Math.floor(z / S) + q}`); }
  for (const key of need) { const f = path.join(D, `chunks/${key}.bin`); if (!fs.existsSync(f)) continue; const [i, j] = key.split('_').map(Number), ox = (i + 0.5) * S, oz = (j + 0.5) * S;
    const m = buildChunk(readChunk(buf(`chunks/${key}.bin`)), S, (a: number, b: number) => h(ox + a, oz + b), ox, { oz, openings: edgeOpenings }).buildings, P = m.position, I = m.index;
    for (let t = 0; t < I.length; t += 3) { const v = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3], X = v.map((e) => P[e] + ox), Y = v.map((e) => P[e + 1]), Z = v.map((e) => P[e + 2] + oz); if (Math.max(...Y) - Math.min(...Y) < 0.4) continue;
      const a0 = Math.min(...X), a1 = Math.max(...X), c0 = Math.min(...Z), c1 = Math.max(...Z), seen = new Set<Way>();
      for (let a = Math.floor(a0 / CELL); a <= Math.floor(a1 / CELL); a++) for (let c = Math.floor(c0 / CELL); c <= Math.floor(c1 / CELL); c++) for (const w of grid.get(`${a}_${c}`) ?? []) { if (seen.has(w) || w.hit === w.hit) continue; seen.add(w);
        for (const dy of [0.45, 1.1, 1.7]) { const y = w.y + dy, s: [number, number][] = []; for (let e = 0; e < 3; e++) { const g = (e + 1) % 3; if (Y[e] > y !== Y[g] > y) { const q = (y - Y[e]) / (Y[g] - Y[e]); s.push([X[e] + (X[g] - X[e]) * q - w.x, Z[e] + (Z[g] - Z[e]) * q - w.z]); } } if (s.length < 2) continue;
          // clip the cut line to the way: across -0.3..0.3, in from -1.0 to 1.6
          const L = s.map(([dx, dz]) => [dx * w.nz - dz * w.nx, dx * w.nx + dz * w.nz]); let q0 = 0, q1 = 1; for (const [k, lo, hi] of [[0, -0.3, 0.3], [1, -1.0, 1.6]]) { const p = L[0][k], d = L[1][k] - p; if (Math.abs(d) < 1e-9) { if (p < lo || p > hi) q1 = -1; continue; } const r0 = (lo - p) / d, r1 = (hi - p) / d; q0 = Math.max(q0, Math.min(r0, r1)); q1 = Math.min(q1, Math.max(r0, r1)); }
          if (q1 - q0 > 1e-4) { w.hit = L[0][1] + (L[1][1] - L[0][1]) * (q0 + q1) / 2; break; } } } } }
  return { doors: ways.length, blocked: ways.filter((w) => w.hit === w.hit).map((w) => ({ id: w.id, kind: w.kind, building: w.building, at: Math.round(w.hit * 100) / 100 })) };
}
/** --fix: a generated door that straddles a jog in its building's wall slides along its own front to the nearest whole stretch (the engine
 *  opens a wall within 8 cm of the frontage); a unit a hand's breadth off the wall is set onto it. Doors into the building next door are taken
 *  out. Doors laid out by exteriors' fronts are not moved (slice.ts), only reported. */
function fix() {
  const F = path.join(D, 'interiors/index.json'), rings = new Map<string, Map<number, number[]>>();
  const ring = (b: unknown[]) => { const k = `${b[1]}_${b[2]}`; if (!rings.has(k)) rings.set(k, new Map(readChunk(buf(`chunks/${k}.bin`)).buildings.map((q) => [q.id, Array.from(q.rings[0], (v, n) => v + ((b[(n % 2) + 1] as number) + 0.5) * S)]))); return rings.get(k)!.get(b[0] as number)!; };
  const each = (ids: Set<string>, fn: (b: unknown[], u: (number | string)[], id: string) => void) => { const raw = fs.readFileSync(F, 'utf8'), I = JSON.parse(raw) as WireIndex; for (const b of I.b as unknown[][]) (b[14] as (number | string)[][]).forEach((u, k) => { const id = unitId(b[0] as number, u as never, I.kinds, k); if (ids.has(id)) fn(b, u, id); }); fs.writeFileSync(F, JSON.stringify(I) + (raw.endsWith('\n') ? '\n' : '')); };
  const ours = (l: ReturnType<typeof blockedDoors>, near: boolean) => new Set(l.blocked.filter((q) => q.kind !== 'hero' && !(q.id in FITTED) && (!near || q.at > -0.3)).map((q) => q.id)); let slid = 0, set = 0;
  each(ours(blockedDoors(), true), (b, u) => { const r = ring(b); if (!r) return; // (its house is gone from the tile: taken out below)
    const n = r.length / 2, ox = u[1] as number, oz = u[2] as number, ux = Math.cos(u[3] as number), uz = Math.sin(u[3] as number), w = u[4] as number, dw = u[7] as number, t0 = u[6] as number, half = dw / 2 + 0.12; let best: [number, number, number] | null = null;
    for (let k = 0; k < n; k++) { const m = (k + 1) % n, ex = r[2 * m] - r[2 * k], ez = r[2 * m + 1] - r[2 * k + 1], L = Math.hypot(ex, ez); if (L < 1.4 || Math.abs((ex * ux + ez * uz) / L) < 0.9995) continue; const off = (r[2 * k] - ox) * uz - (r[2 * k + 1] - oz) * ux, a = (r[2 * k] - ox) * ux + (r[2 * k + 1] - oz) * uz, e = (r[2 * m] - ox) * ux + (r[2 * m + 1] - oz) * uz; if (Math.abs(off) > 0.4) continue;
      const lo = Math.max(Math.min(a, e) + half, dw / 2 + 0.35), hi = Math.min(Math.max(a, e) - half, w - dw / 2 - 0.35); if (hi < lo) continue; const t = Math.min(hi, Math.max(lo, t0)), mv = Math.abs(off) > 0.04 ? off : 0, cost = Math.abs(t - t0) + (mv ? 0.5 + Math.abs(mv) : 0); if (!best || cost < best[0]) best = [cost, t, mv]; }
    if (!best) return; if (best[1] !== t0) slid++; if (best[2]) set++; u[6] = Math.round(best[1] * 100) / 100; u[1] = Math.round((ox + uz * best[2]) * 100) / 100; u[2] = Math.round((oz - ux * best[2]) * 100) / 100; });
  const all = blockedDoors(), left = ours(all, false); for (const q of all.blocked) if (q.id in FITTED && q.at < -0.3) left.add(q.id);   // (a fitted shop that opens into the next building)
   each(left, (_, u) => { u[11] = (u[11] as number) | GONE; }); console.log(`${slid} doors slid, ${set} units set onto their wall, ${left.size} taken out: ${[...left].join(' ')}`);
}
const FITTED: Record<string, 1> = Object.fromEntries(Object.values(SLICE).flatMap((h) => h.units.map((q) => [q.id, 1 as const])));
if (process.argv.includes('--fix')) fix(); else if (process.argv[1]?.endsWith('doorsOpen.ts')) { const ids = process.argv.slice(2), r = blockedDoors(ids.length ? (id) => ids.includes(id) : undefined); for (const b of r.blocked) console.log(`${b.id} (${b.kind}, building ${b.building}): a wall ${b.at} m in`); console.log(`${r.doors} doors, ${r.blocked.length} blocked`); process.exitCode = r.blocked.length ? 1 : 0; }
