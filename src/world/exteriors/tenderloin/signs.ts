/** Lettering for this area's walls: names from narrative's content/signs_tenderloin.json, set in the stroke alphabet (a few triangles a letter, no
 *  texture). 'wall' is paint on brick, 'ghost' the same forty years later, 'board' a sheet-metal sign with letters standing on it. */
import type { BuildingSpec, FacadeTools } from '../facade';
import { strokes, strokeWidth } from '../herald/strokes';
import type { Kit } from '../kit';

type P2 = [number, number]; type V3 = [number, number, number];
const set = (t: string) => t.replace(/·/g, '-').replace(/,/g, '');
/** one line centred on s, its feet at y, squeezed to fit `max` */
export function line(k: Kit, text: string, s: number, y: number, d: number, h: number, max: number, pen: number, mat: 'roofkit' | 'globe' = 'roofkit') {
  const T = set(text), w = strokeWidth(T, h), q = Math.min(1, max / w); strokes(T, h, h * pen, (c) => k.poly(mat, c.map(([u, v]) => [s + (u - w / 2) * q, y + v, d] as V3), [0, 0, 1]));
}
export interface WallSign { /** the wall, as a face: a to b with the street on its outer side */ a: P2; b: P2; /** the sign's box on it */ s: number; y: number; w: number; h: number; lines: string[]; style: 'wall' | 'ghost' | 'board'; ground: V3; ink: V3; /** how far its face stands from the wall (a board over projecting piers) */ out?: number }
export function drawSign(k: Kit, oy: number, lod: 0 | 1 | 2, t: FacadeTools, g: WallSign) {
  const { fr } = t.frameFor(g.a, g.b, oy); k.f = fr; k.resetState(); const s0 = g.s - g.w / 2, s1 = g.s + g.w / 2, board = g.style === 'board', D = g.out ?? (board ? 0.16 : 0.03), worn = (c: V3, q: number): V3 => (g.style === 'ghost' ? [c[0] * q + 0.075, c[1] * q + 0.05, c[2] * q + 0.04] : c);
  // painted ground: laid in patches that weathered unevenly, so the panel has no hard flat look
  if (board) { k.col = g.ground; k.box('roofkit', s0, s1, g.y, g.y + g.h, 0, D, ['back'], 0.95, 0.75); }
  else if (lod === 2) { k.col = worn(g.ground, 0.55); k.wall('roofkit', s0, s1, g.y, g.y + g.h, D); }
  else { const n = Math.max(3, Math.round(g.w / 1.1)), m = Math.max(3, Math.round(g.h / 1.1)), v = (i: number, j: number) => { const q = Math.sin(i * 12.9 + j * 78.2 + g.s) * 43758.5; return 0.78 + 0.22 * (q - Math.floor(q)); }; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { k.col = worn(g.ground, 0.55); k.wall('roofkit', s0 + (g.w * i) / n, s0 + (g.w * (i + 1)) / n, g.y + (g.h * j) / m, g.y + (g.h * (j + 1)) / m, D, [v(i, j), v(i + 1, j), v(i + 1, j + 1), v(i, j + 1)]); } }
  k.col = worn(g.ink, 0.7); k.grime = 1; const size = g.lines.map((_, i) => (i === 0 ? 1 : i === 1 ? 0.55 : 0.32)), tot = size.reduce((a, b) => a + b * 1.45, 0), u = (g.h * 0.9) / tot; let y = g.y + g.h * 0.93;
  g.lines.forEach((l, i) => { const h = size[i] * u; y -= h * 1.12; if (lod < 2 || i < 2) line(k, l, g.s, y, D + 0.012, h, g.w * 0.9, i ? 0.13 : 0.17); y -= h * 0.33; }); k.resetState();
}
/** the signs of one run as a part of its hero group */
export function signPart(id: string, seat: P2[], gameId: number, list: WallSign[]): BuildingSpec {
  const xs = list.flatMap((g) => [g.a[0], g.b[0]]), zs = list.flatMap((g) => [g.a[1], g.b[1]]);
  return { id, name: 'painted signs', address: '', gameId, bbox: [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)], collapse: 'faces', floors: [{ kind: 'single', h: 0.1 }], cornice: { h: 0, proj: 0 }, roofH: 1, reveal: 0, faces: [], seat, build: (k, oy, lod, t) => { for (const g of list) drawSign(k, oy, lod, t, g); } };
}
