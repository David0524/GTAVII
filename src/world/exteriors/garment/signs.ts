/** The trade's names on Seventh Avenue (narrative's content/signs_garment.json): firms on boards across the spandrels of the floors they rent, and
 *  whole walls painted for one firm over the low roofs. The kit's own alphabet as flat triangles; no texture, no new material. */
import type { BuildingSpec, FacadeTools } from '../facade';
import type { Kit } from '../kit';
import { GLYPHS } from '../glyphs';

type P2 = [number, number]; type V3 = [number, number, number];
const set = (t: string) => t.toUpperCase().replace(/,/g, '').replace(/-/g, ' ').replace(/[^A-Z&'· ]/g, '');
const width = (t: string) => [...t].reduce((n, c) => n + (c === ' ' ? 330 : GLYPHS[c]?.[0] ?? 0) + 60, -60) / 1000;
/** one line centred on s, its feet at y, squeezed to fit `max` */
function line(k: Kit, text: string, s: number, y: number, d: number, h: number, max: number) {
  const T = set(text), w = width(T) * h, q = Math.min(1, max / w) * h / 1000; let x = s - Math.min(w, max) / 2;
  for (const c of T) { const g = GLYPHS[c]; if (g) for (let i = 0; i < g[2].length; i += 3) k.poly('roofkit', [0, 1, 2].map((j): V3 => { const v = g[2][i + j] * 2; return [x + g[1][v] * q, y + (g[1][v + 1] * h) / 1000, d]; }), [0, 0, 1]); x += ((c === ' ' ? 330 : g?.[0] ?? 0) + 60) * q; }
}
/** cream, gold leaf, white and red letters on black, bottle green, ox-blood, navy, bare cream boards: 1974 enamel, grayed by the street */
const BOARDS: [V3, V3][] = [[[0.035, 0.036, 0.038], [0.5, 0.36, 0.13]], [[0.03, 0.06, 0.042], [0.55, 0.51, 0.41]], [[0.15, 0.035, 0.03], [0.56, 0.52, 0.43]], [[0.52, 0.49, 0.41], [0.04, 0.04, 0.045]], [[0.035, 0.05, 0.11], [0.56, 0.55, 0.5]], [[0.5, 0.48, 0.42], [0.27, 0.045, 0.035]]];
export interface FloorSign { /** the street wall */ a: P2; b: P2; /** centre along it, foot, width, height */ s: number; y: number; w: number; h: number; text: string; look: number }
export interface TradeWall { a: P2; b: P2; s: number; y: number; w: number; h: number; lines: string[]; ground: V3; ink: V3; faded?: boolean }
const wear = (i: number, j: number, q: number) => { const v = Math.sin(i * 12.9 + j * 78.2 + q) * 43758.5; return 0.74 + 0.26 * (v - Math.floor(v)); };
export function signs(id: string, of: BuildingSpec, boards: FloorSign[], walls: TradeWall[]): BuildingSpec {
  const all = [...boards, ...walls], xs = all.flatMap((g) => [g.a[0], g.b[0]]), zs = all.flatMap((g) => [g.a[1], g.b[1]]);
  return { id, name: 'garment trade signs', address: '', gameId: of.gameId, bbox: [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)], collapse: 'faces', floors: [{ kind: 'single', h: 0.1 }], cornice: { h: 0, proj: 0 }, roofH: 1, reveal: 0, faces: [], blades: [], seat: of.seat ?? of.faces.flatMap((q) => [q.a, q.b]),
    build: (k: Kit, oy: number, lod: 0 | 1 | 2, t: FacadeTools) => {
      for (const g of boards) { const [ground, ink] = BOARDS[g.look % BOARDS.length]; k.f = t.frameFor(g.a, g.b, oy).fr; k.resetState(); k.col = ground; k.box('roofkit', g.s - g.w / 2, g.s + g.w / 2, g.y, g.y + g.h, 0, 0.24, ['back'], 0.95, 0.7); if (lod < 2) { k.col = ink; k.grime = 0.95; line(k, g.text, g.s, g.y + g.h * 0.22, 0.25, g.h * 0.56, g.w * 0.92); } }
      for (const g of walls) {
        k.f = t.frameFor(g.a, g.b, oy).fr; k.resetState(); const s0 = g.s - g.w / 2, D = 0.075, soot = (c: V3): V3 => (g.faded ? [c[0] * 0.6 + 0.05, c[1] * 0.6 + 0.035, c[2] * 0.6 + 0.028] : c); // (the lot wall itself stands 5 cm out)
        const n = lod === 2 ? 1 : Math.max(3, Math.round(g.w / 1.6)), m = lod === 2 ? 1 : Math.max(3, Math.round(g.h / 1.6)); k.col = soot(g.ground);
        for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) k.wall('roofkit', s0 + (g.w * i) / n, s0 + (g.w * (i + 1)) / n, g.y + (g.h * j) / m, g.y + (g.h * (j + 1)) / m, D, lod === 2 ? [0.87, 0.87, 0.87, 0.87] : [wear(i, j, g.s), wear(i + 1, j, g.s), wear(i + 1, j + 1, g.s), wear(i, j + 1, g.s)]);
        k.col = soot(g.ink); k.grime = 0.95; const size = g.lines.map((_, i) => [1, 0.62, 0.34][i] ?? 0.3), u = (g.h * 0.86) / size.reduce((p, q) => p + q * 1.42, 0); let y = g.y + g.h * 0.93; // the painter's last line is his joke, small
        g.lines.forEach((l, i) => { const h = size[i] * u; y -= h; if (lod < 2 || i < 2) line(k, l, g.s, y, D + 0.012, h, g.w * 0.9); y -= h * 0.42; });
      } k.resetState(); } };
}
