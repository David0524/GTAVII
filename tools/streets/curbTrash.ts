/** Trash put out at the curb, whole map (streets owns it since 24 Dec; exteriors' pieces from src/world/exteriors/props.ts).
 *    npx tsx tools/streets/curbTrash.ts   ->  public/data/curbtrash.json  [type, x, z, yaw][]
 *  Rules kept from exteriors and sim: 0.55 m in from the curb, clear of furniture, poles, trees and stairs, nothing within 9 m of a crossing
 *  street, at least 1.5 m left to walk, nothing before a door. What lies there follows the house behind it: food shops and lofts throw out
 *  cartons and crates, tenements cans and bags. Run after furniture.ts. */
import fs from 'node:fs'; import { onWalk } from './onWalk'; import { GroundKind, readChunk, Style } from '../../src/shared/chunkFormat'; import { placeStreetLights } from '../../src/world/StreetLights'; import { SLICE_CLUTTER } from '../../src/world/exteriors/curbClutter'; import { stairClearance } from '../../src/world/exteriors/props';
const J = (f: string) => JSON.parse(fs.readFileSync(`public/data/${f}`, 'utf8')), world = J('world.json'), S = world.chunkSize as number, streets = (J('streets.json') as { n?: string; w: number; p: number[]; g?: number }[]).filter((s) => !s.g), furn = J('furniture.json'), parks = J('parks.json');
const G = 8, grid = new Map<string, { x: number; z: number; r: number }[]>(), put = (x: number, z: number, r: number) => { const k = `${Math.floor(x / G)},${Math.floor(z / G)}`; (grid.get(k) ?? grid.set(k, []).get(k)!).push({ x, z, r }); };
const free = (x: number, z: number, r: number) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const o of grid.get(`${Math.floor(x / G) + i},${Math.floor(z / G) + j}`) ?? []) if (Math.hypot(o.x - x, o.z - z) < o.r + r) return false; return true; };
for (const [t, x, z] of furn.items as [string, number, number][]) put(x, z, t === 'newsstand' ? 2.4 : t === 'hydrant' || t === 'busstop' ? 2.2 : 0.9); for (const [x, z] of [...furn.signals, ...furn.signs] as number[][]) put(x, z, 1.2); for (const l of placeStreetLights(streets as never)) put(l.x, l.z, 0.6); for (const [x, z] of parks.trees as number[][]) put(x, z, 1.0);
const segs = streets.flatMap((s) => { const o = []; for (let k = 2; k < s.p.length; k += 2) { const dx = s.p[k] - s.p[k - 2], dz = s.p[k + 1] - s.p[k - 1], L = Math.hypot(dx, dz) || 1; o.push({ ax: s.p[k - 2], az: s.p[k - 1], ux: dx / L, uz: dz / L, L, h: s.w / 2 }); } return o; }), SG = new Map<string, typeof segs>();
for (const s of segs) { const r = s.h + 16; for (let i = Math.floor((Math.min(s.ax, s.ax + s.ux * s.L) - r) / 40); i <= Math.floor((Math.max(s.ax, s.ax + s.ux * s.L) + r) / 40); i++) for (let j = Math.floor((Math.min(s.az, s.az + s.uz * s.L) - r) / 40); j <= Math.floor((Math.max(s.az, s.az + s.uz * s.L) + r) / 40); j++) { const k = `${i},${j}`; (SG.get(k) ?? SG.set(k, []).get(k)!).push(s); } }
/** distance inside the nearest roadway (+), and that street's direction; `not`: only streets that run another way */
const road = (x: number, z: number, not?: [number, number]): [number, number, number] => { let b: [number, number, number] = [-99, 1, 0]; for (const s of SG.get(`${Math.floor(x / 40)},${Math.floor(z / 40)}`) ?? []) { if (not && Math.abs(s.ux * not[0] + s.uz * not[1]) > 0.9) continue; const t = Math.min(s.L, Math.max(0, (x - s.ax) * s.ux + (z - s.az) * s.uz)), d = s.h - Math.hypot(x - s.ax - s.ux * t, z - s.az - s.uz * t); if (d > b[0]) b = [d, s.ux, s.uz]; } return b; };
const inRing = (x: number, z: number, r: ArrayLike<number>) => { let s = false; for (let i = 0, n = r.length / 2, j = n - 1; i < n; j = i++) { const a = r[2 * i + 1], b = r[2 * j + 1]; if (a > z !== b > z && x < ((r[2 * j] - r[2 * i]) * (z - a)) / (b - a) + r[2 * i]) s = !s; } return s; };
const FOOT: Record<string, number> = { trashcan: 0.29, bags: 0.42, cartons: 0.46, crates: 0.3, bundles: 0.2 }, out: [string, number, number, number][] = SLICE_CLUTTER.filter(([t, x, z]) => free(x, z, FOOT[t] * 0.5)); // exteriors' heaps round Madison Square come first and stay
const slice = out.map((q) => [q[1], q[2]]);
for (const c of world.chunks as { key: string; i: number; j: number }[]) {
  const d = readChunk(new Uint8Array(fs.readFileSync(`public/data/chunks/${c.key}.bin`)).buffer), ox = (c.i + 0.5) * S, oz = (c.j + 0.5) * S, slabs = d.ground.filter((g) => g.kind === GroundKind.Sidewalk);
  const walk = (x: number, z: number) => slabs.some((g) => inRing(x - ox, z - oz, g.rings[0]) && !g.rings.slice(1).some((r) => inRing(x - ox, z - oz, r))) && !d.buildings.some((b) => inRing(x - ox, z - oz, b.rings[0]));
  for (const b of d.buildings) {
    if (b.minHeight > 0 || b.style === Style.Civic) continue; const r = b.rings[0], n = r.length / 2; let area = 0; for (let k = 0; k < n; k++) { const j = (k + 1) % n; area += r[2 * k] * r[2 * j + 1] - r[2 * j] * r[2 * k + 1]; } const sg = area > 0 ? 1 : -1;
    for (let k = 0; k < n; k++) {
      const j = (k + 1) % n, x0 = r[2 * k] + ox, z0 = r[2 * k + 1] + oz, dx = r[2 * j] - r[2 * k], dz = r[2 * j + 1] - r[2 * k + 1], L = Math.hypot(dx, dz); if (L < 4) continue; const ux = dx / L, uz = dz / L, nx = sg * uz, nz = -sg * ux;
      let q = (Math.imul(b.id, 2654435761) ^ Math.imul(k + 1, 0x27d4eb2d)) >>> 0; const R = () => { q = (q + 0x6d2b79f5) >>> 0; let t = Math.imul(q ^ (q >>> 15), q | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      const loft = b.style === Style.CastIronLoft || b.style === Style.MasonryLoft, home = b.style === Style.Tenement, quiet = b.style === Style.SetbackTower || b.style === Style.Postwar || b.style === Style.PrewarOffice;
      const kinds = home ? ['trashcan', 'trashcan', 'bags', 'trashcan', 'bags', 'bundles'] : loft ? ['cartons', 'cartons', 'bundles', 'bags', 'crates', 'trashcan'] : ['trashcan', 'bags', 'cartons', 'bags', 'crates', 'bundles', 'cartons'];
      for (let s = 2 + R() * 6; s < L - 1.5; s += (quiet ? 24 : 9) + R() * (quiet ? 40 : 17)) {
        // out from the wall to the curb
        let w = 0; const wx = x0 + ux * s, wz = z0 + uz * s; for (let t = 1; t < 9; t += 0.1) if (road(wx + nx * t, wz + nz * t)[0] > 0) { w = t; break; } if (w < 2.9) { R(); continue; }
        const [, tx, tz] = road(wx + nx * w, wz + nz * w); if (Math.abs(tx * ux + tz * uz) < 0.85) continue;
        const count = 1 + Math.floor(R() * R() * 6.5); let at = 0;
        for (let i = 0; i < count; i++) {
          const t = kinds[Math.floor(R() * kinds.length)], f = FOOT[t], off = w - 0.32 - f + (R() - 0.7) * 0.12, a = R(), x = wx + ux * (at + f) + nx * off, z = wz + uz * (at + f) + nz * off; at += 2 * f + 0.06 + R() * 0.25;
          if (s + at > L + 1 || off - f < 1.5 || !walk(x, z) || road(x, z, [tx, tz])[0] > -9 || !free(x, z, f) || stairClearance(x, z) < 1.2 || slice.some((q) => Math.hypot(q[0] - x, q[1] - z) < 6)) continue;
          out.push([t, +x.toFixed(2), +z.toFixed(2), +(Math.atan2(nx, nz) + (a - 0.5) * (t === 'bags' || t === 'trashcan' ? 6 : 0.7)).toFixed(3)]);
        }
      }
    }
  }
}
// where sim saw people stuck behind it (24 Dec)
const AWAY = [[-276.99, -715.81], [-277.22, -716.74], [-277.72, -717.68], [-267.69, -694.36]], /* the Flatiron's picture is taken here (exteriors 1) */ OPEN = [[-28.8, -60], [-28.8, -74], [-31, -92], [-29.6, -88.2]], clear = out.filter((q) => onWalk(q[1], q[2]) && !OPEN.some(([x, z]) => Math.hypot(q[1] - x, q[2] - z) < 3.6) && !AWAY.some(([x, z]) => Math.hypot(q[1] - x, q[2] - z) < 0.3));
// two walls can share a stretch of curb: keep the first
const seen = new Map<string, [number, number, number][]>(), keep = clear.filter(([t, x, z]) => { const f = FOOT[t], a = Math.floor(x / 2), b = Math.floor(z / 2); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [p, q, g] of seen.get(`${a + i},${b + j}`) ?? []) if (Math.hypot(p - x, q - z) < f + g) return false; const k = `${a},${b}`; (seen.get(k) ?? seen.set(k, []).get(k)!).push([x, z, f]); return true; });
fs.writeFileSync('public/data/curbtrash.json', JSON.stringify(keep));
const n: Record<string, number> = {}; for (const q of keep) n[q[0]] = (n[q[0]] ?? 0) + 1; const near = keep.filter((q) => Math.hypot(q[1] + 20, q[2] + 40) < 100).length; console.log(`${keep.length} pieces (${out.length - keep.length} overlaps dropped), ${near} within 100 m of Fifth and 23rd`, n);
