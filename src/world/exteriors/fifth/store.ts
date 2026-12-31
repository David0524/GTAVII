/**
 * The department store that fills the block between Fifth and Madison, 34th and 35th St (B. Altman in life, B. Alderman & Co. here: small bronze letters by
 * the doors, dark green awnings, no big sign).
 *
 * Source, for content only: the Landmarks Preservation Commission's report LP-1274 (1985). An Italian palazzo in limestone, eight stories, begun in 1906:
 * two stories behind a giant order of columns with an arch in every bay, a plain third storey with square panels, three stories of wide windows, a frieze,
 * two stories under tall arches, a heavy cornice. Nine bays on Fifth with a portico of three; seventeen on 34th St, a portico at the sixth to eighth;
 * half-dome awnings over the doors. The Madison Avenue end (1913) stands five stories higher, those in brick. Heights from the laser
 * survey. Not in the report, so assumed: 35th St as a plainer 34th St without a portico.
 */
import type { BuildingSpec, FaceSpec, FacadeTools, Hole } from '../facade';
import type { Kit, MatKey } from '../kit';
import { letters } from '../props';
import { farOnly } from '../farKit'; import { noRelief, showWindow } from './windows';

type P2 = [number, number]; type V3 = [number, number, number]; type Lod = 0 | 1 | 2;
const LIME: MatKey = 'limestone_smooth', IRON: V3 = [0.05, 0.05, 0.045], BRONZE: V3 = [0.1, 0.075, 0.045], SASH: V3 = [0.1, 0.1, 0.085], GRANITE: V3 = [0.2, 0.195, 0.185];
const Y = { ped: 1.5, shop0: 0.55, shop1: 5.0, up: 6.3, spring: 8.5, arch: 11.0, base: 12.6, third: 18.0, sixth: 33.0, frieze: 34.7, hi: 35.5, hiSpring: 41.4, cornice: 44.2, top: 46.6, tower: 64.6 };
let K: Kit, T: FacadeTools, L: Lod, n0 = 1;
const rnd = () => { n0 = (Math.imul(n0 ^ (n0 >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0; return ((n0 ^ (n0 >>> 13)) >>> 0) / 4294967296; };
const paint = (c: V3 | null, g = 1) => { K.col = c; K.grime = g; };
const pane = (a: number, b: number, y0: number, y1: number, d: number) => { const m = (a + b) / 2, h = y1 - y0; K.rgb = T.glassRGB(rnd() < 0.1, rnd(), (b - a) / 2, rnd() < 0.4 ? h * (0.35 + rnd() * 0.5) : 99, h); K.uvMap = (s, y) => [s - m, y - y0]; K.wall('glass', a, b, y0, y1, d); K.rgb = null; K.uvMap = null; };
const arcPts = (c: number, y: number, r: number, d: number, n: number): V3[] => Array.from({ length: n + 1 }, (_, i) => { const t = Math.PI * (1 - i / n); return [c + r * Math.cos(t), y + r * Math.sin(t), d]; });
/** half circle of glass over a window */
function lunette(c: number, y: number, r: number, d: number) { const a = arcPts(c, y, r, d, 10); K.rgb = T.glassRGB(false, rnd(), r, 99, 0); K.uvMap = (s, v) => [s - c, v - y]; K.strip('glass', a.map((p) => [p[0], y, d] as V3), a); K.rgb = null; K.uvMap = null; }
/** the stone sides, sill and head of an opening */
function reveal(h: Hole, D: number, m: MatKey) {
  if (L === 2) return; const r = (h.s1 - h.s0) / 2, c = (h.s0 + h.s1) / 2;
  K.poly(m, [[h.s0, h.y0, 0], [h.s0, h.y0, -D], [h.s0, h.y1, -D], [h.s0, h.y1, 0]], [1, 0, 0], [0.75, 0.42, 0.42, 0.75]); K.poly(m, [[h.s1, h.y0, -D], [h.s1, h.y0, 0], [h.s1, h.y1, 0], [h.s1, h.y1, -D]], [-1, 0, 0], [0.42, 0.75, 0.75, 0.42]); K.poly(m, [[h.s0, h.y0, -D], [h.s0, h.y0, 0], [h.s1, h.y0, 0], [h.s1, h.y0, -D]], [0, 1, 0], 0.7);
  if (h.arch) { K.grime = 0.5; K.strip(m, arcPts(c, h.y1, r, 0, 10), arcPts(c, h.y1, r, -D, 10), true); K.grime = 0.95; } else K.poly(m, [[h.s0, h.y1, 0], [h.s0, h.y1, -D], [h.s1, h.y1, -D], [h.s1, h.y1, 0]], [0, -1, 0], 0.4);
}
/** three sashes side by side, the middle one wider; two pairs in the tower */
function triple(h: Hole, D: number, y0: number, y1: number, parts = [0.27, 0.73]) {
  const w = h.s1 - h.s0, xs = [0, ...parts, 1].map((q) => h.s0 + q * w), d = L === 2 ? 0 : -D + 0.02; if (L === 2) { pane(h.s0, h.s1, y0, y1, d); return; }
  for (let i = 0; i + 1 < xs.length; i++) pane(xs[i], xs[i + 1], y0, y1, d); paint(SASH, 1); for (const x of xs.slice(1, -1)) K.box('sash', x - 0.08, x + 0.08, y0, y1, d, d + 0.1, ['back', 'top', 'bottom']); K.col = null;
}
function streak(a: number, b: number, y: number, len: number, str: number) { if (L === 2) return; K.rgb = [str, b - a, rnd()]; K.uvMap = (s, v) => [(s - a) / (b - a), (y - v) / len]; K.wall('streak', a, b, y - len, y, 0.008); K.rgb = null; K.uvMap = null; }
/** wall with its openings: cut out near, stone only between them far off */
function wall(m: MatKey, a: number, b: number, y0: number, y1: number, hs: Hole[]) {
  if (L < 2 || hs.some((h) => h.arch)) { T.wallWithHoles(K, m, a, b, y0, y1, hs); return; }
  if (!hs.length) { K.wall(m, a, b, y0, y1); return; } K.wall(m, a, b, y0, hs[0].y0); K.wall(m, a, b, hs[0].y1, y1); let x = a; for (const h of hs) { K.wall(m, x, h.s0, h.y0, h.y1); x = h.s1; } K.wall(m, x, b, hs[0].y0, hs[0].y1);
}
const highWall = (...q: Parameters<typeof wall>) => noRelief(K, () => wall(...q));
/** a giant half column, or a pilaster, on its pedestal */
function order(s: number, round: boolean, proj: number, fluted = false) {
  const m = LIME, y1 = Y.arch - 0.75; if (L === 2) { K.grime = 0.95; K.wall(m, s - 0.55, s + 0.55, 0, Y.arch, 0.3 + proj); return; }
  K.grime = 0.9; K.box('stone', s - 0.95, s + 0.95, -1.4, Y.ped, 0, 0.95 + proj, ['back', 'bottom'], 0.95, 0.65); K.grime = 0.95; K.box(m, s - 0.88, s + 0.88, Y.ped, Y.ped + 0.3, 0, 0.88 + proj, ['back', 'bottom']);
  if (round) { const n = L ? 8 : 14, ring = (r: number, y: number): V3[] => Array.from({ length: n + 1 }, (_, i) => { const t = Math.PI * (i / n); return [s + Math.cos(t) * r, y, 0.1 + proj + Math.sin(t) * r]; }); K.strip(m, ring(0.68, Y.ped + 0.3), ring(0.58, y1), true); if (fluted) for (let q = 1; q < 12; q++) { const t = (Math.PI * q) / 12, u = Math.cos(t), v = Math.sin(t), rr = 0.665; K.grime = 0.62; K.poly(m, [[s + u * rr - v * 0.045, Y.ped + 0.9, 0.12 + proj + v * rr + u * 0.045], [s + u * rr + v * 0.045, Y.ped + 0.9, 0.12 + proj + v * rr - u * 0.045], [s + u * rr * 0.9 + v * 0.045, y1 - 0.3, 0.12 + proj + v * rr * 0.9 - u * 0.045], [s + u * rr * 0.9 - v * 0.045, y1 - 0.3, 0.12 + proj + v * rr * 0.9 + u * 0.045]], [u, 0, v]); K.grime = 0.95; } if (proj) K.box(m, s - 0.6, s + 0.6, Y.ped + 0.3, y1, 0, 0.12 + proj, ['back', 'front', 'top', 'bottom']); }
  else K.box(m, s - 0.6, s + 0.6, Y.ped + 0.3, y1, 0, 0.3 + proj, ['back', 'top', 'bottom'], 1, 0.85);
  K.box(m, s - 0.72, s + 0.72, y1, y1 + 0.32, 0, 0.72 + proj, ['back'], 1, 0.7); K.box(m, s - 0.85, s + 0.85, y1 + 0.32, Y.arch, 0, 0.85 + proj, ['back', 'top'], 1, 0.6);
}
/** the awning over a door: a quarter dome of dark canvas on hoops, a scalloped edge (Landmarks photograph of the Fifth Avenue doors) */
function canopy(c: number, w: number, d0: number) {
  const n = L === 2 ? 4 : L ? 12 : 20, m = L === 2 ? 2 : L ? 4 : 5, r = w / 2, y0 = 3.55, h = 2.0, out = 2.3, M: MatKey = L === 2 ? 'paint' : 'awning', at = (i: number, j: number): V3 => { const u = Math.PI * (1 - i / n), v = (j / m) * (Math.PI / 2); return [c + r * Math.cos(u) * Math.cos(v), y0 + h * Math.sin(v), d0 + out * Math.sin(u) * Math.cos(v)]; };
  K.rgb = [0.022, 0.06, 0.033]; K.uvMap = () => [0.08, 0.2];
  for (let j = 0; j < m; j++) { const A = Array.from({ length: n + 1 }, (_, i) => at(i, j)), B = Array.from({ length: n + 1 }, (_, i) => at(i, j + 1)); K.strip(M, A, B); } // (the awning cloth draws both its sides)
  const e = Array.from({ length: n + 1 }, (_, i) => at(i, 0)); K.strip(M, e.map((q, i) => [q[0], q[1] - (i % 2 ? 0.3 : 0.2), q[2]] as V3), e); K.rgb = null; K.uvMap = null;
}

interface Side { a: P2; b: P2; bays: number; /** projecting entrance bays */ portico: [number, number] | null; doors: number[]; /** bays with show windows (the rest: windows behind a grille over a stone panel) */ show: (i: number) => boolean; round: boolean; /** tower over these bays */ tower: [number, number] | null; brick?: boolean }
/** windows with a set of their own (./windows): all six on Fifth, and the first two round the corner on 34th; the others show the store's floor */
const DRESSED = (S: Side, i: number) => S.round || (S.doors[0] === 6 && i < 2);
/** one run of bays of a side, from bay i0 to i1 */
function run(S: Side, i0: number, i1: number, oy: number) {
  const { fr, L: len } = T.frameFor(S.a, S.b, oy); K.f = fr; const bw = len / S.bays, D = 0.55, x0 = i0 * bw, x1 = i1 * bw, proj = (i: number) => (S.portico && i >= S.portico[0] && i < S.portico[1] ? 0.7 : 0);
  const hw = Math.min(bw / 2 - 0.95, 2.55), up = Math.min(bw / 2 - 1.1, 2.0), inT = (i: number) => !!S.tower && i >= S.tower[0] && i < S.tower[1], cs = Array.from({ length: i1 - i0 }, (_, i) => (i0 + i + 0.5) * bw);
  // Fifth falls 2.3 m along this front: a door stands on its own stretch of pavement, a show window's sill 0.55 to 1 m over it
  const gs = cs.map((c) => { let y = -9; for (const q of [-hw, 0, hw]) { const p = K.w(c + q, 0, 1.4), g = T.groundAt(p[0], p[2]); if (g === null) return 0; y = Math.max(y, g + 0.15 - p[1]); } return Math.max(-1.6, Math.min(1.3, y)); }), sill = cs.map((_, j) => (S.doors.includes(i0 + j) ? gs[j] + 0.55 : Math.max(gs[j] + 0.55, Math.min(Y.shop0, gs[j] + 1))));
  K.resetState(0.95); wall(LIME, x0, x1, -1.4, Y.arch, cs.map((c, j) => ({ s0: c - hw, s1: c + hw, y0: sill[j], y1: Y.spring, arch: true })));
  cs.forEach((c, j) => { const i = i0 + j, y0 = sill[j], h: Hole = { s0: c - hw, s1: c + hw, y0, y1: Y.spring, arch: true }, d = L === 2 ? 0 : -D + 0.02, door = S.doors.includes(i), show = S.show(i); K.resetState(0.95); reveal(h, D, LIME);
    const goods = (s0: number, s1: number, u: number, v: number) => { K.rgb = T.shopRGB(true, (i * 0.618) % 1, hw, door ? 13 : 5, Y.shop1 - y0); K.uvMap = (s, y) => [s - c, y - y0]; K.wall('shopglass', s0, s1, u, v, d); K.rgb = null; K.uvMap = null; };
    if (door) { goods(h.s0, h.s1, y0, Y.shop1); paint(BRONZE, 1); K.wall('roofkit', h.s0, h.s1, y0 - 0.01, y0 + 0.3, d + 0.02); if (L < 2) { for (let q = 0; q <= 6; q++) { const x = h.s0 + (q * (h.s1 - h.s0)) / 6; K.box('roofkit', x - 0.06, x + 0.06, y0, y0 + 2.85, d, d + 0.1, ['back', 'bottom']); } K.box('roofkit', h.s0, h.s1, y0 + 2.2, y0 + 2.4, d, d + 0.12, ['back']); K.box('roofkit', h.s0, h.s1, y0 + 2.85, y0 + 3.2, d, d + 0.14, ['back']); paint(GRANITE, 0.85); for (let q = 0; q < 3; q++) K.box('stone', c - hw - 0.3, c + hw + 0.3, y0 - 1.6, y0 - 0.18 * q, 0, 0.45 + 0.3 * q, ['back', 'bottom']); } }
    else if (show) { const set = L < 2 && DRESSED(S, i); if (set) { K.rgb = T.shopRGB(true, (i * 0.618) % 1, hw, 5, Y.shop1 - y0); K.uvMap = (s, y) => [s - c, y - y0]; K.wall('clearglass', h.s0, h.s1, y0, Y.shop1, d); K.rgb = null; K.uvMap = null; showWindow({ k: K, s0: h.s0, s1: h.s1, y0, y1: Y.shop1, d0: d - 0.03, d1: d - 1.95, lod: L, pick: i < 3 ? i : i - 3 }); K.resetState(0.95); } else goods(h.s0, h.s1, y0, Y.shop1); if (L < 2) { paint(BRONZE, 1); K.box('roofkit', h.s0, h.s1, y0, y0 + 0.16, d, d + 0.1, ['back']); for (const x of [h.s0 + 0.05, h.s1 - 0.05]) K.box('roofkit', x - 0.05, x + 0.05, y0, Y.shop1, d, d + 0.1, ['back']); } }
    else { K.wall(LIME, h.s0, h.s1, y0, 2.7, L < 2 ? d + 0.1 : 0); if (L < 2) K.poly(LIME, [[h.s0, 2.7, d + 0.1], [h.s1, 2.7, d + 0.1], [h.s1, 2.7, d], [h.s0, 2.7, d]], [0, 1, 0]); triple({ ...h }, D, 2.7, Y.shop1); if (L < 2) { paint(IRON, 1); for (let q = 1; q < 14; q++) { const x = h.s0 + (q * (h.s1 - h.s0)) / 14; K.wall('roofkit', x - 0.02, x + 0.02, 2.7, Y.shop1, d + 0.16); } } }
    // the blind panel and the architrave between the stories, then the arched window in six lights
    paint(BRONZE, show && !door ? 0.7 : 1); K.wall('roofkit', h.s0, h.s1, Y.shop1 - (L < 2 ? 0.2 : 0), 5.7, d + (L < 2 ? 0.05 : 0)); K.resetState(0.9); if (L < 2) K.box(LIME, h.s0, h.s1, 5.7, Y.up, d, d + 0.3, ['back', 'left', 'right'], 1, 0.5); else K.wall(LIME, h.s0, h.s1, 5.7, Y.up);
    triple(h, D, Y.up, Y.spring); lunette(c, Y.spring, hw, d); if (L < 2) { paint(SASH, 1); K.box('sash', h.s0, h.s1, Y.spring - 0.09, Y.spring + 0.09, d, d + 0.13, ['back', 'left', 'right']); for (const q of [-0.23, 0.23]) K.box('sash', c + q * 2 * hw - 0.08, c + q * 2 * hw + 0.08, Y.spring, Y.spring + hw * 0.86, d, d + 0.1, ['back', 'top', 'bottom']); K.col = null; K.grime = 0.95; K.box(LIME, c - 0.25, c + 0.25, Y.spring + hw - 0.1, Y.arch, 0, 0.22, ['back'], 1, 0.7); }
    if (door) canopy(c, bw - 1.1, proj(i) + 0.3);
    else if (show) { // the awning, let down over the window
      const w = hw + 0.1, y = 5.75, out = 1.45, drop = 1.35; const M: MatKey = L === 2 ? 'paint' : 'awning'; K.uvMap = () => [0.08, 0.2]; { const n = L === 2 ? 1 : L ? 7 : 10, R = L === 2 ? [0, 1] : [0, 0.35, 0.7, 1], G: V3 = [0.02, 0.055, 0.03]; // cloth in sewn widths over iron ribs: it sags between them, no two widths faded alike, dust along the seams
        for (let j = 0; j < n; j++) { const a = c - w + (2 * w * j) / n, b = a + (2 * w) / n, m = (a + b) / 2, f = 0.8 + 0.42 * ((j * 7 + i * 5) % 4) / 3, at = (x: number, u: number, sag: number): V3 => [x, y - drop * u - sag * Math.sin(u * Math.PI) * 0.05 - (sag && u === 1 ? 0.03 : 0), 0.05 + (out - 0.05) * u]; for (let k = 0; k + 1 < R.length; k++) { const u = R[k], v = R[k + 1]; for (const [p, q, sp, sq, g] of L === 2 ? [[a, b, 0, 0, 1]] : [[a, m, 0, 1, 0.94], [m, b, 1, 0, 1.06]]) { K.rgb = [G[0] * f * g, G[1] * f * g, G[2] * f * g]; K.strip(M, [at(p, u, sp), at(q, u, sq)], [at(p, v, sp), at(q, v, sq)], true); } } if (L < 2) { K.rgb = [G[0] * 0.45, G[1] * 0.45, G[2] * 0.45]; if (j) K.strip(M, [at(a - 0.018, 0, 0), at(a + 0.018, 0, 0)].map((p): V3 => [p[0], p[1] + 0.008, p[2]]), [at(a - 0.018, 1, 0), at(a + 0.018, 1, 0)].map((p): V3 => [p[0], p[1] + 0.008, p[2]]), true); } } K.rgb = [0.02, 0.055, 0.03]; } if (L < 2) K.strip(M, [[c - w, y - drop, out], [c + w, y - drop, out]], [[c - w, y - drop, 0.05], [c + w, y - drop, 0.05]], true); K.wall(M, c - w, c + w, y - drop - 0.24, y - drop, out); K.rgb = null; K.uvMap = null; }
    K.rgb = [0.9, hw, 0]; K.uvMap = (s, _y, dd) => [s - c, dd]; if (show) { const f0 = K.f; K.f = { ...f0, oy: f0.oy + gs[j] }; T.pavePool(K, c - hw - 1.6, c + hw + 1.6, 0.02, 3.4); K.f = f0; } K.rgb = null; K.uvMap = null;
  });
  if (L < 2 && S.doors.length) for (const i of S.round ? [S.doors[0], S.doors[2] + 1] : [S.doors[0]]) if (i >= i0 && i <= i1) { paint([0.23, 0.155, 0.07], 1); const x = i * bw, d = 1.02 + 0.7 * (S.portico ? 1 : 0); letters(K, 'roofkit', 'B ALDERMAN', x, 1.02, d, 0.13, 0.015, 2, 0.12); letters(K, 'roofkit', '& CO', x, 0.8, d, 0.13, 0.015, 2, 0.12); K.col = null; } // small capitals on the pedestals beside the doors
  // the order, one at every bay line; the architrave it carries steps out with the portico
  for (let i = i0; i <= i1; i++) { if (i === i1 && i < S.bays) continue; const s = i * bw, p = Math.max(i < S.bays ? proj(i) : 0, i > 0 ? proj(i - 1) : 0), x = i === 0 ? 0.98 : i === S.bays ? len - 0.98 : s; order(x, S.round || p > 0 || (!!S.brick && i > 1 && i < S.bays - 1), p, p > 0); }
  const steps: [number, number, number][] = []; for (let i = i0; i < i1; i++) { const p = proj(i), q = steps[steps.length - 1]; if (q && q[2] === p) q[1] = (i + 1) * bw; else steps.push([i * bw, (i + 1) * bw, p]); }
  for (const [a, b, p] of steps) { const e = p ? 0.9 : 0; K.resetState(0.92); K.box(LIME, a - e, b + e, Y.arch, Y.base - 0.35, 0, 0.72 + p, ['back', ...(p || a === 0 || b >= len - 0.01 ? [] : ['left', 'right'])], 1, 0.55); K.box(LIME, a - e - 0.02, b + e + 0.02, Y.base - 0.35, Y.base, 0, 1.0 + p, ['back', ...(p || a === 0 || b >= len - 0.01 ? [] : ['left', 'right'])], 1, 0.4); }
  if (S.round && L < 2) for (const i of [2, 3, 4, 5, 6]) { const x = (i + 0.5) * bw, p = proj(i) + 0.3; paint([0.55, 0.53, 0.48], 0.9); K.bar('roofkit', [x, Y.base + 0.5, p], [x, Y.base + 4.6, p + 3.4], 0.1); K.col = null; } // flagpoles leaning out over the portico
  // third to sixth stories: square panels, then three equal rows; brick between the ends on Madison
  const W: MatKey = S.brick ? 'terracotta_buff' : LIME, rows: [number, number, number][] = [[Y.base, Y.third, 3.3], ...[0, 1, 2].map((q) => [Y.third + q * 5, Y.third + (q + 1) * 5, 3.15] as [number, number, number])];
  rows.forEach(([y0, y1, h], r) => { const m = r && S.brick ? W : LIME, hs = cs.map((c) => ({ s0: c - up, s1: c + up, y0: y0 + 1.05, y1: y0 + 1.05 + h, arch: false })); K.resetState(0.95); const put = r ? highWall : wall; if (m === LIME) put(m, x0, x1, y0, y1, hs); else { const n = hs.length; put(LIME, x0, x0 + bw, y0, y1, hs.slice(0, 1)); put(m, x0 + bw, x1 - bw, y0, y1, hs.slice(1, n - 1)); put(LIME, x1 - bw, x1, y0, y1, hs.slice(n - 1)); } // (the end bays are stone all the way up)
    hs.forEach((o, j) => { const c = cs[j]; K.resetState(0.95); reveal(o, 0.42, m); triple(o, 0.42, o.y0, o.y1); if (L === 2) return; K.grime = 0.95; K.box(LIME, o.s0 - 0.25, o.s1 + 0.25, o.y0 - 0.22, o.y0, 0, 0.2, ['back'], 1, 0.45); if (rnd() < 0.8) streak(o.s0 - 0.2, o.s1 + 0.2, o.y0 - 0.22, 0.9 + rnd() * 0.6, 0.3 + rnd() * 0.4);
      if (!r) { K.box(LIME, o.s0 - 0.35, o.s0, o.y0, o.y1 + 0.35, 0, 0.12, ['back', 'bottom'], 1, 0.8); K.box(LIME, o.s1, o.s1 + 0.35, o.y0, o.y1 + 0.35, 0, 0.12, ['back', 'bottom'], 1, 0.8); K.box(LIME, o.s0, o.s1, o.y1, o.y1 + 0.35, 0, 0.12, ['back', 'left', 'right'], 1, 0.6); K.box(LIME, c - 0.28, c + 0.28, o.y1 - 0.05, o.y1 + 0.5, 0, 0.24, ['back'], 1, 0.6); const q = c + bw / 2; if (q < x1 - 0.2 && bw / 2 - up > 1) K.box(LIME, q - 0.55, q + 0.55, o.y0 + 0.4, o.y1 - 0.4, 0, 0.1, ['back'], 1, 0.75); } });
    if (!r) { K.resetState(0.92); K.box(LIME, x0, x1, y1 - 0.3, y1, 0, 0.32, L === 2 ? ['back', 'left', 'right', 'bottom'] : ['back', 'left', 'right'], 1, 0.45); } });
  // the frieze, the arcade of the seventh and eighth, the cornice
  K.resetState(0.93); K.wall(LIME, x0, x1, Y.sixth, Y.frieze + 0.01); K.box(LIME, x0, x1, Y.frieze - 0.4, Y.frieze, 0, 0.45, ['back', 'left', 'right'], 1, 0.45); if (L < 2) for (let s = x0 + 0.6; s < x1 - 0.4; s += 1.45) K.box(LIME, s - 0.28, s + 0.28, Y.sixth + 0.35, Y.frieze - 0.4, 0, 0.1, ['back', 'top', 'bottom'], 1, 0.8);
  const hi = cs.map((c) => ({ s0: c - up, s1: c + up, y0: Y.hi, y1: Y.hiSpring - 0.4, arch: true })); highWall(LIME, x0, x1, Y.frieze, Y.cornice, hi);
  hi.forEach((o, j) => { const c = cs[j], d = L === 2 ? 0 : -0.48; K.resetState(0.95); reveal(o, 0.5, LIME); triple(o, 0.5, o.y0, 38.4); paint(null, 0.85); if (L < 2) K.box(LIME, o.s0, o.s1, 38.4, 39.0, d, d + 0.25, ['back', 'left', 'right'], 1, 0.6); else K.wall(LIME, o.s0, o.s1, 38.4, 39.0); triple(o, 0.5, 39.0, o.y1); lunette(c, o.y1, up, d); if (L < 2) { K.resetState(0.95); K.box(LIME, c - 0.24, c + 0.24, o.y1 + up - 0.05, o.y1 + up + 0.55, 0, 0.26, ['back'], 1, 0.6); } });
  K.resetState(0.6); K.wall(LIME, x0, x1, Y.cornice, Y.top); K.resetState(0.93); const t = S.tower ? [S.tower[0] * bw, S.tower[1] * bw] : null, c0 = t && t[0] < 0.1 ? t[1] : x0, c1 = t && t[0] >= 0.1 ? t[0] : x1, e0 = c0 < 0.1 ? 1 : 0, e1 = c1 > len - 0.1 ? 1 : 0, ends = [...(c0 < 0.1 || t ? [] : ['left']), ...(c1 > len - 0.1 || t ? [] : ['right'])];
  if (t) { K.wall(LIME, t[0], t[1], Y.cornice, Y.top); K.box(LIME, t[0] - (t[0] < 0.1 ? 0.35 : 0), t[1] + (t[1] > len - 0.1 ? 0.35 : 0), Y.cornice + 0.2, Y.cornice + 0.75, 0, 0.35, ['back'], 1, 0.5); }
  if (c1 - c0 > 1) {
    K.box(LIME, c0 - e0 * 0.35, c1 + e1 * 0.35, Y.cornice, Y.cornice + 0.9, 0, 0.35, ['back', 'left', 'right', 'top'], 0.95, 0.6);
    if (L < 2) for (let s = c0 + 0.45; s < c1 - 0.2; s += 0.95) K.box(LIME, s - 0.2, s + 0.2, Y.cornice + 0.9, Y.cornice + 1.35, 0.3, 1.6, ['back', 'top'], 0.85, 0.5);
    K.box(LIME, c0 - e0 * 1.9, c1 + e1 * 1.9, Y.cornice + 1.35, Y.top, 0, 1.9, ['back', ...ends], 1, 0.35); K.box(LIME, c0 - e0 * 0.35, c1 + e1 * 0.35, Y.cornice + 0.9, Y.cornice + 1.35, 0, 0.3, ['back', 'left', 'right', 'top', 'bottom'], 0.7, 0.6);
  }
  for (const c of cs) if (!inT(i0)) streak(c - bw * 0.45, c + bw * 0.45, Y.cornice - 0.02, 1.6 + rnd(), 0.35 + rnd() * 0.3);
  // the five stories over the Madison end: buff brick, pairs of windows, the middle two stories joined by a slim column
  const ti = cs.map((c, j) => [c, i0 + j] as P2).filter(([, i]) => inT(i)); if (!ti.length) return; const t0 = Math.max(x0, S.tower![0] * bw), t1 = Math.min(x1, S.tower![1] * bw), fh = (Y.tower - 1.4 - Y.top) / 5; const M: MatKey = 'terracotta_buff';
  for (let f = 0; f < 5; f++) { const y0 = Y.top + f * fh, hs = ti.map(([c]) => ({ s0: c - up * 0.82, s1: c + up * 0.82, y0: y0 + 0.75, y1: y0 + fh - 0.75, arch: false })); K.resetState(0.92); highWall(M, t0, t1, y0, y0 + fh, hs); for (const h of hs) { K.resetState(0.92); reveal(h, 0.3, M); triple(h, 0.3, h.y0, h.y1, [0.5]); if (L < 2) K.box(LIME, h.s0 - 0.15, h.s1 + 0.15, h.y0 - 0.18, h.y0, 0, 0.14, ['back'], 1, 0.5); } if (f === 0 || f === 2 || f === 3) { K.resetState(0.9); K.box(LIME, t0, t1, y0 + fh - 0.28, y0 + fh, 0, 0.24, ['back', 'left', 'right'], 1, 0.5); } }
  K.resetState(0.92); const y = Y.tower - 1.4; K.wall(M, t0, t1, y, Y.tower); K.box(LIME, t0 - (t0 < 0.1 ? 0.8 : 0), t1 + (t1 > len - 0.1 ? 0.8 : 0), Y.tower - 0.7, Y.tower + 0.25, 0, 0.8, ['back', ...(t0 < 0.1 ? [] : ['left']), ...(t1 > len - 0.1 ? [] : ['right'])], 1, 0.45);
}

const NW: P2 = [-5.39, -983.0], NE: P2 = [122.38, -982.96], SE: P2 = [122.41, -923.37], SW: P2 = [-5.27, -923.45];
const SIDES: Record<string, Side> = {
  fifth: { a: NW, b: SW, bays: 9, portico: [3, 6], doors: [3, 4, 5], show: (i) => i < 3 || i > 5, round: true, tower: null },
  e34: { a: SW, b: SE, bays: 17, portico: [5, 8], doors: [6], show: (i) => i < 4 || i > 14, round: false, tower: [13, 17] },
  e35: { a: NE, b: NW, bays: 17, portico: null, doors: [], show: (i) => i < 2 || i > 14, round: false, tower: [0, 4] },
  madison: { a: NE, b: SE, bays: 9, portico: null, doors: [4], show: () => true, round: false, tower: [0, 9], brick: true },
};
SIDES.madison.a = SE; SIDES.madison.b = NE; // (left to right for someone standing on Madison)
/** one front a street side: the shell cutter takes a wall only when all of it lies inside one front, and engine's walls here run the whole block */
const RUNS: [string, string, number, number, BuildingSpec['lots']?][] = [['store_fifth', 'fifth', 0, 9], ['store_34', 'e34', 0, 17, [{ a: [91.5, -983], b: [91.5, -923.4], from: 44.3 }]], ['store_35', 'e35', 0, 17], ['store_madison', 'madison', 0, 9]];
export const STORE: BuildingSpec[] = RUNS.map(([id, side, i0, i1, lots]) => {
  const S = SIDES[side], at = (q: number): P2 => [S.a[0] + (S.b[0] - S.a[0]) * q, S.a[1] + (S.b[1] - S.a[1]) * q], a = at(i0 / S.bays), b = at(i1 / S.bays), face: FaceSpec = { a, b, kind: 'street' };
  return { id, name: 'Department store', address: '355 Fifth Avenue', gameId: 4369, bbox: [Math.min(a[0], b[0]) - 0.02, Math.max(a[0], b[0]) + 0.02, Math.min(a[1], b[1]) - 0.02, Math.max(a[1], b[1]) + 0.02], collapse: 'faces' as const, floors: [{ kind: 'single' as const, h: Y.top }], cornice: { h: 0, proj: 0 }, roofH: Y.tower, reveal: 0.4,
    ownSigns: true, seat: [NW, NE, SE, SW], faces: [face], ...(lots ? { lots } : {}), tint: { limestone_smooth: [0.8, 0.79, 0.76], terracotta_buff: [0.74, 0.72, 0.62], brick: [0.95, 1.0, 1.0], stone: [1.2, 1.25, 1.3] } as BuildingSpec['tint'],
    ownFar: true, build: (k: Kit, oy: number, lod: Lod, t: FacadeTools, part?: 'distant' | 'flood') => {
      if (part) { // past 260 m: the arcade, the plain stories, the high arches, and the Madison end over them
        const W = farOnly(k, [0.4, 0.37, 0.3]), { fr, L: len } = t.frameFor(a, b, oy), y = [0.4, Y.base, Y.frieze, Y.cornice]; k.resetState(); k.f = fr; const STONE: V3 = [0.4, 0.37, 0.3], BUFF: V3 = [0.34, 0.3, 0.21];
        k.wall('paint', 0, len, -1.4, y[0]); for (const [y0, y1, r, c] of [[y[0], y[1], 2, STONE], [y[1], y[2], 4, S.brick ? BUFF : STONE], [y[2], y[3], 2, STONE]] as [number, number, number, V3][]) { k.col = c; W.windows(0, len, y0, y1, r, S.bays, false); } k.col = null;
        { const q = S.tower ? [S.tower[0] > 0 ? 0 : (S.tower[1] / S.bays) * len, S.tower[0] > 0 ? (S.tower[0] / S.bays) * len : len] : [-0.8, len + 0.8]; k.wall('paint', 0, len, Y.cornice, Y.top); if (q[1] - q[0] > 1) k.box('paint', q[0], q[1], Y.cornice + 0.6, Y.top, 0, 1.5, ['back'], 1, 0.6); } if (!S.tower) return; const s0 = (S.tower[0] / S.bays) * len, s1 = (S.tower[1] / S.bays) * len; k.col = BUFF; W.windows(s0, s1, Y.top, Y.tower, 5, S.tower[1] - S.tower[0], false); if (S.tower[0] > 0) { k.f = t.frameFor([91.5, NW[1]], [91.5, SW[1]], oy).fr; k.col = [0.2, 0.13, 0.09]; k.wall('paint', 0, SW[1] - NW[1], Y.cornice, Y.tower); } k.col = null; return;
      }
       K = k; T = t; L = lod; n0 = 1906 + i0 * 7 + side.length; run(S, i0, i1, oy); K.resetState(); },
    proxy: (k: Kit, oy: number, t: FacadeTools) => { const { fr, L: len } = t.frameFor(a, b, oy), O = 'shadow' as const; k.resetState(); k.f = fr; k.box(O, 0, len, -1, Y.top - 0.1, -1.3, -0.6, ['bottom']); k.box(O, -1.4, len + 1.4, Y.cornice + 1.35, Y.top, -0.7, 1.45, []); k.box(O, 0, len, Y.arch, Y.base, -0.7, 0.9, []);
      for (let i = 0; i <= S.bays; i++) { const x = Math.min(len - 0.98, Math.max(0.98, (i * len) / S.bays)); k.box(O, x - 0.55, x + 0.55, -1, Y.arch, -0.6, 0.6, ['bottom']); } if (S.tower) k.box(O, (S.tower[0] / S.bays) * len, (S.tower[1] / S.bays) * len, Y.top - 0.5, Y.tower, -1.3, -0.4, []); } };
});
/** the pedestals of the order, [wall start, wall end, how far out], for people to walk round (./standOut) */
export const PEDESTAL_FOOT = Object.values(SIDES).flatMap((S) => { const len = Math.hypot(S.b[0] - S.a[0], S.b[1] - S.a[1]), at = (q: number): P2 => [S.a[0] + ((S.b[0] - S.a[0]) * q) / len, S.a[1] + ((S.b[1] - S.a[1]) * q) / len], P = S.portico; return Array.from({ length: S.bays + 1 }, (_, i): [P2, P2, number] => { const x = i === 0 ? 0.98 : i === S.bays ? len - 0.98 : (i * len) / S.bays; return [at(x - 0.95), at(x + 0.95), 0.95 + (P && i >= P[0] && i <= P[1] ? 0.7 : 0)]; }); });
