/** Small helpers shared by Chelsea's hand-made fronts: windows, balconies of cast flowers, arches, blocks. Local coords as in kit.ts: s along the wall,
 *  y up, d out. */
import type { FacadeTools } from '../facade';
import { GLYPHS } from '../glyphs';
import type { Frame, Kit, MatKey } from '../kit';
import { letters } from '../props';

export type P2 = [number, number]; export type V3 = [number, number, number]; export type Lod = 0 | 1 | 2;
/** set to true when engine's third batch of masses (9.4.7: 1629, 3171, 5617 as in 1974, 6377, 6379, 920174, 920175) is in the city data this branch holds */
export const BATCH3 = false as boolean;
export const OUT: V3 = [0, 0, 1];
let K: Kit, L: Lod, T: FacadeTools, seedN = 1;
export const begin = (k: Kit, lod: Lod, t: FacadeTools, seed: number) => { K = k; L = lod; T = t; seedN = seed; k.resetState(); };
export const rnd = () => { seedN = (Math.imul(seedN ^ (seedN >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0; return ((seedN ^ (seedN >>> 13)) >>> 0) / 4294967296; };
export const paint = (c: V3 | null, g = 1) => { K.col = c; K.grime = g; };
/** plain painted color: 'roofkit' is not drawn on the lowest level */
export const plain = (): MatKey => (L === 2 ? 'paint' : 'roofkit');

/** the frame of a wall between two local points (s, d) of `f`: a bay's cheek, a sign's side */
export function sub(f: Frame, a: P2, b: P2): { fr: Frame; len: number } {
  const at = (p: P2): P2 => [f.ox + f.tx * p[0] + f.nx * p[1], f.oz + f.tz * p[0] + f.nz * p[1]], p = at(a), q = at(b), len = Math.hypot(q[0] - p[0], q[1] - p[1]), tx = (q[0] - p[0]) / len, tz = (q[1] - p[1]) / len;
  return { fr: { ox: p[0], oy: f.oy, oz: p[1], tx, tz, nx: -tz, nz: tx }, len };
}

/** soot washed down a wall from y: strength 0 to 1, in lengths of about `each` that end unevenly */
export function soot(a: number, b: number, y: number, h: number, e: number, d: number, each = 1.6) {
  if (L === 2) return; const n = Math.max(1, Math.round((b - a) / each)), w = (b - a) / n, c = K.col, g = K.grime; K.col = null;
  for (let i = 0; i < n; i++) { const s0 = a + i * w, H = h * (0.6 + rnd() * 0.7); K.rgb = [Math.min(0.95, e * (0.7 + rnd() * 0.6)), w, rnd()]; K.uvMap = (s, v) => [(s - s0) / w, (y - v) / H]; K.wall('streak', s0, s0 + w, y - H, y, d + 0.008); K.rgb = null; K.uvMap = null; }
  K.col = c; K.grime = g;
}

export interface Win { c: number; w: number; y0: number; y1: number; /** French doors under a transom, not a sash window */ door?: boolean; /** round or, with `rise`, flatter: the head's height over y1 */ rise?: number }
const N = (w: number) => (L === 0 ? (w > 2 ? 16 : 10) : w > 2 ? 10 : 6);
const arcOf = (c: number, r: number, y: number, rise: number, d: number, n: number): V3[] => Array.from({ length: n + 1 }, (_, i) => { const t = Math.PI * (1 - i / n); return [c + r * Math.cos(t), y + rise * Math.sin(t), d]; });
/** wall from y0 to y1 with its windows left open; arched heads of any rise */
export function wallWith(m: MatKey, s0: number, s1: number, y0: number, y1: number, wins: Win[], d = 0) {
  if (L === 2) { K.wall(m, s0, s1, y0, y1, d); return; }
  let s = s0;
  for (const w of [...wins].sort((a, b) => a.c - b.c)) {
    const a = w.c - w.w / 2, b = w.c + w.w / 2; K.wall(m, s, a, y0, y1, d); K.wall(m, a, b, y0, w.y0, d);
    if (w.rise) { const arc = arcOf(w.c, w.w / 2, w.y1, w.rise, d, N(w.w)); K.strip(m, arc, arc.map((p): V3 => [p[0], y1, d])); } else K.wall(m, a, b, w.y1, y1, d);
    s = b;
  }
  K.wall(m, s, s1, y0, y1, d);
}
const STAIN: V3[] = [[0.16, 0.09, 0.03], [0.05, 0.08, 0.06], [0.05, 0.06, 0.1], [0.13, 0.05, 0.03]];
/** reveal, frame and panes of one opening in a wall at depth d */
export function win(w: Win, m: MatKey, d = 0, depth = 0.26, lit = 0.3) {
  const a = w.c - w.w / 2, b = w.c + w.w / 2, g = K.grime, back = d - depth, G = L === 2 ? d + 0.012 : back, col = K.col, on = rnd() < lit, seed = rnd();
  if (L < 2) {
    K.poly(m, [[a, w.y0, d], [a, w.y0, back], [a, w.y1, back], [a, w.y1, d]], [1, 0, 0], [g * 0.8, g * 0.38, g * 0.38, g * 0.8]);
    K.poly(m, [[b, w.y0, back], [b, w.y0, d], [b, w.y1, d], [b, w.y1, back]], [-1, 0, 0], [g * 0.38, g * 0.8, g * 0.8, g * 0.38]);
    K.col = null; K.poly('stone', [[a, w.y0, back], [a, w.y0, d], [b, w.y0, d], [b, w.y0, back]], [0, 1, 0], g * 0.7); K.col = col;
    if (w.rise) { K.grime = g * 0.5; K.strip(m, arcOf(w.c, w.w / 2, w.y1, w.rise, d, N(w.w)), arcOf(w.c, w.w / 2, w.y1, w.rise, back, N(w.w)), true); K.grime = g; }
    else K.poly(m, [[a, w.y1, d], [a, w.y1, back], [b, w.y1, back], [b, w.y1, d]], [0, -1, 0], g * 0.4);
  }
  const pane = (p: number, q: number, y0: number, y1: number, sash: boolean, blind = 99, s = seed) => { const c = (p + q) / 2; K.rgb = T.glassRGB(on, s, (q - p) / 2, blind, sash ? y1 - y0 : 0); K.uvMap = (x, y) => [x - c, y - y0]; K.wall('glass', p - 0.004, q + 0.004, y0 - 0.004, y1 + 0.004, G); K.rgb = null; K.uvMap = null; };
  const h = w.y1 - w.y0, blind = rnd() < 0.45 ? h * (0.3 + rnd() * 0.55) : 99;
  if (w.door && L < 2) {
    const ty = w.y1 - 0.72; pane(a, b, w.y0, ty, false, blind); K.col = null; K.grime = 0.95;
    // the transom: leaded color where it survives, plain glass where a tenant took it
    if (rnd() < 0.72) { paint(null, 0.7); K.rgb = null; const q = STAIN[Math.floor(rnd() * 4)]; paint([0.1, 0.095, 0.08], 1); K.wall('roofkit', a, b, ty, w.y1, G);
      if (L === 0) { const e = G + 0.006, y0 = ty + 0.07, y1 = w.y1 - 0.08, x0 = a + 0.09, x1 = b - 0.09, u = 0.13; paint(q, 1.5); for (const [x, y] of [[x0, y0], [x1 - u, y0], [x0, y1 - u], [x1 - u, y1 - u]]) K.wall('roofkit', x, x + u, y, y + u, e); // corner squares, a lozenge between two leaves, lead round them
        const m = w.c, v = (y0 + y1) / 2; paint(q, 1.9); K.poly('roofkit', [[m - 0.13, v, e], [m, v - 0.13, e], [m + 0.13, v, e], [m, v + 0.13, e]], OUT); paint(STAIN[Math.floor(rnd() * 4)], 1.6); for (const z of [-1, 1]) K.poly('roofkit', z < 0 ? [[m - 0.3, v, e], [m - 0.22, v - 0.09, e], [m - 0.14, v, e], [m - 0.22, v + 0.09, e]] : [[m + 0.14, v, e], [m + 0.22, v - 0.09, e], [m + 0.3, v, e], [m + 0.22, v + 0.09, e]], OUT);
        paint([0.02, 0.02, 0.02], 1); for (const x of [x0 + u + 0.02, x1 - u - 0.04]) K.wall('roofkit', x, x + 0.018, ty + 0.05, w.y1 - 0.06, e); for (const y of [y0 + u + 0.02, y1 - u - 0.04]) K.wall('roofkit', a + 0.07, b - 0.07, y, y + 0.018, e); } } else pane(a, b, ty, w.y1, false, 99, rnd());
    K.col = null; K.grime = 0.95; const e = G + 0.03;
    K.wall('sash', a, b, ty - 0.05, ty + 0.05, e); K.wall('sash', w.c - 0.05, w.c + 0.05, w.y0, ty, e); K.wall('sash', a, a + 0.07, w.y0, w.y1, e); K.wall('sash', b - 0.07, b, w.y0, w.y1, e); K.wall('sash', a, b, w.y1 - 0.06, w.y1, e); K.wall('sash', a, b, w.y0, w.y0 + 0.28, e);
  } else if (w.rise) {
    pane(a, b, w.y0, w.y1, w.w < 1.6, blind); const arc = arcOf(w.c, w.w / 2 + 0.004, w.y1, w.rise + 0.004, G, N(w.w)); K.rgb = T.glassRGB(on, seed, w.w / 2, 99, 0); K.uvMap = (x, y) => [x - w.c, y - w.y0]; K.strip('glass', arc.map((p): V3 => [p[0], w.y1, G]), arc); K.rgb = null; K.uvMap = null;
  } else {
    pane(a, b, w.y0, w.y1, L > 0, blind); if (m !== 'paint' && rnd() < 0.75) soot(a - 0.1, b + 0.1, w.y0, 0.9, 0.55, d);
    if (L === 0) { K.col = null; const e = G + 0.03, mid = w.y0 + h * 0.52; for (const [p, q, y0, y1] of [[a, b, w.y0, w.y0 + 0.08], [a, b, w.y1 - 0.07, w.y1], [a, b, mid - 0.035, mid + 0.035], [a, a + 0.06, w.y0, w.y1], [b - 0.06, b, w.y0, w.y1]]) K.wall('sash', p, q, y0, y1, e); }
  }
  K.col = col; K.grime = g;
}
/** an arched band of stone round a head, standing `proj` out */
export function ring(c: number, r: number, y: number, rise: number, w: number, m: MatKey, d: number, proj: number) {
  const n = N(r * 2), a = arcOf(c, r, y, rise, d + proj, n), b = arcOf(c, r + w, y, rise + w, d + proj, n); K.strip(m, a, b);
  if (L < 2) { K.strip(m, b, arcOf(c, r + w, y, rise + w, d, n)); const g = K.grime; K.grime = g * 0.5; K.strip(m, arcOf(c, r, y, rise, d, n), a); K.grime = g; }
}

/** One length of balcony rail, posts and rails with sunflowers and leaves between them, from (s, d) to (s, d) at height y. Sunflowers by the
 *  National Register form's close picture: two stems a panel, a flower at the top and another halfway, leaves either side. The rails cast ('iron');
 *  the flowers don't ('wire') */
export function flowerRail(a: P2, b: P2, y: number, h = 1.08) {
  const f0 = K.f, { fr, len } = sub(f0, a, b); K.f = fr; const n = Math.max(1, Math.round(len / 1.25)), W = len / n; K.col = null; K.grime = 0.8;
  if (L === 2) { K.wall('iron', 0, len, y + h - 0.12, y + h, 0); K.wall('iron', 0, len, y, y + 0.12, 0); for (let i = 0; i < n; i++) K.wall('iron', (i + 0.3) * W, (i + 0.7) * W, y + 0.12, y + h - 0.12, 0); K.f = f0; return; }
  K.box('iron', 0, len, y + h - 0.07, y + h, -0.035, 0.035, ['left', 'right', 'bottom', 'back']); K.wall('iron', 0, len, y + 0.03, y + 0.09, 0); K.wall('iron', 0, len, y + h - 0.17, y + h - 0.14, 0);
  for (let i = 0; i <= n; i++) K.wall('iron', Math.max(0, i * W - 0.025), Math.min(len, i * W + 0.025), y, y + h, 0.004);
  // an open flower: petals with daylight between them round a small heart (a closed disk read as a flat cut-out from the sidewalk)
  const star = (s: number, q: number, r: number) => { const m = L ? 8 : 9, P = (a: number, z: number): V3 => [s + z * Math.cos(a), q + z * Math.sin(a), 0]; for (let e = 0; e < m; e++) { const a = (e * 2 * Math.PI) / m, w = (Math.PI / m) * 0.72; K.poly('wire', L ? [P(a, r * 0.2), P(a - w, r * 0.98), P(a + w, r * 0.98)] : [P(a, r * 0.2), P(a - w, r * 0.72), P(a, r * 1.08), P(a + w, r * 0.72)], OUT); } K.poly('wire', Array.from({ length: L ? 5 : 8 }, (_, e) => P((e * 2 * Math.PI) / (L ? 5 : 8), r * 0.34)), OUT); };
  const line = (s0: number, y0: number, s1: number, y1: number, t: number) => { const l = Math.hypot(s1 - s0, y1 - y0), u = (-(y1 - y0) / l) * t / 2, v = ((s1 - s0) / l) * t / 2; K.poly('wire', [[s0 - u, y0 - v, 0], [s1 - u, y1 - v, 0], [s1 + u, y1 + v, 0], [s0 + u, y0 + v, 0]], OUT); };
  const leaf = (s: number, q: number, dx: number, dy: number, w: number) => { const l = Math.hypot(dx, dy), u = (-dy / l) * w, v = (dx / l) * w; K.poly('wire', [[s, q, 0], [s + dx * 0.45 - u, q + dy * 0.45 - v, 0], [s + dx, q + dy, 0], [s + dx * 0.45 + u, q + dy * 0.45 + v, 0]], OUT); };
  const y0 = y + 0.09, H = h - 0.25;
  for (let i = 0; i < n; i++) for (const e of [-1, 1]) { const c = (i + 0.5 + e * 0.25) * W, o = e * W * 0.07;
    line(c - o, y0, c + o * 0.6, y0 + H * 0.45, 0.026); line(c + o * 0.6, y0 + H * 0.45, c, y0 + H * 0.78, 0.026); star(c, y0 + H * 0.82, 0.135); star(c - W * 0.12, y0 + H * 0.3, L ? 0.1 : 0.085);
    K.poly('iron', [[c, y0 + H * 0.75, -0.004], [c + 0.05, y0 + H * 0.82, -0.004], [c, y0 + H * 0.89, -0.004], [c - 0.05, y0 + H * 0.82, -0.004]], OUT); // (behind the flower head: its shadow on the wall in the morning)
    leaf(c, y0 + H * 0.2, W * 0.2, H * 0.24, 0.042); leaf(c, y0 + H * 0.46, -W * 0.19, H * 0.22, 0.038); leaf(c, y0 + H * 0.5, W * 0.2, H * 0.26, 0.038); leaf(c - o, y0, W * 0.16, H * 0.12, 0.034);
    if (L === 0) { star(c + W * 0.13, y0 + H * 0.4, 0.085); leaf(c, y0 + H * 0.62, W * 0.16, H * 0.24, 0.035); leaf(c, y0 + H * 0.6, -W * 0.16, H * 0.28, 0.035); leaf(c - o, y0 + 0.02, W * 0.15, H * 0.14, 0.04); line(c - o, y0, c - W * 0.17, y0 + H * 0.4, 0.018); line(c, y0 + H * 0.05, c + W * 0.2, y0 + H * 0.62, 0.018); }
    else { line(c - o, y0, c - W * 0.17, y0 + H * 0.55, 0.015); line(c, y0 + H * 0.05, c + W * 0.2, y0 + H * 0.68, 0.015); }
  }
  K.f = f0; K.grime = 1;
}
/** a balcony against a wall at depth d0: an iron floor on brackets, its rail in front and at the ends asked for */
export function balcony(a: number, b: number, y: number, d0: number, out: number, ends: [boolean, boolean] = [true, true]) {
  const g = K.grime; K.col = null; K.grime = 0.75; K.box('iron', a, b, y - 0.13, y, d0, d0 + out, L === 2 ? ['back', 'bottom'] : ['back'], 0.9, 0.35);
  // seen at a flat angle every underside mirrors the sky, whatever it is made of; High's shadows hide that, on Low they shone white: there it is shaded like a wall
  if (L === 2) K.poly('iron', [[a, y - 0.13, d0], [b, y - 0.13, d0], [b, y - 0.13, d0 + out], [a, y - 0.13, d0 + out]], [0, -0.35, 0.94], 0.3);
  if (L < 2) { const n = Math.max(2, Math.round((b - a) / 1.8)); for (let i = 0; i <= n; i++) { const s = Math.min(b - 0.08, Math.max(a + 0.08, a + (i * (b - a)) / n)); K.poly('iron', [[s, y - 0.6, d0], [s, y - 0.13, d0], [s, y - 0.13, d0 + out * 0.8]], [1, 0, 0], 0.5); if (L === 0) K.box('iron', s - 0.03, s + 0.03, y - 0.2, y - 0.13, d0, d0 + out * 0.85, ['back', 'top'], 0.6, 0.5); } }
  soot(a, b, y - 0.13, 1.15, 0.7, d0, 1.9);
  const e = d0 + out - 0.05; flowerRail([a, e], [b, e], y); if (ends[0]) flowerRail([a + 0.03, d0], [a + 0.03, e], y); if (ends[1]) flowerRail([b - 0.03, e], [b - 0.03, d0], y); K.grime = g;
}
/** a bracketed metal cornice from y0 to y1 on a wall at d0 */
export function cornice(m: MatKey, c: V3 | null, a: number, b: number, y0: number, y1: number, d0: number, proj: number, every: number, ends = 0) {
  const h = y1 - y0; paint(c, 0.95); if (L < 2) K.wall(m, a, b, y0, y0 + h * 0.65, d0); K.box(m, a, b, y0, y0 + h * 0.16, d0, d0 + 0.14, ['back'], 1, 0.5); K.wall(m, a, b, y0 + h * 0.16, y0 + h * 0.62, d0 + 0.05, [0.8, 0.8, 0.45, 0.45]);
  K.box(m, a - ends, b + ends, y0 + h * 0.62, y0 + h * 0.8, d0, d0 + proj * 0.86, ['back'], 1, 0.3); K.box(m, a - ends, b + ends, y0 + h * 0.8, y1, d0, d0 + proj, ['back'], 1, 0.6);
  if (L < 2) { const n = Math.max(1, Math.round((b - a) / every)); for (let i = 0; i <= n; i++) { const s = Math.min(b - 0.07, Math.max(a + 0.07, a + (i * (b - a)) / n)); K.box(m, s - 0.07, s + 0.07, y0 + h * 0.2, y0 + h * 0.62, d0 + 0.05, d0 + proj * 0.72, ['back', 'top'], 0.95, 0.5); } }
  paint(null, 1);
}
/** a ribbed brick chimney standing free, flared at the top; the footprint in local coords */
export function chimney(a: number, b: number, d0: number, d1: number, y0: number, y1: number) {
  paint(null, 0.92); { const ym = Math.max(y0 + 0.5, y1 - 5); K.box('brick', a, b, y0, ym, d0, d1, ['top', 'bottom'], 0.92, 0.85); K.box('brick', a, b, ym, y1 - 1.1, d0, d1, ['top', 'bottom'], 0.42, 0.92); } K.box('brick', a - 0.1, b + 0.1, y1 - 1.1, y1 - 0.75, d0 - 0.1, d1 + 0.1, ['top'], 0.42, 0.36); K.box('brick', a - 0.2, b + 0.2, y1 - 0.75, y1 - 0.12, d0 - 0.2, d1 + 0.2, ['top'], 0.34, 0.4); K.box('stone', a - 0.24, b + 0.24, y1 - 0.12, y1, d0 - 0.24, d1 + 0.24, [], 0.3, 0.3);
  if (L === 2) return; const f0 = K.f;
  for (const [p, q] of [[[a, d1], [b, d1]], [[b, d1], [b, d0]], [[a, d0], [a, d1]]] as [P2, P2][]) { const { fr, len } = sub(f0, p, q); K.f = fr; soot(0, len, y1 - 1.1, 5, 0.85, 0, 0.8); const n = Math.max(1, Math.round(len / 0.75)); for (let i = 0; i < n; i++) { const c = ((i + 0.5) * len) / n; K.grime = 0.38; K.wall('brick', c - 0.1, c + 0.1, Math.max(y0 + 1.6, y1 - 7), y1 - 1.7, 0.012); } }
  K.f = f0; K.grime = 1;
}

/** sign letters that never run off their board: `h` tall, smaller if the line is wider than `wide` */
export function fit(k: Kit, m: MatKey, text: string, s: number, y: number, d: number, h: number, wide: number, lod: Lod, track = 0.12) {
  const w = [...text].reduce((n, c) => n + (c === ' ' ? 330 : GLYPHS[c]?.[0] ?? 0) / 1000 + track, -track) * h, q = Math.min(1, wide / w); letters(k, m, text, s, y + (h * (1 - q)) / 2, d, h * q, 0.012, lod, track);
}

/** neon script, letters joined, on (s, y): one stroke a letter by control points (x-height 1, capitals 2), the curve through them. A painted ribbon behind the tube */
const HAND: Record<string, { w: number; p: P2[][] }> = {
  L: { w: 1.25, p: [[[1.15, 1.75], [0.85, 2.05], [0.5, 1.75], [0.5, 0.95], [0.32, 0.25], [0.05, 0.12], [0.22, 0.32], [0.75, 0.05], [1.25, 0.32]]] },
  Q: { w: 1.7, p: [[[1.0, 2.0], [0.35, 1.72], [0.12, 0.85], [0.6, 0.04], [1.2, 0.5], [1.38, 1.45], [0.95, 2.0]], [[0.65, 0.5], [1.05, 0.12], [1.45, -0.05], [1.75, 0.3]]] },
  a: { w: 1.12, p: [[[0.82, 0.82], [0.45, 1.0], [0.1, 0.5], [0.36, 0.03], [0.76, 0.4], [0.86, 0.95], [0.8, 0.22], [1.0, 0.05], [1.17, 0.32]]] },
  d: { w: 1.12, p: [[[0.82, 0.82], [0.45, 1.0], [0.1, 0.5], [0.36, 0.03], [0.76, 0.4], [0.92, 2.0], [0.82, 0.25], [1.0, 0.05], [1.17, 0.32]]] },
  u: { w: 1.12, p: [[[0, 0.32], [0.2, 0.95], [0.18, 0.3], [0.42, 0.03], [0.76, 0.4], [0.82, 0.95], [0.8, 0.22], [1.0, 0.05], [1.17, 0.32]]] },
  i: { w: 0.6, p: [[[0, 0.32], [0.24, 0.95], [0.22, 0.22], [0.42, 0.05], [0.65, 0.32]], [[0.3, 1.4], [0.33, 1.5]]] },
  j: { w: 0.62, p: [[[0, 0.32], [0.32, 0.95], [0.3, -0.45], [0.08, -0.92], [-0.22, -0.6], [0.15, -0.1], [0.67, 0.32]], [[0.38, 1.4], [0.41, 1.5]]] },
};
export function script(k: Kit, text: string, s: number, y: number, d: number, u: number, tube: V3, back: V3, lod: Lod) {
  const wide = [...text].reduce((n, c) => n + (c === ' ' ? 0.55 : HAND[c].w), 0); let x = -wide / 2; const step = lod === 0 ? 5 : lod === 1 ? 3 : 2;
  for (const c of text) { if (c === ' ') { x += 0.55; continue; }
    for (const q of HAND[c].p) { const pt: P2[] = []; for (let i = 0; i + 1 < q.length; i++) { const a = q[Math.max(0, i - 1)], b = q[i], e = q[i + 1], f = q[Math.min(q.length - 1, i + 2)]; for (let j = 0; j < step; j++) { const t = j / step, t2 = t * t, t3 = t2 * t; pt.push([0, 1].map((n) => 0.5 * (2 * b[n] + (e[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * e[n] - f[n]) * t2 + (3 * b[n] - a[n] - 3 * e[n] + f[n]) * t3)) as P2); } } pt.push(q[q.length - 1]);
      const at = (p: P2, z: number): V3 => [s + (x + p[0] + p[1] * 0.22) * u, y + p[1] * u, z];
      for (let i = 0; i + 1 < pt.length; i++) { const A = at(pt[i], d), B = at(pt[i + 1], d), l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, nx = -(B[1] - A[1]) / l, ny = (B[0] - A[0]) / l, r = (w: number, z: number): V3[] => [[A[0] - nx * w, A[1] - ny * w, z], [B[0] - nx * w, B[1] - ny * w, z], [B[0] + nx * w, B[1] + ny * w, z], [A[0] + nx * w, A[1] + ny * w, z]];
        paint(back, 1); k.poly(lod === 2 ? 'paint' : 'roofkit', r(0.17 * u, d), OUT); paint(tube, 1); k.uvMap = () => [0, 2500]; if (lod === 0) k.bar('globe', [A[0], A[1], d + 0.045], [B[0], B[1], d + 0.045], 0.075 * u); else k.poly('globe', r(0.055 * u, d + 0.03), OUT); k.uvMap = null; } }
    x += HAND[c].w; }
  k.resetState();
}
