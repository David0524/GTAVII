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
import { M, Pat, tint, type Mat } from '../../kit/materials';
import type { Kit } from '../../kit/Kit';
import * as P from '../../kit/props';
import * as D from '../../kit/dress';
import * as C from '../../kit/civic';
import { type GenCtx, WALL_T } from '../common';
import { facadeOpenings } from '../../facade';
import { streetWindows } from '../vertical';
import { sliceUnit, bayEdges, SLICE } from '../../slice';
import { wornLane } from './pennDress';
import * as SL from '../../kit/slice';
import { pbox as pbox2 } from '../../kit/props';

type V2 = [number, number];
/** The street front of a slice unit: the bay openings, glazing, transom, the street door and its portal. */
export function sliceFront(c: GenCtx, cell: number, H: number, wall: Mat, doorMat: Mat, /** two leaves in a metal frame with a saddle, push bars and kick plates, in this metal */ pair?: Mat) {
  const { k, unit: u } = c;
  const fo = facadeOpenings(u, c.b.year, c.b.fh);
  k.wall(0, WALL_T, u.w, WALL_T, 0, H, wall, 1, fo.map((q) => ({ s0: q.s0, s1: q.s1, y0: q.y0, y1: Math.min(q.y1, H - 0.05) })));
  for (const q of fo) if (q.y0 > 0.2) { k.box(q.s0, q.y0 - 0.06, 0, q.s1, q.y0, WALL_T + 0.08, tint(M.marble, '#8a7a66'), { occlude: false }); }   // sills
  const d = fo.find((q) => q.kind === 'door')!, t = fo.find((q) => q.kind === 'transom');
  if (t) k.box(t.s0, t.y0, 0.06, t.s1, Math.min(t.y1, H - 0.05), 0.075, M.glass, { glass: true, occlude: false });
  streetWindows(k, cell, fo, H);
  // sun shafts through each window (engine lightShaft, sunGated: drawn only while the sun is on that glass, by clock)
  for (const q of fo) if (q.kind === 'window') k.shafts.push({ cell, from: [(q.s0 + q.s1) / 2, (q.y0 + Math.min(q.y1, H - 0.05)) / 2, WALL_T], normal: [0, 0, 1], dir: [0, -0.5, 0.866], length: 7, box: [q.s1 - q.s0, Math.min(q.y1, H - 0.05) - q.y0], color: [1.0, 0.92, 0.78], density: 0.035, sunGated: true });
  k.portalRect(cell, -1, d.s0, 0, d.s1, 0, 0, d.y1);
  if (!pair) k.door(`${u.id}:street`, d.s0, 0, 0.12, d.s1 - d.s0, d.y1, 0, -1, { street: true, glazed: true, cellA: cell, cellB: -1, mat: doorMat });
  else { const J = 0.055, a = d.s0 + J, b = d.s1 - J, m = (a + b) / 2, top = d.y1 - J, B = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => k.box(x0, y0, z0, x1, y1, z1, pair, { occlude: false });
    B(d.s0 - 0.03, 0, -0.03, a, d.y1 + 0.02, 0.2); B(b, 0, -0.03, d.s1 + 0.03, d.y1 + 0.02, 0.2); B(a, top, -0.03, b, d.y1 + 0.02, 0.2); B(d.s0 - 0.03, 0, -0.06, d.s1 + 0.03, 0.016, 0.24); if (t) { B(t.s0 - 0.03, t.y0, 0, t.s0 + 0.03, Math.min(t.y1, H - 0.05), 0.14); B(t.s1 - 0.03, t.y0, 0, t.s1 + 0.03, Math.min(t.y1, H - 0.05), 0.14); }
    k.door(`${u.id}:street`, a, 0.016, 0.12, m - a, top - 0.02, 0, -1, { street: true, glazed: true, push: true, cellA: cell, cellB: -1, mat: doorMat }); k.door(`${u.id}:street_b`, b, 0.016, 0.12, b - m, top - 0.02, Math.PI, 1, { glazed: true, push: true, cellA: cell, cellB: -1, mat: doorMat }); }
  return fo;
}
/** World -> unit-local (x along the frontage, z inward). */
function local(c: GenCtx, p: V2): V2 { const u = c.unit, dx = p[0] - u.ox, dz = p[1] - u.oz; return [dx * u.ux + dz * u.uz, dx * u.nx + dz * u.nz]; }
/** The side glass of a corner slice unit (its `sees` bays on another hero face): per bay, the clear span in unit-local
 *  coordinates [a, b] along that face line, plus the face line's ends clipped to the room. */
export function seesBays(c: GenCtx): { a: V2; b: V2 }[] {
  const sl = sliceUnit(c.unit); if (!sl) return [];
  const h = SLICE[sl.hero], out: { a: V2; b: V2 }[] = [];
  for (const s of sl.def.sees ?? []) {
    const f = h.faces[s.face], e = bayEdges(f), L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), tx = (f.b[0] - f.a[0]) / L, tz = (f.b[1] - f.a[1]) / L;
    for (let i = s.from; i <= s.to; i++) { const s0 = e[i] + 0.275, s1 = e[i + 1] - 0.275; out.push({ a: local(c, [f.a[0] + tx * s0, f.a[1] + tz * s0]), b: local(c, [f.a[0] + tx * s1, f.a[1] + tz * s1]) }); }
  }
  return out;
}
/** A glazed wall along one side of a room with street portals in it (the side windows of a corner shop). */
export function sideGlass(k: Kit, cell: number, A: V2, B: V2, H: number, mat: Mat, bays: { a: V2; b: V2 }[], top: number) {
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]), tx = (B[0] - A[0]) / L, tz = (B[1] - A[1]) / L;
  const sOf = (p: V2) => (p[0] - A[0]) * tx + (p[1] - A[1]) * tz;
  const ops = bays.map((q) => { const s0 = Math.min(sOf(q.a), sOf(q.b)), s1 = Math.max(sOf(q.a), sOf(q.b)); return { s0: Math.max(0.05, s0), s1: Math.min(L - 0.05, s1), y0: 0.55, y1: top }; }).filter((q) => q.s1 - q.s0 > 0.4);
  k.wall(A[0], A[1], B[0], B[1], 0, H, mat, 1, ops, { collide: true });
  for (const q of ops) {
    const P0: V2 = [A[0] + tx * q.s0, A[1] + tz * q.s0], P1: V2 = [A[0] + tx * q.s1, A[1] + tz * q.s1];
    k.portal(cell, -1, [[P0[0], q.y0, P0[1]], [P1[0], q.y0, P1[1]], [P1[0], q.y1, P1[1]], [P0[0], q.y1, P0[1]]]);
    k.shafts.push({ cell, from: [(P0[0] + P1[0]) / 2, (q.y0 + q.y1) / 2, (P0[1] + P1[1]) / 2], normal: [-tz, 0, tx], dir: [-tz * 0.866, -0.5, tx * 0.866], length: 7, box: [q.s1 - q.s0, q.y1 - q.y0], color: [1.0, 0.92, 0.78], density: 0.035, sunGated: true });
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
  const FLOOR = { ...tint(M.terrazzo, '#b09574', { p: 4 }), wear: 0.55 } as Mat;
  k.floor(0, WALL_T, W, D0, 0, FLOOR); k.ceiling(0, WALL_T, W, D0, H, tint(M.ceilingPlaster, '#cfc3a8'));
  sliceFront(c, cell, H, CREAM, BRASS);
  // the 23rd St side: the corner room's side windows (exteriors' bays 0-2 on 23rd, clear glass)
  const sb = seesBays(c);
  sideGlass(k, cell, [0.05, D0], [0.05, WALL_T], H, CREAM, sb.map((q) => ({ a: q.a, b: q.b })), Math.min(H - 0.3, 3.6));
  k.wall(x1, WALL_T, x1, D0, 0, H, CREAM, 1, [], { collide: true });
  k.wall(x1, D0, 0.05, D0, 0, H, CREAM, 1, [], { collide: true });
  // a dark oak dado all round, a picture rail, a plaster cornice
  for (const [ax, az, bx, bz, nx, nz] of [[x1, WALL_T, x1, D0, -1, 0], [x1, D0, 0.05, D0, 0, -1]] as number[][]) {
    k.sweep(ax, az, bx, bz, nx, nz, [[0, 0], [0.03, 0], [0.03, 1.1], [0.05, 1.12], [0.05, 1.16], [0, 1.18]], OAK);
    k.sweep(ax, az, bx, bz, nx, nz, [[0, H - 0.4], [0.12, H - 0.3], [0.2, H - 0.12], [0.2, H], [0, H]], CREAM);
  }
  // the public counter across the room: oak front in fielded panels, a marble top, brass grilles with three windows
  const cz = 6.2, cx0 = 1.2, cx1 = W - 0.6, cl = cx1 - cx0;
  P.counter(k, { x: cx0, z: cz, yaw: 0 }, cl, { h: 1.05, d: 0.7, top: tint(M.marble, '#b8ab94'), front: { ...OAK, wear: 0.6 } as Mat, kick: tint(M.black, '#1a1612') });
  for (let x = cx0 + 0.1; x < cx1 - 0.1; x += 0.6) k.box(x, 0.2, cz - 0.015, x + 0.4, 0.85, cz, tint(OAK, '#6a4428'), { occlude: false });   // panels
  const wins = [cx0 + cl * 0.2, cx0 + cl * 0.5, cx0 + cl * 0.8];
  for (let x = cx0; x <= cx1 + 0.01; x += k.low ? 0.16 : 0.08) { const inWin = wins.some((w) => Math.abs(x - w) < 0.4), bw = k.low ? 0.014 : 0.008; k.box(x - bw, inWin ? 1.85 : 1.05, cz + 0.08, x + bw, 2.3, cz + 0.095, BRASS, { occlude: false }); }   // Low: half as many, thicker (oversight reshoot v3: 'no bars on Low')   // grille bars
  k.box(cx0, 2.3, cz + 0.05, cx1, 2.42, cz + 0.12, BRASS, { occlude: false });
  for (const w of wins) { k.box(w - 0.42, 1.05, cz + 0.05, w + 0.42, 1.1, cz + 0.12, BRASS, { occlude: false }); k.box(w - 0.42, 1.8, cz + 0.05, w + 0.42, 1.86, cz + 0.12, BRASS, { occlude: false }); }
  ['TELEGRAMS', 'WIRE MONEY HOME', 'MONEY ORDERS'].forEach((t, i) => { k.artSlot('sign', wins[i], 2.55, cz + 0.04, 0.8, 0.18, 0, -1, undefined, undefined, 'int.mad.telegraph_window'); const a = k.art[k.art.length - 1]; if (a) a.text = t; });
  k.artSlot('sign', W / 2, 3.35, D0 - 0.02, 3.6, 0.5, 0, -1, undefined, undefined, 'int.mad.telegraph_sign'); { const a = k.art[k.art.length - 1]; if (a) a.text = 'WESTERN REUNION · TELEGRAMS · MONEY ORDERS'; }
  // posted on the grille between the windows: the rate card and a notice (oversight mad_v2), the night sign on the wall
  const posted: [number, string, number, number][] = [
    [(wins[0] + wins[1]) / 2, "TELEGRAM RATES|Full-rate, 15 words .... $2.85|Each add'l word ........ .12|Night letter, 50 words . $3.15|Money order, to $50 .... $3.50|Cablegram, per word ..... .29|Singing telegram ...... $6.00", 0.62, 0.78],
    [(wins[1] + wins[2]) / 2, 'NOTICE|Money orders paid only on|presentation of identification.|Messages accepted for all|points in the U.S., Canada|and overseas.', 0.5, 0.6],
  ];
  for (const [px, t, pw, ph] of posted) { k.box(px - pw / 2 - 0.02, 1.5 - ph / 2 - 0.02, cz + 0.068, px + pw / 2 + 0.02, 1.5 + ph / 2 + 0.02, cz + 0.078, tint(M.woodDark, '#3a2414'), { occlude: false }); k.artSlot('sign', px, 1.5, cz + 0.067, pw, ph, 0, -1, undefined, undefined, 'int.mad.ratecard'); const a = k.art[k.art.length - 1]; if (a) a.text = t; }
  k.artSlot('sign', x1 - 0.015, 2.05, 5.5, 0.45, 0.6, -1, 0, undefined, undefined, 'int.mad.notice'); { const a = k.art[k.art.length - 1]; if (a) a.text = 'OPEN 24 HOURS|Night clerk on duty.|Ring bell at window.|Western Reunion'; }
  // the cage's back: a clerk's stool at each window, pigeonholes let into the counter's back, a rack of rubber stamps, an
  // inkwell, a date stamp and the night bell
  for (const w of wins) {
    P.stool(k, w + 0.1, cz + 1.05, tint(M.vinylBrown, '#3a2a1e'), 0.78);
    k.box(w - 0.4, 0.15, cz + 0.68, w + 0.4, 0.95, cz + 0.7, tint(OAK, '#4a3018'), { occlude: false });
    if (!k.low) for (let q = 0; q < 4; q++) for (let rr = 0; rr < 3; rr++) { k.box(w - 0.38 + q * 0.19, 0.2 + rr * 0.24, cz + 0.6, w - 0.38 + q * 0.19 + 0.012, 0.42 + rr * 0.24, cz + 0.68, tint(OAK, '#3a2410'), { occlude: false }); if ((q + rr) % 2 === 0) k.box(w - 0.36 + q * 0.19, 0.2 + rr * 0.24, cz + 0.62, w - 0.21 + q * 0.19, 0.27 + rr * 0.24, cz + 0.67, tint(M.paper, '#e8dcbc'), { occlude: false }); }
  }
  if (!k.low) {
    const sx = wins[1] + 0.35, sz = cz + 0.5;
    k.cyl(sx, 1.05, sz, 0.09, 0.02, tint(M.woodDark, '#3a2414'), 12); k.cyl(sx, 1.07, sz, 0.012, 0.16, BRASS, 6);
    for (let q = 0; q < 6; q++) { const a = (q / 6) * Math.PI * 2; k.cyl(sx + Math.cos(a) * 0.065, 1.07, sz + Math.sin(a) * 0.065, 0.012, 0.07, tint(M.woodDark, '#2a1a10'), 6); k.cyl(sx + Math.cos(a) * 0.065, 1.14, sz + Math.sin(a) * 0.065, 0.016, 0.02, tint(M.wood, '#8a5a32'), 8); }   // stamp carousel
    k.box(wins[0] + 0.25, 1.05, cz + 0.45, wins[0] + 0.33, 1.1, cz + 0.53, M.glass, { glass: true, occlude: false }); k.cyl(wins[0] + 0.29, 1.1, cz + 0.49, 0.012, 0.015, M.black, 6);   // inkwell
    k.box(wins[2] - 0.35, 1.05, cz + 0.45, wins[2] - 0.25, 1.13, cz + 0.52, tint(M.steel, '#3a3e36'), { occlude: false });   // date stamp
    k.cyl(wins[2] + 0.3, 1.05, cz + 0.2, 0.04, 0.01, tint(M.black, '#121212'), 10); k.cyl(wins[2] + 0.3, 1.06, cz + 0.2, 0.035, 0.03, tint(M.chrome, '#c0c0b8'), 12, { r1: 0.012 });   // the bell
  }
  // behind the counter: two steel desks (typewriter, forms, stapler, an ashtray), the teleprinters in a row on their stands
  // with the day's traffic rising off the platens, the clerk's coat on the rack in the corner
  for (let q = 0; q < 2; q++) {
    const x = cx0 + cl * (0.27 + q * 0.46), z = cz + 1.75;
    SL.tankerDesk(k, { x, z, yaw: Math.PI }); k.collider({ c: [x, 0.4, z], h: [1.0, 0.4, 0.47], yaw: 0, cover: true });
    k.glassContacts.push([x - 1.0, 0, z - 0.47, x + 1.0, 0.79, z + 0.47]);   // the model's top carries the desk things (validator support)
    D.typewriter(k, x - 0.35, 0.79, z - 0.05, Math.PI);
    if (!k.low) { k.model('stationery', x + 0.45, 0.79, z + 0.1, Math.PI + 0.3); k.model('stapler', x + 0.75, 0.79, z - 0.15, Math.PI - 0.5); k.model('clipboard', x + 0.2, 0.79, z - 0.2, Math.PI + 0.2); SL.ashtray(k, x - 0.8, 0.79, z + 0.15); D.paperStacks(k, x + 0.55, 0.79, z - 0.15, 2); }
    P.chair(k, { x: x - 0.2, z: z + 0.75, yaw: Math.PI }, tint(M.steel, '#5a6058'), M.vinylBrown);
    k.slot('clerk', x + 0.2, 0, z - 0.85, Math.PI, { hours: ['08:00', '22:00'] });
  }
  for (let q = 0; q < 3; q++) SL.teleprinter(k, { x: cx0 + 0.9 + q * 1.5, z: cz + 3.85, yaw: 0 });
  P.coatRack(k, x1 - 0.5, D0 - 1.5); D.hangingCoat(k, x1 - 0.38, 1.6, D0 - 1.5, Math.PI / 2, { mat: tint(M.fabricCamel, '#6a5a44') });
  k.box(x1 - 0.42, 0.9, cz + 1.2, x1 - 0.02, 2.4, cz + 3.0, tint(OAK, '#5a3a20'), { collide: true });   // pigeonholes
  if (!k.low) for (let y = 1.05; y < 2.3; y += 0.18) k.box(x1 - 0.43, y, cz + 1.2, x1 - 0.42, y + 0.012, cz + 3.0, tint(OAK, '#3a2410'), { occlude: false });
  // the customers' side: slant-top writing stands with blank forms and a chained pen, a bench, the wall map, a clock
  for (const sx of [0.9, 3.7]) SL.writingStand(k, { x: sx, z: 2.75, yaw: 0 }, 1.8, OAK);
  SL.standAshtray(k, 3.25, 3.0); SL.standAshtray(k, 0.55, 5.9);
  k.model('cash_register', wins[1] - 0.1, 1.05, cz + 0.42, Math.PI);
  if (!k.low) { SL.ashtray(k, wins[0] + 0.3, 1.05, cz - 0.05); k.model('notepads', wins[0] - 0.2, 1.05, cz - 0.08, 0.1, 0.2); k.model('notepads', wins[2] - 0.2, 1.05, cz - 0.08, -0.1, 0.2); }
  P.bench(k, { x: 0.45, z: 3.6, yaw: Math.PI / 2 }, 2.0, OAK);
  if (!k.low) D.paperStacks(k, 0.45, 0.47, 2.5, 1);   // a left newspaper (the bench runs from z 3.6 back to 1.6)
  k.artSlot('poster', x1 - 0.02, 2.2, 3.4, 2.2, 1.4, -1, 0, undefined, undefined, 'int.mad.telegraph_map'); { const a = k.art[k.art.length - 1]; if (a) a.text = 'TELEGRAMS · CABLEGRAMS · MONEY ORDERS'; }
  k.model('wall_clock', x1 - 0.01, 3.65, 3.4, -Math.PI / 2, 1.7);   // over the map
  // the building's lobby at the back corner: a door to the office stair and an elevator with its dial, a directory
  // (oversight mad_v5: the old open doorway here read as a clipped white square behind the cage; now a closed stair door)
  SL.carDoors(k, { x: 1.3, z: D0, yaw: 0 }, 1.1, 2.2, BRASS, tint(M.marble, '#8a7a66'));
  SL.elevatorDial(k, 1.3, 2.62, D0 - 0.02, 0, -1, 4, 7);
  { const g = SL.officeDoor(k, { x: x1 - 1.3, z: D0, yaw: 0 }, 0.95, 2.2, OAK, tint(M.paper, '#d4ccb6'));
    k.artSlot('sign', x1 - 1.3, g.y + 0.1, D0 - 0.036, 0.5, 0.12, 0, -1, undefined, undefined, 'int.mad.telegraph_window'); const a = k.art[k.art.length - 1]; if (a) a.text = 'OFFICES · STAIR'; }
  D.letterBoard(k, { x: 3.2, z: D0 - 0.03, yaw: Math.PI }, 0.9, 1.2, 1.5);
  // light: two rows of fluorescent tubes on the old ceiling, the counter's green-shaded lamps
  for (let z = 2.0; z < D0 - 0.8; z += 2.4) for (const x of [W * 0.3, W * 0.7]) P.fluorescent(k, x, z, H, 1.22, 2.2, Math.PI / 2, r.chance(0.12) ? 1 : 0);
  if (!k.low) for (const w of wins) C.bankersLamp(k, w + 0.3, cz + 0.5, 1.05, 0.6);
  P.trashCan(k, 2.95, 2.2); P.trashCan(k, 0.55, 5.3);
  // (oversight mad_v7: "still sparse") a wall rack of blank forms by the door, a fern in the front corner, the wall calendar
  // and a holiday-rates card by the stair door; the counter front and the floor take scuffs
  { const fx = x1 - 0.02, fz = 1.0;
    k.box(fx - 0.14, 1.0, fz, fx, 1.75, fz + 0.9, tint(OAK, '#5a3a20'), { collide: true });
    for (let r2 = 0; r2 < 3; r2++) for (let c2 = 0; c2 < 3; c2++) { const y = 1.04 + r2 * 0.24, z = fz + 0.04 + c2 * 0.28;
      k.box(fx - 0.135, y, z, fx - 0.005, y + 0.012, z + 0.26, tint(OAK, '#3a2410'), { occlude: false });
      if (!k.low) k.box(fx - 0.12, y + 0.012, z + 0.03, fx - 0.02, y + 0.05 + 0.03 * ((r2 + c2) % 3), z + 0.23, tint(M.paper, ['#f0e8d0', '#e8d8b8', '#f4d8c8'][(r2 + c2) % 3]), { occlude: false }); }
    k.artSlot('sign', fx - 0.15, 1.85, fz + 0.45, 0.8, 0.14, -1, 0, undefined, undefined, 'int.mad.telegraph_window'); const a = k.art[k.art.length - 1]; if (a) a.text = 'TELEGRAM BLANKS'; }
  C.pottedPalm(k, x1 - 0.45, WALL_T + 0.45, tint(M.chrome, '#8a6a3a'), 1.3);
  k.artSlot('sign', x1 - 2.6, 1.55, D0 - 0.02, 0.42, 0.58, 0, -1, undefined, undefined, 'int.mad.notice_cal'); { const a = k.art[k.art.length - 1]; if (a) a.text = 'DECEMBER 1974|S M T W T F S|1 2 3 4 5 6 7|8 9 10 11 12 13 14|15 16 17 18 19 20 21|22 23 24 25 26 27 28|29 30 31'; }
  k.artSlot('sign', 4.2, 1.4, D0 - 0.02, 0.5, 0.62, 0, -1, undefined, undefined, 'int.mad.notice_holiday'); { const a = k.art[k.art.length - 1]; if (a) a.text = 'HOLIDAY GREETINGS|Seasonal telegram|blanks 15 words|$1.95|Ask at any window'; }
  if (!k.low) { wornLane(k, W / 2 + 0.6, WALL_T + 0.3, W / 2, cz - 0.6, 1.6, 0); wornLane(k, 1.0, cz - 0.6, W - 1.0, cz - 0.6, 1.0, 0); }
  for (const x of [1.4, 3.9, 6.4]) k.slot('customer', x, 0, cz - 0.7, 0, { hours: ['08:00', '22:00'] });
}

// ------------------------------------------------------------------------------------------------ the Toy Center lobby
const MARB = tint(M.ashlar, '#cbbfa6'), MARB_DK = tint(M.marble, '#6e6252', { p: 3 }), BRONZE = tint(M.chrome, '#7a6038');
export function genToyCenter(c: GenCtx) {
  const { k, unit: u, r } = c;
  const W = u.w, D0 = Math.min(u.d, 11.8), H = 5.0, x0 = 0.12, x1 = W - 0.12;
  const cell = k.cell('interior.mad_toy_center', [x0, 0, WALL_T, x1, H, D0], 0); k.fillOf(cell, 0.5, 0.9);
  k.floor(0, WALL_T, W, D0, 0, { ...tint(M.terrazzo, '#b0a48c', { p: 4 }), wear: 0.4 } as Mat);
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
    const z = 5.2 + q * 2.0;
    SL.carDoors(k, { x: sx - 0.02 * nx, z, yaw: nx > 0 ? -Math.PI / 2 : Math.PI / 2 }, 1.1, 2.3, BRONZE, tint(M.marble, '#9a8c74'));
  }
  // the directory of showrooms at the back, lit, on a bronze stand; the guard's desk; the bridge sign
  k.box(W / 2 - 1.3, 0, D0 - 0.25, W / 2 + 1.3, 3.0, D0 - 0.05, BRONZE, { collide: true });
  k.artSlot('sign', W / 2, 1.75, D0 - 0.26, 2.3, 2.3, 0, -1, undefined, undefined, 'int.mad.dir_toy'); { const a = k.art[k.art.length - 1]; if (a) a.text = ['INTERNATIONAL TOY CENTER · 200 FIFTH AVENUE', 'BRIGHTWELL NOVELTY CO. ..... 4', 'COTTONTAIL PLUSH CO. ....... 5', 'GEMINI MODEL ROCKETS ...... 15', 'HALYARD SPORTING GOODS ..... 6', 'MAPLE LEAF DOLL CORP. ...... 9', 'MERRIWEATHER DOLLS ........ 14', 'PARAGON PUZZLE CO. ........ 10', 'PEWTER DRUM TOYS ........... 7', 'PINWHEEL GAMES ............ 11', 'RIDGEWAY HOBBY KITS ........ 3', 'STARLING TRAINS INC. ...... 12', 'WHIRLIGIG MFG. CO. ......... 8'].join('|'); }
  k.light(W / 2, 2.0, D0 - 0.8, [1.0, 0.92, 0.78], 1.2, 'bulb');
  k.artSlot('sign', W / 2, 3.6, D0 - 0.03, 4.8, 0.45, 0, -1, undefined, undefined, 'int.mad.toy_lobby_letters'); { const a = k.art[k.art.length - 1]; if (a) a.text = 'INTERNATIONAL TOY CENTER'; }
  C.pedestalDesk(k, { x: W / 2 + 2.6, z: 4.6, yaw: 0 }, 1.6, 0.7, tint(M.woodDark, '#4a3020'), { phone: true, lamp: true });
  k.slot('guard', W / 2 + 2.6, 0, 5.3, Math.PI, { hours: ['07:00', '20:00'] });
  // vitrines down the middle: the season's toys on stepped shelves under glass (tin robots, a train set, dolls, bears)
  for (const z of [3.4, 7.2]) {
    const vx = W / 2 - 1.1;
    SL.showcaseBase(k, vx, z, vx + 2.2, z + 0.9, 0.8, tint(M.woodDark, '#4a2c18'), BRONZE);
    SL.glassCase(k, vx + 0.05, 0.8, z + 0.05, vx + 2.15, 1.7, z + 0.85, BRONZE);
    SL.toyAssortment(k, vx + 0.08, 0.8, z + 0.06, 2.04, 0.78, z > 5 ? 3 : 0);   // the season's samples on felt risers, priced
  }
  // a tall bronze-and-glass wall case of sporting toys by the doors: bats racked upright, footballs, boxed sets on the shelves
  { const wx = x1 - 0.5, z0 = WALL_T + 1.0;
    k.box(wx, 0, z0, x1, 2.4, z0 + 1.6, BRONZE, { collide: true, faces: undefined });
    k.box(wx - 0.01, 0.3, z0 + 0.05, wx, 2.3, z0 + 1.55, M.glass, { glass: true, occlude: false });
    for (const y of [0.3, 1.05, 1.7]) k.box(wx + 0.02, y - 0.02, z0 + 0.05, x1 - 0.02, y, z0 + 1.55, tint(M.glass, '#c8d4d0'), { occlude: false });
    if (!k.low) {
      for (let q = 0; q < 4; q++) k.model('baseball_bat', wx + 0.22, 0.3 + 0.254, z0 + 0.2 + q * 0.1, 0.3 * q);
      k.model('football', wx + 0.25, 1.05 + 0.13, z0 + 0.95, Math.PI / 2, 0.6); k.model('baseball', wx + 0.25, 1.09, z0 + 1.3, 0);
      for (let q = 0; q < 3; q++) SL.toyBox(k, { x: x1 - 0.06, z: z0 + 0.25 + q * 0.42, yaw: -Math.PI / 2 }, 0.36, 0.26, 0.3, ['#8a2a20', '#2a5a8a', '#c89020'][q]);
      SL.tinRobot(k, wx + 0.25, 1.7, z0 + 0.6, Math.PI / 2, '#a0a8b0', 1.6); SL.tinRobot(k, wx + 0.25, 1.7, z0 + 1.0, Math.PI / 2, '#c04030', 1.6);
    } }
  // life: the mail chute by the directory, floor dials over the cars, an ashtray stand by each bank, the guard's paper
  SL.mailChute(k, W / 2 + 1.75, D0 - 0.02, 0, -1, H);
  for (const [sx, nx] of [[x0 + 0.02, 1], [x1 - 0.02, -1]] as [number, number][]) for (let q = 0; q < 3; q++) SL.elevatorDial(k, sx, 2.66, 5.2 + q * 2.0, nx, 0, (q * 5 + 2) % 15, 15);
  SL.standAshtray(k, x0 + 0.6, D0 - 1.2); SL.standAshtray(k, x1 - 0.6, 3.5); SL.standAshtray(k, x0 + 0.5, 4.15);
  // (oversight mad_v5: "sparse for a 1974 trade building") a waiting bench, the lobby clock, the morning's samples on a hand truck
  P.bench(k, { x: x0 + 0.33, z: 3.85, yaw: Math.PI / 2 }, 2.2, tint(M.woodDark, '#4a2c18'));
  k.model('wall_clock', x0 + 0.01, 3.55, 2.8, Math.PI / 2, 1.7);
  { const hf = { x: x1 - 1.5, z: D0 - 1.6, yaw: Math.PI / 2 + 0.35 }; D.handTruck(k, hf, 0.06, tint(M.paintRed, '#6a2a1a'));
    let y = 0.02; for (const [w, hh, col] of [[0.42, 0.36, '#a08060'], [0.38, 0.3, '#8a6a48'], [0.34, 0.28, '#b89a70']] as [number, number, string][]) { P.pbox(k, hf, -w / 2, y, -0.32, w / 2, y + hh, -0.07, tint(M.paper, col), { occlude: false }); if (!k.low) P.pbox(k, hf, -0.08, y + hh * 0.4, -0.322, 0.08, y + hh * 0.7, -0.32, M.paper, { occlude: false }); y += hh; }
    for (const [dx, dz, s0] of [[0.55, -0.2, 0.5], [0.6, 0.35, 0.44]]) { const cf = { x: hf.x - dx, z: hf.z + dz, yaw: 0.2 + dz }; P.pbox(k, cf, -s0 / 2, 0, -s0 / 2, s0 / 2, 0.38, s0 / 2, tint(M.paper, '#9a7a58'), { collide: 'cover' }); } }
  if (!k.low) { D.paperStacks(k, W / 2 + 2.9, 0.774, 4.95, 1); SL.ashtray(k, W / 2 + 2.15, 0.774, 4.85); }
  // bronze pendants, a rug runner from the doors, potted palms either side of the directory
  // brighter pools under the pendants (oversight mad_v4: "dim and lifeless"), each with its soft reflection in the terrazzo
  for (let z = 3.0; z < D0 - 1.5; z += 4.0) { C.globePendant(k, W / 2, z, H, 1.1, BRONZE, 3.4); if (!k.low) { const R = 1.8; k.quad([W / 2 - R, 0.009, z - R], [2 * R, 0, 0], [0, 0, 2 * R], [0, 1, 0], { c: [1, 1, 1], pat: Pat.Glint, p: R, wear: 0.15 }, { glass: true, tess: 99, uv0: [-R, -R] }); } }
  for (const x of [x0 + 0.9, x1 - 0.9]) for (const z of [6.2, 8.2]) C.sconce(k, x === x0 + 0.9 ? x0 + 0.03 : x1 - 0.03, 2.6, z, x === x0 + 0.9 ? 1 : -1, 0, 1.4, BRONZE);   // bronze sconces between the cars
  for (const x of [W / 2 - 2.0, W / 2 + 2.0]) C.pottedPalm(k, x, D0 - 0.8, BRONZE, 1.6);
  for (const x of [x0 + 0.5, x1 - 1.2]) C.pottedPalm(k, x, WALL_T + 0.55, BRONZE, 1.4);   // the front corners
  // (oversight mad_v8: an empty floor between the cases and the guard's desk) a runner from the doors to the directory, a
  // second bench there facing the cars with a buyer waiting on it, a fern at its end
  C.rug(k, W / 2 - 0.7, WALL_T + 0.8, W / 2 + 0.7, D0 - 1.3, 0.006, tint(M.fabricRust, '#6a2a22'), tint(M.fabricBrown, '#3a2418'));
  P.bench(k, { x: W / 2 + 1.75, z: 8.6, yaw: 0 }, 1.8, tint(M.woodDark, '#4a2c18'));
  k.slot('buyer', W / 2 + 2.65, 0, 8.6 - 0.05, Math.PI, { pose: 'sit', seat: 0.47, hours: ['09:00', '18:00'] });
  C.pottedPalm(k, W / 2 + 3.95, 8.6, BRONZE, 1.2);
  // the Toy Fair: buyers' posters on the front walls (February 1974, the trade's week at 200 Fifth)
  k.artSlot('sign', x0 + 0.02, 1.75, 2.75, 0.62, 0.86, 1, 0, undefined, undefined, 'int.mad.notice_toyfair'); { const a = k.art[k.art.length - 1]; if (a) a.text = 'AMERICAN TOY FAIR|FEB. 17 - 26, 1974|200 FIFTH AVENUE|Showrooms open 9 to 6|BUYERS WELCOME|Register at the desk'; }
  k.artSlot('sign', x1 - 0.02, 1.75, 3.6, 0.62, 0.86, -1, 0, undefined, undefined, 'int.mad.notice_toyfair2'); { const a = k.art[k.art.length - 1]; if (a) a.text = 'NEW FOR 1975|Preview the season|Floors 3 to 15|Trade only|No children|under 16'; }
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
  // the solid floor under it, in half-metre strips cut to the wedge (it was only drawn: nothing to stand on once engine cut its ground away)
  for (let x = Math.min(...xs), X = Math.max(...xs); x < X; x += 0.5) { const m = Math.min(X, x + 0.5), hit: number[] = []; for (const s of [x + 0.02, (x + m) / 2, m - 0.02]) { const h: number[] = []; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; if ((p[0] > s) !== (q[0] > s)) h.push(p[1] + (q[1] - p[1]) * (s - p[0]) / (q[0] - p[0])); }); if (h.length > 1) hit.push(Math.min(...h), Math.max(...h)); }
    if (hit.length) { const z0 = Math.min(...hit), z1 = Math.max(...hit); k.collider({ c: [(x + m) / 2, -0.06, (z0 + z1) / 2], h: [(m - x) / 2, 0.06, (z1 - z0) / 2], yaw: 0 }); } }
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
  P.displayCase(k, at(0.7, 1.7), caseL, { base: MAHOG });
  // in the case: two rows of boxes on the paper, the front row open with lids swung up (labels to the customer)
  { const n = Math.floor((caseL - 0.1) / 0.26);
    for (let q = 0; q < n; q++) for (const [row, out] of [[0, 1.62], [1, 1.36]] as [number, number][]) {
      if (k.low && (q + row) % 2) continue;
      const [lab, fld] = SL.CIGAR_LABELS[(q * 2 + row) % SL.CIGAR_LABELS.length];
      SL.cigarBox(k, at(0.75 + q * 0.26, out), row === 0 && q % 3 !== 2, lab, fld, 0.58);
    } }
  // the wall racks: boxes stacked on every shelf, a few standing open at eye level
  P.shelves(k, at(0.95, 0.33), bl * 0.62, { h: 2.4, d: 0.3, levels: 6, goods: 'boxes', fill: 0, mat: MAHOG });
  { const n = Math.floor((bl * 0.62 - 0.1) / 0.25);
    for (let l = 1; l < 6; l++) { const y = 0.12 + (l * (2.4 - 0.25)) / 6; for (let q = 0; q < n; q++) {
      if (k.low && q % 2) continue;
      const [lab, fld] = SL.CIGAR_LABELS[(q + l * 3) % SL.CIGAR_LABELS.length], open = l === 3 && q % 3 === 1, stack = open ? 1 : 1 + ((q * 7 + l) % 3);
      const kind = (q * 7 + l * 3) % 6;
      if (kind === 4) { const p = at(1.0 + q * 0.25 + 0.06, 0.2), p2 = at(1.0 + q * 0.25 + 0.17, 0.2); SL.tobaccoTin(k, p.x, y, p.z, fld); SL.tobaccoTin(k, p2.x, y, p2.z, lab); }
      else if (kind === 5) { SL.cigCarton(k, at(1.0 + q * 0.25 - 0.02, 0.27), y, fld); SL.cigCarton(k, at(1.0 + q * 0.25 - 0.02, 0.27), y + 0.056, lab); }
      else for (let h = 0; h < stack; h++) SL.cigarBox(k, at(1.0 + q * 0.25, 0.29), open && h === stack - 1, lab, fld, y + h * 0.059);
    } } }
  // the humidor in the nose: a mahogany cabinet glazed toward the room, boxes on its shelves; a magazine rack by the door
  const tip = nose[3];
  { const C: V2 = [tip[0] - 0.85, tip[1] + 0.05], dx = cxm - C[0], dz = czm - C[1], yaw = Math.atan2(-dx, -dz), hw = 0.38, hd = 0.22;
    const X: V2 = [Math.cos(yaw), -Math.sin(yaw)], Z: V2 = [Math.sin(yaw), Math.cos(yaw)];
    SL.humidor(k, { x: C[0] - X[0] * hw - Z[0] * hd, z: C[1] - X[1] * hw - Z[1] * hd, yaw }, hw * 2, hd * 2, 2.0, MAHOG); }
  const rack = { x: fB[0] - 0.4, z: 0.6, yaw: Math.PI };
  P.shelves(k, rack, 1.4, { h: 1.6, d: 0.3, levels: 4, goods: 'boxes', fill: 0, mat: tint(M.steel, '#5a5a52') });
  { const MAGS = ['SATURDAY COURIER|Fall Fashion Issue|Inside the Garden', 'SHOP & BENCH|Build a Hi-Fi|The 1975 Cars', "SCREEN WHISPERS|Hollywood's New Faces", 'TELE-WEEK|Fall Season Preview', 'CASEBOOK DETECTIVE|The Bowery Ripper', 'ROD & CREEL|Stripers in the Sound', 'MOTOR SPORT MONTHLY|Watkins Glen Report', 'GOTHAM NIGHTS|Where to Dance Now', 'HOME & HEARTH|Thanksgiving Menus', 'SPORT PAGES|Knicks Repeat?', 'THE WEEKLY LEDGER|Gas Lines Ahead', 'STARGAZER|Your 1975 Stars', 'PICTURE WEEK|The Moon, Five Years On', 'COUNTRY & TOWN|Autumn in Vermont'];
    for (let l = 0; l < 4; l++) { const y = 0.12 + (l * (1.6 - 0.25)) / 4; for (let q = 0; q < 5; q++) { if (k.low && q % 2) continue; const wx = rack.x - 0.12 - q * 0.27, wz = rack.z - 0.2;
      k.box(wx - 0.105, y, wz - 0.008, wx + 0.105, y + 0.28, wz + 0.006, tint(M.paper, '#e8e0cc'), { occlude: false });   // the magazine on its shelf
      k.artSlot('sign', wx, y + 0.14, wz + 0.0065, 0.2, 0.27, 0, 1, undefined, undefined, 'int.mad.mag'); const a = k.art[k.art.length - 1]; if (a) a.text = MAGS[(q + l * 5) % MAGS.length]; } }
    if (!k.low) for (let l = 0; l < 4; l++) k.box(rack.x - 1.4, 0.12 + (l * 1.35) / 4 + 0.16, rack.z - 0.24, rack.x, 0.12 + (l * 1.35) / 4 + 0.175, rack.z - 0.225, tint(M.chrome, '#8a8a80'), { occlude: false }); }   // the wire rails
  if (!k.low) D.paperStacks(k, rack.x - 0.7, 0.0, rack.z - 0.15, 2);   // the evening papers on the floor by the rack
  for (const bx of [rack.x - 0.35, rack.x - 1.05]) k.slot('browser', bx, 0, rack.z + 0.75, Math.PI, { hours: ['07:00', '22:00'] });   // browsers at the rack, facing it (local -z)
  // on the counter: the register, a table lighter and a cutter for the customers, a dish of matchbooks, packs in a dispenser
  { const r1 = at(caseL * 0.82 + 0.7, 1.32), l1 = at(0.95, 1.55), c1 = at(1.25, 1.55);
    k.model('cash_register', r1.x, 1.0, r1.z, fyaw + Math.PI);
    k.model('lighter', l1.x, 1.0, l1.z, fyaw + 0.5, 1.6);
    pbox2(k, c1, 0, 1.0, 0, 0.07, 1.06, 0.05, M.chrome);
    if (!k.low) for (let q = 0; q < 5; q++) { const p2 = at(1.6 + q * 0.09, 1.6); pbox2(k, p2, -0.028, 1.0, -0.011, 0.028, 1.088, 0.011, tint(M.paper, ['#b02a20', '#f0e8d8', '#2a6a3a', '#d8b040', '#1a3a7a'][q]), { occlude: false }); pbox2(k, p2, -0.029, 1.06, -0.012, 0.029, 1.075, 0.012, tint(M.paper, '#f4ecd8'), { occlude: false }); }   // packs (no real brands: plain liveries)
    SL.ashtray(k, at(2.1, 1.55).x, 1.0, at(2.1, 1.55).z); }
  k.model('postcards', fA[0] + 0.02, 1.4, fA[1] + 1.4, Math.PI / 2);
  { const p = at(bl * 0.4, 0.04); k.artSlot('sign', p.x, 3.3, p.z, 2.6, 0.4, iv[0], iv[1], undefined, undefined, 'int.mad.prow_cigar_sign'); } { const a = k.art[k.art.length - 1]; if (a) a.text = 'UNANIMOUS CIGAR STORES'; }
  { const p = at(caseL * 0.5 + 0.7, 1.0); k.slot('clerk', p.x, 0, p.z, Math.atan2(iv[0], iv[1]), { hours: ['06:00', '23:00'] }); }
  { const p = at(caseL * 0.5 + 0.7, 2.2); k.marker('shop', p.x, 0, p.z, 'cigar counter', { yaw: Math.atan2(-iv[0], -iv[1]) }); }   // where one buys
  for (const [al, out] of [[caseL * 0.3 + 0.7, 2.3], [caseL * 0.8 + 0.7, 2.25]] as [number, number][]) { const p = at(al, out); k.slot('customer', p.x, 0, p.z, Math.atan2(-iv[0], -iv[1]), { hours: ['07:00', '22:00'] }); }   // two at the case, facing the clerk
  P.pendant(k, cxm, czm, H, 0.9, 2.0); P.pendant(k, (cxm + tip[0]) / 2, (czm + tip[1]) / 2, H, 0.9, 1.6);
  P.wallClock(k, fA[0] + 0.6, 3.0, fA[1] + 0.32, 0, 1);
}
