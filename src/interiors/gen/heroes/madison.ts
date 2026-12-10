/**
 * Madison Square slice heroes (docs/plans/exteriors_slice.md; src/interiors/slice.ts lays them on the exteriors team's
 * shop bays, so the glass and doors of their hero facades open onto these rooms):
 *  - interior.mad_telegraph: the telegraph office on the ground floor of 186 Fifth Ave (1884), the corner room under the
 *    Western Union Building, which is also the building's lobby (the office stair and elevator at the back). A public
 *    counter with brass grilles, slant-top writing stands with blank forms, a wall map, teleprinters behind the counter,
 *    fluorescent tubes added in the 1960s under the old plaster ceiling.
 *  - interior.mad_toy_center: the lobby of 200 Fifth Ave, by 1974 the International Toy Center: marble and bronze,
 *    a lit directory of showrooms, two elevator banks, vitrines of the season's toys, a guard's desk.
 *  - interior.mad_prow_cigar: the cigar store in the Flatiron's prow: a wedge of a room, glass cases of cigars round
 *    the walls, cigarette racks, a magazine rack, a tin ceiling.
 * Sign names from narrative (content/brands.json): Western Reunion, International Toy Center, Unanimous Cigar Stores.
 */
import { M, tint, type Mat } from '../../kit/materials';
import type { Kit } from '../../kit/Kit';
import * as P from '../../kit/props';
import * as D from '../../kit/dress';
import * as C from '../../kit/civic';
import { type GenCtx, WALL_T } from '../common';
import { facadeOpenings } from '../../facade';
import { streetWindows } from '../vertical';
import { sliceUnit, bayEdges, SLICE } from '../../slice';
import { wornLane } from './pennDress';

type V2 = [number, number];
/** The street front of a slice unit: the bay openings, glazing, transom, the street door and its portal. */
function sliceFront(c: GenCtx, cell: number, H: number, wall: Mat, doorMat: Mat) {
  const { k, unit: u } = c;
  const fo = facadeOpenings(u, c.b.year, c.b.fh);
  k.wall(0, WALL_T, u.w, WALL_T, 0, H, wall, 1, fo.map((q) => ({ s0: q.s0, s1: q.s1, y0: q.y0, y1: Math.min(q.y1, H - 0.05) })));
  for (const q of fo) if (q.y0 > 0.2) { k.box(q.s0, q.y0 - 0.06, 0, q.s1, q.y0, WALL_T + 0.08, tint(M.marble, '#8a7a66'), { occlude: false }); }   // sills
  const d = fo.find((q) => q.kind === 'door')!, t = fo.find((q) => q.kind === 'transom');
  if (t) k.box(t.s0, t.y0, 0.06, t.s1, Math.min(t.y1, H - 0.05), 0.075, M.glass, { glass: true, occlude: false });
  streetWindows(k, cell, fo, H);
  k.portalRect(cell, -1, d.s0, 0, d.s1, 0, 0, d.y1);
  k.door(`${u.id}:street`, d.s0, 0, 0.12, d.s1 - d.s0, d.y1, 0, -1, { street: true, glazed: true, cellA: cell, cellB: -1, mat: doorMat });
  return fo;
}
/** World -> unit-local (x along the frontage, z inward). */
function local(c: GenCtx, p: V2): V2 { const u = c.unit, dx = p[0] - u.ox, dz = p[1] - u.oz; return [dx * u.ux + dz * u.uz, dx * u.nx + dz * u.nz]; }
/** The side glass of a corner slice unit (its `sees` bays on another hero face): per bay, the clear span in unit-local
 *  coordinates [a, b] along that face line, plus the face line's ends clipped to the room. */
function seesBays(c: GenCtx): { a: V2; b: V2 }[] {
  const sl = sliceUnit(c.unit); if (!sl) return [];
  const h = SLICE[sl.hero], out: { a: V2; b: V2 }[] = [];
  for (const s of sl.def.sees ?? []) {
    const f = h.faces[s.face], e = bayEdges(f), L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), tx = (f.b[0] - f.a[0]) / L, tz = (f.b[1] - f.a[1]) / L;
    for (let i = s.from; i <= s.to; i++) { const s0 = e[i] + 0.275, s1 = e[i + 1] - 0.275; out.push({ a: local(c, [f.a[0] + tx * s0, f.a[1] + tz * s0]), b: local(c, [f.a[0] + tx * s1, f.a[1] + tz * s1]) }); }
  }
  return out;
}
/** A glazed wall along one side of a room with street portals in it (the side windows of a corner shop). */
function sideGlass(k: Kit, cell: number, A: V2, B: V2, H: number, mat: Mat, bays: { a: V2; b: V2 }[], top: number) {
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]), tx = (B[0] - A[0]) / L, tz = (B[1] - A[1]) / L;
  const sOf = (p: V2) => (p[0] - A[0]) * tx + (p[1] - A[1]) * tz;
  const ops = bays.map((q) => { const s0 = Math.min(sOf(q.a), sOf(q.b)), s1 = Math.max(sOf(q.a), sOf(q.b)); return { s0: Math.max(0.05, s0), s1: Math.min(L - 0.05, s1), y0: 0.55, y1: top }; }).filter((q) => q.s1 - q.s0 > 0.4);
  k.wall(A[0], A[1], B[0], B[1], 0, H, mat, 1, ops, { collide: true });
  for (const q of ops) {
    const P0: V2 = [A[0] + tx * q.s0, A[1] + tz * q.s0], P1: V2 = [A[0] + tx * q.s1, A[1] + tz * q.s1];
    k.portal(cell, -1, [[P0[0], q.y0, P0[1]], [P1[0], q.y0, P1[1]], [P1[0], q.y1, P1[1]], [P0[0], q.y1, P0[1]]]);
    k.quad([P0[0], q.y0, P0[1]], [P1[0] - P0[0], 0, P1[1] - P0[1]], [0, q.y1 - q.y0, 0], [-tz, 0, tx], M.glass, { glass: true });
    k.obox((P0[0] + P1[0]) / 2 - tz * 0.06, q.y0 - 0.025, (P0[1] + P1[1]) / 2 + tx * 0.06, (q.s1 - q.s0) / 2 + 0.02, 0.025, 0.08, Math.atan2(-tz, tx), tint(M.marble, '#8a7a66'), { occlude: false });   // the sill, along the wall
  }
}

// ------------------------------------------------------------------------------------------------ the telegraph office
const OAK = tint(M.wood, '#7a5230'), BRASS = tint(M.chrome, '#a8884a'), CREAM = tint(M.plasterCream, '#d8ccb0');
export function genTelegraph(c: GenCtx) {
  const { k, unit: u, r } = c;
  const W = u.w, D0 = Math.min(u.d, 11.66), H = 4.4, x1 = W - 0.12;
  const cell = k.cell('interior.mad_telegraph', [0.05, 0, WALL_T, x1, H, D0], 0); k.fillOf(cell, 0.5, 0.9);
  const FLOOR = { ...tint(M.terrazzo, '#8e8270'), wear: 0.55 } as Mat;
  k.floor(0, WALL_T, W, D0, 0, FLOOR); k.ceiling(0, WALL_T, W, D0, H, tint(M.ceilingPlaster, '#cfc3a8'));
  sliceFront(c, cell, H, CREAM, BRASS);
  // the 23rd St side: the corner room's side windows (exteriors' bays 0-2 on 23rd, clear glass)
  const sb = seesBays(c);
  sideGlass(k, cell, [0.05, D0], [0.05, WALL_T], H, CREAM, sb.map((q) => ({ a: q.a, b: q.b })), Math.min(H - 0.3, 3.6));
  k.wall(x1, WALL_T, x1, D0, 0, H, CREAM, 1, [], { collide: true });
  k.wall(x1, D0, 0.05, D0, 0, H, CREAM, 1, [{ s0: 0.6, s1: 2.0, y0: 0, y1: 2.3 }], { collide: true });
  // a dark oak dado all round, a picture rail, a plaster cornice
  for (const [ax, az, bx, bz, nx, nz] of [[x1, WALL_T, x1, D0, -1, 0], [x1, D0, 0.05, D0, 0, -1]] as number[][]) {
    k.sweep(ax, az, bx, bz, nx, nz, [[0, 0], [0.03, 0], [0.03, 1.1], [0.05, 1.12], [0.05, 1.16], [0, 1.18]], OAK);
    k.sweep(ax, az, bx, bz, nx, nz, [[0, H - 0.4], [0.12, H - 0.3], [0.2, H - 0.12], [0.2, H], [0, H]], CREAM);
  }
  // the public counter across the room: oak front in fielded panels, a marble top, brass grilles with three windows
  const cz = 6.2, cx0 = 1.2, cx1 = W - 0.6, cl = cx1 - cx0;
  P.counter(k, { x: cx0, z: cz, yaw: 0 }, cl, { h: 1.05, d: 0.7, top: tint(M.marble, '#b8ab94'), front: OAK, kick: tint(M.black, '#1a1612') });
  for (let x = cx0 + 0.1; x < cx1 - 0.1; x += 0.6) k.box(x, 0.2, cz - 0.015, x + 0.4, 0.85, cz, tint(OAK, '#6a4428'), { occlude: false });   // panels
  const wins = [cx0 + cl * 0.2, cx0 + cl * 0.5, cx0 + cl * 0.8];
  for (let x = cx0; x <= cx1 + 0.01; x += k.low ? 0.42 : 0.08) { const inWin = wins.some((w) => Math.abs(x - w) < 0.4); k.box(x - 0.008, inWin ? 1.85 : 1.05, cz + 0.08, x + 0.008, 2.3, cz + 0.095, BRASS, { occlude: false }); }   // grille bars
  k.box(cx0, 2.3, cz + 0.05, cx1, 2.42, cz + 0.12, BRASS, { occlude: false });
  for (const w of wins) { k.box(w - 0.42, 1.05, cz + 0.05, w + 0.42, 1.1, cz + 0.12, BRASS, { occlude: false }); k.box(w - 0.42, 1.8, cz + 0.05, w + 0.42, 1.86, cz + 0.12, BRASS, { occlude: false }); }
  ['TELEGRAMS', 'WIRE MONEY HOME', 'MONEY ORDERS'].forEach((t, i) => { k.artSlot('sign', wins[i], 2.55, cz + 0.04, 0.8, 0.18, 0, -1, undefined, undefined, 'int.mad.telegraph_window'); const a = k.art[k.art.length - 1]; if (a) a.text = t; });
  k.artSlot('sign', W / 2, 3.35, D0 - 0.02, 3.6, 0.5, 0, -1, undefined, undefined, 'int.mad.telegraph_sign'); { const a = k.art[k.art.length - 1]; if (a) a.text = 'WESTERN REUNION · TELEGRAMS · MONEY ORDERS'; }
  // behind the counter: clerks' desks, teleprinters on stands, a pigeonhole rack, the tape and forms
  for (let q = 0; q < 3; q++) {
    const x = cx0 + 0.5 + q * (cl / 3);
    P.desk(k, { x, z: cz + 2.0, yaw: Math.PI }, 1.3, 0.7, tint(M.steel, '#5a6058'));
    k.box(x - 0.65, 0, cz + 2.9, x - 0.05, 0.75, cz + 3.4, tint(M.steel, '#4a5048'), { collide: true });   // teleprinter stand
    k.box(x - 0.6, 0.75, cz + 2.95, x - 0.1, 1.0, cz + 3.35, tint(M.steel, '#6a6e64'), { occlude: false });   // the machine
    k.box(x - 0.55, 1.0, cz + 3.0, x - 0.15, 1.12, cz + 3.25, tint(M.steel, '#585c54'), { occlude: false });
    if (!k.low) k.box(x - 0.45, 1.0, cz + 2.9, x - 0.25, 1.05, cz + 2.95, M.paper, { occlude: false });   // tape spilling out
    k.slot('clerk', x + 0.3, 0, cz + 1.4, Math.PI, { hours: ['08:00', '22:00'] });
  }
  k.box(x1 - 0.42, 0.9, cz + 1.2, x1 - 0.02, 2.4, D0 - 1.4, tint(OAK, '#5a3a20'), { collide: true });   // pigeonholes
  if (!k.low) for (let y = 1.05; y < 2.3; y += 0.18) k.box(x1 - 0.43, y, cz + 1.2, x1 - 0.42, y + 0.012, D0 - 1.4, tint(OAK, '#3a2410'), { occlude: false });
  // the customers' side: slant-top writing stands with blank forms and a chained pen, a bench, the wall map, a clock
  for (const sx of [1.6, 4.4]) {
    k.box(sx - 0.05, 0, 3.4 - 0.05, sx + 0.05, 1.0, 3.4 + 0.05, BRASS, { collide: true });
    k.obox(sx, 1.08, 3.4, 0.7, 0.03, 0.32, 0, OAK); k.box(sx - 0.7, 1.0, 3.06, sx + 0.7, 1.06, 3.74, OAK, { occlude: false });
    if (!k.low) for (let q = 0; q < 4; q++) k.box(sx - 0.6 + q * 0.32, 1.111, 3.2, sx - 0.4 + q * 0.32, 1.114, 3.48, M.paper, { occlude: false });
  }
  P.bench(k, { x: 0.45, z: 4.8, yaw: Math.PI / 2 }, 2.4, OAK);
  k.artSlot('poster', x1 - 0.02, 2.2, 3.4, 2.2, 1.4, -1, 0, undefined, undefined, 'int.mad.telegraph_map'); { const a = k.art[k.art.length - 1]; if (a) a.text = 'TELEGRAMS · CABLEGRAMS · MONEY ORDERS'; }
  C.bigClock(k, x1 - 0.02, 3.6, 3.4, -1, 0, 0.32, BRASS);   // over the map
  // the building's lobby at the back corner: a door to the office stair and an elevator with its dial, a directory
  P.elevatorDoors(k, { x: 1.3, z: D0 - 0.02, yaw: Math.PI }, 1.1, 2.2, BRASS);
  D.letterBoard(k, { x: 3.2, z: D0 - 0.03, yaw: Math.PI }, 0.9, 1.2, 1.5);
  // light: two rows of fluorescent tubes on the old ceiling, the counter's green-shaded lamps
  for (let z = 2.0; z < D0 - 0.8; z += 2.4) for (const x of [W * 0.3, W * 0.7]) P.fluorescent(k, x, z, H, 1.22, 2.2, Math.PI / 2, r.chance(0.12) ? 1 : 0);
  if (!k.low) for (const w of wins) C.bankersLamp(k, w + 0.3, cz + 0.5, 1.05, 0.6);
  P.trashCan(k, 0.5, 3.0);
  if (!k.low) { wornLane(k, W / 2 + 0.6, WALL_T + 0.3, W / 2, cz - 0.6, 1.6, 0); wornLane(k, 1.0, cz - 0.6, W - 1.0, cz - 0.6, 1.0, 0); }
  for (const x of [1.4, 3.9, 6.4]) k.slot('customer', x, 0, cz - 0.7, 0, { hours: ['08:00', '22:00'] });
}

// ------------------------------------------------------------------------------------------------ the Toy Center lobby
const MARB = tint(M.marble, '#cbbfa8'), MARB_DK = tint(M.marble, '#6e6252', { p: 3 }), BRONZE = tint(M.chrome, '#7a6038');
export function genToyCenter(c: GenCtx) {
  const { k, unit: u, r } = c;
  const W = u.w, D0 = Math.min(u.d, 18), H = 5.0, x0 = 0.12, x1 = W - 0.12;
  const cell = k.cell('interior.mad_toy_center', [x0, 0, WALL_T, x1, H, D0], 0); k.fillOf(cell, 0.5, 0.9);
  k.floor(0, WALL_T, W, D0, 0, { ...tint(M.terrazzo, '#a49884'), wear: 0.4 } as Mat);
  k.ceiling(0, WALL_T, W, D0, H, tint(M.ceilingPlaster, '#d8ccb4'));
  sliceFront(c, cell, H, MARB, BRONZE);
  k.room(x0, WALL_T, x1, D0, 0, H, { floor: null, wall: MARB, ceiling: null }, {}, { collide: true, skip: ['z0'] });
  // dark marble base and a bronze band, pilasters, a coffered ceiling
  for (const [ax, az, bx, bz, nx, nz] of [[x0, D0, x0, WALL_T, 1, 0], [x1, WALL_T, x1, D0, -1, 0], [x1, D0, x0, D0, 0, -1]] as number[][]) {
    k.sweep(ax, az, bx, bz, nx, nz, [[0, 0], [0.04, 0], [0.04, 1.0], [0, 1.02]], MARB_DK);
    k.sweep(ax, az, bx, bz, nx, nz, [[0, 2.9], [0.03, 2.9], [0.03, 2.98], [0, 2.98]], BRONZE);
    k.sweep(ax, az, bx, bz, nx, nz, [[0, H - 0.5], [0.15, H - 0.38], [0.25, H - 0.15], [0.25, H], [0, H]], tint(M.plasterCream, '#e0d4bc'));
  }
  for (let x = x0 + 2; x < x1 - 1; x += 2.4) for (let z = WALL_T + 2; z < D0 - 1; z += 2.4) k.box(x - 0.12, H - 0.35, WALL_T + 0.6, x + 0.12, H, D0 - 0.6, tint(M.plasterCream, '#d0c4ac'), { occlude: false });
  // the elevator banks: three cars a side in bronze frames, call buttons, floor dials
  for (const [sx, nx] of [[x0 + 0.02, 1], [x1 - 0.02, -1]] as [number, number][]) for (let q = 0; q < 3; q++) {
    const z = 7.0 + q * 2.4;
    P.elevatorDoors(k, { x: sx, z, yaw: nx > 0 ? -Math.PI / 2 : Math.PI / 2 }, 1.1, 2.3, BRONZE);
  }
  // the directory of showrooms at the back, lit, on a bronze stand; the guard's desk; the bridge sign
  k.box(W / 2 - 1.3, 0, D0 - 0.25, W / 2 + 1.3, 3.0, D0 - 0.05, BRONZE, { collide: true });
  k.artSlot('sign', W / 2, 1.75, D0 - 0.26, 2.3, 2.3, 0, -1, undefined, undefined, 'int.mad.toy_directory'); { const a = k.art[k.art.length - 1]; if (a) a.text = 'INTERNATIONAL TOY CENTER · 200 FIFTH AVENUE'; }
  k.light(W / 2, 2.0, D0 - 0.8, [1.0, 0.92, 0.78], 1.2, 'bulb');
  k.artSlot('sign', W / 2, 3.6, D0 - 0.03, 4.8, 0.45, 0, -1, undefined, undefined, 'int.mad.toy_lobby_letters'); { const a = k.art[k.art.length - 1]; if (a) a.text = 'INTERNATIONAL TOY CENTER'; }
  C.pedestalDesk(k, { x: W / 2 + 2.6, z: 4.6, yaw: 0 }, 1.6, 0.7, tint(M.woodDark, '#4a3020'), { phone: true, lamp: true });
  k.slot('guard', W / 2 + 2.6, 0, 5.3, Math.PI, { hours: ['07:00', '20:00'] });
  // vitrines down the middle: the season's toys on stepped shelves under glass (tin robots, a train set, dolls, bears)
  for (const z of [4.4, 9.4]) {
    const vx = W / 2 - 1.1;
    k.box(vx, 0, z, vx + 2.2, 0.8, z + 0.9, BRONZE, { collide: 'cover' });
    k.box(vx + 0.05, 0.8, z + 0.05, vx + 2.15, 1.7, z + 0.85, M.glass, { glass: true, occlude: false });
    k.box(vx, 1.7, z, vx + 2.2, 1.74, z + 0.9, BRONZE, { occlude: false });
    if (!k.low) for (let q = 0; q < 7; q++) { const px = vx + 0.2 + q * 0.3, pz = z + 0.25 + (q % 2) * 0.35, col = ['#b02a20', '#2a5aa0', '#e0b030', '#3a8a40', '#d06a20', '#8a3aa0', '#c0c0c0'][(q + (z > 5 ? 3 : 0)) % 7];
      if (q % 3 === 0) { k.box(px - 0.06, 0.8, pz - 0.05, px + 0.06, 1.0, pz + 0.05, tint(M.chrome, col), { occlude: false }); k.box(px - 0.04, 1.0, pz - 0.04, px + 0.04, 1.08, pz + 0.04, tint(M.chrome, col), { occlude: false }); }   // tin robot
      else if (q % 3 === 1) { k.box(px - 0.12, 0.8, pz - 0.04, px + 0.12, 0.9, pz + 0.04, tint(M.paintRed, col), { occlude: false }); k.cyl(px - 0.08, 0.8, pz + 0.045, 0.03, 0.01, M.black, 8); }   // locomotive
      else { k.cyl(px, 0.8, pz, 0.06, 0.12, tint(M.fabricBrown, '#8a5a30'), 8); k.cyl(px, 0.92, pz, 0.045, 0.08, tint(M.fabricBrown, '#8a5a30'), 8); } }   // a bear
  }
  // bronze pendants, a rug runner from the doors, potted palms either side of the directory
  for (let z = 3.0; z < D0 - 1.5; z += 4.0) C.globePendant(k, W / 2, z, H, 1.1, BRONZE, 1.6);
  for (const x of [W / 2 - 2.0, W / 2 + 2.0]) C.pottedPalm(k, x, D0 - 0.8, BRONZE, 1.6);
  if (!k.low) wornLane(k, W / 2, WALL_T + 0.3, W / 2, D0 - 1.0, 2.2, 0);
  for (let q = 0; q < 4; q++) k.slot('commuter', r.range(1.5, W - 1.5), 0, r.range(3.0, D0 - 3.0), r.range(0, 6.28), { hours: ['08:00', '19:00'] });
}

// ------------------------------------------------------------------------------------------------ the prow cigar store
const MAHOG = tint(M.woodDark, '#5a2e1c');
export function genProwCigar(c: GenCtx) {
  const { k } = c;
  const H = 5.2;   // the tower's shop storey (exteriors: the nose reaches the tip; no cowcatcher)
  // the wedge in unit-local coordinates: the Fifth Ave flank (the front, x 0..w), the rounded nose, the Broadway flank,
  // and the back wall on the line where the tower's shops begin (world z = -10)
  const P8 = SLICE.flatiron.faces[8], P33 = SLICE.flatiron.faces[33];
  const nose: V2[] = []; for (let i = 1; i < 8; i++) { const a = Math.PI + (Math.PI * i) / 8; nose.push(local(c, [-2.3 + Math.cos(a), -15.2 + Math.sin(a)])); }
  const fA = local(c, P8.b), fB = local(c, P8.a), bA = local(c, P33.b), bB = local(c, P33.a);   // front: fA (x 0) .. fB (tip side); Broadway: bA (tip) .. bB (back)
  const ring: V2[] = [fA, fB, ...nose, bA, bB];
  const flat: number[] = []; for (const p of ring) flat.push(p[0], p[1]);
  const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]);
  const cell = k.cell('interior.mad_prow_cigar', [Math.min(...xs), 0, Math.min(...zs), Math.max(...xs), H, Math.max(...zs)], 0); k.fillOf(cell, 0.5, 0.9);
  k.polyFloor(flat, 0, { ...tint(M.hexWhite, '#cfc6b0'), wear: 0.6 } as Mat);
  // the tin ceiling: a fan from the ring to its centroid, facing down
  const cxm = xs.reduce((a, b) => a + b, 0) / xs.length, czm = zs.reduce((a, b) => a + b, 0) / zs.length;
  k.loft([ring.map((p) => [p[0], H, p[1]] as [number, number, number]), ring.map((p) => [cxm + (p[0] - cxm) * 0.01, H, czm + (p[1] - czm) * 0.01] as [number, number, number])], tint(M.tin, '#c8bca0'), { flip: true });
  const WALLM = tint(M.plasterCream, '#cbbd9a');
  sliceFront(c, cell, H, WALLM, MAHOG);
  // the nose: solid masonry with a mahogany dado; the Broadway flank: the bay's clear glass (exteriors face 33)
  for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; if (i === 0 || i === ring.length - 2) continue; if (i >= 1 && i < 1 + nose.length) k.wall(a[0], a[1], b[0], b[1], 0, H, WALLM, 1, [], { collide: true }); }
  sideGlass(k, cell, bA, bB, H, WALLM, seesBays(c), Math.min(H - 0.3, 3.4));
  k.wall(bB[0], bB[1], fA[0], fA[1], 0, H, WALLM, 1, [], { collide: true });
  // glass cases of cigars along the back wall and round the nose, the clerk behind them; cigarettes in a rack overhead
  // the back wall (bB -> fA, the line where the tower's shops begin): a run of glass cigar cases a metre and a half out,
  // facing the room, the clerk behind them and the cigarette and pipe-tobacco racks on the wall
  const bl = Math.hypot(fA[0] - bB[0], fA[1] - bB[1]), dir: V2 = [(fA[0] - bB[0]) / bl, (fA[1] - bB[1]) / bl], inw: V2 = [-dir[1], dir[0]];
  const inR = (inw[0] * (fB[0] - fA[0]) + inw[1] * (fB[1] - fA[1])) > 0 ? 1 : -1, iv: V2 = [inw[0] * inR, inw[1] * inR];
  const fyaw = Math.atan2(dir[1], -dir[0]);   // local +x along fA -> bB, local +z toward the back wall (the room lies on inw: inR = 1)
  const at = (along: number, out: number) => ({ x: fA[0] - dir[0] * along + iv[0] * out, z: fA[1] - dir[1] * along + iv[1] * out, yaw: fyaw });
  const caseL = bl * 0.55;
  P.displayCase(k, at(0.7, 1.7), caseL, { goods: 'cigars', base: MAHOG });
  P.shelves(k, at(0.95, 0.33), bl * 0.62, { h: 2.4, d: 0.3, levels: 6, goods: 'boxes', mat: MAHOG });
  // a humidor cabinet in the nose, a magazine rack along the Fifth Ave pier, the register, a lighter on the counter
  const tip = nose[3];
  k.box(tip[0] - 1.1, 0, tip[1] - 0.25, tip[0] - 0.5, 2.1, tip[1] + 0.25, MAHOG, { collide: true });
  k.box(tip[0] - 1.08, 0.9, tip[1] - 0.26, tip[0] - 0.52, 1.9, tip[1] - 0.25, M.glass, { glass: true, occlude: false });
  const rack = { x: fB[0] - 0.4, z: 0.6, yaw: Math.PI };
  P.shelves(k, rack, 1.4, { h: 1.6, d: 0.3, levels: 4, goods: 'boxes', mat: tint(M.steel, '#5a5a52') });
  P.register(k, at(0.95, 1.95), 1.0);
  { const p = at(bl * 0.4, 0.04); k.artSlot('sign', p.x, 3.3, p.z, 2.6, 0.4, iv[0], iv[1], undefined, undefined, 'int.mad.prow_cigar_sign'); } { const a = k.art[k.art.length - 1]; if (a) a.text = 'UNANIMOUS CIGAR STORES'; }
  { const p = at(caseL * 0.5 + 0.7, 1.0); k.slot('clerk', p.x, 0, p.z, Math.atan2(iv[0], iv[1]), { hours: ['06:00', '23:00'] }); }
  P.pendant(k, cxm, czm, H, 0.9, 2.0); P.pendant(k, (cxm + tip[0]) / 2, (czm + tip[1]) / 2, H, 0.9, 1.6);
  P.wallClock(k, fA[0] + 0.6, 3.0, fA[1] + 0.32, 0, 1);
}
