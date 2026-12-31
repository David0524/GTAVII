/** Lettering for this area's walls: names from narrative's content/signs_tenderloin.json, set in the stroke alphabet (a few triangles a letter, no
 *  texture). 'wall' is paint on brick, 'ghost' the same forty years later, 'board' a sheet-metal sign with letters standing on it. */
import { shopEdges, type BuildingSpec, type FaceSpec, type FacadeTools } from '../facade';
import { strokes, strokeWidth } from '../herald/strokes';
import type { Kit } from '../kit';
import { withFar } from './roofs';

type P2 = [number, number]; type V3 = [number, number, number];
const set = (t: string) => t.replace(/·/g, '-').replace(/,/g, '');
/** one line centred on s, its feet at y, squeezed to fit `max` */
export function line(k: Kit, text: string, s: number, y: number, d: number, h: number, max: number, pen: number, mat: 'roofkit' | 'globe' = 'roofkit') {
  const T = set(text), w = strokeWidth(T, h), q = Math.min(1, max / w); strokes(T, h, h * pen, (c) => k.poly(mat, c.map(([u, v]) => [s + (u - w / 2) * q, y + v, d] as V3), [0, 0, 1]));
}
export interface WallSign { /** the wall, as a face: a to b with the street on its outer side */ a: P2; b: P2; /** the sign's box on it */ s: number; y: number; w: number; h: number; lines: string[]; style: 'wall' | 'ghost' | 'board'; ground: V3; ink: V3; /** how far its face stands from the wall (a board over projecting piers) */ out?: number; /** a painted snapshot under the words: a nicer street, in flat color */ snapshot?: boolean; /** letters straight on the brick, no painted ground */ bare?: boolean }
export function drawSign(k: Kit, oy: number, lod: 0 | 1 | 2, t: FacadeTools, g: WallSign) {
  const { fr } = t.frameFor(g.a, g.b, oy); k.f = fr; k.resetState(); const s0 = g.s - g.w / 2, s1 = g.s + g.w / 2, board = g.style === 'board', D = g.out ?? (board ? 0.16 : 0.066) /* (a lot wall's brick stands 5 cm out) */, worn = (c: V3, q: number): V3 => (g.style === 'ghost' ? [c[0] * q + 0.075, c[1] * q + 0.05, c[2] * q + 0.04] : c);
  // painted ground: laid in patches that weathered unevenly, so the panel has no hard flat look
  if (board) { k.col = g.ground; k.box('roofkit', s0, s1, g.y, g.y + g.h, 0, D, ['back'], 0.95, 0.75); }
  else if (g.bare) { /* only the letters */ }
  else if (lod === 2) { k.col = worn(g.ground, 0.55); k.wall('roofkit', s0, s1, g.y, g.y + g.h, D); }
  else { const n = Math.max(3, Math.round(g.w / 1.1)), m = Math.max(3, Math.round(g.h / 1.1)), v = (i: number, j: number) => { const q = Math.sin(i * 12.9 + j * 78.2 + g.s) * 43758.5; return 0.78 + 0.22 * (q - Math.floor(q)); }; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { k.col = worn(g.ground, 0.55); k.wall('roofkit', s0 + (g.w * i) / n, s0 + (g.w * (i + 1)) / n, g.y + (g.h * j) / m, g.y + (g.h * (j + 1)) / m, D, [v(i, j), v(i + 1, j), v(i + 1, j + 1), v(i, j + 1)]); } }
  const lines = g.snapshot ? g.h * 0.36 : g.h; // the words' share of the height
  if (g.snapshot) { const h = g.h * 0.54, w = h * 1.35, x = g.s - w / 2, y = g.y + g.h * 0.06, m = h * 0.06, r = (c: V3, u0: number, u1: number, v0: number, v1: number, d: number) => { k.col = c; k.wall('roofkit', x + m + (w - 2 * m) * u0, x + m + (w - 2 * m) * u1, y + m + (h - 2 * m) * v0, y + m + (h - 2 * m) * v1, D + d); };
    k.col = [0.62, 0.6, 0.54]; k.wall('roofkit', x, x + w, y, y + h, D + 0.006); r([0.16, 0.33, 0.52], 0, 1, 0.22, 1, 0.01); r([0.3, 0.29, 0.27], 0, 1, 0, 0.22, 0.01);
    if (lod < 2) ([[0, 0.2, 0.78, [0.45, 0.13, 0.08]], [0.2, 0.37, 0.64, [0.6, 0.46, 0.26]], [0.37, 0.5, 0.5, [0.5, 0.2, 0.13]], [0.72, 1, 0.72, [0.58, 0.5, 0.36]]] as [number, number, number, V3][]).forEach(([a, b, t, c], n) => { r(c, a, b, 0.2, t, 0.014); const cols = n === 3 ? 4 : 3, rows = Math.round((t - 0.3) / 0.12); for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const u = a + ((b - a) * (i + 0.3)) / cols, q = 0.3 + j * 0.12; r([0.07, 0.09, 0.12], u, u + ((b - a) * 0.42) / cols, q, q + 0.065, 0.018); } });
    if (lod < 2) { k.col = [0.1, 0.26, 0.07]; const R = (h - 2 * m) * 0.17, cx = x + m + (w - 2 * m) * 0.61, cy = y + m + (h - 2 * m) * 0.44; k.poly('roofkit', Array.from({ length: 12 }, (_, i) => [cx + Math.cos((i * Math.PI) / 6) * R * (1 + 0.12 * (i % 2)), cy + Math.sin((i * Math.PI) / 6) * R, D + 0.02] as V3), [0, 0, 1]); r([0.17, 0.1, 0.05], 0.6, 0.62, 0.2, 0.33, 0.018); } }
  k.col = worn(g.ink, 0.7); k.grime = 1; const size = g.lines.map((_, i) => (i === 0 ? 1 : i === 1 ? 0.55 : 0.32)), tot = size.reduce((a, b) => a + b * 1.45, 0), u = (lines * 0.9) / tot; let y = g.y + g.h * 0.93;
  g.lines.forEach((l, i) => { const h = size[i] * u; y -= h * 1.12; if (lod < 2 || i < 2) line(k, l, g.s, y, D + 0.012, h, g.w * 0.9, i ? 0.13 : 0.17); y -= h * 0.33; }); k.resetState();
}
/** Low's shop bays where a story scene stands close to them (mission 1's film, Broadway below W 31st): the grammar draws one flat sheet of glass a bay there, a bare gray wall at night. A sill, a
 *  transom, uprights, a door, and in every second bay between doors the shut gate and a paper on it: some twenty quads a bay */
export function lowBays(k: Kit, t: FacadeTools, oy: number, f: FaceSpec, H: number) {
  const { fr, L } = t.frameFor(f.a, f.b, oy), e = shopEdges(f, L), top = H - 1.05, bar = H - 1.75; k.f = fr; k.resetState(); k.grime = 0.8;
  for (let i = 0; i + 1 < e.length; i++) { const a = e[i] + 0.2, b = e[i + 1] - 0.2, door = f.doors?.find((d) => d.s > a && d.s < b), q = (s0: number, s1: number, y0: number, y1: number, c: V3, d = 0.032) => { k.col = c; k.wall('paint', s0, s1, y0, y1, d); }, F: V3 = [0.05, 0.047, 0.042];
    q(a, b, bar, bar + 0.09, F); q(a, b, top - 0.05, top, F); for (const s of [a, b - 0.07]) q(s, s + 0.07, 0, top, F);
    if (door) { const d0 = Math.max(a, door.s - door.w / 2), d1 = Math.min(b, door.s + door.w / 2); for (const [s0, s1] of [[a, d0], [d1, b]]) if (s1 - s0 > 0.2) { q(s0, s1, 0, 0.55, [0.09, 0.05, 0.042]); q(s0, s1, 0.55, 0.61, F); } for (const s of [d0 - 0.07, d1]) q(s, s + 0.07, 0, bar, F); q(d0, d1, 2.1, 2.19, F); q(d0, d1, 0, 0.8, [0.1, 0.055, 0.035]); q(d0 + 0.1, d1 - 0.1, 1.0, 1.05, [0.3, 0.22, 0.09], 0.036); }
    else { q(a, b, 0, 0.55, [0.09, 0.05, 0.042]); const c = (a + b) / 2; if (i % 2) { q(a + 0.07, b - 0.07, 0, bar, [0.17, 0.17, 0.165], 0.03); for (let y = 0.25; y < bar; y += 0.25) q(a + 0.07, b - 0.07, y, y + 0.05, [0.085, 0.085, 0.085], 0.033); q(c - 0.3, c + 0.3, 1.3, 2.05, [0.5, 0.46, 0.36], 0.036); k.col = [0.24, 0.035, 0.03]; line(k, 'SHUT', c, 1.62, 0.038, 0.2, 0.5, 0.17); } else q(c - 0.04, c + 0.04, 0.55, top, F); } }
  k.resetState();
}
/** the signs of one run as a part of its hero group */
export function signPart(id: string, seat: P2[], gameId: number, list: WallSign[]): BuildingSpec {
  const xs = list.flatMap((g) => [g.a[0], g.b[0]]), zs = list.flatMap((g) => [g.a[1], g.b[1]]);
  return { id, name: 'painted signs', address: '', gameId, bbox: [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)], collapse: 'faces', floors: [{ kind: 'single', h: 0.1 }], cornice: { h: 0, proj: 0 }, roofH: 1, reveal: 0, faces: [], seat, ownFar: true,
    // one quad a sign casts (a stand-in that is empty falls back to the far version, and then every letter casts)
    proxy: (k, oy, t) => { for (const g of list) { k.f = t.frameFor(g.a, g.b, oy).fr; k.wall('shadow', g.s - g.w / 2, g.s + g.w / 2, g.y, g.y + g.h, (g.out ?? (g.style === 'board' ? 0.16 : 0.066)) - 0.02); } },
    build: withFar((k, oy, lod, t) => { for (const g of list) drawSign(k, oy, lod, t, g); }, 0.25) };
}
