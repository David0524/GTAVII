/**
 * What stands in the show window, by trade (oversight, 24 Dec: "many shops show the same colored boxes; every trade its own
 * goods"). References in docs/refs/interiors.md: a 1974 window is stepped and close-packed, a price card at every piece, a
 * lettered board, and the stock half hides the shop. Everything is modelled, on the bed gen/common.ts shopShell leaves behind the
 * glass (k.beds). Local hashes only: no shared roll moves. The two shops built whole (rowShops2.ts) keep their own windows.
 */
import { M, tint, type Mat } from '../kit/materials';
import type { Kit } from '../kit/Kit';
import { wholeShop } from '../slice';
import { GEAR, PACKS, SALON } from '../runtime/shopCards';
import { card, packItem, rng, turned } from './sliceHero';
import { pair, paintCan, pail, SEG } from './rowShops';
import { bust, hat, tonic } from './rowShops2';
import { bottle, GLASS, LABEL, CAPS } from './shops3';
import { PENN_MAGS } from './heroes/pennDress';
import type { GenCtx } from './common';

type R = () => number;
export interface Bed { x0: number; x1: number; y: number; z0: number; z1: number; top: number }
const of = <T,>(r: R, a: readonly T[]) => a[Math.floor(r() * a.length)];
const CH = tint(M.chrome, '#a8a8a0'), BRASS = tint(M.chrome, '#b08a44'), LEAF = tint(M.fabricOlive, '#47632f'), SOIL = tint(M.brick, '#a85a38', { wear: 0 });

/** Which window a kind gets. A trade missing here (halls, gyms) has none */
const TRADE: Record<string, (k: Kit, b: Bed, r: R, wi: number) => void> = {
  pawn, liquor, tailor: (k, b, r, i) => tailor(k, b, r, i, 'tailor'), clothing: (k, b, r, i) => tailor(k, b, r, i, 'clothing'), garment_showroom: (k, b, r, i) => gowns(k, b, r, i, false), fur_showroom: (k, b, r, i) => gowns(k, b, r, i, true),
  beauty: (k, b, r, i) => salon(k, b, r, i, true), barber: (k, b, r, i) => salon(k, b, r, i, false), bodega: (k, b, r, i) => grocer(k, b, r, i, false), deli: (k, b, r, i) => grocer(k, b, r, i, true),
  hardware, shoe_repair: shoes, florist, newsstand: papers, coffee_shop: cafe, diner: cafe, laundromat: suds, bar: tavern,
};

export function tradeWindow(c: GenCtx) {
  const { k, unit: u } = c, f = TRADE[u.kind]; if (!f || wholeShop(u) || !k.beds.length) return;
  const pv = k.cur; k.use(0);
  for (const [wi, b] of k.beds.entries()) { if (b.x1 - b.x0 < 0.5) continue; f(k, b, rng(`${u.id}win${wi}`), wi);
    k.light((b.x0 + b.x1) / 2, Math.min(b.top - 0.2, b.y + 1.5), b.z0 + 0.45, [1, 0.84, 0.62], 0.7, 'bulb', undefined, undefined, true); }
  k.use(pv);
}

// ---------------------------------------------------------------- window dresser's stock
/** two steps up toward the shop, cloth or bare wood; returns the three standing heights and lines, front to back */
function steps(k: Kit, b: Bed, m: Mat, h = 0.14): [number, number][] {
  const d = b.z1 - b.z0, a = b.z0 + d * 0.38, c = b.z0 + d * 0.68; k.box(b.x0 + 0.03, b.y, a, b.x1 - 0.03, b.y + h, b.z1 - 0.03, m); k.box(b.x0 + 0.03, b.y + h, c, b.x1 - 0.03, b.y + h * 2, b.z1 - 0.03, m);
  return [[b.y, b.z0 + d * 0.2], [b.y + h, (a + c) / 2], [b.y + h * 2, (c + b.z1) / 2 - 0.01]];
}
/** a small white card propped at a piece: a red figure is read as a price from the street */
const price = (k: Kit, x: number, y: number, z: number, t: string) => { card(k, x, y + 0.032, z, 0.1, 0.06, 0, -1, 'shop_board', t); };
/** the shop's lettered board, on an easel leg at the back or hung on two cords */
function board(k: Kit, b: Bed, x: number, w: number, h: number, t: string) {
  const y = Math.min(b.top - h - 0.1, b.y + 0.95), z = b.z1 - 0.06; k.box(x - w / 2 - 0.012, y - 0.012, z, x + w / 2 + 0.012, y + h + 0.012, z + 0.012, M.woodDark, { occlude: false }); card(k, x, y + h / 2, z - 0.004, w, h, 0, -1, 'shop_board', t);
  for (const e of [-0.4, 0.4]) k.tube([x + e * w, y, z + 0.006], [x + e * w, b.y, z + 0.006], 0.008, M.woodDark, 4);
}
/** goods along a line, each one saying how wide it was */
function line(b: Bed, gap: number, r: R, fn: (x: number, q: number) => number, from = 0.08) { for (let x = b.x0 + from, q = 0; q < 60; q++) { const w = fn(x, q); if (w <= 0 || (x += w + gap * (0.6 + r() * 0.8)) > b.x1 - 0.06) break; } }
/** a brass rail with a gathered half curtain, waist to chest high (barbers, coffee shops, bars) */
function halfCurtain(k: Kit, b: Bed, m: Mat, y = 1.5, h = 0.6) {
  const z = b.z0 + 0.1, L = b.x1 - b.x0; k.tube([b.x0, y, z], [b.x1, y, z], 0.009, BRASS, 5); const n = k.low ? 8 : Math.max(12, Math.round(L * 14));
  for (const toward of k.low ? [-5] : [-5, 5]) k.surface(n, 1, (i, j) => [b.x0 + 0.02 + (L - 0.04) * i / n, y - 0.012 - j * h, z + (i % 2 ? 0.02 : -0.02)], [(b.x0 + b.x1) / 2, y - h / 2, toward], m);
}
/** a clay pot with leaves on stems; `bloom` colors the heads */
export function plant(k: Kit, x: number, y: number, z: number, r: R, s = 1, bloom?: string, pot: Mat = SOIL) {
  turned(k, x, z, [[0.055 * s, y], [0.075 * s, y + 0.12 * s], [0.085 * s, y + 0.12 * s], [0.085 * s, y + 0.145 * s]], pot, 10); const n = k.low ? 6 : 13;
  for (let q = 0; q < n; q++) { const a = q * 2.4 + r(), l = (0.14 + r() * 0.2) * s, o = (0.03 + r() * 0.1) * s, t: [number, number, number] = [x + Math.cos(a) * o, y + 0.13 * s + l, z + Math.sin(a) * o];
    k.tube([x, y + 0.13 * s, z], t, 0.003, LEAF, 3); if (bloom && q % 2) flower(k, t[0], t[1], t[2], 0.028 * s, tint(M.paper, bloom)); else blade(k, t, a, 0.1 * s, r); }
}
function blade(k: Kit, p: [number, number, number], a: number, l: number, r: R) { const c = Math.cos(a), s = Math.sin(a), d = 0.35 + r() * 0.5, w = l * 0.24, m = tint(LEAF, r() < 0.5 ? '#57743a' : '#3f5a2c');
  const q = (u: number, v: number): [number, number, number] => [p[0] + c * l * u - s * w * v, p[1] - d * l * u * u, p[2] + s * l * u + c * w * v]; k.loft([[q(0, -0.2), q(0, 0.2), q(0.01, 0.2), q(0.01, -0.2)], [q(0.45, -1), q(0.45, 1), q(0.47, 1), q(0.47, -1)], [q(1, -0.05), q(1, 0.05), q(1.01, 0.05), q(1.01, -0.05)]], m); }
const flower = (k: Kit, x: number, y: number, z: number, s: number, m: Mat) => turned(k, x, z, [[s * 0.25, y - s * 0.5], [s * 0.95, y], [s * 0.8, y + s * 0.45], [s * 0.25, y + s * 0.6]], m, k.low ? 5 : 7);

// ---------------------------------------------------------------- the trades
function pawn(k: Kit, b: Bed, r: R, wi: number) {
  const S = steps(k, b, tint(M.fabricBrown, ['#5a1a1c', '#1f2c44'][wi % 2]), 0.13), used: number[] = [], P1 = ['$12', '$28', '$45', '$19.50', '$65', '$8'];
  const gear = (row: number, maxH: number, gap: number) => line(b, gap, r, (x) => { let g = 0; for (let t = 0; t < 30; t++) { g = Math.floor(r() * GEAR.length); if (GEAR[g].h <= maxH && !used.includes(g)) break; } used.push(g); if (used.length > 9) used.shift();
    const q = GEAR[g], [y, z] = S[row], d = Math.min(q.d, 0.22), cx = x + q.w / 2, yw = (r() - 0.5) * 0.24; if (cx + q.w / 2 > b.x1 - 0.04) return -1;
    k.obox(cx, y + q.h / 2, z, q.w / 2, q.h / 2, d / 2, yw, tint(M.paintGrey, q.c, { wear: 0.5 }), { occlude: false }); card(k, cx - Math.sin(yw) * (d / 2 + 0.002), y + q.h / 2, z - Math.cos(yw) * (d / 2 + 0.002), q.w * 0.985, q.h * 0.97, -Math.sin(yw), -Math.cos(yw), 'shop_gear', `${g}`);
    if (r() < 0.7) price(k, cx + (r() - 0.5) * 0.1, y, z - d / 2 - 0.035, of(r, P1)); return q.w; });
  gear(2, 0.4, 0.07); gear(1, 0.22, 0.09);
  // the front: trays of rings and watches on velvet, a camera, a horn lying on its side, field glasses
  line(b, 0.1, r, (x, q) => { const [y, z] = S[0], t = (q + wi) % 4; if (x + 0.34 > b.x1) return -1;
    if (t === 0) { k.obox(x + 0.15, y + 0.022, z, 0.15, 0.012, 0.09, 0, M.woodDark); k.obox(x + 0.15, y + 0.036, z, 0.14, 0.003, 0.08, 0, tint(M.fabricBrown, '#1c2338'), { occlude: false }); const n = k.low ? 4 : 7; for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) if (r() < 0.85) k.cyl(x + 0.035 + i * 0.23 / (n - 1), y + 0.038, z - 0.052 + j * 0.05, 0.009, 0.007, j === 1 ? CH : BRASS, 6); price(k, x + 0.15, y, z - 0.12, 'WATCHES'); return 0.3; }
    if (t === 1) { const c = tint(M.vinylBrown, '#1a1614'); k.obox(x + 0.08, y + 0.045, z, 0.075, 0.045, 0.028, 0.2, c); k.obox(x + 0.08, y + 0.098, z, 0.026, 0.012, 0.022, 0.2, CH, { occlude: false }); k.tube([x + 0.074, y + 0.045, z - 0.026], [x + 0.064, y + 0.045, z - 0.075], 0.03, CH, 10); k.tube([x + 0.064, y + 0.045, z - 0.075], [x + 0.063, y + 0.045, z - 0.079], 0.024, tint(M.glass, '#20242c'), 10); price(k, x + 0.2, y, z - 0.05, '$38'); return 0.2; }
    if (t === 2) { const yy = y + 0.055, prof: [number, number][] = [[0, 0.012], [0.2, 0.012], [0.3, 0.02], [0.36, 0.036], [0.39, 0.06]]; for (let i = 0; i < prof.length - 1; i++) { const N = k.low ? 6 : 10, rg = (q2: number) => Array.from({ length: N }, (_, j) => { const a = j / N * 6.2832; return [x + prof[q2][0], yy + Math.cos(a) * prof[q2][1], z + Math.sin(a) * prof[q2][1]] as [number, number, number]; }); k.loft([rg(i), rg(i + 1)], BRASS); }
      for (const o of [-0.03, 0.03]) k.tube([x + 0.04, yy + o, z + 0.02], [x + 0.25, yy + o, z + 0.02], 0.006, BRASS, 5); for (let i = 0; i < 3; i++) k.cyl(x + 0.12 + i * 0.03, y + 0.02, z + 0.02, 0.009, 0.09, BRASS, 6); price(k, x + 0.2, y, z - 0.09, '$55'); return 0.4; }
    for (const e of [-0.032, 0.032]) { k.cyl(x + 0.06 + e, y, z, 0.026, 0.05, tint(M.vinylBrown, '#201a16'), 8); k.cyl(x + 0.06 + e, y + 0.05, z, 0.017, 0.07, tint(M.vinylBrown, '#201a16'), 8); } k.obox(x + 0.06, y + 0.07, z, 0.03, 0.018, 0.01, 0, CH, { occlude: false }); price(k, x + 0.17, y, z - 0.02, '$22'); return 0.2; });
  // guitars hung from a rail over the back step
  if (b.x1 - b.x0 > 1.3) { const y = Math.min(b.top - 0.15, b.y + 1.95), z = b.z1 - 0.12; k.tube([b.x0, y, z], [b.x1, y, z], 0.01, CH, 5); for (let x = b.x0 + 0.35, q = 0; x < b.x1 - 0.3; x += 0.55 + r() * 0.12, q++) guitar(k, x, y - 0.02, z, of(r, ['#a8662c', '#6a2a1a', '#c89648', '#2a1c16'])); }
}
function guitar(k: Kit, x: number, top: number, z: number, col: string) {
  const m = tint(M.wood, col, { wear: 0.2 }), N = k.low ? 14 : 24, y0 = top - 1.0, out = (s: number, zz: number) => Array.from({ length: N }, (_, j) => { const a = j / N * 6.2832, c = Math.cos(a), v = Math.sin(a), yy = v * 0.235, w = 0.185 - 0.045 * Math.max(0, v) - 0.05 * Math.exp(-(((v - 0.12) / 0.3) ** 2)); return [x + c * w * s * (Math.abs(v) > 0.97 ? 0.8 : 1), y0 + 0.235 + yy * s, zz] as [number, number, number]; });
  k.loft([out(1, z - 0.045), out(1, z + 0.045)], tint(m, m.c.map((v) => v * 0.6) as [number, number, number]), { capStart: true, capEnd: true }); k.loft([out(0.985, z - 0.047), out(0.985, z - 0.046)], m, { capStart: true, capEnd: true });
  k.tube([x, y0 + 0.27, z - 0.049], [x, y0 + 0.27, z - 0.0475], 0.045, tint(M.black, '#0d0907'), k.low ? 8 : 14); k.obox(x, y0 + 0.12, z - 0.052, 0.07, 0.011, 0.006, 0, M.woodDark, { occlude: false });
  k.obox(x, y0 + 0.64, z - 0.052, 0.024, 0.25, 0.01, 0, tint(M.woodDark, '#2a1a10'), { occlude: false }); k.obox(x, y0 + 0.93, z - 0.045, 0.036, 0.07, 0.009, 0, tint(M.woodDark, '#3a2416'), { occlude: false });
  if (!k.low) { for (let s = -2; s <= 2; s++) k.tube([x + s * 0.007, y0 + 0.12, z - 0.062], [x + s * 0.007, y0 + 0.9, z - 0.063], 0.0009, CH, 3); for (const e of [-1, 1]) for (let q = 0; q < 3; q++) k.obox(x + e * 0.047, y0 + 0.885 + q * 0.035, z - 0.045, 0.011, 0.006, 0.005, 0, CH, { occlude: false }); }
}

function liquor(k: Kit, b: Bed, r: R) {
  // bottles in tight steps with a white card at every bottling (reference: the window hides the shop behind it)
  const S = steps(k, b, tint(M.paper, '#8a2a22'), 0.17), step = k.low ? 0.24 : 0.112, T = ['$4.99', '$5.49', '$6.25', '$3.79', '$7.95', '$2.19'];
  for (const [i, [y, z]] of S.entries()) for (let x = b.x0 + 0.1; x < b.x1 - 0.08;) { const kd = Math.floor(r() * 5), g = tint(M.glass, of(r, GLASS)), lb = tint(M.paper, of(r, LABEL)), cp = tint(M.paintRed, of(r, CAPS)), n = 2 + Math.floor(r() * 3), a = x;
    for (let q = 0; q < n && x < b.x1 - 0.06; q++, x += step * (i === 1 ? 1.25 : 1)) bottle(k, x, y, z + (r() - 0.5) * 0.02, kd, g, lb, cp, i === 0 ? 7 : 5); if (!k.low || i === 0) price(k, (a + x - step) / 2, y, z - 0.075, of(r, T)); x += 0.03; }
  // the specials: a wicker flask, cartons stood on end, the board
  board(k, b, (b.x0 + b.x1) / 2, Math.min(0.75, (b.x1 - b.x0) * 0.5), 0.42, '#WINES & LIQUORS|RYE  FIFTH~4.99|SCOTCH  QUART~7.95|CHIANTI~2.19');
}

const CLOTH = ['#2c2e32', '#463a2e', '#5a5349', '#32372f', '#665a48', '#3a3e47', '#776a53', '#6a2f2a'], LOUD = ['#74432f', '#a08448', '#4e605a', '#63383f', '#47566a', '#b8a47c'];
function tailor(k: Kit, b: Bed, r: R, wi: number, kind: 'tailor' | 'clothing') {
  const L = b.x1 - b.x0, zb = b.z1 - 0.24, n = Math.max(1, Math.min(4, Math.floor(L / 0.85)));
  k.box(b.x0 + 0.02, b.y, b.z0 + 0.03, b.x1 - 0.02, b.y + 0.006, b.z1 - 0.03, tint(M.fabricBrown, ['#4a3c2c', '#5c1f22', '#2c3a30'][wi % 3]), { occlude: false });
  for (let q = 0; q < n; q++) { const x = b.x0 + (q + 0.5) * L / n; bust(k, x, b.y + (q % 2 ? 0.12 : 0), zb, (r() - 0.5) * 0.5, tint(M.fabricBrown, of(r, CLOTH), { wear: 0.2 }), tint(M.enamelWhite, of(r, ['#ece4d0', '#d8dde4', '#e2d2b0'])), tint(M.fabricCamel, of(r, LOUD))); if (q % 2) k.box(x - 0.17, b.y, zb - 0.15, x + 0.17, b.y + 0.12, zb + 0.15, M.woodDark); price(k, x, b.y, zb - 0.2, of(r, ['$59.95', '$45', '$72.50', '$34.95'])); }
  // the front: bolts of suiting in tones, folded shirts, a hat, chalk and shears
  line(b, 0.07, r, (x, q) => { const z = b.z0 + 0.2, t = (q + wi + (kind === 'tailor' ? 0 : 1)) % 4; if (x + 0.3 > b.x1) return -1;
    if (t === 0) { const w = kind === 'tailor' ? 0.42 : 0.3; if (x + w > b.x1 - 0.03) return -1; for (let j = 0; j < 3; j++) { const m = tint(M.fabricBrown, of(r, CLOTH), { wear: 0.15 }), yy = b.y + 0.045 + (j === 2 ? 0.075 : 0), zz = z + (j === 2 ? 0 : (j - 0.5) * 0.1); k.tube([x, yy, zz], [x + w, yy, zz], 0.045, m, k.low ? 7 : 12); for (const e of [x - 0.001, x + w + 0.001]) k.tube([e - 0.001, yy, zz], [e + 0.001, yy, zz], 0.017, tint(M.paper, '#a98a5a'), 8); } return w; }
    if (t === 1) { for (let j = 0; j < 4; j++) k.obox(x + 0.12, b.y + 0.02 + j * 0.034, z, 0.12, 0.015, 0.15, (r() - 0.5) * 0.06, tint(M.enamelWhite, of(r, ['#e8e0cc', '#a8bccc', '#d8b8a0', '#c8c8a8']))); k.obox(x + 0.12, b.y + 0.146, z - 0.06, 0.035, 0.008, 0.03, 0, tint(M.enamelWhite, '#f0e8d8'), { occlude: false }); price(k, x + 0.12, b.y, z - 0.185, '$6.95'); return 0.25; }
    if (t === 2) { hat(k, x + 0.15, b.y + 0.12, z, tint(M.fabricBrown, of(r, ['#3a3026', '#5a4a3a', '#26262a']), { wear: 0.1 }), q); turned(k, x + 0.15, z, [[0.06, b.y], [0.05, b.y + 0.02], [0.016, b.y + 0.04], [0.016, b.y + 0.12]], M.woodDark, 10); return 0.31; }
    for (let j = 0; j < 4; j++) k.obox(x + 0.02 + j * 0.055, b.y + 0.009 + j * 0.002, z, 0.024, 0.002, 0.16, 0.12, tint(M.fabricCamel, of(r, LOUD)), { occlude: false }); return 0.24; });
  if (kind === 'tailor') board(k, b, b.x0 + L * (wi % 2 ? 0.28 : 0.72), Math.min(0.62, L * 0.4), 0.4, 'ALTERATIONS|CUFFS WHILE YOU WAIT~1.00|ZIPPERS~1.75|RELINING~12.50');
}

/** dresses or furs on full stands: a skirt that falls to the bed, shoulders, a neck cap */
function gowns(k: Kit, b: Bed, r: R, _wi: number, fur: boolean) {
  const L = b.x1 - b.x0, n = Math.max(1, Math.floor(L / 0.8)), N = k.low ? 10 : 18;
  k.box(b.x0 + 0.02, b.y, b.z0 + 0.03, b.x1 - 0.02, b.y + 0.006, b.z1 - 0.03, tint(M.carpetRed, fur ? '#5a4a34' : '#6a6458'), { occlude: false });
  for (let q = 0; q < n; q++) { const x = b.x0 + (q + 0.5) * L / n, z = b.z1 - 0.3 - (q % 2) * 0.08, y = b.y, m = fur ? tint(M.fabricBrown, of(r, ['#3a281c', '#6a4a30', '#241c18', '#8a6a48']), { wear: 0 }) : tint(M.fabricCamel, of(r, ['#5c2a30', '#3a5052', '#94744a', '#4c4a34', '#6a4654', '#333a4a', '#b8a888']), { wear: 0.05 }), ph = r() * 6;
    const ring = (w: number, d: number, yy: number, f = 0) => Array.from({ length: N }, (_, j) => { const a = j / N * 6.2832, s = 1 + f * Math.sin(a * 6 + ph); return [x + Math.cos(a) * w * s, yy, z + Math.sin(a) * d * s] as [number, number, number]; }), h = fur ? 0.32 : 0.28;
    turned(k, x, z, [[0.14, y + 0.006], [0.14, y + 0.022], [0.02, y + 0.04], [0.014, y + 0.36]], CH, 12, false);
    k.loft([ring(fur ? 0.24 : 0.27, fur ? 0.19 : 0.2, y + h, fur ? 0.02 : 0.07), ring(fur ? 0.225 : 0.21, 0.16, y + h + 0.3, fur ? 0.02 : 0.05), ring(fur ? 0.2 : 0.135, fur ? 0.14 : 0.1, y + h + 0.55), ring(fur ? 0.215 : 0.17, 0.125, y + h + 0.78), ring(0.2, 0.1, y + h + 0.93), ring(0.12, 0.07, y + h + 0.99), ring(0.05, 0.05, y + h + 1.01), ring(0.046, 0.046, y + h + 1.07)], m, { capStart: true }); k.cyl(x, y + h + 1.07, z, 0.047, 0.012, M.woodDark, 10);
    if (fur) k.loft([ring(0.14, 0.12, y + h + 0.9), ring(0.17, 0.14, y + h + 0.96), ring(0.13, 0.11, y + h + 1.05), ring(0.07, 0.07, y + h + 1.06)], tint(m, m.c.map((v) => v * 1.3) as [number, number, number])); else k.loft([ring(0.142, 0.107, y + h + 0.53), ring(0.142, 0.107, y + h + 0.57)], M.vinylBrown);
    for (const e of [-1, 1]) k.tube([x + e * 0.185, y + h + 0.9, z], [x + e * 0.245, y + h + (fur ? 0.36 : 0.62), z - 0.03], fur ? 0.06 : 0.042, m, k.low ? 6 : 10);
    price(k, x + 0.2, y, b.z0 + 0.16, fur ? 'BY APPT.' : of(r, ['No. 412', 'No. 407', 'No. 431'])); }
}

function salon(k: Kit, b: Bed, r: R, wi: number, ladies: boolean) {
  const S = steps(k, b, tint(M.enamelCream, ladies ? '#c9a8a0' : '#b8b4a0'), 0.1), seg = SEG(k);
  if (ladies) {
    // wigs on turned heads along the back (every 1974 parlor sold them), lotions in runs, a few cards
    line(b, 0.2, r, (x) => { const [y, z] = S[2], cx = x + 0.1, hair = tint(M.fabricBrown, of(r, ['#2a1a12', '#6a3a1c', '#a8773a', '#1a1614', '#7a2f1c']), { wear: 0 }), v = r(); if (cx + 0.12 > b.x1) return -1;
      turned(k, cx, z, [[0.06, y], [0.05, y + 0.02], [0.03, y + 0.06], [0.034, y + 0.11], [0.058, y + 0.15], [0.07, y + 0.21], [0.066, y + 0.27], [0.03, y + 0.31]], tint(M.porcelain, '#d8bfa4'), 14); turned(k, cx, z + 0.012, [[0.083, y + (v < 0.5 ? 0.1 : 0.17)], [0.098, y + 0.2], [0.1, y + 0.27], [0.08, y + 0.34 + v * 0.03], [0.035, y + 0.375 + v * 0.05]], hair, k.low ? 8 : 16); k.obox(cx, y + 0.195, z - 0.077, 0.043, 0.055, 0.02, 0, tint(M.porcelain, '#dcc4aa'), { occlude: false }); price(k, cx, y, z - 0.12, of(r, ['$24.95', '$19.95', '$32']));
      return 0.2; });
    line(b, 0.02, r, (x, q) => { const pi = SALON + (Math.floor(q / 4) + wi) % (PACKS.length - SALON), p = PACKS[pi], [y, z] = S[0]; packItem(k, pi, x + p.w / 2, y, z, 0, seg); return p.w * (k.low ? 2 : 1); });
    if (!k.low) line(b, 0.05, r, (x, q) => { const pi = SALON + (Math.floor(q / 3) + wi + 2) % (PACKS.length - SALON), p = PACKS[pi], [y, z] = S[1]; packItem(k, pi, x + p.w / 2, y, z, 0, seg); return p.w; });
    board(k, b, b.x0 + (b.x1 - b.x0) * (wi % 2 ? 0.3 : 0.7), Math.min(0.6, (b.x1 - b.x0) * 0.4), 0.42, 'BEAUTY PARLOR|WASH & SET~4.00|CUT~3.50|PERMANENT~15.00|FROSTING~20.00');
  } else {
    line(b, 0.045, r, (x, q) => { const [y, z] = S[q % 3 ? 2 : 1]; tonic(k, x + 0.03, y, z, tint(M.glass, of(r, ['#3f7a4a', '#a8742a', '#2f5a8a', '#8a2f2a', '#c9b86a'])), 0.17 + r() * 0.06); return 0.06 * (k.low ? 2 : 1); }); plant(k, b.x0 + 0.25, S[0][0], S[0][1], r, 1.1);
    halfCurtain(k, b, tint(M.enamelWhite, '#d8d2c0', { wear: 0.4 }), 1.42, 0.42); board(k, b, b.x0 + (b.x1 - b.x0) * 0.6, Math.min(0.55, (b.x1 - b.x0) * 0.45), 0.4, 'BARBER SHOP|HAIRCUT~2.50|SHAVE~1.50|RAZOR CUT~4.00');
  }
}

function grocer(k: Kit, b: Bed, r: R, wi: number, deli: boolean) {
  const S = steps(k, b, tint(M.paper, '#b8a070'), 0.12), seg = SEG(k), L = b.x1 - b.x0, can = PACKS.map((p, i) => [p, i] as const).filter(([p, i]) => i < SALON && p.k === 'can').map((q) => q[1]), box = PACKS.map((p, i) => [p, i] as const).filter(([p, i]) => i < SALON && p.k === 'box').map((q) => q[1]), jar = PACKS.map((p, i) => [p, i] as const).filter(([p, i]) => i < SALON && (p.k === 'jar' || p.k === 'bottle')).map((q) => q[1]);
  // the back: boxes faced up in runs, two high; then pyramids of one can; jars along the front
  { let pi = of(r, box), left = 0; line(b, 0.008, r, (x) => { if (!left--) { pi = of(r, box); left = 2 + Math.floor(r() * 2); } const p = PACKS[pi], [y, z] = S[2]; if (x + p.w > b.x1 - 0.04) return -1; packItem(k, pi, x + p.w / 2, y, z, (r() - 0.5) * 0.06, seg); if (r() < 0.55) packItem(k, pi, x + p.w / 2 + 0.004, y + p.h, z, (r() - 0.5) * 0.08, seg); return p.w * (k.low ? 1.7 : 1); }); }
  for (let q = 0; q < Math.max(1, Math.round(L / 0.95)); q++) { const pi = can[(q + wi + Math.floor(r() * 2)) % can.length], p = PACKS[pi], n = k.low ? 3 : 5, cx = b.x0 + (q + 0.5) * L / Math.max(1, Math.round(L / 0.95)), [y, z] = S[1]; for (let l = 0; l < n; l++) for (let i = 0; i < n - l; i++) packItem(k, pi, cx + (i - (n - l - 1) / 2) * p.w * 1.03, y + l * p.h, z, 0, k.low ? 6 : 8); price(k, cx, y, z - 0.09, of(r, ['3 for .89', '.39', '2 for .69'])); }
  { let pi = of(r, jar), left = 0; line(b, 0.02, r, (x) => { if (!left--) { pi = of(r, jar); left = 2; } const p = PACKS[pi], [y, z] = S[0]; packItem(k, pi, x + p.w / 2, y, z, 0, seg); return p.w * (k.low ? 2.4 : 1) + (r() < 0.2 ? 0.12 : 0); }); }
  if (deli) { // salami and provolone hung in the window
    const y = Math.min(b.top - 0.1, b.y + 1.75), z = b.z0 + 0.42; k.tube([b.x0, y, z], [b.x1, y, z], 0.01, CH, 5); for (let x = b.x0 + 0.12; x < b.x1 - 0.1; x += (k.low ? 0.26 : 0.13) + r() * 0.05) { const h = 0.3 + r() * 0.28, cheese = r() < 0.22, m = cheese ? tint(M.paper, '#d8b866') : tint(M.vinylBrown, of(r, ['#4a1f16', '#5c2c20', '#3c1a15']), { wear: 0.6 }), w = cheese ? 0.07 : 0.026 + r() * 0.014, yb = y - 0.1 - h; k.tube([x, y, z], [x, yb + h, z], 0.002, tint(M.paper, '#d8ccaa'), 3); turned(k, x, z, [[w * 0.3, yb], [w, yb + 0.03], [w * 1.04, yb + h * 0.5], [w * 0.9, yb + h - 0.04], [w * 0.25, yb + h]], m, 9); } }
  board(k, b, b.x0 + L * (wi % 2 ? 0.26 : 0.74), Math.min(0.62, L * 0.4), 0.44, deli ? 'TODAY|HAM & SWISS HERO~1.35|ROAST BEEF~1.65|POTATO SALAD~.69 LB' : 'SPECIALS|EGGS DOZ~.78|MILK QT~.41|CUBAN COFFEE LB~1.29');
}

function hardware(k: Kit, b: Bed, r: R, wi: number) {
  const S = steps(k, b, tint(M.planks, '#7a6448'), 0.15), L = b.x1 - b.x0, seg = SEG(k);
  // a pyramid of paint, pails nested, a fan, toolboxes, flashlights and rolls of tape at the front
  { const cx = b.x0 + L * (wi % 2 ? 0.72 : 0.28), n = Math.min(4, Math.floor(L * 0.45 / 0.18)), [y, z] = S[2]; for (let l = 0; l < n; l++) for (let i = 0; i < n - l; i++) paintCan(k, cx + (i - (n - l - 1) / 2) * 0.178, y + l * 0.195, z, 0.085, 0.193, 0, wi + l, seg); price(k, cx, y, z - 0.12, '$4.95 GAL'); }
  { const cx = b.x0 + L * (wi % 2 ? 0.28 : 0.74), [y, z] = S[2]; fan(k, cx, y, z, 0.17); price(k, cx, y, z - 0.13, '$14.88'); if (L > 1.6) { pail(k, cx + (wi % 2 ? 0.36 : -0.36), y, z, 0.14, 0.24, tint(M.steel, '#a3a8a6')); } }
  line(b, 0.08, r, (x, q) => { const [y, z] = S[1], t = (q + wi) % 3; if (x + 0.36 > b.x1) return -1;
    if (t === 0) { const m = tint(M.paintRed, of(r, ['#8e2a22', '#3f5a48', '#3a4a5c'])); k.obox(x + 0.17, y + 0.06, z, 0.17, 0.06, 0.075, 0, m); k.loft([[-0.075, 0], [-0.045, 0.045], [0.045, 0.045], [0.075, 0]].map(([dz, dy]) => [[x, y + 0.12 + dy, z + dz], [x + 0.34, y + 0.12 + dy, z + dz]] as [number, number, number][]), m); k.tube([x + 0.1, y + 0.195, z], [x + 0.24, y + 0.195, z], 0.008, CH, 6); for (const e of [0.1, 0.24]) k.tube([x + e, y + 0.16, z], [x + e, y + 0.195, z], 0.005, CH, 4); return 0.35; }
    if (t === 1) { for (let j = 0; j < 4; j++) k.box(x + j * 0.055, y, z - 0.02, x + 0.045 + j * 0.055, y + 0.1 + (j % 2) * 0.05, z + 0.02, tint(M.steel, '#8d8f8c')); return 0.22; }
    k.cyl(x + 0.09, y, z, 0.085, 0.1, tint(M.steel, '#a8a296'), 12); k.cyl(x + 0.09, y + 0.1, z, 0.03, 0.05, M.black, 8); return 0.19; });
  line(b, 0.05, r, (x, q) => { const [y, z] = S[0], t = (q + wi) % 4; if (x + 0.24 > b.x1) return -1;
    if (t === 0) { k.tube([x, y + 0.02, z], [x + 0.13, y + 0.02, z - 0.02], 0.016, CH, 8); k.tube([x + 0.13, y + 0.02, z - 0.02], [x + 0.17, y + 0.02, z - 0.026], 0.025, CH, 8); return 0.18; }   // a flashlight
    if (t === 1) { k.tube([x, y + 0.016, z + 0.04], [x + 0.24, y + 0.016, z - 0.02], 0.014, tint(M.wood, '#b08850'), 6); k.obox(x + 0.25, y + 0.02, z - 0.022, 0.018, 0.016, 0.055, 0.2, tint(M.steel, '#4c5054')); price(k, x + 0.12, y, z - 0.06, '$3.49'); return 0.27; }   // a hammer
    if (t === 2) { for (let j = 0; j < 3; j++) k.cyl(x + 0.05, y + j * 0.022, z, 0.045, 0.02, tint(M.paper, ['#1c1a18', '#c8b48a', '#8a8a82'][j]), 10); return 0.1; }
    k.obox(x + 0.06, y + 0.055, z, 0.05, 0.055, 0.03, 0.1, tint(M.paper, of(r, ['#d0a63a', '#8e2a22', '#2a5a7c']))); return 0.12; });
  board(k, b, b.x0 + L * 0.5, Math.min(0.6, L * 0.4), 0.36, 'KEYS MADE|WHILE YOU WAIT~.35|WINDOW SHADES CUT|GLASS · PAINT · LOCKS');
}
/** a table fan: weighted foot, neck, motor, four blades in a wire cage */
function fan(k: Kit, x: number, y: number, z: number, R0: number) {
  const m = tint(M.paintGrey, '#5a6a66', { wear: 0.2 }), cy = y + 0.12 + R0; turned(k, x, z, [[0.1, y], [0.1, y + 0.015], [0.04, y + 0.04], [0.018, y + 0.07], [0.018, cy]], m, 14); k.tube([x, cy, z - 0.02], [x, cy, z + 0.09], 0.05, m, k.low ? 7 : 12);
  for (let q = 0; q < 4; q++) { const a = q * 1.5708 + 0.4, p = (rr: number, e: number, dz: number): [number, number, number] => [x + Math.cos(a + e) * rr, cy + Math.sin(a + e) * rr, z - 0.045 + dz]; k.loft([[p(0.03, -0.3, 0.01), p(0.03, 0.3, -0.01), p(0.03, 0.3, -0.012), p(0.03, -0.3, 0.008)], [p(R0 * 0.85, -0.45, 0.02), p(R0 * 0.85, 0.45, -0.02), p(R0 * 0.85, 0.45, -0.022), p(R0 * 0.85, -0.45, 0.018)]], tint(M.steel, '#9aa09c'), { capEnd: true }); }
  const N = k.low ? 10 : 18; for (const [rr, zz] of [[R0, z - 0.045], [R0 * 0.62, z - 0.082], [R0 * 0.25, z - 0.09]]) for (let q = 0; q < N; q++) { const a = q / N * 6.2832, c = (q + 1) / N * 6.2832; k.tube([x + Math.cos(a) * rr, cy + Math.sin(a) * rr, zz], [x + Math.cos(c) * rr, cy + Math.sin(c) * rr, zz], 0.0025, CH, 3); }
  if (!k.low) for (let q = 0; q < 12; q++) { const a = q / 12 * 6.2832; k.tube([x + Math.cos(a) * R0, cy + Math.sin(a) * R0, z - 0.045], [x + Math.cos(a) * R0 * 0.25, cy + Math.sin(a) * R0 * 0.25, z - 0.09], 0.0018, CH, 3); }
}

function shoes(k: Kit, b: Bed, r: R, wi: number) {
  const S = steps(k, b, tint(M.wood, '#7a5230'), 0.13);
  for (const [i, [y, z]] of S.entries()) line(b, k.low ? 0.34 : 0.12, r, (x, q) => { if (x + 0.24 > b.x1) return -1; if (i === 0 && q % 3 === 2) { for (let j = 0; j < 3; j++) k.cyl(x + 0.04 + (j % 2) * 0.075, y + Math.floor(j / 2) * 0.027, z, 0.035, 0.025, tint(M.paintRed, of(r, ['#1c1a18', '#7a4a28', '#8a1f1a'])), 10); return 0.15; } pair(k, x + 0.12, y, z, (r() - 0.5) * 0.5 + 0.35, r, 0.3); if (r() < 0.6) price(k, x + 0.12, y, z - 0.13, of(r, ['HEELS 1.75', 'SOLES 4.50', '$9 UNCALLED'])); return 0.24; });
  board(k, b, b.x0 + (b.x1 - b.x0) * (wi % 2 ? 0.3 : 0.7), Math.min(0.6, (b.x1 - b.x0) * 0.42), 0.4, 'SHOES REBUILT|HALF SOLES~4.50|RUBBER HEELS~1.75|HATS BLOCKED~2.00');
}

const COL = ['#b2302a', '#e3b23a', '#ece4d4', '#c86a94', '#d8702a', '#7a4a96'];
/** a galvanized bucket of one cut flower, hh high, leaves among the stems */
export function bunch(k: Kit, cx: number, y: number, z: number, r: R, hh: number, collide = false) {
  const w = hh > 0.3 ? 1.5 : 1, m = tint(M.paper, of(r, COL)), n = k.low ? (hh > 0.3 ? 5 : 6) : hh > 0.3 ? 8 : 15; turned(k, cx, z, [[0.075 * w, y], [0.1 * w, y + hh], [0.106 * w, y + hh + 0.006]], tint(M.steel, '#8f948f'), 12, false); k.cyl(cx, y + hh * 0.8, z, 0.09 * w, 0.002, tint(M.black, '#1c2418'), 10);
  if (collide) k.collider({ c: [cx, y + hh / 2, z], h: [0.1 * w, hh / 2, 0.1 * w], yaw: 0 });
  for (let j = 0; j < n; j++) { const a = j * 2.4, o = (0.03 + (j / n) * 0.1) * w, h = 0.2 + r() * 0.16 - o * 0.4, t: [number, number, number] = [cx + Math.cos(a) * o, y + hh + h, z + Math.sin(a) * o]; k.tube([cx + Math.cos(a) * o * 0.4, y + hh * 0.8, z + Math.sin(a) * o * 0.4], t, 0.0025, LEAF, 3); flower(k, ...t, (0.026 + r() * 0.012) * (k.low ? 1.5 : 1.15), m); if (j % (k.low ? 4 : 3) === 0) blade(k, [t[0], y + hh + h * 0.5, t[2]], a, 0.11, r); }
}
function florist(k: Kit, b: Bed, r: R) {
  const S = steps(k, b, tint(M.planks, '#6a6a5a'), 0.2);
  for (const [i, [y, z]] of S.entries()) line(b, 0.05, r, (x, q) => { if (x + 0.24 > b.x1 + 0.02) return -1; if ((q + i) % 3 === 1) { plant(k, x + 0.12, y, z, r, 1.15, r() < 0.5 ? of(r, COL) : undefined); return 0.24; }
    const cx = x + 0.12; bunch(k, cx, y, z, r, 0.22);
    if (i === 0) price(k, cx, y, z - 0.13, of(r, ['$2 BUNCH', '.75', '$3.50 DOZ'])); return 0.24; });
}

function papers(k: Kit, b: Bed, r: R) {
  // magazines faced in three rising rows, cigar boxes open at the back, a jar or two of candy
  const L = b.x1 - b.x0, d = b.z1 - b.z0;
  for (let row = 0; row < (k.low ? 2 : 3); row++) { const y = b.y + row * 0.25, z = b.z0 + 0.12 + row * d * 0.2; k.box(b.x0 + 0.04, b.y, z + 0.03, b.x1 - 0.04, y + 0.02, z + 0.05 + d * 0.16, M.woodDark); const n = Math.max(1, Math.floor((L - 0.1) / 0.225)), o0 = Math.floor(r() * 8); for (let q = 0; q < n; q++) if (r() > 0.06) { const x = b.x0 + 0.05 + (q + 0.5) * (L - 0.1) / n; k.artSlot('packaging', x, y + 0.155, z, 0.205, 0.27, 0, -1, undefined, undefined, 'int.slice.mag'); k.art[k.art.length - 1].text = PENN_MAGS[(o0 + q * 3 + row) % 8]; } }
  { const y = b.y + 0.52, z = b.z1 - 0.14; k.box(b.x0 + 0.04, b.y, z - 0.09, b.x1 - 0.04, y, z + 0.1, M.woodDark); line(b, 0.04, r, (x) => { if (x + 0.24 > b.x1) return -1; const m = tint(M.paper, of(r, ['#c8a04a', '#8a3a24', '#d8c8a0'])); k.obox(x + 0.11, y + 0.025, z, 0.11, 0.025, 0.07, 0, m); k.obox(x + 0.11, y + 0.115, z + 0.075, 0.11, 0.065, 0.004, 0, m, { occlude: false }); for (let j = 0; j < (k.low ? 4 : 9); j++) k.tube([x + 0.02 + j * 0.0225 * (k.low ? 2.4 : 1), y + 0.054, z - 0.055], [x + 0.02 + j * 0.0225 * (k.low ? 2.4 : 1), y + 0.054, z + 0.055], 0.009, tint(M.vinylBrown, '#4a2c18'), 5); return 0.23; }); }
  board(k, b, b.x0 + L * 0.5, Math.min(0.55, L * 0.5), 0.3, 'CIGARS · CANDY|CIGARETTES~.55|EGG CREAM~.30');
}

function cafe(k: Kit, b: Bed, r: R, wi: number) {
  const L = b.x1 - b.x0, z = b.z0 + 0.32; halfCurtain(k, b, tint(M.fabricCamel, of(r, ['#d9cfb4', '#a8503c', '#7a8a6a']), { wear: 0.35 }), 1.38, 0.5);
  // pies on stands under glass domes, plants, sugar and napkins
  line(b, 0.16, r, (x, q) => { const cx = x + 0.14; if (cx + 0.16 > b.x1) return -1; if ((q + wi) % 2) { plant(k, cx, b.y, z, r, 1.3); return 0.26; }
    turned(k, cx, z, [[0.07, b.y], [0.05, b.y + 0.012], [0.014, b.y + 0.03], [0.014, b.y + 0.1], [0.14, b.y + 0.115], [0.145, b.y + 0.125]], M.porcelain, 14); const pie = r() < 0.5; turned(k, cx, z, pie ? [[0.1, b.y + 0.126], [0.125, b.y + 0.165], [0.1, b.y + 0.18], [0.03, b.y + 0.19]] : [[0.11, b.y + 0.126], [0.112, b.y + 0.21], [0.1, b.y + 0.22]], tint(M.paper, pie ? '#b87a34' : of(r, ['#4a2414', '#ecdcb8', '#d88a98'])), 14); for (const [y0, h, r0, r1] of [[0.127, 0.11, 0.134, 0.134], [0.237, 0.05, 0.134, 0.105], [0.287, 0.03, 0.105, 0.05]]) k.cyl(cx, b.y + y0, z, r0, h, M.glass, 14, { r1, glass: true, top: h < 0.04, occlude: false }); k.cyl(cx, b.y + 0.317, z, 0.014, 0.025, M.glass, 8, { glass: true }); return 0.28; });
  board(k, b, b.x0 + L * (wi % 2 ? 0.3 : 0.7), Math.min(0.6, L * 0.42), 0.46, '#BREAKFAST|2 EGGS, HOME FRIES~.95|WITH BACON~1.35|DANISH~.35|COFFEE~.25');
}

function suds(k: Kit, b: Bed, r: R, wi: number) {
  const L = b.x1 - b.x0, z = b.z0 + 0.3, seg = SEG(k), soap = PACKS.map((p, i) => [p, i] as const).filter(([p, i]) => i < SALON && /SOAP|BLEACH|SODA|STARCH/.test(p.t)).map((q) => q[1]);
  line(b, 0.12, r, (x, q) => { if (x + 0.26 > b.x1) return -1; if (q % 3 === wi % 3) { plant(k, x + 0.13, b.y, z, r, 1.5); return 0.28; } const pi = soap[q % soap.length], p = PACKS[pi]; for (let j = 0; j < 2; j++) packItem(k, pi, x + p.w / 2 + j * p.w * 1.05, b.y, z, 0, seg); return p.w * 2.1; });
  board(k, b, b.x0 + L * 0.5, Math.min(0.7, L * 0.5), 0.46, 'WASH  .35|DRY 10 MIN~.10|DROP OFF, 8 LBS~2.50|LAST WASH 9 PM');
}

function tavern(k: Kit, b: Bed, r: R) {
  const z = b.z0 + 0.36; halfCurtain(k, b, tint(M.fabricCamel, of(r, ['#5a2420', '#38422e', '#4a3a28']), { wear: 0.6 }), 1.3, 0.68);
  line(b, 0.1, r, (x, q) => { if (x + 0.24 > b.x1) return -1; if (q % 4 === 1) { plant(k, x + 0.12, b.y, z, r, 1.2); return 0.24; } const g = tint(M.glass, of(r, GLASS)), lb = tint(M.paper, of(r, LABEL)), cp = tint(M.paintRed, of(r, CAPS)), kd = Math.floor(r() * 5); for (let j = 0; j < 2; j++) bottle(k, x + 0.05 + j * 0.1, b.y, z, kd, g, lb, cp, 7); return 0.2; });
}
