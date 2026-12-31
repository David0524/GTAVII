/**
 * Delicatessens, liquor stores and candy-store newsstands, dressed as the other detailed shops are (sliceHero.ts, rowShops.ts):
 * a second pass over the plain generator's layout. Slots, counters and doors stay the generator's. Shapes read by silhouette,
 * painted cards carry generic trade words, small stock is modelled within a few meters ('near' variants) and painted beyond.
 * Own random streams, no shared rolls.
 */
import type { Kit } from '../kit/Kit';
import { M, tint, type Mat } from '../kit/materials';
import * as P from '../kit/props';
import { type GenCtx, type ShopShell } from './common';
import { card, finish, magRack, rng, turned, useWear } from './sliceHero';
import { leaf, NEAR, OAK, OAK_DK, rowLight, side as wallOf, slab, STEEL, type Board } from './rowShops';
type Side = 'x0' | 'x1';
const PORC = tint(M.porcelain, '#e4dfd0'), CH = tint(M.chrome, '#a8a8a0'), BLK = tint(M.black, '#1c1a18');

/** One bottle by its silhouette: 0 a round fifth, 1 a square-shouldered whiskey, 2 a wine bottle, 3 a flat pint, 4 a squat cordial. About 80 vertices. */
export function bottle(k: Kit, x: number, y: number, z: number, kind: number, glass: Mat, label: Mat, cap: Mat, seg = 8) {
  const S = k.low ? 5 : seg, [r, h, sh, nr] = [[0.038, 0.3, 0.62, 0.013], [0.042, 0.29, 0.7, 0.014], [0.037, 0.31, 0.6, 0.0135], [0.036, 0.19, 0.72, 0.012], [0.05, 0.22, 0.55, 0.014]][kind];
  k.cyl(x, y, z, r, h * sh, glass, S, { top: false }); k.cyl(x, y + h * sh, z, r, h * 0.13, glass, S, { r1: nr * 1.15, top: false }); k.cyl(x, y + h * (sh + 0.13), z, nr, h * (0.87 - sh) - 0.022, glass, Math.max(5, S - 2), { top: false });
  k.cyl(x, y + h - 0.026, z, nr * 1.25, 0.026, cap, Math.max(5, S - 2)); k.cyl(x, y + h * 0.13, z, r + 0.0012, h * sh * 0.5, label, S, { top: false }); if (!k.low) k.cyl(x, y + h * 0.13 + h * sh * 0.3, z, r + 0.0018, h * sh * 0.09, cap, S, { top: false });
}
export const GLASS = ['#5a2f12', '#6a3a14', '#23351c', '#2e4a24', '#7a4a1a', '#cfd6cc', '#b9742a'], LABEL = ['#e6dcc0', '#d8c79a', '#1f2430', '#8a1f1a', '#e2d6b4', '#2f4a36', '#c9a24a'], CAPS = ['#8a1f1a', '#2a2420', '#b8923a', '#1f3a5a', '#4a4a44'];
/** bottles on a P.shelves run in front of z = `to`: runs of one bottling, a gap where some sold */
export function bottleRun(k: Kit, f: { x: number; z: number; yaw: number }, len: number, o: { h: number; levels: number }, to: number, seed: string) {
  const R = rng(seed + 'btl'), step = (o.h - 0.25) / o.levels;
  for (let l = 0; l < o.levels; l++) for (let x = 0.07; x < len - 0.08;) {
    const kind = l >= o.levels - 2 && R() < 0.5 ? 2 : Math.floor(R() * 5), g = tint(M.glass, GLASS[kind === 2 ? 2 + Math.floor(R() * 2) : Math.floor(R() * 7)]), lb = tint(M.paper, LABEL[Math.floor(R() * 7)]), cp = tint(M.paintRed, CAPS[Math.floor(R() * 5)]), run = 3 + Math.floor(R() * 4);
    for (let q = 0; q < run && x < len - 0.06; q++, x += 0.094 + R() * 0.006) { if (R() < 0.12) continue; const [wx, wz] = P.toWorld(f, x, 0.07 + R() * 0.02); if (wz < to && [0.3, 0.29, 0.31, 0.19, 0.22][kind] < step - 0.03) bottle(k, wx, 0.121 + l * step, wz, kind, g, lb, cp); }
    x += 0.02;
  }
}
/** a paper sign lettered by hand, taped to the wall */
const sign = (k: Kit, n: number, x: number, a: number, y: number, w: number, h: number, t: string) => { card(k, x, y, a, w, h, n, 0, 'shop_board', t); };

/** what lies in a delicatessen case on its white trays: meats by the log, cheeses, bowls of salad, each with its price stuck in it */
function caseGoods(k: Kit, B: Board, a0: number, a1: number, o0: number, o1: number, y: number, R: () => number) {
  const n = k.low ? 6 : 12, mid = (o0 + o1) / 2, MEAT = ['#b5564c', '#9a3c34', '#c98a72', '#7a2f28', '#d0a58c'], log = (a: number, r: number, m: Mat, oa = o0 + 0.05, ob = o1 - 0.05) => { const p = B(a, y + 0.02 + r, oa), q = B(a, y + 0.02 + r, ob); k.tube(p, q, r, m, n); };
  for (let a = a0 + 0.06, q = Math.floor(R() * 7); a < a1 - 0.36; a += 0.37, q++) {
    slab(k, B, a, a + 0.34, y, y + 0.018, o0 + 0.03, o1 - 0.03, PORC); const c = a + 0.17;
    switch (q % 7) {
      case 0: log(c - 0.07, 0.062, tint(M.paper, MEAT[0])); log(c + 0.08, 0.058, tint(M.paper, MEAT[4])); break;                       // boiled ham, turkey
      case 1: { const p = B(c, 0, mid); k.cyl(p[0], y + 0.018, p[2], 0.125, 0.085, tint(M.paper, '#d9a93e'), n + 4); k.cyl(p[0], y + 0.103, p[2], 0.1, 0.004, tint(M.paper, '#e8c25a'), n + 4); break; }   // a wheel of cheddar
      case 2: for (let i = 0; i < 5; i++) log(a + 0.05 + i * 0.06, 0.024, tint(M.paper, MEAT[3])); break;                              // salamis
      case 3: for (const e of [-0.08, 0.08]) { const p = B(c + e, 0, mid); turned(k, p[0], p[2], [[0.045, y + 0.018], [0.075, y + 0.07], [0.078, y + 0.075]], PORC, n, false); k.cyl(p[0], y + 0.05, p[2], 0.066, 0.03, tint(M.paper, e < 0 ? '#e0d29a' : '#d8dcc0'), n, { r1: 0.03 }); } break;   // potato salad, slaw
      case 4: slab(k, B, a + 0.04, a + 0.3, y + 0.018, y + 0.13, o0 + 0.1, o1 - 0.1, tint(M.paper, '#e6d38a')); slab(k, B, a + 0.04, a + 0.12, y + 0.13, y + 0.135, o0 + 0.14, o1 - 0.14, tint(M.paper, '#f0e2a8')); break;   // a block of swiss
      case 5: for (let i = 0; i < (k.low ? 4 : 9); i++) slab(k, B, a + 0.03 + i * 0.028, a + 0.11 + i * 0.028, y + 0.02 + (i % 2) * 0.002, y + 0.027 + i * 0.002, o0 + 0.12, o1 - 0.12, tint(M.paper, MEAT[i % 2 ? 1 : 0])); break;   // sliced, shingled
      default: { const p = B(c, 0, mid); k.bbox(p[0], y + 0.075, p[2], 0.075, 0.055, 0.12, 0.3, tint(M.paper, '#5e2a20'), 0.04, { occlude: false }); }   // a pastrami
    }
    { const p = B(c, y + 0.17, o1 - 0.05), nx = Math.sign(B(0, 0, 1)[0] - B(0, 0, 0)[0]); card(k, p[0], y + 0.15, p[2], 0.09, 0.055, nx, 0, 'shop_board', ['1.59|LB', '.99|LB', '1.89|LB', '.45|LB', '1.49|LB', '2.10|LB', '1.79|LB'][q % 7]); }
  }
}
/** the deli's second pass. `face`: how far the case's glass stands from the wall, `len` its length from 1.5 m inside the door */
export function deliDress(c: GenCtx, s: ShopShell, sd: Side, face: number, len: number) {
  const { k } = c; k.use(s.cell); const id = c.unit.id, R = rng(id + 'deli'), n = sd === 'x1' ? -1 : 1, wx = sd === 'x1' ? s.x1 : s.x0, ox = sd === 'x1' ? s.x0 : s.x1, A = wallOf(wx, n), O = wallOf(ox, -n), z0 = s.z0 + 1.5, z1 = z0 + len, W = s.x1 - s.x0;
  finish(k, s, tint(M.subway, '#d2ccb8'), tint(M.enamelGreen, '#2f4f40'));
  caseGoods(k, A, z0, z1, face - 0.63, face - 0.04, 0.585, R); k.light(wx + n * (face - 0.3), 0.98, (z0 + z1) / 2, [0.92, 0.97, 1.0], 0.9, 'tube', undefined, 2, true);
  // on the case: the white scale, a roll of paper on its cutter, a jar of pickles, a basket of rolls, toothpicks
  { const T = 1.0, p = A(z0 + 0.45, 0, face - 0.34); k.bbox(p[0], T + 0.05, p[2], 0.15, 0.05, 0.18, 0, PORC, 0.02, { occlude: false }); k.cyl(p[0], T + 0.1, p[2], 0.022, 0.09, CH, 8); k.bbox(p[0], T + 0.2, p[2], 0.17, 0.008, 0.13, 0, CH, 0.006, { occlude: false });
    k.bbox(p[0] + n * 0.02, T + 0.36, p[2] + 0.16, 0.05, 0.13, 0.15, 0, PORC, 0.04, { occlude: false }); card(k, p[0] + n * 0.072, T + 0.37, p[2] + 0.16, 0.22, 0.16, n, 0, 'shop_board', 'HONEST|WEIGHT');
    const r0 = A(z0 + 1.0, T + 0.09, face - 0.52), r1 = A(z0 + 1.55, T + 0.09, face - 0.52); k.tube(r0, r1, 0.075, tint(M.paper, '#c9a878'), k.low ? 8 : 16); slab(k, A, z0 + 0.98, z0 + 1.0, T, T + 0.2, face - 0.6, face - 0.44, STEEL); slab(k, A, z0 + 1.55, z0 + 1.57, T, T + 0.2, face - 0.6, face - 0.44, STEEL);
    const j = A(Math.min(z1 - 0.3, z0 + 2.1), T, face - 0.34); k.cyl(j[0], T, j[2], 0.095, 0.24, tint(M.glass, '#8aa05a'), 14, { glass: true }); for (let q = 0; q < (k.low ? 4 : 9); q++) { const t = q * 2.4; k.tube([j[0] + Math.cos(t) * 0.05, T + 0.02, j[2] + Math.sin(t) * 0.05], [j[0] + Math.cos(t + 0.5) * 0.045, T + 0.14 + R() * 0.05, j[2] + Math.sin(t + 0.5) * 0.045], 0.018, tint(M.paper, '#5a6a2a'), 6); } k.cyl(j[0], T + 0.24, j[2], 0.075, 0.02, tint(M.paintRed, '#9a2a1e'), 14);
    if (len > 3.4) { const b = A(z0 + 2.75, T, face - 0.34); k.bbox(b[0], T + 0.05, b[2], 0.17, 0.05, 0.22, 0, tint(M.wood, '#a8804a'), 0.02, { occlude: false }); for (let q = 0; q < (k.low ? 6 : 14); q++) k.bbox(b[0] + (q % 3 - 1) * 0.1, T + 0.12 + Math.floor(q / 9) * 0.05, b[2] + (Math.floor(q / 3) % 3 - 1) * 0.13, 0.045, 0.032, 0.058, R(), tint(M.paper, ['#b9793a', '#c98d4c', '#a9692e'][q % 3]), 0.028, { occlude: false }); } }
  // the cutting counter: a slicer, a coffee urn, a block with its knives; behind it tile and the boards with the prices
  { const p = A(z0 + 0.9, 0.92, 0.32); k.bbox(p[0], 0.99, p[2], 0.16, 0.06, 0.24, 0, CH, 0.03, { occlude: false }); k.obox(p[0] + n * 0.02, 1.17, p[2], 0.008, 0.14, 0.14, 0.15, CH, { occlude: false }); k.bbox(p[0] - n * 0.06, 1.14, p[2] + 0.1, 0.07, 0.09, 0.1, 0, tint(M.paintGrey, '#c8c4b8'), 0.04, { occlude: false });
    const u = A(z0 + 2.0, 0.92, 0.3); turned(k, u[0], u[2], [[0.15, 0.92], [0.15, 1.36], [0.13, 1.42], [0.05, 1.46], [0.02, 1.5]], CH, 18); k.tube([u[0] + n * 0.14, 0.99, u[2]], [u[0] + n * 0.2, 0.99, u[2]], 0.012, BLK, 6);
    if (len > 3.2) { const b = A(z0 + 2.9, 0.92, 0.3); k.bbox(b[0], 0.95, b[2], 0.2, 0.03, 0.26, 0, tint(M.wood, '#a87c4a', { wear: 0.9 }), 0.01, { occlude: false }); for (let q = 0; q < 3; q++) k.obox(b[0] + (q - 1) * 0.06, 0.985, b[2], 0.012, 0.003, 0.14 - q * 0.02, 0.1 * q, CH, { occlude: false }); } }
  const by = Math.min(s.H - 0.5, 2.62), nb = Math.max(1, Math.floor(len / 1.75)), BO = ['#SANDWICHES|CORNED BEEF~1.55|TONGUE~1.60|TURKEY~1.40|EGG SALAD~.85|TUNA FISH~.95', '#HOT PLATES|PASTRAMI~1.65|BRISKET~1.45|FRANKS & BEANS~1.10|KNISH~.35|SOUP~.50', '#BY THE POUND|CHOPPED LIVER~2.10|POTATO SALAD~.45|COLE SLAW~.45|SWISS~1.89|MUENSTER~1.49', '#DRINKS|COFFEE~.20|TEA~.20|CREAM SODA~.30|EGG CREAM~.30|MILK~.25'];
  for (let i = 0; i < nb; i++) { const a = z0 + (i + 0.5) * len / nb; slab(k, A, a - 0.68, a + 0.68, by - 0.43, by + 0.43, 0, 0.03, OAK_DK); sign(k, n, wx + n * 0.035, a, by, 1.28, 0.78, BO[(i + id.length) % 4]); }
  k.variant('deli_wall', NEAR, () => { for (let q = 0; q < 5; q++) sign(k, n, wx + n * 0.024, z0 + 0.35 + q * (len - 0.6) / 4, 1.72 + (q % 2) * 0.14, 0.34, 0.22, ['TRY OUR|RICE PUDDING', 'NO CHECKS', 'PLATTERS|MADE UP', 'EGG CREAM|.30', 'WE SLICE|TO ORDER'][q]); });
  // the end of the case toward the door: gum and candy at a child's height, a rack of the day's papers past the shelves
  for (let q = 0; q < 2; q++) card(k, wx + n * (face - 0.17 - q * 0.32), 0.32, z0 - 0.012, 0.3, 0.42, 0, -1, 'shop_candy', `${id}c${q}`);
  if (W > 4.8) { const gx = (s.x0 + s.x1) / 2 - n * -0.6; magRack(k, gx, 0.12, s.z0 + 2.4 - 0.012, 0.7, 1.3, 0, -1, `${id}r`); }
  // cartons on top of the wall shelves, written on in crayon
  for (let z = s.z0 + 1.5, q = 0; z < s.z1 - 1.0; z += 0.62, q++) if (R() < 0.8) { const h = 0.22 + R() * 0.2, p = O(z, 0, 0.22); k.box(p[0] - 0.17, 2.2, z - 0.27, p[0] + 0.17, 2.2 + h, z + 0.27, tint(M.paper, ['#a98a5a', '#b89a68', '#93734a'][q % 3]), { occlude: false }); card(k, p[0] - n * 0.172, 2.2 + h / 2, z, 0.5, h * 0.8, -n, 0, 'shop_board', ['MUSTARD|24 JARS', 'PAPER CUPS|HOT', 'TUNA|48 / 7 OZ', 'NAPKINS', 'SAUERKRAUT|24 CANS'][q % 5]); }
  useWear(k, s, id, { tiles: tint(M.subway, '#d2ccb8') }); rowLight(k, s.cell, 1.05);
}

/** the liquor store: oak shelving to the ceiling with a card of prices on every shelf, cases stacked for the weekend, a counter behind which the good bottles stand */
export function liquorDress(c: GenCtx, s: ShopShell, sd: Side) {
  const { k } = c; k.use(s.cell); const id = c.unit.id, R = rng(id + 'liq'), n = sd === 'x1' ? -1 : 1, wx = sd === 'x1' ? s.x1 : s.x0, ox = sd === 'x1' ? s.x0 : s.x1, L = s.z1 - s.z0;
  finish(k, s, tint(M.paneling, '#6a452a'), OAK_DK);
  // signs over the shelves, hung on the wall where a customer looks up
  const y = Math.min(s.H - 0.3, 2.72); for (const [i, t] of ['#SCOTCH  RYE  BOURBON', '#WINES|DOMESTIC & IMPORTED', '#CORDIALS  BRANDY'].entries()) { const a = s.z0 + 1.6 + i * 2.6; if (a + 1.1 < s.z1 - 0.4) { slab(k, wallOf(ox, -n), a - 1.03, a + 1.03, y - 0.19, y + 0.19, 0, 0.03, OAK_DK); card(k, ox - n * 0.034, y, a, 2.0, 0.34, -n, 0, 'shop_board', t); } }
  if (L > 5) { slab(k, wallOf(wx, n), s.z0 + 1.45, s.z0 + 3.55, y - 0.24, y + 0.24, 0, 0.03, OAK_DK); card(k, wx + n * 0.034, y, s.z0 + 2.5, 2.0, 0.44, n, 0, 'shop_board', '#HALF PINTS & PINTS|NO CREDIT  NO MINORS|FREE DELIVERY~5.00 MIN'); }
  // cases with their marks, a few cut open to show the bottles; a basket of pints on the counter; a corkscrew card
  for (let q = 0; q < Math.min(4, Math.floor(L / 2.6)); q++) { const z = s.z0 + 3.0 + q * 1.55, m = (s.x0 + s.x1) / 2 - n * 0.55; if (z > s.z1 - 1.7) break; const hN = 2 + Math.floor(R() * 3); for (let h = 0; h < hN; h++) { const yaw = (R() - 0.5) * 0.12, C = tint(M.paper, ['#b08d5e', '#a37f50', '#bb9a6c'][Math.floor(R() * 3)]);
    k.obox(m, h * 0.31 + 0.15, z, 0.2, 0.148, 0.26, yaw, C, { occlude: false }); card(k, m + n * 0.203, h * 0.31 + 0.15, z, 0.38, 0.2, n, 0, 'shop_board', ['RYE|12 FIFTHS', 'VODKA 80|12 QUARTS', 'CHIANTI|12 / 24 OZ', 'GIN|12 FIFTHS', 'BLENDED|WHISKEY'][(q + h) % 5]); }
    k.collider({ c: [m, hN * 0.155, z], h: [0.21, hN * 0.155, 0.27], yaw: 0, cover: true }); k.variant(`case${q}`, NEAR, () => { for (let i = 0; i < 6; i++) bottle(k, m - 0.12 + (i % 3) * 0.12, hN * 0.31, z - 0.1 + Math.floor(i / 3) * 0.2, q % 2 ? 2 : 0, tint(M.glass, GLASS[(q + 1) % 6]), tint(M.paper, LABEL[q % 7]), tint(M.paintRed, CAPS[q % 5])); });
    card(k, m, hN * 0.31 + 0.5, z - 0.02, 0.3, 0.2, 0, -1, 'shop_board', ['SPECIAL|4.99', 'THIS WEEK|3.79', '2 FOR|5.00', 'PARTY SIZE|8.49'][q % 4]); k.tube([m, hN * 0.31, z], [m, hN * 0.31 + 0.42, z], 0.004, STEEL, 4); }
  useWear(k, s, id); rowLight(k, s.cell, 1.05);
}

/** the candy store: papers on the stand by the door, a wall of magazines, cigarettes and cigars behind the counter, penny candy in front, a rack of paperbacks */
export function newsDress(c: GenCtx, s: ShopShell, sd: Side, a0: number, len: number) {
  const { k } = c; k.use(s.cell); const id = c.unit.id, R = rng(id + 'news'), n = sd === 'x1' ? -1 : 1, wx = sd === 'x1' ? s.x1 : s.x0, ox = sd === 'x1' ? s.x0 : s.x1, L = s.z1 - s.z0, A = wallOf(wx, n), O = wallOf(ox, -n);
  finish(k, s, tint(M.paneling, '#5f4028'), OAK_DK);
  // magazines: a ledge of dailies at knee height, five tiers of covers over it, comics on the bottom at a child's height
  const m0 = s.z0 + a0, m1 = Math.min(s.z1 - 0.5, m0 + len), per = 1.45; slab(k, O, m0, m1, 0, 0.46, 0, 0.42, OAK, { collide: 'cover' }); slab(k, O, m0 - 0.03, m1 + 0.03, 0.46, 0.49, 0, 0.45, OAK_DK);
  for (let a = m0 + 0.02; a + 0.6 < m1; a += per) { const w = Math.min(per, m1 - a) - 0.05; magRack(k, ox - n * 0.05, 0.62, a + w / 2, w, 1.62, -n, 0, `${id}m${a.toFixed(1)}`); }
  for (let a = m0 + 0.25, q = 0; a < m1 - 0.2; a += 0.42, q++) { const h = 0.05 + R() * 0.16, p = O(a, 0.49, 0.24); k.obox(p[0], 0.49 + h / 2, a, 0.14, h / 2, 0.185, (R() - 0.5) * 0.08, tint(M.newsprint, '#c9c2ae'), { occlude: false }); }
  { const y = Math.min(s.H - 0.28, 2.62); slab(k, O, m0 + 0.2, m0 + 2.3, y - 0.17, y + 0.17, 0, 0.03, BLK); card(k, ox - n * 0.034, y, m0 + 1.25, 2.04, 0.3, -n, 0, 'shop_board', '#MAGAZINES  COMICS  OUT OF TOWN PAPERS'); }
  // behind the counter: a tobacco wall in pigeonholes, cartons on top, cigars under glass, the clock; before it candy to the floor
  const c0 = s.z0 + 1.4, c1 = c0 + Math.min(2.6, L - 3), fx = 1.47; slab(k, A, c0 - 0.1, c1 + 0.1, 0.9, 2.3, 0, 0.02, OAK_DK); for (let l = 0; l < 6; l++) slab(k, A, c0 - 0.1, c1 + 0.1, 0.92 + l * 0.23, 0.935 + l * 0.23, 0, 0.17, OAK);
  k.variant('smokes', NEAR, () => { const C = ['#b8281e', '#e6dfcc', '#2a5a34', '#d8b04a', '#e8e2d2', '#7a1f1a', '#3a5a86', '#d8d2c0']; for (let l = 0; l < 6; l++) for (let a = c0 - 0.05, q = Math.floor(R() * 8); a < c1 + 0.02;) { const run = 3 + Math.floor(R() * 5), m = tint(M.paper, C[q % 8]); q++; for (let i = 0; i < run && a < c1 + 0.02; i++, a += 0.062) { const hN = 1 + Math.floor(R() * 2); for (let h = 0; h < hN; h++) slab(k, A, a, a + 0.056, 0.936 + l * 0.23 + h * 0.09, 1.022 + l * 0.23 + h * 0.09, 0.02, 0.13 + (i % 2) * 0.012, m); leaf(k, A, a + 0.01, a + 0.046, 0.965 + l * 0.23, 0.99 + l * 0.23, 0.1455, tint(M.paper, q % 2 ? '#e8e0cc' : '#a82a20')); } } });
  { const y = Math.min(s.H - 0.28, 2.62); card(k, wx + n * 0.03, y, (c0 + c1) / 2, 2.0, 0.36, n, 0, 'shop_board', '#CIGARS  CIGARETTES  TOBACCO|PACK~.55|CARTON~5.10'); }
  for (let q = 0; q < Math.floor((c1 - c0) / 0.52); q++) for (const y of [0.24, 0.62]) card(k, wx + n * (fx + 0.012), y, c0 + 0.28 + q * 0.52, 0.48, 0.34, n, 0, 'shop_candy', `${id}k${q}${y}`);
  k.variant('counter_top', NEAR, () => { for (let q = 0; q < 4; q++) { const p = A(c0 + 0.9 + q * 0.32, 1.0, fx - 0.2); k.cyl(p[0], 1.0, p[2], 0.06, 0.17, tint(M.glass, ['#b86a4a', '#c8b060', '#8a4a58', '#6a8a5a'][q]), 10); k.cyl(p[0], 1.17, p[2], 0.054, 0.02, tint(M.paintRed, '#a02a1c'), 10); } });
  // a revolving rack of paperbacks where there is room to walk round it
  if (s.x1 - s.x0 > 4.2 && L > 6) { const x = (s.x0 + s.x1) / 2 - n * 0.15, z = Math.min(s.z1 - 2.2, s.z0 + 4.6); k.cyl(x, 0, z, 0.24, 0.03, STEEL, 14); k.cyl(x, 0.03, z, 0.018, 1.75, STEEL, 8); for (let l = 0; l < 4; l++) for (let q = 0; q < 6; q++) { const t = q * 1.0472 + 0.2, nx = Math.sin(t), nz = Math.cos(t); if (R() < 0.08) continue; k.obox(x + nx * 0.2, 0.45 + l * 0.36, z + nz * 0.2, 0.056, 0.09, 0.012, t, tint(M.paper, ['#8a2f1c', '#2a4a6a', '#c8a03a', '#3a5a3a', '#5a2a4a', '#d8cdb0'][(q * 5 + l * 3) % 6]), { occlude: false }); k.obox(x + nx * 0.205, 0.35 + l * 0.36, z + nz * 0.205, 0.07, 0.004, 0.025, t, STEEL, { occlude: false }); }
    k.collider({ c: [x, 0.85, z], h: [0.22, 0.85, 0.22], yaw: 0, cover: false }); card(k, x, 1.9, z - 0.02, 0.34, 0.16, 0, -1, 'shop_board', 'PAPERBACKS'); }
  useWear(k, s, id); rowLight(k, s.cell, 1.1);
}
