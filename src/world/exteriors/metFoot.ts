/** The street floors of Metropolitan Life's north building, 11 to 25 Madison Avenue, after the photographs of about 1950 and 1964 (building research, EAST_HELP.md): at every corner a low
 *  shoulder block with a great round arch on each street, some 15 m high, open and dark inside; between the corners very wide show windows in a fine metal grid under
 *  a row of small round-headed windows in pairs behind stone grilles. */
import { glassRGB, LOD, opening, wallWithHoles, type Hole } from './facade';
import type { Kit, MatKey } from './kit';
type V3 = [number, number, number];
const LIME: MatKey = 'limestone_smooth', fract = (v: number) => v - Math.floor(v);
/** one side of a corner hall, from the foundation up; returns the height where the tower's own wall begins */
export function metCorner(k: Kit, L: number): number {
  const lod = LOD, c = L / 2, r = Math.min(3.45, L / 2 - 1.6), ys = 11.4, H = 18.4, D = 2.7, N = lod === 2 ? 8 : lod ? 14 : 22, h: Hole = { s0: c - r, s1: c + r, y0: 0.02, y1: ys, arch: true };
  k.resetState(); k.grime = 0.97; k.wall(LIME, 0, L, -3, 0.02); wallWithHoles(k, LIME, 0, L, 0.02, H, [h]);
  const arc = (q: number, d: number): V3[] => [[c - q, 0.02, d], ...Array.from({ length: N + 1 }, (_, v): V3 => [c - q * Math.cos((v / N) * Math.PI), ys + q * Math.sin((v / N) * Math.PI), d]), [c + q, 0.02, d]];
  // the hall: side walls and vault, a paved floor, at the back a dark glazed screen with bronze doors, a hanging lamp
  k.grime = 0.62; k.strip(LIME, arc(r, 0), arc(r, -D), true); k.grime = 0.5; k.poly(LIME, [[c - r, 0.02, 0], [c + r, 0.02, 0], [c + r, 0.02, -D], [c - r, 0.02, -D]], [0, 1, 0]);
  k.col = [0.035, 0.034, 0.032]; k.grime = 1; k.wall('paint', c - r, c + r, 0.02, ys, -D); k.strip('paint', arc(r, -D).slice(1, -1).map(([s]): V3 => [s, ys, -D]), arc(r, -D).slice(1, -1)); k.col = null;
  if (lod === 2) return H;
  k.col = [0.13, 0.095, 0.06]; const d = -D + 0.02; for (const q of [-0.6, -0.2, 0.2, 0.6]) k.box('paint', c + q * r - 0.07, c + q * r + 0.07, 0.02, ys + Math.sqrt(1 - q * q) * r - 0.05, d, d + 0.1, ['back', 'top', 'bottom']); for (const y of [3.1, 6.2, 9.3, ys]) k.box('paint', c - r, c + r, y - 0.07, y + 0.07, d, d + 0.08, ['back', 'left', 'right']);
  for (const q of [-0.4, 0, 0.4]) for (const e of [-0.5, 0.5]) { const s = c + q * r + e * r * 0.17; k.wall('paint', s - r * 0.08, s + r * 0.08, 0.05, 2.7, d + 0.05); } k.col = null;
  k.col = [0.05, 0.045, 0.035]; k.bar('paint', [c, ys + r - 0.05, -D / 2], [c, 8.7, -D / 2], 0.05); k.col = [1, 0.82, 0.55]; k.lathe('globe', [c, 7.9, -D / 2], [0, 1, 0], [[0.12, 0], [0.42, 0.2], [0.46, 0.55], [0.2, 0.85]], 10, [true, true]); k.col = null;
  // a plain molding round the arch, a carved panel over it, three short upright strips, a band
  k.grime = 0.98; k.strip(LIME, arc(r, 0.1), arc(r + 0.5, 0.1)); k.grime = 0.75; k.strip(LIME, arc(r + 0.5, 0.1), arc(r + 0.5, 0)); k.grime = 0.5; k.strip(LIME, arc(r, 0), arc(r, 0.1));
  k.grime = 0.9; k.box(LIME, c - 1.7, c + 1.7, ys + r + 0.75, ys + r + 1.75, 0, 0.12, ['back'], 1, 0.7); for (const e of [-1.1, 0, 1.1]) k.box(LIME, c + e - 0.35, c + e + 0.35, ys + r + 0.9, ys + r + 1.6, 0.12, 0.2, ['back'], 0.95, 0.6);
  for (const e of [-0.9, 0, 0.9]) k.box(LIME, c + e - 0.22, c + e + 0.22, ys + r + 1.95, H + 1.2, 0, 0.26, ['back'], 1, 0.75);
  return H;
}
/** a stretch of wall between the corners */
export function metBase(k: Kit, L: number, seed: number, door: boolean): number {
  const lod = LOD, G = 5.6, H = 9.4, n = Math.max(1, Math.round(L / 6.6)), bw = L / n, h = (q: number) => fract(Math.sin(seed * 9.1 + q * 5.31) * 43758.5); k.resetState(); k.grime = 0.95; k.wall(LIME, 0, L, -3, 0);
  if (L < 3.2) { k.wall(LIME, 0, L, 0, H); return H; }
  const mid = door && n > 2 ? n >> 1 : -1, show: Hole[] = Array.from({ length: n }, (_, i) => ({ s0: (i + 0.5) * bw - bw * 0.39, s1: (i + 0.5) * bw + bw * 0.39, y0: i === mid ? 0.03 : 0.8, y1: G - 0.75, arch: false }));
  wallWithHoles(k, LIME, 0, L, 0, G, lod === 2 ? [] : show);
  show.forEach((o, i) => { const d = lod === 2 ? 0.012 : -0.42, c = (o.s0 + o.s1) / 2, w = o.s1 - o.s0;
    if (lod < 2) { k.grime = 0.6; k.poly(LIME, [[o.s0, o.y0, 0], [o.s0, o.y0, d], [o.s0, o.y1, d], [o.s0, o.y1, 0]], [1, 0, 0]); k.poly(LIME, [[o.s1, o.y0, d], [o.s1, o.y0, 0], [o.s1, o.y1, 0], [o.s1, o.y1, d]], [-1, 0, 0]); k.grime = 0.4; k.poly(LIME, [[o.s0, o.y1, d], [o.s1, o.y1, d], [o.s1, o.y1, 0], [o.s0, o.y1, 0]], [0, -1, 0]); k.grime = 0.9; k.poly(LIME, [[o.s0, o.y0, 0], [o.s1, o.y0, 0], [o.s1, o.y0, d], [o.s0, o.y0, d]], [0, 1, 0]); }
    k.rgb = glassRGB(i === mid || h(i) < 0.3, h(i + 30), w / 2, 99); k.uvMap = (s, y) => [s - c, y - o.y0]; k.wall('glass', o.s0, o.s1, o.y0, o.y1, d); k.rgb = null; k.uvMap = null; if (lod === 2) return;
    k.col = [0.1, 0.09, 0.075]; k.grime = 1; const m = Math.round(w / 0.85); for (let q = 0; q <= m; q++) { const s = o.s0 + (w * q) / m; k.box('paint', Math.max(o.s0, s - 0.03), Math.min(o.s1, s + 0.03), o.y0, o.y1, d, d + 0.06, ['back', 'top', 'bottom']); } for (const y of [2.7, 3.75]) k.box('paint', o.s0, o.s1, y - 0.035, y + 0.035, d, d + 0.05, ['back', 'left', 'right']);
    if (i === mid) { k.col = [0.13, 0.095, 0.06]; for (const e of [-1.6, -0.55, 0.55, 1.6]) k.wall('paint', c + e - 0.46, c + e + 0.46, 0.05, 2.45, d + 0.07); } k.col = null; });
  const small: Hole[] = []; for (let i = 0; i < n; i++) for (const e of [-1.45, -0.62, 0.62, 1.45]) { const s = (i + 0.5) * bw + e; small.push({ s0: s - 0.31, s1: s + 0.31, y0: G + 1.0, y1: G + 2.15, arch: true }); }
  k.grime = 0.95; wallWithHoles(k, LIME, 0, L, G, H, lod === 2 ? [] : small); for (const [i, o] of small.entries()) { k.grime = 0.8; opening(k, o, lod === 2 ? 0.02 : 0.22, LIME, { lit: false, seed: h(i + 60), blind: 0, ac: false, streak: 0 }, 0);
    if (!lod) for (const q of [1, 2, 3]) k.box(LIME, o.s0 + q * 0.155 - 0.02, o.s0 + q * 0.155 + 0.02, o.y0, o.y1 + 0.24, -0.14, -0.08, ['back', 'top', 'bottom'], 0.9, 0.7); }
  if (lod < 2) { k.grime = 0.8; k.col = [0.4, 0.4, 0.42]; k.box('stone', 0, L, -0.6, 0.55, 0, 0.12, ['back', 'bottom'], 1, 0.7); k.col = null; k.grime = 0.92; k.box(LIME, 0, L, G - 0.12, G + 0.22, 0, 0.16, ['back'], 1, 0.5); }
  k.grime = 0.9; k.box(LIME, 0, L, H - 0.4, H, 0, 0.26, ['back'], 1, 0.5); return H;
}
