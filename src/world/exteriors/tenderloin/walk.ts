/**
 * The landmarks of the opening walk, Broadway from W 28th to W 30th. After the Landmarks Commission's reports LP-1039 (Gilsey House, with a
 * photograph of the 1970s that also shows the Breslin's corner) and LP-2097 (the Breslin, Johnston and Baudouine buildings).
 *   Gilsey House (3313, 1871): cast iron gone dark and rusty, wide three-part windows, a tall mansard, the corner tower with its clock.
 *   Hotel Breslin (3348, 1904): two storeys of banded stone, red brick, a pale round corner, a sheet-metal blade sign.
 *   Johnston Building (1153, 1903): limestone, paired windows, a round corner under a ribbed dome.
 *   Baudouine Building (3781, 1896): twenty-six feet wide on Broadway, with a small temple on the roof.
 */
import type { BuildingSpec, FaceSpec, FacadeTools, FloorSpec } from '../facade';
import type { Kit, MatKey } from '../kit';
import { letters } from '../props';
import { bell, corniceJoint, cresting, litRooms, mansard, roofOf, shadowOf, withFar, type Lod, type P2, type V3 } from './roofs';
import { hooded } from './grand';
import { pierced, rect, type Skin } from './mason';
import { drawSign, line, tubes } from './signs';

const LIME: MatKey = 'limestone_smooth';
const boxOf = (p: P2[]): BuildingSpec['bbox'] => [Math.min(...p.map((v) => v[0])), Math.max(...p.map((v) => v[0])), Math.min(...p.map((v) => v[1])), Math.max(...p.map((v) => v[1]))];
const none = { floors: [{ kind: 'single', h: 0.1 }] as FloorSpec[], cornice: { h: 0, proj: 0 }, reveal: 0, faces: [] as FaceSpec[] };
const st = (a: P2, b: P2, o: Partial<FaceSpec> = {}): FaceSpec => ({ a, b, kind: 'street', margin: 0.7, hipA: true, hipB: true, ...o });
const round = (p: P2[]): FaceSpec[] => p.slice(0, -1).map((a, i) => ({ a, b: p[i + 1], kind: 'corner' as const }));
const door = (s: number, kindId: number, w = 0.95) => ({ s, w, kindId });
type Build = NonNullable<BuildingSpec['build']>;
/** `cut`: a round corner's own segments, listed as street walls: the shell cutter only follows those, and left the old corner standing */
const part = (id: string, of: BuildingSpec, roofH: number, build: Build, cut: P2[] = []): BuildingSpec => ({ ...none, faces: cut.slice(0, -1).map((a, i) => ({ a, b: cut[i + 1], kind: 'street' as const })), id, name: `${of.name}, top and signs`, address: of.address, gameId: of.gameId, bbox: of.bbox, collapse: of.collapse, seat: of.seat, tint: of.tint, roofH, build: withFar(build), ownFar: true, proxy: shadowOf(build) });
/** a sheet-metal blade with its letters stacked, standing out from a front at s */
export function blade(k: Kit, t: FacadeTools, oy: number, lod: Lod, a: P2, b: P2, s: number, y0: number, y1: number, word: string, ground: V3, ink: V3, wide = 1.35, lit = false) {
  const { fr } = t.frameFor(a, b, oy), d0 = 0.5, d1 = d0 + wide, n = word.length, pitch = (y1 - y0 - 0.6) / n; k.f = fr; k.resetState(); k.col = ground; k.box('roofkit', s - 0.13, s + 0.13, y0, y1, d0, d1, ['left', 'right'], 0.95, 0.8);
  for (const e of [-1, 1]) { const dd = e > 0 ? d1 : d0; k.f = { ox: fr.ox + fr.tx * (s + e * 0.13) + fr.nx * dd, oy: fr.oy, oz: fr.oz + fr.tz * (s + e * 0.13) + fr.nz * dd, tx: -e * fr.nx, tz: -e * fr.nz, nx: e * fr.tx, nz: e * fr.tz }; k.col = ground; k.grime = 0.9; k.wall('roofkit', 0, wide, y0, y1, 0); k.col = ink; k.grime = 1; [...word].forEach((c, i) => { if (c === ' ') return; k.col = ink; line(k, c, wide / 2, y1 - 0.3 - (i + 0.86) * pitch, 0.012, pitch * 0.72, wide * 0.8, 0.19); if (lit) tubes(k, c, wide / 2, y1 - 0.3 - (i + 0.86) * pitch, 0.07, pitch * 0.72, wide * 0.8); }); }
  k.f = fr; k.resetState(); if (lod < 2) for (let y = y0 + 1; y < y1; y += 4.5) { k.grime = 0.7; k.bar('iron', [s, y, 0], [s, y, d0], 0.07); for (const e of [-0.9, 0.9]) k.bar('iron', [s + e, y + 0.8, 0], [s, y, d1 * 0.8], 0.03); }
}

// ---------------------------------------------------------------- Gilsey House
const GA: P2 = [-185.69, -536.27], GB: P2 = [-179.86, -521.29], GC: P2 = [-176.33, -517.93], GD: P2 = [-161.8, -517.79], GE: P2 = [-156.33, -520.1], GF: P2 = [-134.12, -520.14], GG: P2 = [-134.26, -546.94], GH: P2 = [-161.91, -546.89], GI: P2 = [-176.31, -536.29];
const GR: P2[] = [GA, GB, GC, GD, GE, GF, GG, GH, GI], GH_: number[] = [4.9, 4.3, 4.2, 4.1, 3.9], G_WALL = GH_.reduce((a, b) => a + b, 0), G_CORN = 1.3, G_MAN = 8.8, G_TOP = G_WALL + G_CORN + G_MAN;
const RUST: V3 = [0.096, 0.077, 0.064], G_TINT: BuildingSpec['tint'] = { paint: RUST, slate: [0.75, 0.72, 0.72], stone: [0.4, 0.4, 0.42], shopfront: [0.6, 0.5, 0.45], brick: [0.55, 0.66, 0.78], brick_paint: [0.75, 0.62, 0.6] };
const gilsey: BuildingSpec = {
  id: 'tl_gilsey', name: 'Gilsey House', address: '1200 Broadway', gameId: 3313, bbox: boxOf(GR), seat: GR, tint: G_TINT, heads: 'hood', crown: 'bracket', blades: [], phase: 1, reveal: 0.36, lit: litRooms(5),
  floors: [{ kind: 'shop', h: GH_[0], mat: 'brick_paint', trim: 'paint', courseAbove: 0.35 }, ...[1, 2, 3].map((i): FloorSpec => ({ kind: 'single', h: GH_[i], mat: 'paint', trim: 'paint', w: 2.5, sill: 0.6, head: GH_[i] - 0.95, surround: false })), { kind: 'arched', h: GH_[4], mat: 'paint', trim: 'paint', w: 2.2, sill: 0.55, head: GH_[4] - 0.45, surround: false }],
  cornice: { h: G_CORN, proj: 1.0 }, roofH: G_TOP,
  faces: [st(GA, GB, { bay: 3.65, shopBay: 5, doors: [door(15.15, 8)] }), st(GB, GC, { bay: 3.6, margin: 0.5, shopBay: 4.8 }), st(GC, GD, { bay: 3.4, shopBay: 4.3 }), st(GD, GE, { bay: 4.6, margin: 0.6, shopBay: 5.9 }), st(GE, GF, { bay: 3.5, shopBay: 4.4, doors: [door(3.86, 0)] })],
  lots: [{ a: GF, b: GG, from: 0 }, { a: GG, b: GH, from: 0 }, { a: GH, b: GI, from: 0 }, { a: GI, b: GA, from: 17 }],
};
/** the iron front after the LPC's 1970s photograph: pairs of columns on pedestals between the bays, two slim mullions that make each window three, an entablature
 *  that breaks forward over every pair, a pediment over the middle bay. Too fine for the grammar, so drawn here over its walls and windows */
function gilseyIron(k: Kit, oy: number, lod: Lod, t: FacadeTools) {
  for (const f of gilsey.faces) {
    const { fr, L } = t.frameFor(f.a, f.b, oy), m = f.margin ?? 0.7, n = Math.max(1, Math.round((L - 2 * m) / f.bay!)), bw = (L - 2 * m) / n, mid = n >> 1; k.f = fr; let y = GH_[0];
    for (let i = 1; i < 5; i++) { const h = GH_[i], top = y + h, sill = y + (i < 4 ? 0.6 : 0.55), head = y + h - (i < 4 ? 0.95 : 0.45), w = i < 4 ? 1.25 : 1.1; k.resetState();
      if (lod === 2) { k.grime = 0.9; for (let j = 0; j <= n; j++) { const s = m + j * bw; k.wall('paint', Math.max(0, s - 0.45), Math.min(L, s + 0.45), y, top - 0.55, 0.3); } k.grime = 0.75; k.wall('paint', 0, L, top - 0.55, top, 0.42); y = top; continue; }
      if (i < 4) { k.grime = 0.8; k.box('paint', 0, L, top - 0.62, top - 0.2, 0, 0.3, ['back', 'top'], 1, 0.7); k.grime = 0.9; k.box('paint', -0.1, L + 0.1, top - 0.2, top, 0, 0.52, ['back'], 1, 0.45); }
      for (let j = 0; j <= n; j++) { const c = m + j * bw; if (i < 4) { k.grime = 0.95; k.box('paint', Math.max(0, c - 0.5), Math.min(L, c + 0.5), top - 0.64, top - 0.18, 0, 0.47, ['back'], 1, 0.6); }
        for (const e of [-0.25, 0.25]) { const s = c + e; if (s < 0.2 || s > L - 0.2) continue; k.grime = 0.85; k.box('paint', s - 0.2, s + 0.2, y, y + 0.62, 0, 0.46, ['back', 'bottom'], 1, 0.7); k.grime = 1; k.cyl('paint', s, 0.25, y + 0.62, top - 0.86, 0.135, 0.115, 8, [false, false]); k.box('paint', s - 0.19, s + 0.19, top - 0.88, top - 0.62, 0.04, 0.44, ['back', 'top'], 1, 0.7); } }
      for (let j = 0; j < n; j++) { const c = m + (j + 0.5) * bw; k.grime = 0.8; for (const e of [-0.66, 0.66]) k.box('paint', c + e - 0.075, c + e + 0.075, sill, i < 4 ? head : head - w + Math.sqrt(w * w - 0.55), -0.32, -0.04, ['back', 'bottom', 'top'], 0.9, 0.9);
        if (j === mid && i < 4 && n > 1) { const u = 1.35, v = head + 0.08; k.grime = 0.95; k.poly('paint', [[c - u, v, 0.34], [c + u, v, 0.34], [c, v + 0.62, 0.34]], [0, 0, 1]); k.strip('paint', [[c - u, v, 0], [c, v + 0.62, 0]], [[c - u, v, 0.34], [c, v + 0.62, 0.34]], true); k.strip('paint', [[c, v + 0.62, 0], [c + u, v, 0]], [[c, v + 0.62, 0.34], [c + u, v, 0.34]], true); } }
      y = top; }
  }
  k.resetState();
}
const gilseyTop = part('tl_gilsey_top', gilsey, G_TOP, (k, oy, lod, t) => {
  gilseyIron(k, oy, lod, t);
  const run = [GA, GB, GC, GD, GE, GF], y0 = G_WALL + G_CORN, q = mansard(k, oy, lod, t, run, y0, G_MAN, 1.9, { every: 3.5, rows: 2, w: 2.0, tall: 2.5, skip: (e) => e === 1 });
  for (const p of [GB, GC, GD, GE]) corniceJoint(k, oy, p, G_WALL, G_CORN, 1.0);
  // the corner tower: slate to a flat top with cresting, a hooded pair of windows, the clock over them
  const { fr, L } = t.frameFor(GB, GC, oy), m = L / 2, yc = y0 + 8.1; bell(k, oy, lod, t, GB, GC, -0.9, L + 0.9, y0, G_MAN + 3.9, 6.4, 1.6); k.f = fr; hooded(k, lod, t, m, y0 + 0.35, 2.5, 4.3, 0.35);
  if (lod < 2) { k.resetState(); k.grime = 0.9; k.box('paint', m - 1.7, m + 1.7, y0 + 3.1, y0 + 3.45, 0, 0.75, ['back']); k.poly('paint', [[m - 1.75, y0 + 4.55, 0.6], [m + 1.75, y0 + 4.55, 0.6], [m, y0 + 5.6, 0.6]], [0, 0, 1]); for (const e of [-1, 1]) k.strip('paint', e < 0 ? [[m - 1.75, y0 + 4.55, 0.6], [m, y0 + 5.6, 0.6]] : [[m, y0 + 5.6, 0.6], [m + 1.75, y0 + 4.55, 0.6]], e < 0 ? [[m - 1.75, y0 + 4.55, -0.6], [m, y0 + 5.6, -0.6]] : [[m, y0 + 5.6, -0.6], [m + 1.75, y0 + 4.55, -0.6]]); for (const e of [-1.45, 1.45]) k.cyl('paint', m + e, 0.5, y0 + 0.3, y0 + 3.1, 0.13, 0.11, 8, [false, false]); }
  k.f = fr; k.resetState(); k.grime = 0.8; const rim: MatKey = 'paint'; k.lathe(rim, [m, yc, -0.95], [0, 0, 1], [[1.35, 0], [1.35, 0.55], [1.12, 0.62]], lod ? 16 : 24, [false, false]);
  k.col = [0.55, 0.52, 0.42]; k.lathe('globe', [m, yc, -0.42], [0, 0, 1], [[1.13, 0], [0.01, 0.005]], lod ? 16 : 24, [false, false]);
  k.col = [0.03, 0.03, 0.03]; if (lod < 2) for (const [an, r, w] of [[-0.98, 0.6, 0.09], [1.05, 0.9, 0.06]]) { const x = Math.sin(an) * r, y = Math.cos(an) * r, u = (Math.cos(an) * w) / 2, v = (Math.sin(an) * w) / 2; k.poly('roofkit', [[m - u, yc + v, -0.39], [m + u, yc - v, -0.39], [m + x + u, yc + y - v, -0.39], [m + x - u, yc + y + v, -0.39]], [0, 0, 1]); }
  cresting(k, 0.4, L - 0.4, y0 + G_MAN + 3.9, -1.1, lod); if (lod < 2) { k.resetState(); k.grime = 0.7; for (let s = 0.4; s < L - 0.3; s += 0.42) { k.bar('iron', [s, y0 + G_MAN + 4.0, -1.1], [s, y0 + G_MAN + 5.0, -1.1], 0.03); k.bar('iron', [s, y0 + G_MAN + 4.62, -1.1], [s + 0.2, y0 + G_MAN + 4.85, -1.1], 0.025); } }
  // chimney piers through the mansard
  for (const [a, b, at] of [[GA, GB, [0.7, 5.5, 10.6]], [GC, GD, [13.6]], [GE, GF, [6.6, 15.4, 21.4]]] as [P2, P2, number[]][]) { k.f = t.frameFor(a, b, oy).fr; k.resetState(); k.grime = 0.8; for (const s of at) { k.box('paint', s - 0.45, s + 0.45, y0, y0 + G_MAN + 1.6, -1.6, 0.05, ['bottom']); if (lod < 2) k.box('paint', s - 0.6, s + 0.6, y0 + G_MAN + 1.6, y0 + G_MAN + 1.95, -1.75, 0.2, []); } }
  k.resetState(); roofOf(k, [...q, GG, GH, GI], oy + G_TOP - 0.15);
  drawSign(k, oy, lod, t, { a: GA, b: GB, s: 8, y: 5.0, w: 13.5, h: 0.95, lines: ['CARAVANETTE IMPORTS RATTAN'], style: 'board', ground: [0.4, 0.36, 0.27], ink: [0.05, 0.1, 0.06], out: 0.56 });
});

// ---------------------------------------------------------------- Hotel Breslin
const BA: P2 = [-141.45, -499.94], BB: P2 = [-166.9, -499.94], BC: P2 = [-169.87, -494.73], BD: P2 = [-160.34, -469.88], BR: P2[] = [BB, [-168.58, -500.32], [-169.79, -499.69], [-170.71, -498.92], [-171.15, -497.27], [-170.83, -495.97], BC];
const B_H = 49.1, bf = (B_H - 4.6 - 4.1 - 1.9) / 10, B_TINT: BuildingSpec['tint'] = { brick: [0.7, 0.72, 0.76] /* (building research 1: purple-gray in the shade, a duller, darker red-brown) */, limestone: [0.84, 0.82, 0.78], [LIME]: [0.82, 0.8, 0.76], stone: [1.75, 1.95, 2.25], paint: [0.2, 0.24, 0.2], shopfront: [0.55, 0.45, 0.5] };
const bFloors = (wall: MatKey): FloorSpec[] => [{ kind: 'shop', h: 4.6, mat: 'stone', trim: LIME, courseAbove: 0.3 }, { kind: 'single', h: 4.1, mat: 'limestone', trim: LIME, w: 1.35, sill: 0.8, head: 3.3, surround: false, courseAbove: 0.45 }, ...Array.from({ length: 10 }, (_, i): FloorSpec => ({ kind: 'single', h: bf, mat: i === 9 ? LIME : wall, trim: LIME, w: 1.2, sill: 0.75, head: bf - 0.66, surround: false, ...(i === 8 ? { courseAbove: 0.45 } : i === 1 ? { courseAbove: 0.3 } : {}) }))];
const bBase = { address: '1186 Broadway', gameId: 3348, collapse: 'faces' as const, seat: [BA, ...BR, BD], tint: B_TINT, heads: 'frame' as const, crown: 'corbel' as const, cornice: { h: 1.9, proj: 1.05, frieze: LIME, corbel: LIME, cap: 'paint' as MatKey }, roofH: B_H, reveal: 0.24, blades: [], phase: 3, lit: litRooms(9, 1.35) };
const breslin: BuildingSpec = { ...bBase, id: 'tl_breslin', name: 'Hotel Breslin', bbox: boxOf([BA, ...BR, BD]), floors: bFloors('brick'),
  faces: [st(BA, BB, { bay: 2.42, shopBay: 4.2, doors: [door(2.68, 3), door(9.8, 6), door(17.02, 13, 1.6)] }), st(BC, BD, { bay: 2.8, shopBay: 4.3, doors: [door(3.32, 4), door(16.63, 8), door(25.69, 2)] })],
  lots: [{ a: [-141.44, -497.55], b: BA, from: 10.6 }, { a: [-119, -470.53], b: [-119.09, -497.56], from: 20 }] };
const breslinCorner: BuildingSpec = { ...bBase, id: 'tl_breslin_corner', name: 'Hotel Breslin, corner', bbox: boxOf(BR), floors: bFloors(LIME).slice(0, 2), cornice: { h: 0, proj: 0 }, faces: round(BR) }; // (over the iron rail it is terra(), three windows wide)
const PALE: Skin = { m: LIME, c: [0.84, 0.81, 0.76] };
/** after the photograph in LP-2097 (2001, the walls as built): a strip of pale terracotta up every line of windows with a molded panel under each, brackets over the fourth storey, bathroom windows in the
 *  brick between, and the round corner in full: three windows to a storey between piers, an attic drum and a small copper dome */
function terra(k: Kit, oy: number, lod: Lod, t: FacadeTools) {
  const y0 = 8.7, top = y0 + 9 * bf - 0.45, sill = 0.75, head = bf - 0.66;
  for (const [a, b, bay, near] of [[BA, BB, 2.42, 1], [BC, BD, 2.8, 0]] as [P2, P2, number, number][]) {
    const { fr, L } = t.frameFor(a, b, oy), n = Math.max(1, Math.round((L - 1.4) / bay)), bw = (L - 1.4) / n; k.f = fr; k.resetState(); k.col = PALE.c;
    { const s = near ? L - 0.62 : 0; for (let y = y0, i = 0; y < top; y += 0.62, i++) { k.grime = 0.88 + 0.03 * (i % 3); if (lod === 2) { k.wall(LIME, s, s + 0.62, y0, top, 0.02); break; } k.box(LIME, s, s + 0.62, y, y + 0.57, 0, 0.09, ['back', 'top']); } } // the pale edge beside the round corner
    for (let i = 0; i < n; i++) { const c = 0.7 + (i + 0.5) * bw; k.col = PALE.c; k.grime = 0.95;
      for (const e of [-0.73, 0.73]) if (lod === 2) k.wall(LIME, c + e - 0.13, c + e + 0.13, y0, top, 0.02); else k.box(LIME, c + e - 0.13, c + e + 0.13, y0, top, 0, 0.09, ['back', 'bottom']);
      for (let j = 0; j < 9; j++) { const ya = j ? y0 + (j - 1) * bf + head : y0, yb = y0 + j * bf + sill; k.grime = 0.95; if (lod === 2) k.wall(LIME, c - 0.6, c + 0.6, ya, yb, 0.02); else { k.box(LIME, c - 0.6, c + 0.6, ya, yb, 0, 0.045, ['back', 'bottom', 'left', 'right']); k.box(LIME, c - 0.68, c + 0.68, yb - 0.12, yb, 0, 0.15, ['back'], 1, 0.6); if (j) { k.grime = 0.62; k.wall(LIME, c - 0.44, c + 0.44, ya + 0.3, yb - 0.26, 0.05); k.grime = 0.95; k.poly(LIME, [[c, ya + 0.38, 0.09], [c + 0.3, (ya + yb) / 2, 0.06], [c, yb - 0.34, 0.09], [c - 0.3, (ya + yb) / 2, 0.06]], [0, 0, 1]); } } }
      { const y = y0 + 2 * bf; k.grime = 0.9; k.box(LIME, c - 0.86, c + 0.86, y - 0.3, y + 0.02, 0, lod === 2 ? 0.2 : 0.36, ['back'], 1, 0.5); if (lod < 2) for (const e of [-0.68, 0.68]) k.box(LIME, c + e - 0.14, c + e + 0.14, y - 0.95, y - 0.3, 0, 0.27, ['back', 'top'], 1, 0.6); }
      if (lod < 2 && i < n - 1 && i % 3 !== 1) for (let j = 2; j < 9; j++) { const s = c + bw / 2, y = y0 + j * bf + 1.15; k.col = PALE.c; k.grime = 0.85; k.box(LIME, s - 0.27, s + 0.27, y - 0.1, y, 0, 0.08, ['back']); k.col = [0.1, 0.09, 0.075]; k.wall('paint', s - 0.24, s + 0.24, y, y + 1.08, 0.012); k.col = null; k.rgb = t.glassRGB(false, (i * 0.37 + j * 0.61) % 1, 0.19, 99, 0); k.uvMap = (q, v) => [q - s, v - y]; k.wall('glass', s - 0.19, s + 0.19, y + 0.05, y + 1.03, 0.02); k.rgb = null; k.uvMap = null; }
    } k.col = null; }
  // ---- the round corner
  const [p, q, w] = [BR[0], BR[3], BR[BR.length - 1]], u = 2 * (p[0] * (q[1] - w[1]) + q[0] * (w[1] - p[1]) + w[0] * (p[1] - q[1])), sq = (v: P2) => v[0] * v[0] + v[1] * v[1];
  const cx = (sq(p) * (q[1] - w[1]) + sq(q) * (w[1] - p[1]) + sq(w) * (p[1] - q[1])) / u, cz = (sq(p) * (w[0] - q[0]) + sq(q) * (p[0] - w[0]) + sq(w) * (q[0] - p[0])) / u, R = Math.hypot(p[0] - cx, p[1] - cz), a0 = Math.atan2(p[1] - cz, p[0] - cx); let da = Math.atan2(w[1] - cz, w[0] - cx) - a0; const am = Math.atan2(q[1] - cz, q[0] - cx) - a0;
  const near = (v: number, s: number) => { while (v * s < 0) v += s * 2 * Math.PI; return v % (2 * Math.PI); }, dir = Math.abs(near(am, 1)) < Math.abs(near(da, 1)) ? 1 : -1; da = near(da, dir);
  const parts = [0.45, 1, 0.4, 1, 0.4, 1, 0.45], sum = parts.reduce((a, b) => a + b, 0), at = (v: number): P2 => [cx + Math.cos(a0 + da * v) * R, cz + Math.sin(a0 + da * v) * R], yT = B_H - 1.9; let v0 = 0;
  parts.forEach((e, i) => { const v1 = v0 + e / sum, { fr, L } = t.frameFor(at(v0), at(v1), oy), win = i % 2 === 1, m = L / 2, hw = Math.min(0.56, m - 0.12); v0 = v1; k.f = fr;
    pierced(k, t, lod, PALE, 0, L, y0, yT, win ? Array.from({ length: 10 }, (_, j) => rect(m - hw, m + hw, y0 + j * bf + sill, y0 + j * bf + head)) : [], { deep: 0.22, lit: 0.42 }); k.col = PALE.c;
    if (lod < 2) { if (win) for (let j = 1; j < 9; j++) { const ya = y0 + (j - 1) * bf + head, yb = y0 + j * bf + sill; k.grime = 0.62; k.wall(LIME, m - hw + 0.08, m + hw - 0.08, ya + 0.3, yb - 0.3, 0.012); k.grime = 0.95; k.poly(LIME, [[m, ya + 0.38, 0.06], [m + 0.3, (ya + yb) / 2, 0.025], [m, yb - 0.38, 0.06], [m - 0.3, (ya + yb) / 2, 0.025]], [0, 0, 1]); } else { k.grime = 0.95; k.box(LIME, m - 0.2, m + 0.2, y0 + 0.5, y0 + 9 * bf - 0.5, 0, 0.1, ['back']); } }
    for (const y of [y0 + 2 * bf, y0 + 9 * bf]) { k.grime = 0.9; k.box(LIME, -0.04, L + 0.04, y - 0.32, y, 0, 0.22, ['back', 'left', 'right'], 1, 0.5); } k.col = null; });
  k.f = { ox: cx, oy, oz: cz, tx: 1, tz: 0, nx: 0, nz: 1 }; k.resetState(); const seg = lod === 2 ? 10 : 24, up: V3 = [0, 1, 0]; k.col = PALE.c; k.grime = 0.9; k.lathe(LIME, [0, 0, 0], up, [[R, yT], [R + 0.25, yT + 0.45], [R + 0.7, yT + 1.1], [R + 0.95, yT + 1.35], [R + 0.95, yT + 1.6]], seg, [false, true]); k.lathe(LIME, [0, 0, 0], up, [[R - 0.15, yT + 1.6], [R - 0.15, B_H + 2.3], [R + 0.15, B_H + 2.4], [R + 0.15, B_H + 2.65]], seg, [false, true]); k.col = null;
  k.grime = 0.85; k.lathe('paint', [0, 0, 0], up, [[R, B_H + 2.65], [R * 0.97, B_H + 3.3], [R * 0.8, B_H + 4.3], [R * 0.5, B_H + 5.05], [R * 0.22, B_H + 5.35], [0.3, B_H + 5.8], [0.02, B_H + 6.1]], seg, [false, false]);
  if (lod < 2) for (const v of [0.18, 0.5, 0.82]) { const g = a0 + da * v, d: P2 = [Math.cos(g), Math.sin(g)], z = (e: number): P2 => [cx + d[0] * (R - 0.12) - d[1] * e, cz + d[1] * (R - 0.12) + d[0] * e], f = t.frameFor(z(dir * -0.45), z(dir * 0.45), oy); k.f = f.fr; k.col = [0.05, 0.05, 0.05]; k.wall('paint', 0, f.L, B_H + 0.45, B_H + 1.9, 0.04); k.col = PALE.c; k.box(LIME, -0.14, f.L + 0.14, B_H + 0.3, B_H + 0.45, 0, 0.16, ['back']); k.box(LIME, -0.14, f.L + 0.14, B_H + 1.9, B_H + 2.1, 0, 0.14, ['back']); k.col = null; }
  k.resetState();
}
const breslinSigns = part('tl_breslin_signs', breslin, B_H + 6, (k, oy, lod, t) => {
  terra(k, oy, lod, t);
  blade(k, t, oy, lod, BC, BD, 2.6, 11, 33.5, 'HOTEL BRESLIN', [0.05, 0.06, 0.085], [0.62, 0.56, 0.42], 1.6, true);
  drawSign(k, oy, lod, t, { a: BC, b: BD, s: 9.5, y: 4.0, w: 17, h: 1.15, lines: ['SLOW BY FIVE WATCHES'], style: 'board', ground: [0.55, 0.53, 0.46], ink: [0.05, 0.05, 0.055] });
  if (lod < 2) { k.f = t.frameFor(BC, BD, oy).fr; for (const [a, b] of BR.slice(0, -1).map((p, i) => [p, BR[i + 1]] as [P2, P2])) { const q = t.frameFor(a, b, oy); k.f = q.fr; cresting(k, 0, q.L, 8.7, 0.4, lod); } } // the iron rail over the second floor
}, BR);

// ---------------------------------------------------------------- Johnston Building
const JA: P2 = [-111.17, -421.93], JB: P2 = [-136.36, -421.94], JC: P2 = [-141.1, -417.8], JD: P2 = [-130.03, -391.46];
const JR: P2[] = [JB, [-137.29, -422.14], [-138.24, -422.09], [-139.15, -421.79], [-139.95, -421.27], [-140.58, -420.55], [-140.99, -419.69], [-141.18, -418.75], JC], J_H = 48.5, jf = (J_H - 4.9 - 1.7) / 11;
const J_TINT: BuildingSpec['tint'] = { limestone: [0.8, 0.79, 0.77], [LIME]: [0.84, 0.83, 0.8], paint: [0.11, 0.14, 0.11], stone: [1.3, 1.5, 1.7], shopfront: [0.7, 0.75, 1.0] };
const jBase = { address: '1170 Broadway', gameId: 1153, collapse: 'faces' as const, seat: [JA, ...JR, JD], tint: J_TINT, crown: 'corbel' as const, heads: 'lintel' as const, cornice: { h: 1.7, proj: 1.15, frieze: LIME, corbel: LIME, cap: 'paint' as MatKey }, roofH: J_H, reveal: 0.28, blades: [], phase: 5,
  floors: [{ kind: 'shop', h: 4.9, mat: LIME, trim: LIME, courseAbove: 0.35 }, ...Array.from({ length: 11 }, (_, i): FloorSpec => ({ kind: i === 8 ? 'arched' : 'paired', h: jf, mat: i < 2 ? 'limestone' : LIME, trim: LIME, w: i < 2 ? 1.55 : i === 8 ? 2.3 : 1.2, sill: i < 2 ? 0.5 : 0.75, head: jf - (i === 8 ? 0.35 : 0.65), surround: false, ...(i === 1 || i === 7 || i === 8 ? { courseAbove: 0.5 } : {}) }))] as FloorSpec[] };
const johnston: BuildingSpec = { ...jBase, id: 'tl_johnston', name: 'Johnston Building', bbox: boxOf([JA, ...JR, JD]), piers: { fromFloor: 3, toFloor: 8, mat: LIME, w: 0.6, proj: 0.14 },
  faces: [st(JA, JB, { bay: 4.8, shopBay: 4.8, doors: [door(2.96, 1), door(12.23, 13, 1.6), door(21.86, 5)] }), st(JC, JD, { bay: 5.4, shopBay: 5.4, doors: [door(4.76, 7), door(10.45, 2), door(23.81, 5)] })],
  lots: [{ a: JD, b: [-103.57, -391.45], from: 22.4 }] };
const johnstonCorner: BuildingSpec = { ...jBase, id: 'tl_johnston_corner', name: 'Johnston Building, corner', bbox: boxOf(JR), floors: jBase.floors.map((f) => ({ ...f, kind: f.kind === 'shop' ? 'shop' : 'single' as const, w: 1.2 })), faces: round(JR) };
const johnstonDome = part('tl_johnston_dome', johnston, J_H + 9, (k, oy, lod, t) => {
  const { fr } = t.frameFor(JR[4], JR[5], oy), o: V3 = [0.5, J_H, -3.3], seg = lod === 2 ? 10 : 20; k.f = fr; k.resetState(); k.grime = 0.9;
  k.lathe(LIME, o, [0, 1, 0], [[3.35, -0.4], [3.35, 1.6], [3.6, 1.7], [3.6, 2.0]], seg, [false, true]); k.grime = 0.8;
  k.lathe('paint', o, [0, 1, 0], [[3.3, 2.0], [3.2, 3.2], [2.8, 4.5], [2.1, 5.6], [1.2, 6.3], [0.75, 6.5], [0.75, 7.6], [0.9, 7.7], [0.45, 8.4], [0.05, 9.4]], seg, [false, false]);
  if (lod < 2) for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, at = (r: number, y: number): V3 => [o[0] + Math.cos(a) * r, o[1] + y, o[2] + Math.sin(a) * r]; k.bar('paint', at(3.33, 2), at(3.23, 3.2), 0.12); k.bar('paint', at(3.23, 3.2), at(2.83, 4.5), 0.12); k.bar('paint', at(2.83, 4.5), at(2.12, 5.6), 0.11); k.bar('paint', at(2.12, 5.6), at(1.2, 6.32), 0.1); }
  drawSign(k, oy, lod, t, { a: JC, b: JD, s: 14, y: 4.35, w: 21, h: 1.05, lines: ['LAMPKOWITZ LAMPS & SHADES'], style: 'board', ground: [0.36, 0.05, 0.04], ink: [0.62, 0.56, 0.42] });
}, JR);

// ---------------------------------------------------------------- Baudouine Building
const UA: P2 = [-163.32, -414.28], UB: P2 = [-165.56, -420.89], UC: P2 = [-166.87, -421.57], UD: P2 = [-184.99, -421.56], U_H = 51.9, uf = (U_H - 5.2 - 2.2) / 9;
const U_TINT: BuildingSpec['tint'] = { limestone: [0.78, 0.76, 0.72], [LIME]: [0.8, 0.78, 0.74], terracotta_buff: [0.84, 0.78, 0.7], paint: [0.16, 0.15, 0.125], shopfront: [0.5, 0.42, 0.42] };
const uFloors: FloorSpec[] = [{ kind: 'shop', h: 5.2, mat: LIME, trim: LIME, courseAbove: 0.35 }, ...Array.from({ length: 9 }, (_, i): FloorSpec => ({ kind: 'single', h: uf, mat: i < 3 ? 'limestone' : 'terracotta_buff', trim: i < 3 ? LIME : 'terracotta_buff', w: i < 3 ? 1.65 : 1.2, sill: 0.93, head: uf - 0.85, surround: false, ...(i === 2 || i === 6 ? { courseAbove: 0.5 } : i > 2 ? { courseAbove: 0.16 } : {}) }))];
const uBase = { address: '1181 Broadway', gameId: 3781, collapse: 'faces' as const, seat: [UA, UB, UC, UD], tint: U_TINT, crown: 'corbel' as const, heads: 'lintel' as const, cornice: { h: 2.2, proj: 1.1, frieze: 'terracotta_buff' as MatKey, corbel: 'terracotta_buff' as MatKey, cap: 'terracotta_buff' as MatKey }, roofH: U_H, reveal: 0.26, blades: [], phase: 2, floors: uFloors };
const baudouine: BuildingSpec = { ...uBase, id: 'tl_baudouine', name: 'Baudouine Building', bbox: boxOf([UA, UB, UC, UD]),
  faces: [st(UA, UB, { bay: 2.1, margin: 0.35, shopBay: 6.3, doors: [door(0.93, 11)] }), ...round([UB, UC]), st(UC, UD, { bay: 2.15, margin: 0.45, shopBay: 4.4, doors: [door(9.73, 13, 1.6)] })],
  lots: [{ a: [-182.8, -406.71], b: UA, from: 19.3 }, { a: UD, b: [-184.95, -409], from: 36 }] };
const baudouineTop = part('tl_baudouine_top', baudouine, U_H + 6, (k, oy, lod, t) => {
  const { fr, L } = t.frameFor(UA, UB, oy), y0 = U_H - 0.05, s0 = 0.5, s1 = L - 0.2, D = -9; k.f = fr; k.resetState(); const M: MatKey = 'terracotta_buff', y1 = y0 + 4.2, m = (s0 + s1) / 2; k.grime = 0.85;
  k.box(M, s0 - 0.2, s1 + 0.2, y0, y0 + 0.5, D, -0.5, ['bottom']); k.box(M, s0 + 0.35, s1 - 0.35, y0 + 0.5, y1, D + 0.4, -1.9, ['bottom', 'top']);
  if (lod < 2) for (let i = 0; i < 4; i++) k.cyl(M, s0 + 0.35 + ((s1 - s0 - 0.7) * i) / 3, -0.95, y0 + 0.5, y1, 0.27, 0.23, 8); // four Ionic columns toward Broadway
  k.grime = 0.9; k.box(M, s0 - 0.15, s1 + 0.15, y1, y1 + 0.55, D + 0.2, -0.5, []);
  k.poly(M, [[s0 - 0.15, y1 + 0.55, -0.5], [s1 + 0.15, y1 + 0.55, -0.5], [m, y1 + 2.0, -0.5]], [0, 0, 1]); k.strip('roof', [[s0 - 0.3, y1 + 0.5, -0.35], [m, y1 + 2.1, -0.35]], [[s0 - 0.3, y1 + 0.5, D], [m, y1 + 2.1, D]]); k.strip('roof', [[m, y1 + 2.1, -0.35], [s1 + 0.3, y1 + 0.5, -0.35]], [[m, y1 + 2.1, D], [s1 + 0.3, y1 + 0.5, D]]);
  const q = t.frameFor(UC, UD, oy); k.f = q.fr; k.resetState(); k.col = [0.33, 0.3, 0.25]; letters(k, 'roofkit', 'BAUDOUINE BUILDING', q.L / 2, 5.2 + uf * 7 - 0.42, 0.17, 0.42, 0.05, 2, 0.16);
});

export const WALK: BuildingSpec[] = [gilsey, gilseyTop, breslin, breslinCorner, breslinSigns, johnston, johnstonCorner, johnstonDome, baudouine, baudouineTop];
export const WALK_GROUPS: Record<string, string[]> = { tl_gilsey: ['tl_gilsey', 'tl_gilsey_top'], tl_breslin: ['tl_breslin', 'tl_breslin_corner', 'tl_breslin_signs'], tl_johnston: ['tl_johnston', 'tl_johnston_corner', 'tl_johnston_dome'], tl_baudouine: ['tl_baudouine', 'tl_baudouine_top'] };
