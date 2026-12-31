/** What a walker passes at arm's length: doorbells beside the entrance halls, bills pasted in layers and torn on the blank filler walls and on some
 *  piers. Vertex color on the roof kit's material and strokes for letters: no texture. The words are plain trades and notices, no names. */
import { POSTERS, POSTERS_DONE, posterRow } from '../wallArt';
import { shopEdges, type BuildingSpec, type FaceSpec, type FacadeTools } from '../facade';
import type { Kit } from '../kit';
import type { ShopBoard } from './shops';
import { line } from './signs';

type P2 = [number, number]; type V3 = [number, number, number];
const fr = (v: number) => v - Math.floor(v), rnd = (...a: number[]) => fr(Math.sin(a.reduce((n, v, i) => n + v * [12.9898, 78.233, 37.719, 4.581][i % 4], 0.61)) * 43758.5453);
const M = 'roofkit' as const, PIER = 0.12, BRASS: V3 = [0.3, 0.21, 0.08];
const PAPER: [V3, V3][] = [[[0.4, 0.37, 0.3], [0.07, 0.06, 0.055]], [[0.42, 0.39, 0.33], [0.26, 0.06, 0.045]], [[0.38, 0.32, 0.19], [0.07, 0.055, 0.045]], [[0.36, 0.36, 0.33], [0.08, 0.09, 0.16]], [[0.3, 0.13, 0.095], [0.42, 0.38, 0.3]], [[0.4, 0.38, 0.34], [0.07, 0.065, 0.06]]];
const WORDS = [['DANCE', 'SAT. NITE', 'LADIES FREE'], ['LOFT', 'TO LET', 'HEAVY FLOORS'], ['BOXING', '10 ROUNDS', 'FRI. 8 P.M.'], ['JOB LOTS', 'BOUGHT', 'CASH PAID'], ['OPERATORS', 'WANTED', 'FUR - LINING'], ['LOST', 'GRAY CAT', 'REWARD'], ['RENT', 'STRIKE', 'MEETING THURS.'], ['MOVING', 'DAY OR NITE', 'LOW RATES']];

/** one sheet: ragged edges, now and then a corner gone so that the sheet below shows */
export function bill(k: Kit, s: number, y: number, w: number, h: number, d: number, q: number, lod: number, /** what is printed on it */ print = q) {
  const [paper, ink] = PAPER[Math.floor(print * PAPER.length)], j = (n: number) => (rnd(q, n) - 0.5) * 0.03, torn = rnd(q, 9), fade = 0.62 + 0.38 * rnd(q, 8), tilt = (rnd(q, 7) - 0.5) * 0.07;
  const at = (u: number, v: number, n: number): V3 => [s + u * w + j(n), y + v * h + j(n + 20) + u * tilt, d], corner = torn < 0.55 ? 0.18 + 0.3 * rnd(q, 6) : 0;
  const pts: V3[] = [at(-0.5, 0, 1), at(-0.12, 0.01, 2), at(0.22, -0.01, 3), at(0.5, 0, 4), at(0.51, 0.5, 5), ...(corner ? [at(0.5, 1 - corner, 6), at(0.5 - corner * 0.4, 1 - corner * 0.55, 7), at(0.5 - corner * 1.1, 1, 8)] : [at(0.5, 1, 6)]), at(-0.1, 1.01, 10), at(-0.5, 1, 11)];
  k.col = [paper[0] * fade, paper[1] * fade, paper[2] * fade]; k.poly(M, pts, [0, 0, 1], pts.map((p) => 0.82 + 0.18 * rnd(p[0], p[1])));
  if (lod === 2) return; const f = 0.55 + 0.45 * fade, t = WORDS[Math.floor(rnd(print, 5) * WORDS.length)]; k.col = [ink[0] * f + paper[0] * (1 - f) * 0.5, ink[1] * f + paper[1] * (1 - f) * 0.5, ink[2] * f + paper[2] * (1 - f) * 0.5];
  const x = s - (corner ? w * 0.05 : 0); line(k, t[0], x, y + h * 0.6, d + 0.003, h * 0.2, w * (corner ? 0.7 : 0.84), 0.2); line(k, t[1], x, y + h * 0.37, d + 0.003, h * 0.13, w * 0.8, 0.17); if (w <= 0.44) return;
  // the small print, 4 cm high: a dash a word reads the same from two steps away and costs a tenth of the letters; on Ultra it is lettered
  if (lod === 0) { line(k, t[2], x, y + h * 0.17, d + 0.003, h * 0.07, w * 0.76, 0.14); return; }
  const n = t[2].length, u = Math.min(w * 0.76, n * h * 0.06) / n; let c = x - (n * u) / 2; for (const q of t[2].split(' ')) { k.wall(M, c, c + q.length * u, y + h * 0.18, y + h * 0.225, d + 0.003); c += (q.length + 1) * u; }
}
/** what is left of an older sheet: a ragged scrap, the paper's gray back or a strip of its color */
function scrap(k: Kit, s: number, y: number, r: number, d: number, q: number) {
  const n = 11 + Math.floor(rnd(q, 1) * 4), long = 0.7 + rnd(q, 2) * 1.5, c = PAPER[Math.floor(rnd(q, 3) * PAPER.length)][0], f = 0.62 + 0.3 * rnd(q, 4), g = (c[0] + c[1] + c[2]) / 3; k.col = [g * 1.08 * f, g * f, g * 0.86 * f];
  k.poly(M, Array.from({ length: n }, (_, i): V3 => { const a = (i / n) * 6.283, e = r * (0.45 + 0.55 * rnd(q, i, 6)); return [s + Math.cos(a) * e, y + Math.sin(a) * e * long, d]; }), [0, 0, 1]);
}
/** the posters whose artwork is there */
export const PRINTED = POSTERS.slice(0, POSTERS_DONE);
/** a blank wall that has been pasted over for years: scraps, then one bill put up two or three times side by side, then a stray one */
function pasted(k: Kit, L: number, seed: number, lod: number) {
  if (L > 1.5 && rnd(seed, 1) < 0.6) { k.col = [0.1, 0.095, 0.09]; if (lod < 2) line(k, 'POST NO BILLS', L / 2, 2.25, 0.008, 0.15, L * 0.7, 0.2); }
  const w = Math.min(L * 0.7, 0.44 + 0.08 * rnd(seed, 2)), h = w * 1.42, y = 0.95 + 0.25 * rnd(seed, 3), n = Math.min(3, Math.max(1, Math.floor((L - 0.25) / (w + 0.03)))), run = n * (w + 0.015), s0 = 0.12 + rnd(seed, 4) * Math.max(0, L - 0.24 - run), print = rnd(seed, 5);
  if (lod < 2) for (let i = 0; i < Math.round(L * 2.4); i++) scrap(k, 0.22 + rnd(seed, i, 6) * (L - 0.44), 0.75 + rnd(seed, i, 7) * 1.25, 0.05 + 0.11 * rnd(seed, i, 8), 0.007 + i * 0.0006, rnd(seed, i, 9));
  // two walls in three carry the owner's printed posters (wallArt.ts: two triangles each), the rest these hand-lettered ones
  if (L > 0.95 && rnd(seed, 21) < 0.66) { const m = Math.min(3, Math.floor((L - 0.28) / 0.64)), r = m * 0.64 + 0.01, a = 0.12 + rnd(seed, 22) * Math.max(0, L - 0.24 - r); if (lod < 2) posterRow(k, a, a + r, y, seed * 97, PRINTED, 0.024); }
  else for (let i = 0; i < n; i++) { if (n > 1 && rnd(seed, i, 10) < 0.15) continue; bill(k, s0 + (i + 0.5) * (w + 0.015), y + (rnd(seed, i, 11) - 0.5) * 0.07, w, h, 0.018 + i * 0.003, rnd(seed, i, 12), lod, print); }
  if (L > 1.2 && rnd(seed, 13) < 0.7) bill(k, 0.35 + rnd(seed, 14) * (L - 0.7), y - 0.14 + rnd(seed, 15) * 0.7, 0.3, 0.4, 0.03, rnd(seed, 16), lod, rnd(seed, 17));
}
/** a brass plate of bells with its name slips, and the slot for the mail under it */
function bells(k: Kit, s: number, rows: number, seed: number) {
  const h = 0.12 + rows * 0.055, y = 1.28; k.col = BRASS; k.box(M, s - 0.09, s + 0.09, y, y + h, PIER, PIER + 0.018, ['back'], 0.95, 0.75);
  for (let i = 0; i < rows; i++) for (const e of [-0.045, 0.045]) { const v = y + 0.05 + i * 0.055; k.col = [0.05, 0.045, 0.04]; k.box(M, s + e - 0.01, s + e + 0.01, v, v + 0.02, PIER + 0.018, PIER + 0.028, ['back']); if (rnd(seed, i, e) < 0.75) { k.col = [0.42, 0.39, 0.3]; k.wall(M, s + e + (e > 0 ? 0.013 : -0.037), s + e + (e > 0 ? 0.037 : -0.013), v + 0.002, v + 0.017, PIER + 0.0195); } }
  k.col = BRASS; k.box(M, s - 0.13, s + 0.13, 1.0, 1.075, PIER, PIER + 0.014, ['back'], 0.9, 0.7); k.col = [0.02, 0.02, 0.02]; k.wall(M, s - 0.1, s + 0.1, 1.022, 1.05, PIER + 0.016);
}
/** a wholesaler's own board on the fascia: a painted sheet over the last tenant's name, which still shows beside or through it */
function shopBoard(k: Kit, b: ShopBoard, h: number, lod: number) {
  const w = b.s1 - b.s0, m = (b.s0 + b.s1) / 2, q = rnd(b.s0 * 3.1, b.ground[0] * 97, b.ink[1] * 53), high = 0.56 + 0.32 * rnd(q, 2), y0 = h - 0.95 + (0.8 - Math.min(0.8, high)) * rnd(q, 3), y1 = Math.min(h - 0.08, y0 + high), D = 0.162, z = (y1 - y0) / 0.78; // no two shops had the same sign painter
  if (b.old && lod < 2) { k.col = b.oldInk; line(k, b.old, m, h - 0.73, D + 0.002, 0.42, w * 0.96, 0.17); } // the ghost, letter for letter where the enamel aged differently
  if (!b.text) return; const trim = rnd(q, 5) * 0.16, x0 = b.old ? b.s0 + w * b.cover[0] : b.s0 + 0.04 + w * trim, x1 = b.old ? b.s0 + w * b.cover[1] : b.s1 - 0.04 - w * trim * rnd(q, 6), bare = !b.old && rnd(q, 7) < 0.2; // one in five lettered straight on the fascia, no board
  if (!bare) { k.col = b.ground; k.box(M, x0, x1, y0, y1, D, D + 0.022 + 0.05 * rnd(q, 8), ['back'], 1, 0.82); } if (lod === 2) return;
  const F = D + (bare ? 0.004 : 0.026 + 0.05 * rnd(q, 8)); k.col = bare ? (b.ink[0] + b.ink[1] + b.ink[2] > 0.6 ? b.ink : b.ground) : b.ink; const two = b.text.length > 1; line(k, b.text[0], (x0 + x1) / 2, y0 + (two ? 0.34 : 0.2) * z, F, (two ? 0.32 : 0.42) * z, (x1 - x0) * 0.9, 0.2); if (two) line(k, b.text[1], (x0 + x1) / 2, y0 + 0.11 * z, F, 0.14 * z, (x1 - x0) * 0.86, 0.16);
}
/** one front's share, or null when it has none */
export function eyeLevelPart(id: string, spec: BuildingSpec, f: FaceSpec, fills: { a: P2; b: P2 }[], boards: ShopBoard[] = []): BuildingSpec | null {
  const g = spec.gameId ?? 0, L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), e = shopEdges(f, L), put: ((k: Kit, lod: 0 | 1 | 2) => void)[] = [], used = new Set<number>();
  for (const d of f.doors ?? []) { if (d.kindId !== 13) continue; const i = e.findIndex((s, n) => d.s >= s && d.s < e[n + 1]); if (i < 0) continue; const p = d.s - e[i] < e[i + 1] - d.s ? i : i + 1; if (used.has(p) || e[p] < 0.2 || e[p] > L - 0.2) continue; used.add(p); const rows = 2 + Math.floor(rnd(g, i) * 3); put.push((k, lod) => { if (lod < 2) bells(k, e[p], rows, g + i); }); }
  e.forEach((s, i) => { if (used.has(i) || s < 0.3 || s > L - 0.3 || rnd(g, i, 11) > 0.1) return; put.push((k, lod) => bill(k, s, 1.05 + 0.25 * rnd(g, i, 12), 0.4, 0.56, PIER + 0.006, rnd(g, i, 13), lod)); });
  for (const b of boards) put.push((k, lod) => shopBoard(k, b, spec.floors[0].h, lod));
  const walls = fills.filter((w) => Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]) > 0.8); if (!put.length && !walls.length) return null;
  const xs = [f.a[0], f.b[0], ...walls.flatMap((w) => [w.a[0], w.b[0]])], zs = [f.a[1], f.b[1], ...walls.flatMap((w) => [w.a[1], w.b[1]])];
  return { id, name: 'bells and bills', address: '', gameId: g, bbox: [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)], collapse: 'faces', floors: [{ kind: 'single', h: 0.1 }], cornice: { h: 0, proj: 0 }, roofH: 1, reveal: 0, faces: [], seat: spec.faces.flatMap((q) => [q.a, q.b]), ownFar: true, proxy: () => {},
    build: (k: Kit, oy: number, lod: 0 | 1 | 2, t: FacadeTools, part?: string) => { if (part) return; k.f = t.frameFor(f.a, f.b, oy).fr; for (const p of put) { k.resetState(); p(k, lod); } walls.forEach((w, i) => { const q = t.frameFor(w.a, w.b, oy); k.f = q.fr; k.resetState(); pasted(k, q.L, g + i * 7, lod); }); k.resetState(); } };
}
