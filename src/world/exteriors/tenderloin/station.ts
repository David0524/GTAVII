/** The 23rd Precinct's station house of 1907, 134-138 W 30th (3737): a small castle. Rough granite below with four round towers and crenels, a deep arch for the cars, red-brown brick above, a balcony under
 *  an arch on the third floor, a crenellated parapet on brackets. After the photograph (view 27) and text of the Penn area environmental statement of 2022, chapter 8 (study only): confidence B, it stands unchanged. */
import type { BuildingSpec, FacadeTools, Hole } from '../facade';
import type { Kit } from '../kit';
import { roofOf } from './roofs';
import { arch, block, corbels, crenels, pierced, prism, rect, rockFace, turn, type Lod, type P2, type Skin } from './mason';

const GRAN: Skin = { m: 'limestone_smooth', c: [0.46, 0.46, 0.445] }, SMOOTH: Skin = { m: 'limestone_smooth', c: [0.6, 0.59, 0.57] }, BRICK: Skin = { m: 'brick', c: [0.56, 0.6, 0.62] };
const A: P2 = [-480.71, -578.16], B: P2 = [-506.76, -578.14], L = 26.05, H = 25, RING = [-506.65, -550.18, -506.76, -578.14, -480.71, -578.16, -480.7, -575.4, -481.32, -575.4, -481.22, -550.2];
/** round towers: middle, radius, how far their middle stands behind the front */
const TOWERS: [number, number, number][] = [[2.35, 2.35, 1.6], [9.7, 1.65, 1.05], [18.1, 1.65, 1.05], [L - 2.35, 2.35, 1.6]], GATE: [number, number] = [11.6, 16.2], TOP = 10.2;
/** a granite wall with its openings, rock-faced near by */
const gran = (k: Kit, t: FacadeTools, lod: Lod, s0: number, s1: number, y0: number, y1: number, H: Hole[], o: Parameters<typeof pierced>[9]) => { pierced(k, t, lod, GRAN, s0, s1, y0, y1, H, o); if (lod < 2) rockFace(k, GRAN, s0, s1, 1.2, y1 - 0.8, H, Math.round((k.f.ox + s0) * 7) % 97); };
function station(k: Kit, oy: number, lod: Lod, t: FacadeTools) {
  const fr = t.frameFor(A, B, oy).fr, home = () => { k.f = fr; k.resetState(); }; home();
  // ---- granite: a battered foot, tall windows in threes, two tiers
  const tiers = (a: number, b: number, n: number): Hole[] => { const p = (b - a) / n; return Array.from({ length: n }, (_, i) => a + (i + 0.5) * p).flatMap((c) => [rect(c - p * 0.36, c + p * 0.36, 2.0, 5.5), rect(c - p * 0.36, c + p * 0.36, 6.2, 8.7)]); };
  for (const [a, b] of [[3.9, 8.6], [19.2, 22.15]] /* (into the towers: a slit stood open beside them) */ as P2[]) { gran(k, t, lod, a, b, -0.6, TOP, tiers(a < 9 ? 4.75 : 19.8, a < 9 ? 8 : 21.4, a < 9 ? 3 : 2), { trim: SMOOTH, deep: 0.4 }); block(k, GRAN, a, b, -0.6, 1.1, 0, 0.14, ['back', 'bottom']); }
  // the gate: an arch four and a half meters wide, the dark of the vaulted drive behind it, the city's seal over it, small windows beside
  const c = (GATE[0] + GATE[1]) / 2, r = (GATE[1] - GATE[0]) / 2; gran(k, t, lod, 10.8, 17, -0.6, TOP, [arch(GATE[0], GATE[1], -0.6, 5.7), rect(c - 1.5, c - 0.6, 7.4, 9), rect(c + 0.6, c + 1.5, 7.4, 9)], { deep: 0.5, dark: false, rail: false, trim: SMOOTH });
  { const N = lod === 2 ? 6 : 12, ring = (q: number, d: number): [number, number, number][] => Array.from({ length: N + 1 }, (_, i) => { const a = Math.PI * (1 - i / N); return [c + (r + q) * Math.cos(a), 5.7 - r + (r + q) * Math.sin(a), d]; }); k.col = SMOOTH.c; k.grime = 0.9; k.strip('limestone_smooth', ring(0, 0.12), ring(0.6, 0.12)); k.strip('limestone_smooth', ring(0.6, 0.12), ring(0.6, 0)); for (const [a, b] of [[GATE[0] - 0.6, GATE[0]], [GATE[1], GATE[1] + 0.6]]) k.box('limestone_smooth', a, b, -0.6, 5.7 - r, 0, 0.12, ['back', 'bottom']);
    // dark drive, oak doors standing back in it, a wicket, two green lamps
    k.col = [0.02, 0.019, 0.017]; k.grime = 1; k.wall('roofkit', GATE[0], GATE[1], -0.6, 5.7 - r, -0.42); k.strip('roofkit', ring(0, -0.42).map(([x]): [number, number, number] => [x, 5.7 - r, -0.42]), ring(0, -0.42)); k.col = [0.075, 0.05, 0.03]; for (const [a, b] of [[GATE[0] + 0.05, c - 0.03], [c + 0.03, GATE[1] - 0.05]]) k.box('paint', a, b, -0.2, 3.3, -0.41, -0.33, ['back']); if (lod < 2) { k.col = [0.05, 0.034, 0.022]; for (const x of [GATE[0] + 0.8, c - 0.8, c + 0.8, GATE[1] - 0.8]) for (const y of [0.4, 1.8]) k.box('paint', x - 0.42, x + 0.42, y, y + 1.1, -0.33, -0.31, ['back']); }
    k.col = SMOOTH.c; k.box('limestone_smooth', c - 0.55, c + 0.55, 6.3, 7.35, 0, 0.14, ['back']); if (lod < 2) for (const x of [GATE[0] - 0.95, GATE[1] + 0.95]) { k.col = [0.05, 0.05, 0.05]; k.box('paint', x - 0.03, x + 0.03, 3.1, 3.16, 0.1, 0.62, []); k.col = [0.1, 0.62, 0.25]; k.box('globe', x - 0.15, x + 0.15, 3.16, 3.52, 0.42, 0.72, []); } k.col = null; }
  // ---- the towers: slit windows, a corbelled ring, crenels
  for (const [s, rad, back] of TOWERS) { const n = 12, R = turn(s, -back, rad, n, Math.PI / 12), big = rad > 2; prism(k, R, (l, i) => { if (i > 0 && i < n / 2) return; /* (the back half stands in the wall) */ const m = l / 2, mid = i === 9; gran(k, t, lod, 0, l, -0.6, TOP, mid && big ? [rect(m - 0.3, m + 0.3, 1.8, 5.2), rect(m - 0.3, m + 0.3, 6.3, 8.6)] : mid ? [rect(m - 0.24, m + 0.24, 2.2, 4.8), rect(m - 0.24, m + 0.24, 6.4, 8.4)] : [], { deep: 0.35, trim: SMOOTH }); block(k, GRAN, -0.05, l + 0.05, -0.6, 1.2, -0.1, 0.12, ['bottom']); });
    prism(k, turn(s, -back, rad + 0.38, n, Math.PI / 12), (l, i) => { if (i > 0 && i < n / 2) return; if (lod < 2) corbels(k, SMOOTH, 0, l, TOP - 0.75, 0.75, 0.37, l / 2, -0.38); block(k, SMOOTH, -0.06, l + 0.06, TOP, TOP + 0.35, -0.5, 0.06, []); block(k, BRICK, 0, l, TOP + 0.35, TOP + 1.05, -0.35, 0); if (i % 2 === 0) block(k, BRICK, 0.06, l - 0.06, TOP + 1.05, TOP + 1.65, -0.35, 0); }); home(); }
  corbels(k, SMOOTH, 4.4, L - 4.4, TOP - 0.6, 0.6, 0.3, 0.75); block(k, SMOOTH, 4.2, L - 4.2, TOP, TOP + 0.35, -0.3, 0.36, ['back']);
  // ---- brick above, set back a hand's breadth; windows in twos and threes; the balcony under its arch
  const D = -0.35, rows = [[11.6, 13.7], [15.3, 17.4], [18.9, 21]], cols: [number, number][] = [[2.2, 1], [5.2, 3], [9.5, 2], [18.3, 2], [21.6, 3], [L - 1.7, 1]], H1: Hole[] = [];
  for (const [y0, y1] of rows) for (const [x, n] of cols) for (let i = 0; i < n; i++) { const q = x + (i - (n - 1) / 2) * 1.12; H1.push(rect(q - 0.4, q + 0.4, y0, y1)); } for (const [y0, y1] of rows.slice(1)) for (const x of [c - 1.1, c, c + 1.1]) H1.push(rect(x - 0.4, x + 0.4, y0 + (y0 > 18 ? 0 : 0.5), y1 + (y0 > 18 ? 0 : 0.2)));
  pierced(k, t, lod, BRICK, 0, 11.2, TOP, 22, H1.filter((h) => h.s1 < 11.2), { d: D, trim: SMOOTH, deep: 0.26 }); pierced(k, t, lod, BRICK, 16.6, L, TOP, 22, H1.filter((h) => h.s0 > 16.6), { d: D, trim: SMOOTH, deep: 0.26 });
  pierced(k, t, lod, BRICK, 11.2, 16.6, TOP, 14.9, [arch(c - 1.95, c + 1.95, 10.5, 14.4)], { d: D, deep: 1.3, dark: true, trim: SMOOTH }); pierced(k, t, lod, BRICK, 11.2, 16.6, 14.9, 22, H1.filter((h) => h.s0 > 11.2 && h.s1 < 16.6), { d: D, trim: SMOOTH, deep: 0.26 });
  block(k, BRICK, 11.4, 16.4, TOP + 0.35, TOP + 1.15, 0.05, 0.3); block(k, SMOOTH, 11.35, 16.45, TOP + 1.15, TOP + 1.3, 0.0, 0.36, []);
  for (const y of [14.75, 18.3]) block(k, SMOOTH, 0, L, y, y + 0.16, D, D + 0.07, ['back']);
  // the top: brackets, a course, a parapet with crenels
  corbels(k, SMOOTH, 0, L, 21.7, 0.95, 0.5, 0.82, D); block(k, SMOOTH, -0.1, L + 0.1, 22.6, 22.95, D - 0.3, D + 0.62, []); block(k, BRICK, 0, L, 22.95, 24, D, D + 0.5); crenels(k, BRICK, 0, L, 24, D, D + 0.5, 1.2, 0.85, 0.95); if (lod < 2) crenels(k, SMOOTH, 0, L, 24.95, D - 0.04, D + 0.54, 1.2, 0.85, 0.1);
  // flanks, back and roof
  const P = RING, w = (a: P2, b: P2) => { const f = t.frameFor(a, b, oy); k.f = f.fr; k.resetState(); k.col = [0.72, 0.72, 0.72]; k.grime = 0.85; k.wall('brick_soot', 0, f.L, -0.5, 24, 0); k.col = null; }; for (let i = 0; i < P.length; i += 2) { const j = (i + 2) % P.length, a: P2 = [P[j], P[j + 1]], b: P2 = [P[i], P[i + 1]]; if (Math.abs(a[1] + 578.15) < 0.1 && Math.abs(b[1] + 578.15) < 0.1) continue; w(a, b); }
  home(); roofOf(k, Array.from({ length: P.length / 2 }, (_, i): P2 => [P[i * 2], P[i * 2 + 1]]), oy + 23.2); k.resetState();
}
export const STATION: BuildingSpec = { id: 'tl_station30', name: '23rd Precinct station house', address: '134 WEST 30 STREET', gameId: 3737, bbox: [-506.76, -480.7, -578.16, -550.18], collapse: 'faces', floors: [{ kind: 'single', h: 0.1 }], cornice: { h: 0, proj: 0 }, roofH: H, reveal: 0, blades: [], ownSigns: true, ownFar: true, cut: { ring: RING, h: H }, seat: [A, B], faces: [{ a: A, b: B, kind: 'street' }],
  build: (k, oy, lod, t, part) => { if (part !== 'flood') station(k, oy, part ? 2 : lod, t); },
  proxy: (k, oy, t) => { k.f = t.frameFor(A, B, oy).fr; k.box('shadow', 0.1, L - 0.1, -0.5, 24.4, -27.5, -0.5, ['bottom']); for (const [s, r, back] of TOWERS) k.box('shadow', s - r * 0.8, s + r * 0.8, -0.5, TOP + 1, -back - r * 0.8, -back + r * 0.8, ['bottom']); } };
