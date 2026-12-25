/** The Hotel Pennsylvania's Seventh Avenue entrance: six Ionic columns three storeys high under a plain entablature, a bronze marquee between
 *  the middle pair and over the walk. Stands on penn_base's face 2, round the ballroom door. */
import type { FacadeTools } from '../facade';
import type { Kit, MatKey } from '../kit';
import { begin, canopy, paint } from './mercys';

const M: MatKey = 'limestone_smooth', LIME: [number, number, number] = [0.78, 0.76, 0.74], SOOT: [number, number, number] = [0.6, 0.575, 0.55];
/** the round work: the same stone on the smooth set (block joints across a turned shaft made it read as a square pier) */
const R: MatKey = 'sash', ROUND: [number, number, number] = [2.15, 2.62, 3.4], ROUND_SOOT: [number, number, number] = [1.6, 1.9, 2.4];
/** the columns' centres stand D out from the wall */
const D = 1.25, SHAFT0 = 1.35, SHAFT1 = 11.1, CAP = 11.95, TOP = 14.6;

export function hotelPortico(a: [number, number], b: [number, number], c: number, STEP: number) {
  return (k: Kit, oy: number, lod: 0 | 1 | 2, t: FacadeTools) => {
    begin(k, lod, t, 4138); const { fr } = t.frameFor(a, b, oy); k.f = fr; k.resetState();
    const W = STEP * 2.5 + 0.95, seg = lod === 2 ? 6 : lod ? 12 : 24;
    for (let i = 0; i < 6; i++) {
      const s = c + (i - 2.5) * STEP; paint(ROUND, 0.72);
      k.box(R, s - 0.75, s + 0.75, -0.5, 0.95, D - 0.75, D + 0.75, ['back', 'bottom'], 0.8, 0.5); // plinth, darkest at the walk
      if (lod < 2) { paint(ROUND, 0.7); k.lathe(R, [s, 0.95, D], [0, 1, 0], [[0.72, 0], [0.74, 0.1], [0.66, 0.17], [0.63, 0.25], [0.68, 0.31], [0.66, 0.4]], seg, [false, false]); }
      paint(ROUND, 0.86); k.lathe(R, [s, lod === 2 ? 0.95 : SHAFT0, D], [0, 1, 0], lod === 2 ? [[0.56, 0], [0.48, SHAFT1 - 0.95]] : [[0.57, 0], [0.57, 3.2], [0.535, 6.6], [0.48, SHAFT1 - SHAFT0]], seg, [false, false]);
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
    canopy(c, STEP * 2 + 1.7, 4.1, 3.9, 'HOTEL PENNSYLVANIA');
  };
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
