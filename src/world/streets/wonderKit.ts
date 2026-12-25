/**
 * Small props for narrative's street scenes (narrative/WONDERS.md). Nothing here is placed by itself: whoever runs a scene builds the piece it needs
 * (WONDER_BUILDERS[name](kit, step)) and takes it away again. Same vertex colors and materials as the rest of the street, so no new draw kind.
 *   crackedpot   1   a clay pot split down one side, a shard on the step, geraniums still in bloom
 *   dominoes    25   a soda crate on end, a board on it, a game half played; four boxes to sit on around it, at 0.62 m
 *   iceblock    27   half a 300-pound cake of ice on a wet burlap sack: clear at the edges, white in the heart. 0.55 x 0.28 m, 0.62 m high
 *   hydrantopen 21   the hydrant with its front cap hanging (the street's own hydrant hides while this one stands there)
 * The tied bundle of scene 5 is `bundles` (exteriors/props.ts).
 */
import type { Kit } from '../exteriors/kit'; import { bundles, hydrant } from '../exteriors/props';
import { heads, pot, spray } from './flowerKit';
type V3 = [number, number, number]; type Lod = 0 | 1 | 2;
const rnd = (seed: number, i: number) => { const s = Math.sin((seed + 1) * 12.9 + i * 78.2) * 43758.5; return s - Math.floor(s); };

export function crackedpot(k: Kit, lod: Lod) {
  const g0 = k.grime, h = 0.19, r = 0.115; pot(k, 0, 0, 0, r, h, lod, 3); if (lod === 2) { k.col = [0.13, 0.2, 0.08]; k.lathe('paint', [0, h, 0], [0, 1, 0], [[0.1, 0], [0.15, 0.1], [0, 0.2]], 6, [false, false]); k.col = null; k.grime = g0; return; }
  k.col = [0.045, 0.032, 0.024]; k.lathe('paint', [0, h - 0.018, 0], [0, 1, 0], [[r * 0.92, 0], [0, 0.012]], 14, [false, false]);
  // the crack: a dark line from the rim down, wandering, open at the top where a piece is out; soil shows in it
  const at = (a: number, y: number, o = 0.0035): V3 => { const v = y / h, R = (v < 0.76 ? r * (0.68 + (0.25 * v) / 0.76) : r * 1.05) + o; return [Math.sin(a) * R, y, Math.cos(a) * R]; }, line: [number, number, number][] = [[0.35, h, 0.17], [0.3, h * 0.78, 0.1], [0.42, h * 0.74, 0.07], [0.33, h * 0.52, 0.045], [0.47, h * 0.3, 0.03], [0.4, h * 0.08, 0.01]];
  k.col = [0.035, 0.022, 0.016]; for (let i = 0; i + 1 < line.length; i++) { const [a, y, w] = line[i], [b, z, u] = line[i + 1]; k.poly('paint', [at(b - u, z), at(b + u, z), at(a + w, y), at(a - w, y)], [Math.sin(a), 0, Math.cos(a)], 1); }
  k.col = [0.4, 0.19, 0.115]; const S: V3[] = [[0.13, 0.012, 0.12], [0.175, 0.006, 0.135], [0.165, 0.02, 0.085]]; k.poly('paint', S, [0, 1, 0], 1); k.poly('paint', [S[0], [0.13, 0, 0.12], [0.175, 0, 0.135], S[1]], [0, 0, 1], 0.8);
  k.col = [0.05, 0.036, 0.027]; for (let i = 0; i < (lod === 0 ? 16 : 5); i++) { const x = 0.07 + rnd(5, i) * 0.12, z = 0.09 + rnd(6, i) * 0.09, c = 0.004 + rnd(7, i) * 0.008; k.lathe('roofkit', [x, 0, z], [0, 1, 0], [[c, 0], [c * 0.7, c * 0.45], [0, c * 0.6]], 5, [false, false]); } // spilled soil
  k.col = null; for (let i = 0; i < (lod === 0 ? 13 : 8); i++) spray(k, [0, h - 0.02, 0], 0.17 + rnd(8, i) * 0.09, i * 2.4, 0.15 + rnd(9, i) * 0.75, 0.5, 0.55);
  heads(k, 0, h + 0.09, 0, 0.1, 0.1, 0, lod === 0 ? 17 : 11, lod, 4); k.col = null; k.grime = g0;
}

/** where the seats stand and which way the sitters face, for the scene's people: x, z, yaw (0 = +z) */
export const DOMINO_SEATS: [number, number, number][] = [[0, 0.62, Math.PI], [0, -0.62, 0], [0.66, 0, -Math.PI / 2], [-0.66, 0, Math.PI / 2]];
function sodaCrate(k: Kit, x: number, z: number, turn: number, w: number, d: number, h: number, col: V3, lod: Lod) {
  const F = k.f, c = Math.cos(turn), s = Math.sin(turn); k.f = { ...F, ox: F.ox + F.tx * x + F.nx * z, oz: F.oz + F.tz * x + F.nz * z, tx: F.tx * c + F.nx * s, tz: F.tz * c + F.nz * s, nx: F.nx * c - F.tx * s, nz: F.nz * c - F.tz * s };
  k.col = col; if (lod === 2) k.box('roofkit', -w, w, 0, h, -d, d, ['bottom'], 1, 0.7); else {
    k.col = [0.04, 0.03, 0.02]; k.box('roofkit', -w + 0.012, w - 0.012, 0.01, h - 0.004, -d + 0.012, d - 0.012, ['bottom'], 1, 0.7);
    const n = h > 0.45 ? 4 : 3, g = 0.014, b = (h - g * (n - 1)) / n; for (let i = 0; i < n; i++) { const v = 0.86 + rnd(x * 9 + z * 5, i) * 0.26; k.col = [col[0] * v, col[1] * v, col[2] * v]; const y = i * (b + g); for (const q of [-1, 1]) { k.box('roofkit', -w, w, y, y + b, q * d - 0.007, q * d + 0.007, []); k.box('roofkit', q * w - 0.007, q * w + 0.007, y, y + b, -d, d, []); } }
    k.col = [0.3, 0.28, 0.24]; if (lod === 0) for (const q of [-1, 1]) for (const y of [0.03, h - 0.045]) k.box('paint', -w - 0.009, w + 0.009, y, y + 0.014, q * d - 0.0095, q * d + 0.0095, []); // wire bands
    k.col = [col[0] * 1.08, col[1] * 1.05, col[2]]; for (let i = 0; i < 4; i++) { const a = -w + (i * 2 * w) / 4; k.box('roofkit', a + 0.004, a + w / 2 - 0.004, h - 0.012, h, -d, d, ['bottom']); } }
  k.f = F; k.col = null;
}
export function dominoes(k: Kit, lod: Lod) {
  const g0 = k.grime; k.grime = 0.95; sodaCrate(k, 0, 0, 0.12, 0.17, 0.23, 0.58, [0.3, 0.2, 0.1], lod);
  const WOOD: V3[] = [[0.26, 0.18, 0.1], [0.1, 0.16, 0.22], [0.34, 0.24, 0.13], [0.27, 0.07, 0.05]]; DOMINO_SEATS.forEach(([x, z, yaw], i) => sodaCrate(k, x, z, yaw + (rnd(i, 3) - 0.5) * 0.3, 0.21, 0.15, 0.4, WOOD[i], lod));
  const T = 0.6; k.col = [0.24, 0.16, 0.095]; k.grime = 0.9; k.box('roofkit', -0.34, 0.34, 0.58, T, -0.34, 0.34, []);
  if (lod < 2) {
    k.col = [0.16, 0.105, 0.065]; for (const [x, z, r] of [[0.02, -0.03, 0.27], [-0.05, 0.04, 0.18]]) k.lathe('roofkit', [x, T + 0.0005, z], [0, 1, 0], [[r, 0], [0, 0.0004]], 16, [false, false]); // elbows and forty years of palms
    // a tile: x, z, its turn, its two numbers; bone face, black back, pips on the near step
    const PIP: [number, number][][] = [[], [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, 1], [-1, 1], [1, -1]], [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, -1], [0, 1]]];
    const tile = (x: number, z: number, turn: number, a: number, b: number, up = true, y = T) => { const c = Math.cos(turn), s = Math.sin(turn), P = (u: number, v: number, h: number): V3 => [x + u * c - v * s, y + h, z + u * s + v * c], w = 0.0125, l = 0.025, t = 0.009, quad = (u0: number, u1: number, v0: number, v1: number, h: number) => k.poly('roofkit', [P(u0, v1, h), P(u1, v1, h), P(u1, v0, h), P(u0, v0, h)], [0, 1, 0], 1);
      k.col = up ? [0.62, 0.59, 0.5] : [0.03, 0.03, 0.032]; quad(-w, w, -l, l, t); k.col = up ? [0.42, 0.4, 0.34] : [0.5, 0.48, 0.4]; for (const [u0, v0, u1, v1] of [[-w, l, w, l], [w, l, w, -l], [w, -l, -w, -l], [-w, -l, -w, l]]) { const n: V3 = [(v0 + v1) * -0 + ((u0 + u1) * c - (v0 + v1) * s), 0, (u0 + u1) * s + (v0 + v1) * c], q = Math.hypot(n[0], n[2]) || 1; k.poly('roofkit', [P(u0, v0, 0), P(u1, v1, 0), P(u1, v1, t), P(u0, v0, t)], [n[0] / q, 0, n[2] / q], 0.9); }
      if (up && lod === 0) { k.col = [0.03, 0.03, 0.03]; quad(-w * 0.85, w * 0.85, -0.0006, 0.0006, t + 0.0006); for (const [num, m] of [[a, -1], [b, 1]]) for (const [px, pz] of PIP[num]) { const u = px * 0.0068, v = m * 0.0125 + pz * 0.0068; quad(u - 0.0019, u + 0.0019, v - 0.0019, v + 0.0019, t + 0.0006); } } };
    // the line so far: ends match, doubles lie across, it turns at the board's edge; a drawing pile face down; a hand of tiles before each player
    const L = 0.0515, run: [number, number][] = [[6, 6], [6, 3], [3, 3], [3, 1], [1, 5], [5, 5], [5, 2], [2, 4], [4, 0]]; let x = -0.17; for (const [a, b] of run.slice(0, 7)) { const dbl = a === b, step = dbl ? 0.0258 : L; tile(x + step / 2, 0.02 + (rnd(a, b) - 0.5) * 0.003, dbl ? 0 : -Math.PI / 2 + (rnd(b, a) - 0.5) * 0.05, a, b); x += step; } tile(x - 0.0135, 0.02 + 0.0525, 0.03, 2, 4); tile(x - 0.012, 0.02 + 0.104, -0.02, 4, 0);
    for (let i = 0; i < 7; i++) tile(-0.12 + (i % 4) * 0.032 + rnd(1, i) * 0.012, -0.1 - Math.floor(i / 4) * 0.056, (rnd(2, i) - 0.5) * 0.9, 0, 0, false);
    for (const [cx, cz, turn] of [[0, 0.28, 0], [0, -0.28, 0], [0.28, 0, Math.PI / 2], [-0.28, 0, Math.PI / 2]]) for (let i = 0; i < 4; i++) { const o = (i - 1.5) * 0.028; tile(cx + o * Math.cos(turn), cz + o * Math.sin(turn), turn, 0, 0, false); }
    k.col = [0.5, 0.48, 0.42]; k.lathe('roofkit', [0.22, T, -0.22], [0, 1, 0], [[0.027, 0], [0.037, 0.085], [0.034, 0.085], [0.03, 0.05], [0, 0.05]], lod === 0 ? 14 : 8, [false, false]); // somebody's coffee
  }
  k.grime = g0; k.col = null;
}

export function iceblock(k: Kit, lod: Lod) {
  const g0 = k.grime; k.grime = 1; const W = 0.275, D = 0.14, H = 0.62;
  k.col = [0.17, 0.125, 0.075]; const n = lod === 0 ? 22 : 10; k.skin('roofkit', (u, v) => { const a = -u * Math.PI * 2, q = 1 / Math.max(Math.abs(Math.cos(a)) / 1, Math.abs(Math.sin(a)) / 1) ** 0.8, r = v * q * (1 + 0.07 * Math.sin(a * 5 + 1) + 0.04 * Math.sin(a * 11)); return [Math.cos(a) * r * (W + 0.09), 0.012 * (1 - v ** 6) + 0.006 * Math.sin(a * 9) ** 2 * v, Math.sin(a) * r * (D + 0.08)]; }, n, lod === 0 ? 5 : 3);
  if (lod === 2) { k.col = [0.6, 0.66, 0.68]; k.box('bag', -W, W, 0.01, H, -D, D, ['bottom']); k.col = null; k.grime = g0; return; }
  // each face a grid: melted round at the edges, dark and clear there, milky toward the heart, with fine white feathering
  const N = lod === 0 ? 14 : 6, face = (P: (u: number, v: number) => V3, out: V3) => { const b = k.buf('bag'), v0 = b.vc;
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const u = (i / N) * 2 - 1, v = (j / N) * 2 - 1, p = P(u, v), e = Math.min(1 - Math.abs(u), 1 - Math.abs(v)), milk = Math.min(1, Math.max(0, (e - 0.1) / 0.55)), f = milk * milk * (3 - 2 * milk) * (0.72 + 0.28 * Math.sin(u * 7 + v * 2.2) * Math.sin(v * 5 - u * 3)), m: V3 = [out[0] + (p[0] / W) * 0.45 * Math.abs(u) ** 16, out[1] + ((p[1] - H / 2) / (H / 2)) * 0.45 * Math.abs(v) ** 16, out[2] + (p[2] / D) * 0.45 * Math.abs(u) ** 16], l = Math.hypot(...m);
      b.p.push(...k.w(p[0], p[1], p[2])); b.n.push(...k.wd(m[0] / l, m[1] / l, m[2] / l)); b.uv.push(u, v); b.c.push(0.17 + 0.5 * f, 0.225 + 0.465 * f, 0.24 + 0.46 * f); }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = v0 + j * (N + 1) + i, d = a + N + 1; b.idx.push(a, a + 1, d + 1, a, d + 1, d); } };
  const melt = (x: number, y: number, z: number): V3 => { const a = Math.abs(x), b = Math.abs(y), c = Math.abs(z), q = (s: number, t: number) => 1 - 0.025 * s ** 16 - 0.02 * t ** 16, w = 0.012 * Math.sin(y * 4 + x * 2) + 0.008 * Math.sin(x * 7 + z * 5); return [x * W * q(b, c) * (1 + w) * (1 - 0.05 * (y + 1) / 2), 0.012 + ((y * q(a, c) + 1) / 2) * H, z * D * q(a, b) * (1 + w * 1.6) * (1 - 0.06 * (y + 1) / 2)]; };
  face((u, v) => melt(u, v, 1), [0, 0, 1]); face((u, v) => melt(-u, v, -1), [0, 0, -1]); face((u, v) => melt(1, v, -u), [1, 0, 0]); face((u, v) => melt(-1, v, u), [-1, 0, 0]); face((u, v) => melt(u, 1, -v), [0, 1, 0]);
  k.grime = g0; k.col = null;
}
export const hydrantopen = (k: Kit, lod: Lod) => hydrant(k, lod, 0, true), paperbundle = (k: Kit, lod: Lod) => bundles(k, lod, 0);
export const WONDER_BUILDERS: Record<string, (k: Kit, lod: Lod, seed?: number) => void> = { crackedpot, dominoes, iceblock, hydrantopen, paperbundle };
