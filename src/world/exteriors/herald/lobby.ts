/**
 * The Hotel McAlpin's own entrance on W 34th St.: three pairs of bronze doors under a glazed transom, and the lobby behind them, really there
 * (12 m wide on the plans, 9 m of it seen from the sidewalk): checkered marble, columns, a coffered ceiling, the desk with its key rack, a
 * brass chandelier. Its light is baked at the vertices, like the show windows' (stage.ts). A design of our own: no photograph of the 1974
 * lobby was found, only that it was marble with a coffered ceiling in 1912.
 */
import type { FacadeTools } from '../facade';
import type { Kit, MatKey } from '../kit';
import { heightAt, terrainLoaded } from '../../../shared/terrain';
import { Stagecraft, type V3 } from '../stage';

const BRONZE: V3 = [0.12, 0.085, 0.045], BRASS: V3 = [0.55, 0.38, 0.14], CREAM: V3 = [0.82, 0.63, 0.41], DARK: V3 = [0.09, 0.065, 0.05], WOOD: V3 = [0.24, 0.12, 0.06], RED: V3 = [0.14, 0.035, 0.03];

/** interiors' walk-in lobby (interior.mcalpin_lobby, claude/interiors-herald b1edfdfee) stands behind the doors: true in the merge that brings its index.
 *  It draws the doors itself, but only near the player: from farther off a pane and posts just behind its own keep the entrance from being a hole */
export const LOBBY_LIVE = false;

/** `a`..`b` along the wall, the shop storey's height `top` */
export function hotelEntrance(k: Kit, a: number, b: number, top: number, lod: 0 | 1 | 2, t: FacadeTools) {
  const c = (a + b) / 2, M: MatKey = 'limestone_smooth', H = 3.7, D = -0.45, o0 = a + 0.75, o1 = b - 0.75, w = o1 - o0;
  const ground = (s: number) => { if (!terrainLoaded()) return 0; const p = k.w(s, 0, 0.3); return Math.max(-0.7, Math.min(0.7, heightAt(p[0], p[2]) + 0.15 - p[1])); };
  const y0 = ground(c) + 0.02, low = lod === 2;
  k.resetState(); k.grime = 0.95;
  // marble piers and lintel round the opening
  k.box(M, a - 0.02, o0, -0.8, top, D, 0.1, ['back', 'bottom']); k.box(M, o1, b + 0.02, -0.8, top, D, 0.1, ['back', 'bottom']); k.box(M, o0, o1, H, top, D, 0.1, ['back', 'left', 'right'], 1, 0.5);
  k.wall(M, o0, o1, -0.8, y0, 0.0); k.poly(M, [[o0, y0, D - 0.2], [o0, y0, 0], [o1, y0, 0], [o1, y0, D - 0.2]], [0, 1, 0], 0.8);
  if (lod < 2) for (const [p, q] of [[a - 0.02, o0], [o1, b + 0.02]]) { const run = (y1: number, h: number, e: number, up: boolean) => { k.rgb = [e, q - p, (p * 0.37) % 1]; k.uvMap = (s, y) => [(s - p) / (q - p), up ? (y - y1 + h) / h : (y1 - y) / h]; k.wall('streak', p, q, y1 - h, y1, 0.104); k.rgb = null; k.uvMap = null; }; run(3.8, 1.5, 0.55, false); /* soot under the canopy */ run(y0 + 0.75, 0.75, 0.95, true); /* street dirt splashed up the foot */ run(y0 + 1.6, 0.8, 0.4, false); /* hands and shoulders */ }
  if (LOBBY_LIVE) { const g0 = D + 0.02, TR = y0 + 2.45; k.resetState(); k.col = BRONZE; for (const q of [0, 0.1, 0.368, 0.634, 0.902, 1]) k.wall('roofkit', Math.max(o0, o0 + q * w - 0.04), Math.min(o1, o0 + q * w + 0.04), y0, H, g0 + 0.008); /* where their posts stand */ k.wall('roofkit', o0, o1, TR + 0.02, TR + 0.12, g0 + 0.008);
    k.col = null; k.rgb = t.shopRGB(true, 0.37, w / 2, 13, H - y0); k.uvMap = (s, v) => [s - c, v - y0]; k.wall(low ? 'shopglass' : 'clearglass', o0, o1, y0, H, g0); k.resetState(); return; }
  // the lobby
  const B = -9.4, L0 = o0 - 1.6, L1 = o1 + 1.6, top2 = H + 0.35, F = D - 0.06, W = L1 - L0, st = new Stagecraft(k, { s0: L0, s1: L1, y0, y1: top2, d0: F, d1: B });
  st.fill = 0.24; for (const z of [-2.4, -5.0, -7.7]) for (const x of [-0.31, 0, 0.31]) st.spots.push({ p: [c + x * W, top2 + 0.6, z], to: [c + x * W, y0, z], e: x ? 3.4 : 5 });
  st.spots.push({ p: [c, top2 - 0.3, -6.2], to: [c, y0 + 1.6, B], e: 5 });
  const nx = low ? 6 : 14, nz = low ? 6 : 16;
  st.sheet([L0, y0, F], [W, 0, 0], [0, 0, B - F], nx, nz, (u, v) => { const X = (u - 0.5) * W, run = Math.abs(X) < 1.1; return run ? RED : (Math.floor(u * nx) + Math.floor(v * nz)) % 2 ? [0.4, 0.36, 0.29] : [0.25, 0.215, 0.17]; });
  const wall = (_u: number, v: number): V3 => (v < 0.3 ? WOOD : v < 0.36 ? [0.3, 0.2, 0.09] : CREAM);
  st.sheet([L0, y0, B], [W, 0, 0], [0, top2 - y0, 0], low ? 4 : 10, low ? 4 : 12, wall); st.sheet([L0, y0, F], [0, 0, B - F], [0, top2 - y0, 0], low ? 3 : 7, low ? 4 : 12, wall); st.sheet([L1, y0, B], [0, 0, F - B], [0, top2 - y0, 0], low ? 3 : 7, low ? 4 : 12, wall);
  // a coffered ceiling, lamplit from below: each coffer's field warm, the beams between them nearer the light
  st.fill = 1.1; st.sheet([L0, top2, B], [W, 0, 0], [0, 0, F - B], low ? 4 : 7, low ? 4 : 7, [0.62, 0.48, 0.3]);
  if (!low) for (let i = 1; i < 7; i++) { const z = B + ((F - B) * i) / 7, s = L0 + (W * i) / 7; st.block(L0, L1, top2 - 0.22, top2, z - 0.12, z + 0.12, [0.42, 0.35, 0.25]); st.face([[L0, top2 - 0.22, z - 0.12], [L1, top2 - 0.22, z - 0.12], [L1, top2 - 0.22, z + 0.12], [L0, top2 - 0.22, z + 0.12]], [0, -1, 0], [0.5, 0.42, 0.29]); st.face([[s - 0.1, top2 - 0.2, B], [s + 0.1, top2 - 0.2, B], [s + 0.1, top2 - 0.2, F], [s - 0.1, top2 - 0.2, F]], [0, -1, 0], [0.46, 0.38, 0.27]); }
  st.fill = 0.24;
  // four marble columns
  const post = (s: number, z: number, r: number, c0: V3, y = y0, h = top2 - y0 - 0.2) => { if (!low) st.tube([[s, y, z], [s, y + 0.25, z], [s, y + 0.27, z], [s, y + h - 0.3, z], [s, y + h - 0.05, z], [s, y + h, z]], [r * 1.35, r * 1.35, r, r * 0.92, r * 1.4, r * 1.45], (_, j) => (j < 1 ? DARK : j > 2 ? [0.6, 0.44, 0.2] : c0), 10, { gloss: 0.05 }); else st.block(s - r, s + r, y, y + h, z - r, z + r, c0); };
  for (const z of [-3.4, -6.6]) for (const x of [-1, 1]) post(c + x * W * 0.27, z, 0.24, [0.5, 0.36, 0.26]);
  // the desk across the back, its marble top, the key rack behind, a clock over it
  st.block(c - 2.9, c + 2.9, y0, y0 + 1.08, B + 0.9, B + 1.5, WOOD); st.block(c - 3.0, c + 3.0, y0 + 1.08, y0 + 1.14, B + 0.85, B + 1.58, [0.55, 0.5, 0.42], 0.04);
  st.block(c - 2.3, c + 2.3, y0 + 1.2, y0 + 2.75, B, B + 0.16, [0.16, 0.08, 0.04]);
  if (!low) {
    for (let i = 0; i < 6; i++) st.block(c - 2.75 + i * 0.95, c - 2.05 + i * 0.95, y0 + 0.2, y0 + 0.92, B + 1.5, B + 1.53, [0.3, 0.16, 0.08]);
    for (let r = 0; r < 7; r++) for (let q = 0; q < 22; q++) { const s = c - 2.2 + q * 0.2, y = y0 + 1.27 + r * 0.205, h = (q * 7 + r * 13) % 11; st.face([[s, y, B + 0.17], [s + 0.165, y, B + 0.17], [s + 0.165, y + 0.17, B + 0.17], [s, y + 0.17, B + 0.17]], [0, 0, 1], [0.05, 0.03, 0.02]); if (h < 5) st.face([[s + 0.03, y + 0.01, B + 0.18], [s + 0.11, y + 0.01, B + 0.18], [s + 0.12, y + 0.12, B + 0.18], [s + 0.04, y + 0.12, B + 0.18]], [0, 0, 1], h < 2 ? BRASS : [0.62, 0.58, 0.48]); }
    const disc = (s: number, y: number, z: number, r: number, col: V3) => st.face(Array.from({ length: 16 }, (_, i): V3 => [s + r * Math.cos((i * Math.PI) / 8), y + r * Math.sin((i * Math.PI) / 8), z]), [0, 0, 1], col);
    disc(c, y0 + 3.15, B + 0.05, 0.3, BRASS); disc(c, y0 + 3.15, B + 0.06, 0.25, [0.8, 0.76, 0.64]); st.face([[c - 0.012, y0 + 3.15, B + 0.07], [c + 0.012, y0 + 3.15, B + 0.07], [c + 0.012, y0 + 3.35, B + 0.07], [c - 0.012, y0 + 3.35, B + 0.07]], [0, 0, 1], DARK); st.face([[c, y0 + 3.135, B + 0.07], [c + 0.14, y0 + 3.135, B + 0.07], [c + 0.14, y0 + 3.165, B + 0.07], [c, y0 + 3.165, B + 0.07]], [0, 0, 1], DARK);
    // two armchairs and an ash stand each side of the runner
    for (const x of [-1, 1]) for (const z of [-4.4, -5.6]) { const s = c + x * W * 0.36, q = 0.36, col: V3 = [0.32, 0.13, 0.07]; st.block(s - q, s + q, y0 + 0.12, y0 + 0.44, z - 0.34, z + 0.34, col); st.block(s - q, s + q, y0 + 0.4, y0 + 0.92, z - 0.42, z - 0.24, col); for (const e of [-1, 1]) st.block(s + e * q - 0.08, s + e * q + 0.08, y0 + 0.12, y0 + 0.64, z - 0.36, z + 0.34, col); }
    // potted palms by the front columns
    for (const x of [-1, 1]) { const s = c + x * W * 0.4, z = -2.2; st.tube([[s, y0, z], [s, y0 + 0.45, z], [s, y0 + 0.5, z], [s, y0 + 0.5, z]], [0.17, 0.25, 0.26, 0], BRASS, 10, { gloss: 0.05 });
      for (let i = 0; i < 11; i++) { const g = i * 2.4, l = 0.55 + (i % 3) * 0.16, r = 1.0 + (i % 4) * 0.17, X = Math.cos(g), Z = Math.sin(g) * 0.7, p = (v: number, e: number): V3 => [s + X * l * v + e * Z * 0.09, y0 + 0.5 + r * Math.sin(v * 2.3) * 1.05, z + Z * l * v - e * X * 0.09]; st.surf(2, 5, (u, v) => p(v, (u * 2 - 1) * Math.sin(Math.PI * (0.12 + v * 0.88))), [0.07, 0.15, 0.045], { both: true }); } }
    // the chandelier: a brass ring of twelve lit globes
    const cy = top2 - 1.0, cz = -4.6; k.resetState(); st.tube([[c, top2, cz], [c, cy, cz]], [0.02, 0.02], BRASS, 5);
    for (let i = 0; i < 12; i++) { const g = (i * Math.PI) / 6, s = c + 0.7 * Math.cos(g), z = cz + 0.7 * Math.sin(g), g2 = g + Math.PI / 6; st.tube([[s, cy, z], [c + 0.7 * Math.cos(g2), cy, cz + 0.7 * Math.sin(g2)]], [0.025, 0.025], [0.9, 0.62, 0.24], 5); k.rgb = null; k.col = [1.35, 1.12, 0.74]; k.lathe('globe', [s, cy + 0.02, z], [0, 1, 0], [[0.02, 0], [0.09, 0.08], [0.09, 0.14], [0, 0.22]], 7, [false, false]); k.col = null; }
  }
  // the front: bronze posts, a transom, three pairs of doors with push bars, plate glass
  const d = D, TR = y0 + 2.45, n = 5, pw = w / n; k.resetState(); k.col = BRONZE;
  if (low) { k.box('roofkit', o0, o1, TR, TR + 0.12, d, d + 0.08, ['back']); for (let i = 0; i <= n; i++) k.box('roofkit', o0 + i * pw - 0.05, o0 + i * pw + 0.05, y0, H, d, d + 0.08, ['back']); k.resetState(); return; }
  k.box('roofkit', o0, o1, TR, TR + 0.14, d - 0.05, d + 0.08, ['left', 'right']); k.box('roofkit', o0, o1, H - 0.12, H, d - 0.05, d + 0.08, ['left', 'right', 'top']);
  for (let i = 0; i <= n; i++) { const s = o0 + i * pw; k.box('roofkit', Math.max(o0, s - 0.05), Math.min(o1, s + 0.05), y0, H, d - 0.05, d + 0.08, ['bottom', 'top']); }
  for (let i = 0; i < n; i++) {
    const s0 = o0 + i * pw + 0.05, s1 = o0 + (i + 1) * pw - 0.05, m = (s0 + s1) / 2; k.col = BRONZE;
    if (i > 0 && i < n - 1) for (const [p, q, e] of [[s0, m - 0.006, 1], [m + 0.006, s1, -1]]) { // a pair of leaves
      k.box('roofkit', p, q, y0 + 0.01, y0 + 0.28, d - 0.02, d + 0.03, ['bottom']); k.box('roofkit', p, q, TR - 0.1, TR, d - 0.02, d + 0.03, ['top']); for (const [u, v] of [[p, p + 0.075], [q - 0.075, q]]) k.box('roofkit', u, v, y0 + 0.28, TR - 0.1, d - 0.02, d + 0.03, ['top', 'bottom']);
      k.col = [0.1, 0.075, 0.04]; k.wall('roofkit', p + 0.005, p + 0.07, y0 + 0.8, y0 + 1.6, d + 0.0315); k.col = [0.3, 0.21, 0.09]; k.wall('roofkit', q - 0.07, q - 0.005, y0 + 0.85, y0 + 1.5, d + 0.0315); /* worn to the brass where hands push */ k.col = BRASS; k.bar('roofkit', [p + 0.06, y0 + 1.05, d + 0.08], [q - 0.06, y0 + 1.05, d + 0.08], 0.035); const h = e > 0 ? q - 0.04 : p + 0.04; k.bar('roofkit', [h, y0 + 0.95, d + 0.07], [h, y0 + 1.4, d + 0.07], 0.03); k.col = BRONZE; }
    else k.box('roofkit', s0, s1, y0, y0 + 0.45, d - 0.02, d + 0.05, ['bottom', 'left', 'right']);
    for (const [y, z] of [[y0, TR + 0.02], [TR + 0.12, H - 0.1]]) { k.col = null; k.rgb = t.shopRGB(true, 0.37, (s1 - s0) / 2, 13, z - y); k.rgb[0] += 2; k.uvMap = (s, v) => [s - m, v - y]; k.wall('clearglass', s0 - 0.02, s1 + 0.02, y, z, d); k.rgb = null; k.uvMap = null; }
  }
  k.resetState();
}

/** the canopy's underside (3.85 m up, 7.8 x 3.4 m): pressed panels between ribs, round lamps in rings, one of them out */
export function canopyDress(k: Kit, c: number, lod: 0 | 1 | 2) {
  const y = 3.85, n = 6, st = 7.8 / n, a = c - 3.9; k.resetState();
  for (let i = 0; i <= n; i++) { k.col = [0.13, 0.1, 0.065]; k.grime = 0.9; const s = a + i * st; k.box('roofkit', Math.max(a, s - 0.05), Math.min(a + 7.8, s + 0.05), y - 0.05, y, 0.05, 3.35, ['back', 'top']); }
  for (const d of [0.12, 1.68, 3.28]) k.box('roofkit', a, a + 7.8, y - 0.045, y, d - 0.05, d + 0.05, ['top', 'left', 'right']);
  for (let i = 0; i < n; i++) for (const [e, d] of [0.9, 2.48].entries()) {
    const s = a + (i + 0.5) * st, h = Math.abs(Math.sin((i * 7 + e * 13 + 3) * 12.9898) * 43758.5453) % 1, half = st / 2 - 0.12;
    k.col = [0.33 - h * 0.14, 0.255 - h * 0.12, 0.155 - h * 0.085]; k.grime = 1; k.poly('roofkit', [[s - half, y - 0.012, d - 0.66], [s + half, y - 0.012, d - 0.66], [s + half, y - 0.012, d + 0.66], [s - half, y - 0.012, d + 0.66]], [0, -1, 0], [0.55, 0.95, 0.8, 0.45 + h * 0.4]);
    if (lod < 2) for (let q = 0; q < (lod ? 3 : 6); q++) { // grease in drips and old damp in rings, dust gathered along the ribs
      const f = (z: number) => Math.abs(Math.sin((i * 5 + e * 11 + q * 3.7 + z) * 78.233) * 9137.13) % 1, r = 0.05 + f(1) * 0.13, x = s + (f(2) - 0.5) * 2 * (half - r), z = d + (f(3) - 0.5) * 2 * (0.62 - r), g = 0.5 + f(4) * 0.35; k.col = [0.3 * g * (1 - h * 0.3), 0.215 * g * (1 - h * 0.3), 0.12 * g]; const rim = Array.from({ length: 11 }, (_, u): V3 => [x + r * (0.8 + 0.25 * f(u + 9)) * Math.cos((u * Math.PI * 2) / 11), y - 0.0128, z + r * (0.7 + 0.3 * f(u + 23)) * Math.sin((u * Math.PI * 2) / 11)]); k.poly('roofkit', rim, [0, -1, 0]); }
    if (!(i === 4 && e === 1)) for (const [r0, r1, g] of [[0.2, 0.34, 0.62], [0.34, 0.5, 0.4]]) { // the lamp's own light on the panel round it: two rings, fading out
      const R = lod ? 12 : 18, ring = (r: number): V3[] => Array.from({ length: R + 1 }, (_, q) => [s + r * Math.cos((q / R) * Math.PI * 2), y - 0.014, d + r * Math.sin((q / R) * Math.PI * 2)]); k.col = [g, g * 0.74, g * 0.4]; k.strip('globe', ring(r0), ring(r1)); }
    const seg = lod ? 14 : 20; k.col = BRASS; k.grime = 0.8; k.lathe('roofkit', [s, y - 0.012, d], [0, -1, 0], [[0.19, 0], [0.18, 0.035], [0.13, 0.045]], seg, [false, false]);
    const out = i === 4 && e === 1; k.col = out ? [0.16, 0.14, 0.11] : [2.6, 2.05, 1.25]; k.grime = 1; k.lathe(out ? 'roofkit' : 'globe', [s, y - 0.05, d], [0, -1, 0], [[0.13, 0], [0.12, 0.045], [0.075, 0.085], [0, 0.1]], seg, [false, false]);
  }
  k.resetState();
}

const walkAt = (k: Kit, s: number, d: number) => { if (!terrainLoaded()) return 0; const p = k.w(s, 0, d); return Math.max(-0.9, Math.min(0.9, heightAt(p[0], p[2]) + 0.15 - p[1])); };

/** the carpet's mat: half its width, and how far out it reaches */
export const RUN_W = 1.025, RUN_D = 3.425;
/** the hotel's carpet from the doors to the canopy's edge: thin cloth on rubber, maroon gone brown and worn to its backing where people walk, a gold line along each side; it follows
 *  the sloping sidewalk, buckles a little, its edges wander; it lies on a black rubber mat a hand wider, on the axis of the doors */
export function runner(k: Kit, c: number, lod: 0 | 1 | 2) {
  const w = 0.95, n = lod === 2 ? 4 : lod ? 16 : 28, a = 0.06, b = 3.35, T = 0.024; k.resetState();
  const wob = (d: number, e: number) => 0.014 * Math.sin(d * 2.1 + e * 1.7) + 0.007 * Math.sin(d * 5.3 + e * 4.1), hs = (i: number, j: number) => Math.abs(Math.sin(i * 12.9898 + j * 78.233) * 43758.5453) % 1;
  const edge = (u: number) => b + 0.02 * Math.sin(u * 3.1 + 0.6) + 0.012 * Math.sin(u * 9.7);
  const p = (u: number, v: number): V3 => { const e = edge(u), d = a + v * (e - a), s = c + u * w + wob(d, Math.sign(u)) * Math.abs(u);
    const buckle = 0.013 * Math.exp(-(((d - 1.55 - u * 0.22) / 0.09) ** 2)) + 0.009 * Math.exp(-(((d - 2.5 + u * 0.3) / 0.07) ** 2)) + 0.003 * Math.sin(d * 11 + u * 2); return [s, walkAt(k, s, d) + T + (lod === 2 ? 0 : buckle), d]; };
  const U: [number, number][] = [[-1, 0], [-0.9, 1], [-0.855, 0], [-0.62, 0], [-0.4, 2], [-0.12, 3], [0.18, 3], [0.42, 2], [0.64, 0], [0.855, 1], [0.9, 0], [1, 0]], C: V3[] = [[0.2, 0.026, 0.022], [0.36, 0.245, 0.08], [0.165, 0.052, 0.04], [0.17, 0.112, 0.086]];
  const N = (u: number, v: number): V3 => { const h = 0.01, x = p(Math.min(1, u + h), v), y = p(Math.max(-1, u - h), v), z = p(u, Math.min(1, v + h)), q = p(u, Math.max(0, v - h)), sx = (x[1] - y[1]) / (x[0] - y[0]), sd = (z[1] - q[1]) / (z[2] - q[2]), l = Math.hypot(sx, 1, sd); return [-sx / l, 1 / l, -sd / l]; };
  for (let i = 0; i < n; i++) for (let j = 0; j + 1 < U.length; j++) { const [u0, q] = U[j], u1 = U[j + 1][0], v0 = i / n, v1 = (i + 1) / n, col = (u: number, v: number, m: number): V3 => { const t = 0.78 + hs(Math.round(u * 50), Math.round(v * n)) * (q === 3 ? 0.62 : 0.34) - (q === 3 ? 0.24 : 0) - (v > 0.93 ? 0.16 : 0); void m; return [C[q][0] * t, C[q][1] * t, C[q][2] * t]; };
    k.lit('roofkit', [p(u0, v1), p(u1, v1), p(u1, v0), p(u0, v0)], [N(u0, v1), N(u1, v1), N(u1, v0), N(u0, v0)], [col(u0, v1, 0), col(u1, v1, 0), col(u1, v0, 0), col(u0, v0, 0)]); }
  { const o = 0.075, m = lod === 2 ? 2 : 8, h = 0.016, R = (s: number, d: number, up: number): V3 => [c + s, walkAt(k, c + s, d) + up, d], z = (i: number) => a + (i / m) * (b + o - a); k.col = [0.014, 0.013, 0.012]; // the mat
    for (let i = 0; i < m; i++) { const p0 = z(i), p1 = z(i + 1); k.poly('roofkit', [R(-w - o, p1, h), R(w + o, p1, h), R(w + o, p0, h), R(-w - o, p0, h)], [0, 1, 0]); k.poly('roofkit', [R(-w - o, p0, -0.03), R(-w - o, p1, -0.03), R(-w - o, p1, h), R(-w - o, p0, h)], [-1, 0, 0]); k.poly('roofkit', [R(w + o, p1, -0.03), R(w + o, p0, -0.03), R(w + o, p0, h), R(w + o, p1, h)], [1, 0, 0]); }
    k.poly('roofkit', [R(-w - o, b + o, -0.03), R(w + o, b + o, -0.03), R(w + o, b + o, h), R(-w - o, b + o, h)], [0, 0, 1]); k.col = null; }
  const D: V3 = [0.05, 0.012, 0.011], down = (q: V3): V3 => [q[0], q[1] - T - 0.03, q[2]]; k.col = D;
  for (let j = 0; j + 1 < U.length; j++) { const x = p(U[j][0], 1), y = p(U[j + 1][0], 1); k.poly('roofkit', [down(x), down(y), y, x], [0, 0, 1]); }
  for (const e of [-1, 1]) for (let i = 0; i < n; i++) { const x = p(e, i / n), y = p(e, (i + 1) / n), q = [down(x), down(y), y, x]; k.poly('roofkit', e > 0 ? [q[1], q[0], q[3], q[2]] : q, [e, 0, 0]); }
  // the canopy's lamps on it: the light is added, so dark cloth gets a fraction of what the pale sidewalk does
  if (lod < 2) { k.rgb = [0.1, 3.9, 0]; k.uvMap = (q, _y, d) => [Math.abs(q - c), 0.8 + Math.abs(d - 2.2) * 0.55]; const up = (q: V3): V3 => [q[0], q[1] + 0.005, q[2]]; for (let i = 0; i < n; i++) for (let j = 0; j + 1 < U.length; j++) k.poly('pavespill', [up(p(U[j][0], (i + 1) / n)), up(p(U[j + 1][0], (i + 1) / n)), up(p(U[j + 1][0], i / n)), up(p(U[j][0], i / n))], [0, 1, 0]); k.rgb = null; k.uvMap = null; }
  k.resetState();
}

/** a bellman's brass cart at the jamb: carpeted deck on four casters, two hoops joined by a rail, three bags and a hat box */
export function luggageCart(k: Kit, s: number, d: number, lod: 0 | 1 | 2) {
  const y = walkAt(k, s, d), M: MatKey = 'bronze', hw = 0.5, hd = 0.29, seg = lod ? 5 : 9; k.resetState();
  const block = (a: number, b: number, y0: number, y1: number, z0: number, z1: number, c: V3) => { k.col = c; k.box('roofkit', a, b, y + y0, y + y1, z0, z1, ['bottom'], 1, 0.75); };
  k.col = BRASS; k.box(M, s - hw, s + hw, y + 0.2, y + 0.26, d - hd, d + hd, [], 1, 0.7); block(s - hw + 0.02, s + hw - 0.02, 0.26, 0.275, d - hd + 0.02, d + hd - 0.02, [0.13, 0.02, 0.02]);
  for (const x of [-1, 1]) for (const z of [-1, 1]) { k.col = [0.03, 0.03, 0.03]; const p: V3 = [s + x * (hw - 0.08) - 0.02, y + 0.09, d + z * (hd - 0.07)]; k.lathe('roofkit', p, [1, 0, 0], [[0, 0], [0.085, 0], [0.085, 0.04], [0, 0.04]], lod ? 8 : 14, [false, false]); k.col = BRASS; k.bar(M, [s + x * (hw - 0.08), y + 0.12, d + z * (hd - 0.07)], [s + x * (hw - 0.08), y + 0.2, d + z * (hd - 0.07)], 0.03); }
  k.col = [0.7, 0.48, 0.18]; const top = 1.42; // the two hoops across the deck's ends and the rail between them
  for (const x of [-1, 1]) { const pts: V3[] = [[s + x * (hw - 0.04), y + 0.26, d - hd + 0.04]]; for (let i = 0; i <= seg; i++) { const g = Math.PI - (i * Math.PI) / seg; pts.push([s + x * (hw - 0.04), y + top + Math.sin(g) * 0.25, d + Math.cos(g) * (hd - 0.04)]); } pts.push([s + x * (hw - 0.04), y + 0.26, d + hd - 0.04]); for (let i = 0; i + 1 < pts.length; i++) k.bar(M, pts[i], pts[i + 1], 0.03); }
  k.bar(M, [s - hw + 0.04, y + top + 0.25, d], [s + hw - 0.04, y + top + 0.25, d], 0.03);
  const bag = (a: number, b: number, y0: number, h: number, z0: number, z1: number, c: V3) => { block(a, b, y0, y0 + h, z0, z1, c); const dk: V3 = [c[0] * 0.45, c[1] * 0.45, c[2] * 0.45]; for (const q of [0.2, 0.8]) block(a + (b - a) * q - 0.02, a + (b - a) * q + 0.02, y0, y0 + h + 0.004, z0 - 0.004, z1 + 0.004, dk); k.col = dk; const m = (a + b) / 2; if (!lod) { k.bar('roofkit', [m - 0.07, y + y0 + h, (z0 + z1) / 2], [m - 0.07, y + y0 + h + 0.04, (z0 + z1) / 2], 0.018); k.bar('roofkit', [m + 0.07, y + y0 + h, (z0 + z1) / 2], [m + 0.07, y + y0 + h + 0.04, (z0 + z1) / 2], 0.018); k.bar('roofkit', [m - 0.08, y + y0 + h + 0.04, (z0 + z1) / 2], [m + 0.08, y + y0 + h + 0.04, (z0 + z1) / 2], 0.022); for (const q of [0.33, 0.67]) { k.col = BRASS; k.wall('roofkit', a + (b - a) * q - 0.02, a + (b - a) * q + 0.02, y + y0 + h * 0.6, y + y0 + h * 0.75, z1 + 0.005); } } };
  bag(s - 0.42, s + 0.3, 0.275, 0.24, d - 0.24, d + 0.24, [0.17, 0.085, 0.035]); bag(s - 0.38, s + 0.16, 0.515, 0.4, d - 0.2, d - 0.02, [0.05, 0.075, 0.12]); bag(s - 0.3, s + 0.14, 0.515, 0.32, d + 0.03, d + 0.2, [0.22, 0.14, 0.07]);
  k.col = [0.32, 0.27, 0.2]; k.lathe('roofkit', [s + 0.31, y + 0.52, d - 0.02], [0, 1, 0], [[0.15, 0], [0.15, 0.16], [0.158, 0.16], [0.158, 0.21], [0, 0.21]], lod ? 10 : 18, [false, false]);
  k.resetState();
}
