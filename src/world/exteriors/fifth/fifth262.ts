/**
 * 262 and 264 Fifth Avenue, southwest corner of W 29th St, both gone since 2017; the game had nothing on their lots. After one color tax photograph of the
 * 1980s that shows both (block 830, lot 45; also lot 44). 264: a plain painted corner house, 14.6 m to its eaves by its demolition filing, three windows
 * on Fifth, a belt under the top floor, a low slate roof with dormers. 262: a narrow plain front round one tall dark arch, over a black two-story shop
 * front; 15.5 m is an estimate from the same photograph. Guessed: the shops of 1974 (plain trades), W 29th St's ground floor behind a truck, backs, roofs.
 */
import type { BuildingSpec, FacadeTools, Hole } from '../facade';
import type { Kit, MatKey } from '../kit';
import { letters } from '../props';
import { farOnly } from '../farKit';
import { FEDERO } from './lettersFedero';
import { LIMELIGHT } from './lettersLimelight';
import { P, awning, begin, board, face, onGlass, paint, pane, pool, run, shop, sign } from './fifth277';
import { lend, reveal, sashes, wide } from './fifth292';

type V3 = [number, number, number]; type P2 = [number, number]; type Lod = 0 | 1 | 2;
const X = -34.55, XW = -65.1, S0 = -484.75, M = -491.1, N = -499.7, H4 = 14.6, H2 = 15.5;
const LIME: MatKey = 'limestone_smooth', PAINT: V3 = [4.5, 4.1, 4.6], CREAM: V3 = [1.1, 1.05, 0.92], BLACK: V3 = [0.02, 0.02, 0.021], DARK: V3 = [0.05, 0.045, 0.04], ALU: V3 = [0.34, 0.35, 0.34], BACK: V3 = [0.75, 0.78, 0.8];
let L: Lod;

/** the corner house */
function no264(k: Kit) {
  for (const [a, b, five] of [[[X, M], [X, N], true], [[X, N], [XW, N - 0.05], false]] as [P2, P2, boolean][]) {
    const len = face(a, b), at = five ? [0.17, 0.5, 0.83] : [0.055, 0.335, 0.372, 0.655, 0.93]; sashes(len, 4.7, H4, [[6.1, 2.15], [9.3, 1.95], [11.95, 1.85]], at, five ? 1.05 : 0.95, PAINT, () => false);
    if (L < 2) { paint([0.09, 0.08, 0.07], 1); k.box('roofkit', 0, len, 11.5, 11.68, 0, 0.13, ['back'], 1.2, 0.7); k.box('roofkit', -0.02, len + 0.02, H4 - 0.18, H4 + 0.04, 0, 0.36, ['back'], 1.2, 0.6); for (let i = 0; i < (five ? 4 : 10); i++) run(0.6 + ((i * 0.618) % 1) * (len - 1.2), 0.25 + ((i * 0.37) % 1) * 0.5, i % 2 ? 11.45 : H4 - 0.2, 0.8 + ((i * 0.77) % 1) * 1.6, 0.007, 0.34); }
    // the roof: slate, low, with dormers
    k.resetState(0.85); if (L === 2) k.col = [0.13, 0.135, 0.15]; const e0 = five ? 0 : 2.1, e1 = five ? 2.1 : 0; const o = L === 2 ? 0 : 0.1; k.poly(L === 2 ? 'paint' : 'slate', [[five ? 0 : -o, H4, o], [five ? len + o : len, H4, o], [len - e1, H4 + 2.1, -2.1], [e0, H4 + 2.1, -2.1]], [0, 0.72, 0.69]); if (L < 2) for (const q of five ? [0.3, 0.7] : [0.2, 0.45, 0.7]) { const c = q * len, f = -0.55, y = H4 + 0.45; paint([0.2, 0.18, 0.15], 1); k.box('roofkit', c - 0.62, c + 0.62, y, y + 1.35, f - 0.5, f, ['back', 'bottom']); pane(c - 0.45, c + 0.45, y + 0.15, y + 1.2, f + 0.015, 0.2, true); k.resetState(0.9); k.poly('slate', [[c - 0.72, y + 1.33, f + 0.14], [c + 0.72, y + 1.33, f + 0.14], [c + 0.72, y + 1.62, f - 1.05], [c - 0.72, y + 1.62, f - 1.05]], [0, 0.97, 0.24]); k.poly('slate', [[c - 0.72, y + 1.62, f - 1.05], [c + 0.72, y + 1.62, f - 1.05], [c + 0.72, y + 1.33, f + 0.14], [c - 0.72, y + 1.33, f + 0.14]], [0, -0.97, -0.24], 0.5); paint([0.2, 0.18, 0.15], 0.8); k.poly('roofkit', [[c + 0.62, y + 1.0, f - 1.05], [c - 0.62, y + 1.0, f - 1.05], [c - 0.62, y + 1.62, f - 1.05], [c + 0.62, y + 1.62, f - 1.05]], [0, 0, -1]); for (const s of [-1, 1]) { const A: V3[] = [[c + s * 0.62, y, f], [c + s * 0.62, y, f - 0.4], [c + s * 0.62, y + 1.1, f - 1.05], [c + s * 0.62, y + 1.61, f - 1.05], [c + s * 0.62, y + 1.35, f]]; paint([0.2, 0.18, 0.15], 0.8); k.poly('roofkit', s > 0 ? A : [...A].reverse(), [s, 0, 0]); } }
    // the street: dark shop fronts under one board
    paint(DARK, 1); k.wall(P(), 0, len, 3.1, 4.75); for (const [p, q] of [[0, 0.3], [len - 0.3, len]]) k.wall(P(), p, q, -0.8, 3.1);
    const bays: [number, number, number, number | null][] = five ? [[0.3, len - 0.3, 6, len * 0.55]] : [[0.3, 7.2, 14, null], [7.5, 14.6, 16, 13.4], [14.9, 22.2, 17, 16.2], [22.5, len - 0.3, 14, 29]]; for (const [p, q, kind, door] of bays) { shop(p, q, 3.1, door, kind, DARK, ALU); if (p > 0.4) { paint(DARK, 1); k.wall(P(), p - 0.3, p, -0.8, 3.1); } pool(p, q); }
    paint(five ? [0.55, 0.53, 0.47] : [0.1, 0.14, 0.12], 1); k.box(P(), 0.2, five ? len - 0.2 : 7.3, 3.45, 4.5, 0, 0.12, ['back'], 1, 0.8); if (L < 2) { if (five) { sign('THE BOTTOM CUP', len / 2, 3.7, 0.123, 0.56, [0.2, 0.06, 0.03], LIMELIGHT, 0.03, 0.12, 'roofkit', [0.3, 0.29, 0.26], len - 1.2); board(0.2, len - 0.2, 3.45, 4.5, 0.12, [0.2, 0.06, 0.03]); onGlass('REFILLS TILL YOU SAY WHEN', 1.4, 2.4, 2.4); } else { sign('STATIONERY', 3.75, 3.74, 0.123, 0.5, [0.5, 0.47, 0.4], FEDERO, 0.03, 0.16, 'roofkit', [0.04, 0.05, 0.045], 6); } if (!five) { awning(7.5, 14.6, 3.15, 1.1, [0.13, 0.2, 0.15], [0.45, 0.43, 0.36]); sign('TAILOR', 18.5, 3.72, 0.02, 0.44, [0.5, 0.47, 0.4], FEDERO, 0.03, 0.16, 'roofkit', [0.02, 0.02, 0.018]); } }
  }
}
/** its narrow neighbor: one tall arch, a black front below */
function no262(k: Kit, t: FacadeTools) {
  const len = face([X, S0], [X, M]), c = len / 2, r = 1.62, y1 = 12.35, y0 = 6.05, D = L === 2 ? 0.012 : -0.42, h: Hole = { s0: c - r, s1: c + r, y0, y1, arch: true }; paint(CREAM, 0.93);
  if (L === 2) k.wall(LIME, 0, len, 5.9, H2); else { t.wallWithHoles(k, LIME, 0, len, 5.9, H2, [h]); paint(CREAM, 0.55); reveal(LIME, h.s0, h.s1, y0, y1, D); const n = L ? 10 : 18, arc = (d: number, q = r): V3[] => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * (1 - i / n); return [c + Math.cos(a) * q, y1 + Math.sin(a) * q, d]; }); k.strip(LIME, arc(0), arc(D), true); paint(BLACK, 1); k.wall('roofkit', c - r - 0.2, c + r + 0.2, y0 - 0.1, y1 + r + 0.1, D - 0.03); // (dark glass and iron behind the arch)
    k.rgb = t.glassRGB(false, 0.31, r, 99, 0); k.uvMap = (s, y) => [s - c, y - y1]; const A = arc(D + 0.01, r - 0.1); k.strip('glass', A.map((p): V3 => [p[0], y1 + 0.05, p[2]]), A.map((p): V3 => [p[0], Math.max(p[1], y1 + 0.05), p[2]])); k.rgb = null; k.uvMap = null; paint(BLACK, 1.6); k.strip('roofkit', arc(D + 0.1, r - 0.13), arc(D + 0.1, r)); }
  for (const [u, v] of [[6.2, 7.85], [8.55, 10.1], [10.75, 12.25]]) { wide(c - r + 0.02, c + r - 0.02, u, v, [0.24, 0.76], BLACK, D + 0.01, 0.35); if (L < 2) { paint(BLACK, 2.2); k.box('roofkit', c - r, c + r, v, v + 0.12, D, D + 0.18, ['back', 'left', 'right'], 1.3, 0.7); k.box('roofkit', c - r, c + r, u - 0.12, u, D, D + 0.2, ['back', 'left', 'right'], 1.3, 0.7); } }
  if (L < 2) { paint(CREAM, 1); k.box(LIME, 0, len, H2 - 0.22, H2 + 0.05, -0.25, 0.14, [], 1.1, 0.7); for (let i = 0; i < 6; i++) run(0.3 + ((i * 0.618) % 1) * (len - 0.6), 0.3 + ((i * 0.41) % 1) * 0.5, H2 - 0.24, 0.5 + ((i * 0.77) % 1) * 1.4, 0.007, 0.36); }
  // the black front, two stories high, standing a little out
  const O = L === 2 ? 0.02 : 0.22; paint(BLACK, 1.5); for (const [p, q, u, v] of [[0.1, 0.5, -0.8, 6.0], [len - 0.5, len - 0.1, -0.8, 6.0], [0.5, len - 0.5, 5.35, 6.0], [0.5, len - 0.5, 3.0, 3.75]]) k.box(P(), p, q, u, v, 0, O, ['back', ...(L === 2 ? ['top'] : [])], 1.1, 0.8); if (L < 2) { paint(BLACK, 3); k.box('roofkit', 0, len, 5.9, 6.1, 0, O + 0.16, ['back'], 1.2, 0.6); } wide(0.5, len - 0.5, 3.75, 5.35, [0.33, 0.67], BLACK, 0.03, 0.6); paint(BLACK, 1); k.wall(P(), 0, 0.12, -0.8, 6.0); k.wall(P(), len - 0.12, len, -0.8, 6.0); k.wall(P(), 0.5, len - 0.5, 2.9, 6.0, -0.01);
  shop(0.5, len - 0.5, 3.0, len * 0.6, 5, BLACK, ALU); pool(0.5, len - 0.5); if (L < 2) { paint([0.5, 0.4, 0.2], 1); letters(k, 'roofkit', 'SHIRTS', c, 3.13, O + 0.005, 0.46, 0.03, 2, 0.3); }
}
const HOUSES: { id: string; name: string; gameId: number; a: P2; b: P2; h: number; ring: number[]; street: [P2, P2][]; far: V3; rows: number; bays: number; low: number; draw: (k: Kit, t: FacadeTools) => void }[] = [
  { id: 'fifth264', name: '264 Fifth Avenue', gameId: 900032, a: [X, M], b: [XW, N], h: H4, ring: [-34.5, -491.1, -65.1, -491.2, -65.1, -497.2, -65.1, -499.8, -34.9, -499.6, -34.5, -499.6], street: [[[X, M], [X, N]], [[X, N], [XW, N - 0.05]]], far: [0.45, 0.43, 0.38], rows: 3, bays: 3, low: 4.7, draw: (k) => no264(k) },
  { id: 'fifth262', name: '262 Fifth Avenue', gameId: 900031, a: [X, S0], b: [XW, M], h: H2, ring: [-34.5, -491.1, -34.5, -484.7, -65.1, -484.9, -65.1, -491.2], street: [[[X, S0], [X, M]]], far: [0.42, 0.39, 0.33], rows: 3, bays: 1, low: 6, draw: no262 }];
export const FIFTH262: BuildingSpec[] = HOUSES.map((q) => { const plain: [P2, P2][] = [[[XW, q.b[1]], [XW, q.a[1]]], [[XW, q.a[1]], [X, q.a[1]]], ...(q.street.length > 1 ? [] : [[[X, q.b[1]], [XW, q.b[1]]] as [P2, P2]])]; return {
  id: q.id, name: q.name, address: q.name, gameId: q.gameId, bbox: [XW, X + 0.05, q.b[1], q.a[1]], collapse: 'faces', floors: [{ kind: 'single', h: q.h }], cornice: { h: 0, proj: 0 }, roofH: q.h, reveal: 0.2, ownSigns: true, cut: { ring: q.ring, h: q.h }, seat: [q.a, [X, q.b[1]], q.b, [XW, q.a[1]]], faces: q.street.map(([a, b]) => ({ a, b, kind: 'street' as const })), ownFar: true,
  build: (k: Kit, oy: number, lod: Lod, t: FacadeTools, part?: 'distant' | 'flood') => {
    L = part ? 2 : lod; begin(k, t, L, oy, q.gameId % 997); lend(k, t, L); const top = q.id === 'fifth264' ? q.h : q.h;
    if (part) { const W = farOnly(k, q.far); for (const [a, b] of q.street) { const l = face(a, b), n = Math.max(1, Math.round((l / 8.5) * q.bays)); k.col = [0.06, 0.055, 0.05]; W.windows(0, l, 0, q.low, 1, n, true); k.col = q.far; W.windows(0, l, q.low, top, q.rows, n, false); } k.col = [0.24, 0.17, 0.12]; for (const [a, b] of plain) { const l = face(a, b); k.wall('paint', 0, l, 0, top); } k.col = null; return; }
    q.draw(k, t); for (const [a, b] of plain) { const l = face(a, b); paint(BACK, 0.85); k.wall('brick', a[0] === X ? 0.003 : -0.01, b[0] === X ? l - 0.003 : l + 0.01, -0.8, top); if (L < 2) { paint([0.3, 0.27, 0.22], 0.9); k.box('roofkit', 0, l, top - 0.02, top + 0.12, -0.3, 0.04, []); } }
    k.resetState(0.8); const up = q.id === 'fifth264' ? 2.1 : 0, z0 = q.b[1] + (up ? 2.1 : 0), y = oy + top + up - (up ? 0 : 0.4); k.worldPoly('roof', [[XW, y, z0], [XW, y, q.a[1]], [X - up, y, q.a[1]], [X - up, y, z0]], [0, 1, 0]); if (up) for (const [a, b, n] of [[[X, M], [XW, M], 0], [[XW, M], [XW, N], 1]] as [P2, P2, number][]) { const l = face(b, a); paint(BACK, 0.85); k.poly('brick', n ? [[0, top, 0], [l, top, 0], [l, top + up, 0], [up, top + up, 0]] : [[0, top, 0], [l, top, 0], [l - up, top + up, 0], [0, top + up, 0]], [0, 0, 1]); } k.resetState();
  },
  proxy: (k: Kit, oy: number, t: FacadeTools) => { k.resetState(); for (const [a, b] of q.street) { const { fr, L: l } = t.frameFor(a, b, oy); k.f = fr; k.box('shadow', 0, l, -0.8, q.h, q.id === 'fifth264' ? -6 : -28, -0.3, ['bottom']); k.box('shadow', 0, l, q.h - 0.2, q.h, -1, 0.35, []); } },
}; });
