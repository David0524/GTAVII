/**
 * The old Grand Hotel (1868, SE corner of Broadway and W 31st; game building 3743), by 1974 rooms by the week over an importer's shop. After the
 * Landmarks Commission's photograph of the 1970s (LP-1041): five storeys of soot-streaked white marble with quoined pavilions and a sill band at
 * every floor, round-headed windows at the top, a heavy dark bracketed cornice, and a scalloped slate mansard with a tower at the corner and one
 * over the middle of Broadway. The game draws the whole lot 46 m high; the laser survey shows the hotel at about 31 m and a separate loft of 44 m
 * on the lot's east end, so the whole shell is replaced and both are built.
 */
import type { BuildingSpec, FaceSpec, FacadeTools, FloorSpec } from '../facade';
import type { Kit, MatKey } from '../kit';
import { litRooms, roofOf, shadowOf, tower, withFar, type P2 } from './roofs';
import { drawSign, line, tubes } from './signs';

const E1: P2 = [-195.24, -656.61], N0: P2 = [-230.42, -656.41], W0: P2 = [-231.31, -655.2], W1: P2 = [-220.32, -626.84], S1: P2 = [-206.87, -626.92], S2: P2 = [-206.89, -629.15], S3: P2 = [-195.17, -629.21];
const RING: P2[] = [W0, W1, S1, S2, S3, E1, N0], SEAT = RING, BOX: BuildingSpec['bbox'] = [-231.31, -179.9, -657.41, -626.84];
const MARBLE: MatKey = 'limestone_smooth', F = [4.9, 3.95, 3.85, 3.7, 3.6, 3.5], WALL_H = F.reduce((a, b) => a + b, 0), CORN = 1.25, MANS = 5.6, INSET = 1.5, TOP = WALL_H + CORN + MANS;
const TINT: BuildingSpec['tint'] = { limestone_smooth: [1.06, 1.08, 1.12], stone: [0.85, 0.92, 1.05], paint: [0.075, 0.07, 0.062], slate: [1.3, 1.28, 1.3], terracotta: [0.35, 0.9, 1.6], brick: [0.45, 0.6, 0.75], shopfront: [0.7, 0.55, 0.6] };
const floors: FloorSpec[] = [
  { kind: 'shop', h: F[0], mat: 'brick_paint', trim: MARBLE, courseAbove: 0.25 },
  ...[1, 2, 3, 4].map((i): FloorSpec => ({ kind: 'single', h: F[i], mat: MARBLE, trim: MARBLE, w: 1.05, sill: 0.55, head: F[i] - 0.6, courseAbove: 0.18, surround: false })),
  { kind: 'arched', h: F[5], mat: MARBLE, trim: MARBLE, w: 1.05, sill: 0.55, head: F[5] - 0.35, surround: false },
];
const BWAY = [1.7, 3.9, 6.6, 8.55, 10.5, 13.15, 15.25, 17.35, 19.95, 21.9, 23.85, 26.5, 28.7], W31 = [1.9, 4.4, 7.45, 9.65, 12.63, 15.09, 17.55, 20.01, 22.47, 25.5, 27.6, 30.7, 33.25];
const face = (a: P2, b: P2, o: Partial<FaceSpec>): FaceSpec => ({ a, b, kind: 'street', margin: 0.8, hipA: true, hipB: true, ...o });
const main: BuildingSpec = {
  id: 'tl_grand', name: 'Old Grand Hotel', address: '1232 Broadway', gameId: 3743, bbox: BOX, seat: SEAT, floors, heads: 'lintel', crown: 'bracket', tint: TINT, blades: [], phase: 4, lit: litRooms(20, 1.45),
  cornice: { h: CORN, proj: 0.95 }, mansard: { h: MANS, inset: INSET, dormers: false, open: true }, roofH: TOP, reveal: 0.26,
  faces: [
    face(W0, W1, { /* the photograph of LP-1041: two windows, three, the middle's, three, two */ at: BWAY, hipB: false, shopBay: 4.7, doors: [{ s: 5.16, w: 0.95, kindId: 11 }, { s: 7, w: 0.95, kindId: 6 }, { s: 17.33, w: 0.95, kindId: 1 }, { s: 21.29, w: 0.95, kindId: 14 }, { s: 25.25, w: 0.95, kindId: 4 }] }),
    face(E1, N0, { at: W31, hipA: false, shopBay: 4.8, doors: [{ s: 6.37, w: 1.6, kindId: 13 }, { s: 15.49, w: 0.95, kindId: 1 }, { s: 21.12, w: 0.95, kindId: 3 }, { s: 26.74, w: 0.95, kindId: 4 }] }),
  ],
  lots: [{ a: W1, b: S1, from: 0 }, { a: S1, b: S2, from: 0 }, { a: S2, b: S3, from: 0 }],
};
const TRIM: [number, number, number] = [0.13, 0.125, 0.115];
/** a round-headed dormer: dark sheet metal, its front at depth d, `w` wide and `h` high to the crown of its arch, a hood that rolls back into the slates */
export function hooded(k: Kit, lod: 0 | 1 | 2, t: FacadeTools, c: number, y: number, w: number, h: number, d: number) {
  const N = lod === 2 ? 5 : 9, R = w / 2, ys = y + h - R, arc = (r: number, q: number): [number, number, number][] => Array.from({ length: N + 1 }, (_, i) => { const a = Math.PI * (1 - i / N); return [c + r * Math.cos(a), ys + r * Math.sin(a), q]; }); k.resetState(); k.col = TRIM; k.grime = 0.95; const back = d - 0.55 - h * 0.42;
  k.poly('paint', [[c - R, y, d], [c + R, y, d], ...arc(R, d).reverse()], [0, 0, 1]); k.poly('paint', [[c - R, y, back], [c - R, y, d], [c - R, ys, d], [c - R, ys, back]], [-1, 0, 0], 0.7); k.poly('paint', [[c + R, y, d], [c + R, y, back], [c + R, ys, back], [c + R, ys, d]], [1, 0, 0], 0.7);
  k.strip('paint', arc(R + 0.14, d + 0.2), arc(R + 0.14, back)); k.strip('paint', arc(R - 0.02, d + 0.2), arc(R + 0.14, d + 0.2)); if (lod < 2) { k.box('paint', c - R - 0.14, c - R + 0.1, y, ys, d, d + 0.14, ['back']); k.box('paint', c + R - 0.1, c + R + 0.14, y, ys, d, d + 0.14, ['back']); k.box('paint', c - R - 0.16, c + R + 0.16, y - 0.16, y, d - 0.2, d + 0.24, ['back']); }
  k.col = null; const g = R * 0.68; k.rgb = t.glassRGB(false, Math.abs(Math.sin(c * 7.1 + y)), g, h * 0.45, 0); k.uvMap = (s, v) => [s - c, v - y - 0.25]; k.poly('glass', [[c - g, y + 0.25, d + 0.015], [c + g, y + 0.25, d + 0.015], ...arc(g, d + 0.015).reverse()], [0, 0, 1]); k.rgb = null; k.uvMap = null; if (lod < 2) { k.col = TRIM; k.box('paint', c - g, c + g, y + 0.2 + h * 0.42, y + 0.27 + h * 0.42, d + 0.01, d + 0.05, ['back']); k.box('paint', c - 0.025, c + 0.025, y + 0.25, ys + g, d + 0.01, d + 0.04, ['back']); k.col = null; }
}
/** the tower over the corner: it stands on both fronts and the window between, flares at the foot, then rises almost straight to a flat molded top (photograph of LP-1041) */
function cornerTower(k: Kit, oy: number, t: FacadeTools, y0: number, h: number) {
  const on = (a: P2, b: P2, s: number): P2 => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [a[0] + ((b[0] - a[0]) * s) / L, a[1] + ((b[1] - a[1]) * s) / L]; }, p = on(N0, E1, 5.3), q = on(W0, W1, 5.4), base: P2[] = [p, N0, W0, q, [q[0] + p[0] - (N0[0] + W0[0]) / 2, q[1] + p[1] - (N0[1] + W0[1]) / 2]];
  const m: P2 = [base.reduce((v, c) => v + c[0], 0) / 5, base.reduce((v, c) => v + c[1], 0) / 5], ring = (f: number): P2[] => base.map((c) => [m[0] + (c[0] - m[0]) * f, m[1] + (c[1] - m[1]) * f]), T: [number, number][] = [[1, 0], [0.86, 0.9], [0.78, 2.4], [0.7, h - 0.5]]; k.resetState();
  const wall = (a: P2[], b: P2[], ya: number, yb: number, mat: MatKey) => a.forEach((c, i) => { const j = (i + 1) % 5, f = t.frameFor(c, a[j], oy); k.f = f.fr; const at = (v: P2, y: number): [number, number, number] => [(v[0] - c[0]) * f.fr.tx + (v[1] - c[1]) * f.fr.tz, y, (v[0] - c[0]) * f.fr.nx + (v[1] - c[1]) * f.fr.nz]; k.strip(mat, [at(c, ya), at(a[j], ya)], [at(b[i], yb), at(b[j], yb)]); });
  k.grime = 0.95; for (let i = 0; i + 1 < T.length; i++) wall(ring(T[i][0]), ring(T[i + 1][0]), y0 + T[i][1], y0 + T[i + 1][1], 'slate'); k.col = TRIM; const e = ring(0.7), g = ring(0.79); wall(e, g, y0 + h - 0.5, y0 + h - 0.2, 'paint'); wall(g, g, y0 + h - 0.2, y0 + h + 0.12, 'paint'); k.rgb = [0.1, 0.1, 0.1]; k.worldPoly('roof', g.map(([x, z]) => [x, oy + y0 + h + 0.12, z] as [number, number, number]), [0, 1, 0]); k.rgb = null; k.col = null;
}
/** the one-window chamfer is too narrow for the grammar's bays: a plain pale strip with its windows, drawn here with the towers and quoins */
function extras(k: Kit, oy: number, lod: 0 | 1 | 2, t: FacadeTools) {
  const c = t.frameFor(N0, W0, oy); k.f = c.fr; k.resetState(); let y = 0;
  F.forEach((h, i) => { k.grime = 0.95; if (!i) { k.wall('brick_paint', 0, c.L, -0.5, h); y += h; return; }
    const w = 0.42, m = c.L / 2, hole = { s0: m - w, s1: m + w, y0: y + 0.55, y1: y + h - 0.6, arch: false }; t.wallWithHoles(k, MARBLE, 0, c.L, y, y + h, [hole]); k.grime = 0.6;
    k.poly(MARBLE, [[hole.s0, hole.y0, 0], [hole.s0, hole.y0, -0.2], [hole.s0, hole.y1, -0.2], [hole.s0, hole.y1, 0]], [1, 0, 0]); k.poly(MARBLE, [[hole.s1, hole.y0, -0.2], [hole.s1, hole.y0, 0], [hole.s1, hole.y1, 0], [hole.s1, hole.y1, -0.2]], [-1, 0, 0]); k.poly(MARBLE, [[hole.s0, hole.y1, 0], [hole.s0, hole.y1, -0.2], [hole.s1, hole.y1, -0.2], [hole.s1, hole.y1, 0]], [0, -1, 0]); k.poly(MARBLE, [[hole.s0, hole.y0, -0.2], [hole.s0, hole.y0, 0], [hole.s1, hole.y0, 0], [hole.s1, hole.y0, -0.2]], [0, 1, 0]);
    k.rgb = t.glassRGB(i === 2 || i === 5, 0.3 + i * 0.1, w, 1.1, hole.y1 - hole.y0); k.uvMap = (s, v) => [s - m, v - hole.y0]; k.wall('glass', hole.s0, hole.s1, hole.y0, hole.y1, -0.19); k.rgb = null; k.uvMap = null; k.grime = 0.9; k.box(MARBLE, 0, c.L, y + h - 0.22, y + h, 0, 0.1, ['back', 'left', 'right'], 1, 0.6); y += h; });
  k.grime = 0.8; k.box('paint', -0.4, c.L + 0.4, WALL_H, WALL_H + CORN, 0, 0.95, ['back'], 1, 0.5);
  // quoined strips that set off the pavilions: pairs of rusticated piers up the marble
  for (const [a, b, at] of [[W0, W1, [0.38, 5.2, 11.9, 18.6, 25.2, 30.0]], [E1, N0, [0.38, 5.9, 11.2, 23.9, 29.2, 34.8]]] as [P2, P2, number[]][]) {
    const q = t.frameFor(a, b, oy); k.f = q.fr; k.resetState();
    for (const s0 of at) { const s = Math.min(q.L - 0.36, s0); if (lod === 2) { k.grime = 0.8; k.wall(MARBLE, s - 0.3, s + 0.3, F[0], WALL_H, 0.02); continue; } for (let y = F[0]; y < WALL_H - 0.2; y += 0.62) { k.grime = 0.84; k.box(MARBLE, s - 0.34, s + 0.34, y, y + 0.56, 0, 0.17, ['back', 'top']); } }
  }
  // the pavilions stand forward: an entablature over each storey of theirs, columns between their windows on the first two, a pediment at the middle
  for (const [a, b, cs, spans] of [[W0, W1, BWAY, [[0.05, 5.55, 2, 0], [11.55, 18.95, 3, 1], [24.85, 30.35, 2, 0]]], [E1, N0, W31, [[0.05, 6.25, 2, 0], [10.85, 24.25, 5, 1], [28.85, 35.1, 2, 0]]]] as [P2, P2, number[], number[][]][]) {
    const q = t.frameFor(a, b, oy); k.f = q.fr; k.resetState(); let y = F[0];
    for (let i = 1; i < F.length; i++) { for (const [s0, s1, , mid] of spans) {
      const e1 = Math.min(q.L, s1); k.grime = 0.88; k.box(MARBLE, s0, e1, y + F[i] - 0.42, y + F[i], 0, 0.42, ['back'], 1, 0.45); k.box(MARBLE, s0, e1, y, y + 0.34, 0, 0.3, ['back', 'bottom']);
      if (lod < 2 && i < 3) for (let c = 0, w = cs.filter((v) => v > s0 && v < e1); c <= w.length; c++) { const s = !c ? s0 + 0.55 : c === w.length ? e1 - 0.55 : (w[c - 1] + w[c]) / 2; k.cyl(MARBLE, s, 0.22, y + 0.34, y + F[i] - 0.42, 0.17, 0.14, 7, [false, false]); }
      if (i === 2) { const m = (s0 + e1) / 2, w = mid ? 1.9 : 1.45, y2 = y + F[i]; k.poly(MARBLE, [[m - w, y2, 0.4], [m + w, y2, 0.4], [m, y2 + 0.85, 0.4]], [0, 0, 1]); k.strip(MARBLE, [[m - w, y2, 0], [m, y2 + 0.85, 0]], [[m - w, y2, 0.4], [m, y2 + 0.85, 0.4]], true); k.strip(MARBLE, [[m, y2 + 0.85, 0], [m + w, y2, 0]], [[m, y2 + 0.85, 0.4], [m + w, y2, 0.4]], true); }
    } y += F[i]; }
  }
  // thin architraves on a flat wall; the third and fourth rows' openings end in a shallow curve, the top row's in a full arch with a molded rim
  if (lod < 2) for (const [a, b, cs] of [[W0, W1, BWAY], [E1, N0, W31]] as [P2, P2, number[]][]) { k.f = t.frameFor(a, b, oy).fr; k.resetState(); let y = F[0];
    for (let i = 1; i < F.length; i++) { const ya = y + 0.55, yb = y + F[i] - (i < 5 ? 0.6 : 0.35), w = 0.525; for (const c of cs) { k.grime = 0.97; const spring = i < 5 ? yb : yb - w; for (const e of [-1, 1]) k.box(MARBLE, c + e * (w + 0.07) - 0.07, c + e * (w + 0.07) + 0.07, ya, spring, 0, 0.055, ['back', 'bottom']); k.box(MARBLE, c - w - 0.2, c + w + 0.2, ya - 0.12, ya, 0, 0.13, ['back'], 1, 0.6);
        const N = 8, arc = (R: number, up: number, d: number): [number, number, number][] => Array.from({ length: N + 1 }, (_, j) => { const u = (2 * j) / N - 1; return i === 5 ? [c - Math.cos((Math.PI * j) / N) * R, spring + Math.sin((Math.PI * j) / N) * R, d] : [c + u * R, yb - 0.2 * u * u + up, d]; });
        if (i < 3) k.box(MARBLE, c - w - 0.22, c + w + 0.22, yb, yb + 0.2, 0, 0.12, ['back'], 1, 0.6); else { if (i < 5) { k.strip(MARBLE, arc(w, 0, -0.03), Array.from({ length: N + 1 }, (_, j): [number, number, number] => [c + ((2 * j) / N - 1) * w, yb + 0.01, -0.03])); } const o = i === 5 ? 0.16 : 0.2; k.strip(MARBLE, i === 5 ? arc(w, 0, 0.07) : arc(w + 0.12, 0.01, 0.07), i === 5 ? arc(w + o, 0, 0.07) : arc(w + 0.12, o, 0.07)); k.grime = 0.8; k.strip(MARBLE, i === 5 ? arc(w + o, 0, 0.07) : arc(w + 0.12, o, 0.07), i === 5 ? arc(w + o, 0, 0) : arc(w + 0.12, o, 0)); } }
      y += F[i]; } k.resetState(); }
  // the towers: one on the corner, one over the middle of each front
  const yT = WALL_H + CORN; cornerTower(k, oy, t, yT, MANS + 2.7); tower(k, oy, lod, t, W0, W1, 11.9, 18.6, yT, MANS + 1.5, { draw: 0.95, dormer: false }); tower(k, oy, lod, t, E1, N0, 11.2, 23.9, yT, MANS + 0.9, { draw: 0.95, dormer: false });
  // the dormers: a great hooded one on each tower face, small arched ones between, a round one over every gap
  for (const [a, b, big, small, eyes] of [[W0, W1, [2.9, 15.25], [6.9, 10.1, 20.3, 23.5, 27.6], [8.5, 21.9]], [E1, N0, [32.2, 17.55], [1.9, 4.4, 7.4, 9.7, 25.5, 27.8], [3.1, 8.5, 26.6]]] as [P2, P2, number[], number[], number[]][]) { k.f = t.frameFor(a, b, oy).fr; for (const c of big) hooded(k, lod, t, c, yT + 0.25, 2.0, 3.6, -0.1); for (const c of small) hooded(k, lod, t, c, yT + 0.35, 1.0, 1.95, -0.25);
    if (lod < 2) for (const c of eyes) { k.resetState(); k.col = TRIM; k.lathe('paint', [c, yT + 3.4, -1.15], [0, 0, 1], [[0.62, 0], [0.62, 0.42], [0.42, 0.5]], 14, [false, false]); k.col = [0.03, 0.035, 0.04]; k.lathe('paint', [c, yT + 3.4, -0.75], [0, 0, 1], [[0.43, 0], [0.01, 0.003]], 14, [false, false]); k.col = null; } }
  // THE GRAND, a painted sheet-metal blade on each front, and a small board over the lobby door
  for (const [a, b, s] of [[W0, W1, 11.5], [E1, N0, 23.4]] as [P2, P2, number][]) {
    const q = t.frameFor(a, b, oy), y0 = 8.2, y1 = 19.4, d0 = 0.5, d1 = 1.75, f = q.fr; k.f = f; k.resetState(); k.col = [0.3, 0.035, 0.03]; k.box('roofkit', s - 0.12, s + 0.12, y0, y1, d0, d1, ['left', 'right'], 0.95, 0.8);
    for (const e of [-1, 1]) { const dd = e > 0 ? d1 : d0; k.f = { ox: f.ox + f.tx * (s + e * 0.12) + f.nx * dd, oy: f.oy, oz: f.oz + f.tz * (s + e * 0.12) + f.nz * dd, tx: -e * f.nx, tz: -e * f.nz, nx: e * f.tx, nz: e * f.tz }; k.col = [0.3, 0.035, 0.03]; k.grime = 0.9; k.wall('roofkit', 0, d1 - d0, y0, y1, 0); k.col = [0.6, 0.55, 0.44]; k.grime = 1; [...'THE GRAND'].forEach((c, i) => { if (c === ' ') return; k.col = [0.6, 0.55, 0.44]; line(k, c, (d1 - d0) / 2, y1 - 1.2 - i * 1.18, 0.012, 0.85, 1, 0.2); tubes(k, c, (d1 - d0) / 2, y1 - 1.2 - i * 1.18, 0.07, 0.85, 1); }); }
    k.f = f; k.resetState(); if (lod < 2) for (const y of [y0 + 1, (y0 + y1) / 2, y1 - 1]) { k.grime = 0.7; k.bar('iron', [s, y, 0], [s, y, d0], 0.07); k.bar('iron', [s - 0.9, y + 0.8, 0], [s, y, d1 * 0.8], 0.03); k.bar('iron', [s + 0.9, y + 0.8, 0], [s, y, d1 * 0.8], 0.03); }
  }
  const NAVY: [number, number, number] = [0.03, 0.04, 0.1], BONE: [number, number, number] = [0.52, 0.5, 0.42];
  drawSign(k, oy, lod, t, { a: E1, b: N0, s: 6.4, y: 4.95, w: 3.4, h: 0.55, lines: ['TRANSIENT · WEEKLY'], style: 'board', ground: NAVY, ink: BONE });
  k.resetState(); roofOf(k, RING.map(([x, z]) => [-211 + (x + 211) * 0.88, -642 + (z + 642) * 0.88]), oy + TOP - 0.4);
}
const none = { floors: [{ kind: 'single', h: 0.1 }] as FloorSpec[], cornice: { h: 0, proj: 0 }, reveal: 0, faces: [] as FaceSpec[] };
const parts: BuildingSpec = { ...none, id: 'tl_grand_top', name: 'Old Grand Hotel, towers', address: '1232 Broadway', gameId: 3743, bbox: BOX, seat: SEAT, roofH: TOP, tint: TINT, build: withFar(extras), ownFar: true, proxy: shadowOf(extras) };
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
