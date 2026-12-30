/**
 * Three open phone stalls in one row, as they stood at Broadway and 34th Street in May 1973 (National Archives 412-DA-5782, seen by building research 2):
 * no doors, dark side walls that end above the knee, thin pale metal edges, a lit white box with the word over each. No company's mark. The measures are
 * GUESSED from people beside them. Same frame as the single payphone: front to local +z.
 */
import type { Kit } from '../exteriors/kit';
import { letters } from '../exteriors/props';

type V3 = [number, number, number];
export const STALL_W = 0.78, /** half the row */ HALF = STALL_W * 1.5 + 0.02;
/** payphones of furniture.json that are such a row: [x, z]. The first is the photographed corner */
export const STALLS: [number, number][] = [[-367.76, -919.97]];
export const isStalls = (x: number, z: number) => STALLS.some(([a, b]) => Math.hypot(a - x, b - z) < 1);

export function phoneStalls(k: Kit, lod: 0 | 1 | 2) {
  const Y0 = 0.62, Y1 = 2.02, TOP = 2.32, B = -0.28, F = 0.3, ALU: V3 = [0.42, 0.42, 0.41], DARK: V3 = [0.045, 0.045, 0.048], WHITE: V3 = [0.62, 0.62, 0.58];
  // back wall on two posts, side walls between the callers, the roof
  k.col = ALU; k.grime = 0.85; for (const s of [-1, 0, 1]) k.box('paint', s * (HALF - 0.05) - 0.035, s * (HALF - 0.05) + 0.035, 0, Y0, B - 0.02, B + 0.05, ['top', 'bottom'], 0.9, 0.6);
  k.col = DARK; k.grime = 1; k.box('paint', -HALF, HALF, Y0, Y1, B - 0.03, B, []);
  for (let i = 0; i < 4; i++) { const x = (i - 1.5) * STALL_W; k.col = DARK; k.box('paint', x - 0.018, x + 0.018, Y0, Y1, B, F, ['back']); if (lod < 2) { k.col = ALU; k.box('paint', x - 0.022, x + 0.022, Y0 - 0.012, Y1, F, F + 0.012, ['back']); k.box('paint', x - 0.022, x + 0.022, Y0 - 0.012, Y0, B, F, ['back']); } }
  k.col = ALU; k.grime = 0.85; k.box('paint', -HALF, HALF, Y1, Y1 + 0.03, B - 0.03, F + 0.02, []); k.box('paint', -HALF, HALF, TOP, TOP + 0.02, B - 0.03, F + 0.02, ['bottom']);
  for (let i = 0; i < 3; i++) {
    const c = (i - 1) * STALL_W, w = STALL_W / 2 - 0.02;
    // the box: opal plastic with a tube inside, the newsstand lamp's cell of the papers atlas at an eighth of a tube's face (standLight.ts, lampFace)
    if (lod === 2) { k.col = WHITE; k.grime = 1; k.box('roofkit', c - w, c + w, Y1 + 0.03, TOP, B, F, ['bottom', 'top']); }
    else { k.rgb = [1, 1, 0.13]; k.uvMap = () => [0.969, 0.531]; k.poly('papers', [[c - w, Y1 + 0.03, F], [c + w, Y1 + 0.03, F], [c + w, TOP, F], [c - w, TOP, F]], [0, 0, 1]); k.poly('papers', [[c + w, Y1 + 0.03, B], [c - w, Y1 + 0.03, B], [c - w, TOP, B], [c + w, TOP, B]], [0, 0, -1]); if (i !== 1) { const x = c + (i - 1) * w, q: V3[] = [[x, Y1 + 0.03, F], [x, Y1 + 0.03, B], [x, TOP, B], [x, TOP, F]]; k.poly('papers', i === 2 ? q : q.reverse(), [i - 1, 0, 0]); } k.rgb = null; k.uvMap = null; }
    k.col = ALU; for (const s of [-1, 1]) k.box('paint', c + s * (w + 0.01) - 0.01, c + s * (w + 0.01) + 0.01, Y1 + 0.03, TOP, B, F + 0.006, ['back', 'top', 'bottom']);
    if (lod === 2) continue;
    k.col = [0.03, 0.08, 0.28]; letters(k, 'roofkit', 'PHONE', c, Y1 + 0.105, F + 0.001, 0.12, 0.002, 2, 0.12);
    // the set: black, the dial plate, the coin slots' bright head, handset and its armored cord, a shelf for the book
    k.col = [0.028, 0.028, 0.03]; k.box('paint', c - 0.11, c + 0.11, 1.2, 1.7, B, B + 0.14, ['back']); k.box('paint', c - 0.17, c - 0.125, 1.36, 1.62, B + 0.03, B + 0.13, ['back']);
    k.col = [0.4, 0.4, 0.39]; k.box('paint', c - 0.1, c + 0.1, 1.62, 1.695, B + 0.14, B + 0.146, ['back']); k.box('paint', c + 0.02, c + 0.08, 1.24, 1.3, B + 0.14, B + 0.147, ['back']); if (lod === 0) { k.lathe('paint', [c + 0.01, 1.48, B + 0.14], [0, 0, 1], [[0.062, 0], [0.062, 0.012], [0.03, 0.016]], 16, [false, true]); k.bar('paint', [c - 0.147, 1.36, B + 0.1], [c - 0.1, 1.1, B + 0.12], 0.012); k.bar('paint', [c - 0.1, 1.1, B + 0.12], [c - 0.03, 1.2, B + 0.13], 0.012); }
    k.col = ALU; k.grime = 0.8; k.box('paint', c - w, c + w, 0.98, 1.0, B, B + 0.26, ['back']); if (lod === 0 && i !== 1) { k.col = [0.3, 0.24, 0.08]; k.box('roofkit', c - 0.02, c + 0.2, 1.0, 1.045, B + 0.02, B + 0.24, ['back', 'bottom']); }
  }
  k.col = null; k.grime = 1;
}
