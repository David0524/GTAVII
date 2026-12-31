/**
 * The General Post Office on Eighth Avenue (McKim, Mead and White, 1912; doubled westward in 1934): twenty Corinthian columns between two corner
 * pavilions over the whole block front, the flight of steps below them, the line from Herodotus on the frieze; plain pilastered walls on 31st and 33rd.
 * Outline: the game's own footprints (5490, 5491). The steps stand on the sidewalk in front of the building line: engine has no collider there yet
 * (docs/exteriors/HERALD_MERGE.md).
 */
import type { BuildingSpec, FaceSpec, FacadeTools, FloorSpec } from '../facade';
import type { Kit, MatKey } from '../kit';
import { letters, lettersWidth } from '../props';
import { begin, paint, rnd } from './mercys';
import { POST_RINGS } from './postRings';

type P2 = [number, number]; type V3 = [number, number, number]; type Lod = 0 | 1 | 2;
const S: MatKey = 'limestone_smooth', /** pale warm granite: 0.45 / 0.42 / 0.38 as drawn, before the soot */ STONE: V3 = [0.84, 0.835, 0.9], DARK: V3 = [0.56, 0.55, 0.58], /** bronze gone green */ BRONZE: V3 = [0.075, 0.1, 0.072];
/** along the front from 31st (s = 0) to 33rd: pavilion, colonnade, pavilion [s0, s1, how far it stands out] */
const A: P2 = [-909.25, -685.2], B: P2 = [-909.25, -803.2], PAV: [number, number, number][] = [[1.9, 14.5, 0.75], [103.7, 115.7, 0.55]], COL: P2 = [14.5, 101.6];
/** heights over the sidewalk: the portico's floor, the columns' foot and top, the entablature, the attic */
const F = 4.7, C0 = F + 0.35, C1 = 20.4, E1 = 23.9, TOP = 28.2, FOOT = -2.4, DEEP = -3.6, N = 20, STEPS = 31, RUN = 0.3;
/** the foot of the pavilions' triple windows */
const w0Foot = 15.2;
const LINE = 'NEITHER SNOW NOR RAIN NOR HEAT NOR GLOOM OF NIGHT STAYS THESE COURIERS FROM THE SWIFT COMPLETION OF THEIR APPOINTED ROUNDS';

/** a tall window: a bronze grille of panes set back in a stone frame, a cornice on it */
function tall(k: Kit, t: FacadeTools, lod: Lod, c: number, w: number, y0: number, y1: number, d: number) {
  k.rgb = t.glassRGB(rnd() < 0.5, rnd(), w / 2, 99); k.uvMap = (s, y) => [s - c, y - y0]; k.wall('glass', c - w / 2, c + w / 2, y0, y1, d + 0.02); k.rgb = null; k.uvMap = null; if (lod === 2) return;
  paint(BRONZE, 1); for (const q of [-0.5, -0.17, 0.17, 0.5]) k.box('paint', c + q * w - 0.05, c + q * w + 0.05, y0, y1, d + 0.02, d + 0.12, ['back', 'top', 'bottom']); for (let y = y0; y <= y1 + 0.01; y += (y1 - y0) / 5) k.box('paint', c - w / 2, c + w / 2, y - 0.05, y + 0.05, d + 0.02, d + 0.1, ['back', 'left', 'right']);
  paint(STONE, 0.9); for (const q of [-1, 1]) k.box(S, c + q * (w / 2 + 0.2) - 0.2, c + q * (w / 2 + 0.2) + 0.2, y0, y1, d, d + 0.22, ['back', 'bottom']); k.box(S, c - w / 2 - 0.4, c + w / 2 + 0.4, y1, y1 + 0.45, d, d + 0.24, ['back']); k.box(S, c - w / 2 - 0.65, c + w / 2 + 0.65, y1 + 0.45, y1 + 0.75, d, d + 0.55, ['back'], 1, 0.4);
}
/** a fluted shaft in the wall's own granite: 24 flutes, dark in the grooves, soot gathering under the capital. High keeps the flutes to the street side */
function shaft(k: Kit, lod: Lod, s: number, d: number, y0: number, y1: number) {
  const R0 = 0.75, R1 = 0.64, ys = lod === 2 ? [y0, y1] : [y0, y0 + 5, y1 - 1.7, y1], rad = (y: number) => R0 - (R0 - R1) * Math.pow((y - y0) / (y1 - y0), 1.6), soot = (y: number) => (y1 - y < 0.1 ? 0.42 : y - y0 < 0.1 ? 0.8 : 0.95);
  const an: [number, number][] = []; if (lod === 2) for (let i = 0; i < 6; i++) an.push([(i / 6) * Math.PI * 2, 0]); else for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2, back = lod === 1 && a > Math.PI + 0.1 && a < Math.PI * 2 - 0.1; if (!back || i % 8 === 0) an.push([a, back ? 0 : i % 2]); }
  k.uvMap = (x, y, z) => [Math.atan2(z - d, x - s) * 0.7, y];
  an.forEach(([a, g], i) => { const [b, h] = an[(i + 1) % an.length]; for (let j = 0; j + 1 < ys.length; j++) {
    const P = (q: number, f: number, y: number): V3 => { const r = rad(y) - f * 0.055; return [s + Math.cos(q) * r, y, d + Math.sin(q) * r]; }, m = (a + (b < a ? b + Math.PI * 2 : b)) / 2 + (h - g) * 0.35, G = (f: number, y: number) => soot(y) * (f ? 0.5 : 1);
    k.poly(S, [P(b, h, ys[j]), P(a, g, ys[j]), P(a, g, ys[j + 1]), P(b, h, ys[j + 1])], [Math.cos(m), 0, Math.sin(m)], [G(h, ys[j]), G(g, ys[j]), G(g, ys[j + 1]), G(h, ys[j + 1])]);
  } }); k.uvMap = null;
}
function column(k: Kit, lod: Lod, s: number, d: number) {
  const seg = lod === 2 ? 6 : lod ? 12 : 22, H = C1 - 1.75, R = S;
  if (lod < 2) { paint(STONE, 0.75); k.box(S, s - 0.98, s + 0.98, F, C0, d - 0.98, d + 0.98, ['bottom'], 0.9, 0.6); paint(STONE, 0.8); k.lathe(R, [s, C0, d], [0, 1, 0], [[0.95, 0], [0.97, 0.14], [0.84, 0.24], [0.8, 0.34], [0.88, 0.44], [0.84, 0.56]], seg, [false, false]); }
  paint(STONE, 1); shaft(k, lod, s, d, lod === 2 ? F : C0 + 0.56, H);
  // the capital: a bell, two rings of leaves, the slab with its cut corners
  paint(DARK, 0.6); k.lathe(R, [s, H, d], [0, 1, 0], [[0.64, 0], [0.7, 0.05], [0.66, 0.1], [0.68, 0.9], [0.92, 1.4]], seg, [false, false]); paint(STONE, 0.8); k.box(S, s - 0.95, s + 0.95, C1 - 0.35, C1, d - 0.95, d + 0.95, [], 0.95, 0.5); if (lod === 2) return;
  for (const [n, y0, h, r] of [[8, 0.1, 0.62, 0.69], [8, 0.55, 0.72, 0.74]] as const) for (let i = 0; i < (lod ? n / 2 + 1 : n); i++) { // (High: the leaves toward the street)
    const a = lod ? (i / (n / 2)) * Math.PI : (i / n) * Math.PI * 2 + (y0 > 0.3 ? Math.PI / n : 0), c = Math.cos(a), z = Math.sin(a), w = 0.2, P = (u: number, y: number, o: number): V3 => [s + c * (r + o) - z * u, H + y0 + y, d + z * (r + o) + c * u], nl: V3 = [c, 0.15, z];
    paint(STONE, 0.95); k.poly(R, [P(w, 0, 0.02), P(-w, 0, 0.02), P(-w * 0.8, h * 0.75, 0.1), P(w * 0.8, h * 0.75, 0.1)], nl); k.poly(R, [P(w * 0.8, h * 0.75, 0.1), P(-w * 0.8, h * 0.75, 0.1), P(-w * 0.4, h, 0.28), P(w * 0.4, h, 0.28)], nl, 1.1);
  }
}
/** rain and soot down the stone from a ledge */
const run = (k: Kit, a: number, b: number, y0: number, y1: number, str: number, d: number) => { k.rgb = [str, b - a, rnd()]; k.uvMap = (s, y) => [(s - a) / (b - a), (y1 - y) / (y1 - y0)]; k.wall('streak', a, b, y0, y1, d); k.rgb = null; k.uvMap = null; };
function front(k: Kit, oy: number, lod: Lod, t: FacadeTools) {
  begin(k, lod, t, 5491); const { fr, L } = t.frameFor(A, B, oy); k.f = fr; k.resetState(); const [c0, c1] = COL, pitch = (c1 - c0) / N;
  // the portico: back wall with a window behind every opening, floor, coffered ceiling, end walls
  paint(STONE, 0.6); k.wall(S, c0, c1, F, F + 6, DEEP, [0.85, 0.85, 0.7, 0.7]); k.wall(S, c0, c1, F + 6, C1, DEEP, [0.7, 0.7, 0.34, 0.34]); // (in the columns' shade, darker toward the ceiling)
  for (let i = 0; i < N - 1; i++) { const c = c0 + (i + 1) * pitch; tall(k, t, lod, c, 2.05, F + 0.9, F + 7.4, DEEP); if (lod < 2) tall(k, t, lod, c, 2.05, F + 9.6, F + 13, DEEP); }
  paint(DARK, 0.7); k.poly(S, [[c0, F, DEEP], [c0, F, 0.9], [c1, F, 0.9], [c1, F, DEEP]], [0, 1, 0]); paint(STONE, 0.3); k.poly(S, [[c0, C1, 0.95], [c0, C1, DEEP], [c1, C1, DEEP], [c1, C1, 0.95]], [0, -1, 0]);
  if (lod < 2) { paint(STONE, 0.5); for (let i = 0; i <= N; i++) k.box(S, c0 + i * pitch - 0.3, c0 + i * pitch + 0.3, C1 - 0.45, C1, DEEP, 0, ['top', 'back', 'left', 'right'].slice(0, 1)); }
  paint(STONE, 0.65); k.poly(S, [[c0, F, 0], [c0, F, DEEP], [c0, C1, DEEP], [c0, C1, 0]], [1, 0, 0]); k.poly(S, [[c1, F, DEEP], [c1, F, 0], [c1, C1, 0], [c1, C1, DEEP]], [-1, 0, 0]);
  for (let i = 0; i < N; i++) column(k, lod, c0 + (i + 0.5) * pitch, 0);
  // the flight: every riser and tread the full width, cheek blocks with bronze lamps at the ends
  const q = k.w((c0 + c1) / 2, 0, 9), g = t.groundAt(q[0], q[2]), low = Math.min(0, g === null ? 0 : g + 0.15 - oy), rise = (F - low) / STEPS, D0 = 0.9; for (let i = 0; i < STEPS; i++) { const y = F - i * rise, d = D0 + i * RUN; if (lod === 2 && i % 3) continue; const m = lod === 2 ? 3 : 1; const u = 0.68 + ((i * 5) % 7) * 0.02; paint(STONE, 1); k.wall(S, c0, c1, y - rise * m, y, d, [0.34 * u, 0.34 * u, 0.62 * u, 0.62 * u]); k.poly(S, [[c0, y - rise * m, d], [c0, y - rise * m, d + RUN * m], [c1, y - rise * m, d + RUN * m], [c1, y - rise * m, d]], [0, 1, 0], [0.5 * u, 0.98 * u, 0.98 * u, 0.5 * u]); }
  const D1 = D0 + STEPS * RUN; for (const [a, b] of [[c0 - 2.6, c0], [c1, c1 + 2.1]]) { paint(STONE, 0.85); k.box(S, a, b, FOOT, F, 0, D1 * 0.52, ['back', 'bottom'], 1, 0.6); k.box(S, a, b, FOOT, F * 0.5, D1 * 0.52, D1 + 0.3, ['back', 'bottom'], 1, 0.6); if (lod < 2) { const c = (a + b) / 2, d = D1 * 0.78; paint(BRONZE, 1); k.lathe('paint', [c, F * 0.5, d], [0, 1, 0], [[0.34, 0], [0.3, 0.2], [0.1, 0.5], [0.08, 2.5], [0.2, 2.7]], 8, [false, false]); paint([1, 0.88, 0.66], 1); k.lathe('globe', [c, F * 0.5 + 2.7, d], [0, 1, 0], [[0.1, 0], [0.32, 0.25], [0.32, 0.5], [0, 0.8]], 10, [false, false]); } }
  paint(STONE, 0.5); k.wall(S, c0, c1, FOOT, low + 0.02, D1);
  if (lod < 2) { paint([0.06, 0.055, 0.05], 1); for (const q of [3, 7, 10, 13, 17]) { const s = c0 + q * pitch, y = (d: number) => F - ((d - D0) / RUN) * rise; for (const h of [0.45, 0.92]) k.bar('iron', [s, y(D0) + h, D0], [s, y(D1) + h, D1], 0.045); for (let i = 0; i <= 4; i++) { const d = D0 + ((D1 - D0) * i) / 4; k.bar('iron', [s, y(d) - 0.1, d], [s, y(d) + 0.92, d], 0.05); } } }
  // the corner pavilions: a rusticated foot, a tall arched niche between pilasters
  for (const [a, b, out] of PAV) {
    const c = (a + b) / 2, r = 1.55, ny0 = F + 0.7, ny1 = 11, w3: [number, number][] = [[c - 1.75, 0.95], [c, 1.5], [c + 1.75, 0.95]], w0 = 15.5, w1 = 19; paint(STONE, 0.9); k.f = { ...fr, ox: fr.ox + fr.nx * out, oz: fr.oz + fr.nz * out };
    k.wall('limestone', a, b, FOOT, F, 0, [0.6, 0.6, 0.85, 0.85]); t.wallWithHoles(k, S, a, b, F, C1, lod === 2 ? [] : [{ s0: c - r, s1: c + r, y0: ny0, y1: ny1, arch: true }]);
    if (lod < 2) { // the niche: a half cylinder under a coffered half dome, empty
      const M = lod ? 8 : 14, V = lod ? 4 : 6, P = (i: number, j: number): V3 => { const h = Math.PI * (1 - i / M), v = (j / V) * (Math.PI / 2); return [c + Math.cos(h) * Math.cos(v) * r, ny1 + Math.sin(v) * r, -Math.sin(h) * Math.cos(v) * r]; };
      for (let i = 0; i < M; i++) { const A = P(i, 0), B = P(i + 1, 0), m = Math.PI * (1 - (i + 0.5) / M), n: V3 = [-Math.cos(m), 0, Math.sin(m)]; paint(STONE, 0.5 + 0.2 * Math.abs(Math.cos(m))); k.poly(S, [[A[0], ny0, A[2]], [B[0], ny0, B[2]], B, A], n, [0.75, 0.75, 1, 1]);
        for (let j = 0; j < V; j++) { const q = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], e = ((j + 0.5) / V) * (Math.PI / 2), nd: V3 = [-Math.cos(m) * Math.cos(e), -Math.sin(e), Math.sin(m) * Math.cos(e)]; paint(STONE, 0.52); k.poly(S, j === V - 1 ? q.slice(0, 3) : q, nd);
          if (j < V - 1) { const g = q.reduce((u, v) => [u[0] + v[0] / 4, u[1] + v[1] / 4, u[2] + v[2] / 4] as V3, [0, 0, 0] as V3); paint(DARK, 0.34); k.poly(S, q.map((v): V3 => [g[0] + (v[0] - g[0]) * 0.62 + nd[0] * 0.015, g[1] + (v[1] - g[1]) * 0.62 + nd[1] * 0.015, g[2] + (v[2] - g[2]) * 0.62 + nd[2] * 0.015]), nd); } } }
      paint(STONE, 0.85); k.poly(S, [...Array.from({ length: M + 1 }, (_, i): V3 => { const p = P(M - i, 0); return [p[0], ny0, p[2]]; })], [0, 1, 0]); k.box(S, c - r - 0.5, c + r + 0.5, ny0 - 0.3, ny0, 0, 0.22, ['back']);
      paint([0.16, 0.15, 0.14], 1); const NAME = 'UNITED STATES POST OFFICE', nh = Math.min(0.42, (0.42 * (b - a - 4)) / lettersWidth(NAME, 0.42, 0.12)); letters(k, 'paint', NAME, c, 14.3, 0.01, nh, 0.01, 2, 0.12);
    }
    // the triple window over it, a panel in the attic over that
    for (const [m, w] of w3) { k.rgb = t.glassRGB(rnd() < 0.4, rnd(), w / 2, 99); k.uvMap = (s, y) => [s - m, y - w0]; k.wall('glass', m - w / 2, m + w / 2, w0, w1, 0.02); k.rgb = null; k.uvMap = null; if (lod < 2) { paint(BRONZE, 1); k.box('paint', m - w / 2, m + w / 2, (w0 + w1) / 2 - 0.05, (w0 + w1) / 2 + 0.05, 0.02, 0.09, ['back', 'left', 'right']); paint(STONE, 0.92); for (const q of [-1, 1]) k.box(S, m + q * (w / 2 + 0.1) - 0.1, m + q * (w / 2 + 0.1) + 0.1, w0, w1, 0, 0.2, ['back', 'bottom', 'top']); } }
    if (lod < 2) { paint(STONE, 0.95); k.box(S, c - 2.6, c + 2.6, w1, w1 + 0.3, 0, 0.26, ['back'], 1, 0.5); k.box(S, c - 2.6, c + 2.6, w0 - 0.3, w0, 0, 0.26, ['back'], 1, 0.5); }
    paint(STONE, 0.95); for (const q of [a + 0.95, b - 0.95]) { k.box(S, q - 0.7, q + 0.7, F, C1, 0, 0.35, ['back', 'top', 'bottom'], 1, 0.8); if (lod < 2) { k.box(S, q - 0.85, q + 0.85, C1 - 0.3, C1, 0, 0.6, ['back', 'top'], 0.9, 0.6); k.box(S, q - 0.85, q + 0.85, F, F + 0.6, 0, 0.5, ['back', 'bottom']);
      for (const [y, h, n] of [[C1 - 1.75, 0.75, 4], [C1 - 1.15, 0.85, 3]] as const) for (let i = 0; i < n; i++) { const m = q - 0.7 + ((i + 0.5) * 1.4) / n, u = 0.6 / n; paint(STONE, 0.9); k.poly(S, [[m - u, y, 0.36], [m + u, y, 0.36], [m + u, y + h * 0.75, 0.46], [m - u, y + h * 0.75, 0.46]], [0, 0.1, 1], [0.6, 0.6, 1, 1]); k.poly(S, [[m - u, y + h * 0.75, 0.46], [m + u, y + h * 0.75, 0.46], [m + u * 0.4, y + h, 0.62], [m - u * 0.4, y + h, 0.62]], [0, -0.2, 1], 1.1); } } }
    paint(STONE, 0.8); k.poly(S, [[a, FOOT, 0], [a, FOOT, -out], [a, C1, -out], [a, C1, 0]].reverse() as V3[], [-1, 0, 0]); k.poly(S, [[b, FOOT, 0], [b, FOOT, -out], [b, C1, -out], [b, C1, 0]], [1, 0, 0]); k.f = fr;
  }
  for (const [a, b] of [[0, PAV[0][0]], [PAV[0][1], c0], [c1, PAV[1][0]], [PAV[1][1], L]]) if (b - a > 0.05) { paint(STONE, 0.85); k.wall(S, a, b, FOOT, C1, 0, [0.65, 0.65, 0.95, 0.95]); }
  if (lod < 2) { // forty years of weather: under the cornice, down the pavilions from every ledge, on the back wall between the windows, down the cheek blocks
    for (const [a, b, out] of PAV) { const c = (a + b) / 2; k.f = { ...fr, ox: fr.ox + fr.nx * out, oz: fr.oz + fr.nz * out }; run(k, a + 1.7, c - 2.4, 13.5 - rnd() * 3, C1, 0.7, 0.012); run(k, c + 2.4, b - 1.7, 13 - rnd() * 3, C1, 0.75, 0.012); run(k, c - 2.4, c + 2.4, 12.8, w0Foot, 0.5, 0.012); run(k, a, b, 0.4, F, 0.4, 0.02); k.f = fr; }
    for (let i = 0; i < N - 2; i++) if (rnd() < 0.8) { const c = c0 + (i + 1.5) * pitch; run(k, c - 0.9, c + 0.9, C1 - 6 - rnd() * 5, C1 - 0.4, 0.55 + rnd() * 0.35, DEEP + 0.012); }
    for (let i = 0; i < 10; i++) { const a = (i * L) / 10; run(k, a, a + L / 10, C1 + 1.4, E1 - 1.3, 0.3 + rnd() * 0.35, 0.99); }
    for (const [a, b] of [[c0 - 2.6, c0], [c1, c1 + 2.1]]) { run(k, a, b, 0.3, F, 0.6, D1 * 0.52 + 0.012); run(k, a, b, -0.6, F * 0.5, 0.6, D1 + 0.312); }
  }
  // entablature, the line of capitals across it, cornice, attic
  paint(STONE, 0.92); k.box(S, 0, L, C1, C1 + 1.35, 0, 0.95, ['back'], 0.9, 0.5); k.box(S, 0, L, C1 + 1.35, E1 - 1.3, 0, 0.98, ['back'], 0.95, 0.9);
  if (lod < 2) { paint(DARK, 0.55); for (const y of [0.45, 0.9]) k.box(S, 0, L, C1 + y, C1 + y + 0.05, 0.9, 1.0, ['back']); const h0 = 0.92, W = c1 - c0 - 1.5, h = (h0 * W) / Math.max(W, lettersWidth(LINE, h0, 0.1)); paint([0.09, 0.08, 0.07], 1); letters(k, 'paint', LINE, (c0 + c1) / 2, C1 + 1.35 + (E1 - 1.3 - C1 - 1.35 - h) / 2, 0.985, h, 0.01, 2, 0.1);
    paint(STONE, 0.75); const n = Math.round(L / 0.9); for (let i = 0; i < n; i++) { const s = ((i + 0.5) * L) / n; k.box(S, s - 0.2, s + 0.2, E1 - 1.3, E1 - 0.85, 0.9, 1.55, ['back', 'top'], 0.8, 0.5); } }
  paint(STONE, 0.95); k.box(S, -0.3, L + 0.3, E1 - 0.85, E1, 0, 2.0, ['back'], 1, 0.4); paint(STONE, 0.9); k.box(S, 0, L, E1, TOP, -0.5, 0.35, ['top', 'bottom'], 0.95, 0.8); k.box(S, 0, L, TOP - 0.3, TOP + 0.12, -0.55, 0.6, ['bottom'], 1, 0.6);
  // the attic: a square window over every bay, a flat strip over every column, inscribed panels on the pavilions, a crest of palmettes
  for (let i = 0; i < N; i++) { const c = c0 + (i + 0.5) * pitch, w = 1.5, y0 = E1 + 1.05, y1 = E1 + 3.1; k.rgb = t.glassRGB(rnd() < 0.3, rnd(), w / 2, 99); k.uvMap = (s, y) => [s - c, y - y0]; k.wall('glass', c - w / 2, c + w / 2, y0, y1, 0.365); k.rgb = null; k.uvMap = null; if (lod === 2) continue;
    paint(BRONZE, 1); k.box('paint', c - w / 2, c + w / 2, (y0 + y1) / 2 - 0.05, (y0 + y1) / 2 + 0.05, 0.36, 0.42, ['back', 'left', 'right']); paint(STONE, 0.92); for (const q of [-1, 1]) k.box(S, c + q * (w / 2 + 0.13) - 0.13, c + q * (w / 2 + 0.13) + 0.13, y0, y1, 0.35, 0.5, ['back', 'bottom', 'top']); k.box(S, c - w / 2 - 0.26, c + w / 2 + 0.26, y1, y1 + 0.22, 0.35, 0.55, ['back'], 1, 0.5); k.box(S, c - w / 2 - 0.3, c + w / 2 + 0.3, y0 - 0.2, y0, 0.35, 0.56, ['back'], 1, 0.5);
    paint(STONE, 0.97); k.box(S, c + pitch / 2 - 0.5, c + pitch / 2 + 0.5, E1, TOP - 0.3, 0.35, 0.45, ['back', 'bottom', 'top']); }
  for (const [a, b] of PAV) { paint(STONE, 0.95); k.box(S, a, b, E1, TOP - 0.3, 0.35, 0.85, ['back', 'bottom'], 1, 0.7); if (lod < 2) { paint(STONE, 0.72); k.wall(S, a + 2.2, b - 2.2, E1 + 0.8, TOP - 0.9, 0.86, [0.85, 0.85, 1, 1]); paint(STONE, 0.58); for (let i = 0; i < 4; i++) { const w = (b - a - 6.2) * (i === 3 ? 0.55 : 0.92 + (i % 2) * 0.08), m = (a + b) / 2, y = TOP - 1.45 - i * 0.56; for (let q = 0; q < 14; q++) if ((q * 7 + i * 3) % 5) k.wall(S, m - w / 2 + (q * w) / 14, m - w / 2 + ((q + 0.72) * w) / 14, y, y + 0.26, 0.865); } } }
  if (lod < 2) { const n = Math.round(L / (lod ? 1.7 : 1.15)); for (let i = 0; i < n; i++) { const c = ((i + 0.5) * L) / n, big = i % 2 ? 0.75 : 1; paint(STONE, 0.95); const leaf = ([[-0.16, 0], [0.16, 0], [0.34, 0.36], [0.17, 0.62], [0, 0.78], [-0.17, 0.62], [-0.34, 0.36]] as [number, number][]).map(([x, y]): V3 => [c + x * big, TOP + 0.12 + y * big, 0.45]); k.poly(S, leaf, [0, 0, 1], 1); k.poly(S, [...leaf].reverse(), [0, 0, -1], 0.7); } }
  if (lod < 2) for (let i = 0; i < 14; i++) { const s0 = (i * L) / 14; k.rgb = [0.6 + rnd() * 0.35, L / 14, rnd()]; k.uvMap = (s, y) => [(s - s0) / (L / 14), (TOP - 0.45 - y) / 2]; k.wall('streak', s0, s0 + L / 14, E1 + 0.1, TOP - 0.45, 0.358); k.rgb = null; k.uvMap = null; }
  paint(null, 1);
}
const box = (p: P2[]): BuildingSpec['bbox'] => [Math.min(...p.map((v) => v[0])), Math.max(...p.map((v) => v[0])), Math.min(...p.map((v) => v[1])), Math.max(...p.map((v) => v[1]))];
const common = { name: 'General Post Office', address: '421 Eighth Avenue', gameId: 5491, collapse: 'faces' as const, seat: POST_RINGS[5491], blades: [], ownSigns: true, ownFoot: true };
/** the front's own little returns and jogs, so that the old shell is cut there too */
const JOGS: [P2, P2][] = [[[-909.25, -685.2], [-908.5, -687.1]], [[-908.5, -687.1], [-908.5, -699.7]], [[-909.25, -699.7], [-909.3, -788.3]], [[-908.7, -788.9], [-908.7, -800.9]], [[-909.4, -800.9], [-909.4, -803.2]]];
/** 31st, 33rd and Ninth: pilasters over a plain foot, three tiers of windows */
const floors: FloorSpec[] = [{ kind: 'single', h: F, mat: 'limestone', trim: S, w: 1.7, sill: 1.5, head: 3.7, courseAbove: 0.4 }, { kind: 'single', h: 7.6, mat: S, trim: S, w: 2.1, sill: 0.9, head: 6.6 }, { kind: 'single', h: 4.6, mat: S, trim: S, w: 2.1, sill: 0.7, head: 3.7 }, { kind: 'single', h: 3.9, mat: S, trim: S, w: 2.1, sill: 0.6, head: 3.1 }];
const wall = (id: string, gameId: number, runs: [P2, P2][]): BuildingSpec => ({ ...common, id, gameId, seat: POST_RINGS[gameId], bbox: box(runs.flat()), floors, cornice: { h: E1 - 20.8, proj: 1.5, frieze: S, corbel: S, cap: S }, roofH: E1, reveal: 0.45, heads: 'lintel', tint: { limestone_smooth: STONE, limestone: [0.8, 0.795, 0.86] },
  piers: { fromFloor: 1, toFloor: 3, mat: S, w: 1.3, proj: 0.38 }, phase: 2, faces: runs.map(([a, b]): FaceSpec => ({ a, b, kind: 'street', bay: 5.3, margin: 0.83 })) });
/** the attic over a side wall: set back on the cornice, a square window over every bay, a coping level with the front's */
const attic = (w: BuildingSpec): BuildingSpec => ({ ...w, id: `${w.id}_attic`, floors: [{ kind: 'single', h: 0.12 }], cornice: { h: 0, proj: 0 }, roofH: TOP, piers: undefined, faces: [],
  build: (k, oy, lod, t) => { begin(k, lod, t, w.gameId! + w.faces.length); for (const f of w.faces) { const { fr, L } = t.frameFor(f.a, f.b, oy); k.f = fr; k.resetState(); paint(STONE, 0.9); k.box(S, 0, L, E1 - 0.1, TOP, -0.5, 0.2, ['top', 'bottom'], 0.95, 0.8); k.box(S, 0, L, TOP - 0.3, TOP + 0.12, -0.55, 0.45, ['bottom'], 1, 0.6); const n = Math.round((L - 1.66) / 5.3); if (n < 1) continue;
    for (let i = 0; i < n; i++) { const c = 0.83 + ((i + 0.5) * (L - 1.66)) / n, y0 = E1 + 1.05, y1 = E1 + 3.1; k.rgb = t.glassRGB(rnd() < 0.25, rnd(), 0.75, 99); k.uvMap = (s, y) => [s - c, y - y0]; k.wall('glass', c - 0.75, c + 0.75, y0, y1, 0.215); k.rgb = null; k.uvMap = null; if (lod === 2) continue; paint(STONE, 0.94); for (const q of [-1, 1]) k.box(S, c + q * 0.88 - 0.13, c + q * 0.88 + 0.13, y0, y1, 0.2, 0.34, ['back', 'bottom', 'top']); k.box(S, c - 1.05, c + 1.05, y1, y1 + 0.2, 0.2, 0.38, ['back'], 1, 0.5); k.box(S, c - 1.05, c + 1.05, y0 - 0.2, y0, 0.2, 0.38, ['back'], 1, 0.5); } } paint(null, 1); },
  proxy: (k, oy, t) => { for (const f of w.faces) { const { fr, L } = t.frameFor(f.a, f.b, oy); k.f = fr; k.box('shadow', 0.1, L - 0.1, E1 - 0.2, TOP, -0.45, 0.1, ['bottom']); } } });
export const POST: Record<string, BuildingSpec> = Object.fromEntries(([
  { ...common, id: 'post_front', bbox: box([A, B, [-900, -744]]), floors: [{ kind: 'single', h: 0.12 }], cornice: { h: 0, proj: 0 }, roofH: TOP, reveal: 0, tint: { limestone: STONE }, faces: JOGS.map(([a, b]): FaceSpec => ({ a, b, kind: 'street' })), build: front,
    proxy: (k: Kit, oy: number, t: FacadeTools) => { const { fr, L } = t.frameFor(A, B, oy); k.f = fr; const p = (COL[1] - COL[0]) / N; k.wall('shadow', COL[0], COL[1], F, C1 + 0.2, DEEP - 0.2); for (let i = 0; i < N; i++) { const s = COL[0] + (i + 0.5) * p; k.box('shadow', s - 0.45, s + 0.45, F, C1 + 0.1, -0.45, 0.45, ['top', 'bottom']); }
      for (const [a, b] of [[0, COL[0]], [COL[1], L]]) k.box('shadow', a, b, FOOT, C1 + 0.1, DEEP - 0.2, -1.5, ['bottom']); k.box('shadow', 0, L, C1 + 0.1, E1 - 0.9, DEEP - 0.2, 0.85, []); k.box('shadow', -0.2, L + 0.2, E1 - 0.8, E1 - 0.05, -0.3, 1.9, []); k.box('shadow', 0, L, E1 - 0.1, TOP + 0.15, -0.5, 0.25, ['bottom']); } },
  wall('post_33e', 5491, [[[-909.2, -803.2], [-926.7, -803.15]], [[-926.7, -801.03], [-1010.9, -801.03]]]), wall('post_31e', 5491, [[[-1010.6, -686.6], [-925.9, -686.95]], [[-925.9, -685.2], [-909.2, -685.2]]]),
  wall('post_33w', 5490, [[[-1010.9, -799.95], [-1031, -800]], [[-1031, -801.1], [-1137.2, -800.9]]]), wall('post_31w', 5490, [[[-1137, -686.6], [-1030.3, -686.5]], [[-1030.3, -687.5], [-1010.6, -687.5]]]), wall('post_9th', 5490, [[[-1137.2, -800.9], [-1137, -686.6]]]),
] as BuildingSpec[]).flatMap((s) => (s.build ? [s] : [s, attic(s)])).map((s) => [s.id, s]));
export const POST_GROUPS: Record<string, string[]> = Object.fromEntries(Object.keys(POST).filter((id) => !id.endsWith('_attic')).map((id) => [id, POST[`${id}_attic`] ? [id, `${id}_attic`] : [id]]));
