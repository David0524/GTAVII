/**
 * Duffy Square's island north of W 46th Street, past the map's modeled ground (REGION_CORE.minZ): scenery, 200 m from where anyone can walk, so few triangles.
 * SEEN by building research 2 and exteriors 8 in color photographs of 1973 to 1975: a raised island with a rounded nose, pale concrete planters in a row with
 * sides that lean out and a rim 0.8 m up and about 2 m across (research 2 measured one against a woman beside it), one with earth, the next with dark hedge, a low dark railing, a flagpole. Outline GUESSED from the map's
 * own streets: Broadway's middle as Fringe.ts leads it on, Seventh's curb where the mapped island ends. Statues and ticket booth are exteriors 8's.
 */
import type { Kit } from '../exteriors/kit';

type P2 = [number, number]; type V3 = [number, number, number];
const EAST = -618, SOUTH = -1883, NORTH = -1944, west = (z: number) => -632 + (z + 1865) * 0.24 + 6.7;
/** what stands on it, from exteriors 8: x0, x1, z0, z1 */
export const STANDS: [number, number, number, number][] = [[-622.8, -620.2, -1890.8, -1888.2], [-628, -624, -1909.5, -1906.5], [-635.4, -624.4, -1928.4, -1922.1]];
/** the curb's line, round nose to the south */
export const ISLAND: P2[] = (() => {
  const w = west(SOUTH - 6), r = (EAST - w) / 2, c: P2 = [(EAST + w) / 2, SOUTH - r], nose: P2[] = Array.from({ length: 11 }, (_, i) => { const a = (Math.PI * i) / 10; return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]; });
  return [[EAST, NORTH], ...nose, [west(NORTH), NORTH]];
})();
/** planters: middle, half length, half width at the foot; long side north to south; every other one has a hedge */
export const PLANTERS: { x: number; z: number; l: number; w: number; hedge: boolean }[] = [[-619.9, -1897], [-619.9, -1902.5], [-619.9, -1908], [-619.9, -1913.5], [-632.2, -1903], [-633.6, -1908.6], [-634.9, -1914.2], [-620.2, -1934], [-639.6, -1934]].map(([x, z], i) => ({ x, z, l: 1.9, w: 0.78, hedge: i % 2 === 0 }));

/** in world meters round (0, 0, 0); `ground` the sidewalk's height */
export function duffyIsland(k: Kit, ground: (x: number, z: number) => number) {
  const n = ISLAND.length, up = (p: P2, h = 0): V3 => [p[0], ground(p[0], p[1]) + h, p[1]]; k.grime = 1;
  const cx = ISLAND.reduce((s, p) => s + p[0], 0) / n, cz = ISLAND.reduce((s, p) => s + p[1], 0) / n, inner = ISLAND.map(([x, z]): P2 => { const l = Math.hypot(x - cx, z - cz); return [x + ((cx - x) / l) * 0.17, z + ((cz - z) / l) * 0.17]; });
  // flags in strips across, so that a long flat sheet follows the ground and is not one tone; granite curb round it
  const cut = (z: number): [number, number] => { let a = Infinity, b = -Infinity; for (let i = 0; i < n; i++) { const [x0, z0] = inner[i], [x1, z1] = inner[(i + 1) % n]; if ((z0 - z) * (z1 - z) <= 0 && z0 !== z1) { const x = x0 + ((x1 - x0) * (z - z0)) / (z1 - z0); a = Math.min(a, x); b = Math.max(b, x); } } return [a, b]; };
  const zs = inner.map((p) => p[1]), lo = Math.min(...zs) + 0.001, hi = Math.max(...zs) - 0.001, m = 40;
  for (let i = 0; i < m; i++) { const z0 = lo + ((hi - lo) * i) / m, z1 = lo + ((hi - lo) * (i + 1)) / m, [a0, b0] = cut(z0), [a1, b1] = cut(z1), v = 0.9 + ((i * 37) % 11) * 0.018; k.col = [0.3 * v, 0.295 * v, 0.284 * v]; k.poly('roofkit', [up([a1, z1]), up([b1, z1]), up([b0, z0]), up([a0, z0])], [0, 1, 0], 1); }
  for (let i = 0; i < n; i++) { const a = ISLAND[i], b = ISLAND[(i + 1) % n], c = inner[i], d = inner[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, N: V3 = [-(b[1] - a[1]) / l, 0, (b[0] - a[0]) / l], s = N[0] * (a[0] - cx) + N[2] * (a[1] - cz) > 0 ? 1 : -1, out: V3 = [N[0] * s, 0, N[2] * s];
    k.col = [0.33, 0.325, 0.31]; const top: V3[] = [up(a, 0.004), up(b, 0.004), up(d, 0.004), up(c, 0.004)], face: V3[] = [up(a, -0.2), up(b, -0.2), up(b, 0.004), up(a, 0.004)]; k.poly('roofkit', s > 0 ? top : top.reverse(), [0, 1, 0], 1); k.poly('roofkit', s > 0 ? face : face.reverse(), out, 0.8); }
  for (const q of PLANTERS) {
    const y = ground(q.x, q.z), ring = (o: number, h: number): V3[] => [[q.x - q.w - o, y + h, q.z + q.l + o], [q.x + q.w + o, y + h, q.z + q.l + o], [q.x + q.w + o, y + h, q.z - q.l - o], [q.x - q.w - o, y + h, q.z - q.l - o]], foot = ring(0, 0), rim = ring(0.2, 0.72), lip = ring(0.2, 0.8), hole = ring(0.06, 0.8), N: V3[] = [[0, -0.18, 0.98], [0.98, -0.18, 0], [0, -0.18, -0.98], [-0.98, -0.18, 0]];
    k.col = [0.42, 0.41, 0.385]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; k.poly('roofkit', [foot[i], foot[j], rim[j], rim[i]], N[i], [0.7, 0.7, 1, 1]); k.poly('roofkit', [rim[i], rim[j], lip[j], lip[i]], [N[i][0], 0, N[i][2]], 1); k.poly('roofkit', [lip[i], lip[j], hole[j], hole[i]], [0, 1, 0], 1); }
    k.col = [0.06, 0.045, 0.032]; const e = ring(0.06, 0.71); k.poly('roofkit', e, [0, 1, 0], 1); if (!q.hedge) continue;
    // hedge: a clipped block, its top and sides uneven
    const g = 7, bump = (i: number, j: number) => 1 + 0.16 * Math.sin(i * 5.1 + j * 2.7 + q.z), side = (x: number, z: number, i: number): V3 => [q.x + x * bump(i, 0), y + 0.7, q.z + z]; k.col = [0.045, 0.072, 0.03];
    for (let i = 0; i < g; i++) { const z0 = -q.l + (2 * q.l * i) / g, z1 = -q.l + (2 * q.l * (i + 1)) / g, h0 = 0.5 * bump(i, 3), h1 = 0.5 * bump(i + 1, 3); for (const s of [-1, 1]) { const A = side(s * 0.62, z0, i), B = side(s * 0.62, z1, i + 1), T = (p: V3, h: number): V3 => [q.x + (p[0] - q.x) * 0.85, p[1] + h, p[2]], f: V3[] = [B, A, T(A, h0), T(B, h1)]; k.poly('roofkit', s > 0 ? f : f.reverse(), [s * 0.9, 0.43, 0], [0.6, 0.6, 1, 1]); if (s > 0) k.poly('roofkit', [T(side(-0.62, z1, i + 1), h1), T(B, h1), T(A, h0), T(side(-0.62, z0, i), h0)], [0, 1, 0], 1 + 0.2 * Math.sin(i * 3)); } }
  }
  // the low railing along both roadways, open at the nose and before the booth; a flagpole behind the chaplain
  k.col = [0.035, 0.036, 0.036]; for (const [x, z0, z1] of [[() => EAST - 0.75, -1894, -1918], [(z: number) => west(z) + 0.75, -1894, -1918]] as const) for (let z: number = z0; z > z1; z -= 2) { const a: P2 = [x(z), z], b: P2 = [x(z - 2), z - 2]; k.bar('paint', up(a), up(a, 0.62), 0.05); for (const h of [0.3, 0.6]) k.bar('paint', up(a, h), up(b, h), 0.035); }
  { const p: P2 = [-630.5, -1915], y = ground(...p); k.col = [0.42, 0.42, 0.4]; k.lathe('paint', [p[0], y, p[1]], [0, 1, 0], [[0.16, 0], [0.14, 0.4], [0.09, 0.5], [0.05, 13], [0.09, 13.05], [0, 13.2]], 8, [false, false]); }
  k.resetState();
}
