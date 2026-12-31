/** Broadway, west side, W 29th to W 30th (367, 365, 366; the sliver 368 goes with them): three houses in place of the map's stack of three footprints under one long front. After building
 *  research 1's reading of the city tax photographs (831.json, OPENING_WALK.md; old lots 14, 64 and 68): forms, storeys and walls from the photographs, heights from the city record, borders good
 *  to about 3 m, so confidence C.
 *   1205-1213, corner of W 29th: 3 storeys, 11 m, smooth tan-yellow brick round a cut-off corner, very wide steel windows of many small panes, stone sill bands, a plain parapet.
 *   1215-1225: 9 storeys, 37.8 m, two storeys of light stone with flat pilasters and dark glass, seven of dark brown-gray brick, windows in threes, a deep dark cornice; bare south wall with a sign.
 *   1227, corner of W 30th: 4 storeys, 12.8 m, dark brick, a plain parapet, an upright PARK sign on the corner.
 *  The outline stays the map's own (the player walks along its walls), with its bend in W 30th that the record doesn't have, until engine takes the outlines over. */
import type { BuildingSpec, FaceSpec, FacadeTools, FloorSpec } from '../facade';
import type { Kit } from '../kit';
import { watertank } from '../props';
import { eyeLevelPart } from './eyeLevel';
import { FRONTS, MAP } from './map';
import { roofOf, shadowOf, withFar, type Lod, type P2, type V3 } from './roofs';
import { dressShops } from './shops';
import { drawSign, type WallSign } from './signs';
import { blade } from './walk';

export const NW29 = new Set([365, 366, 367, 368]);
/** engine's next map has the record's outlines: W 30th's front is straight there */
const NEW = MAP === 950, K: P2 = [-203.74, -518.34], W0: P2 = NEW ? [-246.7, -519] : [-246.74, -519.63], M: P2 = NEW ? [-209, -531.8] : [-209, -532.19], N0: P2 = NEW ? [-227.1, -578.6] : [-226.58, -578.48], N1: P2 = [-245.19, -571.81], N2: P2 = [-247.67, -577.93], N3: P2 = NEW ? [-254.6, -578.5] : [-254.6, -577.46];
/** along Broadway from M; the two borders, moved within the record's 3 m so that no street door of the map stands on one */
const on = (s: number): P2 => [+(M[0] - (NEW ? 0.3607 : 0.35503) * s).toFixed(2), +(M[1] - (NEW ? 0.9327 : 0.93486) * s).toFixed(2)], B1 = on(14.6), B2 = on(38.6), C1: P2 = [-205.74, -518.4], C2: P2 = [-204.45, -520.21];
/** the map's street doors that lie on a new front */
const DOORS = FRONTS.filter((q) => NW29.has(q.id)).flatMap((q) => q.faces.flatMap((f) => { const L = Math.hypot(f[2] - f[0], f[3] - f[1]), x = (f[2] - f[0]) / L, z = (f[3] - f[1]) / L; return f[4].map((d) => ({ x: f[0] + x * d[0], z: f[1] + z * d[0], w: Math.max(0.95, d[1]), kindId: d[2] || undefined })); }));
const st = (a: P2, b: P2, o: Partial<FaceSpec> = {}): FaceSpec => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (b[0] - a[0]) / L, z = (b[1] - a[1]) / L; return { a, b, kind: 'street', margin: 0.45, shopBay: 3.7,
  doors: DOORS.filter((d) => Math.abs((d.x - a[0]) * -z + (d.z - a[1]) * x) < 0.5).map((d) => ({ s: +((d.x - a[0]) * x + (d.z - a[1]) * z).toFixed(2), w: d.w, kindId: d.kindId })).filter((d) => d.s > 0.5 && d.s < L - 0.5), ...o }; };
const boxOf = (p: P2[]): BuildingSpec['bbox'] => [Math.min(...p.map((v) => v[0])), Math.max(...p.map((v) => v[0])), Math.min(...p.map((v) => v[1])), Math.max(...p.map((v) => v[1]))];
const lot = (a: P2, b: P2, from: number, plain = false) => ({ a, b, from, plain });
const SEAT = [W0, K, M, N0], none = { collapse: 'faces' as const, blades: [] as number[], ownBoards: true };

// ---------------------------------------------------------------- 1205-1213, corner of W 29th
const A_H = 11, A_SHOP = 4.1, A_UP = 3.1, A_W = 4.25, YELLOW: V3 = [0.93, 0.82, 0.62], X1: P2 = [-240.8, -545.84], X0: P2 = [-246.87, -545.84], A_RING: P2[] = [W0, C1, C2, B1, X0];
const aUp: FloorSpec = { kind: 'single', h: A_UP, mat: 'terracotta_buff', trim: 'stone', w: A_W, sill: 0.85, head: 2.75, surround: false };
const corner: BuildingSpec = { ...none, id: 'tl_1205', name: '1205-1213 Broadway', address: '1205-1213 Broadway', gameId: 367, bbox: boxOf(A_RING), seat: SEAT, crown: 'parapet', heads: 'brick', use: 'office', wash: 0.5, phase: 2, reveal: 0.2, roofH: A_H,
  tint: { terracotta_buff: YELLOW, stone: [1.25, 1.22, 1.12], paint: [0.1, 0.1, 0.095], brick_paint: [1.6, 1.35, 1.1] }, floors: [{ kind: 'shop', h: A_SHOP, mat: 'terracotta_buff', courseAbove: 0.16 }, aUp, { ...aUp }], cornice: { h: +(A_H - A_SHOP - 2 * A_UP).toFixed(2), proj: 0.04, frieze: 'terracotta_buff', corbel: 'terracotta_buff', cap: 'terracotta_buff' },
  faces: [st(W0, C1, { bay: 5.85 }), st(C1, C2, { at: [1.1], w: 0.9, margin: 0.1, shopBay: 2 }), st(C2, B1, { bay: 5.4 })], lots: [lot(X0, W0, 0), lot(X1, X0, 0)],
  cut: { ring: (NEW ? [N3, N0, [-225.3, -574], [-223.1, -568.3], [-214.2, -545.3], [-209.05, -532.25], K, W0, [-246.8, -545.3], [-240.8, -545.3], [-242.3, -548.5], [-245.1, -548.5], [-245.8, -552.5], [-254.6, -551], [-254.6, -568.3]] as P2[] : [N3, N2, N1, N0, M, K, W0, [-246.89, -546.18] as P2, [-246.91, -549.13] as P2, [-254.6, -549.06] as P2]).flat(), h: 50.2 } };
// ---------------------------------------------------------------- 1215-1225, the tall one
const T_H = 37.8, T_SHOP = 4.9, T_2 = 4.7, T_BASE = T_SHOP + T_2, T_UP = 3.72, T_CORN = +(T_H - T_BASE - 7 * T_UP).toFixed(2), S1: P2 = [-254.6, -551.9], S2: P2 = [-254.6, -568.3], T_RING: P2[] = [B1, B2, S2, S1, X1];
const T_TINT: BuildingSpec['tint'] = { limestone_smooth: [0.92, 0.9, 0.86], brick_soot: [0.86, 0.84, 0.84], stone: [0.8, 0.78, 0.74], paint: [0.075, 0.07, 0.065] }, T_L = Math.hypot(B2[0] - B1[0], B2[1] - B1[1]), BAYS = 4, BW = (T_L - 0.9) / BAYS;
const tallBase: BuildingSpec = { ...none, id: 'tl_1215', name: '1215-1225 Broadway', address: '1215-1225 Broadway', gameId: 365, bbox: boxOf(T_RING), seat: SEAT, crown: 'parapet', heads: 'lintel', use: 'office', phase: 0, reveal: 0.3, roofH: T_BASE, tint: T_TINT,
  floors: [{ kind: 'shop', h: T_SHOP, mat: 'limestone_smooth', trim: 'limestone_smooth', courseAbove: 0.22 }, { kind: 'triple', h: T_2 - 0.12, mat: 'limestone_smooth', trim: 'paint', w: (BW - 1.24) / 3, sill: 0.45, head: T_2 - 0.8, surround: false }], cornice: { h: 0.12, proj: 0.05, frieze: 'limestone_smooth', corbel: 'limestone_smooth', cap: 'limestone_smooth' },
  faces: [st(B1, B2, { bay: BW, shopBay: BW, /* two small shops share the second bay: the map has a street door for each */ shopEdges: [0, 1, 1.5, 2, 3, 4].map((q) => +(0.45 + q * BW).toFixed(3)) })] };
const shaft: BuildingSpec = { ...none, id: 'tl_1215_shaft', name: '1215-1225 Broadway, shaft', address: '1215-1225 Broadway', gameId: 365, bbox: boxOf(T_RING), seat: SEAT, lift: T_BASE, crown: 'bracket', heads: 'lintel', use: 'office', phase: 0, reveal: 0.2, roofH: T_H - T_BASE, tint: T_TINT,
  floors: Array.from({ length: 7 }, (): FloorSpec => ({ kind: 'single', h: T_UP, mat: 'brick_soot', trim: 'stone', w: 1.12, sill: 0.8, head: 2.95, surround: true })), cornice: { h: T_CORN, proj: 1.05, corbel: 'brick_soot' },
  faces: [{ a: B1, b: B2, kind: 'street', margin: 0.45, at: Array.from({ length: BAYS * 3 }, (_, i) => +(0.45 + BW * (Math.floor(i / 3) + 0.5) + ((i % 3) - 1) * 1.62).toFixed(3)) }],
  lots: [lot(X1, B1, A_H - T_BASE, true), lot(B2, S2, 12.8 - T_BASE), lot(S2, S1, 0), lot(S1, X1, 0)] };
// ---------------------------------------------------------------- 1227, corner of W 30th
const P_H = 12.8, P_SHOP = 3.7, P_UP = 2.72, P_RING: P2[] = NEW ? [B2, N0, N3, S2] : [B2, N0, N1, N2, N3, S2], pUp: FloorSpec = { kind: 'single', h: P_UP, mat: 'brick', trim: 'stone', w: 1.1, sill: 0.62, head: 2.25, surround: true };
const park: BuildingSpec = { ...none, id: 'tl_1227', name: '1227 Broadway', address: '1227 Broadway', gameId: 366, bbox: boxOf(P_RING), seat: SEAT, crown: 'parapet', heads: 'lintel', use: 'office', phase: 3, reveal: 0.18, roofH: P_H,
  tint: { brick: [0.56, 0.66, 0.74], stone: [0.72, 0.7, 0.66], brick_paint: [0.9, 0.75, 0.72], paint: [0.1, 0.095, 0.085] }, floors: [{ kind: 'shop', h: P_SHOP, mat: 'brick_paint', courseAbove: 0.18 }, { ...pUp, mat: 'brick_paint' }, pUp, { ...pUp, courseAbove: 0.14 }], cornice: { h: +(P_H - P_SHOP - 3 * P_UP).toFixed(2), proj: 0.06, frieze: 'brick', corbel: 'brick', cap: 'brick' },
  faces: [st(B2, N0, { at: [4.75, 6.25], w: 1.3 }), ...(NEW ? [st(N0, N3, { bay: 2.75 })] : [st(N0, N1, { bay: 2.75 }), st(N2, N3, { bay: 2.75 })])], lots: [...(NEW ? [] : [lot(N1, N2, 0, true)]), lot(N3, S2, 0)] };
const HOUSES = [corner, tallBase, park], BOARDS = HOUSES.map((s) => s.faces.map((f, i) => dressShops(s, f, `${s.id}:${i}`, i)));

/** narrative's Kodger ad (content/wall_ads.json) on the tall house's bare south wall */
const AD: WallSign = { a: X1, b: B1, s: 14.2, y: 20, w: 19, h: 14.6, lines: ['KODGER COLOR', 'LOOKS BETTER THAN IT WAS'], style: 'wall', ground: [0.42, 0.29, 0.05], ink: [0.33, 0.035, 0.025], snapshot: true };
const STEEL: V3 = [0.1, 0.1, 0.095], BAND: V3 = [0.4, 0.385, 0.35], LEDGE: V3 = [0.34, 0.33, 0.31];
function top(k: Kit, oy: number, lod: Lod, t: FacadeTools) {
  for (const [r, y] of [[A_RING, A_H - 0.5], [T_RING, T_H - 0.6], [P_RING, P_H - 0.4]] as [P2[], number][]) { k.resetState(); roofOf(k, r, oy + y); }
  // 1205: the small panes of its steel windows, and the sills running through as bands
  for (const f of corner.faces) { const { fr, L } = t.frameFor(f.a, f.b, oy), m = f.margin ?? 0.45, n = f.at ? 1 : Math.max(1, Math.round((L - 2 * m) / f.bay!)), w = f.w ?? A_W, C = f.at ?? Array.from({ length: n }, (_, i) => m + ((i + 0.5) * (L - 2 * m)) / n); k.f = fr; k.resetState();
    for (const i of [0, 1]) { const y0 = A_SHOP + i * A_UP + aUp.sill!, y1 = A_SHOP + i * A_UP + aUp.head!; k.col = BAND; k.grime = 0.95; if (lod < 2) k.box('limestone_smooth', 0, L, y0 - 0.2, y0, 0, 0.08, ['back', 'left', 'right'], 1, 0.6); else k.wall('limestone_smooth', 0, L, y0 - 0.2, y0, 0.03);
      if (lod === 2) continue; k.col = STEEL; k.grime = 1; const cols = Math.max(2, Math.round(w / 0.53)), rows = 4, d = -0.1; for (const c of C) { for (let q = 1; q < cols; q++) { const s = c - w / 2 + (w * q) / cols, e = q % 3 === 0 && w > 2 ? 0.035 : 0.016; k.wall('paint', s - e, s + e, y0, y1, d); } for (let q = 1; q < rows; q++) { const y = y0 + ((y1 - y0) * q) / rows; k.wall('paint', c - w / 2, c + w / 2, y - 0.016, y + 0.016, d + 0.002); } } }
    k.col = BAND; k.box('limestone_smooth', -0.02, L + 0.02, A_H, A_H + 0.12, -0.32, 0.07, []); }
  // the parapet a little higher round the corner
  for (const [f, s0, s1] of [[corner.faces[0], -5.2, 0], [corner.faces[1], 0, 0], [corner.faces[2], 0, 5.2]] as [FaceSpec, number, number][]) { const { fr, L } = t.frameFor(f.a, f.b, oy), a = s0 < 0 ? L + s0 : 0, b = s1 > 0 ? s1 : L; k.f = fr; k.resetState(); k.grime = 0.95; k.box('terracotta_buff', a, b, A_H, A_H + 0.75, -0.3, 0.012, ['bottom']); k.col = BAND; k.box('limestone_smooth', a - 0.02, b + 0.02, A_H + 0.75, A_H + 0.87, -0.34, 0.08, []); }
  // 1215: flat pilasters with small capitals through both stone storeys, the strong ledge over them, thin sills
  { const { fr, L } = t.frameFor(B1, B2, oy); k.f = fr; k.resetState(); k.grime = 0.9;
    for (let i = 0; i <= BAYS; i++) { const c = Math.min(L - 0.5, Math.max(0.5, 0.45 + i * BW)), w = 0.46; k.box('limestone_smooth', c - w, c + w, T_SHOP + 0.2, T_BASE - 0.62, 0, 0.17, ['back', 'bottom'], 1, 0.7); if (lod < 2) { k.box('limestone_smooth', c - w - 0.09, c + w + 0.09, T_BASE - 0.62, T_BASE - 0.3, 0, 0.27, ['back'], 1, 0.7); k.box('limestone_smooth', c - w - 0.05, c + w + 0.05, T_SHOP + 0.2, T_SHOP + 0.55, 0, 0.23, ['back', 'bottom'], 1, 0.7); } }
    k.box('limestone_smooth', 0, L, T_BASE - 0.32, T_BASE - 0.05, 0, 0.36, ['back'], 1, 0.6); k.box('limestone_smooth', 0, L, T_BASE - 0.05, T_BASE + 0.16, 0, 0.55, ['back'], 1, 0.5); }
  // rain and soot down the tall house's two bare walls from under the coping, a mended field of other brick, two windows bricked up
  if (lod < 2) for (const [a, b, from, n, seed] of [[X1, B1, A_H + 1, 9, 3], [B2, S2, P_H + 1, 11, 8]] as [P2, P2, number, number, number][]) { const { fr, L } = t.frameFor(a, b, oy), r = (q: number) => { const v = Math.sin(seed * 31.7 + q * 12.99) * 43758.5; return v - Math.floor(v); }; k.f = fr; k.resetState();
    for (let i = 0; i < n; i++) { const w = 1 + 2.4 * r(i), s = 0.4 + r(i + 20) * (L - w - 0.8), h = 4 + 14 * r(i + 40); k.rgb = [0.55 + 0.45 * r(i + 60), w, r(i + 80)]; k.uvMap = (u, y) => [(u - s) / w, (T_H - y) / h]; k.wall('streak', s, s + w, T_H - h, T_H, 0.075 + i * 0.001); } k.rgb = null; k.uvMap = null;
    if (seed === 8) { const m: [number, number, number, number, V3][] = [[6.2, 11.4, 21.4, 25.6, [0.2, 0.15, 0.12]], [21.5, 23.8, 30.2, 34.4, [0.3, 0.23, 0.18]]]; for (const [s0, s1, y0, y1, c] of m) { k.col = c.map((v, j) => v / [0.27, 0.215, 0.175][j]) as V3; k.grime = 0.95; k.wall('brick_soot', s0, s1, Math.max(from, y0), y1, 0.07); } for (const [s, y] of [[14.6, 27.2], [14.6, 31]]) { k.col = [0.72, 0.6, 0.55]; k.grime = 0.8; k.wall('brick_soot', s, s + 1.05, y, y + 1.6, 0.071); k.col = LEDGE; k.box('limestone_smooth', s - 0.12, s + 1.17, y - 0.14, y, 0.05, 0.16, ['back']); } } k.resetState(); }
  drawSign(k, oy, lod, t, AD);
  // 1227: the flat ledge under its parapet
  for (const f of park.faces) { const { fr, L } = t.frameFor(f.a, f.b, oy); k.f = fr; k.resetState(); k.col = LEDGE; k.grime = 0.9; k.box('limestone_smooth', -0.02, L + 0.02, P_H - 0.82, P_H - 0.64, 0, 0.24, ['back'], 1, 0.6); k.box('limestone_smooth', -0.02, L + 0.02, P_H, P_H + 0.12, -0.3, 0.06, []); }
  blade(k, t, oy, lod, B2, N0, 9.9, P_SHOP + 0.6, P_SHOP + 6.9, 'PARK', [0.5, 0.48, 0.42], [0.2, 0.03, 0.025], 1.3);
  if (lod < 2) { k.resetState(); k.f = { ox: -240, oy: oy + T_H - 0.6, oz: -560, tx: 1, tz: 0, nx: 0, nz: 1 }; watertank(k, lod, 3); }
  k.resetState();
}
const roof: BuildingSpec = { ...none, id: 'tl_nw29_top', name: 'Broadway, W 29th to W 30th: roofs and signs', address: corner.address, gameId: 368 /* (the sliver of a house that went with them) */, bbox: boxOf([W0, K, N0, N3]), seat: SEAT, tint: { terracotta_buff: YELLOW, limestone_smooth: T_TINT.limestone_smooth }, floors: [{ kind: 'single', h: 0.1 }], cornice: { h: 0, proj: 0 }, roofH: T_H, reveal: 0, faces: [], ownFar: true, build: withFar(top), proxy: shadowOf(top) };
const eyes = HOUSES.flatMap((s, h) => s.faces.flatMap((f, i) => { const p = eyeLevelPart(`${s.id}_${i}_eye`, s, f, [], BOARDS[h][i]); if (!p) return []; p.seat = SEAT; return [p]; }));
export const NW29_BUILDINGS: BuildingSpec[] = [corner, tallBase, shaft, park, roof, ...eyes];
export const NW29_GROUPS: Record<string, string[]> = { t_nw29: NW29_BUILDINGS.map((q) => q.id) };
