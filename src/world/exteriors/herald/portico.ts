/** The Hotel Pennsylvania's Seventh Avenue entrance: six Ionic columns three storeys high under a plain entablature, a bronze marquee between
 *  the middle pair and over the walk. Stands on penn_base's face 2, round the ballroom door. */
import type { FacadeTools } from '../facade';
import type { Kit, MatKey } from '../kit';
import { letters } from '../props';
import { begin, canopy, paint } from './mercys';

const M: MatKey = 'limestone_smooth', LIME: [number, number, number] = [0.8, 0.765, 0.69], SOOT: [number, number, number] = [0.615, 0.58, 0.515];
/** the round work: the same stone on the smooth set (block joints across a turned shaft made it read as a square pier) */
/** smooth shafts of the wall's own limestone (photograph of 2002, docs/refs/exteriors.md) */
const R = M, ROUND = LIME, ROUND_SOOT = SOOT;
/** the columns' centres stand D out from the wall */
const D = 1.25, SHAFT0 = 0.85, SHAFT1 = 11.1, CAP = 11.95, TOP = 14.6;

export function hotelPortico(a: [number, number], b: [number, number], c: number, STEP: number) {
  return (k: Kit, oy: number, lod: 0 | 1 | 2, t: FacadeTools) => {
    begin(k, lod, t, 4138); const { fr } = t.frameFor(a, b, oy); k.f = fr; k.resetState();
    const W = STEP * 2.5 + 0.95, seg = lod === 2 ? 6 : lod ? 12 : 24;
    for (let i = 0; i < 6; i++) {
      const s = c + (i - 2.5) * STEP; paint(ROUND, 0.72);
      k.box(R, s - 0.75, s + 0.75, -0.5, 0.45, D - 0.75, D + 0.75, ['back', 'bottom'], 0.8, 0.5); // plinth, darkest at the walk
      if (lod < 2) { paint(ROUND, 0.7); k.lathe(R, [s, 0.45, D], [0, 1, 0], [[0.72, 0], [0.74, 0.1], [0.66, 0.17], [0.63, 0.25], [0.68, 0.31], [0.66, 0.4]], seg, [false, false]); }
      paint(ROUND, 0.86); k.lathe(R, [s, lod === 2 ? 0.45 : SHAFT0, D], [0, 1, 0], lod === 2 ? [[0.56, 0], [0.48, SHAFT1 - 0.45]] : [[0.57, 0], [0.57, 3.2], [0.535, 6.6], [0.48, SHAFT1 - SHAFT0]], seg, [false, false]);
      if (lod < 2) { // the capital: an egg course, a scroll at each side, the slab over them
        paint(ROUND_SOOT, 0.8); k.lathe(R, [s, SHAFT1, D], [0, 1, 0], [[0.48, 0], [0.55, 0.06], [0.5, 0.12], [0.62, 0.4]], seg, [false, false]);
        paint(ROUND, 0.78); for (const q of [-1, 1]) k.lathe(R, [s + q * 0.58, SHAFT1 + 0.36, D - 0.6], [0, 0, 1], lod ? [[0.27, 0], [0.27, 1.2]] : [[0.27, 0], [0.27, 0.1], [0.19, 0.6], [0.27, 1.1], [0.27, 1.2]], lod ? 8 : 16, [true, true]);
        if (!lod) { paint(ROUND_SOOT, 0.5); for (const q of [-1, 1]) k.lathe(R, [s + q * 0.58, SHAFT1 + 0.36, D + 0.6], [0, 0, 1], [[0.16, 0], [0.16, 0.015], [0.08, 0.015], [0.08, 0.05]], 12, [false, true]); }
      }
      paint(ROUND, 0.8); k.box(R, s - 0.72, s + 0.72, lod === 2 ? SHAFT1 : CAP - 0.32, CAP, D - 0.68, D + 0.68, [], 0.9, 0.6);
      // the pilaster behind it on the wall
      paint(LIME, 0.66); k.box(M, s - 0.5, s + 0.5, -0.5, CAP, 0, 0.2, ['back', 'top', 'bottom'], 0.8, 0.5);
    }
    // entablature: three stepped fasciae, a plain frieze, the cornice; open underneath, so its soffit is drawn
    const s0 = c - W, s1 = c + W, F = D + 0.62; paint(LIME, 0.86);
    k.box(M, s0, s1, CAP, CAP + 0.85, 0, F, ['back', 'top'], 0.8, 0.55); k.box(M, s0 - 0.05, s1 + 0.05, CAP + 0.85, TOP - 0.85, 0, F + 0.05, ['back', 'top'], 0.88, 0.8);
    if (lod < 2) { paint(SOOT, 0.7); for (const y of [0.28, 0.56]) k.box(M, s0 - 0.03, s1 + 0.03, CAP + y, CAP + y + 0.04, 0, F + 0.03, ['back']); const n = Math.round((s1 - s0) / 0.5); for (let i = 0; i < n; i++) { const s = s0 + ((i + 0.5) * (s1 - s0)) / n; k.box(M, s - 0.13, s + 0.13, TOP - 0.85, TOP - 0.55, F - 0.1, F + 0.28, ['back', 'top'], 0.8, 0.55); } }
    paint(LIME, 0.9); k.box(M, s0 - 0.1, s1 + 0.1, TOP - 0.85, TOP - 0.55, 0, F + 0.1, ['back', 'top'], 0.7, 0.6); k.box(M, s0 - 0.55, s1 + 0.55, TOP - 0.55, TOP, 0, F + 0.55, ['back'], 0.95, 0.4);
    // a balustrade over the cornice, the name in gilt on the frieze, four flags on slanted poles over the marquee
    if (lod < 2) {
      paint(LIME, 0.92); k.box(M, s0, s1, TOP, TOP + 0.18, F - 0.35, F + 0.05, ['bottom', 'back']); k.box(M, s0, s1, TOP + 0.95, TOP + 1.13, F - 0.37, F + 0.07, []);
      for (let i = 0; i < 6; i++) { const s = c + (i - 2.5) * STEP; k.box(M, s - 0.42, s + 0.42, TOP, TOP + 1.18, F - 0.4, F + 0.1, ['bottom']); if (i === 5) break; const n = Math.round((STEP - 0.84) / 0.34); for (let q = 0; q < n; q++) { const x = s + 0.42 + ((q + 0.5) * (STEP - 0.84)) / n; k.box(M, x - 0.075, x + 0.075, TOP + 0.18, TOP + 0.95, F - 0.24, F - 0.08, ['top', 'bottom'], 1, 0.7); } }
      const NAME = 'HOTEL PENNSYLVANIA', h = 0.5; paint([0.42, 0.3, 0.1], 1); letters(k, 'paint', NAME, c, CAP + 0.85 + (TOP - 0.85 - CAP - 0.85 - h) / 2, F + 0.06, h, 0.03, 2, 0.22);
      for (const i of [0.5, 1.5, 3.5, 4.5]) flag(k, c + (i - 2.5) * STEP, CAP - 2.6, D + 0.3, lod);
    }
    canopy(c, STEP * 2 + 1.7, 4.1, 3.9, 'HOTEL PENNSYLVANIA');
    // a row of bulbs along the marquee's edge (missions meet people under it; canopy() lays its light on the walk)
    if (lod < 2) { const w = STEP * 2 + 1.7, n = lod ? 26 : 40; paint([1.1, 0.88, 0.55], 1); for (const y of [4.13, 4.67]) for (let i = 0; i < n; i++) { const s = c - w / 2 + ((i + 0.5) * w) / n; k.box('globe', s - 0.035, s + 0.035, y - 0.03, y + 0.03, 3.9, 3.985, ['back', 'top', 'bottom']); } }
  };
}
/** a flag hanging off a pole that leans out over the walk: thirteen stripes falling in folds, the blue field at the pole's head */
export function flag(k: Kit, s: number, y: number, d: number, lod: 0 | 1 | 2) {
  const len = 4.4, up = 0.62, out = 0.785, P = (t: number): [number, number, number] => [s, y + t * len * up, d + t * len * out]; paint([0.5, 0.48, 0.42], 1); k.bar('paint', P(0), P(1), 0.055);
  const drop = 2.9, V = lod ? 3 : 6, at = (i: number, v: number): [number, number, number] => { const p = P(0.34 + (i / 13) * 0.62); return [p[0] + Math.sin(i * 0.95 + v * 2.2) * 0.13 * v + 0.12 * v, p[1] - v * drop * (1 - 0.1 * Math.sin(i * 0.5)), p[2] - v * 0.35]; };
  for (let i = 0; i < 13; i++) for (let j = 0; j < V; j++) { const v0 = j / V, v1 = (j + 1) / V, blue = i > 5 && v1 < 0.45, q = [at(i, v0), at(i + 1, v0), at(i + 1, v1), at(i, v1)], fold = 0.72 + 0.28 * Math.cos(i * 0.95 + v0 * 2.2);
    paint(blue ? [0.03, 0.045, 0.16] : i % 2 ? [0.62, 0.6, 0.55] : [0.42, 0.035, 0.04], fold); k.poly('paint', q, [-1, 0, 0]); k.poly('paint', [...q].reverse(), [1, 0, 0]); }
}
/** what it casts from: six plain shafts a little inside the lit ones, the entablature, the marquee */
export function porticoShadow(a: [number, number], b: [number, number], c: number, STEP: number) {
  return (k: Kit, oy: number, t: FacadeTools) => {
    k.f = t.frameFor(a, b, oy).fr; const W = STEP * 2.5 + 0.95, w = STEP + 0.85;
    for (let i = 0; i < 6; i++) { const s = c + (i - 2.5) * STEP; k.box('shadow', s - 0.33, s + 0.33, -0.5, CAP + 0.1, D - 0.33, D + 0.33, ['top', 'bottom']); }
    k.box('shadow', c - W + 0.04, c + W - 0.04, CAP + 0.05, TOP - 0.6, 0, D + 0.56, []); k.box('shadow', c - W - 0.5, c + W + 0.5, TOP - 0.5, TOP - 0.05, 0, D + 1.1, []);
    k.box('shadow', c - w + 0.05, c + w - 0.05, 4.15, 4.65, 0, 3.85, []);
  };
}

/** the staff's way in on W 33rd St: one bay walled up in the hotel's stone, a gray steel door set into it under a caged bulkhead lamp on a bracket, a sign,
 *  a time-worn step. The lamp burns after dusk and lights the wall and the walk under it. No picture of this door was found: a design of our own */
export function staffDoor(a: [number, number], b: [number, number], c: number) {
  return (k: Kit, oy: number, lod: 0 | 1 | 2, t: FacadeTools) => {
    begin(k, lod, t, 4139); const { fr } = t.frameFor(a, b, oy); k.f = fr; k.resetState();
    const p = k.w(c, 0, 0.6), g0 = t.groundAt(p[0], p[2]), g = g0 === null ? 0 : Math.max(-1.2, Math.min(1.2, g0 + 0.15 - oy)), s0 = c - 1.85, s1 = c + 1.85, d0 = c - 0.55, d1 = c + 0.55, top = g + 2.2, D = 0.3, GRAY: [number, number, number] = [0.13, 0.14, 0.14];
    paint(SOOT, 0.92); k.box(M, s0, d0, -1.8, 4.6, 0, D, ['back', 'bottom']); k.box(M, d1, s1, -1.8, 4.6, 0, D, ['back', 'bottom']); k.box(M, d0, d1, top, 4.6, 0, D, ['back', 'left', 'right'], 1, 0.4);
    paint(GRAY, 0.9); k.wall('roofkit', d0, d1, g - 0.05, top, 0.06); paint([0.3, 0.29, 0.27], 0.8); k.box('stone', d0 - 0.15, d1 + 0.15, g - 0.6, g + 0.1, 0, 0.5, ['back', 'bottom']);
    if (lod < 2) {
      paint([0.09, 0.095, 0.095], 1); for (const [u, v, y0, y1] of [[d0, d0 + 0.06, g + 0.1, top], [d1 - 0.06, d1, g + 0.1, top], [d0, d1, top - 0.06, top]]) k.box('roofkit', u, v, y0, y1, 0.06, 0.12, ['back']);
      paint([0.3, 0.29, 0.26], 1); k.wall('roofkit', d0 + 0.09, d1 - 0.09, g + 0.14, g + 0.42, 0.066); k.box('roofkit', d1 - 0.2, d1 - 0.14, g + 0.95, g + 1.2, 0.06, 0.12, ['back']); paint([0.02, 0.022, 0.024], 1); k.wall('roofkit', c - 0.16, c + 0.16, g + 1.45, g + 1.8, 0.066);
      paint([0.5, 0.47, 0.38], 1); k.box('roofkit', c - 0.57, c + 0.57, top + 0.12, top + 0.36, D, D + 0.03, ['back']); paint([0.05, 0.04, 0.035], 1); letters(k, 'roofkit', 'EMPLOYEES ONLY', c, top + 0.205, D + 0.033, 0.07, 0.004, 2, 0.12);
      paint([0.06, 0.06, 0.06], 1); k.bar('iron', [c, top + 1.15, D], [c, top + 1.2, D + 0.62], 0.04); k.lathe('roofkit', [c, top + 1.2, D + 0.62], [0, -1, 0], [[0.03, 0], [0.09, 0.05], [0.27, 0.2], [0.28, 0.23]], lod ? 10 : 18, [false, false]);
    }
    paint([1, 0.83, 0.55], 1); k.lathe('globe', [c, top + 1.06, D + 0.62], [0, -1, 0], [[0.05, 0], [0.09, 0.07], [0.08, 0.15], [0, 0.2]], lod ? 8 : 14, [false, false]);
    // its light: a pool on the walk, a wash down the stone (additive glow, off by day)
    if (lod < 2) { const y = top + 0.75, R = 1.45; k.rgb = [0.95, 0, 0]; k.uvMap = (q, v) => [(q - c) * 0.31, (v - y) * 0.31]; k.wall('halo', c - R, c + R, y - R, Math.min(4.58, y + R), D + 0.012); k.resetState(); }
    k.rgb = [1.25, 1.1, 0]; k.uvMap = (q, _y, d) => [q - c, 0.25 + Math.abs(d - 1) * 0.6]; t.pavePool(k, c - 3.2, c + 3.2, 0.3, 4.4); k.rgb = null; k.uvMap = null; k.resetState();
  };
}
