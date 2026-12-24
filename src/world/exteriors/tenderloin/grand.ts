/**
 * The old Grand Hotel (1868, SE corner of Broadway and W 31st; game building 3743), by 1974 rooms by the week over an importer's shop. After the
 * Landmarks Commission's photograph of the 1970s (LP-1041): five storeys of soot-streaked white marble with quoined pavilions and a sill band at
 * every floor, round-headed windows at the top, a heavy dark bracketed cornice, and a scalloped slate mansard with a tower at the corner and one
 * over the middle of Broadway. The game draws the whole lot 46 m high; the laser survey shows the hotel at about 31 m and a separate loft of 44 m
 * on the lot's east end, so the whole shell is replaced and both are built.
 */
import type { BuildingSpec, FaceSpec, FacadeTools, FloorSpec } from '../facade';
import type { Kit, MatKey } from '../kit';
import { earclip } from '../mass';
import { drawSign, line } from './signs';

type P2 = [number, number];
const E1: P2 = [-195.24, -656.61], N0: P2 = [-230.42, -656.41], W0: P2 = [-231.31, -655.2], W1: P2 = [-220.32, -626.84], S1: P2 = [-206.87, -626.92], S2: P2 = [-206.89, -629.15], S3: P2 = [-195.17, -629.21];
const RING: P2[] = [W0, W1, S1, S2, S3, E1, N0], SEAT = RING, BOX: BuildingSpec['bbox'] = [-231.31, -179.9, -657.41, -626.84];
const MARBLE: MatKey = 'limestone_smooth', F = [4.9, 3.95, 3.85, 3.7, 3.6, 3.5], WALL_H = F.reduce((a, b) => a + b, 0), CORN = 1.25, MANS = 5.6, INSET = 1.5, TOP = WALL_H + CORN + MANS;
const TINT: BuildingSpec['tint'] = { limestone_smooth: [0.98, 1.0, 1.06], stone: [0.85, 0.92, 1.05], paint: [0.075, 0.07, 0.062], slate: [0.8, 0.8, 0.85], terracotta: [0.35, 0.9, 1.6], brick: [0.45, 0.6, 0.75], shopfront: [0.7, 0.55, 0.6] };
const floors: FloorSpec[] = [
  { kind: 'shop', h: F[0], mat: 'brick_paint', trim: MARBLE, courseAbove: 0.25 },
  ...[1, 2, 3, 4].map((i): FloorSpec => ({ kind: 'single', h: F[i], mat: MARBLE, trim: MARBLE, w: 1.05, sill: 0.55, head: F[i] - 0.6, courseAbove: 0.22 })),
  { kind: 'arched', h: F[5], mat: MARBLE, trim: MARBLE, w: 1.05, sill: 0.55, head: F[5] - 0.35 },
];
const face = (a: P2, b: P2, o: Partial<FaceSpec>): FaceSpec => ({ a, b, kind: 'street', margin: 0.8, hipA: true, hipB: true, ...o });
const main: BuildingSpec = {
  id: 'tl_grand', name: 'Old Grand Hotel', address: '1232 Broadway', gameId: 3743, bbox: BOX, seat: SEAT, floors, heads: 'lintel', crown: 'bracket', tint: TINT, blades: [], phase: 4,
  cornice: { h: CORN, proj: 0.95 }, mansard: { h: MANS, inset: INSET, dormers: true, open: true }, roofH: TOP, reveal: 0.26,
  faces: [
    face(W0, W1, { bay: 2.22, hipB: false, shopBay: 4.7, doors: [{ s: 5.16, w: 0.95, kindId: 11 }, { s: 7, w: 0.95, kindId: 6 }, { s: 17.33, w: 0.95, kindId: 1 }, { s: 21.29, w: 0.95, kindId: 14 }, { s: 25.25, w: 0.95, kindId: 4 }] }),
    face(E1, N0, { bay: 2.58, hipA: false, shopBay: 4.8, doors: [{ s: 6.37, w: 1.6, kindId: 13 }, { s: 15.49, w: 0.95, kindId: 1 }, { s: 21.12, w: 0.95, kindId: 3 }, { s: 26.74, w: 0.95, kindId: 4 }] }),
  ],
  lots: [{ a: W1, b: S1, from: 0 }, { a: S1, b: S2, from: 0 }, { a: S2, b: S3, from: 0 }],
};
/** the one-window chamfer is too narrow for the grammar's bays: a plain pale strip with its windows, drawn here with the towers and quoins */
function extras(k: Kit, oy: number, lod: 0 | 1 | 2, t: FacadeTools) {
  const c = t.frameFor(N0, W0, oy); k.f = c.fr; k.resetState(); let y = 0;
  F.forEach((h, i) => { k.grime = 0.95; if (!i) { k.wall('brick_paint', 0, c.L, -0.5, h); y += h; return; }
    const w = 0.42, m = c.L / 2, hole = { s0: m - w, s1: m + w, y0: y + 0.55, y1: y + h - 0.6, arch: false }; t.wallWithHoles(k, MARBLE, 0, c.L, y, y + h, [hole]); k.grime = 0.6;
    k.poly(MARBLE, [[hole.s0, hole.y0, 0], [hole.s0, hole.y0, -0.2], [hole.s0, hole.y1, -0.2], [hole.s0, hole.y1, 0]], [1, 0, 0]); k.poly(MARBLE, [[hole.s1, hole.y0, -0.2], [hole.s1, hole.y0, 0], [hole.s1, hole.y1, 0], [hole.s1, hole.y1, -0.2]], [-1, 0, 0]); k.poly(MARBLE, [[hole.s0, hole.y1, 0], [hole.s0, hole.y1, -0.2], [hole.s1, hole.y1, -0.2], [hole.s1, hole.y1, 0]], [0, -1, 0]); k.poly(MARBLE, [[hole.s0, hole.y0, -0.2], [hole.s0, hole.y0, 0], [hole.s1, hole.y0, 0], [hole.s1, hole.y0, -0.2]], [0, 1, 0]);
    k.rgb = t.glassRGB(false, 0.3 + i * 0.1, w, 1.1, hole.y1 - hole.y0); k.uvMap = (s, v) => [s - m, v - hole.y0]; k.wall('glass', hole.s0, hole.s1, hole.y0, hole.y1, -0.19); k.rgb = null; k.uvMap = null; k.grime = 0.9; k.box(MARBLE, 0, c.L, y + h - 0.22, y + h, 0, 0.1, ['back', 'left', 'right'], 1, 0.6); y += h; });
  k.grime = 0.8; k.box('paint', -0.4, c.L + 0.4, WALL_H, WALL_H + CORN, 0, 0.95, ['back'], 1, 0.5);
  // quoined strips that set off the pavilions: pairs of rusticated piers up the marble
  for (const [a, b, at] of [[W0, W1, [0.38, 5.2, 11.9, 18.6, 25.2, 30.0]], [E1, N0, [0.38, 5.9, 11.2, 23.9, 29.2, 34.8]]] as [P2, P2, number[]][]) {
    const q = t.frameFor(a, b, oy); k.f = q.fr; k.resetState();
    for (const s0 of at) { const s = Math.min(q.L - 0.36, s0); if (lod === 2) { k.grime = 0.8; k.wall(MARBLE, s - 0.3, s + 0.3, F[0], WALL_H, 0.02); continue; } for (let y = F[0]; y < WALL_H - 0.2; y += 0.62) { k.grime = 0.84; k.box(MARBLE, s - 0.34, s + 0.34, y, y + 0.56, 0, 0.09, ['back', 'top']); } }
  }
  // the towers: a straight-sided one on the corner, a bowed one over the middle of the Broadway front, each a steep slate frustum with a hooded dormer
  const tower = (a: P2, b: P2, s0: number, s1: number, h: number) => {
    const q = t.frameFor(a, b, oy), y0 = WALL_H + CORN, y1 = y0 + h, i = 1.15; k.f = q.fr; k.resetState(); k.grime = 0.9;
    k.strip('slate', [[s0, y0, 0.12], [s1, y0, 0.12]], [[s0 + i, y1, -i], [s1 - i, y1, -i]]); k.strip('slate', [[s0, y0, -4.4], [s0, y0, 0.12]], [[s0 + i, y1, -4.4 + i], [s0 + i, y1, -i]]); k.strip('slate', [[s1, y0, 0.12], [s1, y0, -4.4]], [[s1 - i, y1, -i], [s1 - i, y1, -4.4 + i]]);
    k.strip('slate', [[s1, y0, -4.4], [s0, y0, -4.4]], [[s1 - i, y1, -4.4 + i], [s0 + i, y1, -4.4 + i]]);
    k.grime = 0.8; k.box('slate', s0 + i - 0.2, s1 - i + 0.2, y1 - 0.1, y1 + 0.45, -4.4 + i - 0.2, -i + 0.2, ['bottom']);
    if (lod === 2) return; const m = (s0 + s1) / 2, dy = y0 + 0.5; // the dormer: a dark hood on posts over one tall window
    k.grime = 0.8; k.box('paint', m - 0.85, m + 0.85, dy, dy + 3.1, -1.6, 0.2, ['back', 'bottom']); k.box('paint', m - 1.05, m + 1.05, dy + 3.1, dy + 3.4, -1.7, 0.42, ['back'], 0.9, 0.4);
    k.rgb = t.glassRGB(false, 0.4, 0.5, 1.2, 2.3); k.uvMap = (s, v) => [s - m, v - dy - 0.4]; k.wall('glass', m - 0.5, m + 0.5, dy + 0.4, dy + 2.7, 0.212); k.rgb = null; k.uvMap = null;
  };
  tower(W0, W1, 0.1, 5.2, MANS + 2.4); tower(W0, W1, 11.9, 18.6, MANS + 1.6); tower(E1, N0, 11.2, 23.9, MANS + 1.0);
  // THE GRAND, a painted sheet-metal blade on each front, and an importer's big flat letters over the corner shop
  for (const [a, b, s] of [[W0, W1, 11.5], [E1, N0, 23.4]] as [P2, P2, number][]) {
    const q = t.frameFor(a, b, oy), y0 = 8.2, y1 = 19.4, d0 = 0.5, d1 = 1.75, f = q.fr; k.f = f; k.resetState(); k.col = [0.3, 0.035, 0.03]; k.box('roofkit', s - 0.12, s + 0.12, y0, y1, d0, d1, ['left', 'right'], 0.95, 0.8);
    for (const e of [-1, 1]) { const dd = e > 0 ? d1 : d0; k.f = { ox: f.ox + f.tx * (s + e * 0.12) + f.nx * dd, oy: f.oy, oz: f.oz + f.tz * (s + e * 0.12) + f.nz * dd, tx: -e * f.nx, tz: -e * f.nz, nx: e * f.tx, nz: e * f.tz }; k.col = [0.3, 0.035, 0.03]; k.grime = 0.9; k.wall('roofkit', 0, d1 - d0, y0, y1, 0); k.col = [0.6, 0.55, 0.44]; k.grime = 1; [...'THE GRAND'].forEach((c, i) => { if (c !== ' ') line(k, c, (d1 - d0) / 2, y1 - 1.2 - i * 1.18, 0.012, 0.85, 1, 0.2); }); }
    k.f = f; k.resetState(); if (lod < 2) for (const y of [y0 + 1, (y0 + y1) / 2, y1 - 1]) { k.grime = 0.7; k.bar('iron', [s, y, 0], [s, y, d0], 0.07); k.bar('iron', [s - 0.9, y + 0.8, 0], [s, y, d1 * 0.8], 0.03); k.bar('iron', [s + 0.9, y + 0.8, 0], [s, y, d1 * 0.8], 0.03); }
  }
  const NAVY: [number, number, number] = [0.03, 0.04, 0.1], BONE: [number, number, number] = [0.52, 0.5, 0.42];
  drawSign(k, oy, lod, t, { a: E1, b: N0, s: 32, y: 3.75, w: 5.9, h: 1.3, lines: ['TRANSIENT · WEEKLY'], style: 'board', ground: NAVY, ink: BONE });
  drawSign(k, oy, lod, t, { a: W0, b: W1, s: 3.4, y: 3.75, w: 6.4, h: 1.5, lines: ['IMPORTERS', 'WHOLESALE ONLY'], style: 'board', ground: BONE, ink: [0.26, 0.03, 0.025] });
  k.resetState(); k.grime = 0.8; for (const tr of earclip(RING)) { const q = tr.map((i) => [RING[i][0], oy + TOP - 0.4, RING[i][1]] as [number, number, number]), up = (q[1][2] - q[0][2]) * (q[2][0] - q[0][0]) - (q[1][0] - q[0][0]) * (q[2][2] - q[0][2]) > 0; void up; k.worldPoly('roof', (up ? q : [q[0], q[2], q[1]]).map(([x, y, z]) => [-211 + (x + 211) * 0.88, y, -642 + (z + 642) * 0.88] as [number, number, number]), [0, 1, 0]); }
}
const none = { floors: [{ kind: 'single', h: 0.1 }] as FloorSpec[], cornice: { h: 0, proj: 0 }, reveal: 0, faces: [] as FaceSpec[] };
const parts: BuildingSpec = { ...none, id: 'tl_grand_top', name: 'Old Grand Hotel, towers', address: '1232 Broadway', gameId: 3743, bbox: BOX, seat: SEAT, roofH: TOP, tint: TINT, build: extras };
/** the loft on the lot's east end, taller than the hotel: its blank west wall stands over the hotel's roof */
const LA: P2 = [-180.14, -657.41], LB: P2 = [-195.24, -657.33], LC: P2 = [-195.24, -629.6], LD: P2 = [-179.9, -629.6], LOFT_H = 44;
const loft: BuildingSpec = {
  id: 'tl_grand_loft', name: 'Loft beside the old Grand Hotel', address: '39 West 31st Street', gameId: 3743, bbox: BOX, seat: SEAT, heads: 'brick', crown: 'corbel', blades: [], phase: 1, roof: [LA, LB, LC, LD],
  tint: { terracotta_buff: [0.66, 0.6, 0.52], shopfront: [0.5, 0.5, 0.6] },
  floors: [{ kind: 'shop', h: 5, mat: 'limestone_smooth', courseAbove: 0.35, trim: 'limestone_smooth' }, ...Array.from({ length: 10 }, (_, i): FloorSpec => ({ kind: i > 8 ? 'arched' : 'paired', h: 3.75, mat: 'terracotta_buff', trim: 'terracotta_buff', w: i > 8 ? 1.6 : 1.2, sill: 0.8, head: 3.2, surround: false, ...(i === 1 || i === 8 ? { courseAbove: 0.35 } : {}) }))],
  cornice: { h: 1.5, proj: 0.9, frieze: 'terracotta_buff', corbel: 'terracotta_buff', cap: 'paint' }, roofH: LOFT_H, reveal: 0.24,
  faces: [{ a: LA, b: LB, kind: 'street', bay: 3.55, margin: 0.5, shopBay: 4.7, doors: [{ s: 3.52, w: 0.95, kindId: 2 }, { s: 10.57, w: 0.95, kindId: 6 }] }],
  lots: [{ a: LB, b: LC, from: 25 }, { a: LC, b: LD, from: 0 }, { a: LD, b: LA, from: 0 }],
};
export const GRAND: BuildingSpec[] = [main, parts, loft];
export const GRAND_GROUPS: Record<string, string[]> = { tl_grand: ['tl_grand', 'tl_grand_top', 'tl_grand_loft'] };
