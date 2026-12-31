/** Houses that come with engine's third batch of masses (building research 747 and 749 west): the parish of St. Columba on W 25th Street and Penn South's corner at Eighth and W 23rd.
 *  St. Columba's church (1845) and school (T. H. Poole, 1909), demolished 2026: after the photographs of 1940, of the 1980s (block 749 lot 17) and of about 2023 at
 *  https://forgotten-ny.com/2026/06/r-i-p-st-columba/. Confidence B. The gable is pale: the red paint of 2023 is later. NOT KNOWN for 1974 and left out: the four small spires and the
 *  square tower of 1940. OFF until the ids are in the city data. */
import type { BuildingSpec } from '../facade';
import type { Kit } from '../kit';
import { BATCH3, fit, OUT, paint, plain, ring, soot, sub, wallWith, win, type Lod, type P2, type V3, type Win } from './parts';
import { coping, drawn, shops } from './pending';
import { house, onBrick, up } from './w23south';

const X0 = -1038.8, X1 = -1019, X2 = -999.2, ZB = -231.3, ZN = -204.2, ZS = -201.2;
const PALE: V3 = [0.47, 0.44, 0.38], TAN: V3 = onBrick([0.33, 0.265, 0.175]), STONE: V3 = [0.44, 0.42, 0.37], WOOD: V3 = [0.1, 0.065, 0.045], LEAD: V3 = [0.05, 0.05, 0.048];
/** a church window: dark glass behind stone mullions that part into two lancets, the pale frame round it */
function lancet(k: Kit, l: Lod, w: Win, frame: number, parts: number) {
  win(w, 'brick_paint', 0, 0.3, 0.12); const a = w.c - w.w / 2, d = l === 2 ? 0.03 : -0.22; paint(STONE, 0.95);
  if (l < 2) { for (let i = 1; i < parts; i++) { const s = a + (i * w.w) / parts; k.box('paint', s - 0.045, s + 0.045, w.y0, w.y1 + w.rise! * 0.45, d - 0.08, d, ['back']); } for (let y = w.y0 + 1.15; y < w.y1; y += 1.15) k.wall('paint', a, a + w.w, y, y + 0.05, d - 0.02); for (let i = 0; i < parts; i++) ring(a + ((i + 0.5) * w.w) / parts, w.w / parts / 2 - 0.05, w.y1 - 0.1, w.rise! * 0.55, 0.07, 'paint', d - 0.03, 0.03); }
  paint(STONE, 1); k.box('paint', a - frame, a, w.y0, w.y1, 0, 0.07, ['back']); k.box('paint', a + w.w, a + w.w + frame, w.y0, w.y1, 0, 0.07, ['back']); ring(w.c, w.w / 2, w.y1, w.rise!, frame, 'paint', 0, 0.07); k.box('paint', a - frame, a + w.w + frame, w.y0 - 0.16, w.y0, 0, 0.12, ['back']);
}
const W = X1 - X0, MID = W / 2;
/** the gable: low shoulders, a steep rise, a raised middle with the round window over the tall one */
const CHURCH = drawn(920174, "St. Columba's Church", 12, [[[X0, ZN], [X1, ZN]], [[X0, ZB], [X0, ZN]], [[X1, ZB], [X0, ZB]], [[X1, ZN], [X1, ZB]]], { brick_paint: onBrick(PALE), brick: [0.75, 0.75, 0.8] }, (k, l, _t, L, n) => {
  if (n) { paint(null, 0.8); k.wall('brick', 0, L, -1.2, 12, 0); soot(0.2, L - 0.2, 11.9, 2, 0.5, 0, 2.6);
    if (n === 2) { paint(null, 0.78); k.poly('brick', [[0, 12, 0], [L, 12, 0], [L / 2, 16, 0]], OUT); } return; }
  const m = 'brick_paint' as const, lo = 6.4, ya = 12.4, yb = 14.6, yc = 15.9, yt = 17.6, c0 = MID - 3.25, c1 = MID + 3.25, side: Win[] = [3.55, L - 3.55].map((c) => ({ c, w: 1.3, y0: 7.75, y1: 9.7, rise: 0.95 })), tall: Win = { c: MID, w: 2.1, y0: 7.75, y1: 12.6, rise: 1.45 };
  paint(null, 0.93); wallWith(m, 0, c0, lo, 11.4, [side[0]]); wallWith(m, c1, L, lo, 11.4, [side[1]]); k.poly(m, [[0, 11.4, 0], [c0, 11.4, 0], [c0, yb, 0], [0, ya, 0]], OUT); k.poly(m, [[c1, 11.4, 0], [L, 11.4, 0], [L, ya, 0], [c1, yb, 0]], OUT);
  wallWith(m, c0, c1, lo, 14.35, [tall]); k.poly(m, [[c0, 14.35, 0], [c1, 14.35, 0], [c1, yc, 0], [MID, yt, 0], [c0, yc, 0]], OUT);
  for (const w of side) lancet(k, l, w, 0.2, 2); lancet(k, l, tall, 0.28, 3);
  // the round window: a stone ring standing out, dark glass in it
  const seg = l === 2 ? 10 : 20, R = (r: number, d: number): V3[] => Array.from({ length: seg + 1 }, (_, i) => { const q = -(i * 2 * Math.PI) / seg; return [MID + r * Math.cos(q), 15.3 + r * Math.sin(q), d]; });
  paint(STONE, 1); k.strip('paint', R(0.5, 0.08), R(0.78, 0.08)); if (l < 2) { paint(STONE, 0.6); k.strip('paint', R(0.78, 0.08), R(0.78, 0)); k.strip('paint', R(0.5, 0.01), R(0.5, 0.08)); } paint(LEAD, 1); k.poly('paint', R(0.5, 0.012).slice(0, seg).reverse(), OUT);
  // buttresses at the raised middle, each under a small stone gable
  for (const s of [c0 + 0.1, c1 - 0.8]) { paint(null, 0.88); k.box(m, s, s + 0.7, lo, 12.9, 0, 0.45, ['back', 'top']); paint(STONE, 1); k.poly('paint', [[s - 0.06, 12.9, 0.5], [s + 0.76, 12.9, 0.5], [s + 0.35, 13.55, 0.5]], OUT); for (const e of [-1, 1]) { const x = s + 0.35 + e * 0.41; k.poly('paint', e < 0 ? [[x, 12.9, 0], [x, 12.9, 0.5], [s + 0.35, 13.55, 0.5], [s + 0.35, 13.55, 0]] : [[x, 12.9, 0.5], [x, 12.9, 0], [s + 0.35, 13.55, 0], [s + 0.35, 13.55, 0.5]], [e * 0.85, 0.53, 0]); } }
  // stone copings up the slopes
  for (const [p, q] of [[[-0.1, ya], [c0, yb]], [[c0 - 0.12, yc], [MID, yt]], [[MID, yt], [c1 + 0.12, yc]], [[c1, yb], [L + 0.1, ya]]] as [P2, P2][]) { const t = 0.26, z = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = -(q[1] - p[1]) / z, ny = (q[0] - p[0]) / z; paint(STONE, 1); k.poly('paint', [[p[0], p[1] - t, 0.12], [q[0], q[1] - t, 0.12], [q[0], q[1] + 0.06, 0.12], [p[0], p[1] + 0.06, 0.12]], OUT); k.poly('paint', [[p[0], p[1] + 0.06, 0.12], [q[0], q[1] + 0.06, 0.12], [q[0], q[1] + 0.06, -0.4], [p[0], p[1] + 0.06, -0.4]], [nx, ny, 0]); if (l < 2) k.poly('paint', [[p[0], p[1] - t, 0], [q[0], q[1] - t, 0], [q[0], q[1] - t, 0.12], [p[0], p[1] - t, 0.12]], [-nx, -ny, 0], 0.45); }
  for (const [s, y0, y1, e] of [[c0, yb, yc, -1], [c1, yb, yc, 1]] as const) { paint(null, 0.9); k.poly(m, e < 0 ? [[s, y0, -0.4], [s, y0, 0], [s, y1, 0], [s, y1, -0.4]] : [[s, y0, 0], [s, y0, -0.4], [s, y1, -0.4], [s, y1, 0]], [e, 0, 0], 0.7); }
  // the wall's back and the slate behind it: the ridge runs away from the street
  paint(null, 0.7); k.poly(m, [[L, 11.9, -0.4], [0, 11.9, -0.4], [0, ya, -0.4], [c0, yb, -0.4], [c0, yc, -0.4], [MID, yt, -0.4], [c1, yc, -0.4], [c1, yb, -0.4], [L, ya, -0.4]], [0, 0, -1]);
  const D = ZB - ZN; k.col = null; k.grime = 0.85; const u = Math.hypot(MID, 4); k.poly('slate', [[-0.25, 11.95, -0.4], [MID, 16, -0.4], [MID, 16, D - 0.2], [-0.25, 11.95, D - 0.2]], [-4 / u, MID / u, 0]); k.poly('slate', [[MID, 16, -0.4], [L + 0.25, 11.95, -0.4], [L + 0.25, 11.95, D - 0.2], [MID, 16, D - 0.2]], [4 / u, MID / u, 0]);
  paint(STONE, 0.9); k.box('paint', MID - 0.2, MID + 0.2, yt - 0.1, yt + 0.35, -0.25, 0.15, ['bottom']); k.box('paint', MID - 0.09, MID + 0.09, yt + 0.35, yt + 1.75, -0.14, 0.04, ['bottom']); k.box('paint', MID - 0.42, MID + 0.42, yt + 1.15, yt + 1.33, -0.14, 0.04, []);
  soot(3, L - 3, 7.7, 1.2, 0.3, 0, 3);
});
/** the brick porch in front of it, the full width: arches in threes, woven brick over them, four piers with small gables */
const PORCH = drawn(6377, "St. Columba's Church, porch", 7, [[[X0, ZS], [X1, ZS]], [[X0, ZN], [X0, ZS]]], { brick_paint: TAN }, (k, l, _t, L, n) => {
  const m = 'brick_paint' as const, top = 6.95; paint(null, 0.92); if (n) { k.wall(m, 0, L, -1.2, top, 0); return; }
  const F0 = 1.05, door = (c: number, w: number, y1: number): Win => ({ c, w, y0: F0, y1, rise: w / 2 }), pane = (c: number): Win => ({ c, w: 0.82, y0: 2.1, y1: 3.75, rise: 0.41 });
  const D = [door(1.5, 1.15, 3.6), door(3.6, 1.9, 3.45), door(L / 2, 1.9, 3.45), door(L - 3.6, 1.9, 3.45), door(L - 1.5, 1.15, 3.6)], G = [pane(5.5), pane(L / 2 - 2.05), pane(L / 2 + 2.05), pane(L - 5.5)];
  wallWith(m, 0, L, 1.05, 5.5, [...D, ...G]); k.wall(m, 0, L, 5.5, top, 0); paint(null, 0.7); k.wall(m, 0, L, -1.2, F0, 0); for (const w of G) win(w, m, 0, 0.25, 0.15);
  for (const w of D) { // paneled doors deep in the arch
    const a = w.c - w.w / 2, b = w.c + w.w / 2, d = l === 2 ? 0.02 : -0.45, r = w.w / 2, N = 12, A = (rr: number, z: number): V3[] => Array.from({ length: N + 1 }, (_, i) => { const q = Math.PI * (1 - i / N); return [w.c + rr * Math.cos(q), w.y1 + rr * Math.sin(q), z]; });
    if (l < 2) { paint(null, 0.5); k.poly(m, [[a, F0, 0], [a, F0, d], [a, w.y1, d], [a, w.y1, 0]], [1, 0, 0]); k.poly(m, [[b, F0, d], [b, F0, 0], [b, w.y1, 0], [b, w.y1, d]], [-1, 0, 0]); k.strip(m, A(r, 0), A(r, d), true); paint(STONE, 0.7); k.poly('paint', [[a, F0, 0], [b, F0, 0], [b, F0, d], [a, F0, d]], [0, 1, 0]); }
    paint(WOOD, 1); k.wall('paint', a, b, F0, w.y1, d); paint([0.03, 0.03, 0.032], 1); k.strip('paint', A(r, d).map((p): V3 => [p[0], w.y1, d]), A(r, d));
    if (l < 2) { paint(WOOD, 0.45); k.wall('paint', w.c - 0.015, w.c + 0.015, F0, w.y1, d + 0.01); paint(WOOD, 1.7); const leaf = w.w / 2; for (const s of [a, w.c]) for (const [y0, y1] of [[F0 + 0.18, F0 + 0.95], [F0 + 1.1, w.y1 - 0.15]]) k.wall('paint', s + 0.12, s + leaf - 0.12, y0, y1, d + 0.012); paint(STONE, 0.7); k.box('paint', a, b, w.y1 - 0.06, w.y1 + 0.08, d, d + 0.08, ['back']); }
  }
  for (const w of [...D, ...G]) { paint(STONE, 0.95); ring(w.c, w.w / 2 + 0.02, w.y1, w.rise! + 0.02, w.w > 1.5 ? 0.3 : 0.24, 'paint', 0, 0.06); }
  // stone steps to each group of doors, with rails
  for (const [a, b] of [[0.75, 4.7], [L / 2 - 1.15, L / 2 + 1.15], [L - 4.7, L - 0.75]]) { for (let i = 0; i < 6; i++) { paint([0.36, 0.33, 0.28], 0.95 - (i % 2) * 0.05); k.box('paint', a, b, i ? 0.175 * i : -0.5, 0.175 * (i + 1), 0, 1.5 - i * 0.25, ['back', 'bottom']); } if (l < 2) { k.col = null; k.grime = 0.8; for (const s of [a + 0.04, b - 0.04]) { k.bar('iron', [s, 0.1, 1.42], [s, 1.0, 1.42], 0.04); k.bar('iron', [s, F0, 0.12], [s, F0 + 0.9, 0.12], 0.04); k.bar('iron', [s, 1.0, 1.42], [s, F0 + 0.9, 0.12], 0.045); } } }
  paint(STONE, 0.8); for (const [a, b] of [[0, 0.75], [4.7, L / 2 - 1.15], [L / 2 + 1.15, L - 4.7], [L - 0.75, L]]) k.box('paint', a, b, F0 - 0.1, F0 + 0.06, 0, 0.09, ['back'], 1, 0.6);
  // the piers and the panels between them
  const P = [-0.02, 6.15, L - 7.15, L - 0.73]; for (const s of P) { const w = s < 1 || s > L - 1 ? 0.75 : 1.0, c = s + w / 2, y = w > 0.9 ? 7.55 : 7.1; paint(null, 0.95); k.box(m, s, s + w, -1.2, y, 0, 0.2, ['back']); paint(STONE, 1); k.poly('paint', [[s - 0.04, y, 0.23], [s + w + 0.04, y, 0.23], [c, y + 0.6, 0.23]], OUT); k.poly('paint', [[s - 0.04, y, -0.2], [s - 0.04, y, 0.23], [c, y + 0.6, 0.23], [c, y + 0.6, -0.2]], [-0.75, 0.66, 0]); k.poly('paint', [[s + w + 0.04, y, 0.23], [s + w + 0.04, y, -0.2], [c, y + 0.6, -0.2], [c, y + 0.6, 0.23]], [0.75, 0.66, 0]); }
  for (const [a, b] of [[P[0] + 1.1, P[1] - 0.35], [P[1] + 1.35, P[2] - 0.35], [P[2] + 1.35, P[3] - 0.35]]) { paint(null, 0.62); k.wall(m, a, b, 5.65, 6.45, 0.004); paint(null, 1.12); if (l < 2) { const u = 0.4, c = Math.round((b - a) / u), v = (b - a) / c; for (let i = 0; i < c; i++) for (const e of [0, 1]) { const s = a + i * v, y = 5.65 + e * 0.4; k.poly(m, (i + e) % 2 ? [[s, y + 0.03, 0.03], [s + 0.09, y, 0.03], [s + v, y + 0.36, 0.03], [s + v - 0.09, y + 0.4, 0.03]] : [[s + v - 0.09, y, 0.03], [s + v, y + 0.03, 0.03], [s + 0.09, y + 0.4, 0.03], [s, y + 0.36, 0.03]], OUT); } } paint(null, 1.05); for (const y of [5.52, 6.45]) k.box(m, a - 0.1, b + 0.1, y, y + 0.12, 0, 0.06, ['back'], 1, 0.6); }
  paint(null, 1.0); k.box(m, 0, L, 6.75, top, 0, 0.12, ['back'], 1, 0.55); coping(k, L, 6.97, STONE);
  if (l < 2) { paint([0.02, 0.02, 0.022], 1); k.box('paint', 6.24, 7.06, 2.15, 3.25, 0.2, 0.28, ['back']); paint([0.55, 0.5, 0.36], 1); fit(k, plain(), 'ST. COLUMBA', 6.65, 3.01, 0.284, 0.1, 0.72, 2); for (let i = 0; i < 5; i++) k.wall(plain(), 6.36 + (i % 2) * 0.06, 6.94 - (i % 2) * 0.06, 2.83 - i * 0.12, 2.865 - i * 0.12, 0.284); for (const s of [P[1] + 0.5, P[2] + 0.5]) { paint([0.03, 0.03, 0.032], 1); k.box('paint', s - 0.03, s + 0.03, 3.9, 3.96, 0.2, 0.42, ['back']); paint([1.0, 0.75, 0.42], 1); k.box('globe', s - 0.1, s + 0.1, 3.5, 3.86, 0.3, 0.5, []); } }
});

/** The school: four wide bays and four narrow ones between upright shafts that end as spikes; white glazed terra cotta over a gray ground floor */
const GLAZE: V3 = [0.5, 0.475, 0.41], LOWER: V3 = [0.37, 0.345, 0.29], SCH = X2 - X1;
const BAYS: [number, boolean][] = []; { const nar = 1.1, wide = 2.5, gap = 0.42; let s = 1.12; for (const w of [false, true, false, true, true, false, true, false]) { const q = w ? wide : nar; BAYS.push([s + q / 2, w]); s += q + gap; } }
const SCHOOL = drawn(920175, 'School of St. Columba', 20, [[[X1, ZS], [X2, ZS]], [[X2, ZS], [X2, ZB]], [[X2, ZB], [X1, ZB]], [[X1, ZB], [X1, ZS]]], { brick_paint: onBrick([0.37, 0.32, 0.24]), brick: [0.8, 0.85, 0.95] }, (k, l, _t, L, n) => {
  if (n) { // plain walls: buff brick by the street, common brick behind; the class rooms' windows look to the yards
    const y = 19.6, wins: Win[][] = [1.2, 5.6, 9.6, 13.6].map((v) => (n === 3 ? [] : Array.from({ length: n === 2 ? 5 : 4 }, (_, i): Win => ({ c: n === 2 ? (L * (i + 0.5)) / 5 : L * 0.4 + i * 4.2, w: 1.5, y0: v, y1: v + 2.4 })))), cut = n === 1 ? 4.5 : 0;
    if (cut) { paint(null, 0.95); k.wall('brick_paint', 0, cut, -1.2, y, 0); } if (n === 3) { paint(null, 0.95); k.wall('brick_paint', L - 1.6, L, -1.2, y, 0); }
    const b = n === 3 ? L - 1.6 : L; paint(null, 0.85); let y0 = -1.2; wins.forEach((w, i) => { const y1 = i === 3 ? y : wins[i + 1][0]?.y0 - 0.8 || y0 + 4; wallWith('brick', cut, b, y0, i === 3 ? y : y1, w); for (const q of w) win(q, 'brick', 0, 0.2, 0.05); y0 = y1; }); coping(k, L, y, STONE); return; }
  const m = 'paint' as const, back = l === 2 ? 0 : -0.3, bay = (w: boolean) => (w ? 1.25 : 0.55);
  const opening = (c: number, w: boolean, y0: number, y1: number, rise: number) => { const q: Win = { c, w: bay(w) * 2, y0, y1, ...(rise ? { rise: w ? rise : rise * 0.6 } : {}) }; return q; };
  // the ground floor: a door or window low, a pierced panel, and over the wide bays a round arch
  const low = BAYS.map(([c, w]) => opening(c, w, 0.35, 3.0, 0)), arch = BAYS.map(([c, w]) => (w ? opening(c, w, 3.9, 5.25, 1.2) : opening(c, w, 3.9, 5.1, 0)));
  paint(LOWER, 0.9); wallWith(m, 0, L, -1.2, 3.45, low); wallWith(m, 0, L, 3.45, 7.2, arch);
  const floors: [number, number, number][] = [[8.2, 10.55, 0], [11.45, 13.1, 1.05], [15.2, 17.5, 0]]; paint(GLAZE, 0.95);
  const cuts = [7.2, 11.0, 14.85, 18.15]; const up3 = floors.map(([y0, y1, r]) => BAYS.map(([c, w]) => opening(c, w, y0, y1, r))); up3.forEach((ws, i) => wallWith(m, 0, L, cuts[i], cuts[i + 1], ws));
  BAYS.forEach(([c, w], i) => { const doorBay = i === 3 || i === 4;
    for (const q of [low[i], arch[i], up3[0][i], up3[1][i], up3[2][i]]) { if (q === low[i] && doorBay) { paint(WOOD, 1); k.wall(m, c - 1.25, c + 1.25, 0.35, 3.0, l === 2 ? 0.012 : back); if (l < 2) { paint(LOWER, 0.5); k.poly(m, [[c - 1.25, 0.35, 0], [c - 1.25, 0.35, back], [c - 1.25, 3, back], [c - 1.25, 3, 0]], [1, 0, 0]); k.poly(m, [[c + 1.25, 0.35, back], [c + 1.25, 0.35, 0], [c + 1.25, 3, 0], [c + 1.25, 3, back]], [-1, 0, 0]); k.poly(m, [[c - 1.25, 3, 0], [c - 1.25, 3, back], [c + 1.25, 3, back], [c + 1.25, 3, 0]], [0, -1, 0]); paint(WOOD, 1.7); for (let j = 0; j < 4; j++) for (const [p, r] of [[0.55, 1.2], [1.35, 2.75]]) k.wall(m, c - 1.17 + j * 0.61, c - 1.17 + j * 0.61 + 0.46, p, r, back + 0.012); } continue; }
      paint(q.y0 < 7 ? LOWER : GLAZE, 0.9); win(q, m, 0, 0.3, 0.05);
      if (l < 2) { paint([0.2, 0.19, 0.165], 1); const d = -0.22, b = q.w / 2; if (w) for (const s of [-0.42, 0.42]) k.box(m, c + s - 0.04, c + s + 0.04, q.y0, q.y1 + (q.rise ?? 0) * 0.8, d - 0.05, d, ['back']); const h = q.y0 + (q.y1 - q.y0) * 0.62; k.wall(m, c - b, c + b, h, h + 0.07, d + 0.01); }
      if (q.rise) { paint(q.y0 < 7 ? LOWER : GLAZE, 1.05); ring(c, q.w / 2 + 0.02, q.y1, q.rise + 0.02, w ? 0.24 : 0.16, m, 0, 0.12); if (l < 2) { const y = q.y1 + q.rise + (w ? 0.22 : 0.14); k.poly(m, [[c - 0.32, y - 0.1, 0.13], [c + 0.32, y - 0.1, 0.13], [c, y + 0.5, 0.13]], OUT); } } }
    // pierced panels: little balconies between the floors
    for (const [y0, y1] of [[3.08, 3.85], [10.65, 11.4]]) { const b = bay(w); paint(y0 < 7 ? LOWER : GLAZE, 1.05); k.box(m, c - b, c + b, y1 - 0.13, y1, 0, 0.26, ['back'], 1, 0.5); k.box(m, c - b, c + b, y0, y0 + 0.13, 0, 0.26, ['back'], 1, 0.5); paint([0.13, 0.12, 0.1], 1); k.wall(m, c - b, c + b, y0 + 0.13, y1 - 0.13, 0.1); if (l < 2) { paint(y0 < 7 ? LOWER : GLAZE, 1); const e = Math.max(2, Math.round((2 * b) / 0.42)), v = (2 * b) / e; for (let j = 0; j < e; j++) { const s = c - b + (j + 0.5) * v, y = (y0 + y1) / 2; k.poly(m, [[s - v * 0.5, y, 0.2], [s, y - 0.26, 0.2], [s + v * 0.5, y, 0.2], [s, y + 0.26, 0.2]], OUT); if (l === 0) { paint([0.13, 0.12, 0.1], 1); k.poly(m, [[s - v * 0.22, y, 0.205], [s, y - 0.12, 0.205], [s + v * 0.22, y, 0.205], [s, y + 0.12, 0.205]], OUT); paint(y0 < 7 ? LOWER : GLAZE, 1); } } } }
    // the parapet: open tracery, with a gable over each wide bay
    const b = bay(w); paint(GLAZE, 1); if (w) { k.poly(m, [[c - b - 0.05, 18.45, 0.05], [c + b + 0.05, 18.45, 0.05], [c + b + 0.05, 19.2, 0.05], [c, 20.9, 0.05], [c - b - 0.05, 19.2, 0.05]], OUT); k.poly(m, [[c + b + 0.05, 18.45, -0.2], [c - b - 0.05, 18.45, -0.2], [c - b - 0.05, 19.2, -0.2], [c, 20.9, -0.2], [c + b + 0.05, 19.2, -0.2]], [0, 0, -1], 0.7); const v = 0.8; k.poly(m, [[c - b - 0.05, 19.2, -0.2], [c - b - 0.05, 19.2, 0.05], [c, 20.9, 0.05], [c, 20.9, -0.2]], [-v, 0.6, 0]); k.poly(m, [[c + b + 0.05, 19.2, 0.05], [c + b + 0.05, 19.2, -0.2], [c, 20.9, -0.2], [c, 20.9, 0.05]], [v, 0.6, 0]); if (l < 2) { paint([0.14, 0.13, 0.11], 1); for (const s of [-0.62, 0, 0.62]) k.wall(m, c + s - 0.2, c + s + 0.2, 18.6, 19.3 + (s ? 0 : 0.5), 0.06); } }
    else { k.box(m, c - b, c + b, 18.45, 19.5, -0.2, 0.05, ['bottom']); if (l < 2) { paint([0.14, 0.13, 0.11], 1); for (const s of [-0.26, 0.26]) k.wall(m, c + s - 0.16, c + s + 0.16, 18.65, 19.3, 0.06); } }
  });
  // moldings: strong over the ground floor, thin ones above
  for (const [c, y0, y1, d] of [[LOWER, 7.1, 7.35, 0.3], [GLAZE, 7.35, 7.75, 0.18], [GLAZE, 7.75, 7.95, 0.36], [GLAZE, 14.7, 14.95, 0.28], [GLAZE, 18.1, 18.45, 0.34]] as [V3, number, number, number][]) { paint(c, 1); k.box(m, 0, L, y0, y1, 0, d, ['back'], 1, 0.4); }
  // the shafts, corbeled out over the ground floor's arches
  const S = [BAYS[0][0] - 0.55 - 0.21, ...BAYS.map(([c, w]) => c + bay(w) + 0.21)]; for (const s of S) { const oct = (y0: number, y1: number, r: number, c: V3) => { paint(c, 1); if (l === 2) k.box(m, s - r, s + r, y0, y1, 0, r * 2, ['back', 'top', 'bottom']); else { const q: P2[] = [[-r, 0], [-r, r * 1.1], [-r * 0.45, r * 1.9], [r * 0.45, r * 1.9], [r, r * 1.1], [r, 0]], f = k.f; for (let i = 0; i < 5; i++) { const z = sub(f, [s + q[i][0], q[i][1]], [s + q[i + 1][0], q[i + 1][1]]); k.f = z.fr; k.wall(m, 0, z.len, y0, y1, 0); } k.f = f; } };
    oct(-1.2, 5.3, 0.17, LOWER); oct(6.3, 7.1, 0.12, LOWER); oct(7.95, 14.7, 0.15, GLAZE); oct(14.95, 18.1, 0.15, GLAZE); if (l < 2) for (const y of [6.15, 13.3]) { paint(y < 7 ? LOWER : GLAZE, 1); k.box(m, s - 0.22, s + 0.22, y, y + 0.28, 0, 0.42, ['back'], 1, 0.5); }
    paint(GLAZE, 1); k.box(m, s - 0.2, s + 0.2, 18.45, 20.3, -0.2, 0.3, ['bottom']); for (const [a, b, nn] of [[[-0.2, 0.3], [0.2, 0.3], [0, 0.3, 0.95]], [[0.2, 0.3], [0.2, -0.2], [0.95, 0.3, 0]], [[0.2, -0.2], [-0.2, -0.2], [0, 0.3, -0.95]], [[-0.2, -0.2], [-0.2, 0.3], [-0.95, 0.3, 0]]] as [P2, P2, V3][]) k.poly(m, [[s + a[0], 20.3, a[1]], [s + b[0], 20.3, b[1]], [s, 21.4, 0.05]], nn); }
  for (const [a, b] of [[0, 0.5], [L - 0.5, L]]) { paint(null, 0.95); k.box('brick_paint', a, b, -1.2, 19.6, 0, 0.3, ['back'], 1, 0.7); paint(STONE, 1); k.box(m, a - 0.04, b + 0.04, 19.6, 19.8, -0.3, 0.36, ['bottom']); }
  // two stone steps and an area rail
  paint([0.36, 0.34, 0.29], 0.95); const d0 = BAYS[3][0] - 1.5, d1 = BAYS[4][0] + 1.5; k.box(m, d0, d1, -0.5, 0.17, 0, 0.7, ['back', 'bottom']); k.box(m, d0, d1, 0.17, 0.35, 0, 0.36, ['back', 'bottom']);
  if (l < 2) { k.col = null; k.grime = 0.8; for (const [a, b] of [[0.6, d0 - 0.1], [d1 + 0.1, L - 0.6]]) { k.bar('iron', [a, 1.0, 0.6], [b, 1.0, 0.6], 0.04); k.bar('iron', [a, 0.2, 0.6], [b, 0.2, 0.6], 0.03); const c = Math.round((b - a) / (l ? 0.28 : 0.14)); for (let i = 0; i <= c; i++) { const s = a + (i * (b - a)) / c; k.bar('iron', [s, 0, 0.6], [s, 1.12, 0.6], 0.018); } } }
  soot(1, SCH - 1, 7.0, 1.4, 0.35, 0, 2.7);
});

/** Penn South's corner at Eighth and W 23rd, about 1961, on the ground of the Grand Opera House: three plain floors of yellow brick behind a one-story row of shops. In words only
 *  (Daytonian in Manhattan, 2010): the windows' rhythm and the shops are assumed. Confidence D */
const YELLOW: V3 = onBrick([0.4, 0.315, 0.185]), OFF: P2[] = [[-927.4, -46.5], [-902.5, -46.6], [-902.5, -94.5], [-909.5, -94.5]];
const OFFICE = house({ id: 1629, name: '261 Eighth Avenue', h: 15.9, cornice: { h: 0.5, proj: 0.06, frieze: 'brick_paint', corbel: 'brick_paint', cap: 'stone' }, crown: 'parapet', heads: 'brick', tint: { brick_paint: YELLOW, stone: [1.5, 1.5, 1.45], shopfront: [1.0, 1.0, 1.0] },
  faces: [{ a: OFF[0], b: OFF[1], kind: 'street', bay: 4.1, margin: 0.2, shopEdges: [0.4, 6.4, 12.4, 18.4, 24.5], hipB: true }, { a: OFF[1], b: OFF[2], kind: 'street', bay: 4.35, margin: 0.2, hipA: true, shopEdges: [] }, { a: OFF[2], b: OFF[3], kind: 'street', bay: 3.4, margin: 0.1, shopEdges: [0.3, 6.7] }],
  floors: [{ kind: 'shop', h: 4.6, mat: 'brick_paint' }, ...up(3, { kind: 'paired', h: 3.6, mat: 'brick_paint', w: 1.25, sill: 0.95, head: 2.75, surround: false })], lots: [{ a: [-927.2, -71.5], b: [-927.4, -46.5], from: 0 }], more: { solid: [[0, 15.8], [4.6, 15.8], [0, 15.8]] /* the shops stand before its ground storey */ } });
const LOW = drawn(6379, '261 Eighth Avenue, shops', 4.5, [[[-902.5, -46.6], [-892.2, -46.7]], [[-892.2, -46.7], [-892.6, -96.5]], [[-892.6, -96.5], [-901.3, -96.5]]], { brick_paint: YELLOW, shopfront: [1.05, 1.0, 0.95] }, (k, _l, t, L, n) => {
  const c = Math.max(2, Math.round((L - 0.8) / 5.2)), e = Array.from({ length: c + 1 }, (_, i) => 0.4 + (i * (L - 0.8)) / c); shops(k, t, L, e, 3.75, 'brick_paint', n + 1); paint(null, 0.95); k.wall('brick_paint', 0, L, 3.75, 4.5, 0.02); for (const [a, b] of [[0, 0.42], [L - 0.42, L]]) k.box('brick_paint', a, b, -1.2, 3.76, 0, 0.1, ['back'], 1, 0.7); paint([0.46, 0.45, 0.42], 1); k.box('paint', -0.02, L + 0.02, 3.68, 3.86, 0, 0.5, ['back'], 1, 0.45); coping(k, L, 4.48, [0.42, 0.4, 0.36]);
});
export const COLUMBA: BuildingSpec[] = BATCH3 ? [CHURCH, PORCH, SCHOOL, OFFICE, LOW] : [];
export const COLUMBA_GROUPS: Record<string, string[]> = BATCH3 ? { ch_25n_columba: [CHURCH.id, PORCH.id, SCHOOL.id], ch_8w_23: [OFFICE.id, LOW.id] } : {};
