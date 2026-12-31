/** Can you see into a facade past its parts? Projects every solid triangle of a built hero onto each street face along a direction (2.5 cm
 *  grid) and counts the wall cells a ray crosses with nothing in the way until it stands 70 cm inside. Clear glass counts as solid here:
 *  the live room behind it is interiors'. npx tsx tools/exteriors/closed.ts [id filter] */
import { buildHeroBuilding, type BayEntry } from '../../src/world/exteriors/facade'; import { HERO_BUILDINGS } from '../../src/world/exteriors/buildings'; import type { MatKey } from '../../src/world/exteriors/kit'; import { EXT_MATS } from '../../src/world/exteriors/materials';
const SLICE = '../../src/interiors/slice'; // (interiors' room list: not on every branch)
const sliceBays: ((id: string, f: number) => unknown) | null = await import(SLICE).then((m) => m.sliceBays, () => null);
/* eslint-disable @typescript-eslint/no-explicit-any */
export interface Gap { face: number; dir: [number, number]; m2: number; at: string[] }
export const DIRS: [number, number][] = [[0, 0], [1, 0], [-1, 0], [2.5, 0], [-2.5, 0], [0, 1], [0, -1], [0, 2.5], [1, 1.5], [-1, 1.5]];
const NOT = new Set(['streak', 'lettering', 'upperletters', 'winsigns', 'spill', 'pavespill', 'halo', 'neon', 'spikes', 'shadow', 'wire', 'papers']), C = 0.025;
/** vertices are 32-bit floats at map coordinates (500 m out they round to 0.03 mm), so two parts that share an edge can stand up to 0.06 mm apart; a ray exactly along it is no gap */
const SEAM = 0.0002;
export function gaps(id: string, lod: 0 | 1 | 2, dirs = DIRS, edit?: (A: any) => void, /** how far behind the face line a wall may stand and still close it (a porch, a sweeping front) */ back = 2.2): Gap[] {
  const spec = HERO_BUILDINGS[id] as any, bays = (f: number) => { try { return (sliceBays?.(id, f) as BayEntry[] | undefined) ?? null; } catch { return null; } };
  const A = buildHeroBuilding(spec, 0, { night: true, seed: 7, lod, clearGlass: true, bays }).kit.finish(); edit?.(A); const out: Gap[] = [];
  const way = (s: number, y: number, face: number, ds: number, dy: number) => ((spec.ways ?? []) as { face: number; s: number; w: number; h: number; d: number }[]).some((o) => o.face === face && Math.abs(s + o.d * ds - o.s) <= o.w / 2 + 0.03 && y + o.d * dy <= o.h + 0.03 && y + o.d * dy >= -0.6); // through a live room's own doorway
    const top = spec.floors.reduce((a: number, f: any) => a + f.h, 0) + (spec.base ?? spec.lift ?? 0), bot = (spec.base ?? spec.lift ?? 0) + 0.1037; // (off round numbers: a ray exactly along a shared edge falls to rounding)
    spec.faces.forEach((f: any, fi: number) => { if (f.kind === 'party') return; const L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), t = [(f.b[0] - f.a[0]) / L, (f.b[1] - f.a[1]) / L], n = [-t[1], t[0]];
      const W = Math.floor(L / C), H = Math.floor((top - bot) / C); if (W < 4 || H < 4) return; // (too low: a face listed only for the shell cut)
      for (const [ds, dy] of dirs) {
        const g = new Uint8Array(W * H); // dir = t*ds + up*dy - n
        for (const [k, a] of Object.entries(A) as any) { if (NOT.has(k)) continue; const two = EXT_MATS[k as MatKey].doubleSide, P = a.position, I = a.index;
          for (let i = 0; i < I.length; i += 3) { const q: number[][] = []; let ok = true;
            for (let j = 0; j < 3; j++) { const v = I[i + j] * 3, x = P[v] - f.a[0], z = P[v + 2] - f.a[1], s = x * t[0] + z * t[1], d = x * n[0] + z * n[1]; if (d < -(f.foot ? Math.max(back, 3.2) : back) || d > 3) { ok = false; break; } q.push([s + d * ds, P[v + 1] + d * dy]); }
            if (!ok) continue; const [p0, p1, p2] = q, ar = (p1[0] - p0[0]) * (p2[1] - p0[1]) - (p2[0] - p0[0]) * (p1[1] - p0[1]); if (Math.abs(ar) < 1e-9 || (!two && ar < 0)) continue; // seen from outside a front face winds counter-clockwise (s right, y up)
            const tol = SEAM / Math.abs(ar), e0 = tol * Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), e1 = tol * Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), e2 = tol * Math.hypot(p0[0] - p2[0], p0[1] - p2[1]);
            const s0 = Math.max(0, Math.floor(Math.min(p0[0], p1[0], p2[0]) / C)), s1 = Math.min(W - 1, Math.ceil(Math.max(p0[0], p1[0], p2[0]) / C)), y0 = Math.max(0, Math.floor((Math.min(p0[1], p1[1], p2[1]) - bot) / C)), y1 = Math.min(H - 1, Math.ceil((Math.max(p0[1], p1[1], p2[1]) - bot) / C));
            for (let yy = y0; yy <= y1; yy++) for (let ss = s0; ss <= s1; ss++) { const px = (ss + 0.5) * C, py = (yy + 0.5) * C + bot; const a0 = ((p1[0] - p0[0]) * (py - p0[1]) - (p1[1] - p0[1]) * (px - p0[0])) / ar, a1 = ((p2[0] - p1[0]) * (py - p1[1]) - (p2[1] - p1[1]) * (px - p1[0])) / ar, a2 = ((p0[0] - p2[0]) * (py - p2[1]) - (p0[1] - p2[1]) * (px - p2[0])) / ar; if (a0 >= -e0 && a1 >= -e1 && a2 >= -e2) g[yy * W + ss] = 1; } } }
        const inside = (s: number) => { const e = s + 0.7 * ds; if (e < 0.7 || e > L - 0.7) return false; const x = f.a[0] + t[0] * e - n[0] * 0.7, z = f.a[1] + t[1] * e - n[1] * 0.7; // 70 cm in, clear of every other face: truly inside
          return spec.faces.every((q: any, qi: number) => { if (qi === fi) return true; const dx = q.b[0] - q.a[0], dz = q.b[1] - q.a[1], u = Math.max(0, Math.min(1, ((x - q.a[0]) * dx + (z - q.a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - q.a[0] - dx * u, z - q.a[1] - dz * u) > 0.6; }); }; let miss = 0; const ex: string[] = []; const M = Math.ceil(0.08 / C); for (let yy = 1; yy < H - 1; yy++) for (let ss = M; ss < W - M; ss++) if (!g[yy * W + ss] && !way((ss + 0.5) * C, (yy + 0.5) * C + bot, fi, ds, dy) && inside((ss + 0.5) * C)) { miss++; if (ex.length < 4 && miss % 397 === 1) ex.push(`s${((ss + 0.5) * C).toFixed(2)} y${((yy + 0.5) * C + bot).toFixed(2)}`); }
        if (miss > 0) out.push({ face: fi, dir: [ds, dy], m2: miss * C * C, at: ex });
      } });
  return out;
}
/** Rays round every run of short 'corner' faces (the Flatiron's prow): from 6 m out, in a fan along the curve and up and down, against the
 *  front sides of the solid triangles; a gap is a ray that stands 50 cm behind the nearest face with nothing hit. */
export function cornerGaps(id: string, lod: 0 | 1 | 2, step = 0.1): { rays: number; through: number; at: string[] } {
  const spec = HERO_BUILDINGS[id] as any, F = spec.faces as any[], A = buildHeroBuilding(spec, 0, { night: true, seed: 7, lod, clearGlass: true, bays: () => null }).kit.finish(), at: string[] = []; let rays = 0, through = 0;
  const seg = F.map((f) => { const L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), t = [(f.b[0] - f.a[0]) / L, (f.b[1] - f.a[1]) / L]; return { L, t, n: [-t[1], t[0]], a: f.a }; });
  const behind = (x: number, z: number) => { let best = 1e9, d = 0; for (const s of seg) { const rx = x - s.a[0], rz = z - s.a[1], u = Math.max(0, Math.min(s.L, rx * s.t[0] + rz * s.t[1])), q = Math.hypot(rx - s.t[0] * u, rz - s.t[1] * u); if (q < best) { best = q; d = rx * s.n[0] + rz * s.n[1] < 0 ? -q : q; } } return -d; };
  const runs: number[][] = []; F.forEach((f, i) => { if (f.kind !== 'corner') return; const l = runs[runs.length - 1]; if (l && l[l.length - 1] === i - 1) l.push(i); else runs.push([i]); });
  const base = spec.base ?? 0, top = base + spec.floors.reduce((n: number, f: any) => n + f.h, 0);
  for (const run of runs) {
    const len = run.reduce((n, i) => n + seg[i].L, 0); if (len < 0.6) continue; const m = seg[run[run.length >> 1]], c = [m.a[0] + m.t[0] * m.L / 2, m.a[1] + m.t[1] * m.L / 2], R = len / 2 + 3, T: number[][] = [];
    for (const [k, a] of Object.entries(A) as any) { if (NOT.has(k)) continue; const two = EXT_MATS[k as MatKey].doubleSide, P = a.position, I = a.index; for (let i = 0; i < I.length; i += 3) { const v = [0, 1, 2].map((j) => I[i + j] * 3); if (v.every((q) => Math.hypot(P[q] - c[0], P[q + 2] - c[1]) > R + 4)) continue; T.push([...v.flatMap((q) => [P[q], P[q + 1], P[q + 2]]), two ? 1 : 0]); } }
    const bins = new Map<number, number[][]>(); for (const t of T) for (let y = Math.floor(Math.min(t[1], t[4], t[7])); y <= Math.floor(Math.max(t[1], t[4], t[7])); y++) (bins.get(y) ?? bins.set(y, []).get(y)!).push(t);
    const y1 = Math.min(top, base + 26); // (the storeys repeat above)
    for (let y = base + 0.4; y < y1; y += step * 2.3) for (const i of run) for (let s = step / 2; s < seg[i].L; s += step) for (const yaw of [-70, -45, -20, 0, 20, 45, 70]) for (const dy of [-0.6, 0, 0.8, 1.6]) {
      const g = seg[i], w = (yaw * Math.PI) / 180, dx = -g.n[0] * Math.cos(w) + g.t[0] * Math.sin(w), dz = -g.n[1] * Math.cos(w) + g.t[1] * Math.sin(w), ox = g.a[0] + g.t[0] * s, oz = g.a[1] + g.t[1] * s;
      // where the ray stands half a metre inside, if it ever does
      let e = -1; for (let q = 0.1; q < 3.5; q += 0.1) if (behind(ox + dx * q, oz + dz * q) > 0.5) { e = q; break; }
      if (e < 0) continue; rays++; let hit = false; const s0 = -2, seen = new Set<number[]>();
      for (let b = Math.floor(Math.min(y + dy * s0, y + dy * e)); b <= Math.floor(Math.max(y + dy * s0, y + dy * e)) && !hit; b++) for (const t of bins.get(b) ?? []) { if (seen.has(t)) continue; seen.add(t);
        const ax = t[3] - t[0], ay = t[4] - t[1], az = t[5] - t[2], bx = t[6] - t[0], by = t[7] - t[1], bz = t[8] - t[2], px = dy * bz - dz * by, py = dz * bx - dx * bz, pz = dx * by - dy * bx, D = ax * px + ay * py + az * pz; if (t[9] ? Math.abs(D) < 1e-9 : D < 1e-9) continue;
        const qx = ox - t[0], qy = y - t[1], qz = oz - t[2], u = (qx * px + qy * py + qz * pz) / D; if (u < -1e-6 || u > 1 + 1e-6) continue; const rx = qy * az - qz * ay, ry = qz * ax - qx * az, rz = qx * ay - qy * ax, v = (dx * rx + dy * ry + dz * rz) / D; if (v < -1e-6 || u + v > 1 + 1e-6) continue;
        const h = (bx * rx + by * ry + bz * rz) / D; if (h > s0 && h < e) { hit = true; break; } }
      if (!hit) { through++; if (at.length < 12) at.push(`face ${i} s${s.toFixed(2)} y${y.toFixed(2)} yaw ${yaw} dy ${dy}`); }
    }
  }
  return { rays, through, at };
}
if (process.argv[1]?.endsWith('closed.ts')) for (const id of Object.keys(HERO_BUILDINGS)) if (!process.argv[2] || new RegExp(process.argv[2]).test(id)) for (const lod of [0, 1, 2] as const) {
  const g = gaps(id, lod); console.log(id, 'lod', lod, g.length ? 'open' : 'closed'); for (const q of g) console.log(`   face ${q.face} dir ${q.dir} ${q.m2.toFixed(4)} m2 ${q.at.join(' ')}`);
  const c = cornerGaps(id, lod); if (c.rays) console.log(`   corners: ${c.through} of ${c.rays} rays through`, c.at.slice(0, 6).join(' | '));
}
