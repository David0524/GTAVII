/**
 * Midtown Central station house (content/interiors.json interior.station_house_desk; W 31st St, 7th-8th Aves, south side).
 * Ground floor of a 1900s precinct house, 1974 (worn grade): the public room with the sergeant's raised desk behind a
 * brass rail, benches and the wanted board; a corridor behind the desk; the booking room (fingerprint stand, height
 * chart, mugshot camera, booking desk) with two holding cells; the muster room (roll-call lectern, folding chairs,
 * board); the property clerk's wire cage. Stairs up to the detectives' squad (door only, locked).
 * Gameplay: desk slot (Kearney), booking/cell markers for arrests (INTERIORS_BRIEF addendum), hide spots, payphone.
 * Grammar from HABS/LoC precinct and civic interiors (reference pass 3, references/contact/pass3_precinct.jpg).
 */
import { M, tint } from '../../kit/materials';
import * as P from '../../kit/props';
import * as G from '../../kit/propsGap';
import { type GenCtx, WALL_T, PARTY, fitRect } from '../common';
import { coreFacade } from '../vertical';
import { facadeOpenings } from '../../facade';
import * as FS from './foreshadow';
import { coreLayout } from '../../layout';
import * as C from '../../kit/civic';
import * as D from '../../kit/dress';
import { wallBreakup, ceilingCoffers } from '../../kit/arch';
import { wallGrime, wornLane, paperLitter } from './pennDress';
import * as WR from '../../kit/wear';

const GREEN = tint(M.dadoHall, '#9aa88a');        // institutional two-tone: green dado, cream above
const CREAM = tint(M.plasterCream, '#ddd4b4');

export function genStationHouse(c: GenCtx) {
  const { k, unit: u, r } = c;
  const H = 4.0;
  const x0 = PARTY, x1 = u.w - PARTY;
  // grow back from a small seed at the facade as far as the footprint allows (up to 22 m)
  const rc = fitRect(c.ring, [x0, WALL_T, x1, WALL_T + 4], [x0, WALL_T, x1, 22], [], 0.3);
  const zEnd = Math.max(WALL_T + 10, rc[3] > 0 ? rc[3] : u.d - 0.3), W = x1 - x0;
  const zDesk = WALL_T + Math.min(5.5, (zEnd - WALL_T) * 0.38);   // the desk line
  const zHall0 = zDesk + 1.6, zHall1 = zHall0 + 1.6;              // corridor behind the desk
  const xMid = x0 + W * 0.5;

  // ------------------------------------------------ public room
  const front = k.cell('precinct_front', [x0, 0, WALL_T, x1, H, zHall0], 0);
  coreFacade(c, front, { ...coreLayout(u, c.b), fh: H }, CREAM, M.woodDark, M.woodDark, true);
  k.room(x0, WALL_T, x1, zHall0, 0, H, { floor: tint(M.terrazzo, '#a89a82'), wall: CREAM, ceiling: M.tin }, {}, { skip: ['z0', 'z1'] });
  for (const [ax, bx] of [[x0, x1]]) { k.baseboard(ax, WALL_T + 0.01, bx, WALL_T + 0.01, 0, 1); }
  // the raised desk: platform, panelled front, brass rail, blotter, lamp, the big log
  const dx0 = x0 + W * 0.18, dx1 = x1 - W * 0.18;
  k.box(dx0 - 0.4, 0, zDesk, dx1 + 0.4, 0.45, zHall0 - 0.05, tint(M.planks, '#5a4430'), { collide: true });          // platform
  k.at(0, () => G.bb(k, { x: (dx0 + dx1) / 2, z: zDesk, yaw: 0 }, -(dx1 - dx0) / 2, 0, -0.1, (dx1 - dx0) / 2, 1.45, 0.55, M.paneling, 0.02, { collide: 'cover' }));
  k.at(0, () => G.bb(k, { x: (dx0 + dx1) / 2, z: zDesk, yaw: 0 }, -(dx1 - dx0) / 2 - 0.05, 1.45, -0.18, (dx1 - dx0) / 2 + 0.05, 1.5, 0.6, M.woodDark, 0.012));
  for (let x = dx0; x <= dx1 + 0.01; x += (dx1 - dx0) / 6) k.cyl(x, 1.5, zDesk - 0.14, 0.012, 0.32, tint(M.chrome, '#a08850'), 6);
  k.tube([dx0, 1.82, zDesk - 0.14], [dx1, 1.82, zDesk - 0.14], 0.016, tint(M.chrome, '#a08850'), 8);
  k.box((dx0 + dx1) / 2 - 0.5, 1.5, zDesk + 0.1, (dx0 + dx1) / 2 + 0.3, 1.51, zDesk + 0.5, tint(M.paper, '#cfc4a0'), { occlude: false }); // the blotter log
  k.cyl(dx1 - 0.4, 1.5, zDesk + 0.3, 0.06, 0.32, tint(M.enamelGreen, '#3a5a3a'), 8, { r1: 0.12 }); k.light(dx1 - 0.4, 1.75, zDesk + 0.3, [1, 0.88, 0.6], 0.6, 'bulb');
  // quality pass (3 Dec): the desk front gets raised panels and a dark plinth, a brass DESK OFFICER plate on the rail;
  // the room gets the flag, the clock and precinct plaque over the desk, a patrol-notice board, a radiator and coat rack
  { const fz = zDesk - 0.1 - 0.012, n = Math.max(4, Math.round((dx1 - dx0) / 0.9)), pw = (dx1 - dx0) / n, DK = tint(M.woodDark, '#2a1a10');
    k.box(dx0, 0, fz - 0.02, dx1, 0.18, fz + 0.012, DK, { occlude: false });                                                       // plinth
    for (let q = 0; q < n; q++) { const a0 = dx0 + q * pw + 0.08, a1 = a0 + pw - 0.16; k.box(a0, 0.32, fz - 0.018, a1, 1.28, fz, tint(M.paneling, '#6a4428'), { occlude: false }); k.box(a0 + 0.05, 0.37, fz - 0.024, a1 - 0.05, 1.23, fz - 0.018, tint(M.paneling, '#7a5232'), { occlude: false }); }
    k.box(dx0, 1.36, fz - 0.03, dx1, 1.42, fz, DK, { occlude: false });                                                           // top rail moulding
    k.box((dx0 + dx1) / 2 - 0.35, 1.0, fz - 0.035, (dx0 + dx1) / 2 + 0.35, 1.15, fz - 0.025, tint(M.chrome, '#b89a5a'), { occlude: false });
    k.artSlot('sign', (dx0 + dx1) / 2, 1.075, fz - 0.037, 0.66, 0.12, 0, -1, undefined, undefined, 'int.precinct_desk_officer');   // DESK OFFICER (brass)
  }
  k.tube([dx0 + 0.35, 0.45, zHall0 - 0.3], [dx0 + 0.35, 3.0, zHall0 - 0.3], 0.02, tint(M.woodDark, '#3a2616'), 6);                       // the flag on its staff, behind the desk (the gate passage at the desk's end stays clear)
  k.box(dx0 + 0.37, 2.3, zHall0 - 0.31, dx0 + 1.15, 2.85, zHall0 - 0.29, tint(M.fabricRust, '#b02a2a'), { occlude: false });
  k.box(dx0 + 0.37, 2.57, zHall0 - 0.315, dx0 + 0.75, 2.85, zHall0 - 0.285, tint(M.fabricDenim, '#1a2a6a'), { occlude: false });
  k.cyl(dx0 + 0.35, 3.0, zHall0 - 0.3, 0.035, 0.06, tint(M.chrome, '#c8a860'), 8);
  P.wallClock(k, (dx0 + dx1) / 2, 3.3, zHall0 - 0.04, 0, -1);
  k.box((dx0 + dx1) / 2 - 0.9, 2.55, zHall0 - 0.06, (dx0 + dx1) / 2 + 0.9, 2.95, zHall0 - 0.04, tint(M.woodDark, '#3a2616'), { occlude: false });
  k.artSlot('sign', (dx0 + dx1) / 2, 2.75, zHall0 - 0.065, 1.7, 0.32, 0, -1, undefined, undefined, 'int.precinct_plaque');          // MIDTOWN CENTRAL PRECINCT (gilt on walnut)
  k.box(x1 - 0.04, 1.2, WALL_T + 2.2, x1 - 0.02, 2.0, WALL_T + 3.4, tint(M.woodDark, '#5a3a24'), { occlude: false });               // patrol notices on a cork board
  for (let q = 0; q < 6; q++) k.box(x1 - 0.045, 1.28 + (q % 2) * 0.34, WALL_T + 2.3 + Math.floor(q / 2) * 0.36, x1 - 0.042, 1.56 + (q % 2) * 0.34, WALL_T + 2.56 + Math.floor(q / 2) * 0.36, tint(M.paper, q % 3 ? '#efe8d4' : '#d8e0e8'), { occlude: false });
  // the radiator under a street window (it stood at mid-wall, in front of the street door)
  { const w0 = facadeOpenings(u, c.b.year, c.b.fh).find((q) => q.kind === 'window'), rx = w0 ? (w0.s0 + w0.s1) / 2 : x0 + 1.2;
    k.at(0, () => { P.radiator(k, { x: rx, z: WALL_T + 0.17, yaw: 0 }, w0 ? Math.min(1.2, w0.s1 - w0.s0 - 0.1) : 1.0); P.coatRack(k, x0 + 0.5, zDesk - 0.6); }); }
  // NPC occupancy (sim 9 Dec spec): Kearney at the desk serves the public queue that forms at the rail from the door side;
  // an officer on the desk phone beside him
  k.slot('staff_desk_sergeant', (dx0 + dx1) / 2, 0.45, zDesk + 0.95, Math.PI, { seat: 0.46, pose: 'sit', prio: 1, serves: 'desk_q', tag: 'writing' });   // Kearney: faces the door
  k.slot('staff_officer_desk', dx0 + 0.5, 0.45, zDesk + 0.95, Math.PI, { seat: 0.46, pose: 'sit', tag: 'phone' });
  k.queueSlots('public_queue', 'desk_q', (dx0 + dx1) / 2, zDesk - 0.75, 0, -1, Math.max(2, Math.min(5, Math.floor((zDesk - 0.75 - WALL_T - 0.9) / 0.7) + 1)));
  k.marker('service', (dx0 + dx1) / 2, 0, zDesk - 0.8, 'the desk (report a crime / ask for a prisoner)');
  // gates through the rail at both ends, benches along the side walls, the wanted board, a payphone
  k.at(0, () => { P.bench(k, { x: x0 + 0.3, z: WALL_T + 1.2, yaw: Math.PI / 2 }, Math.min(3, zDesk - WALL_T - 1.6), M.woodDark); P.bench(k, { x: x1 - 0.3, z: WALL_T + 1.2 + Math.min(3, zDesk - WALL_T - 1.6), yaw: -Math.PI / 2 }, Math.min(3, zDesk - WALL_T - 1.6), M.woodDark); });
  k.box(x0 + 0.02, 1.2, WALL_T + 0.6, x0 + 0.04, 2.1, WALL_T + 1.9, tint(M.paper, '#b8ad8a'), { occlude: false });
  for (let q = 0; q < 3; q++) k.artSlot('notice', x0 + 0.052, 1.62, WALL_T + 0.82 + q * 0.43, 0.36, 0.5, 1, 0, undefined, undefined, `int.precinct_wanted_${q + 1}`);   // v4: the WANTED board, legible sheets with photos
  k.at(0, () => G.wallPayphone(k, { x: x1 - 0.02, z: WALL_T + 0.9, yaw: Math.PI / 2 }, 'station house payphone'));
  k.marker('wait', x0 + 0.5, 0.45, WALL_T + 2.0, 'bench (complainants)');
  { const L = Math.min(3, zDesk - WALL_T - 1.6);   // complainants on the side-wall benches (they face into the room)
    k.benchSlots('public_complainant', { x: x0 + 0.3, z: WALL_T + 1.2, yaw: Math.PI / 2 }, L);
    k.benchSlots('public_complainant', { x: x1 - 0.3, z: WALL_T + 1.2 + L, yaw: -Math.PI / 2 }, L); }
  for (const fx of [x0 + W * 0.3, x0 + W * 0.7]) P.globeLight(k, fx, WALL_T + 1.8, H, 2.2);
  P.fluorescent(k, (dx0 + dx1) / 2, zDesk + 0.9, H, 1.22, 2.0, 0);

  // ------------------------------------------------ corridor behind the desk
  const hall = k.cell('precinct_hall', [x0, 0, zHall0, x1, H, zHall1], 0);
  k.portalRect(front, hall, x0, zHall0, x1, zHall0, 0, H);
  k.floor(x0, zHall0, x1, zHall1, 0, tint(M.lino, '#6a6250')); k.ceiling(x0, zHall0, x1, zHall1, H, M.ceilingPlaster);
  k.wall(x1, zHall0, x1, zHall1, 0, H, GREEN, 1); k.wall(x0, zHall1, x0, zHall0, 0, H, GREEN, 1);
  FS.fsWanted1971(k, x1 - 0.02, 1.6, (zHall0 + zHall1) / 2, -1, 0);   // foreshadow: the faded 1971 wanted poster
  P.fluorescent(k, xMid, (zHall0 + zHall1) / 2, H, 1.22, 1.1, Math.PI / 2, 0);
  // stairs to the squad room: a locked door at the corridor end
  k.door(`${u.id}:squad_stairs`, x1 - 0.1, 0, zHall0 + 0.35, 0.9, 2.1, Math.PI / 2, 1, { locked: true, cellA: hall, cellB: -1, mat: tint(M.paintBrown, '#4a3a2a'), key: 'key.precinct.squad' });
  // back wall with doors into booking (left), muster (right) and property (right, small)
  const rear0 = zHall1;
  const xBook1 = xMid, xProp0 = x1 - Math.min(3.0, W * 0.3);
  const dBook = x0 + 1.2, dMuster = xBook1 + 1.2, dProp = xProp0 + 0.7;
  k.wall(x1, zHall1, x0, zHall1, 0, H, GREEN, 1, [dProp, dMuster, dBook].map((d) => ({ s0: x1 - (d + 0.9), s1: x1 - d, y0: 0, y1: 2.1, depth: 0.15 })));

  // ------------------------------------------------ booking room + holding cells
  const book = k.cell('precinct_booking', [x0, 0, rear0, xBook1, H, zEnd], 0);
  k.portalRect(hall, book, dBook, rear0, dBook + 0.9, rear0, 0, 2.1);
  k.door(`${u.id}:booking`, dBook, 0, rear0 + 0.04, 0.9, 2.1, 0, 1, { cellA: hall, cellB: book, mat: tint(M.paintBrown, '#4a3a2a'), glazed: true });
  k.room(x0, rear0, xBook1, zEnd, 0, H, { floor: tint(M.lino, '#5e6250'), wall: GREEN, ceiling: M.acoustic }, {}, { skip: ['z0'] });
  const cellD = Math.min(2.4, (zEnd - rear0) * 0.4), zc = zEnd - cellD;          // two cells along the back wall
  const cw = (xBook1 - x0) / 2;
  for (let q = 0; q < 2; q++) {
    const a = x0 + q * cw, b = a + cw;
    // bar front with a hinged gate (tubes), a steel bench, a steel toilet
    for (let x = a + 0.08; x < b - 0.05; x += 0.12) k.tube([x, 0, zc], [x, 2.4, zc], 0.011, M.steel, 6);
    k.tube([a, 2.4, zc], [b, 2.4, zc], 0.02, M.steel, 6); k.tube([a, 1.1, zc], [b, 1.1, zc], 0.015, M.steel, 6);
    k.collider({ c: [(a + b) / 2, 1.2, zc], h: [cw / 2, 1.2, 0.03], yaw: 0 });
    if (q === 0) k.box(b - 0.03, 0, zc, b + 0.03, H, zEnd, GREEN, { collide: true });
    k.box(a + 0.1, 0.45, zEnd - 0.45, b - 0.1, 0.5, zEnd - 0.05, M.steel, { collide: 'cover' });
    k.at(0, () => G.highTankToilet(k, { x: b - 0.4, z: zEnd - 0.35, yaw: Math.PI }));
    k.marker('spawn', (a + b) / 2, 0, zc + cellD / 2, `holding cell ${q + 1}`);
    k.marker('wait', (a + b) / 2, 0.5, zEnd - 0.3, `cell ${q + 1} bench`);
    for (const t of [0.3, 0.62]) k.slot('public_detainee', a + (b - a) * t - 0.1, 0, zEnd - 0.25, Math.PI, { seat: 0.5, pose: 'sit', tag: 'handcuffed' });   // on the steel bench, facing the bars
  }
  // fingerprint stand, height chart, camera on a tripod, the booking desk with a typewriter
  k.at(0, () => {
    G.bb(k, { x: x0 + 0.5, z: rear0 + 1.2, yaw: Math.PI / 2 }, -0.3, 0, -0.2, 0.3, 1.0, 0.2, tint(M.woodDark, '#4a3a28'), 0.015, { collide: true });
    G.bb(k, { x: x0 + 0.5, z: rear0 + 1.2, yaw: Math.PI / 2 }, -0.2, 1.0, -0.12, 0.2, 1.02, 0.12, M.black, 0.004); // ink slab
    P.desk(k, { x: x0 + 2.0, z: zc - 1.4, yaw: 0 }, 1.3, 0.7, M.steel);
    P.chromeChair(k, { x: x0 + 2.0, z: zc - 0.8, yaw: Math.PI }, M.vinylGreen);
  });
  k.box(xBook1 - 0.03, 0.3, rear0 + 0.8, xBook1 - 0.02, 2.1, rear0 + 1.4, tint(M.paper, '#e0d8c0'), { occlude: false }); // height chart
  k.artSlot('notice', xBook1 - 0.04, 1.2, rear0 + 1.1, 0.6, 1.8, -1, 0);
  for (const [lx, lz] of [[-0.25, 0], [0.13, 0.22], [0.13, -0.22]]) k.tube([x0 + 2.6 + lx, 0, rear0 + 2.8 + lz], [x0 + 2.6, 1.4, rear0 + 2.8], 0.012, M.steel, 5);
  k.bbox(x0 + 2.6, 1.5, rear0 + 2.8, 0.13, 0.1, 0.11, 0, M.black, 0.015);   // mugshot camera
  k.marker('service', x0 + 2.0, 0, zc - 2.2, 'booking desk (arrests are processed here)');
  k.slot('staff_holding_guard', x0 + cw, 0, zc - 0.75, 0, { prio: 2, tag: 'standing_watch' });   // between the booking desk and the bars, watching the cells
  k.marker('hide', x0 + 0.4, 0, zc - 0.4, 'behind the fingerprint stand');
  for (let z = rear0 + 1.5; z < zc - 0.5; z += 2.8) P.fluorescent(k, (x0 + xBook1) / 2, z, H, 1.22, 2.2, 0, z > rear0 + 2 && z < rear0 + 5 ? 1 : 0);   // v3 art pass: one tube dead, the rest dimmer (pools from the lamps below)
  P.bareBulb(k, x0 + cw / 2, zEnd - cellD / 2, H, 0.8); P.bareBulb(k, x0 + cw * 1.5, zEnd - cellD / 2, H, 0.8);

  // ------------------------------------------------ muster room
  const must = k.cell('precinct_muster', [xBook1, 0, rear0, xProp0, H, zEnd], 0);
  k.portalRect(hall, must, dMuster, rear0, dMuster + 0.9, rear0, 0, 2.1);
  k.door(`${u.id}:muster`, dMuster, 0, rear0 + 0.04, 0.9, 2.1, 0, 1, { cellA: hall, cellB: must, mat: tint(M.paintBrown, '#4a3a2a') });
  k.room(xBook1, rear0, xProp0, zEnd, 0, H, { floor: tint(M.planksWorn, '#5a4634'), wall: GREEN, ceiling: M.tin }, {}, { skip: ['z0', 'x0'] });
  k.wall(xBook1, zEnd, xBook1, rear0, 0, H, GREEN, 1); // faces +x, into the muster room
  const mw = xProp0 - xBook1;
  k.at(0, () => {
    G.bb(k, { x: xBook1 + mw / 2, z: zEnd - 0.7, yaw: Math.PI }, -0.3, 0, -0.25, 0.3, 1.15, 0.25, M.woodDark, 0.02, { collide: 'cover' }); // lectern
    for (let z = rear0 + 1.0, zi = 0; z < zEnd - 1.8; z += 0.9, zi++) for (let x = xBook1 + 0.6, xi = 0; x < xProp0 - 0.4; x += 0.6, xi++) if (!r.chance(0.15) && !(k.low && (xi + zi) % 3)) G.dinetteChair(k, { x, z, yaw: Math.PI }, M.paintGrey);
  });
  k.box(xBook1 + 0.5, 1.1, zEnd - 0.03, xProp0 - 0.5, 2.1, zEnd - 0.02, tint(M.paintDarkGreen, '#2a3a2a'), { occlude: false }); // roll-call board
  k.artSlot('notice', xBook1 + mw / 2, 1.6, zEnd - 0.04, Math.max(0.8, mw - 1.2), 0.9, 0, -1);
  k.marker('wait', xBook1 + mw / 2, 0.45, rear0 + 1.0, 'roll call (muster)');
  for (let z = rear0 + 1.5; z < zEnd; z += 3) P.fluorescent(k, xBook1 + mw / 2, z, H, 1.22, 2.0, 0);

  // ------------------------------------------------ property clerk's cage
  const prop = k.cell('precinct_property', [xProp0, 0, rear0, x1, H, zEnd], 0);
  k.portalRect(hall, prop, dProp, rear0, dProp + 0.9, rear0, 0, 2.1);
  k.room(xProp0, rear0, x1, zEnd, 0, H, { floor: tint(M.concrete, '#6a665e'), wall: GREEN, ceiling: M.ceilingPlaster }, {}, { skip: ['z0', 'x0'] });
  k.wall(xProp0, zEnd, xProp0, rear0, 0, H, GREEN, 1); // faces +x, into the property room
  // wire-mesh cage across the room with a pass-through counter; steel shelves of envelopes and tagged evidence behind
  const zCage = rear0 + 1.4;
  for (let x = xProp0 + 0.05; x < x1; x += k.low ? 0.2 : 0.1) k.tube([x, 1.1, zCage], [x, 2.6, zCage], 0.004, M.steel, k.low ? 3 : 4);   // Low: half the wires (phone budget)
  k.tube([xProp0, 2.6, zCage], [x1, 2.6, zCage], 0.02, M.steel, 6);
  k.box(xProp0, 0, zCage - 0.3, x1, 1.05, zCage + 0.05, M.woodDark, { collide: 'cover' });
  k.collider({ c: [(xProp0 + x1) / 2, 1.8, zCage], h: [(x1 - xProp0) / 2, 0.8, 0.02], yaw: 0 });
  k.at(0, () => { for (let z = zCage + 0.8; z < zEnd - 0.4; z += 1.3) P.shelves(k, { x: xProp0 + 0.2, z, yaw: 0 }, x1 - xProp0 - 0.4, { goods: 'boxes', h: 2.2, levels: k.low ? 3 : 5, fill: k.low ? 0.45 : 0.85 }); });
  k.marker('deposit_box', (xProp0 + x1) / 2, 1.05, zCage - 0.15, 'property clerk (claim / impound)');
  k.marker('stash', x1 - 0.4, 0, zEnd - 0.3, 'evidence bin, bottom shelf');
  k.slot('staff_property_clerk', (xProp0 + x1) / 2, 0, zCage + 0.5, Math.PI, { tag: 'reading' });
  for (let z = zCage + 1; z < zEnd; z += 3) P.bareBulb(k, (xProp0 + x1) / 2, z, H, 1.4);
  P.fluorescent(k, (xProp0 + x1) / 2, rear0 + 0.7, H, 1.22, 1.8, 0);

  // ------------------------------------------------ art pass v2 (3 Dec): trim, real furniture, density
  const BRASS = tint(M.chrome, '#a08850'), OAK = tint(M.woodDark, '#7a5434');
  k.use(front);
  { const WB = { pilaster: tint(M.paneling, '#8a6a48'), panel: tint(M.paneling, '#8a6a48'), cornice: tint(M.plasterCream, '#d8ccb0'), y0: 1.2, every: 2.2, panels: false };
    wallBreakup(k, x0, zHall0 - 0.1, x0, WALL_T, 1, 0, 0, H, WB);
    wallBreakup(k, x1, WALL_T, x1, zHall0 - 0.1, -1, 0, 0, H, WB);
    ceilingCoffers(k, x0, WALL_T, x1, zHall0, H, 1.8, tint(M.tin, '#c8c0a8'), tint(M.plasterCream, '#d0c4a8')); }
  // the desk top: the dispatcher's radio, a typewriter, the phone bank, in-trays, a spike of complaint slips, rubber stamps
  { const ty = 1.5, cz = zDesk + 0.25, cx = (dx0 + dx1) / 2;
    k.bbox(dx0 + 0.45, ty + 0.14, cz + 0.05, 0.3, 0.14, 0.2, 0, tint(M.steel, '#5a5a50'), 0.02, { occlude: false });
    for (let q = 0; q < 4; q++) k.cyl(dx0 + 0.25 + q * 0.13, ty + 0.18, cz - 0.16, 0.025, 0.02, M.black, 8);
    k.box(dx0 + 0.2, ty + 0.22, cz - 0.151, dx0 + 0.7, ty + 0.25, cz - 0.15, tint(M.glass, '#e8c070', { e: 0.6 }), { occlude: false });   // its dial strip
    D.typewriter(k, cx + 0.9, ty, cz, Math.PI);
    for (const px of [cx - 1.0, cx + 1.6]) { k.bbox(px, ty + 0.035, cz, 0.1, 0.035, 0.12, 0, M.black, 0.02, { occlude: false }); k.tube([px - 0.12, ty + 0.08, cz], [px + 0.12, ty + 0.08, cz], 0.022, M.black, 6); }
    D.paperStacks(k, cx - 1.6, ty, cz, 3);
    k.cyl(cx - 0.75, ty, cz + 0.2, 0.04, 0.01, BRASS, 8); k.cyl(cx - 0.75, ty + 0.01, cz + 0.2, 0.003, 0.16, M.steel, 4);
    for (let q = 0; q < 6; q++) k.box(cx - 0.76, ty + 0.03 + q * 0.012, cz + 0.17, cx - 0.66, ty + 0.032 + q * 0.012, cz + 0.25, tint(M.paper, q % 2 ? '#f0e8d0' : '#e8d8c8'), { occlude: false });
    k.box(cx + 0.35, ty, cz - 0.1, cx + 0.6, ty + 0.03, cz + 0.05, tint(M.woodDark, '#5a3a24'), { occlude: false });
    for (let q = 0; q < 5; q++) k.cyl(cx + 0.38 + q * 0.05, ty + 0.03, cz - 0.03, 0.012, 0.08, tint(M.woodDark, '#3a2414'), 6);
  }
  k.at(0.45, () => {
    P.chair(k, { x: (dx0 + dx1) / 2, z: zDesk + 0.95, yaw: 0 }, OAK, tint(M.vinylBrown, '#4a2a1a'));
    P.chair(k, { x: dx0 + 0.5, z: zDesk + 0.95, yaw: 0 }, OAK, tint(M.vinylBrown, '#4a2a1a'));
    P.fileCabinet(k, { x: dx1 + 0.05, z: zHall0 - 0.35, yaw: Math.PI });
  });
  // the public side: palms gone dusty, sand urns, a water cooler, a pamphlet rack, the rail gates' posts with brass caps
  k.at(0, () => {
    for (const [px, pz] of [[x1 - 0.5, WALL_T + 0.5], [x1 - 0.5, zDesk - 0.6]] as [number, number][]) C.pottedPalm(k, px, pz, tint(M.enamelWhite, '#a89878'), 1.5);
    for (const ux of [x0 + W * 0.3, x1 - W * 0.3]) { k.cyl(ux, 0, zDesk - 1.1, 0.14, 0.05, M.steel, 10); k.cyl(ux, 0.05, zDesk - 1.1, 0.05, 0.6, M.steel, 8); k.cyl(ux, 0.65, zDesk - 1.1, 0.15, 0.05, M.steel, 12, { r1: 0.12 }); k.cyl(ux, 0.7, zDesk - 1.1, 0.12, 0.005, tint(M.concrete, '#c8c0b0'), 10); }
    { const wx = x1 - 0.4, wz = WALL_T + 4.0; if (wz < zDesk - 1.0) { G.bb(k, { x: wx, z: wz, yaw: Math.PI / 2 }, -0.16, 0, -0.16, 0.16, 0.95, 0.16, M.enamelCream, 0.02, { collide: 'cover' }); k.cyl(wx, 0.95, wz, 0.13, 0.42, tint(M.glass, '#9ab0c0'), 10); for (let q = 0; q < 4; q++) k.cyl(wx - 0.18, 0.75 + q * 0.02, wz, 0.03, 0.09, tint(M.paper, '#f0ece0'), 6); } }
    G.bb(k, { x: x0 + 0.15, z: WALL_T + 4.0, yaw: -Math.PI / 2 }, -0.3, 0.9, -0.05, 0.3, 1.6, 0.05, OAK, 0.01, { occlude: false });   // pamphlet rack
    for (let q = 0; q < 8; q++) k.box(x0 + 0.21, 0.95 + Math.floor(q / 4) * 0.33, WALL_T + 3.75 + (q % 4) * 0.13, x0 + 0.23, 1.2 + Math.floor(q / 4) * 0.33, WALL_T + 3.86 + (q % 4) * 0.13, tint(M.paper, ['#e8e0c8', '#c8d8e8', '#e8c8b8', '#d8e8c8'][q % 4]), { occlude: false });
    for (const gx of [dx0 - 0.4, dx1 + 0.4]) { k.bbox(gx, 0.5, zDesk + 0.2, 0.06, 0.5, 0.06, 0, OAK, 0.01, { collide: true }); k.cyl(gx, 1.0, zDesk + 0.2, 0.06, 0.06, BRASS, 8, { r1: 0.03 }); }
    P.trashCan(k, x0 + 0.4, zDesk - 0.3);
  });
  for (let q = 0; q < 5; q++) k.box(x0 + 0.045, 1.25 + (q % 2) * 0.42, WALL_T + 0.7 + Math.floor(q / 2) * 0.42, x0 + 0.05, 1.6 + (q % 2) * 0.42, WALL_T + 1.0 + Math.floor(q / 2) * 0.42, tint(M.paper, q % 2 ? '#e8e0c8' : '#f0ead8'), { occlude: false });   // wanted bills pinned on the board
  // ------------------------------------------------ the corridor: board, fountain, extinguisher, clock, coats, butt can
  k.use(hall);
  { const zb = zHall1 - 0.02, bx0 = dBook + 1.1, bx1 = Math.min(xBook1 - 0.2, dMuster - 0.2);
    if (bx1 - bx0 > 1) { k.box(bx0, 1.1, zb - 0.02, bx1, 2.0, zb, tint(M.woodDark, '#7a5a3a'), { occlude: false }); for (let x = bx0 + 0.1; x < bx1 - 0.25; x += 0.3) k.box(x, 1.2 + (Math.round(x * 7) % 3) * 0.2, zb - 0.025, x + 0.22, 1.5 + (Math.round(x * 7) % 3) * 0.2, zb - 0.02, tint(M.paper, Math.round(x * 3) % 2 ? '#f0e8d0' : '#e0e8f0'), { occlude: false }); }
    G.bb(k, { x: x0 + 0.3, z: (zHall0 + zHall1) / 2, yaw: -Math.PI / 2 }, -0.2, 0.0, -0.15, 0.2, 0.95, 0.15, tint(M.enamelWhite, '#d8d4c8'), 0.03, { collide: 'cover' });   // drinking fountain
    k.cyl(x0 + 0.3, 0.95, (zHall0 + zHall1) / 2, 0.14, 0.04, tint(M.chrome, '#c8c4b8'), 12);
    k.cyl(dMuster + 1.15, 0.9, zb - 0.1, 0.08, 0.5, tint(M.paintRed, '#b02018'), 10); k.cyl(dMuster + 1.15, 1.4, zb - 0.1, 0.03, 0.08, M.black, 6);   // extinguisher
    P.wallClock(k, (dBook + dMuster) / 2, 2.6, zb, 0, -1);
    k.tube([x0 + 0.1, 1.75, zHall1 - 0.2], [dBook - 0.1, 1.75, zHall1 - 0.2], 0.012, BRASS, 5); for (const bx of [x0 + 0.1, dBook - 0.1]) k.tube([bx, 1.75, zHall1], [bx, 1.75, zHall1 - 0.2], 0.012, BRASS, 5);   // rod on two wall brackets   // coat hooks on the back wall beside the booking door
    for (const hx of [x0 + 0.35, x0 + 0.8]) D.hangingCoat(k, hx, 1.75, zHall1 - 0.2, 0, { mat: tint(M.fabricDenim, hx > x0 + 0.6 ? '#1a2440' : '#4a3a2a') });
    k.at(0, () => { k.cyl(x1 - 0.4, 0, zHall1 - 0.3, 0.13, 0.04, M.steel, 10); k.cyl(x1 - 0.4, 0.04, zHall1 - 0.3, 0.04, 0.62, M.steel, 8); k.cyl(x1 - 0.4, 0.66, zHall1 - 0.3, 0.13, 0.04, M.steel, 12); P.radiator(k, { x: (dBook + dMuster) / 2, z: zb - 0.12, yaw: 0 }, 0.9); });
  }
  // ------------------------------------------------ booking: the arrestees' bench with a cuff rail, files, the desk's kit,
  // posters, a wall phone, the cells' mattresses, sinks and cups
  k.use(book);
  k.at(0, () => {
    const bz0 = rear0 + 2.0, bz1 = Math.min(zc - 0.6, bz0 + 2.4);
    if (bz1 - bz0 > 1.2) { P.bench(k, { x: x0 + 0.3, z: (bz0 + bz1) / 2, yaw: -Math.PI / 2 }, bz1 - bz0, OAK); k.tube([x0 + 0.06, 0.75, bz0], [x0 + 0.06, 0.75, bz1], 0.015, M.steel, 6); for (let z = bz0; z <= bz1 + 0.01; z += (bz1 - bz0) / 3) k.box(x0, 0.7, z - 0.02, x0 + 0.08, 0.8, z + 0.02, M.steel, { occlude: false }); }
    for (let q = 0; q < 3; q++) P.fileCabinet(k, { x: xBook1 - 0.3, z: rear0 + 2.0 + q * 0.5, yaw: Math.PI / 2 });
    D.typewriter(k, x0 + 1.75, 0.76, zc - 1.25, Math.PI);
    D.paperStacks(k, x0 + 2.4, 0.76, zc - 1.25, 2);
    P.coatRack(k, dBook + 1.3, rear0 + 0.35);
    P.trashCan(k, x0 + 2.9, zc - 1.0);
    { const tx = (x0 + xBook1) / 2 + 0.9, tz = rear0 + 1.4;   // the property-envelope table with two chairs, a desk fan
      P.table(k, { x: tx, z: tz, yaw: 0 }, 1.2, 0.7, tint(M.formicaCream, '#c8c0a8'), 0.75, M.steel);
      for (let q = 0; q < 7; q++) k.box(tx - 0.5 + (q % 4) * 0.25, 0.76 + Math.floor(q / 4) * 0.012, tz + 0.1 + Math.floor(q / 4) * 0.2, tx - 0.3 + (q % 4) * 0.25, 0.77 + Math.floor(q / 4) * 0.012, tz + 0.38 + Math.floor(q / 4) * 0.2, tint(M.paper, '#c8a870'), { occlude: false });
      for (const cx of [tx - 0.35, tx + 0.35]) P.chromeChair(k, { x: cx, z: tz - 0.5, yaw: Math.PI }, M.vinylGreen);
      k.cyl(tx + 0.48, 0.75, tz - 0.2, 0.07, 0.02, M.steel, 10); k.cyl(tx + 0.48, 0.77, tz - 0.2, 0.012, 0.22, M.steel, 5); k.tube([tx + 0.48, 1.0, tz - 0.25], [tx + 0.48, 1.0, tz - 0.15], 0.12, tint(M.steel, '#8a9088'), 12); }
    { const f = { x: xBook1 - 1.2, z: rear0 + 0.02, yaw: Math.PI };   // fingerprint card cabinet against the corridor wall, the coffee corner on top
      G.bb(k, f, -0.45, 0, -0.4, 0.45, 1.1, 0, OAK, 0.012, { collide: 'cover' });
      for (let r2 = 0; r2 < 6; r2++) for (let c2 = 0; c2 < 4; c2++) { const xa = -0.42 + c2 * 0.21, yy = 0.12 + r2 * 0.16; P.pbox(k, f, xa, yy, -0.415, xa + 0.19, yy + 0.13, -0.4, tint(OAK, '#8a6440'), { occlude: false }); P.pbox(k, f, xa + 0.07, yy + 0.05, -0.425, xa + 0.12, yy + 0.07, -0.415, BRASS, { occlude: false }); }
      const [mx, mz] = P.toWorld(f, -0.2, -0.2); k.bbox(mx, 1.22, mz, 0.1, 0.12, 0.1, 0, M.black, 0.02, { occlude: false }); k.cyl(mx, 1.1, mz, 0.05, 0.1, tint(M.glass, '#3a2414'), 10);
      for (let q = 0; q < 3; q++) { const [cx2, cz2] = P.toWorld(f, 0.05 + q * 0.11, -0.2); k.cyl(cx2, 1.1, cz2, 0.035, 0.09, tint(M.enamelWhite, '#e8e4d8'), 8); } }
    for (let q = 0; q < 2; q++) { const a = x0 + q * cw, b = a + cw; k.box(a + 0.15, 0.5, zEnd - 0.42, a + 1.0, 0.56, zEnd - 0.08, tint(M.fabricDenim, '#5a5a48'), { occlude: false }); k.bbox(b - 0.85, 0.75, zEnd - 0.12, 0.18, 0.1, 0.12, 0, M.steel, 0.03, { occlude: false }); k.cyl(a + 1.2, 0.5, zEnd - 0.2, 0.04, 0.09, M.steel, 8); }
  });
  for (let q = 0; q < 4; q++) k.box(x0 + 0.04, 1.4, rear0 + 2.1 + q * 0.6, x0 + 0.045, 1.85, rear0 + 2.45 + q * 0.6, tint(M.paper, q % 2 ? '#e8e0c8' : '#d8d0b8'), { occlude: false });
  k.at(0, () => G.wallPayphone(k, { x: xBook1 - 0.02, z: rear0 + 3.8, yaw: Math.PI / 2 }, 'booking wall phone'));
  P.wallClock(k, (x0 + xBook1) / 2, 2.8, rear0 + 0.05, 0, 1);
  for (let y = 0.3; y < 2.1; y += 0.15) k.box(xBook1 - 0.035, y, rear0 + 0.8, xBook1 - 0.03, y + 0.008, rear0 + (Math.round(y / 0.15) % 2 ? 1.0 : 1.4), M.black, { occlude: false });   // height chart rules
  wallBreakup(k, x0, zc - 0.1, x0, rear0, 1, 0, 0, H, { pilaster: GREEN, panel: GREEN, cornice: tint(M.plasterCream, '#d8ccb0'), panels: false, every: 3 });

  // ------------------------------------------------ art pass v3 (9 Dec, Arden/Herald grammar): pools and dark corners, grime,
  // wear, lived-in clutter, parody signage
  const LAMPG = tint(M.enamelGreen, '#2e4a32'), SMOKE = tint(M.concrete, '#3a3630');
  // booking: a gooseneck lamp throwing a pool on the desk, warm caged pools in the cells, the far corners left dark
  k.use(book);
  { const lx = x0 + 2.45, lz = zc - 1.1; k.cyl(lx, 0.76, lz, 0.07, 0.02, LAMPG, 10); k.tube([lx, 0.78, lz], [lx - 0.05, 1.1, lz + 0.05], 0.01, M.chrome, 5); k.tube([lx - 0.05, 1.1, lz + 0.05], [lx - 0.25, 1.18, lz + 0.12], 0.01, M.chrome, 5);
    k.cyl(lx - 0.27, 1.06, lz + 0.13, 0.11, 0.13, LAMPG, 10, { r1: 0.05 }); k.light(lx - 0.27, 1.02, lz + 0.13, [1, 0.84, 0.56], 3.2, 'shade');
    k.record('lamp_shade', lx - 0.38, 1.06, lz + 0.02, lx - 0.16, 1.19, lz + 0.24); }
  for (let q = 0; q < 2; q++) k.light(x0 + cw * (q + 0.5), H - 0.5, zEnd - cellD / 2, [1, 0.8, 0.55], 2.2, 'shade');
  // the desk: an ashtray heaped with butts, cold coffee, the mugshot letter board waiting for the next number
  k.cyl(x0 + 1.45, 0.76, zc - 1.0, 0.07, 0.02, tint(M.glass, '#8a9a8a'), 10);
  for (let q = 0; q < 6; q++) { const a = q * 1.1; k.tube([x0 + 1.45 + Math.cos(a) * 0.03, 0.785, zc - 1.0 + Math.sin(a) * 0.03], [x0 + 1.45 + Math.cos(a) * 0.065, 0.79, zc - 1.0 + Math.sin(a) * 0.065], 0.005, tint(M.paper, q % 2 ? '#e8e0c8' : '#c8a070'), 4); }
  k.cyl(x0 + 2.2, 0.76, zc - 1.05, 0.04, 0.09, tint(M.enamelWhite, '#e0dccc'), 8);
  k.box(x0 + 1.55, 0.76, zc - 1.3, x0 + 1.85, 0.78, zc - 1.2, M.black, { occlude: false }); for (let q = 0; q < 6; q++) k.box(x0 + 1.58 + q * 0.045, 0.78, zc - 1.27, x0 + 1.61 + q * 0.045, 0.782, zc - 1.23, tint(M.paper, '#f0f0e8'), { occlude: false });
  // grime: a dirt band at the skirting, water streaks under the window line; scuffed lanes door -> desk -> cells
  wallGrime(k, x0, zc - 0.1, x0, rear0 + 0.1, 1, 0, 0, H, 4);
  wallGrime(k, xBook1, rear0 + 0.1, xBook1, zc - 0.1, -1, 0, 0, H, 3);
  wornLane(k, dBook + 0.45, rear0 + 0.3, x0 + 2.0, zc - 2.0, 0.9, 0);
  wornLane(k, x0 + 2.0, zc - 2.0, x0 + cw, zc - 0.4, 0.8, 0);
  // the cells: scratched initials and tally marks on the side walls, butts and a crushed cup on the floor
  for (let q = 0; q < 2; q++) { const a = x0 + q * cw, wx = q === 0 ? a + 0.002 : a + cw - 0.002, sx = q === 0 ? 1 : -1;
    for (let t = 0; t < 7; t++) k.box(Math.min(wx, wx + sx * 0.003), 1.1 + (t % 2) * 0.01, zc + 0.6 + t * 0.035, Math.max(wx, wx + sx * 0.003), 1.24, zc + 0.612 + t * 0.035, SMOKE, { occlude: false });
    k.box(Math.min(wx, wx + sx * 0.003), 1.3, zc + 1.1, Math.max(wx, wx + sx * 0.003), 1.48, zc + 1.42, tint(M.concrete, '#4a4438'), { occlude: false });
    for (let t = 0; t < 5; t++) k.cyl(a + 0.3 + r.range(0, cw - 0.6), 0.001, zc + 0.25 + r.range(0, cellD - 0.7), 0.004, 0.006, tint(M.paper, '#d8d0b8'), 4); }
  paperLitter(k, x0 + 2.9, 0, zc - 0.7); paperLitter(k, x0 + 0.9, 0, rear0 + 1.8);
  // signage: a parody-brand calendar by the phone, a toy-drive poster on the cell partition
  k.box(xBook1 - 0.012, 1.45, rear0 + 4.35, xBook1 - 0.008, 2.05, rear0 + 4.75, tint(M.paper, '#f0ead8'), { occlude: false });
  k.artSlot('calendar', xBook1 - 0.014, 1.75, rear0 + 4.55, 0.38, 0.58, -1, 0, undefined, 'brand.komodo_color');
  k.artSlot('poster', x0 + cw + 0.035, 1.6, zc - 0.03 - 0.5, 0.5, 0.7, 0, -1, undefined, 'brand.mercys');
  // two-tone institutional paint: the green stays below the chair rail, cream gloss above it (the flat one-green read)
  const paintUp = (ax: number, az: number, bx: number, bz: number, nx: number, nz: number) => { const L = Math.hypot(bx - ax, bz - az); k.quad([ax + nx * 0.003, 1.22, az + nz * 0.003], [bx - ax, 0, bz - az], [0, H - 1.22, 0], [nx, 0, nz], CREAM, { tess: Math.max(1, L / 3) }); };
  paintUp(x0, zc - 0.05, x0, rear0, 1, 0); paintUp(xBook1, rear0, xBook1, zc - 0.05, -1, 0); paintUp(xBook1, rear0 + 0.003, x0, rear0 + 0.003, 0, 1);
  // the hall: dimmer tube, a caged work bulb's pool by the board, grime, a mop and pail, butts around the can
  k.use(hall);
  { const bx = (dBook + dMuster) / 2; P.bareBulb(k, bx, (zHall0 + zHall1) / 2, H, 0.4); k.light(bx, H - 0.45, (zHall0 + zHall1) / 2 + 0.2, [1, 0.84, 0.6], 2.4, 'shade'); }
  paintUp(x0, zHall1, x0, zHall0, 1, 0); paintUp(x1, zHall0, x1, zHall1, -1, 0); paintUp(x1, zHall1 - 0.003, x0, zHall1 - 0.003, 0, -1);
  wallGrime(k, x0, zHall1 - 0.05, x0, zHall0 + 0.05, 1, 0, 0, H, 2);
  wallGrime(k, x1, zHall0 + 1.4, x1, zHall1 - 0.05, -1, 0, 0, H, 2);
  wornLane(k, x0 + 0.6, (zHall0 + zHall1) / 2, x1 - 0.6, (zHall0 + zHall1) / 2, 1.0, 0);
  k.at(0, () => { const mx = x1 - 0.85, mz = zHall1 - 0.3; k.cyl(mx, 0, mz, 0.17, 0.3, tint(M.steel, '#6a6a5e'), 10, { top: false }); k.cyl(mx, 0.27, mz, 0.15, 0.01, tint(M.glass, '#5a5444'), 10); k.tube([mx + 0.05, 0.05, mz], [mx + 0.18, 1.35, mz + 0.05], 0.012, tint(M.wood, '#a88a5a'), 5); k.cyl(mx + 0.05, 0.02, mz, 0.09, 0.12, tint(M.fabricCamel, '#8a8068'), 8); });
  for (let t = 0; t < 6; t++) k.cyl(x1 - 0.4 + r.range(-0.35, 0.3), 0.001, zHall1 - 0.3 + r.range(-0.4, 0.15), 0.004, 0.006, tint(M.paper, '#d8d0b8'), 4);
  // the public room: a cigarette machine by the pamphlet rack under a parody tin sign, grime at the rail, a lane to the desk
  k.use(front);
  k.at(0, () => P.cigaretteMachine(k, { x: x0 + 0.3, z: WALL_T + 3.15, yaw: -Math.PI / 2 }));
  k.artSlot('sign', x0 + 0.04, 2.0, WALL_T + 3.15, 0.6, 0.3, 1, 0, undefined, 'brand.marlbrawl');
  wornLane(k, u.door.t, WALL_T + 0.4, (dx0 + dx1) / 2, zDesk - 0.6, 1.2, 0);
  for (const gx of [x0 + 0.05, x1 - 0.05]) wallGrime(k, gx, gx < xMid ? zHall0 - 0.2 : WALL_T + 0.2, gx, gx < xMid ? WALL_T + 0.2 : zHall0 - 0.2, gx < xMid ? 1 : -1, 0, 0, 1.2, 0);

  // ------------------------------------------------ art pass v4 (oversight 9 Dec): legible period paper, people-sized
  // clutter, worn and yellowed walls (hand-height scuffs, chair-rail scrapes, nicotine toward the ceiling, peeling paint)
  const SCUFF = tint(M.plasterCream, '#7e735c'), CHIP = tint(M.plasterCream, '#f0e8d4'), CARD = tint(M.paper, '#a8875a');
  /** grubby hand-height smudges and chair-rail scrapes along an axis-aligned wall (the wall's outward normal nx/nz) */
  const wear = (ax: number, az: number, bx: number, bz: number, nx: number, nz: number, n: number) => {
    const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
    const slab = (s0: number, s1: number, y0: number, y1: number, off: number, m: typeof SCUFF) => { const p0x = ax + ux * s0 + nx * off, p0z = az + uz * s0 + nz * off, p1x = ax + ux * s1 + nx * (off + 0.002), p1z = az + uz * s1 + nz * (off + 0.002); k.box(Math.min(p0x, p1x), y0, Math.min(p0z, p1z), Math.max(p0x, p1x), y1, Math.max(p0z, p1z), m, { occlude: false }); };
    for (let q = 0; q < (k.low ? Math.ceil(n / 2) : n * 2); q++) { const sMid = r.range(0.2, L - 0.3), w = r.range(0.08, 0.45), y = r.range(0.8, 1.2); slab(sMid, sMid + w, y, y + r.range(0.02, 0.09), 0.005, SCUFF); }
    for (let q = 0; q < (k.low ? 2 : n / 2); q++) { const sMid = r.range(0.2, L - 0.3); slab(sMid, sMid + r.range(0.1, 0.4), 1.17, 1.2 + r.range(0, 0.03), 0.0055, CHIP); }
    WR.smokeStain(k, ax, az, bx, bz, nx, nz, H - 1.7, H - 0.02);   // nicotine: a gradient decal heaviest under the ceiling (was a hard band)
  };
  // booking
  k.use(book);
  wear(x0, zc - 0.1, x0, rear0 + 0.1, 1, 0, 10); wear(xBook1, rear0 + 0.1, xBook1, zc - 0.1, -1, 0, 8); wear(xBook1 - 0.1, rear0 + 0.006, x0 + 0.1, rear0 + 0.006, 0, 1, 6);
  if (zc - 1.0 > rear0 + 4.7) k.artSlot('notice', x0 + 0.05, 1.7, zc - 1.0, 0.42, 0.56, 1, 0, undefined, undefined, 'int.precinct_notice_booking');
  { const mx0 = dBook + 1.15, mx1 = xBook1 - 1.8; if (mx1 - mx0 > 0.7) { const mw = Math.min(1.3, mx1 - mx0 - 0.1), mx = (mx0 + mx1) / 2; k.box(mx - mw / 2 - 0.03, 1.2, rear0 + 0.006, mx + mw / 2 + 0.03, 2.25, rear0 + 0.02, tint(M.woodDark, '#5a3a24'), { occlude: false }); k.artSlot('notice', mx, 1.725, rear0 + 0.024, mw, 0.95, 0, 1, undefined, undefined, 'int.precinct_pin_map'); } }
  k.at(0, () => {
    // evidence cartons stacked by the property table, a coat on the booking coat tree, a stain on the arrestees' bench
    const ex = (x0 + xBook1) / 2 + 1.75, ez = rear0 + 2.4;
    for (let q = 0; q < (k.low ? 2 : 4); q++) { const y = Math.floor(q / 2) * 0.3, ox = (q % 2) * 0.42 + (q > 1 ? 0.1 : 0); k.box(ex + ox, y, ez, ex + ox + 0.4, y + 0.3, ez + 0.32, CARD, { occlude: false, collide: q < 2 ? 'cover' : undefined }); k.box(ex + ox + 0.08, y + 0.12, ez - 0.002, ex + ox + 0.3, y + 0.2, ez, tint(M.paper, '#f0ead8'), { occlude: false }); }
    D.hangingCoat(k, dBook + 1.3 + 0.17, 1.66, rear0 + 0.35, Math.PI / 2, { mat: tint(M.fabricCamel, '#6a5a44') });
  });
  { const bz0 = rear0 + 2.0, bz1 = Math.min(zc - 0.6, bz0 + 2.4); if (bz1 - bz0 > 1.2) { const [sx, sz] = P.toWorld({ x: x0 + 0.3, z: (bz0 + bz1) / 2, yaw: -Math.PI / 2 }, (bz1 - bz0) * 0.35, 0); k.cyl(sx, 0.47, sz, 0.13, 0.002, tint(M.woodDark, '#2a1c10'), 12); } }
  // hall: property-clerk hours by the cage door, scuffed walls, peeling paint over the radiator
  k.use(hall);
  wear(x0, zHall1 - 0.05, x0, zHall0 + 0.05, 1, 0, 3); wear(x1 - 0.05, zHall1 - 0.006, x0 + 0.05, zHall1 - 0.006, 0, -1, 12);
  k.artSlot('notice', dProp - 0.42, 1.6, zHall1 - 0.03, 0.36, 0.46, 0, -1, undefined, undefined, 'int.precinct_notice_property');
  WR.smokeAbove(k, (dBook + dMuster) / 2, zHall1 - 0.006, 0, -1, 0.75, H - 0.02, 1.2);   // heat streak above the radiator
  { const rx = (dBook + dMuster) / 2, zb = zHall1 - 0.012; for (let q = 0; q < 7; q++) { const px = rx + r.range(-0.6, 0.5), py = r.range(0.95, 1.7), pw = r.range(0.06, 0.2), ph = r.range(0.04, 0.14); k.box(px, py, zb - 0.003, px + pw, py + ph, zb, q % 2 ? CHIP : tint(M.plasterCream, '#a8a088'), { occlude: false }); }
    for (let q = 0; q < 5; q++) k.box(rx + r.range(-0.6, 0.6), 0.001, zb - r.range(0.05, 0.3), rx + r.range(-0.6, 0.6) + 0.03, 0.003, zb - 0.02, CHIP, { occlude: false }); }
  // public room: the duty roster and the union flyer on the patrol board, the bail schedule by the rail, no-loitering over
  // the bench, a complaints card taped to the desk front; in/out trays and corded phones on the desk; coats on the tree
  k.use(front);
  wear(x0, zHall0 - 0.1, x0, WALL_T + 0.1, 1, 0, 8); wear(x1, WALL_T + 0.1, x1, zHall0 - 0.1, -1, 0, 8);
  k.artSlot('notice', x1 - 0.047, 1.66, WALL_T + 3.13, 0.42, 0.56, -1, 0, undefined, undefined, 'int.precinct_duty_roster');
  k.artSlot('notice', x1 - 0.047, 1.62, WALL_T + 2.72, 0.3, 0.4, -1, 0, undefined, undefined, 'int.precinct_pba_flyer');
  if (WALL_T + 5.0 < zDesk - 0.45) k.artSlot('notice', x0 + 0.05, 1.7, WALL_T + 4.95, 0.46, 0.64, 1, 0, undefined, undefined, 'int.precinct_bail_schedule');
  k.artSlot('notice', x1 - 0.05, 2.1, WALL_T + 4.1, 0.5, 0.38, -1, 0, undefined, undefined, 'int.precinct_notice_loiter');
  k.artSlot('notice', dx0 + 0.7, 0.95, zDesk - 0.1 - 0.012 - 0.03, 0.36, 0.26, 0, -1, undefined, undefined, 'int.precinct_notice_desk');
  { const ty = 1.5, cz = zDesk + 0.25, cx = (dx0 + dx1) / 2, WIRE = tint(M.steel, '#5a5a52');
    for (let t = 0; t < 2; t++) { const y = ty + t * 0.09; k.box(cx + 1.17, y, cz - 0.2, cx + 1.47, y + 0.006, cz + 0.04, WIRE, { occlude: false }); for (const [a, b] of [[cx + 1.17, cx + 1.176], [cx + 1.464, cx + 1.47]]) k.box(a, y, cz - 0.2, b, y + 0.07, cz + 0.04, WIRE, { occlude: false }); for (let q = 0; q < 4 - t; q++) k.box(cx + 1.19, y + 0.008 + q * 0.008, cz - 0.18, cx + 1.44, y + 0.012 + q * 0.008, cz + 0.02, tint(M.paper, q % 2 ? '#f0e8d0' : '#e0e8f0'), { occlude: false }); }
    for (const px of [cx - 1.0, cx + 1.6]) { let prev: [number, number, number] = [px + 0.06, ty + 0.03, cz]; for (let q = 1; q <= 5; q++) { const nxt: [number, number, number] = [px + 0.06 + q * 0.03, ty + 0.004 + Math.abs(Math.sin(q * 1.3)) * 0.02, cz + 0.06 * q]; k.tube(prev, nxt, 0.004, M.black, 4); prev = nxt; } } }
  k.at(0, () => { D.hangingCoat(k, x0 + 0.5 + 0.17, 1.66, zDesk - 0.6, Math.PI / 2, { mat: tint(M.fabricDenim, '#1a2440') }); D.hangingCoat(k, x0 + 0.5 - 0.17, 1.66, zDesk - 0.6, -Math.PI / 2, { mat: tint(M.fabricBrown, '#4a3424') }); });
  // v4.1: the floors were empty planes. Booking gets a second processing desk mid-room (typewriter, phone, an overflowing
  // basket, a file cart); the public room gets back-to-back complainants' benches with a sand urn, a paper and a coat
  k.use(book);
  k.at(0, () => {
    const px = (x0 + xBook1) / 2 + 0.4, pz = rear0 + 3.3;
    if (pz + 0.75 < zc - 2.2) {
      P.desk(k, { x: px, z: pz, yaw: Math.PI }, 1.4, 0.75, M.steel);
      D.typewriter(k, px + 0.25, 0.76, pz - 0.4, 0); D.paperStacks(k, px - 0.4, 0.76, pz - 0.35, 3);
      k.bbox(px - 0.05, 0.795, pz - 0.6, 0.1, 0.035, 0.12, 0, M.black, 0.02, { occlude: false });
      P.chromeChair(k, { x: px + 0.1, z: pz - 1.05, yaw: 0 }, M.vinylGreen);
      k.slot('staff_detective', px + 0.1, 0, pz - 1.05, 0, { seat: 0.46, pose: 'sit', tag: 'typing' });   // at the processing desk's typewriter
      const bx = px + 0.95, bz = pz - 0.2; k.cyl(bx, 0, bz, 0.17, 0.4, tint(M.steel, '#6a6a5e'), 10, { top: false }); for (let q = 0; q < (k.low ? 2 : 5); q++) { const a = q * 1.3; k.box(bx + Math.cos(a) * 0.06 - 0.05, 0.36 + q * 0.015, bz + Math.sin(a) * 0.06 - 0.05, bx + Math.cos(a) * 0.06 + 0.05, 0.44 + q * 0.015, bz + Math.sin(a) * 0.06 + 0.05, tint(M.paper, '#e8e0c8'), { occlude: false }); }
      for (let q = 0; q < 3; q++) paperLitter(k, bx + r.range(-0.5, 0.4), 0, bz + r.range(0.3, 0.9));
      // file cart: two shelves of folders on castors
      const cx = px - 1.1, cz = pz - 1.2; for (const y of [0.15, 0.6]) k.box(cx - 0.3, y, cz - 0.2, cx + 0.3, y + 0.03, cz + 0.2, tint(M.steel, '#7a7a70'), { occlude: false }); for (const [ox, oz] of [[-0.28, -0.18], [0.28, -0.18], [-0.28, 0.18], [0.28, 0.18]]) k.box(cx + ox - 0.012, 0.05, cz + oz - 0.012, cx + ox + 0.012, 0.66, cz + oz + 0.012, tint(M.steel, '#7a7a70'), { occlude: false });
      for (const [ox, oz] of [[-0.28, -0.18], [0.28, -0.18], [-0.28, 0.18], [0.28, 0.18]]) k.cyl(cx + ox, 0, cz + oz, 0.03, 0.05, M.black, 6);
      for (let q = 0; q < (k.low ? 4 : 9); q++) k.box(cx - 0.27 + q * 0.06, 0.63, cz - 0.15, cx - 0.23 + q * 0.06, 0.63 + r.range(0.18, 0.26), cz + 0.15, tint(M.paper, ['#c8a870', '#d8c088', '#a8c0d8'][q % 3]), { occlude: false });
    }
  });
  k.use(front);
  k.at(0, () => {
    const bx = xMid - 1.2, bz = WALL_T + 2.7;
    if (bz + 0.6 < zDesk - 1.4) {
      P.bench(k, { x: bx, z: bz - 0.22, yaw: 0 }, 2.4, M.woodDark); P.bench(k, { x: bx + 2.4, z: bz + 0.22, yaw: Math.PI }, 2.4, M.woodDark);
      k.benchSlots('public_complainant', { x: bx, z: bz - 0.22, yaw: 0 }, 2.4, {}, 0.47, 0.62, true); k.benchSlots('public_complainant', { x: bx + 2.4, z: bz + 0.22, yaw: Math.PI }, 2.4, {}, 0.47, 0.62, true);   // back-to-back: backs on the shared rail
      k.box(bx, 0.47, bz - 0.02, bx + 2.4, 0.95, bz + 0.02, M.woodDark, { collide: true });   // the shared back
      k.cyl(bx + 2.65, 0, bz, 0.14, 0.05, M.steel, 10); k.cyl(bx + 2.65, 0.05, bz, 0.05, 0.6, M.steel, 8); k.cyl(bx + 2.65, 0.65, bz, 0.15, 0.05, M.steel, 12); k.cyl(bx + 2.65, 0.7, bz, 0.12, 0.004, tint(M.concrete, '#c8c0a8'), 10);
      for (let q = 0; q < 5; q++) { const a = r.range(0, 6.28); k.cyl(bx + 2.65 + Math.cos(a) * 0.3, 0.001, bz + Math.sin(a) * 0.3, 0.004, 0.006, tint(M.paper, '#d8d0b8'), 4); }
      k.box(bx + 0.5, 0.47, bz - 0.4, bx + 0.92, 0.485, bz - 0.12, tint(M.paper, '#e4dcc4'), { occlude: false });   // a folded newspaper left on the seat
      if (!k.low) D.hangingCoat(k, bx + 1.6, 0.97, bz + 0.05, 0, { mat: tint(M.fabricCamel, '#7a6448') });
      paperLitter(k, bx + 1.2, 0, bz - 0.9);
    }
  });
  // v4.2 (oversight: "corkboard sheets still blank"; "push the clutter to read from the main camera")
  k.use(hall);
  { const zb = zHall1 - 0.02, bx0 = dBook + 1.1, bx1 = Math.min(xBook1 - 0.2, dMuster - 0.2); let q = 0;
    if (bx1 - bx0 > 1) for (let x = bx0 + 0.1; x < bx1 - 0.25; x += 0.3) { const y0 = 1.2 + (Math.round(x * 7) % 3) * 0.2; k.artSlot('notice', x + 0.11, y0 + 0.15, zb - 0.027, 0.22, 0.3, 0, -1, undefined, undefined, `int.precinct_memo_${(q++ % 8) + 1}`); } }
  k.use(book);
  k.at(0, () => {
    if (!k.low) P.coatRack(k, x0 + 0.45, zc - 0.55); if (!k.low) D.hangingCoat(k, x0 + 0.45 + 0.17, 1.66, zc - 0.55, Math.PI / 2, { mat: tint(M.fabricDenim, '#2a3448') });   // a second coat tree by the cells
    for (const [cx, cz, yw] of [[x0 + 2.55, zc - 0.55, 0.5], [(x0 + xBook1) / 2 - 0.2, rear0 + 2.5, -0.7]].slice(0, k.low ? 1 : 2) as [number, number, number][]) P.chromeChair(k, { x: cx, z: cz, yaw: yw }, M.vinylGreen);   // chairs pushed out of line
    for (let q = 0; q < (k.low ? 3 : 7); q++) paperLitter(k, x0 + 1.2 + r.range(0, 2.4), 0, zc - 2.3 + r.range(0, 1.4));
  });
  for (let q = 0; q < 3; q++) D.paperStacks(k, xBook1 - 0.3, 1.32, rear0 + 2.0 + q * 0.5, 2);   // stacks on the file cabinets
  k.use(front);
  for (let q = 0; q < (k.low ? 3 : 6); q++) paperLitter(k, (dx0 + dx1) / 2 + r.range(-2, 2), 0, zDesk - 0.6 - r.range(0, 1.0));
  D.paperStacks(k, (dx0 + dx1) / 2 - 2.0, 1.5, zDesk + 0.3, 3); D.paperStacks(k, dx1 - 0.15, 1.5, zDesk + 0.4, 2);
  // v4.3: mid-frame clutter for the main cameras (High only: Low is at its 30k cap)
  if (!k.low) {
    k.use(book);
    k.at(0, () => {
      const mx = x0 + 2.9, mz = rear0 + 5.0;
      if (mz < zc - 2.4) {
        WR.fallenChair(k, { x: mx, z: mz, yaw: 0.6 }, M.paintGrey);
        for (let q = 0; q < 3; q++) k.box(mx + 0.7 + (q % 2) * 0.05, q * 0.28, mz - 0.5 + q * 0.03, mx + 1.1 + (q % 2) * 0.05, q * 0.28 + 0.28, mz - 0.18 + q * 0.03, CARD, { occlude: false, collide: q === 0 ? 'cover' : undefined });
        k.cyl(mx - 0.8, 0, mz + 0.4, 0.17, 0.3, tint(M.steel, '#6a6a5e'), 10, { top: false }); k.cyl(mx - 0.8, 0.27, mz + 0.4, 0.15, 0.01, tint(M.glass, '#5a5444'), 10); k.tube([mx - 0.75, 0.05, mz + 0.4], [mx - 0.62, 1.35, mz + 0.45], 0.012, tint(M.wood, '#a88a5a'), 5);
        for (let q = 0; q < 6; q++) paperLitter(k, mx + r.range(-1.2, 1.2), 0, mz + r.range(-0.8, 0.8));
      }
    });
    k.use(front);
    k.at(0, () => {
      const cx = u.door.t; k.box(cx - 0.55, 0.001, WALL_T + 0.4, cx + 0.55, 0.012, zDesk - 0.8, tint(M.rubber, '#2a2622'), { occlude: false });   // rubber runner, door to rail
      k.cyl(x1 - 0.45, 0, WALL_T + 0.55, 0.13, 0.55, tint(M.steel, '#5a5a50'), 10, { top: false }); for (let q = 0; q < 3; q++) k.tube([x1 - 0.45 + (q - 1) * 0.05, 0.05, WALL_T + 0.55], [x1 - 0.45 + (q - 1) * 0.08, 0.85, WALL_T + 0.55 + (q - 1) * 0.04], 0.015, [M.black, tint(M.fabricDenim, '#1a2a4a'), tint(M.paintRed, '#7a1a14')][q], 5);   // umbrella stand
      for (let q = 0; q < 4; q++) k.box(x0 + 0.5 + q * 0.02, 0.001 + q * 0.012, WALL_T + 3.3, x0 + 0.9 + q * 0.015, 0.012 + q * 0.012, WALL_T + 3.62, tint(M.paper, q % 2 ? '#e4dcc4' : '#d8d0b8'), { occlude: false });   // newspaper heap by the machine
    });
  }
}
