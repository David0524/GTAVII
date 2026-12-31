/** What building research 1 found missing on four fronts of Broadway (COMPARED_LEAD.md, tax photographs of the 1980s, confidence C unless said):
 *   1162 Broadway (4077): a low front of 1939-40, two storeys, 9.4 m, painted concrete: glazed shops, a dark arched canopy, a white board, dark windows between light posts, a sign on the roof edge (B).
 *   1263 (954): a light balustrade on top and boards between its floors; 1212-1216 (4356): stepped caps on its piers; 1271 (1215): an open steel sign frame on the roof. */
import type { BuildingSpec, FacadeTools, FaceSpec } from '../facade';
import type { Kit } from '../kit';
import { roofOf, shadowOf, withFar, type Lod, type P2, type V3 } from './roofs';
import { drawSign, line, lowBays } from './signs';
import { blade } from './walk';

const none = { floors: [{ kind: 'single' as const, h: 0.1 }], cornice: { h: 0, proj: 0 }, reveal: 0, faces: [] as FaceSpec[], blades: [] as number[], collapse: 'faces' as const };
const boxOf = (p: P2[]): BuildingSpec['bbox'] => [Math.min(...p.map((v) => v[0])), Math.max(...p.map((v) => v[0])), Math.min(...p.map((v) => v[1])), Math.max(...p.map((v) => v[1]))];
// ---------------------------------------------------------------- 1162 Broadway
export const LOW1162 = 4077, LOW_H = 9.4;
const A: P2 = [-127.5, -383.67], B: P2 = [-124.61, -376.33], C: P2 = [-95.62, -376.32], D: P2 = [-95.65, -383.66], RING = [A, B, C, D], SHOP = 4.3, POST: V3 = [0.42, 0.4, 0.36], DARK: V3 = [0.045, 0.047, 0.05];
const low: BuildingSpec = { ...none, id: 'tl_1162', name: '1162 Broadway', address: '1162 Broadway', gameId: LOW1162, bbox: boxOf(RING), seat: RING, crown: 'parapet', heads: 'brick', use: 'office', phase: 1, reveal: 0.18, roofH: LOW_H, ownBoards: true, tint: { limestone_smooth: [0.86, 0.85, 0.82], paint: [0.06, 0.06, 0.06], brick_paint: [1.7, 1.5, 1.4], shopfront: [0.4, 0.36, 0.4] },
  floors: [{ kind: 'shop', h: SHOP, mat: 'limestone_smooth' }, { kind: 'triple', h: 3.9, mat: 'limestone_smooth', trim: 'paint', w: 1.0, sill: 1.05, head: 3.25, surround: false }], cornice: { h: +(LOW_H - SHOP - 3.9).toFixed(2), proj: 0.05, frieze: 'limestone_smooth', corbel: 'limestone_smooth', cap: 'limestone_smooth' },
  faces: [{ a: A, b: B, kind: 'street', bay: 3.6, margin: 0.3, shopBay: 3.6 }], lots: [{ a: B, b: C, from: 0 }, { a: C, b: D, from: 0 }, { a: D, b: A, from: 0 }], cut: { ring: [...RING].reverse().flat(), h: 15.2 } };
function lowTop(k: Kit, oy: number, lod: Lod, t: FacadeTools) {
  k.resetState(); roofOf(k, RING, oy + LOW_H - 0.4); const { fr, L } = t.frameFor(A, B, oy); k.f = fr;
  k.col = POST; k.grime = 0.92; for (const c of [0.24, L / 2, L - 0.24]) k.box('limestone_smooth', c - 0.24, c + 0.24, SHOP + 0.95, LOW_H - 0.55, 0, 0.16, ['back'], 1, 0.75);
  k.resetState(); drawSign(k, oy, lod, t, { a: A, b: B, s: L / 2, y: SHOP + 0.02, w: L - 0.4, h: 0.9, lines: ['NOTIONS - TRIMMINGS - BUTTONS'], style: 'board', ground: [0.55, 0.54, 0.5], ink: [0.05, 0.05, 0.055] });
  // the long sign along the roof edge, on short iron legs
  k.f = fr; k.resetState(); k.col = DARK; k.box('roofkit', 0.35, L - 0.35, LOW_H + 0.35, LOW_H + 1.35, -0.5, -0.34, [], 1, 0.8); k.col = [0.55, 0.51, 0.4]; line(k, 'WHOLESALE ONLY', L / 2, LOW_H + 0.56, -0.33, 0.56, L - 1.3, 0.16); k.col = null; if (lod < 2) for (let i = 0; i < 4; i++) k.bar('iron', [0.7 + (i * (L - 1.4)) / 3, LOW_H - 0.1, -0.42], [0.7 + (i * (L - 1.4)) / 3, LOW_H + 0.5, -0.42], 0.06);
  // the arched canopy over the entrance: a half barrel of dark canvas
  { const c = L - 1.9, r = 0.95, n = lod === 2 ? 5 : 10, arc = (d: number): V3[] => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * (1 - i / n); return [c + r * Math.cos(a), 2.55 + r * 0.8 * Math.sin(a), d]; }); k.resetState(); k.col = [0.05, 0.06, 0.05]; k.grime = 0.9; k.strip('paint', arc(1.5), arc(0.1)); k.strip('paint', arc(0.1), arc(1.5)); k.poly('paint', [...arc(1.5)].reverse(), [0, 0, 1]); if (lod < 2) for (const e of [-r, r]) k.bar('iron', [c + e, 2.55, 0.1], [c + e, 2.55, 1.5], 0.04); }
  k.resetState();
}
const lowRoof: BuildingSpec = { ...none, id: 'tl_1162_top', name: '1162 Broadway, roof and signs', address: '1162 Broadway', gameId: LOW1162, bbox: boxOf(RING), seat: RING, tint: low.tint, roofH: LOW_H, ownFar: true, build: withFar(lowTop), proxy: shadowOf(lowTop) };
// ---------------------------------------------------------------- the furriers' synagogue, 228-230 W 29th (162)
export const SHUL = 162; const SH = 9.1, SA: P2 = [-726.28, -499.42], SB: P2 = [-741.58, -499.41], PALE: V3 = [0.42, 0.405, 0.37];
/** a blank modern wall of light stone, a framed panel of bronze lamps in relief, dark doors at its foot (building research 2, 778: C); no name on it */
function shul(k: Kit, oy: number, lod: Lod, t: FacadeTools) {
  const { fr, L } = t.frameFor(SA, SB, oy); k.f = fr; k.resetState(); k.grime = 0.92; k.col = PALE; k.wall('limestone_smooth', 0, L, -1, SH, 0, [0.8, 0.8, 1, 1]); k.box('limestone_smooth', -0.02, L + 0.02, SH, SH + 0.2, -0.4, 0.08, [], 1, 0.6);
  if (lod < 2) { k.col = PALE.map((v) => v * 0.55) as V3; for (let y = 1.3; y < SH; y += 1.3) k.wall('limestone_smooth', 0, L, y, y + 0.018, 0.004); for (let i = 1; i < 10; i++) k.wall('limestone_smooth', (i * L) / 10 - 0.009, (i * L) / 10 + 0.009, 0, SH, 0.004); }
  const box = (a: number, b: number, y0: number, y1: number, d0: number, d1: number, c: V3) => { k.col = c; k.box('paint', a, b, y0, y1, d0, d1, ['back'], 1, 0.7); }, DARK2: V3 = [0.055, 0.045, 0.035], BRONZE: V3 = [0.2, 0.14, 0.06], c = L * 0.36, w = 2.3, y0 = 3.9, y1 = 8.0;
  k.col = [0.24, 0.235, 0.22]; k.wall('limestone_smooth', c - w, c + w, y0, y1, 0.012); for (const [a, b, p, q] of [[c - w - 0.12, c + w + 0.12, y1, y1 + 0.14], [c - w - 0.12, c + w + 0.12, y0 - 0.14, y0], [c - w - 0.12, c - w, y0, y1], [c + w, c + w + 0.12, y0, y1]]) box(a, b, p, q, 0, 0.16, BRONZE);
  // seven arms from one stem, on a foot
  const yt = y1 - 0.75, stem = 0.055; box(c - stem, c + stem, y0 + 0.4, yt, 0.012, 0.1, BRONZE); box(c - 0.45, c + 0.45, y0 + 0.28, y0 + 0.42, 0.012, 0.12, BRONZE);
  for (const r of [0.55, 1.1, 1.65]) { const n = lod === 2 ? 4 : 9, arc = (R: number): V3[] => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * (1 + i / n); return [c + R * Math.cos(a), yt + R * Math.sin(a), 0.08]; }); k.col = BRONZE; k.strip('paint', arc(r + 0.05), arc(r - 0.05)); }
  for (const s of [-1.65, -1.1, -0.55, 0, 0.55, 1.1, 1.65]) box(c + s - 0.1, c + s + 0.1, yt, yt + 0.16, 0.012, 0.14, BRONZE);
  // two pairs of doors under one slab, a step
  const m = L * 0.72; box(m - 2.1, m + 2.1, 2.95, 3.15, 0, 0.9, [0.2, 0.2, 0.195]); k.col = [0.02, 0.018, 0.016]; k.wall('paint', m - 1.95, m + 1.95, 0, 2.95, 0.006); for (const s of [-1.42, -0.5, 0.5, 1.42]) { box(m + s - 0.43, m + s + 0.43, 0.06, 2.4, 0.006, 0.05, DARK2); if (lod < 2) box(m + s + (s < 0 === Math.abs(s) > 1 ? 0.3 : -0.36), m + s + (s < 0 === Math.abs(s) > 1 ? 0.36 : -0.3), 0.95, 1.35, 0.05, 0.11, BRONZE); } k.col = [0.33, 0.32, 0.3]; k.box('stone', m - 2.2, m + 2.2, -0.6, 0.06, 0, 0.45, ['back', 'bottom']); k.resetState();
}
const shulSpec: BuildingSpec = { ...none, id: 'tl_162', name: 'synagogue of the fur trade', address: '228 W 29th St', gameId: SHUL, bbox: boxOf([SA, SB]), seat: [SA, SB], roofH: SH, ownSigns: true, ownFar: true, faces: [{ a: SA, b: [-733.43, -499.42], kind: 'street' }, { a: [-733.43, -499.42], b: SB, kind: 'street' }], build: withFar(shul), proxy: shadowOf(shul) };
export const CAPS_BUILDINGS: BuildingSpec[] = [low, lowRoof, shulSpec];
export const CAPS_GROUPS: Record<string, string[]> = { t_1162: ['tl_1162', 'tl_1162_top'], t_shul: ['tl_162'] };

// ---------------------------------------------------------------- pieces on fronts of the row kit
export const CAPS = new Set([954, 4356, 1215, 1013, 2352]);
export function capPart(id: string, spec: BuildingSpec, i: number, gameId: number): BuildingSpec {
  const f = spec.faces[i], H = spec.roofH, LIGHT: V3 = [0.42, 0.4, 0.35];
  const draw = (k: Kit, oy: number, lod: Lod, t: FacadeTools) => { const { fr, L } = t.frameFor(f.a, f.b, oy); k.f = fr; k.resetState();
    if (gameId === 954) { if (lod === 2) { lowBays(k, t, oy, f, spec.floors[0].h); k.f = fr; } k.col = LIGHT; k.grime = 0.92; k.box('limestone_smooth', -0.02, L + 0.02, H, H + 0.16, -0.3, 0.12, [], 1, 0.6); k.box('limestone_smooth', -0.02, L + 0.02, H + 0.84, H + 1.0, -0.26, 0.1, [], 1, 0.6); const n = Math.round(L / 0.3); if (lod === 2) k.wall('limestone_smooth', 0, L, H + 0.16, H + 0.84, -0.08, [0.55, 0.55, 0.55, 0.55]);
      else for (let j = 0; j <= n; j++) { const s = (L * j) / n, p = j % 8 === 0 ? 0.16 : 0.065; k.box('limestone_smooth', Math.max(0, s - p), Math.min(L, s + p), H + 0.16, H + 0.84, -0.08 - p, -0.08 + p, ['top', 'bottom']); }
      let y = 0; spec.floors.forEach((q, j) => { y += q.h; if (!j || j >= spec.floors.length - 1) return; const W = [['BELTS - BUCKLES', [0.05, 0.075, 0.13], [0.56, 0.53, 0.45]], ['SCARVES', [0.5, 0.47, 0.38], [0.24, 0.04, 0.03]]] as [string, V3, V3][], [w, g, n2] = W[(j + i) % 2]; drawSign(k, oy, lod, t, { a: f.a, b: f.b, s: L / 2, y: y - 0.42, w: L - 0.9, h: 0.72, lines: [w], style: 'board', ground: g, ink: n2 }); k.f = fr; k.resetState(); }); }
    if (gameId === 4356) { const n = i ? Math.max(1, Math.round(L / 4.2)) : 10; for (let j = 0; j <= n; j++) { const s = Math.min(L - 0.3, Math.max(0.3, (L * j) / n)); k.col = [0.36, 0.3, 0.22]; k.grime = 0.92; k.box('terracotta_buff', s - 0.3, s + 0.3, H - 0.8, H + 0.5, -0.34, 0.16, ['bottom'], 1, 0.7); k.box('terracotta_buff', s - 0.2, s + 0.2, H + 0.5, H + 0.8, -0.24, 0.1, ['bottom'], 1, 0.7); if (lod < 2) k.box('terracotta_buff', s - 0.1, s + 0.1, H + 0.8, H + 1.02, -0.14, 0.04, ['bottom'], 1, 0.7); } }
    if (gameId === 2352 && L > 6) { // 138-142 W 32nd in 1976: a pub's square sign framed with bulbs, a Chinese restaurant's upright one, its curved red and white canopy; the names are narrative's
      drawSign(k, oy, lod, t, { a: f.a, b: f.b, s: 1.75, y: 4.35, w: 3, h: 1.7, lines: ['ONE FOR', 'THE LOCAL', 'TWO FOR THE EXPRESS'], style: 'board', ground: [0.58, 0.57, 0.53], ink: [0.04, 0.04, 0.045], out: 0.34 }); k.f = fr; k.resetState(); if (lod < 2) for (let q = 0; q < 26; q++) { const u = q < 9 ? [0.3 + (q / 8) * 2.9, 6.12] : q < 18 ? [0.3 + ((q - 9) / 8) * 2.9, 4.28] : q < 22 ? [0.18, 4.6 + (q - 18) * 0.42] : [3.32, 4.6 + (q - 22) * 0.42]; k.col = [1, 0.74, 0.42]; k.box('globe', u[0] - 0.04, u[0] + 0.04, u[1] - 0.04, u[1] + 0.04, 0.34, 0.42, ['back']); }
      drawSign(k, oy, lod, t, { a: f.a, b: f.b, s: 6.4, y: 4.3, w: 5.2, h: 0.95, lines: ['PHOENIX ON TRACK TWO', 'LUNCH 1.45 - OUT IN TEN MINUTES'], style: 'board', ground: [0.3, 0.035, 0.028], ink: [0.58, 0.54, 0.42], out: 0.3 });
      blade(k, t, oy, lod, f.a, f.b, 4.15, 4.6, 13.2, 'RESTAURANT', [0.27, 0.035, 0.03], [0.6, 0.58, 0.52], 1.15);
      k.f = fr; k.resetState(); const n = lod === 2 ? 4 : 9, c = 6.16, W2 = 1.35, arc = (d: number): V3[] => Array.from({ length: n + 1 }, (_, q) => { const a = Math.PI * (1 - q / n); return [c + W2 * Math.cos(a), 2.6 + 0.75 * Math.sin(a), d]; }); for (let q = 0; q < 6; q++) { k.col = q % 2 ? [0.5, 0.48, 0.42] : [0.3, 0.035, 0.028]; const p = arc(0.1 + (q * 1.5) / 6), u = arc(0.1 + ((q + 1) * 1.5) / 6); k.strip('paint', u, p); k.strip('paint', p, u); } k.col = [0.3, 0.035, 0.028]; k.poly('paint', [...arc(1.6)].reverse(), [0, 0, 1]); }
    if (gameId === 1013) { // Fire Patrol No. 3 (779, confidence B): half columns and an entablature round the ground floor, banded stone and lion heads over it
      const h0 = spec.floors[0].h, W: V3 = [0.46, 0.44, 0.4]; k.col = W; k.grime = 0.92; k.box('limestone_smooth', -0.02, L + 0.02, h0 - 0.75, h0 + 0.12, 0, 0.42, ['back'], 1, 0.5); if (lod < 2) k.box('limestone_smooth', -0.1, L + 0.1, h0 + 0.02, h0 + 0.2, 0, 0.56, ['back'], 1, 0.5);
      for (const s of [0.4, 1.35, 3.95, 5.7, L - 0.4]) { k.box('limestone_smooth', s - 0.3, s + 0.3, -0.5, 0.35, 0, 0.4, ['back', 'bottom']); if (lod === 2) k.wall('limestone_smooth', s - 0.22, s + 0.22, 0.35, h0 - 0.75, 0.2); else { k.cyl('limestone_smooth', s, 0.08, 0.35, h0 - 1.0, 0.24, 0.2, 10, [false, false]); k.box('limestone_smooth', s - 0.29, s + 0.29, h0 - 1.0, h0 - 0.75, 0, 0.36, ['back']); } }
      const y1 = h0 + spec.floors[1].h + spec.floors[2].h; k.col = [0.36, 0.34, 0.3]; if (lod < 2) for (let y = h0 + 0.5; y < y1 - 0.1; y += 0.62) for (const [a, b] of [[0, L * 0.25 - 1.05], [L * 0.25 + 1.05, L * 0.75 - 1.05], [L * 0.75 + 1.05, L]]) if (b - a > 0.15) k.box('limestone_smooth', a, b, y, y + 0.22, 0, 0.05, ['back', 'left', 'right']);
      if (lod < 2) for (const s of [0.45, L / 2, L - 0.45]) { k.col = W; k.lathe('limestone_smooth', [s, y1 - 0.35, 0], [0, 0, 1], [[0.3, 0], [0.3, 0.12], [0.2, 0.26], [0.02, 0.3]], 10, [false, false]); } }
    if (gameId === 1215 && i === 0) { const y1 = H + 6.2, d = -1.6, s0 = 3, s1 = L - 3, n = 7, bar = (a: V3, b: V3, w: number) => k.bar('iron', a, b, w); k.grime = 0.8; // the sign itself long gone
      for (let j = 0; j <= n; j++) { const s = s0 + ((s1 - s0) * j) / n; bar([s, H - 0.2, d], [s, y1, d], 0.1); if (lod < 2) { bar([s, H - 0.2, d - 2.4], [s, y1 - 1.6, d], 0.07); if (j < n) bar([s, H + 1.2, d], [s + (s1 - s0) / n, y1, d], 0.045); } } for (const y of lod === 2 ? [H + 1.2, y1] : [H + 1.2, H + 3.7, y1]) bar([s0, y, d], [s1, y, d], 0.09); }
    k.resetState(); };
  return { ...none, id, name: 'caps and boards', address: spec.address, gameId, bbox: boxOf([f.a, f.b]), seat: spec.faces.flatMap((q) => [q.a, q.b]), roofH: H + 1, ownSigns: true, ownFar: true, build: withFar(draw), proxy: shadowOf(draw) };
}
