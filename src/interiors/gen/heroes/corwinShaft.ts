/**
 * Hotel Corwin: the dead elevator shaft (content/interiors.json interior.corwin_elevator_shaft, child of the lobby) and
 * its approaches, for M19 o2b (content/missions/rewiring.json): "Climb the Corwin's dead elevator shaft".
 *   Basement (interior.corwin_basement): down a service stair behind the lobby; Gus's switch room, the pit door.
 *   Shaft: pit, sooty brick, guide and counterweight rails, the cables, the counterweight high up (the car is low),
 *     a service ladder from the pit to the floor-2 sill  (tv.corwin_shaft_ladder),
 *     the climb up the side gap onto the stalled car's roof at 3 (tv.corwin_car_roof; the car itself is the engine's
 *     mover cab, rendered at MoverOut.deadY while the bank is dead),
 *     a ladder on from the car roof up past 4 to a side hatch (tv.corwin_shaft_upper),
 *     the hang-drop through the hatch into the machine room (tv.corwin_machine_room).
 *   Machine room (floor 5, beside the shaft): the hoist machine and sheave, the controller board, the MAIN POWER panel
 *     (the objective), a dead work light, heat and dust; a condemned rear hall out to the stair tower.
 * No enemies; a traversal set piece. Mobile: one context button, a missed grab catches the next rung (narrative note).
 */
import { M, tint } from '../../kit/materials';
import type { Kit } from '../../kit/Kit';
import * as P from '../../kit/props';
import * as D from '../../kit/dress';
import { bb } from '../../kit/propsGap';

const SOOT = tint(M.brick, '#4a3c34', { wear: 0.9 });
const GREASE = tint(M.steel, '#2a2824', { wear: 0.8 });

export interface ShaftCtx { k: Kit; x0: number; zl: number; ex: number; fh: number; roofY: number; lobby: number; stairCellF5?: number; towerDoorX: [number, number]; uid: string }

export function buildCorwinShaft(s: ShaftCtx) {
  const { k, x0, zl, ex, fh } = s;
  const yb = -2.8, sx0 = ex - 0.85, sx1 = ex + 0.85, sz0 = zl + 0.05, sz1 = zl + 1.55;
  const deadY = 2 * fh - 2.4;                                                          // the car hangs between 2 and 3: roof at the floor-3 sill
  // ------------------------------------------------ basement: the service stair down, Gus's switch room, the pit door
  const bx1 = sx0 - 0.1, bz1 = zl + 5.2, stairX0 = x0 + 0.45, stairX1 = stairX0 + 0.95;
  const base = k.cell('interior.corwin_basement', [x0, yb, zl + 0.1, bx1, 2.4, bz1], -1);
  k.use(base);
  k.portalRect(s.lobby, base, stairX1, zl, stairX0, zl, 0, 2.1);
  k.door(`${s.uid}:basement`, stairX0, 0, zl + 0.02, stairX1 - stairX0, 2.1, 0, 1, { cellA: s.lobby, cellB: base, mat: tint(M.paintBrown, '#3a2a1e', { wear: 0.8 }) });
  k.room(x0, zl + 0.1, bx1, bz1, yb, -0.05, { floor: tint(M.concrete, '#5a5650'), wall: tint(M.brickPainted, '#8a8270', { wear: 0.85 }), ceiling: null },
    { x1: [{ s0: 0.35, s1: 1.15, y0: yb, y1: yb + 2.0 }] }, { trim: false });
  // ceiling everywhere except over the stair slot, which rises to the lobby door through a boxed stairwell
  k.ceiling(stairX1, zl + 0.1, bx1, bz1, -0.05, tint(M.planksWorn, '#4a4034'));
  k.ceiling(stairX0 - 0.35, zl + 4.3, stairX1, bz1, -0.05, tint(M.planksWorn, '#4a4034'));
  k.wall(stairX1, zl + 0.1, stairX1, zl + 4.3, -0.05, 2.4, tint(M.brickPainted, '#8a8270', { wear: 0.85 }), 1, [], { collide: true });
  k.wall(stairX0 - 0.35, zl + 4.3, stairX0 - 0.35, zl + 0.1, -0.4, 2.4, tint(M.brickPainted, '#8a8270', { wear: 0.85 }), 1, [], { collide: true });   // (both faced away: the stairwell showed the sky)
  k.wall(stairX1, zl + 4.3, stairX0 - 0.35, zl + 4.3, -0.05, 2.4, tint(M.brickPainted, '#8a8270', { wear: 0.85 }), 1, [], { collide: false });
  k.wall(stairX0 - 0.35, zl + 0.1, stairX1, zl + 0.1, -0.05, 2.4, tint(M.brickPainted, '#8a8270', { wear: 0.85 }), 1, [{ s0: 0.35, s1: 0.35 + stairX1 - stairX0, y0: -0.05, y1: 2.1 }], { collide: false });
  k.box(bx1, yb, zl + 0.41, sx0, yb + 2.04, zl + 0.45, M.steel, { occlude: false }); k.box(bx1, yb, zl + 1.25, sx0, yb + 2.04, zl + 1.29, M.steel, { occlude: false }); k.box(bx1, yb + 2.0, zl + 0.41, sx0, yb + 2.04, zl + 1.29, M.steel, { occlude: false });   // the pit door's frame
  k.ceiling(stairX0 - 0.35, zl + 0.1, stairX1, zl + 4.3, 2.4, tint(M.ceilingPlaster, '#6a6458'));
  k.stair((stairX0 + stairX1) / 2, zl + 0.15, 0, 1, stairX1 - stairX0, 0, yb, tint(M.concrete, '#6a665e'), { run: 0.25, rail: 'right', railMat: M.steel });
  k.at(yb, () => {
    // Gus's switch room: a wall of old knife switches and fuse boxes, a cot, a hot plate, a calendar
    for (let q = 0; q < 6; q++) { const z = zl + 1.6 + q * 0.5; bb(k, { x: x0 + 0.12, z, yaw: -Math.PI / 2 }, -0.2, 1.1, -0.06, 0.2, 1.6, 0.06, tint(M.paintGrey, '#5a5a50', { wear: 0.7 }), 0.01); k.tube([x0 + 0.2, 1.35, z - 0.1], [x0 + 0.2, 1.5, z + 0.05], 0.012, M.black, 4); }
    k.tube([x0 + 0.1, 1.7, zl + 1.4], [x0 + 0.1, 1.7, zl + 4.6], 0.03, GREASE, 6);
    bb(k, { x: bx1 - 0.6, z: bz1 - 1.2, yaw: 0 }, -0.4, 0, -0.95, 0.4, 0.4, 0.95, tint(M.fabricOlive, '#4a4a32'), 0.03, { collide: 'cover' });
    bb(k, { x: x0 + 0.6, z: bz1 - 0.4, yaw: 0 }, -0.3, 0, -0.25, 0.3, 0.8, 0.25, tint(M.woodDark, '#3a2e22'), 0.01, { collide: 'cover' });
    k.cyl(x0 + 0.5, 0.8, bz1 - 0.4, 0.1, 0.06, M.steel, 10);
    k.artSlot('calendar', bx1 - 0.02, 1.6, zl + 3.5, 0.26, 0.39, -1, 0, undefined, undefined, 'int.corwin_gus_calendar');   // July 1974, 1-28 crossed off, 29 ringed
    D.litter(k, x0 + 0.3, zl + 0.5, bx1 - 0.3, bz1 - 0.3, 0, 20);
  });
  P.bareBulb(k, (x0 + bx1) / 2 + 0.3, zl + 2.8, -0.05, 0.9);
  k.slot('gus', bx1 - 0.6, yb + 0.4, bz1 - 1.6, Math.PI);
  k.marker('wait', bx1 - 0.6, yb + 0.4, bz1 - 1.2, "Gus's cot (M19: find Gus)");
  // ------------------------------------------------ the shaft
  const shaft = k.cell('interior.corwin_elevator_shaft', [sx0, yb, sz0, sx1, s.roofY, sz1], -1);
  k.use(shaft);
  k.portalRect(base, shaft, sx0, zl + 0.45, sx0, zl + 1.25, yb, yb + 2.0);
  k.door(`${s.uid}:pit`, sx0 - 0.02, yb, zl + 0.45, 0.8, 2.0, -Math.PI / 2, 1,   /* validator: the leaf ran away from the opening */ { cellA: base, cellB: shaft, mat: tint(M.steel, '#4a4a44', { wear: 0.8 }) });
  const served = [0, 8 * fh, 10 * fh].filter((y) => y < s.roofY - 2.5);
  const front = served.map((y) => ({ s0: (ex - 0.55) - sx0, s1: (ex + 0.55) - sx0, y0: y, y1: y + 2.3 }));
  k.wall(sx0, sz0, sx1, sz0, yb, s.roofY, SOOT, 1, front, { collide: true });
  k.wall(sx1, sz0, sx1, sz1, yb, s.roofY, SOOT, 1, [], { collide: true });
  k.wall(sx1, sz1, sx0, sz1, yb, s.roofY, SOOT, 1, [], { collide: true });
  const hatchY = 4 * fh + 2.0;                                                         // the side hatch into the machine room (floor 5)
  k.wall(sx0, sz1, sx0, sz0, yb, s.roofY, SOOT, 1, [{ s0: (sz1 - zl) - 1.25, s1: (sz1 - zl) - 0.45, y0: yb, y1: yb + 2.0 }, { s0: 0.35, s1: 1.15, y0: hatchY, y1: hatchY + 0.9 }], { collide: true });
  k.floor(sx0, sz0, sx1, sz1, yb, tint(M.concrete, '#3a3630'));
  k.box(sx0, s.roofY - 0.3, sz0, sx1, s.roofY, sz1, tint(M.concrete, '#5a5650'), { collide: true });
  // pit: buffers, oil and water, rubbish thrown down the years
  for (const bx of [ex - 0.35, ex + 0.35]) { k.cyl(bx, yb, sz0 + 0.75, 0.12, 0.6, GREASE, 10, { collide: true }); k.cyl(bx, yb + 0.6, sz0 + 0.75, 0.16, 0.05, GREASE, 10); }
  k.box(sx0 + 0.05, yb + 0.002, sz0 + 0.05, sx1 - 0.05, yb + 0.012, sz1 - 0.05, { c: [0.12, 0.12, 0.11], pat: 17, p: 0, wear: 0.2 } as never, { occlude: false });
  D.litter(k, sx0 + 0.1, sz0 + 0.1, sx1 - 0.1, sz1 - 0.1, yb + 0.012, 16);
  // guide rails on both sides, counterweight rails and the counterweight at the back, high up (the car is low)
  for (const rx of [sx0 + 0.06, sx1 - 0.06]) { k.box(rx - 0.03, yb + 0.3, sz0 + 0.7, rx + 0.03, s.roofY - 0.3, sz0 + 0.8, GREASE, { occlude: false }); for (let y = yb + 2; y < s.roofY - 1; y += k.low ? 5 : 2.5) k.box(rx - 0.05, y, sz0 + 0.6, rx + 0.05, y + 0.12, sz0 + 0.9, GREASE, { occlude: false }); }
  const cwY = s.roofY - 2.0 - (deadY + 2.4);                                          // counterweight balances the car: low car, high weight
  for (const rz of [sz1 - 0.08]) for (const rx of [ex - 0.45, ex + 0.45]) k.box(rx - 0.025, yb + 0.3, rz - 0.04, rx + 0.025, s.roofY - 0.3, rz, GREASE, { occlude: false });
  bb(k, { x: ex, z: sz1 - 0.2, yaw: 0 }, -0.4, cwY, -0.1, 0.4, cwY + 2.2, 0.1, tint(M.steel, '#3a3630'), 0.01, { collide: true });
  for (let q = 0; q < 4; q++) { const cx = ex - 0.15 + q * 0.1; k.tube([cx, deadY + 2.45, sz0 + 0.75], [cx, s.roofY - 0.3, sz0 + 0.75], 0.009, GREASE, 4); k.tube([cx, cwY + 2.2, sz1 - 0.2], [cx, s.roofY - 0.3, sz1 - 0.2], 0.009, GREASE, 4); }
  // service ladder: back-left corner, in the gap beside the car, pit -> floor-2 sill, then on past the car to its roof
  const lx = sx0 + 0.16, lz = sz1 - 0.12;
  // flat-bar stiles on wall standoffs, rungs worn bright where hands and boots go: reads against the dark shaft wall
  const WORN = tint(M.steel, '#8a8478');
  const rungs = (y0: number, y1: number) => {
    for (const dz of [-0.21, 0.21]) {
      k.box(lx - 0.03, y0, lz + dz - 0.006, lx + 0.03, y1, lz + dz + 0.006, GREASE, { occlude: false });
      for (let y = y0 + 0.4; y < y1 - 0.2; y += 1.2) k.box(sx0, y - 0.025, lz + dz - 0.006, lx - 0.03, y + 0.025, lz + dz + 0.006, GREASE, { occlude: false });
    }
    for (let y = y0 + 0.25; y < y1 - 0.05; y += 0.3) { if (k.low) k.box(lx - 0.016, y - 0.016, lz - 0.205, lx + 0.016, y + 0.016, lz + 0.205, WORN, { occlude: false }); else k.tube([lx, y, lz - 0.205], [lx, y, lz + 0.205], 0.016, WORN, 6); }   // Low: same rung spacing, square bar
  };
  rungs(yb, fh + 0.3);
  k.box(sx0, fh - 0.05, sz0, sx0 + 0.5, fh, sz0 + 0.9, GREASE, { collide: true });   // the floor-2 sill ledge (a hoistway beam)
  rungs(fh, deadY + 2.4 + 0.6);
  rungs(deadY + 2.4, hatchY + 0.4);
  k.traversal.push({ kind: 'ladder', a: [lx, yb, lz], b: [lx, fh, lz], w: 0.4, n: [1, 0], name: 'tv.corwin_shaft_ladder' });
  k.traversal.push({ kind: 'ladder', a: [lx, fh, lz], b: [ex, deadY + 2.4, sz0 + 0.75], w: 0.4, n: [1, 0], name: 'tv.corwin_car_roof' });
  k.traversal.push({ kind: 'ladder', a: [lx, deadY + 2.4, lz], b: [lx, hatchY, lz], w: 0.4, n: [1, 0], name: 'tv.corwin_shaft_upper' });
  k.traversal.push({ kind: 'hatch', a: [sx0 + 0.1, hatchY, zl + 0.8], b: [sx0 - 0.6, 4 * fh, zl + 0.8], w: 0.8, h: 0.9, n: [-1, 0], flags: 4, name: 'tv.corwin_machine_room' });
  k.marker('prop', ex, deadY + 2.4, sz0 + 0.75, 'the stalled car (engine cab at deadY while dead): its roof is the resting point');
  // the only light: a dead caged lamp per landing; the player's torch does the rest (narrative: heat, dark, dust)
  for (const y of [fh, 3 * fh]) P.bareBulb(k, ex + 0.5, sz1 - 0.3, y + 2.6, 0.05);
  k.light(ex, yb + 1.5, sz0 + 0.5, [0.5, 0.5, 0.6], 0.25, 'bulb');                     // a spill of daylight down from the lobby gap
  k.haze = Math.max(k.haze, 0.035);
  // ------------------------------------------------ machine room (floor 5): the hoist, the controller, MAIN POWER
  const my0 = 4 * fh, mH = 3.0, mx0 = x0 + 0.3, mx1 = sx0 - 0.05, mz0 = zl + 0.1, mz1 = zl + 4.2;
  const mr = k.cell('corwin_machine_room', [mx0, my0, mz0, mx1, my0 + mH, mz1], 4);
  k.use(mr);
  k.portalRect(shaft, mr, sx0, zl + 0.45, sx0, zl + 1.25, hatchY, hatchY + 0.9);
  k.room(mx0, mz0, mx1, mz1, my0, my0 + mH, { floor: tint(M.concrete, '#4a4640'), wall: tint(M.brickPainted, '#6a645a', { wear: 0.9 }), ceiling: tint(M.concrete, '#5a5650') },
    { x1: [{ s0: 0.35, s1: 1.15, y0: hatchY, y1: hatchY + 0.9 }], z0: [{ s0: 0.4, s1: 1.3, y0: my0, y1: my0 + 2.05 }] }, { trim: false });
  k.at(my0, () => {
    // the hoist machine: motor, gearbox, the drive sheave over the shaft wall, a brake drum; grease and drips
    const hx = (mx0 + mx1) / 2 + 0.2, hz = mz0 + 1.5;
    k.tube([hx - 0.6, 0.55, hz], [hx + 0.1, 0.55, hz], 0.32, tint(M.paintDarkGreen, '#2a3a2a', { wear: 0.7 }), 14);
    bb(k, { x: hx + 0.45, z: hz, yaw: 0 }, -0.3, 0, -0.35, 0.3, 0.8, 0.35, tint(M.paintDarkGreen, '#2a3a2a', { wear: 0.7 }), 0.03, { collide: 'cover' });
    k.tube([hx + 0.8, 0.95, hz - 0.18], [hx + 0.8, 0.95, hz + 0.18], 0.4, GREASE, 16);
    k.collider({ c: [hx, 0.5, hz], h: [0.9, 0.5, 0.45], yaw: 0, cover: true });
    k.cyl(hx, 0.001, hz + 0.6, 0.45, 0.005, { c: [0.1, 0.09, 0.08], pat: 17, p: 0, wear: 0.2 } as never, 12);
    // the controller: a slate board of relays and contactors behind a mesh guard
    k.box(mx0 + 0.02, 0.4, mz1 - 1.9, mx0 + 0.06, 2.2, mz1 - 0.3, tint(M.black, '#1e1e1a'), { occlude: false });
    for (let q = 0; q < 24; q++) k.box(mx0 + 0.06, 0.55 + Math.floor(q / 6) * 0.4, mz1 - 1.8 + (q % 6) * 0.25, mx0 + 0.14, 0.75 + Math.floor(q / 6) * 0.4, mz1 - 1.65 + (q % 6) * 0.25, tint(M.steel, '#8a8070'), { occlude: false });
    for (let z = mz1 - 1.9; z < mz1 - 0.3; z += k.low ? 0.1 : 0.05) k.tube([mx0 + 0.25, 0.4, z], [mx0 + 0.25, 2.2, z], 0.002, M.steel, 3);
    // MAIN POWER: the panel with the big knife switch thrown down (Prentiss's cut); the objective
    const px = mx1 - 0.05, pz = mz1 - 0.9;
    k.box(px - 0.15, 0.9, pz - 0.4, px, 2.0, pz + 0.4, tint(M.paintGrey, '#5a5a50', { wear: 0.6 }), { collide: true });
    k.tube([px - 0.18, 1.25, pz], [px - 0.45, 1.0, pz], 0.025, M.black, 6);          // the handle, thrown down (off)
    k.artSlot('notice', px - 0.16, 1.82, pz, 0.48, 0.24, -1, 0, undefined, undefined, 'int.corwin_main_power_sign');   // MAIN POWER / DANGER 600 V (enamel plate, 2:1)
    D.workLight(k, (mx0 + mx1) / 2, mz0 + 2.8, mH, 0.8, 0.0);                          // dead: the torch only, until the power is back
  });
  k.marker('prop', mx1 - 0.25, my0 + 1.3, mz1 - 0.9, 'corwin_main_power');   // M19 o2b completes when the player throws this (sets flag.corwin_power_restored), not on entering the room
  k.light((mx0 + mx1) / 2, my0 + 2.5, mz0 + 0.5, [0.55, 0.6, 0.7], 0.3, 'bulb');       // a dirty skylight's spill
  // the condemned rear hall on 5: from the machine-room door along the front of the shaft to the stair tower
  const hz0 = zl - 1.3, hz1 = zl;
  const hall = k.cell('corwin_floor5_rear_hall', [mx0, my0, hz0, s.towerDoorX[1] + 0.1, my0 + mH, hz1], 4);
  k.use(hall);
  k.portalRect(mr, hall, mx0 + 0.4, mz0, mx0 + 1.3, mz0, my0, my0 + 2.05);
  k.door(`${s.uid}:machine_room`, mx0 + 0.4, my0, mz0 + 0.02, 0.9, 2.05, 0, 1, { cellA: hall, cellB: mr, mat: tint(M.steel, '#4a4a44', { wear: 0.8 }) });
  k.room(mx0, hz0, s.towerDoorX[1] + 0.1, hz1, my0, my0 + mH, { floor: tint(M.planksWorn, '#5a4a38'), wall: tint(M.plasterCream, '#a89878', { wear: 0.95 }), ceiling: M.ceilingPlaster },
    { z1: [{ s0: (s.towerDoorX[1] + 0.1) - (mx0 + 1.3), s1: (s.towerDoorX[1] + 0.1) - (mx0 + 0.4), y0: my0, y1: my0 + 2.05 }, { s0: (s.towerDoorX[1] + 0.1) - s.towerDoorX[1], s1: (s.towerDoorX[1] + 0.1) - s.towerDoorX[0], y0: my0, y1: my0 + 2.1 }] });
  if (s.stairCellF5 !== undefined) k.portalRect(s.stairCellF5, hall, s.towerDoorX[0], zl, s.towerDoorX[1], zl, my0, my0 + 2.1);
  k.at(my0, () => { D.litter(k, mx0 + 0.3, hz0 + 0.2, s.towerDoorX[1] - 0.3, hz1 - 0.2, 0, 24); for (let q = 0; q < 3; q++) k.box(mx0 + 1.8 + q * 1.1, 0, hz0 + 0.1, mx0 + 2.6 + q * 1.1, 0.3 + q * 0.1, hz0 + 0.6, tint(M.paper, '#8a7a5a'), { collide: q === 0 ? 'cover' : undefined }); });
  P.bareBulb(k, (mx0 + s.towerDoorX[1]) / 2, (hz0 + hz1) / 2, my0 + mH, 0.6);
  k.artSlot('notice', mx0 + 0.04, my0 + 1.5, (hz0 + hz1) / 2, 0.3, 0.4, 1, 0, undefined, undefined, 'int.corwin_floor_closed_notice');   // FLOOR CLOSED / BY ORDER OF THE / BUILDING DEPT.
  return { deadY };
}
