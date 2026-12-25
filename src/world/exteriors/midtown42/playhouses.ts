/**
 * Past the player's line, north of W 45th Street, as seen from Times Square (docs/research/buildings/1017.json, west branch; outlines of 1974 in
 * src/shared/chunkFormat.ts, RESHAPED; what stands here now came after 1982). Broadway from W 45th to W 46th: the shut Astor and the Victoria behind one
 * billboard as long as the block, small shop signs under it, a marquee at the W 46th end (signs: square.ts, sq_long). On the side streets the Bijou and the
 * Morosco, brick with three very tall windows each, the Folies Bergere building with its wall of glazed diamonds, a pale apartment house, and the
 * Piccadilly's tower of about 26 storeys, of which no picture was found: its brick and windows are a guess.
 */
import type { BuildingSpec, FacadeTools } from '../facade';
import type { Kit, MatKey } from '../kit';
import { begin, paint, rnd, storey, type Group } from '../herald/mercys';
import { tower } from '../herald/west';
import { even, runs } from './deuce';
import { cornice, single } from './eighth';
import { ink } from './lettering';
import { marquee, TUBE, type Lod, type P2, type V3 } from './theater';

const R: MatKey = 'roofkit', G = 4.6, DARK: V3 = [0.03, 0.03, 0.035];
const S45 = -1803.4, MID = -1833.8, N46 = -1862.9;
type Draw = (k: Kit, t: FacadeTools, len: number, lod: Lod, face: number) => void;
interface House { id: string; gameId: number; name: string; address: string; h: number; ring: P2[]; faces: number[]; m: MatKey; tint: BuildingSpec['tint']; draw: Draw }
const doors = (k: Kit, a: number, b: number, n: number) => { paint([0.03, 0.03, 0.03], 1); k.wall(R, a, b, 0, 3.2, 0.02); const w = (b - a) / n; for (let i = 0; i < n; i++) { paint([0.35, 0.24, 0.1], 0.9); k.wall('globe', a + i * w + 0.12, a + (i + 1) * w - 0.12, 0.3, 2.9, 0.04); } };
/** a brick playhouse front: a pale stone foot with its doors, three windows as tall as the wall allows, a pedimented poster frame and a small window at each side */
const playhouse = (deep: boolean, name: string): Draw => (k, _t, len, lod) => { const M: MatKey = 'brick', H = 14, c = len / 2, LS: MatKey = 'limestone_smooth';
  paint(null, 0.85); k.wall(LS, 0, len, -1.2, G, 0); doors(k, c - 6, c + 6, 6); const g: Group[] = [-4.2, 0, 4.2].map((d) => ({ c: c + d, w: 2.6, n: 2, y0: G + 0.7, y1: 11.2 })), side: Group[] = [2.6, len - 2.6].map((s) => ({ c: s, w: 1.1, n: 1, y0: 8.9, y1: 10.6 }));
  paint(null, 0.92); storey(M, len, G, H - 1.4, [...side.slice(0, 1), ...g, ...side.slice(1)], 0.3, { lit: 0.4, blinds: 0.1, sill: LS }); paint([0.78, 0.74, 0.66], 1); k.box(LS, 0, len, G - 0.25, G + 0.1, 0, 0.16, ['back'], 1, 0.8);
  if (lod < 2) { for (const s of [2.6, len - 2.6]) { paint([0.75, 0.71, 0.62], 1); k.box(R, s - 1, s + 1, 5.2, 7.7, 0, 0.12, ['back'], 1, 0.8); k.poly(R, [[s - 1.15, 7.7, 0.14], [s + 1.15, 7.7, 0.14], [s, 8.3, 0.14]], [0, 0, 1]); paint([0.1, 0.04, 0.04], 1); k.wall(R, s - 0.82, s + 0.82, 5.38, 7.55, 0.13); } if (deep) { paint([0.2, 0.11, 0.08], 1); for (const [a, b] of [[4.2, c - 6.2], [c + 6.2, len - 4.2]] as P2[]) for (let x = a; x < b - 0.8; x += 0.9) for (let y = 5.6; y < 11.6; y += 0.9) k.poly(R, [[x + 0.42, y, 0.006], [x + 0.84, y + 0.42, 0.006], [x + 0.42, y + 0.84, 0.006], [x, y + 0.42, 0.006]], [0, 0, 1]); } }
  if (deep) { cornice(k, len, H - 0.7, 1.1, [0.42, 0.39, 0.33], lod); paint(null, 0.9); k.wall(M, 0, len, H - 0.7, H, 0); k.box(M, len * 0.3, len * 0.7, H, H + 0.9, -0.3, 0, ['back'], 1, 0.9); } else { paint(null, 0.9); k.wall(M, 0, len, H - 1.4, H); paint([0.7, 0.66, 0.58], 1); k.box(LS, -0.02, len + 0.02, H - 0.25, H, -0.3, 0.1, ['back'], 1, 0.8); }
  marquee(k, { s0: c - 6.4, s1: c + 6.4, out: 3, nose: 12.8, y: 3.5, board: deep ? 1.1 : 0.7, lines: deep ? ['A PLAY IN TWO ACTS'] : [], name, tube: TUBE.white, enamel: DARK, trim: [0.42, 0.38, 0.28], bright: 1.4 }, lod, _t); };
/** no windows: glazed tiles set as diamonds, old ivory, turquoise and gold, under a very deep cornice; three hoods of glass over the doors */
const folies: Draw = (k, _t, len, lod) => { const H = 18; paint([0.44, 0.41, 0.33], 0.9); k.wall(R, 0, len, -1.2, H - 2.4, 0); doors(k, 4, len - 4, 9); const w = 1.5, n = Math.round((len - 2) / w), u = (len - 2) / n; const C: V3[] = [[0.5, 0.47, 0.38], [0.08, 0.3, 0.29], [0.4, 0.27, 0.07], [0.46, 0.43, 0.35]];
  if (lod < 2) for (let i = 0; i < n; i++) for (let j = 0; j < 9; j++) { const x = 1 + (i + 0.5 * (j % 2 ? 1 : 0) + 0.5) * u, y = 5.4 + j * 1.15; if (x + u / 2 > len - 1) continue; const q = (i * 2 + j * 3) % 4, v = 0.85 + rnd() * 0.25; paint(C[q].map((a) => a * v) as V3, 1); k.poly('terracotta_buff', [[x, y - 1.05, 0.01], [x + u * 0.47, y, 0.01], [x, y + 1.05, 0.01], [x - u * 0.47, y, 0.01]], [0, 0, 1]); }
  else { paint([0.3, 0.33, 0.27], 1); k.wall(R, 1, len - 1, 5, H - 2.6, 0.01); } for (const s of [0.45, len - 0.45]) { paint([0.42, 0.36, 0.2], 1); k.cyl(R, s, 0.12, 0, H - 2.4, 0.3, 0.3, lod === 2 ? 5 : 9); }
  paint([0.46, 0.42, 0.33], 1); k.box(R, -0.05, len + 0.05, H - 2.4, H - 1.5, -0.3, 0.5, ['back'], 1, 0.6); k.box(R, -0.1, len + 0.1, H - 1.5, H - 0.8, -0.3, 1.5, ['back'], 1, 0.5); if (lod < 2) for (const s of even(0, len, 20)) { paint([0.4, 0.3, 0.14], 1); k.box(R, s - 0.22, s + 0.22, H - 2.2, H - 1.5, 0.5, 1.2, ['back', 'top'], 1, 0.6); } paint([0.44, 0.4, 0.32], 1); k.wall(R, 0, len, H - 0.8, H, 0);
  paint([0.1, 0.11, 0.1], 1); k.box(R, 2, len - 2, 3.7, 3.95, 0, 3, ['back'], 1, 0.7); if (lod < 2) for (const s of [len * 0.25, len * 0.5, len * 0.75]) { paint([0.3, 0.36, 0.34], 1); k.poly(R, Array.from({ length: 9 }, (_, j): V3 => [s + 1.5 * Math.cos((j / 8) * Math.PI), 3.95 + 1.1 * Math.sin((j / 8) * Math.PI), 3]), [0, 0, 1]); } };
const flats: Draw = (k, _t, len, lod) => { const M: MatKey = 'brick_paint', H = 17; paint([0.08, 0.05, 0.04], 1); k.wall(R, 0, len, -1.2, G, 0); if (lod < 2) for (const s of even(0.6, len - 0.6, 14)) { paint([0.28, 0.2, 0.1], 0.9); k.wall('globe', s - 0.9, s + 0.9, 1, 3.6, 0.02); } for (let f = 0; f < 4; f++) { const y = G + f * 2.9; paint(null, 0.9); storey(M, len, y, y + 2.9, even(1, len - 1, 10).map((c): Group => ({ c, w: 1.1, n: 1, y0: y + 0.7, y1: y + 2.4 })), 0.2, { lit: 0.35, blinds: 0.6, sill: 'stone' }); } paint(null, 0.9); k.wall(M, 0, len, G + 11.6, H - 0.88); cornice(k, len, H, 0.7, [0.07, 0.06, 0.05], lod); };
/** the shut houses behind the billboard: a dark wall with shops under it; on W 45th and W 46th plain painted brick */
const shut: Draw = (k, t, len, lod, face) => { if (face === 1) { const e = Array.from({ length: 7 }, (_, i) => 0.35 + ((len - 0.7) * i) / 6); t.shopFloor(k, len, e, G, 'brick_paint', e.slice(1).map((b, i) => ({ unit: null, door: { s: (e[i] + b) / 2, w: 0.95, h: 2.25 }, kindId: [15, 14, 8, 5, 13, 2][i] })), false, 0.4, 0, null); k.resetState(); paint(null, 0.8); k.wall('brick_paint', 0, 0.13, -1.2, G); k.wall('brick_paint', len - 0.13, len, -1.2, G); paint([0.05, 0.05, 0.055], 1); k.wall(R, 0, len, G, 22, 0); }
  else { const M: MatKey = 'brick_paint'; paint(null, 0.8); k.wall(M, 0, len, -1.2, 22); if (lod < 2) { runs(k, even(0, len, 6).map((s): P2 => [s - 2, s + 2]), 22, 7, 0.6, lod); paint([0.03, 0.03, 0.03], 1); for (const s of even(2, len - 2, 5)) k.wall(R, s - 0.8, s + 0.8, 0, 2.8, 0.01); } paint([0.3, 0.28, 0.24], 1); k.box(R, -0.02, len + 0.02, 21.7, 22, -0.3, 0.2, ['back'], 1, 0.7);
    if (face === 9 && lod < 2) { // (moved: the policeman's portrait hangs here, timessq/signs.ts) the tap school's board, high on the wall toward the square (narrative wants it kept)
      paint([0.5, 0.46, 0.36], 1); k.box(R, 3, len - 3, 11, 19, 0, 0.3, ['back'], 1, 0.9); ink(k, 'Learn to Tap', len / 2, 15.2, 0.33, 2.6, len - 8, { face: 'show', ink: [0.45, 0.05, 0.03] }, lod, R); ink(k, 'ADULT CLASSES', len / 2, 13.6, 0.33, 0.95, len - 8, { face: 'gothic', ink: [0.05, 0.05, 0.08] }, lod, R); ink(k, 'DOWNSTAIRS HAS ASKED US TO STOP', len / 2, 12, 0.33, 0.95, len - 8, { face: 'gothic', ink: [0.05, 0.05, 0.08] }, lod, R); } } };
// Broadway runs a little west of north here: the block's line from the map's own old outline
const B45: P2 = [-632.9, -1806.2], BM: P2 = [-638.2, MID], B46: P2 = [-643.8, N46];
const HOUSES: House[] = [
  { id: 'astor1537', gameId: 920113, name: 'The Astor, shut', address: '1537 Broadway', h: 22, ring: [[-660, S45], [-633, S45], B45, BM, [-660, MID]], faces: [0, 2], m: 'brick_paint', tint: { brick_paint: [2.4, 1.9, 1.8] }, draw: (k, t, len, lod, i) => shut(k, t, len, lod, i ? 1 : 0) },
  { id: 'victoria1547', gameId: 920114, name: 'The Little Encore', address: '1547 Broadway', h: 22, ring: [[-660, MID], BM, B46, [-675, N46], [-675, MID]], faces: [1, 2], m: 'brick_paint', tint: { brick_paint: [2.6, 2.1, 2.0] }, draw: (k, t, len, lod, i) => shut(k, t, len, lod, i ? 2 : 1) },
  { id: 'playhouse209', gameId: 920115, name: 'Playhouse, 209 West 45th Street', address: '209-215 West 45th Street', h: 14, ring: [[-687, S45], [-660, S45], [-660, MID], [-687, MID]], faces: [0], m: 'brick', tint: { brick: [0.8, 0.86, 0.86], limestone_smooth: [0.84, 0.81, 0.74] }, draw: playhouse(false, 'STAGE') },
  { id: 'playhouse217', gameId: 920116, name: 'Playhouse, 217 West 45th Street', address: '217-225 West 45th Street', h: 14, ring: [[-721, S45], [-687, S45], [-687, MID], [-721, MID]], faces: [0], m: 'brick', tint: { brick: [0.9, 0.98, 0.95], limestone_smooth: [0.86, 0.83, 0.76] }, draw: playhouse(true, 'THEATER') },
  { id: 'folies210', gameId: 920117, name: 'Theater, 210 West 46th Street', address: '210 West 46th Street', h: 18, ring: [[-705, MID], [-675, MID], [-675, N46], [-705, N46]], faces: [2], m: 'brick', tint: { brick: [0.7, 0.74, 0.74] }, draw: folies },
  { id: 'flats214', gameId: 920118, name: '214-224 West 46th Street', address: '214-224 West 46th Street', h: 17, ring: [[-739, MID], [-705, MID], [-705, N46], [-739, N46]], faces: [2], m: 'brick_paint', tint: { brick_paint: [4.2, 3.6, 3.7] }, draw: flats },
];
const build = (q: House): BuildingSpec => { const n = q.ring.length, F = q.faces.map((i): [P2, P2] => [q.ring[i], q.ring[(i + 1) % n]]), xs = q.ring.map((p) => p[0]), zs = q.ring.map((p) => p[1]);
  return { ...single(q.id, q.name, q.address, q.gameId, q.h, [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)], F.flat(), q.tint), faces: F.map(([a, b]) => ({ a, b, kind: 'street' as const })), // (roof and bare walls: the map's shell)
    build: (k, oy, lod, t) => F.forEach(([a, b], i) => { begin(k, lod, t, q.gameId % 9999 + i * 31); const { fr, L } = t.frameFor(a, b, oy); k.f = fr; q.draw(k, t, L, lod, i); k.resetState(); }),
    proxy: (k, oy, t) => { q.ring.forEach((p, i) => { const { fr, L } = t.frameFor(p, q.ring[(i + 1) % n], oy); k.f = fr; k.wall('shadow', 0, L, -1, q.h, -0.1); }); } }; };
const PIC: P2[] = [[-762, S45], [-721, S45], [-721, MID], [-762, MID]];
const piccadilly = tower({ id: 'piccadilly', name: 'Hotel on W 45th Street', address: '227 West 45th Street', parts: [[920119, 58, PIC], [0, 72, [[-757, -1808], [-726, -1808], [-726, MID], [-757, MID]]], [0, 82, [[-751, -1812], [-732, -1812], [-732, MID], [-751, MID]]]], gameId: 920119, storey: 3.1, bay: 2.9, wall: 'brick', tint: [0.95, 1.25, 1.25], seed: 227, crown: 0.7, blank: 'brick',
  fronts: [[-762, S45, -721, S45, [[8, 0.95, 21], [20.5, 1.8, 13], [33, 0.95, 12]]]] });
const list = [...HOUSES.map(build), ...piccadilly];
export const PLAYHOUSES: Record<string, BuildingSpec> = Object.fromEntries(list.map((q) => [q.id, q]));
export const PLAYHOUSE_GROUPS: Record<string, string[]> = { ...Object.fromEntries(HOUSES.map((q) => [q.id, [q.id]])), piccadilly: piccadilly.map((q) => q.id) };
