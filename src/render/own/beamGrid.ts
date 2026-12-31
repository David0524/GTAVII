/**
 * Headlights as data (docs/engine/STEP2.md): which beams reach which 4 m cell round the camera, and what a low beam gives a point. Pure; tests/beams.test.ts.
 * The buffer: BEAM_CELLS squared cells with four beam numbers each (-1 none), then three times four numbers a beam:
 *   lamps' middle x y z, distance to the car ahead (0 none) | direction x z (level, unit), lean a meter, half the distance between the lamps | half width of the car ahead, 0 0 0
 */
export interface Beam { x: number; y: number; z: number; /** level unit direction */ dx: number; dz: number; /** rise a meter, below 0: down */ lean: number; /** half the distance between the lamps */ half: number }
export const BEAM_CELL = 4, BEAM_CELLS = 56, BEAM_SLOTS = 4, BEAM_MOST = 96, BEAM_REACH = 55, BEAM_SIZE = (BEAM_CELLS * BEAM_CELLS + BEAM_MOST * 3) * 4;
/** One sealed beam lamp, dipped, new: candela at the brightest spot, about 2 degrees down. With two lamps 0.65 m high the road 10 m ahead gets about 19 lux, the upper end of the look critic's 5 to 20 */
export const LOW_BEAM_CD = 18000;
/** how much brighter asphalt looks toward the light than matt: it shines at a grazing angle (road lighting measures five times and more straight ahead; an estimate for a worn dry street) */
export const ROAD_SHINE = 3;
/** share of LOW_BEAM_CD toward (right, up) a meter ahead: wide and flat, a sharp upper edge, some stray light above it */
export function lowBeam(right: number, up: number): number { const across = Math.exp(-((right / 0.17) ** 2)), down = up + 0.035, v = down > 0 ? Math.exp(-((down / 0.022) ** 2)) : Math.exp(-((down / 0.06) ** 2)); return across * v + 0.02 * Math.exp(-((right / 0.35) ** 2)) * Math.exp(-((up / 0.25) ** 2)); }
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** lux of one beam's two lamps at a point with normal n, the way the shader does it */
export function beamLux(b: Beam, ahead: number, wide: number, p: readonly number[], n: readonly number[]): number {
  let sum = 0;
  for (const side of [-1, 1]) {
    const x = p[0] - b.x + b.dz * b.half * side, y = p[1] - b.y, z = p[2] - b.z - b.dx * b.half * side, f = x * b.dx + z * b.dz; if (f < 0.05) continue;
    const r = (-x * b.dz + z * b.dx) / f, d2 = x * x + y * y + z * z, d = Math.sqrt(d2), ndl = -(x * n[0] + y * n[1] + z * n[2]) / d; if (ndl <= 0) continue;
    const mid = r + (side * b.half) / Math.max(ahead, 0.1) /* where the ray crosses the plane of its rear */, hid = ahead > 0 ? smooth(ahead + 0.3, ahead + 1.5, f) * (1 - smooth((wide / ahead) * 0.85, (wide / ahead) * 1.15, Math.abs(mid))) : 0;
    sum += ((LOW_BEAM_CD * lowBeam(r, y / f - b.lean) * ndl) / Math.max(d2, 0.5)) * (1 - smooth(BEAM_REACH * 0.7, BEAM_REACH, d)) * (1 - hid);
  }
  return sum;
}
/** the nearest car straight ahead that takes the beam: meters from the lamps to its rear, 0 none */
export function carAhead(b: Beam, cars: readonly { x: number; z: number; long: number; wide: number }[]): { d: number; wide: number } { let d = 0, wide = 0; for (const c of cars) { const x = c.x - b.x, z = c.z - b.z, f = x * b.dx + z * b.dz - c.long / 2, r = Math.abs(-x * b.dz + z * b.dx); if (f > 0.3 && f < BEAM_REACH && r < c.wide / 2 + 0.3 && (!d || f < d)) { d = f; wide = c.wide / 2; } } return { d, wide }; }

/** how much of a beam passes the car ahead toward a point f ahead, r to the right: only to rank the beams of a cell */
const open = (a: { d: number; wide: number }, half: number, f: number, r: number) => { if (!a.d || f < a.d + 1.5) return 1; let s = 0; for (const side of [-1, 1]) s += 0.5 * smooth((a.wide / a.d) * 0.85, (a.wide / a.d) * 1.15, Math.abs((r - side * half) / f + (side * half) / a.d)); return Math.max(s, 0.01); };

/** fills `out` for a camera at (x, z); gives the grid's corner. Nearest beams first in `beams`: with more than BEAM_MOST the far ones are left out */
export function fillBeams(beams: readonly Beam[], ahead: readonly { d: number; wide: number }[], x: number, z: number, out: Float32Array): { ox: number; oz: number; used: number; crowded: number } {
  const C = BEAM_CELL, N = BEAM_CELLS, ox = (Math.floor(x / C) - N / 2) * C, oz = (Math.floor(z / C) - N / 2) * C, used = Math.min(beams.length, BEAM_MOST), power = new Float32Array(N * N * 4); let crowded = 0; out.fill(-1, 0, N * N * 4);
  for (let q = 0; q < used; q++) {
    const b = beams[q], o = (N * N + q * 3) * 4; out.set([b.x, b.y, b.z, ahead[q].d, b.dx, b.dz, b.lean, b.half, ahead[q].wide, 0, 0, 0], o);
    const side = BEAM_REACH * 0.5, xs = [b.x, b.x + b.dx * BEAM_REACH - b.dz * side, b.x + b.dx * BEAM_REACH + b.dz * side], zs = [b.z, b.z + b.dz * BEAM_REACH + b.dx * side, b.z + b.dz * BEAM_REACH - b.dx * side];
    const i0 = Math.max(0, Math.floor((Math.min(...xs) - ox) / C) - 1), i1 = Math.min(N - 1, Math.floor((Math.max(...xs) - ox) / C) + 1), j0 = Math.max(0, Math.floor((Math.min(...zs) - oz) / C) - 1), j1 = Math.min(N - 1, Math.floor((Math.max(...zs) - oz) / C) + 1);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const cx = ox + (i + 0.5) * C - b.x, cz = oz + (j + 0.5) * C - b.z, f = cx * b.dx + cz * b.dz + 2.9, r = Math.max(0, Math.abs(-cx * b.dz + cz * b.dx) - 2.9 - b.half); if (f <= 0) continue; // the cell's corner nearest to the beam's middle
      const s = (Math.exp(-((r / f / 0.17) ** 2)) + 0.02 * Math.exp(-((r / f / 0.35) ** 2))) / Math.max(f * f, 9) * open(ahead[q], b.half, cx * b.dx + cz * b.dz, -cx * b.dz + cz * b.dx); if (s * LOW_BEAM_CD < 0.05 || f > BEAM_REACH + 6) continue;
      const c = (j * N + i) * 4; let k = 3; if (out[c + 3] >= 0) { crowded++; if (power[c + 3] >= s) continue; } while (k > 0 && (out[c + k - 1] < 0 || power[c + k - 1] < s)) { out[c + k] = out[c + k - 1]; power[c + k] = power[c + k - 1]; k--; } out[c + k] = q; power[c + k] = s;
    }
  }
  return { ox, oz, used, crowded };
}
