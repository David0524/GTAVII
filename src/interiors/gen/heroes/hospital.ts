/**
 * Pennington General emergency room (content barks: "Pennington General!", "Pennington's on Ninth"), 9th Ave & W 26th St.
 * A city hospital ER in 1974 (grade WORN): ambulance doors off the street, triage window and desk, a waiting room of
 * bolted plastic-and-chrome seats with a TV on a bracket, a curved nurses' station, six curtained bays on ceiling
 * tracks with gurneys and IV poles, a trauma room under a big surgical lamp. Gameplay: the respawn point after death
 * ("You're out. Hospital bill's in the envelope."), bed markers per bay, hide spots, a payphone, the cashier window.
 * References (pass 3, references/contact/pass3_hospital.jpg): curved nurses' station (loc_2018730393), ward curtain
 * tracks (loc_2026168461), tile wards and iron beds (loc_2006678922/-923), corridors (documerica_558171).
 */
import { M, tint } from '../../kit/materials';
import type { Kit, V3 } from '../../kit/Kit';
import * as P from '../../kit/props';
import * as G from '../../kit/propsGap';
import * as D from '../../kit/dress';
import { type GenCtx, WALL_T, PARTY, fitRect, revealBox } from '../common';
import { facadeOpenings, ambulanceSpan } from '../../facade';
import { wallGrime, wornLane, paperLitter } from './pennDress';

const TILE = tint(M.subway, '#d6d8c8');            // glazed wall tile to dado height
const PAINT = tint(M.plasterGreen, '#b8c4ae');     // hospital green above
const FROSTED = tint(M.enamelWhite, '#dde3de');   // obscured glass, read as a pale opaque pane
const CURTAIN = { c: [0.62, 0.7, 0.66], pat: 24, p: 0, wear: 0.4 } as const;

/** Gurney: steel frame on casters, thin vinyl mattress, a folded sheet. Long axis along frame z. */
function gurney(k: Kit, x: number, z: number, yaw: number) {
  const f = { x, z, yaw };
  G.bb(k, f, -0.33, 0.62, -0.95, 0.33, 0.7, 0.95, M.steel, 0.02);
  G.bb(k, f, -0.31, 0.7, -0.92, 0.31, 0.78, 0.92, tint(M.vinylBrown, '#4a5a5a'), 0.03);
  G.bb(k, f, -0.29, 0.78, 0.45, 0.29, 0.82, 0.85, tint(M.enamelWhite, '#e8e4d8'), 0.02);
  for (const [lx, lz] of [[-0.28, -0.85], [0.28, -0.85], [-0.28, 0.85], [0.28, 0.85]]) { const [wx, wz] = P.toWorld(f, lx, lz); k.cyl(wx, 0.08, wz, 0.016, 0.54, M.chrome, 6); k.cyl(wx, 0, wz, 0.045, 0.08, M.rubber, 8); }
  k.collider({ c: [x, 0.4, z], h: [0.34, 0.4, 0.96], yaw, cover: true });
}
function ivPole(k: Kit, x: number, z: number) {
  k.cyl(x, 0, z, 0.22, 0.03, M.chrome, 5); k.cyl(x, 0.03, z, 0.012, 1.9, M.chrome, 6, { top: false });
  k.tube([x - 0.12, 1.92, z], [x + 0.12, 1.92, z], 0.008, M.chrome, 5);
  k.bbox(x + 0.1, 1.75, z, 0.05, 0.08, 0.02, 0, { c: [0.85, 0.88, 0.86], pat: 0, p: 0, wear: 0.1 } as never, 0.01, { glass: true });
}
/** Ceiling curtain track around three sides of a bay and the drawn curtain panels (one side left open). */
function curtainBay(k: Kit, x0: number, z0: number, x1: number, z1: number, H: number, openSide: 'z0' | 'z1') {
  const y = H - 0.3, cur = CURTAIN as never;
  const pts: V3[] = openSide === 'z0' ? [[x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0]] : [[x0, y, z1], [x0, y, z0], [x1, y, z0], [x1, y, z1]];
  for (let q = 0; q < 3; q++) k.tube(pts[q], pts[q + 1], 0.012, M.chrome, 5);
  // curtains on the two side runs, gathered in folds (alternating offsets), 0.25 m above the floor
  for (const [a, b] of [[pts[0], pts[1]], [pts[2], pts[3]]] as [V3, V3][]) {
    const L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(3, Math.round(L / 0.3));
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n, off = (i % 2 ? 0.05 : -0.05);
      const nx = (b[2] - a[2]) / L, nz = -(b[0] - a[0]) / L;
      const p0: V3 = [a[0] + (b[0] - a[0]) * t0 + nx * off, 0.25, a[2] + (b[2] - a[2]) * t0 + nz * off];
      const p1x = a[0] + (b[0] - a[0]) * t1 - nx * off, p1z = a[2] + (b[2] - a[2]) * t1 - nz * off;
      k.quad(p0, [p1x - p0[0], 0, p1z - p0[2]], [0, y - 0.28, 0], [nx, 0, nz], cur);
      k.quad([p1x, 0.25, p1z], [p0[0] - p1x, 0, p0[2] - p1z], [0, y - 0.28, 0], [-nx, 0, -nz], cur);
    }
  }
}

/** The street wall: the door and transom like coreFacade, plus the open ambulance recess (facade.ts alcove). */
function erFacade(c: GenCtx, cell: number, H: number) {
  const { k, unit: u } = c;
  const fo = facadeOpenings(u, c.b.year, c.b.fh);
  k.wall(0, WALL_T, u.w, WALL_T, 0, H, TILE, 1, fo.map((q) => ({ s0: q.s0, s1: q.s1, y0: q.y0, y1: Math.min(q.y1, H - 0.05) })));
  for (const q of fo) if (q.kind !== 'alcove') revealBox(k, q.s0, q.s1, q.y0, Math.min(q.y1, H - 0.05), M.chrome, q.y0 > 0.01);
  const d = fo.find((q) => q.kind === 'door')!, t = fo.find((q) => q.kind === 'transom');
  if (t) k.box(t.s0, t.y0, 0.06, t.s1, Math.min(t.y1, H - 0.05), 0.075, M.glass, { glass: true, occlude: false });
  k.portalRect(cell, -1, d.s0, 0, d.s1, 0, 0, d.y1);
  k.door(`${u.id}:street`, d.s0, 0, 0.12, d.s1 - d.s0, d.y1, 0, -1, { street: true, glazed: true, locked: u.locked, cellA: cell, cellB: -1, mat: tint(M.steel, '#9a9a92') });
}

/**
 * Ambulance entrance: an open recess off the street (concrete, yellow kerb paint, rubber bumper rails, caged bulkheads,
 * the EMERGENCY · AMBULANCE ENTRANCE sign over wire-glass double doors), then a short stretcher corridor into the hall
 * opposite the trauma room. The ambulance itself stops at the kerb (slot ambulance_kerb, for the vehicles stream).
 */
function ambulanceEntry(c: GenCtx, amb: [number, number], sx0: number, sx1: number, zIn: number, zWait: number, H: number, hall: number) {
  const { k, unit: u, r } = c;
  const [a0, a1] = amb, ay = Math.min(3.0, H - 0.15), dc = (a0 + a1) / 2;
  const CONC = tint(M.concrete, '#8a8880'), YEL = tint(M.enamelCream, '#d8b020'), RUB = tint(M.rubber, '#1a1a1a');
  // the recess
  const rec = k.cell('er_ambulance_bay', [a0, 0, 0, a1, ay, zIn], 0);
  k.portalRect(rec, -1, a0, 0, a1, 0, 0, ay);
  k.floor(a0, 0, a1, zIn, 0, CONC); k.ceiling(a0, 0, a1, zIn, ay, CONC);
  k.wall(a0, zIn, a0, 0, 0, ay, CONC, 1); k.wall(a1, 0, a1, zIn, 0, ay, CONC, 1);
  k.box(a0, 0, 0, a0 + 0.12, 0.004, zIn, YEL, { occlude: false }); k.box(a1 - 0.12, 0, 0, a1, 0.004, zIn, YEL, { occlude: false });
  for (const [x, nx] of [[a0, 1], [a1, -1]] as [number, number][]) for (const y of [0.45, 0.85]) k.box(Math.min(x, x + nx * 0.08), y, 0.2, Math.max(x, x + nx * 0.08), y + 0.12, zIn - 0.2, RUB, { collide: true });
  const ops = [{ s0: (a1 - a0) / 2 - 0.9, s1: (a1 - a0) / 2 + 0.9, y0: 0, y1: 2.25 }];
  k.wall(a0, zIn, a1, zIn, 0, ay, TILE, -1, ops, { collide: true });
  k.box(dc - 0.95, 2.25, zIn - 0.02, dc + 0.95, 2.32, zIn, M.steel, { occlude: false });
  k.box(dc - 0.75, 2.45, zIn - 0.05, dc + 0.75, 2.85, zIn - 0.01, tint(M.enamelWhite, '#c8281e'), { occlude: false });   // the red sign board
  k.artSlot('sign', dc, 2.65, zIn - 0.055, 1.4, 0.35, 0, -1, undefined, undefined, 'int.pennington_ambulance_sign');   // EMERGENCY · AMBULANCE ENTRANCE
  k.artSlot('notice', a0 + 0.02, 1.6, zIn - 0.8, 0.4, 0.3, 1, 0, undefined, undefined, 'int.pennington_ambulances_only');
  for (const z of [zIn * 0.35, zIn * 0.8]) { k.cyl(dc, ay - 0.12, z, 0.12, 0.12, tint(M.steel, '#4a4a44'), 8); k.cyl(dc, ay - 0.13, z, 0.09, 0.01, M.bulb, 8); k.light(dc, ay - 0.3, z, [1, 0.9, 0.72], 1.6, 'shade'); }
  k.slot('ambulance_kerb', dc, 0, -2.6, Math.PI / 2);
  // the stretcher corridor
  const corr = k.cell('er_ambulance_hall', [sx0, 0, zIn, sx1, H, zWait], 0);
  k.portalRect(rec, corr, dc - 0.9, zIn, dc + 0.9, zIn, 0, 2.25);
  k.portalRect(corr, hall, a0 + 0.6, zWait, a1 - 0.6, zWait, 0, 2.3);
  k.door(`${u.id}:amb_a`, dc - 0.9, 0, zIn + 0.05, 0.9, 2.2, 0, 1, { cellA: rec, cellB: corr, glazed: true, mat: tint(M.steel, '#8a8e86') });
  k.door(`${u.id}:amb_b`, dc + 0.9, 0, zIn + 0.05, 0.9, 2.2, Math.PI, -1, { cellA: rec, cellB: corr, glazed: true, mat: tint(M.steel, '#8a8e86') });
  k.floor(sx0, zIn, sx1, zWait, 0, tint(M.lino, '#7a7a68')); k.ceiling(sx0, zIn, sx1, zWait, H, M.acoustic);
  k.wall(sx0, zWait, sx0, zIn, 0, H, PAINT, 1); k.wall(sx1, zIn, sx1, zWait, 0, H, PAINT, 1);
  k.wall(sx1, zIn, sx0, zIn, 0, H, PAINT, -1, [{ s0: sx1 - (dc + 0.9), s1: sx1 - (dc - 0.9), y0: 0, y1: 2.25 }]);
  for (const [ax, az, bx, bz, nx] of [[sx0, zWait, sx0, zIn, 1], [sx1, zIn, sx1, zWait, -1]] as number[][]) k.quad([ax + nx * 0.004, 0, az], [bx - ax, 0, bz - az], [0, 1.4, 0], [nx, 0, 0], TILE);
  // a gurney parked against the wall, an oxygen cylinder on its cart, a linen hamper; wall bumper rail at stretcher height
  k.at(0, () => gurney(k, sx1 - 0.45, (zIn + zWait) / 2, 0));
  k.cyl(sx0 + 0.3, 0, zIn + 0.4, 0.11, 1.2, tint(M.paintDarkGreen, '#2e5a3a'), 10); k.cyl(sx0 + 0.3, 1.2, zIn + 0.4, 0.03, 0.12, M.chrome, 6);
  G.bb(k, { x: sx0 + 0.35, z: zWait - 0.6, yaw: 0 }, -0.25, 0, -0.3, 0.25, 0.85, 0.3, tint(M.fabricRust, '#d8d4c4'), 0.04, { collide: true });
  k.box(sx1 - 0.05, 0.75, zIn + 0.3, sx1, 0.9, zWait - 0.3, tint(M.woodDark, '#5a4a3a'), { occlude: false });
  k.slot('staff_orderly', dc, 0, zIn + 0.9, 0, { tag: 'pushing_gurney' });
  P.fluorescent(k, (sx0 + sx1) / 2, (zIn + zWait) / 2, H, 1.22, 2.2, Math.PI / 2, r.chance(0.25) ? 1 : 0);
}

export function genHospitalER(c: GenCtx) {
  const { k, unit: u, r } = c;
  const H = 3.2;
  const x0 = PARTY, x1 = u.w - PARTY;
  const rc = fitRect(c.ring, [x0, WALL_T, x1, WALL_T + 4], [x0, WALL_T, x1, 24], [], 0.3);
  const zEnd = Math.max(WALL_T + 12, rc[3] > 0 ? rc[3] : u.d - 0.3);
  const zWait = WALL_T + Math.min(6, (zEnd - WALL_T) * 0.33);     // waiting room depth
  const zHall1 = zWait + 2.2;                                      // corridor (nurses' station) behind it
  // ------------------------------------------------ the ambulance strip (facade.ts ambulanceSpan: an open drive-up recess)
  const amb = ambulanceSpan(u), ambRight = !!amb && amb[0] > u.w / 2;
  const sx0 = amb ? (ambRight ? amb[0] - 0.15 : x0) : x1, sx1 = amb ? (ambRight ? x1 : amb[1] + 0.15) : x1;
  const wx0 = amb && !ambRight ? sx1 : x0, wx1 = amb && ambRight ? sx0 : x1, W = wx1 - wx0;   // the waiting room's x range
  // ------------------------------------------------ waiting room + triage
  const wait = k.cell('er_waiting', [wx0, 0, WALL_T, wx1, H, zWait], 0);
  erFacade(c, wait, H);
  k.room(wx0, WALL_T, wx1, zWait, 0, H, { floor: tint(M.lino, '#8a8270'), wall: PAINT, ceiling: M.acoustic }, {}, { skip: ['z0', 'z1'] });
  for (const [ax, az, bx, bz, nx, nz] of [[wx0, WALL_T, wx0, zWait, 1, 0], [wx1, zWait, wx1, WALL_T, -1, 0]] as number[][]) k.quad([ax + nx * 0.004, 0, az], [bx - ax, 0, bz - az], [0, 1.4, 0], [nx, 0, nz], TILE);
  // rows of bolted chrome-and-plastic seats facing the triage window, a TV on a wall bracket
  k.at(0, () => {
    for (let z = WALL_T + 1.2; z < zWait - 1.6; z += 1.1) for (let x = wx0 + 0.6; x < wx0 + W * 0.5; x += 0.55) { G.dinetteChair(k, { x, z, yaw: Math.PI }, r.pick([M.vinylOrange, M.vinylGreen, tint(M.vinylOrange, '#c8902a')])); k.slot('public_patient_waiting', x, 0, z, 0, { pose: 'sit', seat: 0.46 }); }   // facing the triage window
  });
  k.box(wx0 + 0.05, 2.2, zWait - 1.6, wx0 + 0.45, 2.25, zWait - 1.2, M.steel, { occlude: false });
  k.at(2.25, () => P.consoleTV(k, { x: wx0 + 0.3, z: zWait - 1.4, yaw: -Math.PI / 2 }, true));
  k.marker('tv', wx0 + 0.3, 2.6, zWait - 1.4, 'waiting-room TV');
  // triage window and desk on the back wall's right half, cashier window beside it. Screening (review): the window is
  // frosted below eye height and a solid wall carries it, so the bays are not on view from the seats
  const tx0 = wx0 + W * 0.58, tx1 = wx1 - 0.3;
  k.at(0, () => G.bb(k, { x: (tx0 + tx1) / 2, z: zWait - 0.35, yaw: 0 }, -(tx1 - tx0) / 2, 0, -0.3, (tx1 - tx0) / 2, 1.05, 0.3, tint(M.formicaCream, '#d8d0b8'), 0.02, { collide: 'cover' }));
  k.box(tx0, 1.05, zWait - 0.08, tx1, 1.75, zWait - 0.07, FROSTED, { occlude: false });
  k.box(tx0, 1.75, zWait - 0.08, tx1, 2.1, zWait - 0.07, M.glass, { glass: true, occlude: false });
  k.box(tx0 + 0.15, 1.05, zWait - 0.1, tx0 + 0.55, 1.12, zWait - 0.06, M.steel, { occlude: false });    // the pass slot
  k.slot('staff_triage_nurse', (tx0 + tx1) / 2, 0, zWait + 0.4, Math.PI, { prio: 1, tag: 'writing' });
  k.marker('service', (tx0 + tx1) / 2, 0, zWait - 0.9, 'triage (treatment for cash; the bill comes in an envelope)');
  k.marker('register', tx1 - 0.4, 1.05, zWait - 0.35, 'cashier window');
  k.artSlot('notice', (tx0 + tx1) / 2, 2.3, zWait - 0.06, 1.0, 0.3, 0, -1, undefined, undefined, 'int.er_triage_sign');
  k.box(tx1 + 0.17, 1.33, zWait - 0.012, tx1 + 0.53, 1.62, zWait - 0.008, tint(M.paper, '#ece6d4'), { occlude: false }); k.artSlot('notice', tx1 + 0.35, 1.475, zWait - 0.014, 0.34, 0.27, 0, -1, undefined, undefined, 'int.pennington_triage_notice');   // ALL PATIENTS MUST REGISTER AT THE WINDOW (taped beside it)
  k.at(0, () => G.wallPayphone(k, { x: wx1 - 0.02, z: WALL_T + 1.2, yaw: Math.PI / 2 }, 'ER payphone'));
  k.marker('spawn', wx0 + W * 0.3, 0, WALL_T + 1.0, 'respawn after death (Pennington General)');
  k.marker('wait', wx0 + 0.9, 0.45, WALL_T + 1.2, 'waiting-room seats');
  for (let x = wx0 + 1.5; x < wx1; x += 3) P.fluorescent(k, x, (WALL_T + zWait) / 2, H, 1.22, 1.25, 0, x > wx0 + 4 && x < wx0 + 7.5 ? 1 : 0);   // v3: dimmer, one tube out
  // ------------------------------------------------ corridor with the nurses' station
  const hall = k.cell('er_hall', [x0, 0, zWait, x1, H, zHall1], 0);
  const doorX = wx0 + W * 0.3;
  // the swing doors are solid steel (screening); the triage opening is frosted below eye height
  const hallOps = [{ s0: doorX - 0.75 - x0, s1: doorX + 0.75 - x0, y0: 0, y1: 2.2 }, { s0: tx0 - x0, s1: tx1 - x0, y0: 1.05, y1: 2.1 }];
  const zAmbIn = WALL_T + 2.6;
  if (amb) hallOps.push({ s0: amb[0] + 0.6 - x0, s1: amb[1] - 0.6 - x0, y0: 0, y1: 2.3 });
  k.use(wait);   // the waiting-room face belongs to (and is lit by) the waiting room
  k.wall(x1, zWait, x0, zWait, 0, H, PAINT, 1, hallOps.map((q) => ({ s0: (x1 - x0) - q.s1, s1: (x1 - x0) - q.s0, y0: q.y0, y1: q.y1, depth: 0.15 })));
  // the back wall reads as a hospital wall: a clock over the doors, public-health posters, a bulletin board
  P.wallClock(k, doorX, 2.55, zWait - 0.03, 0, -1);
  k.artSlot('poster', doorX - 1.6, 1.6, zWait - 0.02, 0.5, 0.7, 0, -1, undefined, undefined, 'int.er_poster_bp');
  k.artSlot('poster', doorX + 1.25, 1.6, zWait - 0.02, 0.5, 0.7, 0, -1, undefined, undefined, 'int.er_poster_vd');
  k.box(tx0 - 1.2, 1.2, zWait - 0.03, tx0 - 0.2, 1.9, zWait - 0.01, tint(M.woodDark, '#9a7a52'), { occlude: false });
  for (let q = 0; q < 5; q++) k.box(tx0 - 1.12 + q * 0.18, 1.3 + (q % 2) * 0.25, zWait - 0.035, tx0 - 0.98 + q * 0.18, 1.52 + (q % 2) * 0.25, zWait - 0.031, tint(M.paper, q % 2 ? '#efe8d4' : '#d8e0e8'), { occlude: false });
  k.use(hall);
  k.wall(x0, zWait, x1, zWait, 0, H, PAINT, 1, hallOps, { collide: true });
  k.portalRect(wait, hall, doorX - 0.75, zWait, doorX + 0.75, zWait, 0, 2.2);
  k.door(`${u.id}:swing_a`, doorX - 0.75, 0, zWait + 0.05, 0.75, 2.1, 0, 1, { cellA: wait, cellB: hall, mat: tint(M.steel, '#5e6a62') });
  k.door(`${u.id}:swing_b`, doorX + 0.75, 0, zWait + 0.05, 0.75, 2.1, Math.PI, -1, { cellA: wait, cellB: hall, mat: tint(M.steel, '#5e6a62') });   // v4: painted, scuffed green-grey, not a blank white pair
  if (amb) { ambulanceEntry(c, amb, sx0, sx1, zAmbIn, zWait, H, hall); k.use(hall); }
  k.floor(x0, zWait, x1, zHall1, 0, tint(M.lino, '#7a7a68')); k.ceiling(x0, zWait, x1, zHall1, H, M.acoustic);
  k.wall(x1, zWait, x1, zHall1, 0, H, PAINT, 1); k.wall(x0, zHall1, x0, zWait, 0, H, PAINT, 1);
  // v4: the corridor's walls are plain k.wall planes; give them the layered trim room() walls get (rail, cornice, outlets, vent)
  k.trimEdge(x0, zWait, x1, zWait, 0, H, hallOps, PAINT, undefined, true);
  k.trimEdge(x1, zWait, x1, zHall1, 0, H, [], PAINT, undefined, false);
  k.trimEdge(x0, zHall1, x0, zWait, 0, H, [], PAINT, undefined, false);
  // curved nurses' station (a ring of bevelled counter segments), chart rack, a telephone
  const FW = x1 - x0;
  const ncx = x0 + FW * 0.65, ncz = zHall1 - 0.2;
  for (let q = 0; q < 7; q++) { const a = Math.PI * (0.1 + q * 0.8 / 6), sx = ncx + Math.cos(a) * 1.4, sz = ncz - Math.sin(a) * 0.9; k.bbox(sx, 0.55, sz, 0.32, 0.55, 0.12, Math.PI / 2 - a, tint(M.formicaCream, '#d0c8b0'), 0.02, { collide: 'cover' }); }
  const nurseId = k.slot('staff_nurse', ncx, 0, ncz - 0.1, 0, { tag: 'phone' });   // the charge nurse; her rounds (walk) are set once the bays exist
  k.marker('service', ncx, 0, ncz - 1.4, "nurses' station");
  P.fluorescent(k, ncx, ncz - 0.4, H, 1.22, 2.6, Math.PI / 2);
  P.fluorescent(k, x0 + FW * 0.25, (zWait + zHall1) / 2, H, 1.22, 1.4, Math.PI / 2, 1);   // v3: the corridor's far tube is out
  // ------------------------------------------------ treatment bays + trauma room
  const bays = k.cell('er_bays', [x0, 0, zHall1, x1, H, zEnd], 0);
  k.room(x0, zHall1, x1, zEnd, 0, H, { floor: tint(M.lino, '#8a8a78'), wall: TILE, ceiling: M.acoustic }, {}, { skip: ['z0'] });
  const traumaW = Math.min(4.2, FW * 0.35), bx1 = x1 - traumaW - 0.15;
  // screen wall between the hall and the bays (review: the waiting room saw straight in): a wide opening at the far end for
  // the bays and one in front of the trauma room on the ambulance stretcher line; neither lines up with the swing doors
  const scr = [[x0 + 0.2, x0 + 2.2], [bx1 + 0.3, x1 - 0.3]];
  k.use(hall);
  k.wall(x0, zHall1, x1, zHall1, 0, H, PAINT, -1, scr.map(([a, b]) => ({ s0: a - x0, s1: b - x0, y0: 0, y1: 2.3 })), { collide: true });
  k.wall(x1, zHall1, x0, zHall1, 0, H, TILE, -1, scr.map(([a, b]) => ({ s0: x1 - b, s1: x1 - a, y0: 0, y1: 2.3 })));
  k.trimEdge(x1, zHall1, x0, zHall1, 0, H, scr.map(([a, b]) => ({ s0: x1 - b, s1: x1 - a, y0: 0, y1: 2.3 })), PAINT, undefined, false);
  k.use(bays);
  for (const [a, b] of scr) k.portalRect(hall, bays, a, zHall1, b, zHall1, 0, 2.3);
  const nBays = Math.max(2, Math.floor((bx1 - x0) / 2.3)), bw = (bx1 - x0) / nBays, bd = Math.min(3.0, (zEnd - zHall1) - 1.2);
  const bayIds: string[] = [];
  for (let q = 0; q < nBays; q++) {
    const a = x0 + q * bw, b = a + bw - 0.05, zb0 = zEnd - bd;
    curtainBay(k, a + 0.05, zb0, b, zEnd - 0.05, H, 'z0');
    k.at(0, () => gurney(k, (a + b) / 2, zEnd - bd / 2 - 0.1, 0));
    ivPole(k, b - 0.3, zEnd - 0.4);
    k.marker('bed', (a + b) / 2, 0.78, zEnd - bd / 2, `treatment bay ${q + 1}`);
    void r.chance(0.5);   // (the roll that used to decide a patient; kept so later rolls match)
    bayIds.push(k.slot('public_patient_bed', (a + b) / 2, 0.78, zEnd - bd / 2 - 0.1, Math.PI, { pose: 'lie', tag: q % 2 ? 'bandaged' : undefined }));   // head to the back wall
    k.slot('public_relative', b - 0.32, 0, zEnd - bd / 2 - 0.3, -Math.PI / 2, { tag: 'worried' });                                                         // standing at the bedside
    if (q === nBays - 1) k.marker('hide', (a + b) / 2, 0, zb0 + 0.3, 'behind a drawn curtain');
    P.fluorescent(k, (a + b) / 2, zEnd - bd / 2, H, 1.22, 1.3, Math.PI / 2, q === 1 ? 1 : 0);
  }
  // trauma room: half-glazed partition, the big round surgical lamp, a table, instrument trolley
  k.wall(bx1 + 0.15, zEnd, bx1 + 0.15, zHall1 + 0.6, 0, H, TILE, 1, [{ s0: 0.5, s1: (zEnd - zHall1 - 0.6) - 0.5, y0: 1.1, y1: 2.2 }]);
  k.wall(bx1 + 0.15, zHall1 + 0.6, bx1 + 0.15, zEnd, 0, H, TILE, -1, [{ s0: 0.5, s1: (zEnd - zHall1 - 0.6) - 0.5, y0: 1.1, y1: 2.2 }]);
  const tcx = bx1 + 0.15 + traumaW / 2, tcz = (zHall1 + zEnd) / 2 + 0.6;
  k.at(0, () => gurney(k, tcx, tcz, 0));
  const docId = k.slot('staff_doctor', tcx - 0.75, 0, tcz, Math.PI / 2, { tag: 'examining' });   // at the trauma table
  k.slot('staff_nurse', tcx + 0.75, 0, tcz, -Math.PI / 2, { walk: bayIds.slice(0, 3) });
  { const ns = k.slots.find((s) => s.id === nurseId); if (ns) ns.walk = [...bayIds, docId]; }   // the charge nurse does the rounds of the bays
  k.cyl(tcx, H - 0.1, tcz, 0.05, 0.1, M.steel, 8); k.tube([tcx, H - 0.1, tcz], [tcx + 0.3, H - 0.7, tcz], 0.025, M.steel, 6);
  k.cyl(tcx + 0.3, H - 0.85, tcz, 0.36, 0.15, tint(M.enamelWhite, '#e0e0d8'), 16, { r1: 0.3 });
  k.cyl(tcx + 0.3, H - 0.86, tcz, 0.3, 0.01, M.bulb, 16);
  k.light(tcx + 0.2, H - 1.0, tcz, [1, 0.97, 0.9], 3.0, 'bulb');
  k.at(0, () => { G.bb(k, { x: tcx + 1.1, z: tcz - 0.4, yaw: 0 }, -0.3, 0.8, -0.2, 0.3, 0.83, 0.2, M.steel, 0.01); for (const [lx, lz] of [[-0.27, -0.17], [0.27, -0.17], [-0.27, 0.17], [0.27, 0.17]]) k.cyl(tcx + 1.1 + lx, 0, tcz - 0.4 + lz, 0.01, 0.8, M.chrome, 5); });
  k.marker('bed', tcx, 0.78, tcz, 'trauma room table');
  k.marker('stash', x1 - 0.4, 0, zEnd - 0.3, 'drug cabinet (locked)');
  // ------------------------------------------------ art pass v2 (3 Dec): equipment, density, practicals
  const STEEL = tint(M.steel, '#a8aca4'), ENAMEL = tint(M.enamelWhite, '#e4e4dc');
  k.use(bays);
  for (let q = 0; q < nBays; q++) {
    const a = x0 + q * bw, b = a + bw - 0.05, zb0 = zEnd - bd, cx = (a + b) / 2;
    k.at(0, () => {
      // bedside cabinet with drawers, a kidney dish and a water jug on top
      G.bb(k, { x: a + 0.35, z: zEnd - 0.35, yaw: 0 }, -0.22, 0.05, -0.2, 0.22, 0.75, 0.2, ENAMEL, 0.015, { collide: 'cover' });
      for (let d = 0; d < 3; d++) k.box(a + 0.15, 0.12 + d * 0.2, zEnd - 0.555, a + 0.55, 0.28 + d * 0.2, zEnd - 0.545, STEEL, { occlude: false });
      for (const [lx, lz] of [[-0.18, -0.16], [0.18, -0.16], [-0.18, 0.16], [0.18, 0.16]]) k.cyl(a + 0.35 + lx, 0, zEnd - 0.35 + lz, 0.025, 0.05, M.rubber, 6);
      k.cyl(a + 0.28, 0.75, zEnd - 0.3, 0.05, 0.16, tint(M.glass, '#c8d8d8'), 10, { r1: 0.04 }); k.bbox(a + 0.42, 0.765, zEnd - 0.4, 0.09, 0.015, 0.05, 0, STEEL, 0.01, { occlude: false });
      // a visitor's chair, a pedal bin, a folded blanket and the chart on the gurney's foot
      P.chromeChair(k, { x: a + 0.4, z: zb0 + 0.7, yaw: Math.PI / 2 + 0.3 }, tint(M.vinylBrown, '#5a6a6a'));
      k.cyl(b - 0.25, 0, zb0 + 0.9, 0.14, 0.42, ENAMEL, 10); k.cyl(b - 0.25, 0.42, zb0 + 0.9, 0.15, 0.03, STEEL, 10);
      const gz = zEnd - bd / 2 - 0.1;
      k.bbox(cx, 0.81, gz - 0.55, 0.27, 0.03, 0.18, 0, tint(M.fabricCamel, '#c8b89a'), 0.02, { occlude: false });
      k.box(cx - 0.12, 0.45, gz - 0.97, cx + 0.12, 0.75, gz - 0.95, tint(M.wood, '#a8885a'), { occlude: false }); k.box(cx - 0.1, 0.47, gz - 0.975, cx + 0.1, 0.72, gz - 0.97, tint(M.paper, '#f0ece0'), { occlude: false });
    });
    // the wall panel over the head: oxygen and suction outlets with gauges, a BP gauge on its cuff hook, a call button
    k.box(cx - 0.45, 1.3, zEnd - 0.04, cx + 0.45, 1.65, zEnd - 0.01, tint(M.enamelWhite, '#d8dcd4'), { occlude: false });
    for (const [gx, col] of [[-0.3, '#3a8a4a'], [-0.1, '#e8e8e0'], [0.15, '#2a2a2a']] as [number, string][]) { k.tube([cx + gx, 1.48, zEnd - 0.04], [cx + gx, 1.48, zEnd - 0.09], 0.035, tint(M.paintRed, col), 10); k.tube([cx + gx, 1.48, zEnd - 0.09], [cx + gx, 1.48, zEnd - 0.095], 0.03, tint(M.enamelWhite, '#f4f4ec'), 10); }
    k.box(cx + 0.28, 1.36, zEnd - 0.07, cx + 0.42, 1.6, zEnd - 0.04, tint(M.steel, '#5a5a56'), { occlude: false }); k.tube([cx + 0.35, 1.36, zEnd - 0.06], [cx + 0.3, 1.0, zEnd - 0.08], 0.006, M.black, 4);
    k.cyl(cx - 0.3, 1.24, zEnd - 0.04, 0.05, 0.12, tint(M.glass, '#d8e4e0'), 10);   // the suction bottle
    // top-up (oversight queue): a CRT monitor on a wall arm, the pillow, a step stool, a gown on a hook, the call cord
    { const mx = a + 0.95, mz = zEnd - 0.3;
      k.box(mx - 0.02, 1.85, zEnd - 0.06, mx + 0.02, 1.95, zEnd - 0.01, STEEL, { occlude: false }); k.tube([mx, 1.9, zEnd - 0.05], [mx, 1.9, mz], 0.015, STEEL, 5);
      k.bbox(mx, 1.9, mz - 0.05, 0.16, 0.13, 0.15, 0, tint(M.paintGrey, '#c8c4b8'), 0.02, { occlude: false });
      k.box(mx - 0.12, 1.82, mz - 0.205, mx + 0.08, 1.98, mz - 0.2, tint(M.tvGlow, '#3a8a5a', { e: 0.6 }), { occlude: false });
      const gz = zEnd - bd / 2 - 0.1;
      k.bbox(cx, 0.86, gz + 0.68, 0.22, 0.05, 0.14, 0, tint(M.enamelWhite, '#f0ece4'), 0.04, { occlude: false });
      k.at(0, () => { k.box(b - 0.6, 0, zb0 + 0.3, b - 0.3, 0.22, zb0 + 0.55, STEEL, { collide: 'cover' }); k.box(b - 0.62, 0.22, zb0 + 0.28, b - 0.28, 0.24, zb0 + 0.57, M.rubber, { occlude: false }); });
      k.box(a + 0.14, 0.75, zEnd - 0.55, a + 0.32, 0.8, zEnd - 0.42, tint(M.fabricDenim, '#9ab0c0'), { occlude: false });   // a folded gown on the bedside cabinet's top (resting on it; it used to hang in mid-air at the bay's far end)
      k.tube([a + 0.6, 1.4, zEnd - 0.05], [a + 0.75, 0.9, zEnd - 0.4], 0.006, tint(M.paintRed, '#c8c0a0'), 3); k.cyl(a + 0.75, 0.84, zEnd - 0.4, 0.03, 0.06, tint(M.paintRed, '#c83a2a'), 6); }
    // the wall diagnostic set (otoscope and ophthalmoscope heads on a charger), a chart holder, a tissue box, a glove box,
    // a bedpan on the cabinet's lower shelf, a hanging thermometer
    k.box(a + 1.3, 1.3, zEnd - 0.06, a + 1.55, 1.45, zEnd - 0.01, tint(M.paintGrey, '#d8d4c8'), { occlude: false });
    for (const ox of [1.36, 1.49]) { k.cyl(a + ox, 1.45, zEnd - 0.04, 0.015, 0.14, M.black, 6); k.cyl(a + ox, 1.59, zEnd - 0.04, 0.02, 0.03, M.chrome, 6); }
    k.box(b - 0.32, 1.1, zEnd - 0.04, b - 0.06, 1.4, zEnd - 0.01, tint(M.wood, '#a8885a'), { occlude: false }); k.box(b - 0.3, 1.12, zEnd - 0.045, b - 0.08, 1.36, zEnd - 0.04, tint(M.paper, '#f0ece0'), { occlude: false });
    k.box(a + 0.22, 0.75, zEnd - 0.5, a + 0.34, 0.83, zEnd - 0.42, tint(M.paper, '#e8d8e8'), { occlude: false });
    k.box(a + 0.38, 0.75, zEnd - 0.52, a + 0.5, 0.8, zEnd - 0.4, tint(M.paper, '#5a8ab8'), { occlude: false });
    k.cyl(a + 0.35, 0.06, zEnd - 0.35, 0.12, 0.05, ENAMEL, 10);
    k.cyl(a + 1.65, 1.2, zEnd - 0.03, 0.012, 0.18, tint(M.glass, '#e8e8f0'), 5);
    // an exam lamp on a wall arm, glove and towel dispensers, a sharps box, a shelf of dressings over the cabinet
    k.cyl(b - 0.15, 1.75, zEnd - 0.05, 0.04, 0.08, STEEL, 8); k.tube([b - 0.15, 1.8, zEnd - 0.05], [b - 0.5, 1.9, zEnd - 0.5], 0.012, STEEL, 5); k.tube([b - 0.5, 1.9, zEnd - 0.5], [b - 0.6, 1.75, zEnd - 0.65], 0.01, STEEL, 5);
    k.cyl(b - 0.6, 1.62, zEnd - 0.65, 0.11, 0.13, tint(M.enamelWhite, '#e8e8e0'), 12, { r1: 0.05 });
    k.box(a + 0.7, 1.15, zEnd - 0.1, a + 0.95, 1.3, zEnd - 0.01, tint(M.paper, '#5a8ab8'), { occlude: false }); k.box(a + 1.0, 1.1, zEnd - 0.12, a + 1.25, 1.35, zEnd - 0.01, tint(M.enamelWhite, '#f0f0ea'), { occlude: false });
    k.box(a + 1.7, 1.0, zEnd - 0.1, a + 1.85, 1.2, zEnd - 0.01, tint(M.paintRed, '#c8a020'), { occlude: false });   // sharps box on the back wall (validator: it hung on the curtain)
    k.box(a + 0.12, 1.4, zEnd - 0.3, a + 0.6, 1.42, zEnd - 0.02, STEEL, { occlude: false });
    for (let q2 = 0; q2 < 5; q2++) k.box(a + 0.14 + q2 * 0.09, 1.42, zEnd - 0.25, a + 0.21 + q2 * 0.09, 1.5 + (q2 % 2) * 0.04, zEnd - 0.08, tint(M.paper, ['#f0ece0', '#c8d8e8', '#e8d8c8'][q2 % 3]), { occlude: false });
  }
  k.at(0, () => {
    // the crash cart: a red steel trolley with drawers, the defibrillator on top; a wheelchair and a linen cart in the aisle ends
    const cxc = x0 + 0.6, czc = zHall1 + 0.5;
    G.bb(k, { x: cxc, z: czc, yaw: Math.PI / 2 }, -0.35, 0.12, -0.25, 0.35, 1.0, 0.25, tint(M.paintRed, '#b02a24'), 0.02, { collide: 'cover' });
    for (let d = 0; d < 4; d++) k.box(cxc + 0.255, 0.18 + d * 0.2, czc - 0.3, cxc + 0.265, 0.34 + d * 0.2, czc + 0.3, tint(M.paintRed, '#c83a30'), { occlude: false });
    for (const [lx, lz] of [[-0.2, -0.3], [0.2, -0.3], [-0.2, 0.3], [0.2, 0.3]]) k.cyl(cxc + lx, 0, czc + lz, 0.045, 0.12, M.rubber, 8);
    k.bbox(cxc, 1.1, czc, 0.2, 0.1, 0.18, 0, tint(M.steel, '#4a4a46'), 0.02, { occlude: false }); for (const pz of [-0.08, 0.08]) k.cyl(cxc - 0.05, 1.2, czc + pz, 0.04, 0.04, tint(M.enamelWhite, '#e8e4d8'), 8);
    { const wx = bx1 - 0.6, wz = zHall1 + 0.5, f = { x: wx, z: wz, yaw: Math.PI / 2 };   // the wheelchair
      for (const s2 of [-1, 1]) { const [hx, hz] = P.toWorld(f, s2 * 0.28, 0.05); k.tube([hx, 0.3, hz - 0.0], [hx, 0.3, hz], 0.3, M.chrome, 16); }
      G.bb(k, f, -0.24, 0.45, -0.2, 0.24, 0.5, 0.22, tint(M.vinylBrown, '#2a2a2a'), 0.02); G.bb(k, f, -0.24, 0.5, 0.2, 0.24, 0.95, 0.24, tint(M.vinylBrown, '#2a2a2a'), 0.02);
      for (const s2 of [-1, 1]) { const [px, pz] = P.toWorld(f, s2 * 0.22, -0.3); k.cyl(px, 0, pz, 0.06, 0.03, M.rubber, 8); }
      k.collider({ c: [wx, 0.45, wz], h: [0.32, 0.45, 0.35], yaw: Math.PI / 2, cover: true }); }
  });
  // trauma room: an instrument tray, the anaesthesia machine, oxygen cylinders, a scrub sink, a lit X-ray viewbox
  k.at(0, () => {
    for (let q = 0; q < 6; q++) k.box(tcx + 0.88 + q * 0.07, 0.83, tcz - 0.5, tcx + 0.9 + q * 0.07, 0.84, tcz - 0.3, tint(M.chrome, '#d8d8d0'), { occlude: false });
    const ax = x1 - 0.45, az = tcz + 0.9;
    G.bb(k, { x: ax, z: az, yaw: Math.PI / 2 }, -0.3, 0.1, -0.25, 0.3, 1.2, 0.25, tint(M.paintGrey, '#8a9a8a'), 0.02, { collide: 'cover' });
    for (const [lx, lz] of [[-0.22, -0.26], [0.22, -0.26], [-0.22, 0.26], [0.22, 0.26]]) k.cyl(ax + lx, 0, az + lz, 0.045, 0.1, M.rubber, 8);   // casters (validator: it floated 10 cm)
    for (let q = 0; q < 3; q++) k.tube([ax - 0.26, 1.0, az - 0.15 + q * 0.15], [ax - 0.3, 1.0, az - 0.15 + q * 0.15], 0.045, tint(M.enamelWhite, '#f0f0e8'), 10);
    k.cyl(ax, 1.2, az, 0.06, 0.3, tint(M.glass, '#2a3a3a'), 10); k.tube([ax - 0.1, 1.3, az], [tcx + 0.3, 0.9, tcz + 0.3], 0.012, M.black, 4);
    for (let q = 0; q < 2; q++) { k.cyl(x1 - 0.2, 0, zEnd - 0.5 - q * 0.25, 0.1, 1.2, tint(M.paintDarkGreen, '#2a6a3a'), 10); k.cyl(x1 - 0.2, 1.2, zEnd - 0.5 - q * 0.25, 0.04, 0.1, M.chrome, 6); }
    P.sink(k, { x: bx1 + 0.55, z: zEnd - 0.3, yaw: 0 });
  });
  k.box(x1 - 0.04, 1.4, tcz - 0.9, x1 - 0.02, 2.0, tcz - 0.1, tint(M.enamelWhite, '#f4f8ff', { e: 1.2 }), { occlude: false });   // X-ray viewbox
  k.at(0, () => P.shelves(k, { x: bx1 + 0.35, z: tcz - 0.2, yaw: -Math.PI / 2 }, 1.6, { h: 1.0, d: 0.35, levels: 3, goods: 'boxes', mat: STEEL }));
  // top-up: a glass-fronted instrument cabinet of bottles and trays in trauma; a supply cart and a linen hamper by the bays
  k.at(0, () => {
    const gx = x1 - 0.3, gz = zHall1 + 1.4;
    G.bb(k, { x: gx, z: gz, yaw: Math.PI / 2 }, -0.45, 0, -0.2, 0.45, 1.9, 0.2, ENAMEL, 0.012, { collide: 'cover' });
    k.box(gx - 0.205, 0.9, gz - 0.42, gx - 0.2, 1.85, gz + 0.42, tint(M.glass, '#c8d8d8'), { glass: true, occlude: false });
    for (let sh = 0; sh < 3; sh++) for (let q = 0; q < 6; q++) k.cyl(gx - 0.05, 0.95 + sh * 0.3, gz - 0.35 + q * 0.14, 0.03 + (q % 2) * 0.01, 0.1 + (q % 3) * 0.04, tint(M.glass, ['#8a5a2a', '#e8e8e0', '#4a7a9a'][q % 3]), 8);
    const sx = bx1 - 1.6, sz = zHall1 + 0.45;
    G.bb(k, { x: sx, z: sz, yaw: 0 }, -0.35, 0.12, -0.22, 0.35, 0.95, 0.22, STEEL, 0.015, { collide: 'cover' });
    for (let d = 0; d < 4; d++) k.box(sx - 0.32, 0.18 + d * 0.19, sz - 0.235, sx + 0.32, 0.33 + d * 0.19, sz - 0.225, tint(M.steel, '#c0c4bc'), { occlude: false });
    for (const [lx, lz] of [[-0.3, -0.18], [0.3, -0.18], [-0.3, 0.18], [0.3, 0.18]]) k.cyl(sx + lx, 0, sz + lz, 0.04, 0.12, M.rubber, 8);
    for (let q = 0; q < 5; q++) k.box(sx - 0.3 + q * 0.12, 0.95, sz - 0.12, sx - 0.2 + q * 0.12, 1.02 + (q % 2) * 0.04, sz + 0.12, tint(M.paper, ['#f0ece0', '#c8d8e8', '#e8d8c8'][q % 3]), { occlude: false });
    const hx = x0 + 1.4, hz = zHall1 + 0.45;
    for (const [lx, lz] of [[-0.25, -0.2], [0.25, -0.2], [-0.25, 0.2], [0.25, 0.2]]) k.cyl(hx + lx, 0, hz + lz, 0.012, 0.85, M.chrome, 5);
    k.box(hx - 0.27, 0.35, hz - 0.22, hx + 0.27, 0.85, hz + 0.22, tint(M.fabricDenim, '#d8dcd4'), { occlude: false });
    k.bbox(hx, 0.88, hz, 0.24, 0.06, 0.19, 0, tint(M.enamelWhite, '#f0f0ea'), 0.04, { occlude: false });
  });
  // the bays' face of the screen wall: a hand-wash sink, a paper-towel box, notices and a clock
  k.at(0, () => {   // a bevelled porcelain hand-wash basin on a pedestal, wrist-action taps, a soap dish, a splash tile
    const f = { x: x0 + 2.8, z: zHall1 + 0.02, yaw: Math.PI };
    G.bb(k, f, -0.3, 0.72, 0.0, 0.3, 0.86, 0.46, tint(M.enamelWhite, '#ecebe4'), 0.03, { collide: 'cover' });
    G.bb(k, f, -0.24, 0.84, 0.06, 0.24, 0.865, 0.38, tint(M.enamelWhite, '#c8ccc8'), 0.02);
    const [px, pz] = P.toWorld(f, 0, 0.12); k.cyl(px, 0, pz, 0.09, 0.72, tint(M.enamelWhite, '#e4e3dc'), 12, { r1: 0.07 });
    for (const sx of [-0.12, 0.12]) { const [tx, tz] = P.toWorld(f, sx, 0.05); k.cyl(tx, 0.86, tz, 0.02, 0.12, M.chrome, 8); const [ex, ez] = P.toWorld(f, sx, 0.2); k.tube([tx, 0.97, tz], [ex, 0.99, ez], 0.008, M.chrome, 5); }
    const [sx2, sz2] = P.toWorld(f, 0.22, 0.04); k.cyl(sx2, 0.865, sz2, 0.04, 0.015, M.chrome, 8);
    G.bb(k, f, -0.4, 0.86, -0.012, 0.4, 1.3, 0.0, tint(M.subway, '#e8eee8'), 0.004);
  });
  k.box(x0 + 3.15, 1.2, zHall1 + 0.01, x0 + 3.4, 1.45, zHall1 + 0.12, tint(M.enamelWhite, '#f0f0ea'), { occlude: false });
  for (let q = 0; q < 3; q++) k.artSlot('notice', x0 + 3.9 + q * 0.6, 1.6, zHall1 + 0.02, 0.4, 0.55, 0, 1);
  P.wallClock(k, (x0 + bx1) / 2 + 1.0, 2.5, zHall1 + 0.04, 0, 1);
  // suspended ceiling grid (T-bars at 0.6 x 1.2 m) over the bays and the corridor
  for (const [gz0, gz1, gc] of [[zHall1, zEnd, bays], [zWait, zHall1, hall]] as [number, number, number][]) {
    k.use(gc);
    for (let x = x0 + 0.6; x < x1 - 0.1; x += 0.6) k.box(x - 0.012, H - 0.02, gz0, x + 0.012, H - 0.002, gz1, tint(M.enamelWhite, '#e8e8e0'), { occlude: false });
    for (let z = gz0 + 1.2; z < gz1 - 0.1; z += 1.2) k.box(x0, H - 0.02, z - 0.012, x1, H - 0.002, z + 0.012, tint(M.enamelWhite, '#e8e8e0'), { occlude: false });
  }
  k.use(bays);
  k.box(x1 - 0.045, 1.5, tcz - 0.8, x1 - 0.042, 1.9, tcz - 0.5, tint(M.glass, '#3a4a5a'), { occlude: false });
  k.light(x1 - 0.4, 1.7, tcz - 0.5, [0.85, 0.92, 1.0], 0.9, 'tube');
  // ------------------------------------------------ the corridor: the station's dressing, a parked gurney, notices
  k.use(hall);
  { const top = 1.1;
    for (let q = 0; q < 3; q++) { const a2 = Math.PI * (0.3 + q * 0.2), sx = ncx + Math.cos(a2) * 1.3, sz = ncz - Math.sin(a2) * 0.8; D.paperStacks(k, sx, top, sz, 2); }
    k.bbox(ncx - 0.7, top + 0.035, ncz - 0.45, 0.1, 0.035, 0.12, 0, M.black, 0.02, { occlude: false }); k.tube([ncx - 0.82, top + 0.08, ncz - 0.45], [ncx - 0.58, top + 0.08, ncz - 0.45], 0.022, M.black, 6);
    D.typewriter(k, ncx + 0.4, top, ncz - 0.5, Math.PI);
    k.box(ncx - 0.6, 0, ncz + 0.05, ncx + 0.6, 1.6, ncz + 0.15, tint(M.wood, '#a8885a'), { occlude: false });   // chart rack behind the station
    for (let r2 = 0; r2 < 4; r2++) for (let c2 = 0; c2 < 6; c2++) k.box(ncx - 0.55 + c2 * 0.19, 0.6 + r2 * 0.24, ncz + 0.03, ncx - 0.4 + c2 * 0.19, 0.78 + r2 * 0.24, ncz + 0.05, tint(M.paper, (r2 + c2) % 3 ? '#d8d0b8' : '#c8d8e8'), { occlude: false });
    k.at(0, () => { for (const sx of [ncx - 0.4, ncx + 0.4]) { k.cyl(sx, 0, ncz - 0.3, 0.2, 0.03, M.chrome, 10); k.cyl(sx, 0.03, ncz - 0.3, 0.03, 0.6, M.chrome, 6); k.cyl(sx, 0.63, ncz - 0.3, 0.18, 0.06, tint(M.vinylBrown, '#3a4a4a'), 12); } });
    k.at(0, () => gurney(k, x0 + 0.5, (zWait + zHall1) / 2, Math.PI / 2));
    k.cyl(x1 - 0.12, 0.9, zWait + 0.4, 0.08, 0.5, tint(M.paintRed, '#b02018'), 10);   // extinguisher
    P.wallClock(k, ncx, 2.6, zHall1 - 0.05, 0, -1);
    for (let q = 0; q < 4; q++) k.box(x0 + 1.4 + q * 0.4, 1.4 + (q % 2) * 0.1, zWait + 0.02, x0 + 1.7 + q * 0.4, 1.8 + (q % 2) * 0.1, zWait + 0.025, tint(M.paper, q % 2 ? '#f0e8d0' : '#e0e8f0'), { occlude: false });
    k.box(x0 + 0.01, 0.95, zWait + 0.2, x0 + 0.06, 1.0, zHall1 - 0.2, STEEL, { occlude: false });   // a handrail down the wall
  }

  // ------------------------------------------------ art pass v3 (9 Dec, Arden/Herald grammar): practical pools, grime, wear,
  // the debris of a busy night, parody signage
  const STAIN = tint(M.concrete, '#4a2a20'), GAUZE = tint(M.paper, '#ece8de'), RED = tint(M.paintRed, '#a82018');
  // waiting room: a soda machine humming in the corner (its lit front is a practical), the TV's blue spill, ash stands
  k.use(wait);
  { const f = { x: wx1 - 0.42, z: WALL_T + 2.6, yaw: -Math.PI / 2 };
    G.bb(k, f, -0.4, 0, -0.32, 0.4, 1.75, 0.32, RED, 0.02, { collide: 'cover' });
    G.bb(k, f, -0.32, 0.85, 0.32, 0.32, 1.6, 0.34, tint(M.bulb, '#f4ece0', { e: 0.9 }), 0.005, { occlude: false });
    G.bb(k, f, 0.18, 0.5, 0.32, 0.3, 0.7, 0.35, M.steel, 0.005, { occlude: false }); G.bb(k, f, -0.3, 0.12, 0.32, 0.3, 0.22, 0.36, tint(M.steel, '#3a3a34'), 0.005, { occlude: false });
    const [ax, az] = P.toWorld(f, 0, 0.345); k.artSlot('sign', ax, 1.22, az, 0.6, 0.7, -1, 0, undefined, 'brand.cola_coma');
    const [lx, lz] = P.toWorld(f, 0, 0.9); k.light(lx, 1.2, lz, [1, 0.86, 0.82], 1.7, 'bulb'); }
  k.light(wx0 + 0.9, 2.3, zWait - 1.4, [0.6, 0.72, 1.0], 1.3, 'bulb');   // TV spill
  k.at(0, () => { for (const z of [WALL_T + 1.75, WALL_T + 3.95]) if (z < zWait - 1.0) { const x = wx0 + W * 0.5 + 0.35; k.cyl(x, 0, z, 0.13, 0.04, M.steel, 10); k.cyl(x, 0.04, z, 0.04, 0.6, M.steel, 8); k.cyl(x, 0.64, z, 0.14, 0.05, M.steel, 12); k.cyl(x, 0.69, z, 0.11, 0.004, tint(M.concrete, '#c8c0a8'), 10); } });
  k.artSlot('poster', wx0 + 0.006, 1.95, WALL_T + 2.4, 0.6, 0.85, 1, 0, undefined, 'brand.ghoul');
  wallGrime(k, wx0, zWait - 0.1, wx0, WALL_T + 0.1, 1, 0, 0, 1.4, 4);
  wallGrime(k, wx1, WALL_T + 0.1, wx1, zWait - 0.1, -1, 0, 0, 1.4, 3);
  wornLane(k, wx0 + W * 0.3, WALL_T + 0.4, (tx0 + tx1) / 2, zWait - 0.9, 1.1, 0);
  wornLane(k, wx0 + W * 0.3, WALL_T + 0.4, wx0 + W * 0.3, zWait - 0.2, 1.0, 0);
  for (let q = 0; q < 4; q++) paperLitter(k, wx0 + 0.5 + r.range(0, W * 0.5), 0, WALL_T + 0.6 + r.range(0, zWait - WALL_T - 1.4));
  for (let q = 0; q < 6; q++) k.cyl(wx0 + W * 0.5 + r.range(0, 1), 0.001, WALL_T + 1 + r.range(0, 3), 0.004, 0.006, tint(M.paper, '#d8d0b8'), 4);
  // corridor: a gurney parked against the wall with its sheet thrown back, a canvas laundry hamper, the gurney lane, a
  // coffee-brand calendar by the station
  k.use(hall);
  k.at(0, () => { gurney(k, x0 + 1.4, zWait + 0.5, Math.PI / 2); k.cyl(x1 - 0.5, 0, zWait + 0.45, 0.28, 0.85, tint(M.fabricCamel, '#c8c0a8'), 10, { top: false }); for (let q = 0; q < 3; q++) k.box(x1 - 0.66 + q * 0.04, 0.85, zWait + 0.3 + q * 0.05, x1 - 0.36 + q * 0.03, 0.88, zWait + 0.6, GAUZE, { occlude: false }); });
  wornLane(k, x0 + 0.5, (zWait + zHall1) / 2 + 0.2, x1 - 0.5, (zWait + zHall1) / 2 + 0.2, 1.2, 0);
  { const cz = (zWait + zHall1) / 2 + 0.3; k.box(x1 - 0.02, 1.4, cz - 0.2, x1 - 0.015, 2.0, cz + 0.2, tint(M.paper, '#f0ead8'), { occlude: false }); k.artSlot('calendar', x1 - 0.022, 1.7, cz, 0.38, 0.58, -1, 0, undefined, 'brand.chock_nerves'); }
  wallGrime(k, x0, zHall1 - 0.05, x0, zWait + 0.05, 1, 0, 0, 1.4, 1);
  // bays: an exam lamp on a stand in every other bay throwing a hard pool on the gurney, the rest of the room left dimmer;
  // dried stains, torn dressing wrappers and a kidney dish on the floor
  k.use(bays);
  for (let q = 0; q < nBays; q += 2) { const a = x0 + q * bw, lx = a + 0.35, lz = zEnd - bd / 2 + 0.6;
    k.at(0, () => { k.cyl(lx, 0, lz, 0.2, 0.03, STEEL, 10); k.cyl(lx, 0.03, lz, 0.015, 1.5, STEEL, 6); k.tube([lx, 1.53, lz], [lx + 0.45, 1.55, lz - 0.25], 0.012, STEEL, 5); k.cyl(lx + 0.47, 1.4, lz - 0.26, 0.13, 0.14, ENAMEL, 12, { r1: 0.06 }); k.record('lamp_shade', lx + 0.34, 1.4, lz - 0.39, lx + 0.6, 1.54, lz - 0.13); });
    k.light(lx + 0.47, 1.35, lz - 0.26, [1, 0.96, 0.88], 2.6, 'shade'); }
  for (let q = 0; q < nBays; q++) { const a = x0 + q * bw, cx = a + bw / 2;
    if (q % 2) k.cyl(cx + r.range(-0.4, 0.4), 0.001, zEnd - bd + 0.5 + r.range(0, 0.4), r.range(0.06, 0.14), 0.0015, STAIN, 10);
    for (let t = 0; t < 3; t++) k.box(cx - 0.6 + r.range(0, 1.2), 0.001, zEnd - bd + 0.3 + r.range(0, 0.5), cx - 0.52 + r.range(0, 1.2), 0.004, zEnd - bd + 0.42 + r.range(0, 0.5), GAUZE, { occlude: false }); }
  wornLane(k, x0 + 0.5, zEnd - bd - 0.6, bx1 - 0.3, zEnd - bd - 0.6, 1.2, 0);
  wallGrime(k, x0, zEnd - 0.05, x0, zHall1 + 0.05, 1, 0, 0, 1.4, 2);

  // ------------------------------------------------ art pass v4 (oversight 9 Dec, precinct standard): legible paper,
  // people-sized clutter, gurney-scarred walls
  const SCUFF = tint(M.plasterGreen, '#6e7866'), BUMP = tint(M.concrete, '#4e4a42');
  const wearW = (ax: number, az: number, bx: number, bz: number, nx: number, nz: number, n: number, y0: number, y1: number, m: typeof SCUFF) => {
    const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
    for (let q = 0; q < (k.low ? Math.ceil(n / 2) : n); q++) { const s0 = r.range(0.1, L - 0.4), s1 = s0 + r.range(0.15, 0.6), y = r.range(y0, y1), p0x = ax + ux * s0 + nx * 0.005, p0z = az + uz * s0 + nz * 0.005, p1x = ax + ux * s1 + nx * 0.007, p1z = az + uz * s1 + nz * 0.007; k.box(Math.min(p0x, p1x), y, Math.min(p0z, p1z), Math.max(p0x, p1x), y + r.range(0.015, 0.06), Math.max(p0z, p1z), m, { occlude: false }); }
  };
  const wheelchair = (x: number, z: number, yaw: number) => {
    const f = { x, z, yaw }, seg = k.low ? 6 : 12, CH = tint(M.chrome, '#b8b8b0');
    G.bb(k, f, -0.22, 0.46, -0.22, 0.22, 0.5, 0.2, tint(M.vinylBrown, '#2a2a2a'), 0.01); G.bb(k, f, -0.22, 0.55, 0.2, 0.22, 0.95, 0.23, tint(M.vinylBrown, '#2a2a2a'), 0.01);
    for (const sx of [-1, 1]) { const [hx, hz] = P.toWorld(f, sx * 0.29, 0.05); for (let q = 0; q < seg; q++) { const a0 = (q / seg) * Math.PI * 2, a1 = ((q + 1) / seg) * Math.PI * 2; const [p0x, p0z] = P.toWorld(f, sx * 0.29, 0.05 + Math.cos(a0) * 0.29), [p1x, p1z] = P.toWorld(f, sx * 0.29, 0.05 + Math.cos(a1) * 0.29); k.tube([p0x, 0.3 + Math.sin(a0) * 0.29, p0z], [p1x, 0.3 + Math.sin(a1) * 0.29, p1z], 0.012, M.rubber, 4); }
      k.tube([hx, 0.3, hz], [P.toWorld(f, sx * 0.22, 0)[0], 0.48, P.toWorld(f, sx * 0.22, 0)[1]], 0.01, CH, 4);
      const [fx, fz] = P.toWorld(f, sx * 0.2, -0.3); k.cyl(fx, 0, fz, 0.05, 0.03, M.rubber, 6); k.tube([fx, 0.03, fz], [P.toWorld(f, sx * 0.2, -0.2)[0], 0.48, P.toWorld(f, sx * 0.2, -0.2)[1]], 0.01, CH, 4);
      const [bx, bz] = P.toWorld(f, sx * 0.21, 0.24); k.tube([bx, 0.48, bz], [bx, 1.0, bz], 0.011, CH, 4); }
  };
  // waiting room: take-a-number post, magazines left on the seats, chair-back scuffs, the board's memos, a wheelchair
  k.use(wait);
  { const qx = wx0 + W * 0.3 + 0.9, qz = WALL_T + 1.1; k.cyl(qx, 0, qz, 0.16, 0.03, M.steel, 10); k.cyl(qx, 0.03, qz, 0.025, 1.12, M.steel, 6); k.cyl(qx, 1.15, qz, 0.09, 0.16, tint(M.paintRed, '#b02018'), 12); k.box(qx - 0.03, 1.2, qz - 0.1, qx + 0.03, 1.24, qz - 0.085, tint(M.paper, '#f0ead8'), { occlude: false });
    k.box(qx - 0.15, 1.33, qz - 0.005, qx + 0.15, 1.55, qz + 0.005, M.steel, { occlude: false }); k.artSlot('notice', qx, 1.44, qz - 0.008, 0.28, 0.2, 0, -1, undefined, undefined, 'int.er_take_number'); k.artSlot('notice', qx, 1.44, qz + 0.008, 0.28, 0.2, 0, 1, undefined, undefined, 'int.er_take_number'); }
  // the front wall's inside face: a clinic notice, a parody soft-drink card, chair-back scuffs
  k.artSlot('notice', wx0 + 3.4, 1.75, WALL_T + 0.02, 0.5, 0.4, 0, 1, undefined, undefined, 'int.er_clinic');
  k.artSlot('poster', wx1 - 1.5, 1.75, WALL_T + 0.02, 0.5, 0.7, 0, 1, undefined, 'brand.pep_up');
  wearW(wx0 + 0.2, WALL_T + 0.006, wx1 - 0.2, WALL_T + 0.006, 0, 1, 8, 0.3, 1.0, SCUFF);
  { let n = 0; for (let z = WALL_T + 1.2; z < zWait - 1.6; z += 1.1) for (let x = wx0 + 0.6; x < wx0 + W * 0.5; x += 0.55) { if ((n++ * 7) % 5 !== 1) continue; const c2 = ['#c83a2a', '#2a5a9a', '#e8c040', '#3a8a5a'][n % 4]; k.box(x - 0.11, 0.5, z - 0.12, x + 0.09, 0.507, z + 0.06, tint(M.paper, c2), { occlude: false }); } }
  wearW(wx0, zWait - 0.1, wx0, WALL_T + 0.1, 1, 0, 8, 0.8, 0.95, SCUFF);
  for (let q = 0; q < 5; q++) k.artSlot('notice', tx0 - 1.03 + q * 0.18, 1.41 + (q % 2) * 0.25, zWait - 0.037, 0.14, 0.22, 0, -1, undefined, undefined, `int.er_memo_${q + 1}`);
  k.at(0, () => wheelchair(wx1 - 1.3, WALL_T + 0.6, 0.4));
  // over the swing doors, a sign; gurney-bumper scars either side
  k.artSlot('notice', doorX, 2.32, zWait - 0.02, 0.9, 0.24, 0, -1, undefined, undefined, 'int.er_doors');
  wearW(doorX + 0.8, zWait - 0.01, doorX + 2.2, zWait - 0.01, 0, -1, 4, 0.3, 0.55, BUMP); wearW(doorX - 2.2, zWait - 0.01, doorX - 0.8, zWait - 0.01, 0, -1, 4, 0.3, 0.55, BUMP);
  // corridor: the nursing schedule, a crash cart by the bays, a second wheelchair, the triage side of the glass with its
  // chart rack and lamp (seen from the waiting room), gurney scars all along
  k.use(hall);
  { const cz = (zWait + zHall1) / 2; k.box(x0 + 0.004, 1.3, cz - 0.3, x0 + 0.012, 2.05, cz + 0.3, tint(M.woodDark, '#7a5a3a'), { occlude: false }); k.artSlot('notice', x0 + 0.016, 1.67, cz, 0.5, 0.66, 1, 0, undefined, undefined, 'int.er_nursing_schedule'); }
  k.at(0, () => {
    const cx = x1 - 2.4, cz = zHall1 - 0.35, RED = tint(M.paintRed, '#a01c14');
    k.box(cx - 0.3, 0.1, cz - 0.24, cx + 0.3, 1.0, cz + 0.24, RED, { collide: 'cover' }); for (let q = 0; q < 4; q++) k.box(cx - 0.27, 0.2 + q * 0.2, cz - 0.245, cx + 0.27, 0.21 + q * 0.2, cz - 0.24, tint(M.steel, '#c8c8c0'), { occlude: false });
    for (const [ox, oz] of [[-0.25, -0.2], [0.25, -0.2], [-0.25, 0.2], [0.25, 0.2]]) k.cyl(cx + ox, 0, cz + oz, 0.04, 0.1, M.rubber, 6);
    k.box(cx - 0.22, 1.0, cz - 0.15, cx + 0.12, 1.18, cz + 0.12, tint(M.steel, '#3a3a34'), { occlude: false }); k.box(cx - 0.18, 1.12, cz - 0.152, cx - 0.04, 1.16, cz - 0.15, tint(M.bulb, '#80e080', { e: 0.6 }), { occlude: false });   // defibrillator
    k.cyl(cx + 0.36, 0.1, cz, 0.07, 0.8, tint(M.enamelGreen, '#2a6a3a'), 10); k.cyl(cx + 0.36, 0.9, cz, 0.025, 0.08, M.chrome, 6);   // oxygen bottle
    for (let q = 0; q < 3; q++) k.box(cx - 0.05 + q * 0.02, 1.0 + q * 0.006, cz + 0.13, cx + 0.2, 1.006 + q * 0.006, cz + 0.22, tint(M.paper, '#ece8de'), { occlude: false });
    wheelchair(x0 + 3.4, zWait + 0.45, Math.PI / 2 + 0.3);
    // triage side of the window: a chart rack and a lamp behind the glass
    const rx0 = tx0 + 0.3, rx1 = tx1 - 0.5; if (rx1 - rx0 > 0.6) { k.box(rx0, 1.0, zWait + 0.35, rx1, 1.04, zWait + 0.7, tint(M.formicaCream, '#d8d0b8'), { collide: 'cover' }); k.box(rx0, 0, zWait + 0.65, rx1, 1.0, zWait + 0.7, tint(M.formicaCream, '#c8c0a8'), { occlude: false });
      for (let q = 0; q < Math.floor((rx1 - rx0) / 0.06); q++) k.box(rx0 + 0.05 + q * 0.06, 1.04, zWait + 0.5, rx0 + 0.09 + q * 0.06, 1.3 + (q % 3) * 0.03, zWait + 0.68, tint(M.paper, ['#c84a3a', '#3a6ac8', '#e8c040', '#4a9a5a', '#e8e0c8'][q % 5]), { occlude: false });
      k.cyl(rx1 - 0.2, 1.04, zWait + 0.45, 0.07, 0.02, tint(M.enamelGreen, '#2e4a32'), 10); k.cyl(rx1 - 0.2, 1.06, zWait + 0.45, 0.012, 0.3, M.chrome, 5); k.cyl(rx1 - 0.2, 1.3, zWait + 0.45, 0.11, 0.12, tint(M.enamelGreen, '#2e4a32'), 10, { r1: 0.05 }); k.record('lamp_shade', rx1 - 0.31, 1.3, zWait + 0.34, rx1 - 0.09, 1.42, zWait + 0.56); }
  });
  k.light(tx1 - 0.7, 1.25, zWait + 0.45, [1, 0.86, 0.6], 1.6, 'shade');
  wearW(x0 + 0.3, zHall1 - 0.006, x1 - 0.3, zHall1 - 0.006, 0, -1, 14, 0.3, 0.55, BUMP); wearW(x1 - 0.3, zWait + 0.006, x0 + 0.3, zWait + 0.006, 0, 1, 10, 0.3, 0.55, BUMP);
  // bays: IV bags in use (a line down to the gurney), clipboards, the oxygen notice
  k.use(bays);
  for (let q = 0; q < nBays; q++) { const a = x0 + q * bw, b = a + bw - 0.05, px = b - 0.3, pz = zEnd - 0.4;
    k.cyl(px + 0.1, 1.62, pz, 0.045, 0.2, tint(M.glass, '#d8e4e0'), 8); k.tube([px + 0.1, 1.62, pz], [(a + b) / 2 + 0.25, 0.83, zEnd - bd / 2 + 0.2], 0.003, tint(M.glass, '#e0e8e8'), 3);
    k.box((a + b) / 2 - 0.12, 0.82, zEnd - bd / 2 - 0.55, (a + b) / 2 + 0.12, 0.83, zEnd - bd / 2 - 0.22, tint(M.woodDark, '#8a6a44'), { occlude: false }); k.box((a + b) / 2 - 0.1, 0.83, zEnd - bd / 2 - 0.52, (a + b) / 2 + 0.1, 0.832, zEnd - bd / 2 - 0.27, tint(M.paper, '#f0ead8'), { occlude: false }); }
  k.artSlot('notice', x0 + 0.02, 1.7, zEnd - 0.9, 0.4, 0.3, 1, 0, undefined, undefined, 'int.er_oxygen');
  wearW(x0 + 0.2, zEnd - 0.006, bx1 - 0.2, zEnd - 0.006, 0, -1, 10, 0.3, 0.55, BUMP);
}
