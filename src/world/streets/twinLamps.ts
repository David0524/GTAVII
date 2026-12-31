/**
 * The three old cast-iron posts with two lamps left at Fifth Avenue, Broadway and 23rd Street in 1974 (docs/refs/streets.md, section 5).
 * PROVEN: the city's report of 1997 (LP-1961, posts 49, 50, 51) has them there; nearly all others were gone by the early 1970s and about 30 kept by agreement.
 * Shape from its figures 10, 26, 27, 28 and photographs of 2000 (the southwest post itself) and 2011: flared base, fluted lower shaft, collar and ladder rest,
 * thin upper shaft, a small fluted vase where post and arms meet, open scrolls with a rosette, a turned finial, bell lamps with a glass bowl.
 * The northeast one is older and mixed: a ball instead of the vase, shorter arms (3 ft 7 in between the lamps on drawing 3).
 * GUESSED: 7.9 m to the finial (measured against people in the photographs; drawing 3 has 24 ft), the exact spots, the bells' year, warm filament bulbs.
 */
import type { Kit } from '../exteriors/kit';

type V3 = [number, number, number];
/** `turn`: the arms' direction, 0 along x; `old`: the ball and the shorter arms */
export interface TwinLamp { id: string; x: number; z: number; turn: number; old?: boolean }
export const TWIN_LAMPS: TwinLamp[] = [
  { id: 'fifth_sw', x: -27.75, z: -16.7, turn: 0 },
  { id: 'triangle', x: -6.9, z: -47.6, turn: 0 },
  { id: 'broadway_ne', x: 28.9, z: -45.2, turn: 0, old: true },
];
const TOP = 7.9, ARM = 7.12, GLASS = 6.45, reach = (q: TwinLamp) => (q.old ? 0.62 : 0.86);
export const twinPosts = () => TWIN_LAMPS.map((q) => ({ x: q.x, z: q.z, r: 0.27, h: TOP }));
/** the two bulbs of each post, `up` above the sidewalk */
export const twinBulbs = () => TWIN_LAMPS.flatMap((q) => [-1, 1].map((s) => ({ x: q.x + Math.cos(q.turn) * s * reach(q), z: q.z - Math.sin(q.turn) * s * reach(q), up: GLASS })));

/** For drivers coming down Fifth: no left turn into W 23rd (asked for by sim; its two lights are never green together). A plate of 61 cm on two straps, the symbol of the federal manual of 1971: a black arrow under a red
 *  ring with its bar. GUESSED for this corner. `P(a, h)`: a to the driver's right, seen from the north; the drawing lies in steps of 3 mm before the plate */
function noLeftTurn(k: Kit, P0: (a: number, h: number) => V3, near: boolean) {
  const H = 2.62, E = 0.305, P = (a: number, h: number, up = 0): V3 => { const p = P0(a, H + h); return [p[0], p[1], p[2] - up]; }, N: V3 = [0, 0, -1];
  const flat = (pts: [number, number][], up: number) => k.poly('paint', pts.map(([a, h]) => P(a, h, up)), N, 1);
  k.col = [0.62, 0.62, 0.6]; const r = 0.035, c: [number, number][] = [[-E + r, -E], [E - r, -E], [E, -E + r], [E, E - r], [E - r, E], [-E + r, E], [-E, E - r], [-E, -E + r]]; flat(c, 0);
  k.col = [0.3, 0.3, 0.3]; k.poly('paint', [...c].reverse().map(([a, h]) => P(a, h, -0.002)), [0, 0, 1], 1); for (const h of [-0.2, 0.2]) k.bar('paint', P(-0.09, h, -0.012), P(0.09, h, -0.012), 0.022);
  k.col = [0.03, 0.03, 0.032]; // up, round to the left, a head
  flat([[0.075, -0.2], [0.135, -0.2], [0.135, 0.045], [0.075, 0.03]], 0.003); flat([[0.075, 0.03], [0.135, 0.045], [0.11, 0.09], [0.05, 0.1], [0.05, 0.04]], 0.003); flat([[-0.06, 0.04], [0.05, 0.04], [0.05, 0.1], [-0.06, 0.1]], 0.003); flat([[-0.06, -0.015], [-0.06, 0.155], [-0.18, 0.07]], 0.003);
  k.col = [0.42, 0.035, 0.03]; const n = near ? 36 : 10, at = (i: number, q: number): [number, number] => [Math.cos((i / n) * Math.PI * 2) * q, Math.sin((i / n) * Math.PI * 2) * q];
  for (let i = 0; i < n; i++) flat([at(i, 0.225), at(i, 0.275), at(i + 1, 0.275), at(i + 1, 0.225)], 0.006);
  const u = Math.SQRT1_2, L = 0.23, w = 0.024; flat([[-L * u - w * u, L * u - w * u], [L * u - w * u, -L * u - w * u], [L * u + w * u, -L * u + w * u], [-L * u + w * u, L * u + w * u]], 0.006);
}
/** in meters round (0, 0, 0) of the caller's frame, y from the sidewalk's height there */
export function twinLamp(k: Kit, q: TwinLamp, ground: (x: number, z: number) => number, near: boolean) {
  const y0 = ground(q.x, q.z), c = Math.cos(q.turn), s = Math.sin(q.turn), at = (a: number, h: number, d = 0): V3 => [q.x + c * a + s * d, y0 + h, q.z - s * a + c * d], UP: V3 = [0, 1, 0], R = reach(q);
  const turned = (a: number, prof: [number, number][], seg: number, m: 'paint' | 'globe' = 'paint') => { const y = Math.min(...prof.map((p) => p[1])); k.lathe(m, at(a, y), UP, prof.map(([r, h]): [number, number] => [r, h - y]), seg, [false, false]); };
  k.grime = 1; k.col = [0.036, 0.031, 0.026]; // eighty years of dark brown over black
  const n = near ? 16 : 7;
  // base: a plinth, a flared bell, a collar; the lower shaft fluted; a ring with the ladder rest; the thin upper shaft
  turned(0, [[0.275, -0.08], [0.275, 0.09], [0.25, 0.12], [0.255, 0.17], [0.235, 0.21], [0.205, 0.32], [0.182, 0.47], [0.162, 0.7], [0.147, 0.95], [0.165, 0.98], [0.168, 1.03], [0.14, 1.06], [0.13, 1.13], [0.09, 1.15]], n);
  if (near) k.skin('paint', (u, v) => { const a = -u * Math.PI * 2, r = (0.108 - 0.016 * v) * (1 + 0.055 * Math.cos(a * 12)); return at(Math.cos(a) * r, 1.12 + v * 3.24, Math.sin(a) * r); }, 48, 6);
  else turned(0, [[0.108, 1.12], [0.092, 4.32]], n);
  turned(0, [[0.04, 4.29], [0.105, 4.3], [0.125, 4.34], [0.13, 4.4], [0.1, 4.44], [0.118, 4.52], [0.122, 4.6], [0.08, 4.66], [0.07, 4.75], [0.066, 5.35], [0.086, 5.37], [0.086, 5.41], [0.064, 5.43], [0.058, 6.3], [0.078, 6.33], [0.078, 6.38], [0.056, 6.41], [0.052, ARM - 0.17]], near ? 14 : 6);
  k.bar('paint', at(-0.3, 4.56), at(0.3, 4.56), 0.034);
  // where post and arms meet, and the finial
  if (q.old) turned(0, [[0.05, ARM - 0.18], [0.1, ARM - 0.15], [0.158, ARM - 0.06], [0.17, ARM], [0.158, ARM + 0.06], [0.1, ARM + 0.15], [0.05, ARM + 0.18], [0.07, ARM + 0.24], [0.035, ARM + 0.28], [0.075, ARM + 0.42], [0.03, ARM + 0.56], [0, TOP]], n);
  else turned(0, [[0.052, ARM - 0.19], [0.09, ARM - 0.16], [0.085, ARM - 0.12], [0.118, ARM + 0.02], [0.122, ARM + 0.08], [0.07, ARM + 0.12], [0.058, ARM + 0.2], [0.085, ARM + 0.25], [0.05, ARM + 0.29], [0.062, ARM + 0.42], [0.036, ARM + 0.48], [0.05, ARM + 0.56], [0.054, ARM + 0.62], [0.028, ARM + 0.68], [0, TOP]], n);
  for (const e of [-1, 1]) {
    // the arm: a pipe with a spear tip, a block over the lamp
    const pipe = near ? 8 : 4; k.lathe('paint', at(0, ARM), [c * e, 0, -s * e], [[0.03, 0.06], [0.026, R + 0.05], [0.042, R + 0.08], [0.03, R + 0.12], [0.012, R + 0.2], [0, R + 0.24]], pipe, [false, false]);
    // the open scroll under it: out of the post, round a rosette, up to the arm, curling at both ends
    if (near) {
      const w = R / 0.86, P = (a: number, h: number) => at(e * a * w, h), rod = (pts: [number, number][]) => { // one smooth bent rod
        const m = pts.length - 1; k.skin('paint', (u, v) => { const w = Math.min(m, Math.max(0, v * m)), on = (f: number): [number, number] => { const g = Math.min(m, Math.max(0, f)), i = Math.min(m - 1, Math.floor(g)), h = g - i; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * h, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * h]; }, [x, y] = on(w), [ax, ay] = on(w - 1), [bx, by] = on(w + 1), l = Math.hypot(bx - ax, by - ay) || 1, g = u * Math.PI * 2 * e, o = Math.cos(g) * 0.0125, d = Math.sin(g) * 0.0125, q = P(x - ((by - ay) / l) * o, y + ((bx - ax) / l) * o); return [q[0] + s * d, q[1], q[2] + c * d]; }, 6, m); };
      const curl = (x: number, y: number, r0: number, r1: number, a0: number, a1: number, m: number): [number, number][] => Array.from({ length: m + 1 }, (_, i) => { const t = i / m, a = a0 + (a1 - a0) * t, r = r0 + (r1 - r0) * t; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; });
      const mid: [number, number] = [0.335, ARM - 0.225];
      rod([[0.06, ARM - 0.72], [0.085, ARM - 0.6], [0.14, ARM - 0.48], [0.17, ARM - 0.36], ...curl(...mid, 0.17, 0.165, Math.PI * 1.08, -Math.PI * 0.55, 18), ...curl(mid[0] - 0.01, mid[1] + 0.02, 0.15, 0.085, -Math.PI * 0.62, -Math.PI * 1.7, 10)]);
      rod(curl(0.13, ARM - 0.7, 0.07, 0.022, Math.PI, -Math.PI * 0.9, 9)); // the foot's curl
      rod([[0.49, ARM - 0.3], [0.53, ARM - 0.17], [0.6, ARM - 0.1], ...curl(0.63, ARM - 0.115, 0.055, 0.02, Math.PI * 0.6, -Math.PI * 1.3, 8)]);
      rod(curl(0.215, ARM - 0.45, 0.055, 0.02, Math.PI * 0.8, -Math.PI * 1.1, 8));
      for (const d of [-1, 1]) k.lathe('paint', P(...mid), [s * d, 0, c * d], [[0.062, 0], [0.066, 0.012], [0.045, 0.024], [0.03, 0.02], [0.018, 0.034], [0, 0.036]], 9, [false, false]);
    } else { k.bar('paint', at(e * 0.05, ARM - 0.7), at(e * R * 0.3, ARM - 0.35), 0.03); k.bar('paint', at(e * R * 0.3, ARM - 0.35), at(e * R * 0.62, ARM - 0.03), 0.03); }
    // the lamp: a bell of sheet metal, a ring with its latch, a glass bowl with a bulb in it
    k.col = [0.05, 0.047, 0.043]; turned(e * R, [[0.045, ARM + 0.05], [0.055, ARM + 0.02], [0.05, ARM - 0.05], [0.062, ARM - 0.09], [0.088, ARM - 0.125], [0.1, ARM - 0.2], [0.112, ARM - 0.32], [0.135, ARM - 0.41], [0.168, ARM - 0.475], [0.202, ARM - 0.5], [0.205, ARM - 0.535], [0.18, ARM - 0.55]].reverse() as [number, number][], near ? 20 : 7);
    k.col = [1, 0.8, 0.5]; k.lathe('globe', at(e * R, ARM - 0.54), [0, -1, 0], [[0.178, 0], [0.17, 0.06], [0.14, 0.12], [0.085, 0.165], [0, 0.185]], near ? 20 : 7, [false, false]);
    k.col = [0.036, 0.031, 0.026];
  }
  if (q.id === 'triangle') noLeftTurn(k, (a, h) => at(-a, h, -0.128), near);
  k.resetState();
}
