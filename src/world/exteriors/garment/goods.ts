/**
 * What moves on W 37th besides the cloth cart (cart.ts): the dress rack a pushboy steers down the roadway, a hand truck with its cartons, and
 * cartons waiting on the sidewalk by a freight door. After the National Archives photographs of the district in docs/refs/exteriors.md. One mesh
 * each in the plain vertex-colored material ('roofkit'), to be drawn as instances. Local space as in cart.ts: origin on the ground in the middle,
 * +z the way it is pushed or pulled, y up, metres.
 */
import { Kit, frame, type Arrays } from '../kit';

type V3 = [number, number, number];
const M = 'roofkit' as const, STEEL: V3 = [0.16, 0.16, 0.155], RUBBER: V3 = [0.03, 0.03, 0.03], KRAFT: V3[] = [[0.36, 0.25, 0.14], [0.31, 0.21, 0.12], [0.4, 0.29, 0.17]];
/** one season's colors: a rack carries one or two styles, never a rainbow */
const DRESS: V3[] = [[0.34, 0.06, 0.06], [0.45, 0.36, 0.2], [0.07, 0.12, 0.24], [0.14, 0.24, 0.15], [0.46, 0.2, 0.08], [0.4, 0.38, 0.33], [0.22, 0.09, 0.19], [0.05, 0.05, 0.055], [0.42, 0.26, 0.26], [0.18, 0.29, 0.33]];
export const RACK = { length: 1.5, width: 0.6, height: 1.72 }, HAND_TRUCK = { length: 0.64, width: 0.56, height: 1.42 };
const start = () => { const k = new Kit(); k.f = frame(0, 0, 0, 1, 0, 0, 1); k.resetState(); return k; };
const random = (v: number) => (i: number) => { const q = Math.sin((v + 1) * 12.9898 + i * 78.233) * 43758.5453; return q - Math.floor(q); };
function wheel(k: Kit, x: number, z: number, r: number, w: number, lod: 0 | 1) { k.col = RUBBER; k.grime = 0.9; if (lod) k.box(M, x - w / 2, x + w / 2, 0, r * 2, z - r * 0.9, z + r * 0.9, ['top']); else k.lathe(M, [x - w / 2, r, z], [1, 0, 0], [[r, 0], [r, w]], 12, [true, true]); }

/** a pipe rack on casters, full of dresses on hangers, some under clear bags. `variant` changes the load */
export function buildDressRack(lod: 0 | 1, variant = 0): Arrays {
  const k = start(), rnd = random(variant), W = RACK.width / 2, L = RACK.length / 2, base = 0.17, rail = 1.66, bar = (a: V3, b: V3, t: number) => { k.col = STEEL; k.grime = 0.9; k.bar(M, a, b, t); };
  for (const z of [-L + 0.03, L - 0.03]) { bar([-W, base, z], [W, base, z], 0.035); bar([0, base, z], [0, rail, z], 0.035); for (const x of [-W + 0.03, W - 0.03]) wheel(k, x, z, 0.06, 0.03, lod); }
  bar([0, base, -L + 0.03], [0, base, L - 0.03], 0.035); bar([0, rail, -L], [0, rail, L], 0.035);
  const step = lod ? 0.115 : 0.072, n = Math.floor((2 * L - 0.2) / step), one = Math.floor(rnd(1) * DRESS.length), two = Math.floor(rnd(2) * DRESS.length), turn = 0.25 + rnd(3) * 0.6;
  for (let i = 0; i < n; i++) {
    if (rnd(i + 20) < 0.06) continue; // a hanger already gone
    const z = -L + 0.1 + (i + 0.5) * step + (rnd(i + 40) - 0.5) * 0.02, second = i / n > turn, c = DRESS[second ? two : one], v = 0.72 + rnd(i + 60) * 0.42, len = (second ? 1.0 : 1.18) + (rnd(i + 80) - 0.5) * 0.08, y1 = rail - 0.07, y0 = Math.max(0.24, y1 - len), lean = (rnd(i + 100) - 0.5) * 0.05, t = step * 0.36, sh = 0.2, hem = 0.23 + rnd(i + 120) * 0.05;
    k.col = [c[0] * v, c[1] * v, c[2] * v]; k.grime = 0.95;
    // shoulders, waist, hem: a flat coat of cloth with a little thickness at the edges
    const P: [number, number][] = [[-hem, y0], [hem, y0], [0.17, y0 + (y1 - y0) * 0.6], [sh, y1 - 0.06], [0.04, y1], [-0.04, y1], [-sh, y1 - 0.06], [-0.17, y0 + (y1 - y0) * 0.6]], at = (p: [number, number], d: number): V3 => [p[0], p[1], z + d + lean * ((y1 - p[1]) / len)];
    for (const Q of [[P[0], P[1], P[2], P[7]], [P[7], P[2], P[3], P[4], P[5], P[6]]]) { k.poly(M, Q.map((p) => at(p, t)), [0, 0, 1], 0.95); k.poly(M, [...Q].reverse().map((p) => at(p, -t)), [0, 0, -1], 0.75); } // (skirt and bodice: the waist is no corner of a fan)
    for (const [a, b, s] of [[P[1], P[2], 1], [P[2], P[3], 1], [P[6], P[7], -1], [P[7], P[0], -1]] as [[number, number], [number, number], number][]) k.poly(M, [at(a, t), at(a, -t), at(b, -t), at(b, t)], [s, 0, 0], 0.8);
    if (lod === 0) { k.col = STEEL; k.box(M, -0.006, 0.006, y1 - 0.01, rail + 0.015, z - 0.004, z + 0.004, ['top', 'bottom']); }
  }
  return k.finish()[M]!;
}
function carton(k: Kit, x: number, y: number, z: number, w: number, h: number, l: number, i: number, lod: 0 | 1) {
  const c = KRAFT[i % 3]; k.col = c; k.grime = 0.9; k.box(M, x - w / 2, x + w / 2, y, y + h, z - l / 2, z + l / 2, y > 0.3 ? [] : ['bottom'], 0.95, 0.75);
  if (lod === 0) { k.col = [c[0] * 1.35, c[1] * 1.3, c[2] * 1.15]; k.box(M, x - 0.03, x + 0.03, y + h * 0.72, y + h + 0.003, z - l / 2 - 0.003, z + l / 2 + 0.003, ['bottom', 'left', 'right']); k.col = [0.09, 0.08, 0.075]; k.wall(M, x - w * 0.3, x + w * 0.12, y + h * 0.3, y + h * 0.42, z + l / 2 + 0.004); } // paper tape over the lid, a stenciled lot number
}
/** a two-wheeled hand truck tipped upright, two to four cartons on its nose. `loaded` false: empty, on its way back */
export function buildHandTruck(lod: 0 | 1, variant = 0, loaded = true): Arrays {
  const k = start(), rnd = random(variant + 7), W = 0.2, back = -0.08, bar = (a: V3, b: V3, t: number) => { k.col = [0.2, 0.045, 0.035]; k.grime = 0.85; k.bar(M, a, b, t); };
  for (const x of [-W, W]) { bar([x, 0.06, back], [x, 1.22, back], 0.034); bar([x, 1.22, back], [x, 1.4, back - 0.1], 0.03); wheel(k, x * 1.15, back - 0.1, 0.125, 0.05, lod); }
  for (const y of [0.12, 0.48, 0.84, 1.2]) bar([-W, y, back], [W, y, back], 0.028);
  k.col = [0.17, 0.165, 0.16]; k.box(M, -0.23, 0.23, 0.02, 0.035, back, back + 0.24, [], 0.8, 0.8);
  if (loaded) { let y = 0.036; const n = 2 + Math.floor(rnd(1) * 3); for (let i = 0; i < n; i++) { const w = 0.42 + rnd(i + 5) * 0.12, h = 0.24 + rnd(i + 9) * 0.12, l = 0.32 + rnd(i + 13) * 0.05; carton(k, (rnd(i + 17) - 0.5) * 0.04, y, back + 0.03 + l / 2, w, h, l, i + variant, lod); y += h + 0.002; } }
  return k.finish()[M]!;
}
/** cartons set down by the freight door */
export function buildCartons(lod: 0 | 1, variant = 0): Arrays {
  const k = start(), rnd = random(variant + 31);
  [[-0.32, 0], [0.3, 0.06], [-0.3, 1], [0.95, -0.05]].slice(0, 2 + (variant % 3)).forEach(([x, z], i) => { const up = i === 2; carton(k, x + (rnd(i) - 0.5) * 0.08, up ? 0.402 : 0, up ? 0.02 : z, 0.52 + rnd(i + 3) * 0.06, up ? 0.3 : 0.4, 0.42 + rnd(i + 6) * 0.06, i + variant, lod); });
  return k.finish()[M]!;
}
