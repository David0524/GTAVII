/**
 * Duffy Square's island north of W 46th Street, past the map's modeled ground (REGION_CORE.minZ): scenery, 200 m from where anyone can walk, so few triangles.
 * SEEN by building research 2 and exteriors 8 in color photographs of 1973 to 1975: a raised island with a rounded nose, pale concrete planters in a row with
 * sides that lean out and a rim 0.8 m up and about 2 m across (research 2 measured one against a woman beside it), one with earth, the next with dark hedge, a low dark railing, a flagpole. Outline GUESSED from the map's
 * own streets: Broadway's middle as Fringe.ts leads it on, Seventh's curb where the mapped island ends. Statues and ticket booth are exteriors 8's.
 */
import type { Kit } from '../exteriors/kit';
import { broadwayNorth, DUFFY } from './northGround';

type P2 = [number, number]; type V3 = [number, number, number];
const EAST = -618, west = (z: number) => broadwayNorth(z) + 7.5;
/** what stands on it, from exteriors 8: x0, x1, z0, z1 */
export const STANDS: [number, number, number, number][] = [[-622.8, -620.2, -1890.8, -1888.2], [-628, -624, -1909.5, -1906.5], [-635.4, -624.4, -1928.4, -1922.1]];
/** the curb's line; the ground itself is the map's now (northGround.ts) */
export const ISLAND = DUFFY;
/** planters: middle, half length, half width at the foot; long side north to south; every other one has a hedge */
export const PLANTERS: { x: number; z: number; l: number; w: number; hedge: boolean }[] = [[-619.9, -1897], [-619.9, -1902.5], [-619.9, -1908], [-619.9, -1913.5], [-632.2, -1903], [-633.6, -1908.6], [-634.9, -1914.2], [-620.2, -1934], [-639.6, -1934]].map(([x, z], i) => ({ x, z, l: 1.9, w: 0.78, hedge: i % 2 === 0 }));

/** in world meters round (0, 0, 0); `ground` the sidewalk's height */
export function duffyIsland(k: Kit, ground: (x: number, z: number) => number) {
  const up = (p: P2, h = 0): V3 => [p[0], ground(p[0], p[1]) + h, p[1]]; k.grime = 1;
  for (const q of PLANTERS) {
    const y = ground(q.x, q.z), ring = (o: number, h: number): V3[] => [[q.x - q.w - o, y + h, q.z + q.l + o], [q.x + q.w + o, y + h, q.z + q.l + o], [q.x + q.w + o, y + h, q.z - q.l - o], [q.x - q.w - o, y + h, q.z - q.l - o]], foot = ring(0, 0), rim = ring(0.2, 0.72), lip = ring(0.2, 0.8), hole = ring(0.06, 0.8), N: V3[] = [[0, -0.18, 0.98], [0.98, -0.18, 0], [0, -0.18, -0.98], [-0.98, -0.18, 0]];
    k.col = [0.42, 0.41, 0.385]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; k.poly('roofkit', [foot[i], foot[j], rim[j], rim[i]], N[i], [0.7, 0.7, 1, 1]); k.poly('roofkit', [rim[i], rim[j], lip[j], lip[i]], [N[i][0], 0, N[i][2]], 1); k.poly('roofkit', [lip[i], lip[j], hole[j], hole[i]], [0, 1, 0], 1); }
    k.col = [0.06, 0.045, 0.032]; const e = ring(0.06, 0.71); k.poly('roofkit', e, [0, 1, 0], 1); if (!q.hedge) continue;
    // hedge: a clipped block, its top and sides uneven
    const g = 7, bump = (i: number, j: number) => 1 + 0.16 * Math.sin(i * 5.1 + j * 2.7 + q.z), side = (x: number, z: number, i: number): V3 => [q.x + x * bump(i, 0), y + 0.7, q.z + z]; k.col = [0.045, 0.072, 0.03];
    for (let i = 0; i < g; i++) { const z0 = -q.l + (2 * q.l * i) / g, z1 = -q.l + (2 * q.l * (i + 1)) / g, h0 = 0.5 * bump(i, 3), h1 = 0.5 * bump(i + 1, 3); for (const s of [-1, 1]) { const A = side(s * 0.62, z0, i), B = side(s * 0.62, z1, i + 1), T = (p: V3, h: number): V3 => [q.x + (p[0] - q.x) * 0.85, p[1] + h, p[2]], f: V3[] = [B, A, T(A, h0), T(B, h1)]; k.poly('roofkit', s > 0 ? f : f.reverse(), [s * 0.9, 0.43, 0], [0.6, 0.6, 1, 1]); if (s > 0) k.poly('roofkit', [T(side(-0.62, z1, i + 1), h1), T(B, h1), T(A, h0), T(side(-0.62, z0, i), h0)], [0, 1, 0], 1 + 0.2 * Math.sin(i * 3)); } }
    for (const [i, e] of [[0, -1], [g, 1]] as const) { const z = e * q.l, h = 0.5 * bump(i, 3), A = side(-0.62, z, i), B = side(0.62, z, i), T = (p: V3): V3 => [q.x + (p[0] - q.x) * 0.85, p[1] + h, p[2]], f: V3[] = [A, B, T(B), T(A)]; k.poly('roofkit', e > 0 ? f : f.reverse(), [0, 0, e], [0.6, 0.6, 1, 1]); } // its two ends
  }
  // small thin trees in the planters (SEEN by building research 2 in dated pictures): a trunk as thick as a wrist, tied to a stake, a loose crown one can look through. Height GUESSED, 3 to 3.8 m over the rim
  PLANTERS.forEach((q, i) => {
    const R = (n: number) => { const v = Math.sin(i * 37.7 + n * 12.99) * 43758.5; return v - Math.floor(v); }, y = ground(q.x, q.z) + 0.7, H = 3 + R(1) * 0.8, lean = (R(2) - 0.5) * 0.25, x = q.x + (R(3) - 0.5) * 0.4, z = q.z + (R(4) - 0.5) * 0.8, top = (f: number): V3 => [x + lean * f * f, y + H * f, z + lean * 0.6 * f];
    k.col = [0.1, 0.085, 0.065]; k.bar('roofkit', top(0), top(0.5), 0.06); k.bar('roofkit', top(0.5), top(0.95), 0.04); k.col = [0.2, 0.16, 0.1]; k.bar('roofkit', [x + 0.12, y, z], [x + 0.1, y + 1.5, z], 0.035);
    for (let b = 0; b < 6; b++) { const f = 0.45 + b * 0.08, a = b * 2.4 + i, l = 0.75 - b * 0.07, p = top(f), e: V3 = [p[0] + Math.cos(a) * l, p[1] + l * 0.75, p[2] + Math.sin(a) * l]; k.col = [0.1, 0.085, 0.065]; k.bar('roofkit', p, e, 0.022);
      for (let c = 0; c < 17; c++) { const g = b * 17 + c, t = 0.35 + R(g + 10) * 0.8, w = 0.05 + R(g + 170) * 0.055, m: V3 = [p[0] + (e[0] - p[0]) * t + (R(g + 330) - 0.5) * 0.45, p[1] + (e[1] - p[1]) * t + (R(g + 490) - 0.5) * 0.4, p[2] + (e[2] - p[2]) * t + (R(g + 650) - 0.5) * 0.45], h = R(g + 810) * 6.28, d = (R(g + 970) - 0.5) * 1.6, u: V3 = [Math.cos(h) * w, d * w * 0.5, Math.sin(h) * w], v: V3 = [-Math.sin(h) * w * 0.4, w, Math.cos(h) * w * 0.4], X: V3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], L = Math.hypot(...X), n: V3 = [X[0] / L, X[1] / L, X[2] / L], s = 0.7 + R(g + 1130) * 0.7;
        k.col = [0.06 * s, 0.1 * s, 0.032 * s]; const P: V3[] = [[m[0] - u[0], m[1] - u[1], m[2] - u[2]], [m[0] - v[0], m[1] - v[1], m[2] - v[2]], [m[0] + u[0], m[1] + u[1], m[2] + u[2]], [m[0] + v[0], m[1] + v[1], m[2] + v[2]]]; k.poly('roofkit', P, n, 1); k.poly('roofkit', [...P].reverse(), [-n[0], -n[1], -n[2]], 0.8); } }
  });
  // the low railing along both roadways, open at the nose and before the booth; a flagpole behind the chaplain
  k.col = [0.035, 0.036, 0.036]; for (const [x, z0, z1] of [[() => EAST - 0.75, -1894, -1918], [(z: number) => west(z) + 0.75, -1894, -1918]] as const) for (let z: number = z0; z > z1; z -= 2) { const a: P2 = [x(z), z], b: P2 = [x(z - 2), z - 2]; k.bar('paint', up(a), up(a, 0.62), 0.05); for (const h of [0.3, 0.6]) k.bar('paint', up(a, h), up(b, h), 0.035); }
  { const p: P2 = [-630.5, -1915], y = ground(...p); k.col = [0.42, 0.42, 0.4]; k.lathe('paint', [p[0], y, p[1]], [0, 1, 0], [[0.16, 0], [0.14, 0.4], [0.09, 0.5], [0.05, 13], [0.09, 13.05], [0, 13.2]], 8, [false, false]); }
  k.resetState();
}
