/** Blocks 778 and 779, W 28th to W 30th between Seventh and Eighth: the fur lofts between the station house, the furrier and the coffee house, plain made-up fronts until now. Building
 *  research 2's records (claude/building-research-74-west, docs/research/buildings/778 and 779): the eight tall lofts of 1925 to 1928 stand back above the seventh floor (confidence B from the environmental
 *  report, 1240 from the landmark study; how far each step goes back is mine), the low houses are in described.ts (C). Eighth Avenue's own fronts are exteriors 7's.
 *  The map's 4060, 4062, 4063 and 3948 stand where the photographs show parking lots or smaller houses: wrong until the map changes. */
import type { SetbackData, SetbackStyle, SetbackWall } from '../setback';
import { FRONTS_778 } from './fronts778';

type P2 = [number, number];
interface Step { /** height over the street */ top: number; front: number; side: number; back: number }
/** [building, depth of the lot, steps from the street wall up] */
const LOFTS: [number, number, Step[]][] = [
  [1962, 29.9, [{ top: 31, front: 0, side: 0, back: 0 }, { top: 46, front: 2.6, side: 1.6, back: 2 }, { top: 60.6, front: 4.6, side: 3.6, back: 6 }]],
  [2587, 29.9, [{ top: 32, front: 0, side: 0, back: 0 }, { top: 50, front: 3.4, side: 0, back: 2 }, { top: 66, front: 6.6, side: 4.2, back: 6 }]],
  [2130, 29.9, [{ top: 39, front: 0, side: 0, back: 0 }, { top: 48, front: 3, side: 0, back: 2 }, { top: 55.4, front: 6, side: 5, back: 7 }]],
  [1790, 29.9, [{ top: 40, front: 0, side: 0, back: 0 }, { top: 54, front: 3.4, side: 0, back: 3 }]],
  [1240, 26.6, [{ top: 31, front: 0, side: 0, back: 0 }, { top: 50, front: 3, side: 0, back: 1 }, { top: 70.9, front: 5.6, side: 5.5, back: 3 }]],
  [2465, 31.7, [{ top: 36, front: 0, side: 0, back: 0 }, { top: 47, front: 3, side: 0, back: 2 }, { top: 57.1, front: 6, side: 2, back: 6 }]],
  [877, 29.9, [{ top: 31, front: 0, side: 0, back: 0 }, { top: 41, front: 3, side: 2, back: 2 }, { top: 51.1, front: 6, side: 7, back: 6 }]],
  [1578, 29.9, [{ top: 31, front: 0, side: 0, back: 0 }, { top: 44, front: 3, side: 0, back: 1 }, { top: 55.6, front: 5.4, side: 2.6, back: 3 }]],
  [2614, 29.9, [{ top: 31, front: 0, side: 0, back: 0 }, { top: 42, front: 3, side: 0, back: 2 }, { top: 50.9, front: 5.6, side: 4.4, back: 6 }]],
];
/** the map's own outline of each (its whole block goes) */
const RINGS: Record<number, number[]> = {
  877: [-748.69, -578.2, -748.62, -561.11, -748.57, -548.22, -735.13, -548.23, -727.38, -548.23, -716.14, -548.24, -716.15, -551.29, -713.51, -551.29, -713.61, -578.22],
  1240: [-697.83, -499.44, -711.01, -499.43, -710.93, -480, -715.86, -480, -715.85, -475.82, -718.39, -475.82, -718.38, -472.76, -704.13, -472.77, -680.74, -472.79, -680.85, -499.45],
  1578: [-760.58, -578.19, -772.07, -578.18, -771.98, -555.3, -771.95, -548.21, -763.15, -548.21, -756.24, -548.22, -756.33, -570.98, -756.36, -578.19],
  1790: [-727.38, -548.23, -727.36, -541.79, -727.27, -518.26, -713.38, -518.27, -713.39, -519.26, -713.5, -548.24, -716.14, -548.24],
  2130: [-763.15, -548.21, -763.04, -518.24, -727.27, -518.26, -727.36, -541.79, -727.38, -548.23, -735.13, -548.23, -748.57, -548.22, -756.24, -548.22],
  2465: [-726.28, -499.42, -726.16, -467.61, -718.36, -467.62, -718.38, -472.76, -718.39, -475.82, -715.85, -475.82, -715.86, -480, -710.93, -480, -711.01, -499.43],
  2587: [-788.44, -548.2, -788.32, -518.22, -763.04, -518.24, -763.15, -548.21, -771.95, -548.21, -772.37, -548.21, -779.67, -548.2, -779.89, -548.2],
  2614: [-802.6, -578.16, -802.48, -548.19, -795.04, -548.19, -788.44, -548.2, -779.89, -548.2, -779.91, -555.3, -780, -578.18],
  1962: [-810.3, -548.18, -810.19, -518.83, -810.19, -518.21, -809.56, -518.21, -794.93, -518.22, -795.04, -548.19, -802.48, -548.19],
};
export const TOWERS_778: (SetbackData & { parts: number[] })[] = LOFTS.map(([id, deep, steps]) => {
  const f = FRONTS_778.find((q) => q.id === id)!, W = f.faces.map((q) => [[q[0], q[1]], [q[2], q[3]]] as [P2, P2]).sort((p, q) => { const x = W0(f.faces[0]); return (p[0][0] - q[0][0]) * x; });
  const A = W[0][0], B = W[W.length - 1][1], L = Math.hypot(B[0] - A[0], B[1] - A[1]), t: P2 = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], n: P2 = [-t[1], t[0]], r = (v: number) => +v.toFixed(2);
  const at = (s: number, d: number): P2 => [r(A[0] + t[0] * s - n[0] * d), r(A[1] + t[1] * s - n[1] * d)], rect = (q: Step): P2[] => [at(q.side, q.front), at(L - q.side, q.front), at(L - q.side, deep - q.back), at(q.side, deep - q.back)];
  const walls: SetbackWall[] = [], roofs: number[][] = []; steps.forEach((q, i) => { const p = rect(q), foot = i ? steps[i - 1].top : 0, side = q.side ? 1 : 2; if (i) walls.push([...p[0], ...p[1], foot, q.top, 1]); else for (const [a, b] of W) walls.push([...a, ...b, 0, q.top, 0]); walls.push([...p[1], ...p[2], foot, q.top, side], [...p[2], ...p[3], foot, q.top, 1], [...p[3], ...p[0], foot, q.top, side]); roofs.push([q.top, ...p.flat()]); });
  return { id, parts: [id], h: Math.max(f.h, steps[steps.length - 1].top), ring: RINGS[id] ?? rect(steps[0]).flat(), walls, roofs };
});
function W0(f: readonly unknown[]) { return Math.sign((f[2] as number) - (f[0] as number)); }
const TAN: SetbackStyle['tint'] = { brick: [0.86, 0.98, 1.04] };
export const STYLE_778: Record<number, SetbackStyle> = {
  1962: { manner: 0, wall: 'brick', brick: 4, baseFloors: 2 }, 2587: { manner: 6, wall: 'brick', baseFloors: 3, bay: 6.2, tint: TAN }, 2130: { manner: 4, wall: 'brick', baseFloors: 3, tint: { brick: [0.94, 1.06, 1.1] } }, 1790: { manner: 0, wall: 'brick', brick: 1, baseFloors: 3 },
  1240: { manner: 5, wall: 'brick', baseFloors: 2, tint: TAN }, 2465: { manner: 5, wall: 'brick', baseFloors: 2, tint: { brick: [0.8, 0.9, 0.98] } }, 877: { manner: 2, wall: 'brick', brick: 3, baseFloors: 2 }, 1578: { manner: 5, wall: 'brick', baseFloors: 3, bay: 3.9, tint: { brick: [0.9, 0.94, 0.9] } }, 2614: { manner: 3, wall: 'brick', brick: 1, baseFloors: 2 } };
/** street fronts, run by run, as in rows.ts (east to west or west to east as the face runs) */
export const ROWS_778: Record<string, [number, number][]> = {
  t_w29n_78a: [[2308, 0], [377, 0], [1565, 0]], t_w29n_78b: [[2972, 0], [2545, 0], [391, 0]], t_w29n_78c: [[1823, 0], [3948, 0]],
  t_w29s_78a: [[1867, 0], [2343, 0]], t_w29s_78b: [[162, 1], [162, 0]], t_w29s_78c: [[4062, 0], [1340, 0]],
  t_w30s_78a: [[2348, 0], [2190, 0], [1464, 0], [2910, 0], [2169, 0]], t_w30s_78b: [[2841, 0], [1013, 0]], t_w30s_78c: [[2508, 0], [1064, 0]],
  t_w28n_78a: [[2663, 0]], t_w28n_78b: [[647, 0], [920039, 0], [920040, 0]], t_w28n_78c: [[920041, 0], [4060, 0], [2662, 0]],
};
export { FRONTS_778 };
