/**
 * 389 and 391 Fifth Avenue, east side, up from E 36th St. 389: a corner loft of twelve floors, a pale base of three stories under two ledges, seven floors of
 * dark brown brick, two paler ones, a small stepped crown over the corner. 391: cream stone, seven tall floors: a dark base, a floor with a niche at either
 * end, a balcony the whole width, three floors of tall windows, small ones on top under a toothed cornice. After the city's 1980s tax photographs (block
 * 866, lots 1 and 3; dark, small pictures). Outlines, 53.2 m and 43.2 m from the city data; floors scaled between. Assumed: shops, trades, the backs.
 */
import type { BuildingSpec, FacadeTools, Hole } from '../facade';
import type { Kit, MatKey } from '../kit';
import { farOnly } from '../farKit';
import { FEDERO } from './lettersFedero';
import { JOSEFIN } from './lettersJosefin';
import { P, awning, begin, board, face, hung, onGlass, paint, pool, run, shop, sign } from './fifth277';
import { lend, reveal, wide } from './fifth292';
import { h1, masonry, soot } from './masonry';
import { bags, brass } from './stock';
import { noRelief } from './windows';

type V3 = [number, number, number]; type P2 = [number, number]; type Lod = 0 | 1 | 2;
const X = -6.75, XE = 44.8, X91 = 23.9, ZS = -1080.95, ZM = -1092.38, ZN = -1105.6, H = [53.2, 43.2], ROOF = 47.6, ST: MatKey = 'limestone_smooth';
const BROWN: V3 = [0.56, 0.62, 0.62], PALE: V3 = [0.95, 0.94, 0.88], LIGHT: V3 = [1.0, 1.32, 1.4], CREAM: V3 = [1.06, 1.04, 0.96], DARK: V3 = [0.035, 0.034, 0.033], WOOD: V3 = [0.09, 0.075, 0.06], ALU: V3 = [0.34, 0.35, 0.34];
let K: Kit, T: FacadeTools, L: Lod;
const box = (m: MatKey, c: V3, g: number, s0: number, s1: number, y0: number, y1: number, d0: number, d1: number, skip = ['back'], top = 1.1, foot = 0.65) => { paint(c, g); K.box(m, s0, s1, y0, y1, d0, d1, skip, top * g, foot * g); };
const wall = (m: MatKey, c: V3, len: number, y0: number, y1: number, hs: Hole[], g = 0.95) => { paint(c, g); if (L === 2 || !hs.length) K.wall(m, 0, len, y0, y1); else T.wallWithHoles(K, m, 0, len, y0, y1, hs); };
const hole = (c: number, w: number, y0: number, y1: number): Hole => ({ s0: c - w / 2, s1: c + w / 2, y0, y1, arch: false });
function win(m: MatKey, c: V3, h: Hole, D = -0.2, sill = true) {
  const w = h.s1 - h.s0; if (w > 1.9) wide(h.s0, h.s1, h.y0, h.y1, [0.5], WOOD, L === 2 ? 0.012 : D, 0.4); else hung(h.s0, h.s1, h.y0, h.y1, L === 2 ? 0.012 : D, 0.5); if (L === 2) return; paint(c, 0.5); reveal(m, h.s0, h.s1, h.y0, h.y1, D - 0.02); paint(WOOD, 1); const y = (h.y0 + h.y1) / 2; if (w <= 1.9) K.box('sash', h.s0, h.s1, y - 0.03, y + 0.03, D, D + 0.06, ['back', 'left', 'right']); for (const x of [h.s0, h.s1 - 0.05]) K.box('sash', x, x + 0.05, h.y0, h.y1, D, D + 0.05, ['back', 'top', 'bottom']);
  if (sill) { box(ST, PALE, 0.95, h.s0 - 0.07, h.s1 + 0.07, h.y0 - 0.14, h.y0, 0, 0.09); run((h.s0 + h.s1) / 2 + (h1(h.s0 * 3 + h.y0) - 0.5) * 0.6, 0.2 + h1(h.y0 + h.s0) * 0.5, h.y0 - 0.14, 0.5 + h1(h.s0 * 7 + h.y0), 0.006, 0.34); }
}
const teeth = (c: V3, a: number, b: number, y: number, h: number, out: number, step: number) => { if (L === 2) return; const n = Math.max(1, Math.round((b - a) / (L ? step * 1.4 : step))), w = (b - a) / n; noRelief(K, () => { for (let i = 0; i < n; i++) box(ST, c, 0.95, a + (i + 0.2) * w, a + (i + 0.8) * w, y, y + h, 0, out, ['back', 'top'], 1, 0.55); }); };
/** one street front of 389; `n`: windows a floor, `e0`, `e1`: at which ends the ledges run round a corner */
function loft(len: number, n: number, e0: number, e1: number) {
  const cs = Array.from({ length: n }, (_, i) => 0.7 + ((i + 0.5) * (len - 1.4)) / n), bw = (len - 1.4) / n, W = Math.min(1.5, bw * 0.56);
  { const hs = cs.map((c) => hole(c, Math.min(2.3, bw * 0.78), 5.7, 8.3)); wall(ST, PALE, len, 5.0, 9.6, hs, 0.85); for (const h of hs) win(ST, PALE, h, -0.2, false); const h2 = cs.map((c) => hole(c, W, 10.8, 12.9)); wall(ST, PALE, len, 9.6, 13.5, h2, 0.92); for (const h of h2) win(ST, PALE, h); }
  for (let r = 0; r < 7; r++) { const y = 13.5 + r * 3.76, hs = cs.map((c) => hole(c, W, y + 0.95, y + 3.05)); wall('brick', BROWN, len, y, y + 3.76, hs); for (const h of hs) win('brick', BROWN, h); }
  for (let r = 0; r < 2; r++) { const y = 39.82 + r * 3.5, hs = cs.map((c) => hole(c, W, y + 0.95, y + 2.85)); wall('brick', LIGHT, len, y, y + 3.5 + (r ? 0.8 : 0), hs); for (const h of hs) win('brick', LIGHT, h); }
  for (const [y, h, o, c] of [[9.0, 0.62, 0.6, DARK], [13.35, 0.42, 0.45, PALE], [39.6, 0.3, 0.16, PALE], [46.7, 0.9, 0.6, PALE]] as [number, number, number, V3][]) box(c === DARK ? P() : ST, c, c === DARK ? 1.8 : 1, -e0 * o, len + e1 * o, y, y + h, 0, o, ['back'], 1.12, 0.45);
  if (L < 2) { teeth(PALE, 0, len, 46.35, 0.35, 0.34, 0.5); soot(0.2, len - 0.2, 46.3, Math.round(len / 1.3), 3, 1.6, 0.01); soot(0.2, len - 0.2, 8.95, Math.round(len / 1.4), 7, 1, 0.01); soot(0.2, len - 0.2, 39.5, Math.round(len / 1.4), 11, 1.8, 0.01); }
  paint(PALE, 0.8); for (const [p, q] of [[0, 0.45], [len - 0.45, len]]) K.wall(ST, p, q, -0.8, 5.02);
}
/** a shop between a and b under its own board */
function store(a: number, b: number, door: number | null, kind: number, col: V3, text: string, ink: V3, font: typeof JOSEFIN, line: string, at: number, stock?: typeof bags, cloth?: V3) {
  shop(a, b, 3.4, door, kind, DARK, ALU, stock); pool(a, b); paint(col, 1); K.box(P(), a, b, 3.38, 5.0, L === 2 ? 0 : -0.1, 0.12, ['back'], 1.05, 0.8); if (L === 2) return; board(a, b, 3.38, 5.0, 0.12, [0.2, 0.19, 0.17]); if (text) sign(text, (a + b) / 2, 3.85, 0.123, 0.62, ink, font, 0.03, 0.2, 'roofkit', [col[0] * 0.4, col[1] * 0.4, col[2] * 0.4], b - a - 1); if (line) onGlass(line, at, 2.2, 2.2); if (cloth) awning(a + 0.1, b - 0.1, 3.4, 1.05, cloth, [0.45, 0.42, 0.36]);
}
function no391(len: number) {
  const cs = [len * 0.24, len / 2, len * 0.76], F: [number, number, number][] = [[10.7, 14.0, 1.5], [16.7, 20.7, 1.5], [22.8, 26.5, 1.5], [28.8, 32.3, 1.5], [36.3, 38.5, 1.35]]; let lo = 9.4; F.forEach(([u, v, w], i) => { const hi = i + 1 < F.length ? (v + F[i + 1][0]) / 2 : H[1], hs = cs.map((c) => hole(c, w, u, v)); wall(ST, CREAM, len, lo, hi, hs); lo = hi; for (const h of hs) { win(ST, CREAM, h, -0.28, i !== 1); if (L < 2 && i > 0 && i < 4) box(ST, CREAM, 1.03, h.s0 - 0.2, h.s1 + 0.2, v + 0.14, v + 0.4, 0, 0.17, ['back'], 1.1, 0.5); } });
  if (L < 2) { for (let y = 9.9; y < 33.6; y += 0.72) box(ST, CREAM, 0.62, 0, len, y, y + 0.045, 0, 0.006); for (const c of [0.75, len - 0.75]) { paint(CREAM, 0.35); K.wall(ST, c - 0.32, c + 0.32, 11.2, 12.7, 0.012); box(ST, CREAM, 1.05, c - 0.42, c + 0.42, 11.0, 11.2, 0, 0.2); paint(CREAM, 0.9); K.cyl(ST, c, 0.08, 11.2, 12.2, 0.13, 0.2, 7, [false, true]); K.cyl(ST, c, 0.08, 12.25, 12.55, 0.13, 0.1, 7, [true, true]); } }
  box(ST, CREAM, 1, -0.02, len + 0.02, 15.3, 15.85, 0, 0.85, ['back'], 1.12, 0.42); box(ST, CREAM, 1, 0, len, 34.4, 34.75, 0, 0.32, ['back'], 1.1, 0.5); box(ST, CREAM, 1.03, 0, len, 40.6, 41.3, 0, 0.7, ['back'], 1.12, 0.42); box(ST, CREAM, 1, 0, len, H[1] - 0.15, H[1] + 0.04, -0.3, 0.1, [], 1.1, 0.75); teeth(CREAM, 0, len, 40.15, 0.45, 0.42, 0.42);
  if (L < 2) { for (const c of [0.9, len * 0.37, len * 0.63, len - 0.9]) box(ST, CREAM, 1, c - 0.2, c + 0.2, 14.6, 15.3, 0, 0.6, ['back', 'top'], 1.05, 0.5); paint([0.03, 0.03, 0.03], 1.4); for (const y of [15.98, 16.85]) K.box('sash', 0.05, len - 0.05, y, y + 0.05, 0.74, 0.79, []); noRelief(K, () => { const n = Math.round(len / (L ? 0.3 : 0.16)); for (let i = 0; i <= n; i++) { const x = 0.08 + (i * (len - 0.16)) / n; K.bar('sash', [x, 15.98, 0.765], [x, 16.86, 0.765], 0.026); } for (const x of [0.06, len - 0.06]) for (let j = 0; j < 4; j++) K.bar('sash', [x, 15.98, 0.18 * j + 0.1], [x, 16.86, 0.18 * j + 0.1], 0.026); }); soot(0.2, len - 0.2, 40.1, 10, 17, 1.8, 0.01); soot(0.2, len - 0.2, 15.2, 9, 19, 1.4, 0.01); soot(0.2, len - 0.2, 34.3, 9, 23, 1.6, 0.01); } else { paint([0.05, 0.05, 0.05], 1); K.wall('paint', 0, len, 15.95, 16.7, 0.86); }
  // the dark base of two floors
  paint(DARK, 1.5); K.wall(P(), 0, len, 4.98, 9.42, L === 2 ? 0 : 0.02); for (const [c, w] of [[len * 0.5, 3.4], [1.7, 1.5], [len - 1.7, 1.5]]) wide(c - w / 2, c + w / 2, 5.9, 8.4, w > 2 ? [0.5] : [], ALU, 0.03, 0.75); if (L < 2) { paint([0.1, 0.1, 0.1], 1); K.poly('roofkit', [[0, 9.42, 0], [0, 9.42, 0.02], [len, 9.42, 0.02], [len, 9.42, 0]], [0, 1, 0]); box('roofkit', DARK, 2.4, 0, len, 9.2, 9.45, 0, 0.2, ['back'], 1.2, 0.6); } paint(DARK, 1.2); for (const [p, q] of [[0, 0.4], [len - 0.4, len]]) K.wall(P(), p, q, -0.8, 5.0);
  store(0.4, len - 0.4, len - 2, 5, [0.055, 0.09, 0.075], 'GIFTS', [0.6, 0.5, 0.25], FEDERO, 'WRAPPED FREE / RIBBON EXTRA', 1.8, brass, [0.05, 0.1, 0.07]);
}
const A: P2 = [X, ZM], B: P2 = [X, ZS], C: P2 = [XE, ZS], D: P2 = [X, ZN];
/** the stepped crown over the corner */
function crest(oy: number, part: boolean) { const x1 = X + 9.4, z1 = ZS - 9.4, y = [ROOF, 51.4, H[0]]; for (const [i, k0] of [0, 1.7].entries()) { const p: P2[] = [[X + 0.5 + k0, z1 + k0], [X + 0.5 + k0, ZS - 0.5 - k0], [x1 - k0, ZS - 0.5 - k0], [x1 - k0, z1 + k0]]; for (let j = 0; j < 4; j++) { const l = face(p[j], p[(j + 1) % 4]); if (part) { K.col = [0.5, 0.45, 0.36]; K.wall('paint', 0, l, y[i] - 0.4, y[i + 1]); continue; } const hs = i || L === 2 ? [] : [hole(l / 2 - 1.6, 1.1, 48.7, 50.4), hole(l / 2 + 1.6, 1.1, 48.7, 50.4)]; wall('brick', LIGHT, l, y[i] - 0.4, y[i + 1], hs); for (const h of hs) win('brick', LIGHT, h); box(ST, PALE, 1, -0.1, l + 0.1, y[i + 1] - 0.25, y[i + 1] + 0.05, -0.2, 0.2, [], 1.1, 0.6); } K.resetState(0.8); K.worldPoly(part ? 'paint' : 'roof', [[p[0][0], oy + y[i + 1], p[0][1]], [p[1][0], oy + y[i + 1], p[1][1]], [p[2][0], oy + y[i + 1], p[2][1]], [p[3][0], oy + y[i + 1], p[3][1]]], [0, 1, 0]); K.resetState(); } }
export const FIFTH389: BuildingSpec = {
  id: 'fifth389', name: '389 and 391 Fifth Avenue', address: '389 and 391 Fifth Avenue', gameId: 2101, covers: [71], bbox: [X, XE, ZN, ZS], collapse: 'faces', floors: [{ kind: 'single', h: H[1] }], cornice: { h: 0, proj: 0 }, roofH: H[1], reveal: 0.2, ownSigns: true,
  cut: { ring: [X - 0.4, ZS + 0.25, 44.95, ZS + 0.25, 44.95, -1110.85, 28.55, -1110.85, 28.55, -1092.45, 23.98, -1092.45, 23.98, -1105.62, X - 0.4, -1105.56], h: 66 }, seat: [B, C, [XE, ZM], D], faces: [{ a: A, b: B, kind: 'street' }, { a: D, b: A, kind: 'street' }, { a: B, b: C, kind: 'street' }], ownFar: true,
  build: (k: Kit, oy: number, lod: Lod, t: FacadeTools, part?: 'distant' | 'flood') => {
    K = k; T = t; L = part ? 2 : lod; begin(k, t, L, oy, 389); lend(k, t, L); masonry(k, t, L);
    if (part) { for (const [a, b, n] of [[A, B, 4], [B, C, 16]] as [P2, P2, number][]) { const l = face(a, b), F = farOnly(k, [0.2, 0.14, 0.1]); k.col = [0.45, 0.42, 0.36]; F.windows(0, l, 0, 13.5, 3, n, false); k.col = [0.13, 0.085, 0.06]; F.windows(0, l, 13.5, 39.8, 7, n, false); k.col = [0.4, 0.34, 0.26]; F.windows(0, l, 39.8, ROOF, 2, n, false); } const l = face(D, A), F = farOnly(k, [0.56, 0.52, 0.43]); k.col = [0.07, 0.07, 0.068]; F.windows(0, l, 0, 9.4, 2, 3, false); k.col = [0.56, 0.52, 0.43]; F.windows(0, l, 9.4, H[1], 5, 3, false); }
    else { { const l = face(A, B); loft(l, 4, 0, 1); store(0.45, l - 0.45, 1.6, 14, [0.3, 0.045, 0.035], 'STATIONERY', [0.62, 0.57, 0.45], JOSEFIN, 'PENS · PENCILS / BLANK FORMS', l - 1.8); }
      { const l = face(B, C); loft(l, 15, 1, 0); store(0.45, 9.6, null, 14, [0.3, 0.045, 0.035], 'STATIONERY', [0.62, 0.57, 0.45], JOSEFIN, '', 2); const w = (l - 10.6) / 5; for (let i = 0; i < 5; i++) { const a = 10.2 + i * w, b = a + w - 0.5; paint(PALE, 0.8); K.wall(ST, a - 0.6, a, -0.8, 5.02); if (i === 1) store(a, b, b - 1.2, 9, [0.06, 0.1, 0.13], 'HATS', [0.6, 0.56, 0.45], FEDERO, 'BLOCKED / CLEANED', a + 1.4, bags); else if (i === 3) { paint([0.1, 0.12, 0.1], 1); K.wall(P(), a, b, -0.8, 5.02, L === 2 ? 0.01 : -0.15); if (L < 2) { paint([0.16, 0.17, 0.16], 1); noRelief(K, () => { for (let y = 0; y < 3.6; y += L ? 0.3 : 0.15) K.box('roofkit', a + 0.2, b - 0.2, y, y + 0.09, -0.15, -0.1, ['back', 'left', 'right']); }); paint(PALE, 0.5); reveal(ST, a, b, -0.8, 5.02, -0.16); } } else store(a, b, null, i ? 11 : 5, [0.09, 0.085, 0.075], '', [0, 0, 0], JOSEFIN, '', 0); } paint(PALE, 0.8); K.wall(ST, 10.2 + 5 * w - 0.5, l, -0.8, 5.02); K.wall(ST, 9.6, 9.62, -0.8, 5.02); }
      no391(face(D, A)); }
    crest(oy, !!part);
    const bare = (a: P2, b: P2, y0: number, y1: number) => { const l = face(a, b); if (part) { K.col = [0.24, 0.17, 0.12]; K.wall('paint', 0, l, y0, y1); } else { paint([0.72, 0.8, 0.82], 0.85); K.wall('brick', 0, l, y0, y1); } };
    bare(C, [XE, -1110.7], -0.8, ROOF); bare([XE, -1110.7], [28.65, -1110.7], -0.8, ROOF); bare([28.65, -1110.7], [28.65, ZM], -0.8, ROOF); bare([28.65, ZM], [X91, ZM], -0.8, ROOF); bare([X91, ZM], A, H[1] - 0.5, ROOF); bare([X91, ZM], [X91, ZN], -0.8, H[1]); bare([X91, ZN], D, -0.8, H[1]);
    k.resetState(0.8); const y = oy + ROOF - 0.25, z = oy + H[1] - 0.25, m: MatKey = part ? 'paint' : 'roof'; k.worldPoly(m, [[X, y, ZM], [X, y, ZS], [XE, y, ZS], [XE, y, ZM]], [0, 1, 0]); k.worldPoly(m, [[28.65, y, -1110.7], [28.65, y, ZM], [XE, y, ZM], [XE, y, -1110.7]], [0, 1, 0]); k.worldPoly(m, [[X, z, ZN], [X, z, ZM], [X91, z, ZM], [X91, z, ZN]], [0, 1, 0]); k.resetState();
  },
  proxy: (k: Kit, oy: number, t: FacadeTools) => { k.resetState(); const at = (a: P2, b: P2) => { const { fr, L: l } = t.frameFor(a, b, oy); k.f = fr; return l; }; let l = at(B, C); k.box('shadow', 0.02, l - 0.02, -0.8, ROOF - 0.1, ZM - ZS + 0.1, -0.3, ['bottom']); for (const [y, h, o] of [[9, 0.6, 0.6], [46.7, 0.9, 0.6]]) k.box('shadow', 0, l, y, y + h, -0.5, o, []); k.box('shadow', 0.6, 9.2, ROOF, 51.4, -9.2, -0.6, ['bottom']); l = at(D, A); k.box('shadow', 0.02, l - 0.02, -0.8, H[1] - 0.05, X - X91 + 0.1, -0.35, ['bottom']); k.box('shadow', 0, l, 15.3, 15.85, -0.5, 0.85, []); k.box('shadow', 0, l, 40.6, 41.3, -0.5, 0.7, []); },
};
