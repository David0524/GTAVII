/** Two fronts of W 28th St whose middle isn't flat (building research 1 and 2, EAST_HELP.md): 47 (2501), cream iron and brick of 1892: the middle stands forward on floors 2 to 4 with one wide window
 *  between fluted half columns, a garland band between the floors, one narrow window each side (color photograph of 2019 in the landmark report LP-2626: confidence B); 43 (169): a dark wooden bay window
 *  over the shop, nearly as wide as the house, with slanting cream sides (tax photograph of the 1980s: C). Drawn over the row kit's front. */
import type { BuildingSpec, FacadeTools } from '../facade';
import type { Kit } from '../kit';
type V3 = [number, number, number]; type Lod = 0 | 1 | 2;
const CREAM: V3 = [0.42, 0.385, 0.31], WOOD: V3 = [0.075, 0.055, 0.042], DARK: V3 = [0.085, 0.08, 0.075];
const rnd = (a: number) => { const v = Math.sin(a * 12.9898 + 4.1) * 43758.5453; return v - Math.floor(v); };
/** a sash with its own frame at depth d in the current frame */
function pane(k: Kit, t: FacadeTools, s0: number, s1: number, y0: number, y1: number, d: number, col: V3, lod: Lod, seed: number, rail = 0.5) {
  const c = (s0 + s1) / 2; k.col = null; k.rgb = t.glassRGB(rnd(seed) < 0.3, rnd(seed + 1), (s1 - s0) / 2, rnd(seed + 2) < 0.5 ? (y1 - y0) * 0.6 : 99, 0); k.uvMap = (s, y) => [s - c, y - y0]; k.wall('glass', s0, s1, y0, y1, d + 0.004); k.rgb = null; k.uvMap = null; if (lod === 2) return;
  k.col = col; k.grime = 0.95; for (const [a, b, p, q] of [[s0, s0 + 0.07, y0, y1], [s1 - 0.07, s1, y0, y1], [s0, s1, y0, y0 + 0.08], [s0, s1, y1 - 0.08, y1], [s0, s1, y0 + (y1 - y0) * rail - 0.03, y0 + (y1 - y0) * rail + 0.03]]) k.box('paint', a, b, p, q, d, d + 0.05, ['back']);
}
type Draw = (k: Kit, lod: Lod, t: FacadeTools, spec: BuildingSpec, L: number) => void;
const levels = (s: BuildingSpec) => { let y = 0; return s.floors.map((f) => { const q = y; y += f.h; return q; }); };
const forward: Draw = (k, lod, t, spec, L) => {
  const Y = levels(spec), c = L / 2, w = 1.38, D = 0.42, y0 = Y[1] + 0.35, y1 = Y[4] - 0.1; k.resetState(); k.col = CREAM; k.grime = 0.95;
  k.box('paint', c - w, c + w, y0, y1, 0, D, ['back'], 1, 0.7); k.box('paint', c - w - 0.14, c + w + 0.14, y1, y1 + 0.26, 0, D + 0.2, ['back'], 1, 0.5); if (lod < 2) for (const e of [-1, 0, 1]) k.box('paint', c + e * (w - 0.25) - 0.13, c + e * (w - 0.25) + 0.13, y0 - 0.5, y0, 0, 0.3, ['back', 'top'], 0.8, 0.5);
  for (const i of [1, 2, 3]) { const f = spec.floors[i], a = Math.max(y0 + 0.25, Y[i] + 0.72), b = Y[i] + f.h - 0.62; pane(k, t, c - w + 0.42, c + w - 0.42, a, b, D, DARK, lod, i * 7.7, 0.55); k.resetState(); k.col = CREAM; if (lod === 2) continue;
    for (const e of [-1, 1]) { const s = c + e * (w - 0.2); k.grime = 1; k.cyl('paint', s, D, a, b, 0.13, 0.12, 10, [false, false]); k.grime = 0.55; for (const q of [-0.07, 0, 0.07]) k.box('paint', s + q - 0.009, s + q + 0.009, a + 0.12, b - 0.12, D + 0.09, D + 0.128, ['back']); k.grime = 0.95; k.box('paint', s - 0.18, s + 0.18, a - 0.14, a, D, D + 0.2, ['back']); k.box('paint', s - 0.18, s + 0.18, b, b + 0.15, D, D + 0.2, ['back']); }
    // the garland band: swags as three small drops between two rails
    if (i < 3) { const g = b + 0.24, h = 0.42; k.box('paint', c - w, c + w, g - 0.05, g, D, D + 0.07, ['back']); k.box('paint', c - w, c + w, g + h, g + h + 0.06, D, D + 0.1, ['back']); for (let j = 0; j < 3; j++) { const x = c + (j - 1) * 0.72, arc = (r: number, d: number): V3[] => Array.from({ length: 7 }, (_, n) => { const v = (2 * n) / 6 - 1; return [x + v * 0.3, g + 0.12 + 0.2 * v * v + r, D + d]; }); k.grime = 0.9; k.strip('paint', arc(-0.05, 0.05), arc(0.05, 0.05)); k.poly('paint', [[x - 0.05, g + 0.1, 0.07 + D], [x + 0.05, g + 0.1, 0.07 + D], [x, g + 0.33, 0.03 + D]], [0, 0, 1]); } } }
  k.resetState();
};
const bayWindow: Draw = (k, lod, t, spec, L) => {
  const Y = levels(spec), y0 = Y[1] + 0.18, y1 = Y[2] - 0.3, a = 0.42, b = L - 0.42, D = 0.85, C = 0.8, P: [number, number][] = [[a, 0], [a + C, D], [b - C, D], [b, 0]], f0 = k.f; k.resetState();
  k.col = WOOD; k.grime = 0.9; for (const [y, n] of [[y0, -1], [y1, 1]]) k.poly('paint', (n > 0 ? P : [...P].reverse()).map(([s, d]): V3 => [s, y, d]).reverse(), [0, n, 0], n > 0 ? 0.9 : 0.45);
  P.slice(0, 3).forEach((p, i) => { const q = P[i + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]), ts = (q[0] - p[0]) / l, td = (q[1] - p[1]) / l, side = i !== 1, col = side ? CREAM : WOOD, n = side ? 1 : 3; k.f = { ox: f0.ox + f0.tx * p[0] + f0.nx * p[1], oy: f0.oy, oz: f0.oz + f0.tz * p[0] + f0.nz * p[1], tx: f0.tx * ts + f0.nx * td, tz: f0.tz * ts + f0.nz * td, nx: 0, nz: 0 }; k.f.nx = -k.f.tz; k.f.nz = k.f.tx;
    k.resetState(); k.col = col; k.grime = 0.95; k.wall('paint', 0, l, y0, y1, 0); for (let j = 0; j < n; j++) pane(k, t, (l * j) / n + 0.13, (l * (j + 1)) / n - 0.13, y0 + 0.75, y1 - 0.28, 0, col, lod, i * 9 + j, 0.6);
    k.resetState(); k.col = col; if (lod < 2) { for (let j = 0; j < n; j++) k.box('paint', (l * j) / n + 0.2, (l * (j + 1)) / n - 0.2, y0 + 0.16, y0 + 0.58, 0, 0.03, ['back']); k.box('paint', -0.02, l + 0.02, y1 - 0.16, y1 + 0.06, 0, 0.12, ['back']); k.box('paint', -0.02, l + 0.02, y0 - 0.04, y0 + 0.08, 0, 0.08, ['back']); } });
  k.f = f0; k.resetState();
};
export const BAYS28: Record<number, Draw> = { 2501: forward, 169: bayWindow };
export function bayPart(id: string, spec: BuildingSpec, gameId: number): BuildingSpec {
  const f = spec.faces[0], xs = [f.a[0], f.b[0]], zs = [f.a[1], f.b[1]], draw = BAYS28[gameId];
  return { id, name: 'bay window', address: spec.address, gameId, bbox: [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)], collapse: 'faces', floors: [{ kind: 'single', h: 0.1 }], cornice: { h: 0, proj: 0 }, roofH: spec.roofH, reveal: 0, faces: [], ownFar: true, ownSigns: true, blades: [], seat: spec.faces.flatMap((q) => [q.a, q.b]),
    build: (k, oy, lod, t, part) => { if (part === 'flood') return; const { fr, L } = t.frameFor(f.a, f.b, oy); k.f = fr; draw(k, part ? 2 : lod, t, spec, L); },
    proxy: (k, oy, t) => { const { fr, L } = t.frameFor(f.a, f.b, oy); k.f = fr; const Y = levels(spec); if (gameId === 2501) k.box('shadow', L / 2 - 1.38, L / 2 + 1.38, Y[1] + 0.35, Y[4], 0, 0.42, ['back']); else k.box('shadow', 0.8, L - 0.8, Y[1] + 0.18, Y[2] - 0.3, 0, 0.8, ['back']); } };
}
