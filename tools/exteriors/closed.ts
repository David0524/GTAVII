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
export function gaps(id: string, lod: 0 | 1 | 2, dirs = DIRS): Gap[] {
  const spec = HERO_BUILDINGS[id] as any, bays = (f: number) => { try { return (sliceBays?.(id, f) as BayEntry[] | undefined) ?? null; } catch { return null; } };
  const A = buildHeroBuilding(spec, 0, { night: true, seed: 7, lod, clearGlass: true, bays }).kit.finish(); const out: Gap[] = [];
    const top = spec.floors.reduce((a: number, f: any) => a + f.h, 0) + (spec.base ?? spec.lift ?? 0), bot = (spec.base ?? spec.lift ?? 0) + 0.1037; // (off round numbers: a ray exactly along a shared edge falls to rounding)
    spec.faces.forEach((f: any, fi: number) => { if (f.kind === 'party') return; const L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), t = [(f.b[0] - f.a[0]) / L, (f.b[1] - f.a[1]) / L], n = [-t[1], t[0]];
      const W = Math.floor(L / C), H = Math.floor((top - bot) / C); if (W < 4) return;
      for (const [ds, dy] of dirs) {
        const g = new Uint8Array(W * H); // dir = t*ds + up*dy - n
        for (const [k, a] of Object.entries(A) as any) { if (NOT.has(k)) continue; const two = EXT_MATS[k as MatKey].doubleSide, P = a.position, I = a.index;
          for (let i = 0; i < I.length; i += 3) { const q: number[][] = []; let ok = true;
            for (let j = 0; j < 3; j++) { const v = I[i + j] * 3, x = P[v] - f.a[0], z = P[v + 2] - f.a[1], s = x * t[0] + z * t[1], d = x * n[0] + z * n[1]; if (d < -2.2 || d > 3) { ok = false; break; } q.push([s + d * ds, P[v + 1] + d * dy]); }
            if (!ok) continue; const [p0, p1, p2] = q, ar = (p1[0] - p0[0]) * (p2[1] - p0[1]) - (p2[0] - p0[0]) * (p1[1] - p0[1]); if (Math.abs(ar) < 1e-9 || (!two && ar < 0)) continue; // seen from outside a front face winds counter-clockwise (s right, y up)
            const s0 = Math.max(0, Math.floor(Math.min(p0[0], p1[0], p2[0]) / C)), s1 = Math.min(W - 1, Math.ceil(Math.max(p0[0], p1[0], p2[0]) / C)), y0 = Math.max(0, Math.floor((Math.min(p0[1], p1[1], p2[1]) - bot) / C)), y1 = Math.min(H - 1, Math.ceil((Math.max(p0[1], p1[1], p2[1]) - bot) / C));
            for (let yy = y0; yy <= y1; yy++) for (let ss = s0; ss <= s1; ss++) { const px = (ss + 0.5) * C, py = (yy + 0.5) * C + bot, e = 1e-7; const a0 = ((p1[0] - p0[0]) * (py - p0[1]) - (p1[1] - p0[1]) * (px - p0[0])) / ar, a1 = ((p2[0] - p1[0]) * (py - p1[1]) - (p2[1] - p1[1]) * (px - p1[0])) / ar, a2 = ((p0[0] - p2[0]) * (py - p2[1]) - (p0[1] - p2[1]) * (px - p2[0])) / ar; if (a0 >= -e && a1 >= -e && a2 >= -e) g[yy * W + ss] = 1; } } }
        const inside = (s: number) => { const e = s + 0.7 * ds; if (e < 0.7 || e > L - 0.7) return false; const x = f.a[0] + t[0] * e - n[0] * 0.7, z = f.a[1] + t[1] * e - n[1] * 0.7; // 70 cm in, clear of every other face: truly inside
          return spec.faces.every((q: any, qi: number) => { if (qi === fi) return true; const dx = q.b[0] - q.a[0], dz = q.b[1] - q.a[1], u = Math.max(0, Math.min(1, ((x - q.a[0]) * dx + (z - q.a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - q.a[0] - dx * u, z - q.a[1] - dz * u) > 0.6; }); }; let miss = 0; const ex: string[] = []; const M = Math.ceil(0.08 / C); for (let yy = 1; yy < H - 1; yy++) for (let ss = M; ss < W - M; ss++) if (!g[yy * W + ss] && inside((ss + 0.5) * C)) { miss++; if (ex.length < 4 && miss % 397 === 1) ex.push(`s${((ss + 0.5) * C).toFixed(2)} y${((yy + 0.5) * C + bot).toFixed(2)}`); }
        if (miss > 0) out.push({ face: fi, dir: [ds, dy], m2: miss * C * C, at: ex });
      } });
  return out;
}
if (process.argv[1]?.endsWith('closed.ts')) for (const id of Object.keys(HERO_BUILDINGS)) if (!process.argv[2] || new RegExp(process.argv[2]).test(id)) for (const lod of [0, 1, 2] as const) {
  const g = gaps(id, lod); console.log(id, 'lod', lod, g.length ? 'open' : 'closed'); for (const q of g) console.log(`   face ${q.face} dir ${q.dir} ${q.m2.toFixed(4)} m2 ${q.at.join(' ')}`);
}
