/**
 * Ashgrove Trust, 34th St branch (content: interior.bank_branch, 5th Ave & W 34th St; M16 Margin Call: "Whitlock loves you
 * less in July"). A 1920 banking hall kept up for Fifth Avenue customers in 1974 (grade KEPT): marble floor and walls,
 * a coffered plaster ceiling with bronze pendants, a row of teller windows behind brass grilles on a marble counter, the
 * check-writing stands down the middle, the guard's post by the doors, the officers' platform behind a low bronze rail
 * (desks, a secretary, a waiting bench), the round vault door standing open at the back behind its day gate, and
 * Whitlock's corner office: walnut panelling, the desk, two client chairs, the window onto Fifth.
 * vs GTA V / VI: GTA V's Fleeca branches are small modern boxes; this is a stately period hall for a talk, not a heist.
 */
import { M, tint } from '../../kit/materials';
import * as P from '../../kit/props';
import * as G from '../../kit/propsGap';
import { type GenCtx, WALL_T, PARTY, fitRect } from '../common';
import { facadeOpenings } from '../../facade';
import { streetWindows } from '../vertical';
import * as C from '../../kit/civic';
import * as D from '../../kit/dress';
import { wallBreakup, ceilingCoffers } from '../../kit/arch';
import { wallGrime, wornLane, paperLitter } from './pennDress';
import { smokeStain, smokeAbove } from '../../kit/wear';

const MARBLE = tint(M.marble, '#d4ccbc');
const MARBLE_DK = tint(M.marble, '#7a6a58');   // the dado and plinths: a warm dark marble, light enough to read under baked light
const VERDE = tint(M.marble, '#6e7c6a');         // verde antico counter fronts
const BRONZE = tint(M.chrome, '#8a6a3a');
const WALNUT = tint(M.woodDark, '#7a4c2c');
const PLASTER = tint(M.plasterCream, '#e4dac4');

export function genBank(c: GenCtx) {
  const { k, unit: u, r } = c;
  const x0 = PARTY, x1 = u.w - PARTY, W = x1 - x0;
  const rc = fitRect(c.ring, [x0, WALL_T, x1, WALL_T + 12], [x0, WALL_T, x1, WALL_T + 22], [], 0.3);
  const z1 = Math.max(WALL_T + 14, rc[3]), H = Math.min(7.0, Math.max(5.2, c.b.fh * 1.6));
  // ------------------------------------------------ the banking hall
  const hall = k.cell('interior.bank_branch', [x0, 0, WALL_T, x1, H, z1], 0);
  const fo = facadeOpenings(u, c.b.year, c.b.fh);
  k.wall(0, WALL_T, u.w, WALL_T, 0, H, MARBLE, 1, fo.map((q) => ({ s0: q.s0, s1: q.s1, y0: q.y0, y1: Math.min(q.y1, H - 0.05) })));
  const d = fo.find((q) => q.kind === 'door')!, t = fo.find((q) => q.kind === 'transom');
  if (t) k.box(t.s0, t.y0, 0.06, t.s1, Math.min(t.y1, H - 0.05), 0.075, M.glass, { glass: true, occlude: false });
  streetWindows(k, hall, fo, H);   // the windows on Fifth are street portals too (the street shows through; sun patches)
  k.portalRect(hall, -1, d.s0, 0, d.s1, 0, 0, d.y1);
  k.door(`${u.id}:street`, d.s0, 0, 0.12, d.s1 - d.s0, d.y1, 0, -1, { street: true, glazed: true, cellA: hall, cellB: -1, mat: BRONZE });
  // the corner office takes the front-left corner; its partition is walnut below and glass above
  const ox1 = x0 + Math.min(5.0, W * 0.32), oz1 = WALL_T + 4.6;
  k.room(x0, WALL_T, x1, z1, 0, H, { floor: { ...tint(M.terrazzo, '#887e6c'), wear: 0.78 } as typeof MARBLE, wall: MARBLE,   /* v5: aged, darker stone with less sheen (the bright glossy floor flattened the hall) */ ceiling: PLASTER }, {}, { collide: true, skip: ['z0'], dado: MARBLE_DK });
  // art pass v2 (3 Dec): a coffered ceiling with a rosette at each crossing and globe pendants hung from every other one;
  // pilasters, panel mouldings and a cornice round three walls; bronze sconces in the bays of the long wall
  const pts = ceilingCoffers(k, x0, WALL_T, x1, z1, H, 2.0, tint(M.plasterCream, '#e0d4bc'), tint(M.plasterCream, '#d0c0a0'));
  pts.forEach(([px, pz], q) => { if (q % 3 === 0 && !(px < ox1 + 0.3 && pz < oz1 + 0.3)) C.globePendant(k, px, pz, k.low ? H - 0.24 : H - 0.3, 1.3, BRONZE, 0.75, 0);   /* Low has a thinner (or no) rosette: hang from the beam underside */ });   // v5: dimmer globes, the sconces carry the walls
  const WB = { pilaster: tint(M.marble, '#c8bca8'), panel: tint(M.marble, '#b8ac98'), cornice: tint(M.plasterCream, '#e0d4bc'), y0: 1.1, every: 2.4 };
  wallBreakup(k, x0, z1, x0, oz1 + 0.1, 1, 0, 0, H, WB);
  wallBreakup(k, x1, WALL_T, x1, z1, -1, 0, 0, H, { ...WB, panels: false });
  wallBreakup(k, x0, z1, x1, z1, 0, -1, 0, H, { ...WB, skip: [[x0 + W * 0.72 - 1.8 - x0, x0 + W * 0.72 + 2.4 - x0]] });
  wallBreakup(k, 0, WALL_T, u.w, WALL_T, 0, 1, 0, H, { ...WB, panels: false, skip: [[0, ox1 + 0.3], ...fo.map((q) => [q.s0, q.s1] as [number, number])] });
  wallBreakup(k, ox1 + 0.1, oz1 + 0.1, ox1 + 0.1, WALL_T, 1, 0, 3.2, H, { ...WB, y0: 0.2, every: 2.2 });   // the office's partition, hall side, above its ceiling
  wallBreakup(k, x0, oz1 + 0.1, ox1 + 0.1, oz1 + 0.1, 0, 1, 3.2, H, { ...WB, y0: 0.2, every: 2.2 });
  for (let z = oz1 + 1.3; z < z1 - 0.8; z += 2.4) C.sconce(k, x0 + 0.06, 2.9, z, 1, 0, 1.5, BRONZE);
  // teller line along the right wall: a verde marble counter on a plinth with fielded panels between pilaster strips, a
  // bullnosed top, then the bronze screen: posts at each window, bars between, an arched window head, a frieze and cresting
  const tx = x1 - 1.4, tz0 = WALL_T + 3.0, tz1 = z1 - 5.0;
  const nWin = Math.max(3, Math.floor((tz1 - tz0) / 1.6)), bay = (tz1 - tz0) / nWin;
  k.box(tx - 0.42, 0, tz0, tx + 0.35, 0.14, tz1, MARBLE_DK, { collide: true });
  k.box(tx - 0.36, 0.14, tz0, tx + 0.35, 1.0, tz1, VERDE, { collide: true });
  k.box(tx - 0.39, 0.86, tz0, tx - 0.36, 0.94, tz1, MARBLE, { occlude: false });                                            // frieze moulding
  k.bbox(tx - 0.02, 1.03, (tz0 + tz1) / 2, 0.45, 0.03, (tz1 - tz0) / 2 + 0.02, 0, MARBLE, 0.02, { occlude: false });          // bullnose top
  for (let q = 0; q < nWin; q++) {
    const b0 = tz0 + q * bay, wz = b0 + bay / 2;
    k.box(tx - 0.4, 0.14, b0 - 0.07, tx - 0.36, 0.86, b0 + 0.07, MARBLE, { occlude: false });                               // pilaster strip
    const p0 = b0 + 0.2, p1 = b0 + bay - 0.2;                                                                               // the fielded panel
    for (const [za, zb, ya, yb] of [[p0, p1, 0.28, 0.32], [p0, p1, 0.7, 0.74], [p0, p0 + 0.04, 0.28, 0.74], [p1 - 0.04, p1, 0.28, 0.74]]) k.box(tx - 0.385, ya, za, tx - 0.36, yb, zb, MARBLE, { occlude: false });
    k.box(tx - 0.375, 0.32, p0 + 0.04, tx - 0.36, 0.7, p1 - 0.04, tint(VERDE, '#5e6c5a'), { occlude: false });
    // bronze screen: a post at each end of the bay, bars beside the window, the window's arched head, a deal plate
    for (const pz of [b0, b0 + bay]) { if (k.low) k.box(tx - 0.04, 1.05, pz - 0.04, tx + 0.04, 2.45, pz + 0.04, BRONZE, { occlude: false }); else k.bbox(tx, 1.75, pz, 0.04, 0.7, 0.04, 0, BRONZE, 0.01, { occlude: false }); }
    for (let z = b0 + 0.08; z < b0 + bay - 0.05; z += k.low ? 0.3 : 0.075) { if (Math.abs(z - wz) < 0.32) { k.box(tx - 0.008, 2.02, z, tx + 0.008, 2.4, z + 0.012, BRONZE, { occlude: false }); continue; } k.box(tx - 0.008, 1.06, z, tx + 0.008, 2.4, z + 0.012, BRONZE, { occlude: false }); }
    const NA = k.low ? 4 : 8; for (let t = 0; t < NA; t++) { const a0 = Math.PI * t / NA, a1 = Math.PI * (t + 1) / NA; k.tube([tx, 1.75 + Math.sin(a0) * 0.26, wz - Math.cos(a0) * 0.3], [tx, 1.75 + Math.sin(a1) * 0.26, wz - Math.cos(a1) * 0.3], 0.018, BRONZE, 5); }
    for (const sz of [wz - 0.31, wz + 0.31]) k.box(tx - 0.02, 1.06, sz - 0.015, tx + 0.02, 1.75, sz + 0.015, BRONZE, { occlude: false });
    k.box(tx - 0.006, 1.2, wz - 0.29, tx + 0.006, 1.75, wz + 0.29, tint(M.glass, '#a8b0a8'), { glass: true, occlude: false });   // the window's glass
    k.box(tx - 0.3, 1.06, wz - 0.22, tx + 0.1, 1.075, wz + 0.22, tint(M.marble, '#4a5048'), { occlude: false });                 // deal plate (the cash slot)
    k.box(tx - 0.44, 1.06, wz - 0.1, tx - 0.3, 1.1, wz + 0.1, BRONZE, { occlude: false });                                       // pen and chain stand
    k.tube([tx - 0.37, 1.1, wz], [tx - 0.4, 1.09, wz + 0.16], 0.004, BRONZE, 3);
    k.artSlot('sign', tx - 0.07, 2.32, wz, 0.3, 0.1, -1, 0);                                                                     // the window number plate
    k.slot('staff_teller', tx + 0.8, 0, wz, -Math.PI / 2, { serves: 'tellers_q', hours: ['09:00', '15:00'], tag: 'counting', prio: q === 0 ? 1 : 2 });
    // the teller's side: a work shelf with a cash drawer, an adding machine, a ledger, a rubber stamp rack, the stool
    k.box(tx + 0.35, 0.8, b0 + 0.1, tx + 0.75, 0.84, b0 + bay - 0.1, tint(M.wood, '#8a6a48'), { occlude: false });
    k.box(tx + 0.36, 0.66, wz - 0.25, tx + 0.7, 0.8, wz + 0.25, tint(M.steel, '#6a6a60'), { occlude: false });
    k.bbox(tx + 0.55, 0.9, wz + 0.4, 0.12, 0.06, 0.1, 0, tint(M.steel, '#5a5a52'), 0.02, { occlude: false });
    k.box(tx + 0.42, 0.84, wz - 0.42, tx + 0.68, 0.87, wz - 0.12, tint(M.paper, q % 2 ? '#3a2a1a' : '#2a3a4a'), { occlude: false });
    k.cyl(tx + 0.8, 0, wz, 0.18, 0.04, BRONZE, 10); k.cyl(tx + 0.8, 0.04, wz, 0.025, 0.6, BRONZE, 6); k.cyl(tx + 0.8, 0.64, wz, 0.2, 0.06, tint(M.vinylBrown, '#4a2a1a'), 12);
  }
  for (const pz of [tz0, tz1]) k.bbox(tx, 1.75, pz, 0.06, 0.72, 0.06, 0, BRONZE, 0.01, { collide: true });
  k.box(tx - 0.06, 2.4, tz0, tx + 0.06, 2.56, tz1, BRONZE, { collide: true });                                                  // frieze
  k.box(tx - 0.09, 2.56, tz0, tx + 0.09, 2.6, tz1, tint(BRONZE, '#a8884a'), { occlude: false });
  for (let z = tz0 + 0.2; z < tz1; z += k.low ? 0.8 : 0.4) { k.cyl(tx, 2.6, z, 0.03, 0.12, BRONZE, 6, { r1: 0.005 }); }                       // cresting finials
  // the queue lane in front of the windows
  C.stanchions(k, [[tx - 1.5, tz1 - 0.2], [tx - 1.5, tz1 - 1.4], [tx - 1.5, tz1 - 2.6], [tx - 1.5, tz1 - 3.8]], BRONZE, tint(M.fabricRust, '#8a1e22'));
  C.stanchions(k, [[tx - 2.3, tz1 - 0.2], [tx - 2.3, tz1 - 1.4], [tx - 2.3, tz1 - 2.6]], BRONZE, tint(M.fabricRust, '#8a1e22'));
  k.marker('register', tx - 0.6, 1.16, (tz0 + tz1) / 2, 'teller windows');
  k.queueSlots('public_customer_queue', 'tellers_q', tx - 1.9, tz1 - 0.5, 0, -1, Math.max(6, Math.min(10, Math.floor((tz1 - 0.5 - WALL_T - 1.5) / 0.7))), { hours: ['09:00', '15:00'] });   // up the roped lane
  // check-writing stands down the middle: a fluted marble pedestal on a plinth, a bevelled top under glass, the bronze slip
  // rack with its pigeonholes, inkwells and chained pens, a calendar dater, and a two-globe bronze lamp standard
  for (let z = WALL_T + 5.5; z < z1 - 5; z += 3.0) {
    const sx = x0 + W * 0.55;
    k.bbox(sx, 0.05, z, 0.3, 0.05, 0.72, 0, MARBLE_DK, 0.01, { collide: 'cover' });
    k.box(sx - 0.16, 0.1, z - 0.6, sx + 0.16, 0.92, z + 0.6, MARBLE_DK, { collide: 'cover' });
    if (!k.low) for (const fx of [-0.17, 0.165]) for (let fz = z - 0.5; fz < z + 0.55; fz += 0.2) k.box(sx + fx, 0.18, fz - 0.025, sx + fx + 0.005, 0.86, fz + 0.025, MARBLE, { occlude: false });   // flutes
    k.bbox(sx, 0.95, z, 0.28, 0.03, 0.68, 0, MARBLE, 0.01, { occlude: false });
    k.bbox(sx, 1.0, z, 0.47, 0.025, 0.77, 0, MARBLE, 0.015, { occlude: false });
    k.box(sx - 0.44, 1.026, z - 0.74, sx + 0.44, 1.032, z + 0.74, tint(M.glass, '#c8d0c8'), { glass: true, occlude: false });
    k.box(sx - 0.06, 1.03, z - 0.55, sx + 0.06, 1.24, z + 0.55, BRONZE, { occlude: false });
    for (let q = 0; q < 6; q++) k.box(sx - 0.075, 1.04 + (q % 2) * 0.1, z - 0.5 + Math.floor(q / 2) * 0.36, sx + 0.075, 1.05 + (q % 2) * 0.1, z - 0.2 + Math.floor(q / 2) * 0.36, tint(M.paper, ['#e8e4d0', '#d8e4d8', '#e8d8d0'][Math.floor(q / 2)]), { occlude: false });   // slips in the holes
    for (const side of [-1, 1]) for (const dz of [-0.45, 0.45]) {
      const ix = sx + side * 0.2, iz = z + dz;
      k.cyl(ix, 1.032, iz, 0.035, 0.04, tint(M.glass, '#2a2a3a'), 8); k.cyl(ix, 1.072, iz, 0.02, 0.01, BRONZE, 6);
      k.tube([ix + side * 0.05, 1.04, iz + 0.05], [ix + side * 0.14, 1.035, iz + 0.15], 0.005, M.black, 3);
      k.box(sx + side * 0.3 - 0.07, 1.032, iz - 0.1, sx + side * 0.3 + 0.07, 1.034, iz + 0.1, tint(M.paper, '#e8e4d0'), { occlude: false });
    }
    k.cyl(sx, 1.24, z, 0.02, 0.6, BRONZE, 6);
    k.tube([sx, 1.8, z - 0.25], [sx, 1.8, z + 0.25], 0.012, BRONZE, 5);
    for (const gz of [z - 0.25, z + 0.25]) { k.cyl(sx, 1.8, gz, 0.1, 0.16, tint(M.glass, '#f4ecd8', { e: 0.9 }), 12, { r1: 0.07 }); }
    k.light(sx, 1.9, z, [1.0, 0.88, 0.66], 0.9, 'bulb');
  }
  // the guard's post by the doors, a clock, a flag
  k.slot('staff_guard', d.s1 + 0.9, 0, WALL_T + 1.4, Math.PI, { prio: 1, tag: 'standing_watch' });
  { const gx = d.s1 + 0.9, gz = WALL_T + 2.0;   // the guard's lectern: a bevelled walnut stand, the sign-in book, a lamp
    k.bbox(gx, 0.5, gz, 0.28, 0.5, 0.22, 0, WALNUT, 0.015, { collide: 'cover' }); k.obox(gx, 1.04, gz, 0.32, 0.03, 0.26, 0, tint(WALNUT, '#8a5a34'));
    k.box(gx - 0.2, 1.07, gz - 0.12, gx + 0.2, 1.09, gz + 0.12, tint(M.paper, '#e8e0c8'), { occlude: false }); C.bankersLamp(k, gx + 0.22, gz + 0.12, 1.07, 0.6); }
  C.bigClock(k, x0 + W * 0.72, H - 1.5, z1 - 0.05, 0, -1, 0.55, BRONZE);   // over the vault
  P.wallClock(k, x0 + 0.05, 2.6, oz1 + 0.6, 1, 0);
  C.flagStand(k, x0 + W * 0.45 - 0.4, z1 - 7.3, tint(M.fabricRust, '#7a2a2a'));
  for (const [px, pz] of [[d.s0 - 0.6, WALL_T + 0.6], [d.s1 + 0.6, WALL_T + 0.6], [tx - 0.9, tz0 - 0.6], [x0 + 0.6, z1 - 7.6]].slice(0, k.low ? 1 : 4) as [number, number][]) C.pottedPalm(k, px, pz, BRONZE);
  k.at(0, () => {
    for (const bz of [oz1 + 2.0, oz1 + 4.6]) if (bz < z1 - 8) P.bench(k, { x: x0 + 0.35, z: bz, yaw: -Math.PI / 2 }, 1.8, WALNUT);
    for (const [ux, uz] of [[x0 + 0.4, oz1 + 3.3], [tx - 0.9, tz1 + 0.6]] as [number, number][]) { k.cyl(ux, 0, uz, 0.14, 0.05, BRONZE, 10); k.cyl(ux, 0.05, uz, 0.05, 0.6, BRONZE, 8); k.cyl(ux, 0.65, uz, 0.16, 0.05, BRONZE, 12, { r1: 0.12 }); k.cyl(ux, 0.7, uz, 0.13, 0.005, tint(M.concrete, '#c8c0b0'), 10); }   // sand urns
    k.box(d.s0 - 0.2, 0.002, WALL_T + 0.2, d.s1 + 0.2, 0.014, WALL_T + 2.2, tint(M.rubber, '#3a3430'), { occlude: false });   // entrance mat
    // v5 (oversight: "real wear has no edges"): the traffic path from the doors to the teller line is a shader wear decal
    { const cx = (d.s0 + d.s1) / 2; wornLane(k, cx, WALL_T + 2.2, cx, tz0 + 0.6, 1.5, 0); wornLane(k, cx, tz0 + 0.6, tx - 0.5, tz0 + 0.6, 1.3, 0); wornLane(k, cx, WALL_T + 2.2, x0 + W * 0.55, tz0 + 2.5, 0.9, 0); }
    for (const [rx, rz] of fo.filter((q) => q.kind === 'window').map((q) => [(q.s0 + q.s1) / 2, WALL_T + 0.12] as [number, number])) if (rx > ox1 + 0.6) P.radiator(k, { x: rx, z: rz, yaw: Math.PI }, 1.0);
  });
  // the officers' platform at the back left behind a low bronze rail: two desks, a secretary, a waiting bench
  const pz0 = z1 - 7.0, px1 = x0 + W * 0.45;
  k.box(x0, 0, pz0, px1, 0.15, z1, tint(M.carpetRed, '#5a2a24'), { collide: true });
  k.tube([px1, 0.95, pz0], [px1, 0.95, z1 - 0.3], 0.025, BRONZE, 6); k.tube([x0 + 0.2, 0.95, pz0], [px1 - 1.2, 0.95, pz0], 0.025, BRONZE, 6);
  for (let z = pz0 + 0.6; z < z1; z += 1.2) k.cyl(px1, 0.15, z, 0.02, 0.8, BRONZE, 5);
  for (let x = x0 + 0.5; x < px1 - 1.2; x += 1.2) k.cyl(x, 0.15, pz0, 0.02, 0.8, BRONZE, 5);   // posts under the front rail too (validator)
  k.collider({ c: [px1, 0.5, (pz0 + z1) / 2], h: [0.05, 0.5, (z1 - pz0) / 2], yaw: 0 });
  k.collider({ c: [(x0 + px1 - 1.2) / 2, 0.5, pz0], h: [(px1 - 1.2 - x0) / 2, 0.5, 0.05], yaw: 0 });
  k.at(0.15, () => {
    C.pedestalDesk(k, { x: x0 + 1.4, z: pz0 + 2.0, yaw: 0 }, 1.5, 0.8, WALNUT, { lamp: true }); P.armchair(k, { x: x0 + 1.4, z: pz0 + 2.8, yaw: Math.PI }, tint(M.vinylBrown, '#4a2a1a'));
    C.pedestalDesk(k, { x: x0 + 1.4, z: pz0 + 4.6, yaw: 0 }, 1.5, 0.8, WALNUT, { phone: true }); D.typewriter(k, x0 + 1.1, 0.78, pz0 + 4.92, Math.PI); P.armchair(k, { x: x0 + 1.4, z: pz0 + 5.4, yaw: Math.PI }, tint(M.vinylBrown, '#4a2a1a'));
    P.chair(k, { x: x0 + 2.5, z: pz0 + 2.0, yaw: -Math.PI / 2 }, WALNUT, tint(M.vinylBrown, '#4a2a1a'));
    P.bench(k, { x: px1 - 0.5, z: pz0 + 3.5, yaw: -Math.PI / 2 }, 1.6, WALNUT);
    C.rug(k, x0 + 0.3, pz0 + 0.6, px1 - 1.0, z1 - 0.4, 0, tint(M.carpetRed, '#7a3a2a'), tint(M.carpetRed, '#3a2a4a'));
    P.fileCabinet(k, { x: x0 + 0.3, z: z1 - 1.0, yaw: -Math.PI / 2 }); P.fileCabinet(k, { x: x0 + 0.3, z: z1 - 1.6, yaw: -Math.PI / 2 });
    P.coatRack(k, px1 - 0.5, z1 - 0.5); P.trashCan(k, x0 + 2.3, pz0 + 2.4); P.trashCan(k, x0 + 2.3, pz0 + 5.0);
  });
  k.slot('staff_manager', x0 + 1.4, 0.15, pz0 + 2.8, Math.PI, { seat: 0.46, pose: 'sit', hours: ['09:00', '17:00'], tag: 'writing' }); k.slot('staff_secretary', x0 + 1.4, 0.15, pz0 + 5.4, Math.PI, { seat: 0.46, pose: 'sit', hours: ['09:00', '17:00'], tag: 'typing' });
  k.slot('public_customer_desk', x0 + 2.5, 0.15, pz0 + 2.0, -Math.PI / 2, { seat: 0.46, pose: 'sit', hours: ['09:00', '15:00'] });   // the client chair across from the manager
  // the vault at the back right: the round door standing open on its hinge, the day gate closed, the light inside
  const vx = x0 + W * 0.72, vz = z1 - 0.05;
  k.box(vx - 1.5, 0, vz - 0.6, vx + 1.5, 3.2, vz - 0.05, tint(M.steel, '#5a5a52'), { occlude: false });
  k.cyl(vx, 0, vz - 0.65, 1.15, 0.02, tint(M.steel, '#3a3a36'), 24);
  for (let y = 0.1; y < 2.4; y += k.low ? 0.24 : 0.12) k.box(vx - 1.0, y, vz - 0.66, vx + 1.0, y + 0.015, vz - 0.64, BRONZE, { occlude: false });   // the day gate
  k.collider({ c: [vx, 1.2, vz - 0.65], h: [1.05, 1.2, 0.05], yaw: 0 });
  k.tube([vx + 1.2, 1.2, vz - 0.7], [vx + 2.1, 1.2, vz - 1.55], 1.1, tint(M.steel, '#8a8a82'), 24);                  // the door, swung open (a thick disc)
  for (let q = 0; q < 6; q++) { const a = q * Math.PI / 3; k.tube([vx + 1.66, 1.2, vz - 1.12], [vx + 1.66 + Math.cos(a) * 0.4 * 0.7, 1.2 + Math.sin(a) * 0.4, vz - 1.12 - Math.cos(a) * 0.4 * 0.7], 0.025, M.chrome, 5); }   // the wheel
  k.collider({ c: [vx + 1.65, 1.2, vz - 1.1], h: [0.35, 1.15, 0.7], yaw: Math.PI / 4 });
  k.light(vx, 1.8, vz - 0.3, [0.9, 0.95, 1.0], 0.6, 'tube');
  // the vault portal: a stepped steel ring round the opening, the hinge barrel and arms, the door's bolt heads and dial
  for (const [rr, w, m] of [[1.32, 0.07, tint(M.steel, '#9a9a92')], [1.22, 0.05, tint(M.chrome, '#c8c4b8')]] as [number, number, typeof BRONZE][]) {
  const NR = k.low ? 12 : 20;
  for (let t = 0; t < NR; t++) {
    const a0 = (t / NR) * Math.PI * 2, a1 = ((t + 1) / NR) * Math.PI * 2;
    k.tube([vx + Math.cos(a0) * rr, 1.2 + Math.sin(a0) * rr, vz - 0.66], [vx + Math.cos(a1) * rr, 1.2 + Math.sin(a1) * rr, vz - 0.66], w, m, 6);
  }
  }
  k.cyl(vx + 1.3, 0.1, vz - 0.75, 0.13, 2.2, tint(M.steel, '#8a8a82'), 12);                                                     // hinge barrel
  for (const hy of [0.5, 1.9]) k.tube([vx + 1.3, hy, vz - 0.75], [vx + 1.62, hy, vz - 1.07], 0.06, tint(M.steel, '#7a7a72'), 8);
  { const dnx = 0.707, dnz = 0.707;   // the door's inner face looks out along (-dnz.. ) roughly toward the hall: bolt heads round its rim
    const cx = vx + 1.66 - dnx * 0.3, cz = vz - 1.12 + dnz * 0.3;
    for (let q = 0; q < 12; q++) { const a = (q / 12) * Math.PI * 2, bx = cx + Math.cos(a) * 0.85 * 0.707, by = 1.2 + Math.sin(a) * 0.85, bz = cz - Math.cos(a) * 0.85 * 0.707; k.tube([bx, by, bz], [bx - dnx * 0.06, by, bz + dnz * 0.06], 0.06, tint(M.chrome, '#d8d4c8'), 8); }
    k.tube([cx, 1.2, cz], [cx - dnx * 0.05, 1.2, cz + dnz * 0.05], 0.12, tint(M.chrome, '#e0dcd0'), 16);                      // combination dial
    k.obox(cx + 0.0, 1.85, cz, 0.22, 0.14, 0.02, -Math.PI / 4, tint(M.chrome, '#b8b4a8'));                                       // time-lock plate
  }
  for (const sx of [vx - 1.5, vx + 1.5]) k.box(sx - 0.18, 0, vz - 0.75, sx + 0.18, 3.3, vz - 0.05, tint(M.steel, '#7a7a72'), { occlude: false });   // the portal's flanking piers
  k.box(vx - 1.68, 3.2, vz - 0.75, vx + 1.68, 3.45, vz - 0.05, tint(M.steel, '#7a7a72'), { occlude: false });
  k.marker('deposit_box', vx, 0, vz - 1.4, 'the vault (day gate locked)');
  k.artSlot('sign', (x0 + x1) / 2, H - 0.6, WALL_T + 0.03, 3.6, 0.5, 0, 1, undefined, undefined, 'int.ashgrove_trust_sign');   // ASHGROVE TRUST COMPANY over the doors, inside
  // ------------------------------------------------ Whitlock's corner office (front left)
  const odz0 = oz1 - 1.6;
  // the partition above the office and the glass panel belong to the hall (lit by it)
  k.box(ox1, 3.2, WALL_T, ox1 + 0.1, H, oz1, PLASTER, { occlude: false });
  k.box(x0, 3.2, oz1, ox1 + 0.1, H, oz1 + 0.1, PLASTER, { occlude: false });
  k.box(ox1 + 0.02, 1.1, WALL_T + 0.3, ox1 + 0.04, 2.6, odz0 - 0.2, tint(M.glass, '#b8c0b8'), { glass: true, occlude: false });
  const off = k.cell('ashgrove_whitlock_office', [x0, 0, WALL_T, ox1, 3.2, oz1], 0);
  k.room(x0 + 0.03, WALL_T + 0.03, ox1, oz1, 0.012, 3.2, { floor: tint(M.carpetRed, '#6a4a3a'), wall: tint(M.paneling, '#7a5034'), ceiling: PLASTER }, { x1: [{ s0: odz0 - WALL_T - 0.03, s1: odz0 + 0.9 - WALL_T - 0.03, y0: 0.012, y1: 2.1 }] }, { collide: true });   // inset off the hall's floor and walls (no z-fight); its own front wall inside the facade
  k.portalRect(hall, off, ox1, odz0, ox1, odz0 + 0.9, 0, 2.1);
  k.door(`${u.id}:whitlock`, ox1 + 0.05, 0, odz0, 0.9, 2.1, -Math.PI / 2, 1, { cellA: hall, cellB: off, mat: WALNUT });
  k.artSlot('sign', ox1 + 0.06, 2.3, odz0 + 0.45, 0.4, 0.1, 1, 0, undefined, undefined, 'int.ashgrove_whitlock_nameplate');   // G. R. WHITLOCK · BRANCH MANAGER (Gordon Whitlock, content/cast/secondary.json)
  k.at(0, () => {
    C.pedestalDesk(k, { x: (x0 + ox1) / 2, z: WALL_T + 1.6, yaw: Math.PI }, 1.7, 0.85, WALNUT, { leather: tint(M.vinylBrown, '#1e3a2a') });
    P.armchair(k, { x: (x0 + ox1) / 2, z: WALL_T + 0.8, yaw: Math.PI }, tint(M.vinylBrown, '#3a1a10'));
    for (const dx of [-0.5, 0.5]) P.chair(k, { x: (x0 + ox1) / 2 + dx, z: WALL_T + 2.6, yaw: 0 }, WALNUT, tint(M.vinylBrown, '#5a2a1a'));
    C.bookcase(k, { x: x0 + 0.25, z: oz1 - 1.1, yaw: -Math.PI / 2 }, 1.4, WALNUT, 2.0);
    C.rug(k, x0 + 0.6, WALL_T + 0.5, ox1 - 0.4, oz1 - 0.4, 0.012, tint(M.carpetRed, '#7a2a2a'), tint(M.carpetRed, '#2a2a3a'));
    G.bb(k, { x: (x0 + ox1) / 2, z: oz1 - 0.3, yaw: 0 }, -0.7, 0, -0.22, 0.7, 0.8, 0.22, WALNUT, 0.02, { collide: 'cover' });   // credenza
    k.cyl((x0 + ox1) / 2 - 0.4, 0.8, oz1 - 0.3, 0.07, 0.22, tint(M.glass, '#8a5a2a'), 10, { r1: 0.04 }); for (const gx of [-0.2, -0.08]) k.cyl((x0 + ox1) / 2 + gx, 0.8, oz1 - 0.3, 0.035, 0.08, M.glass, 8);   // decanter and glasses
    C.pottedPalm(k, ox1 - 0.45, oz1 - 0.45, tint(M.enamelWhite, '#c8b898'), 1.4);
    P.coatRack(k, ox1 - 0.4, WALL_T + 0.4);
  });
  k.box((x0 + ox1) / 2 - 0.3, 0.78, WALL_T + 1.5, (x0 + ox1) / 2 + 0.3, 0.795, WALL_T + 1.85, tint(M.paper, '#e8e0c8'), { occlude: false });   // the file on the blotter
  k.artSlot('photo', x0 + 0.03, 1.7, (WALL_T + oz1) / 2 - 0.6, 0.6, 0.45, 1, 0);
  wallBreakup(k, x0 + 0.03, WALL_T + 0.03, x0 + 0.03, oz1, 1, 0, 0.012, 3.2, { pilaster: tint(WALNUT, '#6a4026'), panel: tint(WALNUT, '#8a5a38'), cornice: tint(WALNUT, '#6a4026'), y0: 0.9, every: 1.6, skip: [[(oz1 - WALL_T) / 2 - 0.9, (oz1 - WALL_T) / 2 - 0.3]] });
  wallBreakup(k, x0, oz1, ox1, oz1, 0, -1, 0.012, 3.2, { pilaster: tint(WALNUT, '#6a4026'), panel: tint(WALNUT, '#8a5a38'), cornice: tint(WALNUT, '#6a4026'), y0: 0.9, every: 1.6 });
  P.globeLight(k, (x0 + ox1) / 2, (WALL_T + oz1) / 2, 3.2, 2.6);
  // the banker's lamp on the desk: brass stem, green glass shade, a warm pool on the blotter
  { const lx = (x0 + ox1) / 2 + 0.55, lz = WALL_T + 1.45; k.cyl(lx, 0.775, lz, 0.07, 0.02, BRONZE, 8); k.cyl(lx, 0.795, lz, 0.012, 0.3, BRONZE, 5); k.tube([lx - 0.16, 1.1, lz], [lx + 0.16, 1.1, lz], 0.07, tint(M.glass, '#2a6a3a'), 10); k.light(lx, 1.0, lz - 0.1, [1.0, 0.86, 0.6], 1.2, 'shade', 0, 2); }
  k.slot('whitlock', (x0 + ox1) / 2, 0, WALL_T + 0.8, 0, { pose: 'sit', seat: 0.46 });
  k.marker('service', (x0 + ox1) / 2, 0, WALL_T + 2.6, "Whitlock's desk (M16 o2)");
  k.use(hall);
  k.marker('spawn', d.s0 + 0.5, 0, WALL_T + 1.2, 'Ashgrove Trust lobby');
  for (let q = 0; q < 4; q++) { void r.range(x0 + W * 0.4, x1 - 2); void r.range(WALL_T + 3, z1 - 6); void r.range(0, 6.28); }   // (rolls of the old random customers, kept so later rolls match; the queue and desk slots replace them)

  // ------------------------------------------------ art pass v5 (9 Dec, Arden/Herald grammar): grime, debris, parody signage
  k.use(hall);
  wallGrime(k, x0, z1 - 0.1, x0, oz1 + 0.2, 1, 0, 0, 1.1, 0);
  wallGrime(k, x1 - 0.1, z1 - 0.06, x0 + 0.1, z1 - 0.06, 0, -1, 0, 1.1, 0);
  // butts round the sand urns, dropped deposit slips by the check desk, a crumpled withdrawal form under the bench
  for (const [ux, uz] of [[x0 + 0.4, oz1 + 3.3], [tx - 0.9, tz1 + 0.6]] as [number, number][]) for (let q = 0; q < 6; q++) { const a = r.range(0, 6.28), dd = r.range(0.22, 0.6); k.cyl(ux + Math.cos(a) * dd, 0.001, uz + Math.sin(a) * dd, 0.004, 0.006, tint(M.paper, '#d8d0b8'), 4); }
  for (let q = 0; q < 7; q++) { const x = x0 + W * 0.55 + r.range(-1.2, 1.2), z = tz0 + r.range(0.5, tz1 - tz0 - 0.5); k.box(x, 0.001, z, x + 0.09, 0.0025, z + 0.16, tint(M.paper, q % 3 ? '#d8e8d0' : '#f0e8d0'), { occlude: false }); }
  paperLitter(k, x0 + 0.9, 0, oz1 + 2.6);
  // an easel by the doors with the parody airline's traveler's-check card, a department-store calendar on the long wall
  { const ex = d.s1 + 1.8, ez = WALL_T + 3.4;
    for (const sx of [-0.28, 0.28]) k.tube([ex + sx, 0, ez], [ex + sx * 0.8, 1.55, ez + 0.02], 0.014, WALNUT, 5);
    k.tube([ex, 0, ez + 0.4], [ex, 1.5, ez + 0.03], 0.012, WALNUT, 5);
    k.box(ex - 0.34, 0.55, ez - 0.03, ex + 0.34, 0.6, ez + 0.03, WALNUT, { occlude: false });
    k.box(ex - 0.32, 0.6, ez - 0.012, ex + 0.32, 1.5, ez + 0.012, tint(M.paper, '#f0ead8'), { occlude: false });
    k.artSlot('poster', ex, 1.05, ez - 0.014, 0.6, 0.86, 0, -1, undefined, 'brand.pan_amity'); }
  { const cz = oz1 + 2.5; k.box(x0 + 0.04, 1.45, cz - 0.21, x0 + 0.045, 2.05, cz + 0.21, tint(M.paper, '#f0ead8'), { occlude: false }); k.artSlot('calendar', x0 + 0.047, 1.75, cz, 0.38, 0.58, 1, 0, undefined, 'brand.mercys'); }
  // ------------------------------------------------ art pass v4 (oversight 9 Dec, precinct standard): legible paper, wear
  const SCUFF = tint(M.plasterCream, '#8a8068');
  const wearW = (ax: number, az: number, bx: number, bz: number, nx: number, nz: number, n: number) => {
    const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
    for (let q = 0; q < (k.low ? Math.ceil(n / 3) : n); q++) { const s0 = r.range(0.1, L - 0.5), s1 = s0 + r.range(0.12, 0.5), y = r.range(0.85, 1.15), p0x = ax + ux * s0 + nx * 0.006, p0z = az + uz * s0 + nz * 0.006, p1x = ax + ux * s1 + nx * 0.008, p1z = az + uz * s1 + nz * 0.008; k.box(Math.min(p0x, p1x), y, Math.min(p0z, p1z), Math.max(p0x, p1x), y + r.range(0.02, 0.08), Math.max(p0z, p1z), SCUFF, { occlude: false }); }
    smokeStain(k, ax, az, bx, bz, nx, nz, H - 2.4, H - 0.02);   // smoke-yellowed toward the cornice (gradient decal)
  };
  for (let z = oz1 + 1.3; z < z1 - 0.8; z += 2.4) smokeAbove(k, x0, z, 1, 0, 2.95, H - 0.02, 0.8);   // soot over each sconce
  wearW(x0, z1 - 0.2, x0, oz1 + 0.2, 1, 0, 14); wearW(x1 - 0.2, z1, x0 + 0.2, z1, 0, -1, 10);
  // the rate board over the officers' platform, the queue sign at the rope line, a NEXT WINDOW card on two grilles, notices by the doors
  { const rx = x0 + W * 0.28 + 1.2; k.box(rx - 0.78, 1.9, z1 - 0.04, rx + 0.78, 3.0, z1 - 0.01, tint(M.woodDark, '#3a2616'), { occlude: false }); k.artSlot('notice', rx, 2.45, z1 - 0.045, 1.44, 0.98, 0, -1, undefined, undefined, 'int.bank_rates'); }
  k.at(0, () => { const qx = tx - 1.9, qz = tz1 + 0.35; k.cyl(qx, 0, qz, 0.16, 0.03, BRONZE, 10); k.cyl(qx, 0.03, qz, 0.02, 1.1, BRONZE, 6); k.box(qx - 0.24, 1.1, qz - 0.012, qx + 0.24, 1.42, qz + 0.012, tint(M.woodDark, '#3a2616'), { occlude: false }); });
  k.artSlot('notice', tx - 1.9, 1.26, tz1 + 0.35 - 0.014, 0.44, 0.28, 0, -1, undefined, undefined, 'int.bank_wait_here');
  for (const q of [1, nWin - 1]) { const wz = tz0 + q * bay + bay / 2; k.artSlot('notice', tx - 0.03, 1.5, wz, 0.24, 0.14, -1, 0, undefined, undefined, 'int.bank_next_window'); }
  k.artSlot('notice', tx - 0.03, 1.95, tz0 + bay * 0.5, 0.3, 0.2, -1, 0, undefined, undefined, 'int.bank_notice_id');
  { // gold leaf on the street windows beside the door, read from the sidewalk
    const win = fo.filter((q) => q.kind === 'window'), mid = (q: { s0: number; s1: number }) => (q.s0 + q.s1) / 2, dm = mid(d), L = win.filter((q) => mid(q) < dm).sort((a, b) => mid(b) - mid(a))[0], R = win.filter((q) => mid(q) > dm).sort((a, b) => mid(a) - mid(b))[0];
    if (L) k.artSlot('sign', mid(L), 1.62, 0.05, 0.62, 0.4, 0, -1, undefined, undefined, 'int.bank_fdic');
    if (R) k.artSlot('sign', mid(R), 1.62, 0.05, 0.62, 0.48, 0, -1, undefined, undefined, 'int.bank_hours'); }
  k.artSlot('poster', x0 + 0.05, 1.75, oz1 + 5.0, 0.5, 0.7, 1, 0, undefined, undefined, 'int.bank_xmas_club');
  // wastebaskets by the check desks with spoiled slips round them
  k.at(0, () => { for (let z = WALL_T + 5.5; z < z1 - 5; z += 3.0) { const bx = x0 + W * 0.55 + 0.55, bz = z + 0.5; k.cyl(bx, 0, bz, 0.16, 0.38, tint(M.steel, '#4a4a42'), 10, { top: false }); for (let q = 0; q < 3; q++) k.box(bx - 0.05 + q * 0.02, 0.35, bz - 0.05, bx + 0.04 + q * 0.02, 0.42, bz + 0.04, tint(M.paper, '#d8e8d0'), { occlude: false }); for (let q = 0; q < 4; q++) { const px = bx + r.range(-0.6, 0.4), pz = bz + r.range(-0.4, 0.6); k.box(px, 0.001, pz, px + 0.07, 0.03, pz + 0.06, tint(M.paper, q % 2 ? '#d8e8d0' : '#f0e8d0'), { occlude: false }); } } });
  // v4.1 (oversight: "a bright, clean, empty terrazzo field"): queue wear at the teller line and in the rope line, the
  // officers' desks worked at (blotters, ledgers, ashtrays, paper), and an afternoon haze that lowers the daylight contrast
  k.haze = Math.max(k.haze, 0.016);
  wornLane(k, tx - 0.85, tz0 + 0.2, tx - 0.85, tz1 - 0.2, 1.5, 0); wornLane(k, tx - 0.95, tz0 + 0.4, tx - 0.95, tz1 - 0.4, 0.8, 0);
  wornLane(k, tx - 1.9, tz1 + 0.6, tx - 1.9, tz1 - 3.8, 0.7, 0); wornLane(k, tx - 1.9, tz1 - 3.8, tx - 1.0, tz1 - 3.9, 0.7, 0);
  k.at(0.15, () => {
    const LEDGER = tint(M.fabricRust, '#5a2a1e'), BLOT = tint(M.vinylGreen, '#2a4a32');
    for (const [dz, open] of [[2.0, false], [4.6, true]] as [number, boolean][]) { const dx = x0 + 1.4, z = pz0 + dz;
      k.box(dx - 0.32, 0.78, z + 0.22, dx + 0.28, 0.786, z + 0.62, BLOT, { occlude: false });                                   // blotter
      if (open) { k.box(dx - 0.62, 0.78, z + 0.3, dx - 0.36, 0.81, z + 0.65, tint(M.paper, '#ece6d4'), { occlude: false }); k.box(dx - 0.62, 0.81, z + 0.3, dx - 0.36, 0.815, z + 0.47, LEDGER, { occlude: false }); }
      else for (let q = 0; q < 3; q++) k.box(dx + 0.36, 0.78 + q * 0.045, z + 0.12 + q * 0.01, dx + 0.68, 0.825 + q * 0.045, z + 0.52 + q * 0.01, q === 1 ? tint(LEDGER, '#3a3a2e') : LEDGER, { occlude: false });   // ledgers
      k.cyl(dx - 0.55, 0.78, z + 0.15, 0.06, 0.02, tint(M.glass, '#8a9a8a'), 10); for (let q = 0; q < 4; q++) k.tube([dx - 0.55 + Math.cos(q * 1.6) * 0.02, 0.8, z + 0.15 + Math.sin(q * 1.6) * 0.02], [dx - 0.55 + Math.cos(q * 1.6) * 0.055, 0.803, z + 0.15 + Math.sin(q * 1.6) * 0.055], 0.005, tint(M.paper, '#e8e0c8'), 3);
      for (let q = 0; q < 4; q++) k.box(dx - 0.1 + q * 0.012, 0.786 + q * 0.003, z + 0.3 + q * 0.01, dx + 0.12 + q * 0.012, 0.789 + q * 0.003, z + 0.58 + q * 0.01, tint(M.paper, q % 2 ? '#f0ead8' : '#dce8d8'), { occlude: false }); }
  });
}
