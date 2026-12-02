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
import { type GenCtx, WALL_T, PARTY, fitRect, revealBox } from '../common';
import { facadeOpenings, ambulanceSpan } from '../../facade';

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
  k.slot('orderly', dc, 0, zIn + 0.9, 0);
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
    for (let z = WALL_T + 1.2; z < zWait - 1.6; z += 1.1) for (let x = wx0 + 0.6; x < wx0 + W * 0.5; x += 0.55) G.dinetteChair(k, { x, z, yaw: Math.PI }, r.pick([M.vinylOrange, M.vinylGreen, tint(M.vinylOrange, '#c8902a')]));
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
  k.slot('triage_nurse', (tx0 + tx1) / 2, 0, zWait + 0.4, Math.PI);
  k.marker('service', (tx0 + tx1) / 2, 0, zWait - 0.9, 'triage (treatment for cash; the bill comes in an envelope)');
  k.marker('register', tx1 - 0.4, 1.05, zWait - 0.35, 'cashier window');
  k.artSlot('notice', (tx0 + tx1) / 2, 2.3, zWait - 0.06, 1.0, 0.3, 0, -1);
  k.at(0, () => G.wallPayphone(k, { x: wx1 - 0.02, z: WALL_T + 1.2, yaw: Math.PI / 2 }, 'ER payphone'));
  k.marker('spawn', wx0 + W * 0.3, 0, WALL_T + 1.0, 'respawn after death (Pennington General)');
  k.marker('wait', wx0 + 0.9, 0.45, WALL_T + 1.2, 'waiting-room seats');
  for (let x = wx0 + 1.5; x < wx1; x += 3) P.fluorescent(k, x, (WALL_T + zWait) / 2, H, 1.22, 2.4, 0, r.chance(0.2) ? 1 : 0);
  // ------------------------------------------------ corridor with the nurses' station
  const hall = k.cell('er_hall', [x0, 0, zWait, x1, H, zHall1], 0);
  const doorX = wx0 + W * 0.3;
  // the swing doors are solid steel with small wired portholes (screening); the triage opening is frosted below eye height
  const hallOps = [{ s0: doorX - 0.75 - x0, s1: doorX + 0.75 - x0, y0: 0, y1: 2.2 }, { s0: tx0 - x0, s1: tx1 - x0, y0: 1.05, y1: 2.1 }];
  const zAmbIn = WALL_T + 2.6;
  if (amb) hallOps.push({ s0: amb[0] + 0.6 - x0, s1: amb[1] - 0.6 - x0, y0: 0, y1: 2.3 });
  k.use(wait);   // the waiting-room face belongs to (and is lit by) the waiting room
  k.wall(x1, zWait, x0, zWait, 0, H, PAINT, 1, hallOps.map((q) => ({ s0: (x1 - x0) - q.s1, s1: (x1 - x0) - q.s0, y0: q.y0, y1: q.y1, depth: 0.15 })));
  // the back wall reads as a hospital wall: a clock over the doors, public-health posters, a bulletin board
  P.wallClock(k, doorX, 2.55, zWait - 0.03, 0, -1);
  k.artSlot('poster', doorX - 1.6, 1.6, zWait - 0.02, 0.5, 0.7, 0, -1);
  k.artSlot('poster', doorX + 1.25, 1.6, zWait - 0.02, 0.5, 0.7, 0, -1);
  k.box(tx0 - 1.2, 1.2, zWait - 0.03, tx0 - 0.2, 1.9, zWait - 0.01, tint(M.woodDark, '#9a7a52'), { occlude: false });
  for (let q = 0; q < 5; q++) k.box(tx0 - 1.12 + q * 0.18, 1.3 + (q % 2) * 0.25, zWait - 0.035, tx0 - 0.98 + q * 0.18, 1.52 + (q % 2) * 0.25, zWait - 0.031, tint(M.paper, q % 2 ? '#efe8d4' : '#d8e0e8'), { occlude: false });
  k.use(hall);
  k.wall(x0, zWait, x1, zWait, 0, H, PAINT, 1, hallOps, { collide: true });
  k.portalRect(wait, hall, doorX - 0.75, zWait, doorX + 0.75, zWait, 0, 2.2);
  k.door(`${u.id}:swing_a`, doorX - 0.75, 0, zWait + 0.05, 0.75, 2.1, 0, 1, { cellA: wait, cellB: hall, mat: tint(M.steel, '#a8aca0') });
  k.door(`${u.id}:swing_b`, doorX + 0.75, 0, zWait + 0.05, 0.75, 2.1, Math.PI, -1, { cellA: wait, cellB: hall, mat: tint(M.steel, '#a8aca0') });
  for (const px of [doorX - 0.38, doorX + 0.38]) for (const nz of [-1, 1]) { k.cyl(px, 1.45, zWait + 0.05 + nz * 0.03, 0.11, 0.004, M.glass, 12); }   // porthole read (decor; the door leaf is the engine's)
  if (amb) { ambulanceEntry(c, amb, sx0, sx1, zAmbIn, zWait, H, hall); k.use(hall); }
  k.floor(x0, zWait, x1, zHall1, 0, tint(M.lino, '#7a7a68')); k.ceiling(x0, zWait, x1, zHall1, H, M.acoustic);
  k.wall(x1, zWait, x1, zHall1, 0, H, PAINT, 1); k.wall(x0, zHall1, x0, zWait, 0, H, PAINT, 1);
  // curved nurses' station (a ring of bevelled counter segments), chart rack, a telephone
  const FW = x1 - x0;
  const ncx = x0 + FW * 0.65, ncz = zHall1 - 0.2;
  for (let q = 0; q < 7; q++) { const a = Math.PI * (0.1 + q * 0.8 / 6), sx = ncx + Math.cos(a) * 1.4, sz = ncz - Math.sin(a) * 0.9; k.bbox(sx, 0.55, sz, 0.32, 0.55, 0.12, Math.PI / 2 - a, tint(M.formicaCream, '#d0c8b0'), 0.02, { collide: 'cover' }); }
  k.slot('charge_nurse', ncx, 0, ncz - 0.1, 0);
  k.marker('service', ncx, 0, ncz - 1.4, "nurses' station");
  P.fluorescent(k, ncx, ncz - 0.4, H, 1.22, 2.6, Math.PI / 2);
  P.fluorescent(k, x0 + FW * 0.25, (zWait + zHall1) / 2, H, 1.22, 2.2, Math.PI / 2);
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
  k.use(bays);
  for (const [a, b] of scr) k.portalRect(hall, bays, a, zHall1, b, zHall1, 0, 2.3);
  const nBays = Math.max(2, Math.floor((bx1 - x0) / 2.3)), bw = (bx1 - x0) / nBays, bd = Math.min(3.0, (zEnd - zHall1) - 1.2);
  for (let q = 0; q < nBays; q++) {
    const a = x0 + q * bw, b = a + bw - 0.05, zb0 = zEnd - bd;
    curtainBay(k, a + 0.05, zb0, b, zEnd - 0.05, H, 'z0');
    k.at(0, () => gurney(k, (a + b) / 2, zEnd - bd / 2 - 0.1, 0));
    ivPole(k, b - 0.3, zEnd - 0.4);
    k.marker('bed', (a + b) / 2, 0.78, zEnd - bd / 2, `treatment bay ${q + 1}`);
    if (r.chance(0.5)) k.slot('patient', (a + b) / 2, 0.78, zEnd - bd / 2, 0);
    if (q === nBays - 1) k.marker('hide', (a + b) / 2, 0, zb0 + 0.3, 'behind a drawn curtain');
    P.fluorescent(k, (a + b) / 2, zEnd - bd / 2, H, 1.22, 2.0, Math.PI / 2, r.chance(0.15) ? 1 : 0);
  }
  // trauma room: half-glazed partition, the big round surgical lamp, a table, instrument trolley
  k.wall(bx1 + 0.15, zEnd, bx1 + 0.15, zHall1 + 0.6, 0, H, TILE, 1, [{ s0: 0.5, s1: (zEnd - zHall1 - 0.6) - 0.5, y0: 1.1, y1: 2.2 }]);
  k.wall(bx1 + 0.15, zHall1 + 0.6, bx1 + 0.15, zEnd, 0, H, TILE, -1, [{ s0: 0.5, s1: (zEnd - zHall1 - 0.6) - 0.5, y0: 1.1, y1: 2.2 }]);
  const tcx = bx1 + 0.15 + traumaW / 2, tcz = (zHall1 + zEnd) / 2 + 0.6;
  k.at(0, () => gurney(k, tcx, tcz, 0));
  k.cyl(tcx, H - 0.1, tcz, 0.05, 0.1, M.steel, 8); k.tube([tcx, H - 0.1, tcz], [tcx + 0.3, H - 0.7, tcz], 0.025, M.steel, 6);
  k.cyl(tcx + 0.3, H - 0.85, tcz, 0.36, 0.15, tint(M.enamelWhite, '#e0e0d8'), 16, { r1: 0.3 });
  k.cyl(tcx + 0.3, H - 0.86, tcz, 0.3, 0.01, M.bulb, 16);
  k.light(tcx + 0.2, H - 1.0, tcz, [1, 0.97, 0.9], 3.0, 'bulb');
  k.at(0, () => { G.bb(k, { x: tcx + 1.1, z: tcz - 0.4, yaw: 0 }, -0.3, 0.8, -0.2, 0.3, 0.83, 0.2, M.steel, 0.01); for (const [lx, lz] of [[-0.27, -0.17], [0.27, -0.17], [-0.27, 0.17], [0.27, 0.17]]) k.cyl(tcx + 1.1 + lx, 0, tcz - 0.4 + lz, 0.01, 0.8, M.chrome, 5); });
  k.marker('bed', tcx, 0.78, tcz, 'trauma room table');
  k.marker('stash', x1 - 0.4, 0, zEnd - 0.3, 'drug cabinet (locked)');
}
