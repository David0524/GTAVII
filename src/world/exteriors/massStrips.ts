/**
 * The walls of Metropolitan Life's south block as rebuilt in the 1950s, after the Park Service's photographs of November 1976 (docs/research 853): smooth stone,
 * the windows of nine storeys in upright strips two sashes wide, let in by a foot, ribbed dark metal between the floors; plain steps over them with small
 * paired windows; on the roof a windowless box that juts out over a dark band. The strips' spacing is measured off the photograph, about 2 in 5 of the wall.
 */
import { glassRGB, LOD } from './facade';
import type { Kit, MatKey } from './kit';
const LIME: MatKey = 'limestone_smooth', DARK: [number, number, number] = [0.045, 0.046, 0.048], METAL: [number, number, number] = [0.21, 0.21, 0.205];
const fract = (v: number) => v - Math.floor(v);
export function stripsWall(k: Kit, L: number, from: number, top: number, kind: 'strips' | 'steps' | 'box', st: number, seed: number, n: number) {
  const h = (q: number) => fract(Math.sin(seed * 3.17 + n * 11.3 + q * 5.731) * 43758.5), y0 = from < 1 ? -3 : from - 0.3; k.resetState();
  const soot = (a: number, b: number, y: number, len: number, str: number) => { k.rgb = [str, b - a, fract(a * 0.37 + y * 0.11)]; k.uvMap = (s, v) => [(s - a) / (b - a), (y - v) / len]; k.wall('streak', a, b, y - len, y, 0.006); k.rgb = null; k.uvMap = null; };
  const pane = (c: number, w: number, y: number, wh: number, d: number, q: number) => { k.rgb = glassRGB(q < 0.12, fract(q * 91.7), w / 2, fract(q * 13.1) < 0.4 ? wh * (0.55 + fract(q * 5.3) * 0.4) : 99, wh); k.uvMap = (s, v) => [s - c, v - y]; k.wall('glass', c - w / 2, c + w / 2, y, y + wh, d); k.rgb = null; k.uvMap = null; };
  const cap = () => { k.grime = 0.9; k.box(LIME, -0.02, L + 0.02, top - 0.22, top + 0.5, 0, 0.1, ['back'], 1, 0.7); if (LOD < 2 && L > 3) soot(0, L, top - 0.22, 4.5, 0.6); };
  if (kind === 'box') {
    k.grime = 0.7; k.col = DARK; k.wall('paint', 0.9, L - 0.9, y0, from + 1.35, -0.9); k.col = null; k.grime = 0.95; k.wall(LIME, 0, L, from + 1.3, top); k.grime = 0.5; k.poly(LIME, [[0, from + 1.3, 0], [0, from + 1.3, -0.95], [L, from + 1.3, -0.95], [L, from + 1.3, 0]], [0, -1, 0]); cap(); return;
  }
  const margin = 2.2, nb = L < 6 ? 0 : Math.max(1, Math.round((L - 2 * margin + 4.4) / 7.3)), bw = nb ? (L - 2 * margin) / nb : 0, W = 2.9, c0 = (c: number) => margin + (c + 0.5) * bw;
  if (kind === 'steps' || !nb) {
    k.grime = 1; k.wall(LIME, 0, L, y0, top);
    for (let i = Math.ceil((from + 0.2) / st); (i + 1) * st < top - 0.2; i++) for (let c = 0; c < nb; c++) { const s = c0(c), y = i * st + 1.0; pane(s - 0.65, 1.22, y, 1.5, 0.012, h(i * 37 + c * 7)); pane(s + 0.65, 1.22, y, 1.5, 0.012, h(i * 41 + c * 11 + 3)); if (LOD < 2) { k.grime = 0.8; k.box(LIME, s - 1.4, s + 1.4, y - 0.12, y, 0, 0.09, ['back'], 1, 0.5); } }
    cap(); return;
  }
  // the strips: from just over the granite foot to a plain band under the parapet
  const lo = 1.0, floors = Math.floor((top - 2.4) / st), hi = floors * st - 0.35, d = LOD === 2 ? 0.01 : -0.32;
  k.grime = 0.97; k.wall(LIME, 0, L, y0, lo); k.wall(LIME, 0, L, hi, top);
  for (let c = 0; c <= nb; c++) k.wall(LIME, c ? c0(c - 1) + W / 2 : 0, c < nb ? c0(c) - W / 2 : L, lo, hi);
  if (from < 1) { k.col = [0.42, 0.42, 0.44]; k.grime = 0.85; k.box('stone', 0, L, -0.6, 0.86, 0, 0.1, ['back', 'bottom'], 1, 0.7); k.col = null; } // light gray polished granite
  for (let c = 0; c < nb; c++) {
    const s = c0(c), a = s - W / 2, b = s + W / 2;
    if (LOD < 2) { k.grime = 0.72; k.poly(LIME, [[a, lo, 0], [a, lo, d], [a, hi, d], [a, hi, 0]], [1, 0, 0]); k.poly(LIME, [[b, lo, d], [b, lo, 0], [b, hi, 0], [b, hi, d]], [-1, 0, 0]); k.grime = 0.45; k.poly(LIME, [[a, hi, 0], [a, hi, d], [b, hi, d], [b, hi, 0]], [0, -1, 0]); k.grime = 0.85; k.poly(LIME, [[a, lo, 0], [b, lo, 0], [b, lo, d], [a, lo, d]], [0, 1, 0]); }
    k.col = DARK; k.grime = 0.9; k.wall('paint', a, b, lo, hi, d); k.col = null;
    for (let i = 0; i < floors; i++) {
      const y = i * st + 1.22, wh = Math.min(1.62, hi - y - 0.05); if (wh < 0.6) continue;
      for (const e of [-1, 1]) pane(s + e * 0.72, 1.3, y, wh, d + 0.012, h(100 + i * 37 + c * 7 + e));
      if (LOD < 2) { const r0 = y + wh + 0.08, r1 = Math.min(hi, (i + 1) * st + 1.16), R = r0 < 16 ? 5 : 3; if (r1 - r0 > 0.3) { k.col = METAL; k.grime = 0.9; for (const e of [-1, 1]) for (let q = 0; q < R; q++) { const x = s + e * 0.72 - 0.62 + ((q + 0.5) * 1.24) / R; k.wall('paint', x - 0.045, x + 0.045, r0, r1, d + 0.03, [0.7, 0.7, 1, 1]); } k.col = null; } }
    }
    if (LOD < 2) { k.col = METAL; k.grime = 0.95; k.box('paint', s - 0.045, s + 0.045, lo, hi, d, d + 0.1, ['back', 'top', 'bottom']); k.col = null; if (h(500 + c) < 0.7) soot(a - 0.5, b + 0.5, lo + 0.02, 0.8, 0.5); }
  }
  cap();
}
/** The clock tower's shaft after the 1960s: solid corners, on every side three groups of three windows let in between two slim piers, gray panels between the floors and
 *  a stone sill under every second one (the photographs of 1976). From `y0` to the frieze under the loggia; the wall over that is plain. */
export function towerShaft(k: Kit, L: number, y0: number, top: number, st: number, seed: number, n: number) {
  const h = (q: number) => fract(Math.sin(seed * 5.31 + n * 7.7 + q * 3.917) * 43758.5), corner = 4.2, pier = 1.35, W = (L - 2 * corner - 2 * pier) / 3, f0 = Math.ceil((y0 + 0.6) / st), f1 = Math.floor((top - 20) / st), lo = f0 * st, hi = f1 * st, d = LOD === 2 ? 0.01 : -0.4;
  k.resetState(1); k.wall(LIME, 0, L, y0, lo); k.wall(LIME, 0, L, hi, top); const a0 = (g: number) => corner + g * (W + pier);
  for (let g = 0; g <= 3; g++) k.wall(LIME, g ? a0(g - 1) + W : 0, g < 3 ? a0(g) : L, lo, hi);
  for (let g = 0; g < 3; g++) {
    const a = a0(g), b = a + W, w = W / 3;
    if (LOD < 2) { k.grime = 0.7; k.poly(LIME, [[a, lo, 0], [a, lo, d], [a, hi, d], [a, hi, 0]], [1, 0, 0]); k.poly(LIME, [[b, lo, d], [b, lo, 0], [b, hi, 0], [b, hi, d]], [-1, 0, 0]); k.grime = 0.45; k.poly(LIME, [[a, hi, 0], [a, hi, d], [b, hi, d], [b, hi, 0]], [0, -1, 0]); k.grime = 0.85; k.poly(LIME, [[a, lo, 0], [b, lo, 0], [b, lo, d], [a, lo, d]], [0, 1, 0]); }
    k.col = [0.15, 0.148, 0.14]; k.grime = 0.85; k.wall('paint', a, b, lo, hi, d); k.col = null;
    for (let i = f0; i < f1; i++) for (let c = 0; c < 3; c++) {
      const s = a + (c + 0.5) * w, q = h(i * 37 + g * 11 + c * 7), y = i * st + 0.95, wh = 2.15, hw = w / 2 - 0.16;
      k.rgb = glassRGB(q < 0.13, fract(q * 91.7), hw, fract(q * 13.1) < 0.4 ? wh * (0.55 + fract(q * 5.3) * 0.4) : 99, wh); k.uvMap = (x, v) => [x - s, v - y]; k.wall('glass', s - hw, s + hw, y, y + wh, d + 0.012); k.rgb = null; k.uvMap = null;
    }
    if (LOD < 2) { k.grime = 0.9; for (let i = f0; i < f1; i++) if (i % 2 === 0) k.box(LIME, a, b, i * st + 0.6, i * st + 0.9, d, d + 0.26, ['back', 'left', 'right'], 1, 0.6); for (const c of [1, 2]) k.box(LIME, a + c * w - 0.12, a + c * w + 0.12, lo, hi, d, d + 0.16, ['back', 'top', 'bottom'], 0.9, 0.85); }
  }
  k.resetState();
}
