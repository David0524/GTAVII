/**
 * The roof over an open subway stair: thin, flat and dark on slim posts, three bare bulbs under it, a dark board with white letters over the way in. After a color slide of 1965
 * of the south end of Greeley Square (building research 1, docs/research/buildings/834.json: grade C, seen in 1965 only). The second board of the slide, for the Hudson
 * tubes, is left out: its words in 1974 are not known. Local like props.ts's `subway`: the stair goes down along -z from its open end at +z.
 */
import type { Kit, MatKey } from './kit';

type V3 = [number, number, number];
export type Letters = (k: Kit, mat: MatKey, text: string, s: number, y: number, d: number, h: number, thick: number, lod: 0 | 1 | 2, track?: number) => void;
/** the board's words */
export const COVERED_SIGN = 'INDEPENDENT SUBWAY';
export function stairRoof(k: Kit, lod: 0 | 1 | 2, W: number, L: number, letters: Letters) {
  const x = W / 2 + 0.34, z0 = -L / 2 - 0.3, z1 = L / 2 + 0.55, Y = 2.62, IRON: V3 = [0.05, 0.062, 0.05], BOARD: V3 = [0.028, 0.034, 0.03], G = k.grime; k.uvMap = null; k.rgb = null;
  k.col = IRON; k.grime = 0.85; k.box('roofkit', -x, x, Y, Y + 0.09, z0, z1, ['top'], 1, 0.55); k.col = [0.04, 0.038, 0.034]; k.poly('roofkit', [[-x, Y + 0.09, z1], [x, Y + 0.09, z1], [x, Y + 0.09, z0], [-x, Y + 0.09, z0]], [0, 1, 0], [0.8, 1, 0.9, 1.1]); // tar on the deck
  k.col = IRON; for (const e of [-1, 1]) k.box('roofkit', Math.min(e * x, e * (x - 0.04)), Math.max(e * x, e * (x - 0.04)), Y - 0.1, Y, z0, z1, ['top'], 0.9, 0.7); k.box('roofkit', -x, x, Y - 0.1, Y, z0, z0 + 0.04, ['top'], 0.9, 0.7);
  const px = W / 2 + 0.17, n = 3; for (const e of [-1, 1]) for (let i = 0; i < n; i++) { const z = z0 + 0.25 + ((z1 - z0 - 0.5) * i) / (n - 1); k.col = IRON; k.box('roofkit', e * px - 0.035, e * px + 0.035, 0, Y - 0.1, z - 0.035, z + 0.035, ['bottom', 'top'], 1, 0.6); if (lod < 2) { k.box('roofkit', e * px - 0.09, e * px + 0.09, 0, 0.02, z - 0.09, z + 0.09, ['bottom'], 0.7, 0.7); k.bar('roofkit', [e * px, Y - 0.42, z], [e * (px - 0.3), Y - 0.02, z], 0.03); } }
  for (let i = 0; i < 3; i++) { const z = z0 + ((i + 0.5) * (z1 - z0)) / 3; k.col = [0.1, 0.09, 0.075]; k.lathe('roofkit', [0, Y - 0.09, z], [0, 1, 0], [[0.045, 0], [0.05, 0.09]], 8, [true, false]); k.col = [1.5, 1.1, 0.62]; k.lathe('globe', [0, Y - 0.2, z], [0, 1, 0], [[0, 0], [0.05, 0.035], [0.045, 0.075], [0.02, 0.115]], lod === 2 ? 5 : 9, [false, false]); }
  // the board across the open end, lettered to both sides; its paint chalky, a rust line under the bolts
  k.col = BOARD; k.box('roofkit', -x, x, Y - 0.34, Y + 0.12, z1 - 0.02, z1 + 0.03, [], 1, 0.75); if (lod < 2) { k.col = [0.4, 0.39, 0.35]; for (const y of [Y - 0.32, Y + 0.085]) k.wall('roofkit', -x + 0.03, x - 0.03, y, y + 0.014, z1 + 0.032); }
  k.col = [0.62, 0.6, 0.53]; letters(k, 'roofkit', COVERED_SIGN, 0, Y - 0.17, z1 + 0.032, 0.125, 0.004, 2, 0.07);
  k.col = null; k.grime = G;
}
