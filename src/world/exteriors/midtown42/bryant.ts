/**
 * The north side of 42nd Street from Sixth to Fifth, the wall behind Bryant Park: a loft corner on Sixth, the Grace Building (new in 1974: white
 * travertine and dark glass, its front sweeping out to the sidewalk), the old Aeolian Hall, the Salmon Tower, 500 Fifth Avenue; and the glass bank of
 * 1954 at Fifth and 43rd. The stepped towers come from the mass kit on the game's own outlines.
 */
import type { BuildingSpec, FacadeTools, FloorSpec } from '../facade';
import type { Kit, MatKey } from '../kit';
import { letters } from '../props';
import { begin, paint, rnd } from '../herald/mercys';
import { tower } from '../herald/west';
import { AEOLIAN, FIVE_HUNDRED, SALMON, SIXTH_CORNER } from './towerParts';
import { roof, standIn } from './shadows';
import type { Lod, P2, V3 } from './theater';

const LS: MatKey = 'limestone_smooth', R: MatKey = 'roofkit';
/** the storeys over the shops: a tall arched one, then paired windows in carved frames */
const base = (mat: MatKey, arched: number, h: number, n: number): FloorSpec[] => [{ kind: 'arched', h: arched, mat, trim: LS, w: 2.2, sill: 0.5, head: arched - 0.6, courseAbove: 0.4 }, ...Array.from({ length: n }, (_, i): FloorSpec => ({ kind: 'paired', h, mat, trim: LS, w: 1.05, sill: 0.8, head: h - 0.7, ...(i === n - 1 ? { courseAbove: 0.35 } : {}) }))];
const TOWERS = [
  tower({ id: 'fifth500', name: '500 Fifth Avenue', address: '500 Fifth Avenue', parts: FIVE_HUNDRED, gameId: 4624, storey: 3.65, bay: 2.75, wall: LS, tint: [0.8, 0.74, 0.63], seed: 500, deep: true, strips: [0.035, 0.036, 0.04], /* gray spandrels read as unbroken dark strips (landmark report) */ base: base(LS, 5.3, 3.65, 3), fronts: [
    [-100.9, -1564.2, -38.2, -1564.3, [[2.46, 1.6, 13], [27.6, 0.95, 15], [34.4, 1.6, 13], [41.4, 0.95, 2]]], [-38.2, -1564.3, -38.3, -1594.6, [[5.96, 0.95, 4], [15, 0.95, 4]]]] }),
  tower({ id: 'salmon', name: 'Salmon Tower', address: '11 West 42nd Street', parts: SALMON, gameId: 5094, storey: 3.7, bay: 2.95, wall: LS, tint: [0.68, 0.64, 0.56], seed: 11, deep: true, base: base('limestone', 5.5, 3.7, 3), fronts: [
    [-159.9, -1564, -100.9, -1564.2, [[5.07, 0.95, 2], [13.4, 0.95, 11], [19.8, 0.95, 12], [26.3, 0.95, 17], [30.9, 1.6, 13], [35.1, 0.95, 2], [45.6, 0.95, 17], [54, 0.95, 12]]]] }),
  tower({ id: 'aeolian', name: 'Aeolian Building', address: '33 West 42nd Street', parts: AEOLIAN, gameId: 2648, storey: 4.1, bay: 2.9, wall: LS, tint: [0.8, 0.77, 0.7], seed: 33, deep: true, base: base(LS, 6.7, 4.1, 2), fronts: [[-183.7, -1564.8, -160.5, -1564.8, [[4.2, 0.95, 5], [11.6, 1.6, 13], [18.6, 0.95, 12]]]] }),
  tower({ id: 'sixth_corner', name: '1100 Sixth Avenue', address: '1100 Avenue of the Americas', parts: SIXTH_CORNER, gameId: 4240, storey: 4.05, bay: 3.3, wall: 'brick', tint: [0.8, 0.98, 1.1], seed: 1100, deep: true, base: base(LS, 5, 4.05, 1), fronts: [
    [-318.5, -1594.3, -318.4, -1563.9, [[26.6, 0.95, 1], [16.1, 0.95, 10], [11.4, 0.95, 8], [3.8, 0.95, 5]]], [-318.4, -1563.9, -255, -1563.9, [[7, 0.95, 6], [13.9, 0.95, 11], [18.6, 0.95, 7], [29.7, 0.95, 2], [43.4, 1.6, 13], [53.2, 0.95, 14], [60, 0.95, 3]]]] }),
];

// ---------------------------------------------------------------- the Grace Building
const GX0 = -252.5, GX1 = -187.7, GS = -1575.2, GN = -1611.2, GH = 192, SWEEP = 11, CURVE = 70, TRAVERTINE: V3 = [1.3, 1.31, 1.29], SMOKED: V3 = [0.028, 0.025, 0.022];
/** how far the front stands out of the tower's plane at height y: a long sweep down to the sidewalk */
const sweep = (y: number) => (y >= CURVE ? 0 : SWEEP * (1 - y / CURVE) ** 2.1);
function grace(k: Kit, oy: number, lod: Lod, t: FacadeTools) {
  const floors = 48, lobby = 7.5, fh = (GH - 5 - lobby) / floors, ys = [0, lobby, ...Array.from({ length: floors }, (_, i) => lobby + (i + 1) * fh)], low = ys.filter((y) => y < CURVE + fh), top = low[low.length - 1];
  const steps = lod === 2 ? low.filter((_, i) => i % 5 === 0 || i === low.length - 1) : low; if (steps[steps.length - 1] !== top) steps.push(top);
  // a flat piece leaning with the sweep, `in` behind the piers' faces
  const slab = (m: MatKey, s0: number, s1: number, y0: number, y1: number, back: number) => { const a = sweep(y0) - back, b = sweep(y1) - back, l = Math.hypot(a - b, y1 - y0); k.poly(m, [[s0, y0, a], [s1, y0, a], [s1, y1, b], [s0, y1, b]], [0, (a - b) / l, (y1 - y0) / l]); };
  for (const [A, B, front] of [[[GX0, GS], [GX1, GS], true], [[GX1, GN], [GX0, GN], false]] as [P2, P2, boolean][]) {
    begin(k, lod, t, front ? 1114 : 43); const { fr, L } = t.frameFor(A, B, oy); k.f = fr; const n = 21, w = L / n, pw = 0.62, back = lod === 2 ? 0.05 : 0.5, seg = lod === 2 ? 2 : 7;
    paint(TRAVERTINE, 0.7); k.wall(LS, 0, L, -2, 0.05, SWEEP - 0.02); 
    for (let q = 0; q < seg; q++) { const s0 = (q * L) / seg, s1 = ((q + 1) * L) / seg, c = (s0 + s1) / 2; k.rgb = t.glassRGB(true, rnd(), (s1 - s0) / 2, 99, 5); k.uvMap = (s, y) => [s - c, y]; slab('glass', s0, s1, 0, lobby - 1, back + 1.2); k.rgb = null; k.uvMap = null; }
    paint(TRAVERTINE, 0.9); slab(LS, 0, L, lobby - 1, lobby, back); if (lod < 2) { paint(TRAVERTINE, 0.35); k.poly(LS, [[0, lobby - 1, sweep(lobby - 1) - back], [0, lobby - 1, sweep(lobby - 1) - back - 1.3], [L, lobby - 1, sweep(lobby - 1) - back - 1.3], [L, lobby - 1, sweep(lobby - 1) - back]], [0, -1, 0]); }
    for (let f = 0; f < floors; f++) { const y = lobby + f * fh, g = y + fh * 0.27; paint(TRAVERTINE, 0.86 + rnd() * 0.08); slab(LS, 0, L, y, g, back); // each floor: a travertine band, then dark glass, a few rooms lit
      for (let q = 0; q < seg; q++) { const s0 = (q * L) / seg, s1 = ((q + 1) * L) / seg, c = (s0 + s1) / 2; k.rgb = t.glassRGB(rnd() < 0.26, rnd(), (s1 - s0) / 2, rnd() < 0.1 ? 0.5 + rnd() : 99, fh * 0.73); k.uvMap = (s, v) => [s - c, v - g]; slab('glass', s0, s1, g, y + fh, back); k.rgb = null; k.uvMap = null; } }
    // the white piers, sweeping out to the street
    for (let j = 0; j <= n; j++) { const c = Math.min(L - pw / 2, Math.max(pw / 2, j * w)), a = c - pw / 2, b = c + pw / 2; paint(TRAVERTINE, 0.94 + rnd() * 0.06);
      for (let i = 0; i + 1 < steps.length; i++) { const y0 = steps[i], y1 = steps[i + 1], d0 = sweep(y0), d1 = sweep(y1); slab(LS, a, b, y0, y1, 0); if (lod === 2) continue; k.poly(LS, [[a, y0, d0 - back - 1.3], [a, y0, d0], [a, y1, d1], [a, y1, d1 - back - 1.3]], [-1, 0, 0]); k.poly(LS, [[b, y0, d0], [b, y0, d0 - back - 1.3], [b, y1, d1 - back - 1.3], [b, y1, d1]], [1, 0, 0]); }
      k.wall(LS, a, b, top, GH, 0); if (lod < 2) { k.poly(LS, [[a, top, -back], [a, top, 0], [a, GH, 0], [a, GH, -back]], [-1, 0, 0]); k.poly(LS, [[b, top, 0], [b, top, -back], [b, GH, -back], [b, GH, 0]], [1, 0, 0]); } }
    paint(TRAVERTINE, 0.95); k.box(LS, 0, L, GH - 5, GH + 0.6, -back, 0.02, ['back', 'top'], 1, 0.9); if (lod < 2) for (let j = 0; j < 9; j++) { const s = 2 + rnd() * (L - 6); k.rgb = [0.35, 3, rnd()]; k.uvMap = (q, y) => [(q - s) / 3, (GH - y) / 14]; k.wall('streak', s, s + 3, GH - 14, GH, 0.03); k.rgb = null; k.uvMap = null; }
    k.resetState();
  }
  // the ends: blank travertine following the sweep, four columns of glass in the straight part
  for (const [A, B, west] of [[[GX0, GN], [GX0, GS], true], [[GX1, GS], [GX1, GN], false]] as [P2, P2, boolean][]) {
    begin(k, lod, t, west ? 7 : 8); const { fr, L } = t.frameFor(A, B, oy); k.f = fr; paint(TRAVERTINE, 0.9);
    for (let i = 0; i + 1 < steps.length; i++) { const y0 = steps[i], y1 = steps[i + 1], a = sweep(y0), b = sweep(y1); k.poly(LS, [[-a, y0, 0], [L + a, y0, 0], [L + b, y1, 0], [-b, y1, 0]], [0, 0, 1]); }
    k.wall(LS, -SWEEP, L + SWEEP, -2, 0, 0); k.wall(LS, 0, L, top, GH + 0.6, 0); const m = 4, gw = 2.3; if (lod < 2) for (let f = 2; f < floors; f++) { const y = lobby + f * fh; for (let c = 0; c < m; c++) { const s = L * (0.2 + (c * 0.6) / (m - 1)); k.rgb = t.glassRGB(rnd() < 0.2, rnd(), gw / 2, 99, fh * 0.6); k.uvMap = (q, v) => [q - s, v - y - fh * 0.4]; k.wall('glass', s - gw / 2, s + gw / 2, y + fh * 0.4, y + fh, 0.015); k.rgb = null; k.uvMap = null; } }
    else for (let c = 0; c < m; c++) { const s = L * (0.2 + (c * 0.6) / (m - 1)); paint(SMOKED, 1); k.wall(R, s - gw / 2, s + gw / 2, lobby + 2 * fh, GH - 5, 0.04); }
    k.resetState();
  }
  k.rgb = [0.07, 0.07, 0.068]; k.worldPoly(R, [[GX0, oy + GH, GN], [GX0, oy + GH, GS], [GX1, oy + GH, GS], [GX1, oy + GH, GN]], [0, 1, 0]); k.rgb = null; k.resetState();
}
const graceSpec: BuildingSpec = { id: 'grace', name: 'Grace Building', address: '41 West 42nd Street', gameId: 4290, bbox: [GX0 - 0.2, GX1 + 0.2, -1622.3, -1563.6], floors: [{ kind: 'single', h: GH }], cornice: { h: 0, proj: 0 }, roofH: GH, reveal: 0.4, tint: {}, ownSigns: true, seat: [[-220, -1564]],
  faces: [{ a: [GX0, -1564], b: [GX1, -1564], kind: 'street' }, { a: [GX1, -1622], b: [GX0, -1622], kind: 'street' }], build: grace, keepFar: true,
  proxy: (k, oy, t) => { const S = 'shadow' as const, ys = [0, 12, 28, 46, CURVE]; for (const [A, B] of [[[GX0, GS], [GX1, GS]], [[GX1, GN], [GX0, GN]]] as [P2, P2][]) { const { fr, L } = t.frameFor(A, B, oy); k.f = fr; for (let i = 0; i < 4; i++) k.poly(S, [[0, ys[i], sweep(ys[i]) - 0.8], [L, ys[i], sweep(ys[i]) - 0.8], [L, ys[i + 1], sweep(ys[i + 1]) - 0.8], [0, ys[i + 1], sweep(ys[i + 1]) - 0.8]], [0, 0, 1]); k.wall(S, 0, L, CURVE, GH, -0.8); }
    for (const [A, B] of [[[GX0, GN], [GX0, GS]], [[GX1, GS], [GX1, GN]]] as [P2, P2][]) { const { fr, L } = t.frameFor(A, B, oy); k.f = fr; for (let i = 0; i < 4; i++) { const a = sweep(ys[i]) - 0.8, b = sweep(ys[i + 1]) - 0.8; k.poly(S, [[-a, ys[i], -0.3], [L + a, ys[i], -0.3], [L + b, ys[i + 1], -0.3], [-b, ys[i + 1], -0.3]], [0, 0, 1]); } k.wall(S, 0.8, L - 0.8, CURVE, GH, -0.3); }
    roof(k, oy, [[GX0, GS], [GX1, GS], [GX1, GN], [GX0, GN]], GH - 0.1); } };

// ---------------------------------------------------------------- the glass bank at 510 Fifth Avenue (1954)
const BANK: [P2, P2][] = [[[-39, -1595.2], [-39.2, -1625.4]], [[-39.2, -1625.4], [-76.9, -1625.3]]], ALU: V3 = [0.42, 0.43, 0.44], BH = 23.4;
function bank(k: Kit, oy: number, lod: Lod, t: FacadeTools) {
  BANK.forEach(([a, b], i) => { begin(k, lod, t, 510 + i); const { fr, L } = t.frameFor(a, b, oy); k.f = fr; const n = Math.round(L / 2.9), w = L / n, ls = [0.35, 5.6, 11.2, 16.8, BH - 0.9], D = lod === 2 ? 0 : -0.12;
    paint([0.05, 0.05, 0.055], 1); k.wall(R, 0, L, -1.6, 0.35, 0); for (let f = 0; f + 1 < ls.length; f++) { const y0 = ls[f] + 0.35, y1 = ls[f + 1]; paint([0.3, 0.31, 0.32], 0.9); k.wall(R, 0, L, ls[f] - 0.06, y0 + 0.06, D + 0.02); // sheets of glass two storeys' desks tall, lit ceilings behind
      const seg = lod === 2 ? 1 : 3; for (let q = 0; q < seg; q++) { const s0 = (q * L) / seg, s1 = ((q + 1) * L) / seg, c = (s0 + s1) / 2; k.rgb = t.glassRGB(f < 2 || rnd() < 0.3, rnd(), (s1 - s0) / 2, 99, y1 - y0); k.uvMap = (s, y) => [s - c, y - y0]; k.wall('glass', s0, s1, y0, y1, D); k.rgb = null; k.uvMap = null; } }
    paint(ALU, 1); for (let j = 0; j <= n; j++) { const c = Math.min(L - 0.06, Math.max(0.06, j * w)); k.box(R, c - 0.06, c + 0.06, 0.35, BH - 0.9, D, 0.08, ['back', 'top', 'bottom'], 1, 0.9); } if (lod < 2) for (const y of [3.1, 8.6, 14.2]) k.box(R, 0, L, y, y + 0.08, D, 0.04, ['back', 'left', 'right']);
    k.box(R, 0, L, BH - 0.9, BH + 0.1, -0.4, 0.14, ['bottom', 'back'], 1, 0.8); k.wall(R, 0, L, BH - 0.96, BH - 0.4, D + 0.01); if (!i) { const c = L - 9; paint([0.12, 0.12, 0.13], 1); k.box(R, c - 1.9, c + 1.9, 0.3, 3.1, D, 0.02, ['back']); paint(ALU, 1); for (const q of [-1.9, -0.95, 0, 0.95, 1.8]) k.box(R, c + q, c + q + 0.1, 0.05, 3.1, 0.02, 0.09, ['back']); if (lod < 2) { paint([0.1, 0.1, 0.11], 1); letters(k, R, '510', c, 3.4, 0.06, 0.55, 0.03, 2, 0.15); } } k.resetState(); });
}
const bankSpec: BuildingSpec = { id: 'glass_bank', name: '510 Fifth Avenue', address: '510 Fifth Avenue', gameId: 1820, bbox: [-77, -38.9, -1625.5, -1595], collapse: 'faces', floors: [{ kind: 'single', h: BH }], cornice: { h: 0, proj: 0 }, roofH: BH, reveal: 0.1, tint: {}, ownSigns: true, seat: [[-39, -1610]], faces: BANK.map(([a, b]) => ({ a, b, kind: 'street' as const })), build: bank };
bankSpec.proxy = standIn(bankSpec, 0.14);

const list = [...TOWERS.flat(), graceSpec, bankSpec];
export const BRYANT: Record<string, BuildingSpec> = Object.fromEntries(list.map((s) => [s.id, s]));
export const BRYANT_GROUPS: Record<string, string[]> = { ...Object.fromEntries(TOWERS.map((p) => [p[0].id, p.map((s) => s.id)])), grace: ['grace'], glass_bank: ['glass_bank'] };
