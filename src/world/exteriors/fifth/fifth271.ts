/**
 * 271, 273 and 275 Fifth Avenue, three old houses made over for trade, beside No. 277. After the city's color tax photographs of the 1980s (block 859,
 * lots 3, 4 and 88) and the heights in its demolition and alteration filings; floor lines measured off the photographs. Shop names are plain trades.
 * Not in those pictures, so guessed: backs, roofs, and what stood in the shops of 1974.
 */
import type { BuildingSpec, FacadeTools, Hole } from '../facade';
import type { Kit, MatKey } from '../kit';
import { letters } from '../props';
import { farOnly } from '../farKit';
import { P, awning, begin, face, paint, pane, pool, shop } from './fifth277';

type V3 = [number, number, number]; type P2 = [number, number]; type Lod = 0 | 1 | 2;
const E = 26.05, LIME: MatKey = 'limestone_smooth', BRICK: MatKey = 'brick', METAL: V3 = [0.045, 0.047, 0.045], ALU: V3 = [0.34, 0.35, 0.34], WOOD: V3 = [0.5, 0.48, 0.42];
interface House { id: string; gameId: number; address: string; x: number; z0: number; z1: number; h: number; ring: number[]; shell: number; seed: number; /** brick as it is painted: a multiplier on the set (red brick under a gray one turns blue in the soot, so painted houses use the painted set) */ brick?: MatKey; wall: V3; far: V3;
  /** upper windows: where the brick starts, the sills, how high and wide the openings */ from: number; sills: number[]; wh: number; ww: number; at: number[]; frame: V3; surround?: boolean; cornice: 'metal' | 'none'; low: (h: House, len: number, k: Kit, L: Lod) => void }

function windows(h: House, len: number, k: Kit, t: FacadeTools, L: Lod) {
  const W: MatKey = h.brick ?? BRICK, hs: Hole[] = h.sills.flatMap((y) => h.at.map((q) => ({ s0: q * len - h.ww / 2, s1: q * len + h.ww / 2, y0: y, y1: y + h.wh, arch: false }))); k.col = null;
  h.sills.forEach((y, i) => { const y0 = i ? (h.sills[i - 1] + h.wh + y) / 2 : h.from, y1 = i + 1 < h.sills.length ? (y + h.wh + h.sills[i + 1]) / 2 : h.h, row = hs.filter((q) => q.y0 === y); k.col = h.wall; k.grime = 0.95; if (L === 2) k.wall(W, 0, len, y0, y1); else t.wallWithHoles(k, W, 0, len, y0, y1, row); });
  for (const q of hs) {
    const d = L === 2 ? 0.015 : -0.17, m = q.y0 + h.wh * 0.52; pane(q.s0, q.s1, q.y0, q.y1, d, 0.2, true); if (L === 2) continue; k.col = h.wall; k.grime = 0.6;
    k.poly(W, [[q.s0, q.y0, 0], [q.s0, q.y0, d - 0.03], [q.s0, q.y1, d - 0.03], [q.s0, q.y1, 0]], [1, 0, 0]); k.poly(W, [[q.s1, q.y0, d - 0.03], [q.s1, q.y0, 0], [q.s1, q.y1, 0], [q.s1, q.y1, d - 0.03]], [-1, 0, 0]); k.poly(W, [[q.s0, q.y1, 0], [q.s0, q.y1, d - 0.03], [q.s1, q.y1, d - 0.03], [q.s1, q.y1, 0]], [0, -1, 0]);
    paint(h.frame, 1); for (const [a, b, u, v] of [[q.s0, q.s0 + 0.06, q.y0, q.y1], [q.s1 - 0.06, q.s1, q.y0, q.y1], [q.s0, q.s1, q.y1 - 0.06, q.y1], [q.s0, q.s1, m - 0.03, m + 0.03], [q.s0, q.s1, q.y0, q.y0 + 0.07]]) k.box('sash', a, b, u, v, d, d + 0.05, ['back']);
    paint([0.3, 0.28, 0.24], 0.95); k.box('roofkit', q.s0 - 0.1, q.s1 + 0.1, q.y0 - 0.14, q.y0, d, 0.09, ['back']); if (h.surround) { paint(h.frame, 0.9); for (const [a, b] of [[q.s0 - 0.2, q.s0], [q.s1, q.s1 + 0.2]]) k.box('roofkit', a, b, q.y0, q.y1, 0, 0.035, ['back', 'bottom']); } else { paint(h.far.map((v) => v * 0.85) as V3, 0.95); k.box('roofkit', q.s0 - 0.08, q.s1 + 0.08, q.y1, q.y1 + 0.16, 0, 0.06, ['back']); }
  }
  k.col = null;
  if (h.cornice === 'metal') { paint(METAL, 1.1); k.box(P(), -0.02, len + 0.02, h.h - 0.32, h.h, -0.2, 0.5, ['back'], 1.1, 0.6); k.box(P(), 0, len, h.h - 1.15, h.h - 0.32, 0, 0.08, ['back'], 1, 0.75); if (L < 2) for (let i = 0; i < 5; i++) { const x = 0.25 + ((len - 0.5) * i) / 4; k.box('roofkit', x - 0.1, x + 0.1, h.h - 1.0, h.h - 0.32, 0, 0.36, ['back', 'top'], 1, 0.6); } }
  else { paint([0.3, 0.28, 0.24], 0.9); k.box(P(), 0, len, h.h - 0.1, h.h + 0.08, -0.3, 0.06, L === 2 ? ['bottom'] : []); }
}

const HOUSES: House[] = [
  { id: 'fifth275', gameId: 494, address: '275 Fifth Avenue', x: -4.44, z0: -556.32, z1: -549.08, h: 16.9, shell: 18.3, ring: [26.08, -556.33, 26.11, -549.1, -4.42, -549.07, -4.31, -556.3], seed: 275, wall: [1.0, 1.12, 0.98], far: [0.27, 0.19, 0.115], from: 7.7, sills: [8.6, 11.5, 14.3], wh: 1.55, ww: 1.0, at: [0.19, 0.51, 0.83], frame: WOOD, surround: true, cornice: 'none',
    low: (h, len, k, L) => { // one wide window upstairs, the board, the shop
      k.col = h.wall; k.grime = 0.9; k.wall(BRICK, 0, len, 6.95, h.from); k.wall(BRICK, 0, 0.55, -0.8, 6.95); k.wall(BRICK, len - 0.55, len, -0.8, 6.95); k.col = null; const xs = [0.55, 0.55 + (len - 1.1) * 0.33, 0.55 + (len - 1.1) * 0.67, len - 0.55], d = L === 2 ? 0.01 : -0.15; for (let i = 0; i < 3; i++) pane(xs[i], xs[i + 1], 4.95, 6.95, d, 0.3);
      paint(METAL, 1.1); if (L < 2) { for (const x of xs) k.box('roofkit', x - 0.06, x + 0.06, 4.95, 6.95, d, d + 0.17, ['back', 'top', 'bottom']); k.box('roofkit', 0.55, len - 0.55, 6.86, 7.02, d, 0.05, ['back']); } paint([0.16, 0.05, 0.035], 1); k.box(P(), 0.3, len - 0.3, 3.55, 4.95, L === 2 ? 0 : -0.15, 0.13, ['back'], 1, 0.75);
      shop(0.55, len - 0.55, 3.55, len - 1.3, 5, [0.3, 0.28, 0.25], [0.45, 0.43, 0.38]); pool(0.55, len - 0.55); if (L < 2) { paint([0.62, 0.58, 0.48], 1); letters(k, 'roofkit', 'TEXTILES', len / 2, 3.95, 0.135, 0.56, 0.03, 2, 0.16); } } },
  { id: 'fifth273', gameId: 4080, address: '273 Fifth Avenue', x: -4.86, z0: -549.08, z1: -541.48, h: 18.3, shell: 22.2, ring: [-4.82, -541.46, -4.85, -549.07, 26.11, -549.1, 26.14, -541.49], seed: 273, brick: 'brick_paint', wall: [4.4, 4.0, 4.7], far: [0.5, 0.5, 0.48], from: 10.35, sills: [11.0, 14.1], wh: 1.85, ww: 1.05, at: [0.18, 0.5, 0.82], frame: [0.07, 0.08, 0.08], cornice: 'metal',
    low: (_h, len, k, L) => { // a tall dark metal front over a dark shop
      const d = L === 2 ? 0.01 : -0.18, xs = [0.35, len / 3 + 0.06, (len * 2) / 3 - 0.06, len - 0.35], y0 = 6.1, y1 = 9.6, tr = 8.75; paint(METAL, 1); k.wall(P(), 0, len, 4.15, y0); for (const [a, b] of [[0, 0.35], [len - 0.35, len]]) k.wall(P(), a, b, y0, y1); k.wall(P(), 0, len, y1, 10.35); for (const [a, b] of [[0, 0.3], [len - 0.3, len]]) k.wall(P(), a, b, -0.8, 4.15);
      for (let i = 0; i < 3; i++) { pane(xs[i], xs[i + 1], y0, tr, d, 0.35); pane(xs[i], xs[i + 1], tr, y1, d, 0.1); } if (L < 2) { paint(METAL, 1.3); k.box('roofkit', 0, len, 10.05, 10.4, 0, 0.32, ['back'], 1.2, 0.6); k.box('roofkit', 0, len, y0 - 0.12, y0, d, 0.1, ['back']); k.box('roofkit', 0.35, len - 0.35, tr - 0.06, tr + 0.06, d, d + 0.14, ['back', 'left', 'right']); k.box('roofkit', 0.35, len - 0.35, y1 - 0.04, y1 + 0.04, d, 0.02, ['back', 'left', 'right']); for (const x of xs) k.box('roofkit', x - 0.08, x + 0.08, y0, y1, d, d + 0.19, ['back', 'top', 'bottom']); k.box('roofkit', 0.6, len - 0.6, 4.6, 5.6, 0, 0.05, ['back'], 1.1, 0.8); }
      shop(0.3, len - 0.3, 3.2, len / 2, 14, METAL, METAL); paint([0.55, 0.52, 0.42], 0.95); k.box(P(), 0.3, len - 0.3, 3.2, 4.15, L === 2 ? 0 : -0.18, 0.1, ['back'], 1, 0.8); pool(0.4, len - 0.4); if (L < 2) { paint([0.52, 0.36, 0.05], 1); k.box('roofkit', len / 2 - 2.05, len / 2 + 2.05, 3.12, 4.23, 0.1, 0.2, ['back']); paint([0.3, 0.03, 0.02], 1); letters(k, 'roofkit', 'CAMERAS', len / 2, 3.46, 0.205, 0.46, 0.03, 2, 0.14); } } },
  { id: 'fifth271', gameId: 2066, address: '271 Fifth Avenue', x: -4.86, z0: -541.48, z1: -532.96, h: 18.4, shell: 18.4, ring: [26.13, -541.48, 26.17, -532.96, -0.22, -532.94, -4.8, -532.94, -4.82, -538.17, -4.83, -541.46], seed: 271, brick: 'brick_paint', wall: [1.5, 1.35, 1.55], far: [0.15, 0.15, 0.135], from: 7.85, sills: [8.5, 11.8, 15.0], wh: 1.95, ww: 1.1, at: [0.17, 0.5, 0.83], frame: [0.3, 0.3, 0.27], cornice: 'metal',
    low: (_h, len, k, L) => { // two stories refaced in smooth pale stone: a window upstairs, a shop and the stair door below
      const c: V3 = [0.95, 0.9, 0.78]; k.col = c; k.grime = 0.95; const d = L === 2 ? 0.01 : -0.2, up = { s0: 1.0, s1: 3.9, y0: 5.0, y1: 6.8, arch: false }; k.wall(LIME, 0, 0.7, -0.8, 3.3); k.wall(LIME, len - 0.6, len, -0.8, 3.3); k.wall(LIME, len - 2.1, len - 1.85, -0.8, 3.3); if (L === 2) k.wall(LIME, 0, len, 3.3, 7.85); else { k.col = null; const t = tools!; k.col = c; t.wallWithHoles(k, LIME, 0, len, 3.3, 7.85, [up]); k.grime = 0.55; k.poly(LIME, [[1.0, 5, 0], [1.0, 5, d], [1.0, 6.8, d], [1.0, 6.8, 0]], [1, 0, 0]); k.poly(LIME, [[3.9, 5, d], [3.9, 5, 0], [3.9, 6.8, 0], [3.9, 6.8, d]], [-1, 0, 0]); k.poly(LIME, [[1.0, 6.8, 0], [1.0, 6.8, d], [3.9, 6.8, d], [3.9, 6.8, 0]], [0, -1, 0]); k.poly(LIME, [[1.0, 5, d], [1.0, 5, 0], [3.9, 5, 0], [3.9, 5, d]], [0, 1, 0]); }
      k.col = null; for (const [a, b] of [[1.0, 2.45], [2.45, 3.9]]) pane(a, b, 5, 6.8, d + (L === 2 ? 0 : 0.02), 0.3); paint(METAL, 1); if (L < 2) { for (const x of [1.03, 2.45, 3.87]) k.box('roofkit', x - 0.035, x + 0.035, 5, 6.8, d + 0.02, d + 0.09, ['back', 'top', 'bottom']); k.box('roofkit', -0.01, len + 0.01, 7.72, 8.0, 0, 0.26, ['back'], 1.2, 0.7); }
      shop(0.7, len - 2.1, 3.0, 3.6, 1, [0.12, 0.12, 0.115], ALU); shop(len - 1.85, len - 0.6, 3.0, len - 1.22, 0, [0.12, 0.12, 0.115], ALU); k.col = c; k.grime = 0.85; k.wall(LIME, 0.7, len - 2.1, 3.0, 3.35, 0.005); k.wall(LIME, len - 1.85, len - 0.6, 3.0, 3.35, 0.005); k.col = null; pool(0.7, len - 2.1); if (L < 2) { paint([0.07, 0.06, 0.06], 1); letters(k, 'roofkit', 'ORIENTAL RUGS', 3.6, 3.62, 0.004, 0.46, 0.05, 2, 0.14); awning(0.65, len - 2.05, 3.05, 1.1, [0.13, 0.03, 0.035], [0.13, 0.03, 0.035]); } } },
];
let tools: FacadeTools | null = null;

export const FIFTH271: BuildingSpec[] = HOUSES.map((h) => ({
  id: h.id, name: h.address, address: h.address, gameId: h.gameId, bbox: [h.x - 0.05, E, h.z0, h.z1], collapse: 'faces', floors: [{ kind: 'single', h: h.h }], cornice: { h: 0, proj: 0 }, roofH: h.shell, reveal: 0.2, ownSigns: true, cut: { ring: h.ring, h: h.shell },
  seat: [[h.x, h.z0], [h.x, h.z1], [E, h.z0], [E, h.z1]], faces: [{ a: [h.x, h.z0], b: [h.x, h.z1], kind: 'street' }], ownFar: true,
  build: (k: Kit, oy: number, lod: Lod, t: FacadeTools, part?: 'distant' | 'flood') => {
    const L: Lod = part ? 2 : lod; begin(k, t, L, oy, h.seed); tools = t; const a: P2 = [h.x, h.z0], b: P2 = [h.x, h.z1];
    if (part) { const W = farOnly(k, h.far), l = face(a, b), low = h.from; k.col = h.id === 'fifth271' ? [0.4, 0.37, 0.3] : h.id === 'fifth273' ? METAL : h.far; k.wall('paint', 0, l, -0.8, 0.6); W.windows(0, l, 0.6, low, 2, 1, true); k.col = h.far; W.windows(0, l, low, h.h, h.sills.length, 3, false); k.col = [0.24, 0.17, 0.12]; for (const [p, q] of [[[h.x, h.z1], [E, h.z1]], [[E, h.z0], [h.x, h.z0]], [[E, h.z1], [E, h.z0]]] as [P2, P2][]) { const m = face(p, q); k.wall('paint', 0, m, 0, h.h); } k.col = null; return; }
    const len = face(a, b); h.low(h, len, k, L); face(a, b); windows(h, len, k, t, L);
    for (const [p, q] of [[[h.x, h.z1], [E, h.z1]], [[E, h.z0], [h.x, h.z0]], [[E, h.z1], [E, h.z0]]] as [P2, P2][]) { const m = face(p, q); paint([0.75, 0.78, 0.8], 0.85); k.wall(BRICK, 0, m, -0.8, h.h); if (L < 2) { paint([0.3, 0.27, 0.22], 0.9); k.box('roofkit', 0, m, h.h - 0.02, h.h + 0.1, -0.3, 0.04, []); } }
    k.resetState(0.8); const roof = (x0: number, x1: number, z0: number, z1: number, y: number) => k.worldPoly('roof', [[x0, oy + y, z0], [x0, oy + y, z1], [x1, oy + y, z1], [x1, oy + y, z0]], [0, 1, 0]); roof(h.x, E, h.z0, h.z1, h.h - 0.5);
    const hx = 9 + (h.seed % 5), z0 = h.z0 + 2, z1 = h.z1 - 2.4; for (const [p, q] of [[[hx + 3.5, z0], [hx, z0]], [[hx, z0], [hx, z1]], [[hx, z1], [hx + 3.5, z1]], [[hx + 3.5, z1], [hx + 3.5, z0]]] as [P2, P2][]) { const m = face(p, q); paint([0.75, 0.78, 0.8], 0.85); k.wall(BRICK, 0, m, h.h - 0.6, h.h + 2.2); } k.resetState(0.8); roof(hx, hx + 3.5, z0, z1, h.h + 2.2); k.resetState();
  },
  proxy: (k: Kit, oy: number, t: FacadeTools) => { k.resetState(); const { fr, L: l } = t.frameFor([h.x, h.z0], [h.x, h.z1], oy); k.f = fr; k.box('shadow', 0, l, -0.8, h.h, -(E - h.x), -0.22, ['bottom']); if (h.cornice === 'metal') k.box('shadow', 0, l, h.h - 0.32, h.h, -0.3, 0.5, []); },
}));
